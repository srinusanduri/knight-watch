"""Knight-Watch – entry point and Flask app factory."""

import logging
import os
import sys

from .config import Config
from .database import Database
from .lichess_client import LichessClient
from .monitor import GameMonitor
from .notifiers.dispatcher import NotificationDispatcher
from .notifiers.email_notifier import EmailNotifier
from .routes import bp as web_bp, init_web


def create_app(config_path="config.yaml"):
    """Create and configure the Flask application."""
    from flask import Flask

    cfg = Config(config_path)

    # -- logging --
    logging.basicConfig(
        level=getattr(logging, cfg.log_level, logging.INFO),
        format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
        stream=sys.stdout,
    )
    logger = logging.getLogger("knight-watch")

    # -- database --
    os.makedirs(os.path.dirname(cfg.db_path), exist_ok=True)
    db = Database(cfg.db_path)
    logger.info("Database initialized at %s", cfg.db_path)

    # -- lichess client --
    lichess = LichessClient(cfg)

    # -- notification dispatcher --
    dispatcher = NotificationDispatcher()
    dispatcher.register(EmailNotifier(cfg))

    # -- game monitor (background thread) --
    monitor = GameMonitor(cfg, lichess, dispatcher)
    monitor.start()

    # -- flask app --
    app = Flask(__name__, static_folder=None)  # SPA static serving is handled by routes
    init_web(lichess, cfg, db)
    app.register_blueprint(web_bp)

    logger.info("Knight-Watch is up – serving on port %s", cfg.port)
    return app


def main():
    """Run the dev server directly."""
    app = create_app()
    import os
    port = int(os.getenv("PORT", 8585))
    app.run(host="0.0.0.0", port=port, debug=False)


if __name__ == "__main__":
    main()
