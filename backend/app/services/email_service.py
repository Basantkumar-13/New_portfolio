from __future__ import annotations

import asyncio
import logging
import smtplib
import ssl
from email.message import EmailMessage

from fastapi import HTTPException, status

from app.config import Settings
from app.schemas.contact import ContactRequest, ContactResponse

logger = logging.getLogger(__name__)


class EmailService:
    """Delivers portfolio contact form messages via configured SMTP credentials."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings

    def _send_sync(self, payload: ContactRequest) -> None:
        if not self.settings.smtp_username or not self.settings.smtp_password:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Direct email delivery is not configured on the backend yet. Set SMTP_USERNAME and SMTP_PASSWORD in backend/.env.",
            )

        msg = EmailMessage()
        msg["Subject"] = f"[Portfolio Contact] {payload.subject}"
        msg["From"] = self.settings.smtp_username
        msg["To"] = self.settings.contact_recipient_email
        msg["Reply-To"] = payload.email
        msg.set_content(
            "\n".join(
                [
                    "New message sent from your portfolio Contact form:",
                    "",
                    f"Name: {payload.name}",
                    f"Email: {payload.email}",
                    f"Subject: {payload.subject}",
                    "",
                    "Message:",
                    payload.message,
                ]
            )
        )

        context = ssl.create_default_context()
        try:
            if self.settings.smtp_use_tls:
                with smtplib.SMTP(
                    self.settings.smtp_host,
                    self.settings.smtp_port,
                    timeout=self.settings.http_timeout_seconds,
                ) as server:
                    server.ehlo()
                    server.starttls(context=context)
                    server.ehlo()
                    server.login(self.settings.smtp_username, self.settings.smtp_password)
                    server.send_message(msg)
            else:
                with smtplib.SMTP_SSL(
                    self.settings.smtp_host,
                    self.settings.smtp_port,
                    timeout=self.settings.http_timeout_seconds,
                    context=context,
                ) as server:
                    server.login(self.settings.smtp_username, self.settings.smtp_password)
                    server.send_message(msg)
        except smtplib.SMTPAuthenticationError as exc:
            logger.warning("SMTP authentication failed: %s", exc)
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Email server authentication failed. Verify SMTP_USERNAME and SMTP_PASSWORD in backend/.env.",
            ) from exc
        except (smtplib.SMTPException, OSError) as exc:
            logger.warning("SMTP send failed: %s", exc)
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Unable to send email through SMTP server right now.",
            ) from exc

    async def send_contact_email(self, payload: ContactRequest) -> ContactResponse:
        # Silently drop bot submissions that fill the hidden honeypot field.
        if payload.website.strip():
            return ContactResponse(
                sent=True,
                detail="Message received.",
            )

        await asyncio.to_thread(self._send_sync, payload)
        return ContactResponse(
            sent=True,
            detail="Your message was sent successfully.",
        )
