from fastapi import APIRouter, Depends, Query

from app.dependencies import get_github_service
from app.schemas.github import (
    GitHubActivityResponse,
    GitHubContributionsResponse,
    GitHubProfileResponse,
    GitHubRepositoriesResponse,
)
from app.services.github_service import GitHubService

router = APIRouter(prefix="/api/github", tags=["GitHub"])


@router.get("/profile", response_model=GitHubProfileResponse)
async def get_github_profile(
    username: str | None = Query(default=None, description="Optional GitHub username override"),
    refresh: bool = Query(default=False, description="Bypass 30-minute cache"),
    service: GitHubService = Depends(get_github_service),
) -> GitHubProfileResponse:
    return await service.get_profile(username=username, force_refresh=refresh)


@router.get("/repositories", response_model=GitHubRepositoriesResponse)
async def get_github_repositories(
    username: str | None = Query(default=None, description="Optional GitHub username override"),
    refresh: bool = Query(default=False, description="Bypass 30-minute cache"),
    service: GitHubService = Depends(get_github_service),
) -> GitHubRepositoriesResponse:
    return await service.get_repositories(username=username, force_refresh=refresh)


@router.get("/activity", response_model=GitHubActivityResponse)
async def get_github_activity(
    username: str | None = Query(default=None, description="Optional GitHub username override"),
    refresh: bool = Query(default=False, description="Bypass 30-minute cache"),
    service: GitHubService = Depends(get_github_service),
) -> GitHubActivityResponse:
    return await service.get_activity(username=username, force_refresh=refresh)


@router.get("/contributions", response_model=GitHubContributionsResponse)
async def get_github_contributions(
    username: str | None = Query(default=None, description="Optional GitHub username override"),
    refresh: bool = Query(default=False, description="Bypass 30-minute cache"),
    service: GitHubService = Depends(get_github_service),
) -> GitHubContributionsResponse:
    return await service.get_contributions(username=username, force_refresh=refresh)
