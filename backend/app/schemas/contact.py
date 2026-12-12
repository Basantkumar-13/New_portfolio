from __future__ import annotations

import re
from pydantic import BaseModel, Field, field_validator

EMAIL_RE = re.compile(r"^[^@\s\r\n]+@[^@\s\r\n]+\.[^@\s\r\n]+$")


class ContactRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=80)
    email: str = Field(..., min_length=5, max_length=120)
    subject: str = Field(..., min_length=2, max_length=150)
    message: str = Field(..., min_length=10, max_length=3000)
    website: str = Field(default="", max_length=200)

    @field_validator("name", "subject")
    @classmethod
    def _no_header_newlines(cls, value: str) -> str:
        cleaned = value.strip()
        if "\r" in cleaned or "\n" in cleaned:
            raise ValueError("Line breaks are not allowed in this field.")
        return cleaned

    @field_validator("email")
    @classmethod
    def _validate_email(cls, value: str) -> str:
        cleaned = value.strip()
        if not EMAIL_RE.fullmatch(cleaned):
            raise ValueError("Please enter a valid email address.")
        return cleaned

    @field_validator("message")
    @classmethod
    def _clean_message(cls, value: str) -> str:
        return value.strip()


class ContactResponse(BaseModel):
    sent: bool
    detail: str
