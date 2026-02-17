"""Flask routes – web dashboard for recent games."""

from flask import Blueprint, render_template, request, jsonify

from .game_analysis import summarise_game

bp = Blueprint("web", __name__)

# These are injected at app creation time
_lichess_client = None
_config = None


def init_web(lichess_client, config):
    global _lichess_client, _config
    _lichess_client = lichess_client
    _config = config


@bp.route("/")
def index():
    count = request.args.get("n", _config.default_games_count, type=int)
    games_raw = _lichess_client.get_recent_games(max_games=count)
    games = [summarise_game(g, _config.observed_account) for g in games_raw]
    return render_template("index.html", games=games, observed=_config.observed_account, count=count)


@bp.route("/api/game/<game_id>")
def get_game(game_id):
    """Fetch a single game by ID and return as JSON."""
    game = _lichess_client.get_game(game_id)
    if not game:
        return {"error": f"Game {game_id} not found"}, 404
    return jsonify(game)
