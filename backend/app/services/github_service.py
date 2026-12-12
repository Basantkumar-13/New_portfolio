from __future__ import annotations

import logging
import re
from collections import Counter, defaultdict
from datetime import datetime
from typing import Any

import httpx
from fastapi import HTTPException, status

from app.config import Settings
from app.schemas.github import (
    GitHubActivityItem,
    GitHubActivityResponse,
    GitHubContributionDay,
    GitHubContributionsResponse,
    GitHubLanguageStat,
    GitHubMonthlyVelocity,
    GitHubProfileResponse,
    GitHubRepositoriesResponse,
    GitHubRepositoryItem,
)
from app.security import GITHUB_REPO_RE, GITHUB_USERNAME_RE, resolve_allowed_username, sanitize_external_url
from app.services.cache import TTLCache

logger = logging.getLogger(__name__)


GITHUB_CONTRIBUTIONS_QUERY = """
query($username: String!) {
  user(login: $username) {
    contributionsCollection {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      totalPullRequestReviewContributions
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
          }
        }
      }
    }
  }
}
"""

CONTRIBUTION_LEVEL_MAP = {
    "NONE": 0,
    "FIRST_QUARTILE": 1,
    "SECOND_QUARTILE": 2,
    "THIRD_QUARTILE": 3,
    "FOURTH_QUARTILE": 4,
}


