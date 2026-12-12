from __future__ import annotations

import json
import logging
from datetime import datetime, timezone
from typing import Any
from urllib.parse import quote

import httpx
from fastapi import HTTPException, status

from app.config import Settings
from app.schemas.leetcode import (
    LeetCodeCalendarDay,
    LeetCodeCalendarResponse,
    LeetCodeContestResponse,
    LeetCodeDifficultyStat,
    LeetCodeOverviewResponse,
    LeetCodeProfileResponse,
    LeetCodeRecentSubmissionsResponse,
    LeetCodeSolvedResponse,
    LeetCodeSubmissionItem,
)
from app.security import LEETCODE_SLUG_RE, LEETCODE_USERNAME_RE, resolve_allowed_username
from app.services.cache import TTLCache

logger = logging.getLogger(__name__)


LEETCODE_USER_QUERY = """
query getUserPortfolioData($username: String!, $limit: Int!) {
  matchedUser(username: $username) {
    username
    profile {
      ranking
    }
    submitStats {
      acSubmissionNum {
        difficulty
        count
        submissions
      }
    }
    userCalendar {
      streak
      totalActiveDays
      submissionCalendar
    }
  }
  userContestRanking(username: $username) {
    rating
    globalRanking
    attendedContestsCount
    topPercentage
  }
  recentAcSubmissionList(username: $username, limit: $limit) {
    title
    titleSlug
    timestamp
  }
}
"""


