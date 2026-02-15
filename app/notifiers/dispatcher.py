"""Notification dispatcher – fans out to all registered notifiers."""

import logging

logger = logging.getLogger(__name__)


class NotificationDispatcher:
    """Registry of notifiers. Call ``dispatch`` to fan out to all enabled channels."""

    def __init__(self):
        self._notifiers = []

    def register(self, notifier):
        if notifier.is_enabled():
            self._notifiers.append(notifier)
            logger.info("Registered notifier: %s", type(notifier).__name__)
        else:
            logger.info("Skipped disabled notifier: %s", type(notifier).__name__)

    def dispatch(self, subject: str, plain_body: str, html_body: str | None = None):
        for n in self._notifiers:
            try:
                n.notify(subject, plain_body, html_body)
            except Exception:
                logger.exception("Notifier %s failed", type(n).__name__)
