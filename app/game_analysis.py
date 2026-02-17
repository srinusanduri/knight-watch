"""Analyse a Lichess game dict and produce a human-readable summary."""

from datetime import datetime, timezone


def _side(game, user):
    """Return 'white' or 'black' for the observed user."""
    if game.get("players", {}).get("white", {}).get("user", {}).get("id", "").lower() == user.lower():
        return "white"
    return "black"


def _opponent(game, side):
    opp_side = "black" if side == "white" else "white"
    opp = game.get("players", {}).get(opp_side, {})
    name = opp.get("user", {}).get("name", opp.get("user", {}).get("id", "Anonymous"))
    rating = opp.get("rating", "?")
    return name, rating


def _result_text(game, side):
    winner = game.get("winner")
    status = game.get("status", "unknown")
    if winner is None:
        return "Draw"
    if winner == side:
        return f"Won ({status})"
    return f"Lost ({status})"


def _accuracy(game, side):
    """Return accuracy percentage if analysis is present."""
    players = game.get("players", {})
    analysis = players.get(side, {}).get("analysis")
    if not analysis:
        return None
    # Lichess provides inaccuracy/mistake/blunder counts + acpl
    return analysis


def _time_control(game):
    clock = game.get("clock")
    if not clock:
        return game.get("speed", "unknown")
    initial = clock.get("initial", 0) // 60
    increment = clock.get("increment", 0)
    return f"{initial}+{increment}"


def _opening(game):
    opening = game.get("opening")
    if not opening:
        return "Unknown"
    return f"{opening.get('name', '?')} ({opening.get('eco', '?')})"


def _game_url(game):
    return f"https://lichess.org/{game['id']}"


def _played_at(game):
    ts = game.get("createdAt")
    if ts:
        return datetime.fromtimestamp(ts / 1000, tz=timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    return "?"


def summarise_game(game, observed_user):
    """Return a dict with all relevant summary fields."""
    side = _side(game, observed_user)
    opp_name, opp_rating = _opponent(game, side)
    analysis = _accuracy(game, side)
    player_rating = game.get("players", {}).get(side, {}).get("rating", "?")

    summary = {
        "game_id": game["id"],
        "url": _game_url(game),
        "played_at": _played_at(game),
        "played_at_ts": game.get("createdAt", 0),
        "time_control": _time_control(game),
        "speed": game.get("speed", "?"),
        "variant": game.get("variant", "standard"),
        "rated": game.get("rated", False),
        "opening": _opening(game),
        "side": side,
        "player_rating": player_rating,
        "opponent": opp_name,
        "opponent_rating": opp_rating,
        "result": _result_text(game, side),
        "status": game.get("status", "?"),
        "moves_count": len(game.get("moves", "").split()) if game.get("moves") else 0,
        "pgn": game.get("pgn", ""),
    }

    if analysis:
        summary["acpl"] = analysis.get("acpl", "?")
        summary["inaccuracies"] = analysis.get("inaccuracy", 0)
        summary["mistakes"] = analysis.get("mistake", 0)
        summary["blunders"] = analysis.get("blunder", 0)
    else:
        summary["acpl"] = "N/A"
        summary["inaccuracies"] = "N/A"
        summary["mistakes"] = "N/A"
        summary["blunders"] = "N/A"

    return summary


def format_summary_text(s):
    """Format a summary dict into a readable plain-text block."""
    lines = [
        f"Game: {s['url']}",
        f"Played: {s['played_at']}  |  Time Control: {s['time_control']} ({s['speed']})",
        f"Variant: {s['variant']}  |  Rated: {'Yes' if s['rated'] else 'No'}",
        f"Opening: {s['opening']}",
        f"",
        f"Player ({s['side'].title()}): {s['player_rating']}",
        f"Opponent: {s['opponent']} ({s['opponent_rating']})",
        f"Result: {s['result']}",
        f"Moves: {s['moves_count']}",
        f"",
        f"--- Analysis ---",
        f"Avg Centipawn Loss: {s['acpl']}",
        f"Inaccuracies: {s['inaccuracies']}",
        f"Mistakes: {s['mistakes']}",
        f"Blunders: {s['blunders']}",
    ]
    return "\n".join(lines)


def format_summary_html(s):
    """Format a summary dict into an HTML block for email."""
    analysis_color = "#27ae60" if s["result"].startswith("Won") else "#e74c3c" if s["result"].startswith("Lost") else "#f39c12"
    return f"""
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #ddd;border-radius:8px;overflow:hidden;">
      <div style="background:{analysis_color};color:#fff;padding:12px 16px;">
        <h2 style="margin:0;">{s['result']}</h2>
        <p style="margin:4px 0 0;">vs {s['opponent']} ({s['opponent_rating']})</p>
      </div>
      <div style="padding:16px;">
        <table style="width:100%;border-collapse:collapse;">
          <tr><td style="padding:4px 8px;color:#888;">Played</td><td>{s['played_at']}</td></tr>
          <tr><td style="padding:4px 8px;color:#888;">Time Control</td><td>{s['time_control']} ({s['speed']})</td></tr>
          <tr><td style="padding:4px 8px;color:#888;">Opening</td><td>{s['opening']}</td></tr>
          <tr><td style="padding:4px 8px;color:#888;">Side / Rating</td><td>{s['side'].title()} ({s['player_rating']})</td></tr>
          <tr><td style="padding:4px 8px;color:#888;">Moves</td><td>{s['moves_count']}</td></tr>
          <tr><td colspan="2" style="padding:8px 0;"><hr style="border:none;border-top:1px solid #eee;"></td></tr>
          <tr><td style="padding:4px 8px;color:#888;">Avg Centipawn Loss</td><td>{s['acpl']}</td></tr>
          <tr><td style="padding:4px 8px;color:#888;">Inaccuracies</td><td>{s['inaccuracies']}</td></tr>
          <tr><td style="padding:4px 8px;color:#888;">Mistakes</td><td>{s['mistakes']}</td></tr>
          <tr><td style="padding:4px 8px;color:#888;">Blunders</td><td>{s['blunders']}</td></tr>
        </table>
        <p style="margin-top:12px;"><a href="{s['url']}" style="color:#1a73e8;">View game on Lichess →</a></p>
      </div>
    </div>
    """
