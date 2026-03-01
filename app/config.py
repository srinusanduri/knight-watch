import os
import yaml
from dotenv import load_dotenv


class Config:
    """Loads and provides access to application configuration."""

    def __init__(self, config_path="config.yaml"):
        load_dotenv()
        with open(config_path, "r") as f:
            self._cfg = yaml.safe_load(f)

    # -- app --
    @property
    def app_name(self):
        return self._cfg["app"]["name"]

    @property
    def port(self):
        import os
        return int(os.getenv("PORT", self._cfg["app"]["port"]))

    @property
    def poll_interval(self):
        return self._cfg["app"]["poll_interval_seconds"]

    @property
    def log_level(self):
        return self._cfg["app"]["log_level"]

    # -- lichess --
    @property
    def observed_account(self):
        return self._cfg["lichess"]["observed_account"]

    @property
    def lichess_api_base(self):
        return self._cfg["lichess"]["api_base_url"]

    # -- web --
    @property
    def default_games_count(self):
        return self._cfg["web"]["default_games_count"]

    # -- database --
    @property
    def db_path(self):
        return os.getenv("DB_PATH", self._cfg.get("database", {}).get("path", "data/knight_watch.db"))

    # -- notifications / email --
    @property
    def email_enabled(self):
        return self._cfg["notifications"]["email"]["enabled"]

    @property
    def smtp_host(self):
        return self._cfg["notifications"]["email"]["smtp_host"]

    @property
    def smtp_port(self):
        return self._cfg["notifications"]["email"]["smtp_port"]

    @property
    def smtp_use_tls(self):
        return self._cfg["notifications"]["email"]["use_tls"]

    @property
    def smtp_password(self):
        return os.getenv("SMTP_PASSWORD", "")

    @property
    def email_from(self):
        return self._cfg["notifications"]["email"]["from_address"]

    @property
    def email_to(self):
        return self._cfg["notifications"]["email"]["to_addresses"]

    @property
    def email_subject_prefix(self):
        return self._cfg["notifications"]["email"]["subject_prefix"]
