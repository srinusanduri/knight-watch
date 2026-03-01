"""Flask routes – REST API and SPA serving."""

import os

from flask import Blueprint, request, jsonify, send_from_directory

from .game_analysis import summarise_game

bp = Blueprint("web", __name__)

# These are injected at app creation time
_lichess_client = None
_config = None
_db = None


def init_web(lichess_client, config, db):
    global _lichess_client, _config, _db
    _lichess_client = lichess_client
    _config = config
    _db = db


# ------------------------------------------------------------------ #
#  API endpoints
# ------------------------------------------------------------------ #

@bp.route("/api/games")
def api_games():
    """Return recent games as a JSON list of summaries."""
    count = request.args.get("n", _config.default_games_count, type=int)
    games_raw = _lichess_client.get_recent_games(max_games=count)
    games = [summarise_game(g, _config.observed_account) for g in games_raw]
    flagged = _db.get_review_flags()
    for g in games:
        g["review_needed"] = g["game_id"] in flagged
    return jsonify(games)


@bp.route("/api/game/<game_id>")
def api_game(game_id):
    """Fetch a single game by ID and return its summary as JSON."""
    game = _lichess_client.get_game(game_id)
    if not game:
        return jsonify({"error": f"Game {game_id} not found"}), 404
    summary = summarise_game(game, _config.observed_account)
    summary["review_needed"] = _db.is_review_flagged(game_id)
    return jsonify(summary)


@bp.route("/api/game/<game_id>/review", methods=["PUT"])
def api_set_review(game_id):
    """Flag a game for trainer review."""
    _db.set_review_flag(game_id)
    return jsonify({"ok": True})


@bp.route("/api/game/<game_id>/review", methods=["DELETE"])
def api_remove_review(game_id):
    """Remove the review flag from a game."""
    _db.remove_review_flag(game_id)
    return jsonify({"ok": True})


@bp.route("/api/questions", methods=["GET"])
def api_get_questions():
    """Return questions, optionally filtered by game_id."""
    game_id = request.args.get("game_id")
    return jsonify(_db.get_questions(game_id))


@bp.route("/api/questions", methods=["POST"])
def api_add_question():
    """Add a new question/note for a game."""
    data = request.get_json()
    if not data or not data.get("game_id") or not data.get("text", "").strip():
        return jsonify({"error": "game_id and text are required"}), 400

    question = _db.add_question(data["game_id"], data["text"].strip())
    return jsonify(question), 201


@bp.route("/api/questions/<question_id>", methods=["DELETE"])
def api_delete_question(question_id):
    """Delete a question by ID."""
    if not _db.delete_question(question_id):
        return jsonify({"error": "Question not found"}), 404
    return jsonify({"ok": True})


# ------------------------------------------------------------------ #
#  SPA serving – serve the React build for all non-API routes
# ------------------------------------------------------------------ #

_static_dir = os.path.join(os.path.dirname(__file__), "static", "dist")


@bp.route("/", defaults={"path": ""})
@bp.route("/<path:path>")
def serve_spa(path):
    """Serve React SPA. Static assets are served directly; all other
    paths return index.html for client-side routing."""
    # Try to serve a static file first (JS, CSS, images, etc.)
    file_path = os.path.join(_static_dir, path)
    if path and os.path.isfile(file_path):
        return send_from_directory(_static_dir, path)
    # Fall back to index.html for client-side routing
    return send_from_directory(_static_dir, "index.html")
