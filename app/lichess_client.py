import json
import logging

import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

logger = logging.getLogger(__name__)


class LichessClient:
    """Thin wrapper around the Lichess public API."""

    def __init__(self, config):
        self.base = config.lichess_api_base
        self.user = config.observed_account
        self.session = requests.Session()
        self.session.headers.update({"Accept": "application/x-ndjson"})

        # Retry on connection errors and 429/5xx responses
        retry = Retry(
            total=3,
            backoff_factor=1,
            status_forcelist=[429, 500, 502, 503, 504],
            allowed_methods=["GET"],
        )
        self.session.mount("https://", HTTPAdapter(max_retries=retry))
        self.session.mount("http://", HTTPAdapter(max_retries=retry))

    # ------------------------------------------------------------------ #
    #  Public helpers
    # ------------------------------------------------------------------ #
    def get_recent_games(self, max_games=10, with_analysis=True):
        """Return the last *max_games* finished games for the observed user.

        Lichess returns games newest-first by default.
        Each game is enriched with ``analysis`` (accuracy / move evaluations)
        when *with_analysis* is True **and** server-side analysis exists.
        """
        url = f"{self.base}/games/user/{self.user}"
        params = {
            "max": max_games,
            "pgnInJson": True,
            "clocks": True,
            "evals": True,
            "opening": True,
        }
        if with_analysis:
            params["analysed"] = True

        resp = self.session.get(url, params=params, stream=True, timeout=30)
        resp.raise_for_status()

        games = []
        for line in resp.iter_lines():
            if line:
                games.append(json.loads(line))
        return games

    def get_game(self, game_id):
        """Fetch a single game by ID using the same format as get_recent_games."""
        url = f"{self.base}/games/user/{self.user}"
        params = {
            "max": 1000,
            "pgnInJson": True,
            "clocks": True,
            "evals": True,
            "opening": True,
            "analysed": True,
        }
        resp = self.session.get(url, params=params, stream=True, timeout=30)
        resp.raise_for_status()

        for line in resp.iter_lines():
            if line:
                game = json.loads(line)
                if game["id"] == game_id:
                    return game

        logger.warning("Game %s not found in recent games", game_id)
        return None
