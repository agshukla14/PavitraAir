from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field


class UserParticipationItem(BaseModel):
    participation_id: int
    progress_value: float
    target_value: float
    unit: str
    progress_percentage: float
    is_completed: bool
    co2_saved_kg: float
    joined_at: datetime
    completed_at: Optional[datetime] = None


class CommunityChallengeItem(BaseModel):
    id: int
    slug: str
    title: str
    description: str
    category: str  # 'transport', 'indoor_air', 'household', 'emission_reduction'
    target_value: float
    unit: str
    co2_impact_per_unit_kg: float
    total_co2_potential_kg: float
    duration_days: int
    difficulty: str
    is_active: bool
    participant_count: int
    user_participation: Optional[UserParticipationItem] = None


class CommunityCollectiveImpact(BaseModel):
    total_members: int
    active_enrollments: int
    total_completed_challenges: int
    total_co2_saved_kg: float
    tree_seedlings_equivalent: float
    impact_disclaimer: str


class LeaderboardEntry(BaseModel):
    rank: int
    user_id: int
    display_name: str
    completed_challenges: int
    active_challenges: int
    total_co2_saved_kg: float
    is_current_user: bool = False


class CommunityOverviewResponse(BaseModel):
    collective_impact: CommunityCollectiveImpact
    challenges: List[CommunityChallengeItem]
    leaderboard: List[LeaderboardEntry]
    current_user_rank: Optional[int] = None
    privacy_assurance: str


class LogProgressRequest(BaseModel):
    increment: float = Field(
        default=1.0,
        gt=0.0,
        le=100.0,
        description="Progress increment to log (e.g. +1 trip, +1 day, +0.5 kg)",
    )


class LogProgressResponse(BaseModel):
    challenge: CommunityChallengeItem
    new_progress_value: float
    is_completed: bool
    co2_saved_increment_kg: float
