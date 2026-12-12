from fastapi import APIRouter, Depends, Query

from app.dependencies import get_leetcode_service
from app.schemas.leetcode import (
    LeetCodeCalendarResponse,
    LeetCodeContestResponse,
    LeetCodeOverviewResponse,
    LeetCodeProfileResponse,
    LeetCodeRecentSubmissionsResponse,
    LeetCodeSolvedResponse,
)
from app.services.leetcode_service import LeetCodeService

router = APIRouter(prefix="/api/leetcode", tags=["LeetCode"])


@router.get("/profile", response_model=LeetCodeProfileResponse)
async def get_leetcode_profile(
    username: str | None = Query(default=None, description="Optional LeetCode username override"),
    refresh: bool = Query(default=False, description="Bypass 30-minute cache"),
    service: LeetCodeService = Depends(get_leetcode_service),
) -> LeetCodeProfileResponse:
    return await service.get_profile(username=username, force_refresh=refresh)


@router.get("/solved", response_model=LeetCodeSolvedResponse)
async def get_leetcode_solved(
    username: str | None = Query(default=None, description="Optional LeetCode username override"),
    refresh: bool = Query(default=False, description="Bypass 30-minute cache"),
    service: LeetCodeService = Depends(get_leetcode_service),
) -> LeetCodeSolvedResponse:
    return await service.get_solved(username=username, force_refresh=refresh)


@router.get("/calendar", response_model=LeetCodeCalendarResponse)
async def get_leetcode_calendar(
    username: str | None = Query(default=None, description="Optional LeetCode username override"),
    refresh: bool = Query(default=False, description="Bypass 30-minute cache"),
    service: LeetCodeService = Depends(get_leetcode_service),
) -> LeetCodeCalendarResponse:
    return await service.get_calendar(username=username, force_refresh=refresh)


@router.get("/contest", response_model=LeetCodeContestResponse)
async def get_leetcode_contest(
    username: str | None = Query(default=None, description="Optional LeetCode username override"),
    refresh: bool = Query(default=False, description="Bypass 30-minute cache"),
    service: LeetCodeService = Depends(get_leetcode_service),
) -> LeetCodeContestResponse:
    return await service.get_contest(username=username, force_refresh=refresh)


@router.get("/recent-submissions", response_model=LeetCodeRecentSubmissionsResponse)
async def get_leetcode_recent_submissions(
    username: str | None = Query(default=None, description="Optional LeetCode username override"),
    refresh: bool = Query(default=False, description="Bypass 30-minute cache"),
    service: LeetCodeService = Depends(get_leetcode_service),
) -> LeetCodeRecentSubmissionsResponse:
    return await service.get_recent_submissions(username=username, force_refresh=refresh)


@router.get("/overview", response_model=LeetCodeOverviewResponse)
async def get_leetcode_overview(
    username: str | None = Query(default=None, description="Optional LeetCode username override"),
    refresh: bool = Query(default=False, description="Bypass 30-minute cache"),
    service: LeetCodeService = Depends(get_leetcode_service),
) -> LeetCodeOverviewResponse:
    return await service.get_overview(username=username, force_refresh=refresh)
