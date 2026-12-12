from functools import lru_cache

from app.config import get_settings
from app.services.cache import TTLCache
from app.services.email_service import EmailService
from app.services.github_service import GitHubService
from app.services.leetcode_service import LeetCodeService


@lru_cache
def get_cache() -> TTLCache:
    settings = get_settings()
    return TTLCache(
        ttl_seconds=settings.cache_ttl_seconds,
        max_entries=settings.cache_max_entries,
        refresh_cooldown_seconds=settings.refresh_cooldown_seconds,
    )


@lru_cache
def get_leetcode_service() -> LeetCodeService:
    return LeetCodeService(settings=get_settings(), cache=get_cache())


@lru_cache
def get_github_service() -> GitHubService:
    return GitHubService(settings=get_settings(), cache=get_cache())


@lru_cache
def get_email_service() -> EmailService:
    return EmailService(settings=get_settings())