class LeetCodeService:
    """Service for querying and caching public LeetCode profile analytics."""

    def __init__(self, settings: Settings, cache: TTLCache) -> None:
        self.settings = settings
        self.cache = cache

    async def _fetch_raw_bundle(self, clean_username: str) -> dict[str, Any]:
        headers = {
            "Content-Type": "application/json",
            "Referer": "https://leetcode.com",
            "User-Agent": "PortfolioAnalytics/1.0",
        }
        payload = {
            "query": LEETCODE_USER_QUERY,
            "variables": {"username": clean_username, "limit": 10},
        }

        try:
            async with httpx.AsyncClient(
                timeout=self.settings.http_timeout_seconds,
                follow_redirects=False,
            ) as client:
                response = await client.post(
                    self.settings.leetcode_graphql_url,
                    json=payload,
                    headers=headers,
                )
        except httpx.TimeoutException as exc:
            raise HTTPException(
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
                detail="Timed out while querying LeetCode GraphQL API.",
            ) from exc
        except httpx.HTTPError as exc:
            logger.warning("LeetCode HTTP error: %s", exc)
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Unable to reach LeetCode API.",
            ) from exc

        if response.status_code >= 400:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"LeetCode GraphQL returned status {response.status_code}.",
            )

        try:
            body = response.json()
        except ValueError as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Invalid JSON received from LeetCode GraphQL API.",
            ) from exc

        data = body.get("data") or {}
        errors = body.get("errors") or []
        matched_user = data.get("matchedUser")

        if matched_user is None:
            if errors:
                messages = "; ".join(err.get("message", "Unknown GraphQL error") for err in errors)
                if "does not exist" in messages.lower() or "not found" in messages.lower():
                    raise HTTPException(
                        status_code=status.HTTP_404_NOT_FOUND,
                        detail=f"LeetCode user '{clean_username}' was not found.",
                    )
                logger.warning("LeetCode GraphQL error: %s", messages)
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail="LeetCode GraphQL query failed.",
                )
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"LeetCode user '{clean_username}' was not found.",
            )

        return data

    async def _get_bundle(
        self, username: str | None = None, force_refresh: bool = False
    ) -> tuple[dict[str, Any], datetime, bool]:
        target_user = resolve_allowed_username(
            username,
            configured=self.settings.leetcode_username,
            allow_override=self.settings.allow_username_override,
            pattern=LEETCODE_USERNAME_RE,
            label="LeetCode",
        )
        cache_key = f"leetcode:bundle:{target_user.lower()}"
        return await self.cache.get_or_fetch(
            cache_key,
            lambda: self._fetch_raw_bundle(target_user),
            force_refresh=force_refresh,
        )

    @staticmethod
    def _parse_solved(matched_user: dict[str, Any]) -> tuple[int, int, dict[str, int], list[LeetCodeDifficultyStat]]:
        ac_stats = (matched_user.get("submitStats") or {}).get("acSubmissionNum") or []
        by_diff: dict[str, LeetCodeDifficultyStat] = {}
        for item in ac_stats:
            diff = str(item.get("difficulty") or "").strip()
            if not diff:
                continue
            by_diff[diff] = LeetCodeDifficultyStat(
                difficulty=diff,
                count=int(item.get("count") or 0),
                submissions=int(item.get("submissions") or 0),
            )

        easy = by_diff.get("Easy", LeetCodeDifficultyStat(difficulty="Easy")).count
        medium = by_diff.get("Medium", LeetCodeDifficultyStat(difficulty="Medium")).count
        hard = by_diff.get("Hard", LeetCodeDifficultyStat(difficulty="Hard")).count
        all_stat = by_diff.get("All")

        total_solved = all_stat.count if all_stat else (easy + medium + hard)
        total_submissions = (
            all_stat.submissions
            if all_stat
            else sum(stat.submissions for stat in by_diff.values())
        )
        breakdown = [
            by_diff.get("Easy", LeetCodeDifficultyStat(difficulty="Easy")),
            by_diff.get("Medium", LeetCodeDifficultyStat(difficulty="Medium")),
            by_diff.get("Hard", LeetCodeDifficultyStat(difficulty="Hard")),
        ]
        return total_solved, total_submissions, {"easy": easy, "medium": medium, "hard": hard}, breakdown

    @staticmethod
    def _parse_calendar(matched_user: dict[str, Any]) -> tuple[int, int, int, bool, list[LeetCodeCalendarDay]]:
        user_calendar = matched_user.get("userCalendar")
        if not user_calendar:
            return 0, 0, 0, False, []

        streak = int(user_calendar.get("streak") or 0)
        total_active_days = int(user_calendar.get("totalActiveDays") or 0)
        raw_cal = user_calendar.get("submissionCalendar")
        if not raw_cal:
            return streak, total_active_days, 0, False, []

        try:
            parsed = json.loads(raw_cal) if isinstance(raw_cal, str) else raw_cal
        except (ValueError, TypeError):
            return streak, total_active_days, 0, False, []

        if not isinstance(parsed, dict):
            return streak, total_active_days, 0, False, []

        daily_counts: dict[str, tuple[int, int]] = {}
        total_submissions = 0
        for raw_ts, raw_count in parsed.items():
            try:
                ts_int = int(raw_ts)
                count_int = int(raw_count)
            except (ValueError, TypeError):
                continue

            dt = datetime.fromtimestamp(ts_int, tz=timezone.utc)
            date_key = dt.strftime("%Y-%m-%d")
            day_midnight_ts = int(datetime(dt.year, dt.month, dt.day, tzinfo=timezone.utc).timestamp())
            prev_ts, prev_count = daily_counts.get(date_key, (day_midnight_ts, 0))
            daily_counts[date_key] = (prev_ts, prev_count + count_int)
            total_submissions += count_int

        days = [
            LeetCodeCalendarDay(date=date_str, timestamp=ts_val, count=cnt)
            for date_str, (ts_val, cnt) in sorted(daily_counts.items())
        ]
        return streak, total_active_days, total_submissions, True, days

    @staticmethod
    def _parse_contest(
        username: str,
        raw_contest: dict[str, Any] | None,
        fetched_at: datetime,
        cached: bool,
    ) -> LeetCodeContestResponse:
        if not raw_contest:
            return LeetCodeContestResponse(
                username=username,
                has_contest_data=False,
                rating=None,
                global_ranking=None,
                attended_contests_count=0,
                top_percentage=None,
                cached=cached,
                last_updated=fetched_at,
            )

        rating = raw_contest.get("rating")
        global_ranking = raw_contest.get("globalRanking")
        attended = int(raw_contest.get("attendedContestsCount") or 0)
        top_pct = raw_contest.get("topPercentage")
        has_data = attended > 0 or rating is not None

        return LeetCodeContestResponse(
            username=username,
            has_contest_data=has_data,
            rating=round(float(rating), 2) if rating is not None else None,
            global_ranking=int(global_ranking) if global_ranking is not None else None,
            attended_contests_count=attended,
            top_percentage=round(float(top_pct), 2) if top_pct is not None else None,
            cached=cached,
            last_updated=fetched_at,
        )

    @staticmethod
    def _parse_recent_submissions(raw_list: list[dict[str, Any]] | None) -> list[LeetCodeSubmissionItem]:
        if not raw_list:
            return []

        items: list[LeetCodeSubmissionItem] = []
        for entry in raw_list[:10]:
            title = str(entry.get("title") or "").strip()
            slug = str(entry.get("titleSlug") or "").strip()
            raw_ts = entry.get("timestamp")
            if not title or not slug or not LEETCODE_SLUG_RE.fullmatch(slug) or raw_ts is None:
                continue
            try:
                ts_int = int(raw_ts)
            except (ValueError, TypeError):
                continue

            submitted_at = datetime.fromtimestamp(ts_int, tz=timezone.utc)
            items.append(
                LeetCodeSubmissionItem(
                    title=title,
                    title_slug=slug,
                    url=f"https://leetcode.com/problems/{slug}/",
                    timestamp=ts_int,
                    submitted_at=submitted_at,
                )
            )
        return items

    async def get_profile(self, username: str | None = None, force_refresh: bool = False) -> LeetCodeProfileResponse:
        data, fetched_at, cached = await self._get_bundle(username, force_refresh=force_refresh)
        matched_user = data["matchedUser"]
        resolved_username = matched_user["username"]
        ranking = (matched_user.get("profile") or {}).get("ranking")

        return LeetCodeProfileResponse(
            username=resolved_username,
            ranking=int(ranking) if ranking is not None else None,
            profile_url=f"https://leetcode.com/u/{quote(resolved_username, safe='_-')}/",
            cached=cached,
            last_updated=fetched_at,
        )

    async def get_solved(self, username: str | None = None, force_refresh: bool = False) -> LeetCodeSolvedResponse:
        data, fetched_at, cached = await self._get_bundle(username, force_refresh=force_refresh)
        matched_user = data["matchedUser"]
        total_solved, total_submissions, counts, breakdown = self._parse_solved(matched_user)

        return LeetCodeSolvedResponse(
            username=matched_user["username"],
            total_solved=total_solved,
            total_submissions=total_submissions,
            easy=counts["easy"],
            medium=counts["medium"],
            hard=counts["hard"],
            breakdown=breakdown,
            cached=cached,
            last_updated=fetched_at,
        )

    async def get_calendar(self, username: str | None = None, force_refresh: bool = False) -> LeetCodeCalendarResponse:
        data, fetched_at, cached = await self._get_bundle(username, force_refresh=force_refresh)
        matched_user = data["matchedUser"]
        streak, active_days, total_submissions, available, days = self._parse_calendar(matched_user)

        return LeetCodeCalendarResponse(
            username=matched_user["username"],
            streak=streak,
            total_active_days=active_days,
            total_submissions=total_submissions,
            available=available,
            calendar=days,
            cached=cached,
            last_updated=fetched_at,
        )

    async def get_contest(self, username: str | None = None, force_refresh: bool = False) -> LeetCodeContestResponse:
        data, fetched_at, cached = await self._get_bundle(username, force_refresh=force_refresh)
        matched_user = data["matchedUser"]
        return self._parse_contest(
            matched_user["username"],
            data.get("userContestRanking"),
            fetched_at,
            cached,
        )

    async def get_recent_submissions(
        self, username: str | None = None, force_refresh: bool = False
    ) -> LeetCodeRecentSubmissionsResponse:
        data, fetched_at, cached = await self._get_bundle(username, force_refresh=force_refresh)
        matched_user = data["matchedUser"]
        submissions = self._parse_recent_submissions(data.get("recentAcSubmissionList"))

        return LeetCodeRecentSubmissionsResponse(
            username=matched_user["username"],
            submissions=submissions,
            cached=cached,
            last_updated=fetched_at,
        )

    async def get_overview(self, username: str | None = None, force_refresh: bool = False) -> LeetCodeOverviewResponse:
        data, fetched_at, cached = await self._get_bundle(username, force_refresh=force_refresh)
        matched_user = data["matchedUser"]
        resolved_username = matched_user["username"]
        ranking = (matched_user.get("profile") or {}).get("ranking")

        total_solved, total_submissions, counts, breakdown = self._parse_solved(matched_user)
        streak, active_days, _, cal_available, days = self._parse_calendar(matched_user)
        contest = self._parse_contest(
            resolved_username,
            data.get("userContestRanking"),
            fetched_at,
            cached,
        )
        submissions = self._parse_recent_submissions(data.get("recentAcSubmissionList"))

        return LeetCodeOverviewResponse(
            username=resolved_username,
            ranking=int(ranking) if ranking is not None else None,
            profile_url=f"https://leetcode.com/u/{quote(resolved_username, safe='_-')}/",
            total_solved=total_solved,
            total_submissions=total_submissions,
            easy=counts["easy"],
            medium=counts["medium"],
            hard=counts["hard"],
            breakdown=breakdown,
            contest=contest,
            streak=streak,
            total_active_days=active_days,
            calendar_available=cal_available,
            calendar=days,
            recent_submissions=submissions,
            cached=cached,
            last_updated=fetched_at,
        )
