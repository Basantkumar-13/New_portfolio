from __future__ import annotations

import asyncio
from datetime import datetime, timezone
from time import monotonic
from typing import Any, Awaitable, Callable, TypeVar

T = TypeVar("T")


class TTLCache:
    """Thread/async-safe bounded in-memory TTL cache with per-key lock and refresh cooldown."""

    def __init__(
        self,
        ttl_seconds: int = 1800,
        max_entries: int = 128,
        refresh_cooldown_seconds: int = 120,
    ) -> None:
        self.ttl_seconds = ttl_seconds
        self.max_entries = max(1, max_entries)
        self.refresh_cooldown_seconds = max(0, refresh_cooldown_seconds)
        self._store: dict[str, tuple[float, float, datetime, Any]] = {}
        self._locks: dict[str, asyncio.Lock] = {}

    def _get_lock(self, key: str) -> asyncio.Lock:
        if key not in self._locks:
            self._locks[key] = asyncio.Lock()
        return self._locks[key]

    def _evict_if_needed(self) -> None:
        now_mono = monotonic()
        expired_keys = [k for k, (exp, _, _, _) in self._store.items() if now_mono >= exp]
        for k in expired_keys:
            self._store.pop(k, None)
            lock = self._locks.get(k)
            if lock is not None and not lock.locked():
                self._locks.pop(k, None)

        while len(self._store) >= self.max_entries:
            oldest_key = min(self._store, key=lambda k: self._store[k][1])
            self._store.pop(oldest_key, None)
            lock = self._locks.get(oldest_key)
            if lock is not None and not lock.locked():
                self._locks.pop(oldest_key, None)

    def get(self, key: str, allow_stale: bool = False) -> tuple[Any, datetime] | None:
        entry = self._store.get(key)
        if not entry:
            return None
        expires_at, _, fetched_at, value = entry
        if not allow_stale and monotonic() >= expires_at:
            return None
        return value, fetched_at

    def _is_within_cooldown(self, key: str) -> tuple[Any, datetime] | None:
        if self.refresh_cooldown_seconds <= 0:
            return None
        entry = self._store.get(key)
        if not entry:
            return None
        expires_at, stored_mono, fetched_at, value = entry
        now_mono = monotonic()
        if now_mono < expires_at and (now_mono - stored_mono) < self.refresh_cooldown_seconds:
            return value, fetched_at
        return None

    def set(self, key: str, value: Any) -> datetime:
        if key not in self._store:
            self._evict_if_needed()
        now = datetime.now(timezone.utc)
        now_mono = monotonic()
        self._store[key] = (now_mono + self.ttl_seconds, now_mono, now, value)
        return now

    async def get_or_fetch(
        self,
        key: str,
        fetcher: Callable[[], Awaitable[T]],
        force_refresh: bool = False,
    ) -> tuple[T, datetime, bool]:
        if not force_refresh:
            cached = self.get(key)
            if cached is not None:
                value, fetched_at = cached
                return value, fetched_at, True
        else:
            recent = self._is_within_cooldown(key)
            if recent is not None:
                value, fetched_at = recent
                return value, fetched_at, True

        lock = self._get_lock(key)
        async with lock:
            if not force_refresh:
                cached = self.get(key)
                if cached is not None:
                    value, fetched_at = cached
                    return value, fetched_at, True
            else:
                recent = self._is_within_cooldown(key)
                if recent is not None:
                    value, fetched_at = recent
                    return value, fetched_at, True

            try:
                value = await fetcher()
            except Exception:
                stale = self.get(key, allow_stale=True)
                if stale is not None:
                    stale_value, fetched_at = stale
                    return stale_value, fetched_at, True
                raise

            fetched_at = self.set(key, value)
            return value, fetched_at, False
