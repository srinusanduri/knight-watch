"""Email notifier using SMTP (Gmail by default)."""

import logging
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

from .base import BaseNotifier

logger = logging.getLogger(__name__)


class EmailNotifier(BaseNotifier):

    def __init__(self, config):
        self.config = config

    def is_enabled(self) -> bool:
        return (
            self.config.email_enabled
            and bool(self.config.smtp_password)
            and bool(self.config.email_to)
        )

    def notify(self, subject: str, plain_body: str, html_body: str | None = None):
        if not self.is_enabled():
            logger.warning("Email notifier is not enabled or misconfigured – skipping.")
            return

        full_subject = f"{self.config.email_subject_prefix} {subject}"

        msg = MIMEMultipart("alternative")
        msg["Subject"] = full_subject
        msg["From"] = self.config.email_from
        msg["To"] = ", ".join(self.config.email_to)

        msg.attach(MIMEText(plain_body, "plain"))
        if html_body:
            msg.attach(MIMEText(html_body, "html"))

        try:
            with smtplib.SMTP(self.config.smtp_host, self.config.smtp_port) as server:
                if self.config.smtp_use_tls:
                    server.starttls()
                server.login(self.config.email_from, self.config.smtp_password)
                server.sendmail(
                    self.config.email_from,
                    self.config.email_to,
                    msg.as_string(),
                )
            logger.info("Email sent to %s", self.config.email_to)
        except Exception:
            logger.exception("Failed to send email notification")
