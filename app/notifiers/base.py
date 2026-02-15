"""Abstract base class for all notifiers."""

from abc import ABC, abstractmethod


class BaseNotifier(ABC):
    """All notification channels must implement this interface."""

    @abstractmethod
    def notify(self, subject: str, plain_body: str, html_body: str | None = None):
        """Send a notification.

        Args:
            subject: Short subject / title.
            plain_body: Plain-text body.
            html_body: Optional HTML body for rich notifications.
        """

    @abstractmethod
    def is_enabled(self) -> bool:
        """Return True if this notifier is configured and active."""
