from .health import router as health_router
from .auth import router as auth_router
from .air_quality import router as air_quality_router
from .weather import router as weather_router
from .locations import router as locations_router
from .users import router as users_router
from .recommendations import router as recommendations_router
from .planner import router as planner_router
from .indoor import router as indoor_router
from .impact import router as impact_router
from .simulator import router as simulator_router
from .activities import router as activities_router
from .community import router as community_router

__all__ = [
    "health_router",
    "auth_router",
    "air_quality_router",
    "weather_router",
    "locations_router",
    "users_router",
    "recommendations_router",
    "planner_router",
    "indoor_router",
    "impact_router",
    "simulator_router",
    "activities_router",
    "community_router",
]