class GitHubService:
    """Service for querying and caching public GitHub profile, repository, and contribution data."""

    def __init__(self, settings: Settings, cache: TTLCache) -> None:
        self.settings = settings
        self.cache = cache

    def _headers(self) -> dict[str, str]:
        headers = {
            "Accept": "application/vnd.github+json",
            "User-Agent": "PortfolioAnalytics/1.0",
            "X-GitHub-Api-Version": "2022-11-28",
        }
        if self.settings.github_token:
            headers["Authorization"] = f"Bearer {self.settings.github_token}"
        return headers

    def _resolve_username(self, username: str | None) -> str:
        return resolve_allowed_username(
            username,
            configured=self.settings.github_username,
            allow_override=self.settings.allow_username_override,
            pattern=GITHUB_USERNAME_RE,
            label="GitHub",
        )

    async def _rest_get(self, path: str, params: dict[str, Any] | None = None) -> Any:
        url = f"{self.settings.github_api_base}{path}"
        try:
            async with httpx.AsyncClient(
                timeout=self.settings.http_timeout_seconds,
                follow_redirects=False,
            ) as client:
                response = await client.get(url, headers=self._headers(), params=params)
        except httpx.TimeoutException as exc:
            raise HTTPException(
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
                detail="Timed out while querying GitHub REST API.",
            ) from exc
        except httpx.HTTPError as exc:
            logger.warning("GitHub REST HTTP error: %s", exc)
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Unable to reach GitHub REST API.",
            ) from exc

        if response.status_code == 404:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="GitHub resource or user was not found.",
            )
        if response.status_code in (403, 429):
            remaining = response.headers.get("X-RateLimit-Remaining")
            if remaining == "0" or response.status_code == 429:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="GitHub API rate limit exceeded. Add GITHUB_TOKEN in backend/.env for higher limits.",
                )
        if response.status_code >= 400:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"GitHub REST API returned status {response.status_code}.",
            )

        return response.json()

    async def get_profile(
        self, username: str | None = None, force_refresh: bool = False
    ) -> GitHubProfileResponse:
        target_user = self._resolve_username(username)
        cache_key = f"github:profile:{target_user.lower()}"

        data, fetched_at, cached = await self.cache.get_or_fetch(
            cache_key,
            lambda: self._rest_get(f"/users/{target_user}"),
            force_refresh=force_refresh,
        )

        return GitHubProfileResponse(
            username=data["login"],
            name=data.get("name"),
            bio=data.get("bio"),
            avatar_url=sanitize_external_url(data.get("avatar_url")),
            html_url=sanitize_external_url(data.get("html_url")) or f"https://github.com/{target_user}",
            company=data.get("company"),
            location=data.get("location"),
            blog=sanitize_external_url(data.get("blog"), allow_http=True),
            followers=int(data.get("followers") or 0),
            following=int(data.get("following") or 0),
            public_repos=int(data.get("public_repos") or 0),
            public_gists=int(data.get("public_gists") or 0),
            created_at=data.get("created_at"),
            updated_at=data.get("updated_at"),
            cached=cached,
            last_updated=fetched_at,
        )

    async def get_repositories(
        self, username: str | None = None, force_refresh: bool = False
    ) -> GitHubRepositoriesResponse:
        target_user = self._resolve_username(username)
        cache_key = f"github:repos:{target_user.lower()}"

        raw_repos, fetched_at, cached = await self.cache.get_or_fetch(
            cache_key,
            lambda: self._rest_get(
                f"/users/{target_user}/repos",
                params={"per_page": 100, "sort": "updated", "type": "owner"},
            ),
            force_refresh=force_refresh,
        )

        items: list[GitHubRepositoryItem] = []
        lang_counter: Counter[str] = Counter()
        total_stars = 0
        total_forks = 0
        own_repos = 0

        for repo in raw_repos:
            is_fork = bool(repo.get("fork"))
            stars = int(repo.get("stargazers_count") or 0)
            forks = int(repo.get("forks_count") or 0)
            language = repo.get("language")

            total_stars += stars
            total_forks += forks
            if not is_fork:
                own_repos += 1
                if language:
                    lang_counter[language] += 1

            items.append(
                GitHubRepositoryItem(
                    id=int(repo["id"]),
                    name=repo["name"],
                    full_name=repo["full_name"],
                    description=repo.get("description"),
                    html_url=sanitize_external_url(repo.get("html_url")) or f"https://github.com/{target_user}",
                    homepage=sanitize_external_url(repo.get("homepage"), allow_http=True),
                    language=language,
                    stargazers_count=stars,
                    forks_count=forks,
                    open_issues_count=int(repo.get("open_issues_count") or 0),
                    topics=list(repo.get("topics") or []),
                    is_fork=is_fork,
                    created_at=repo.get("created_at"),
                    updated_at=repo.get("updated_at"),
                    pushed_at=repo.get("pushed_at"),
                )
            )

        total_lang_repos = sum(lang_counter.values())
        languages = [
            GitHubLanguageStat(
                language=lang,
                repos_count=count,
                percentage=round((count / total_lang_repos) * 100, 1) if total_lang_repos else 0.0,
            )
            for lang, count in lang_counter.most_common()
        ]

        return GitHubRepositoriesResponse(
            username=target_user,
            total_repositories=len(items),
            own_repositories=own_repos,
            total_stars=total_stars,
            total_forks=total_forks,
            languages=languages,
            repositories=items,
            cached=cached,
            last_updated=fetched_at,
        )

    @staticmethod
    def _summarize_event(event: dict[str, Any]) -> tuple[str, int]:
        event_type = event.get("type") or "Event"
        payload = event.get("payload") or {}
        repo_name = (event.get("repo") or {}).get("name") or "repository"

        if event_type == "PushEvent":
            commits = payload.get("commits") or []
            size = int(payload.get("size") or len(commits) or 0)
            if size > 0:
                return f"Pushed {size} commit(s) to {repo_name}", size
            return f"Pushed commit(s) to {repo_name}", 0
        if event_type == "PullRequestEvent":
            action = payload.get("action") or "updated"
            return f"{action.capitalize()} a pull request in {repo_name}", 0
        if event_type == "CreateEvent":
            ref_type = payload.get("ref_type") or "resource"
            ref = payload.get("ref")
            suffix = f" ({ref})" if ref else ""
            return f"Created {ref_type}{suffix} in {repo_name}", 0
        if event_type == "IssuesEvent":
            action = payload.get("action") or "updated"
            return f"{action.capitalize()} an issue in {repo_name}", 0
        if event_type == "WatchEvent":
            return f"Starred {repo_name}", 0
        if event_type == "ForkEvent":
            return f"Forked {repo_name}", 0
        if event_type == "IssueCommentEvent":
            return f"Commented on issue in {repo_name}", 0
        if event_type == "ReleaseEvent":
            action = payload.get("action") or "published"
            return f"{action.capitalize()} a release in {repo_name}", 0

        return f"{event_type.replace('Event', '')} activity in {repo_name}", 0

    async def get_activity(
        self, username: str | None = None, force_refresh: bool = False
    ) -> GitHubActivityResponse:
        target_user = self._resolve_username(username)
        cache_key = f"github:activity:{target_user.lower()}"

        raw_events, fetched_at, cached = await self.cache.get_or_fetch(
            cache_key,
            lambda: self._rest_get(
                f"/users/{target_user}/events/public",
                params={"per_page": 30},
            ),
            force_refresh=force_refresh,
        )

        events: list[GitHubActivityItem] = []
        for event in raw_events:
            repo_name = str((event.get("repo") or {}).get("name") or "").strip()
            safe_repo_path = repo_name if GITHUB_REPO_RE.fullmatch(repo_name) else ""
            summary, commits_count = self._summarize_event(event)
            events.append(
                GitHubActivityItem(
                    id=str(event["id"]),
                    type=str(event.get("type") or "Event"),
                    repo_name=repo_name,
                    repo_url=f"https://github.com/{safe_repo_path}" if safe_repo_path else f"https://github.com/{target_user}",
                    summary=summary,
                    commits_count=commits_count,
                    created_at=event["created_at"],
                )
            )

        return GitHubActivityResponse(
            username=target_user,
            events=events,
            cached=cached,
            last_updated=fetched_at,
        )

    async def _fetch_graphql_contributions(self, username: str) -> dict[str, Any]:
        headers = self._headers()
        headers["Content-Type"] = "application/json"
        payload = {
            "query": GITHUB_CONTRIBUTIONS_QUERY,
            "variables": {"username": username},
        }
        try:
            async with httpx.AsyncClient(
                timeout=self.settings.http_timeout_seconds,
                follow_redirects=False,
            ) as client:
                response = await client.post(
                    self.settings.github_graphql_url,
                    json=payload,
                    headers=headers,
                )
        except httpx.TimeoutException as exc:
            raise HTTPException(
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
                detail="Timed out while querying GitHub GraphQL API.",
            ) from exc
        except httpx.HTTPError as exc:
            logger.warning("GitHub GraphQL HTTP error: %s", exc)
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Unable to reach GitHub GraphQL API.",
            ) from exc

        if response.status_code == 401:
            logger.warning("GitHub GraphQL authentication failed (401).")
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="GitHub analytics integration authentication error.",
            )
        if response.status_code >= 400:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"GitHub GraphQL API returned status {response.status_code}.",
            )

        body = response.json()
        if body.get("errors"):
            messages = "; ".join(err.get("message", "Unknown GraphQL error") for err in body["errors"])
            logger.warning("GitHub GraphQL error: %s", messages)
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="GitHub GraphQL query failed.",
            )

        user_data = (body.get("data") or {}).get("user")
        if user_data is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"GitHub user '{username}' was not found.",
            )
        return user_data["contributionsCollection"]

    @staticmethod
    def _build_monthly_velocity(days: list[GitHubContributionDay]) -> list[GitHubMonthlyVelocity]:
        month_totals: dict[str, int] = defaultdict(int)
        month_order: list[str] = []
        for day in days:
            if len(day.date) >= 7:
                dt = datetime.strptime(day.date, "%Y-%m-%d")
                label = dt.strftime("%b %y")
                if label not in month_totals:
                    month_order.append(label)
                month_totals[label] += day.count
        return [
            GitHubMonthlyVelocity(month=label, commits=month_totals[label], reviews=0)
            for label in month_order[-6:]
        ]

    async def _fetch_public_contributions(self, username: str) -> dict[str, Any]:
        url = f"https://github.com/users/{username}/contributions"
        try:
            async with httpx.AsyncClient(
                timeout=self.settings.http_timeout_seconds,
                follow_redirects=False,
            ) as client:
                response = await client.get(url, headers={"User-Agent": "PortfolioAnalytics/1.0"})
        except httpx.TimeoutException as exc:
            raise HTTPException(
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
                detail="Timed out while fetching GitHub public contribution calendar.",
            ) from exc
        except httpx.HTTPError as exc:
            logger.warning("GitHub public contributions HTTP error: %s", exc)
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Unable to reach GitHub contribution calendar.",
            ) from exc

        if response.status_code == 404:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"GitHub user '{username}' was not found.",
            )
        if response.status_code >= 400:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"GitHub contributions page returned status {response.status_code}.",
            )

        html = response.text
        total_match = re.search(r"<h2[^>]*>([\s\S]*?)</h2>", html)
        total_contributions: int | None = None
        if total_match:
            heading_text = re.sub(r"\s+", " ", total_match.group(1)).strip()
            num_match = re.search(r"([\d,]+)\s+contribution", heading_text)
            if num_match:
                total_contributions = int(num_match.group(1).replace(",", ""))

        tips = dict(re.findall(r'for="([^"]+)"[^>]*>([\s\S]*?)</tool-tip>', html))
        td_tags = re.findall(r"<td\b[^>]*data-date=[^>]*>", html)

        days: list[GitHubContributionDay] = []
        for tag in td_tags:
            date_m = re.search(r'data-date="(\d{4}-\d{2}-\d{2})"', tag)
            level_m = re.search(r'data-level="([0-4])"', tag)
            id_m = re.search(r'id="([^"]+)"', tag)
            if not date_m:
                continue

            count = 0
            if id_m and id_m.group(1) in tips:
                tip_text = re.sub(r"\s+", " ", tips[id_m.group(1)]).strip()
                cnt_m = re.search(r"^([\d,]+)\s+contribution", tip_text)
                if cnt_m:
                    count = int(cnt_m.group(1).replace(",", ""))

            days.append(
                GitHubContributionDay(
                    date=date_m.group(1),
                    count=count,
                    level=int(level_m.group(1)) if level_m else 0,
                )
            )

        days.sort(key=lambda d: d.date)
        return {
            "total_contributions": total_contributions,
            "days": days,
        }

    async def get_contributions(
        self, username: str | None = None, force_refresh: bool = False
    ) -> GitHubContributionsResponse:
        target_user = self._resolve_username(username)

        if not self.settings.github_token:
            cache_key = f"github:public_contributions:{target_user.lower()}"
            public_data, fetched_at, cached = await self.cache.get_or_fetch(
                cache_key,
                lambda: self._fetch_public_contributions(target_user),
                force_refresh=force_refresh,
            )
            days: list[GitHubContributionDay] = public_data["days"]
            return GitHubContributionsResponse(
                username=target_user,
                available=len(days) > 0,
                source="public_calendar",
                requires_token=True,
                note=(
                    "Using unauthenticated public GitHub contribution calendar. "
                    "Add GITHUB_TOKEN in backend/.env for GraphQL commit, PR, issue, and review breakdowns."
                ),
                total_contributions=public_data["total_contributions"],
                total_commit_contributions=None,
                total_pr_contributions=None,
                total_issue_contributions=None,
                total_review_contributions=None,
                monthly_velocity=self._build_monthly_velocity(days),
                calendar=days,
                cached=cached,
                last_updated=fetched_at,
            )

        cache_key = f"github:contributions:{target_user.lower()}"
        collection, fetched_at, cached = await self.cache.get_or_fetch(
            cache_key,
            lambda: self._fetch_graphql_contributions(target_user),
            force_refresh=force_refresh,
        )

        cal_raw = collection.get("contributionCalendar") or {}
        days = []

        for week in cal_raw.get("weeks") or []:
            for day in week.get("contributionDays") or []:
                date_str = str(day.get("date") or "")
                count = int(day.get("contributionCount") or 0)
                level_name = str(day.get("contributionLevel") or "NONE")
                days.append(
                    GitHubContributionDay(
                        date=date_str,
                        count=count,
                        level=CONTRIBUTION_LEVEL_MAP.get(level_name, 0),
                    )
                )

        return GitHubContributionsResponse(
            username=target_user,
            available=True,
            source="graphql",
            requires_token=False,
            note=None,
            total_contributions=int(cal_raw.get("totalContributions") or 0),
            total_commit_contributions=int(collection.get("totalCommitContributions") or 0),
            total_pr_contributions=int(collection.get("totalPullRequestContributions") or 0),
            total_issue_contributions=int(collection.get("totalIssueContributions") or 0),
            total_review_contributions=int(collection.get("totalPullRequestReviewContributions") or 0),
            monthly_velocity=self._build_monthly_velocity(days),
            calendar=days,
            cached=cached,
            last_updated=fetched_at,
        )
