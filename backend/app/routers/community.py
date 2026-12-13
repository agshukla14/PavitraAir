import logging

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.i18n import resolve_language
from app.services.community import CommunityEngine

from ..core.database import get_db
from ..core.deps import get_current_user
from ..core.errors import format_error_detail
from ..models.user import User
from ..schemas.common import ApiResponse
from ..schemas.community import (
    CommunityChallengeItem,
    CommunityOverviewResponse,
    LogProgressRequest,
    LogProgressResponse,
)

logger = logging.getLogger("pavitraair.community")

router = APIRouter(prefix="/community", tags=["Community Challenges"])


@router.get(
    "/overview",
    response_model=ApiResponse[CommunityOverviewResponse],
    status_code=status.HTTP_200_OK,
    summary="Get Community Challenges & Impact Overview",
    description="Returns aggregate collective impact, curated challenges with user progress, and privacy-safe leaderboard.",
)
def get_community_overview(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        lang = resolve_language(request, current_user)
        overview = CommunityEngine.get_community_overview(user=current_user, db=db, lang=lang)
        return ApiResponse(
            success=True,
            message="Community challenges overview retrieved successfully.",
            data=overview,
        )
    except Exception as e:
        logger.error(f"Error fetching community overview for user {current_user.id}: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=format_error_detail("Could not retrieve community overview", e),
        )


@router.get(
    "/challenges",
    response_model=ApiResponse[list[CommunityChallengeItem]],
    status_code=status.HTTP_200_OK,
    summary="List All Active Community Challenges",
    description="Lists all available clean-air challenges with participant counts and user enrollment status.",
)
def list_community_challenges(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        lang = resolve_language(request, current_user)
        overview = CommunityEngine.get_community_overview(user=current_user, db=db, lang=lang)
        return ApiResponse(
            success=True,
            message="Community challenges retrieved successfully.",
            data=overview.challenges,
        )
    except Exception as e:
        logger.error(f"Error listing challenges for user {current_user.id}: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=format_error_detail("Could not list community challenges", e),
        )


@router.post(
    "/challenges/{challenge_id}/join",
    response_model=ApiResponse[CommunityChallengeItem],
    status_code=status.HTTP_200_OK,
    summary="Join a Community Challenge",
    description="Enrolls the authenticated user into the specified clean-air challenge.",
)
def join_community_challenge(
    challenge_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        challenge_item = CommunityEngine.join_challenge(
            user=current_user,
            challenge_id=challenge_id,
            db=db,
        )
        return ApiResponse(
            success=True,
            message=f"Successfully joined challenge '{challenge_item.title}'.",
            data=challenge_item,
        )
    except HTTPException:
        raise
    except ValueError as ve:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(ve),
        )
    except Exception as e:
        logger.error(f"Error enrolling user {current_user.id} in challenge {challenge_id}: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=format_error_detail("Could not join challenge", e),
        )


@router.post(
    "/challenges/{challenge_id}/progress",
    response_model=ApiResponse[LogProgressResponse],
    status_code=status.HTTP_200_OK,
    summary="Log Progress on an Enrolled Challenge",
    description="Increments completed units (e.g. +1 trip, +1 session), computes CO2 saved, and updates completion status.",
)
def log_challenge_progress(
    challenge_id: int,
    payload: LogProgressRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        result = CommunityEngine.log_progress(
            user=current_user,
            challenge_id=challenge_id,
            increment=payload.increment,
            db=db,
        )
        return ApiResponse(
            success=True,
            message="Progress logged successfully.",
            data=result,
        )
    except HTTPException:
        raise
    except ValueError as ve:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(ve),
        )
    except Exception as e:
        logger.error(
            f"Error logging progress for user {current_user.id} on challenge {challenge_id}: {e}", exc_info=True
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=format_error_detail("Could not log progress", e),
        )


@router.delete(
    "/challenges/{challenge_id}/leave",
    response_model=ApiResponse[bool],
    status_code=status.HTTP_200_OK,
    summary="Leave a Community Challenge",
    description="Removes the authenticated user's participation from the challenge.",
)
def leave_community_challenge(
    challenge_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        success = CommunityEngine.leave_challenge(
            user=current_user,
            challenge_id=challenge_id,
            db=db,
        )
        msg = "Successfully left challenge." if success else "You were not actively participating in this challenge."
        return ApiResponse(
            success=True,
            message=msg,
            data=success,
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error leaving challenge {challenge_id} for user {current_user.id}: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=format_error_detail("Could not leave challenge", e),
        )
