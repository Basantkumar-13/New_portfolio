from datetime import datetime
from pydantic import BaseModel, Field


class GitHubProfileResponse(BaseModel):
    username: str
    name: str | None = None
    bio: str | None = None
    avatar_url: str | None = None
    html_url: str
    company: str | None = None
    location: str | None = None
    blog: str | None = None
    followers: int = 0
    following: int = 0
    public_repos: int = 0
    public_gists: int = 0
    created_at: datetime | None = None
    updated_at: datetime | None = None
    cached: bool = False
    last_updated: datetime


class GitHubLanguageStat(BaseModel):
    language: str
    repos_count: int = 0
    percentage: float = 0.0


class GitHubRepositoryItem(BaseModel):
    id: int
    name: str
    full_name: str
    description: str | None = None
    html_url: str
    homepage: str | None = None
    language: str | None = None
    stargazers_count: int = 0
    forks_count: int = 0
    open_issues_count: int = 0
    topics: list[str] = Field(default_factory=list)
    is_fork: bool = False
    created_at: datetime | None = None
    updated_at: datetime | None = None
    pushed_at: datetime | None = None


class GitHubRepositoriesResponse(BaseModel):
    username: str
    total_repositories: int = 0
    own_repositories: int = 0
    total_stars: int = 0
    total_forks: int = 0
    languages: list[GitHubLanguageStat] = Field(default_factory=list)
    repositories: list[GitHubRepositoryItem] = Field(default_factory=list)
    cached: bool = False
    last_updated: datetime


class GitHubActivityItem(BaseModel):
    id: str
    type: str
    repo_name: str
    repo_url: str
    summary: str
    commits_count: int = 0
    created_at: datetime


class GitHubActivityResponse(BaseModel):
    username: str
    events: list[GitHubActivityItem] = Field(default_factory=list)
    cached: bool = False
    last_updated: datetime


class GitHubContributionDay(BaseModel):
    date: str
    count: int = 0
    level: int = 0


class GitHubMonthlyVelocity(BaseModel):
    month: str
    commits: int = 0
    reviews: int = 0


class GitHubContributionsResponse(BaseModel):
    username: str
    available: bool = False
    source: str = "unavailable"
    requires_token: bool = False
    note: str | None = None
    total_contributions: int | None = None
    total_commit_contributions: int | None = None
    total_pr_contributions: int | None = None
    total_issue_contributions: int | None = None
    total_review_contributions: int | None = None
    monthly_velocity: list[GitHubMonthlyVelocity] = Field(default_factory=list)
    calendar: list[GitHubContributionDay] = Field(default_factory=list)
    cached: bool = False
    last_updated: datetime
