"""Game monitor – polls Lichess for new completed games and sends notifications."""

import logging
import threading
import time

from .game_analysis import format_summary_html, format_summary_text, summarise_game

logger = logging.getLogger(__name__)


class GameMonitor:
    """Background thread that watches for newly completed games."""

    def __init__(self, config, lichess_client, dispatcher):
        self.config = config
        self.client = lichess_client
        self.dispatcher = dispatcher
        self.observed_user = config.observed_account
        self._seen_ids: set[str] = set()
        self._stop_event = threading.Event()
        self._thread: threading.Thread | None = None

    # ------------------------------------------------------------------ #
    #  Lifecycle
    # ------------------------------------------------------------------ #
    def start(self):
        """Seed seen-IDs with current games and begin polling."""
        self._seed()
        self._thread = threading.Thread(target=self._run, daemon=True, name="game-monitor")
        self._thread.start()
        logger.info(
            "Game monitor started – polling every %ds for %s",
            self.config.poll_interval,
            self.observed_user,
        )

    def stop(self):
        self._stop_event.set()
        if self._thread:
            self._thread.join(timeout=10)

    # ------------------------------------------------------------------ #
    #  Internal
    # ------------------------------------------------------------------ #
    def _seed(self):
        """Fetch recent games so we don't re-notify on startup."""
        try:
            games = self.client.get_recent_games(max_games=20)
            self._seen_ids = {g["id"] for g in games}
            logger.info("Seeded %d known game IDs", len(self._seen_ids))
        except Exception:
            logger.exception("Failed to seed game IDs")

    def _run(self):
        while not self._stop_event.is_set():
            try:
                self._poll()
            except Exception:
                logger.exception("Error during poll cycle")
            self._stop_event.wait(self.config.poll_interval)

    def _poll(self):
        games = self.client.get_recent_games(max_games=5)
        for game in games:
            gid = game["id"]
            if gid in self._seen_ids:
                continue
            self._seen_ids.add(gid)
            logger.info("New game detected: %s", gid)
            self._handle_new_game(game)

    def _handle_new_game(self, game):
        summary = summarise_game(game, self.observed_user)
        plain = format_summary_text(summary)
        html = format_summary_html(summary)
        subject = (
            f"Game {summary['result']} – "
            f"{self.observed_user} vs {summary['opponent']} "
            f"({summary['time_control']})"
        )
        self.dispatcher.dispatch(subject, plain, html)
