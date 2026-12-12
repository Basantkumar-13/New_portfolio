from datetime import datetime
from pydantic import BaseModel, Field


class LeetCodeDifficultyStat(BaseModel):
    difficulty: str
    count: int = 0
    submissions: int = 0


class LeetCodeProfileResponse(BaseModel):
    username: str
    ranking: int | None = None
    profile_url: str
    cached: bool = False
    last_updated: datetime


class LeetCodeSolvedResponse(BaseModel):
    username: str
    total_solved: int = 0
    total_submissions: int = 0
    easy: int = 0
    medium: int = 0
    hard: int = 0
    breakdown: list[LeetCodeDifficultyStat] = Field(default_factory=list)
    cached: bool = False
    last_updated: datetime


class LeetCodeCalendarDay(BaseModel):
    date: str
    timestamp: int
    count: int


class LeetCodeCalendarResponse(BaseModel):
    username: str
    streak: int = 0
    total_active_days: int = 0
    total_submissions: int = 0
    available: bool = True
    calendar: list[LeetCodeCalendarDay] = Field(default_factory=list)
    cached: bool = False
    last_updated: datetime


class LeetCodeContestResponse(BaseModel):
    username: str
    has_contest_data: bool = False
    rating: float | None = None
    global_ranking: int | None = None
    attended_contests_count: int = 0
    top_percentage: float | None = None
    cached: bool = False
    last_updated: datetime


class LeetCodeSubmissionItem(BaseModel):
    title: str
    title_slug: str
    url: str
    timestamp: int
    submitted_at: datetime


class LeetCodeRecentSubmissionsResponse(BaseModel):
    username: str
    submissions: list[LeetCodeSubmissionItem] = Field(default_factory=list)
    cached: bool = False
    last_updated: datetime


class LeetCodeOverviewResponse(BaseModel):
    username: str
    ranking: int | None = None
    profile_url: str
    total_solved: int = 0
    total_submissions: int = 0
    easy: int = 0
    medium: int = 0
    hard: int = 0
    breakdown: list[LeetCodeDifficultyStat] = Field(default_factory=list)
    contest: LeetCodeContestResponse
    streak: int = 0
    total_active_days: int = 0
    calendar_available: bool = True
    calendar: list[LeetCodeCalendarDay] = Field(default_factory=list)
    recent_submissions: list[LeetCodeSubmissionItem] = Field(default_factory=list)
    cached: bool = False
    last_updated: datetime
