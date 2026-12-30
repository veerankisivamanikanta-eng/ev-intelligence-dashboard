"""
Module status registry for EV Intelligence FastAPI backend.

All 8 primary modules are now implemented without fake predictions or fabricated data.
"""

from fastapi import APIRouter

router = APIRouter(tags=["Modules"])


@router.get("/api/modules", summary="List implemented backend modules")
def list_planned_modules() -> dict:
    return {
        "implemented": [
            "Authentication (/api/auth)",
            "Health Check (/health)",
            "Dataset Management (/api/datasets)",
            "Battery Monitoring (/api/battery)",
            "ML Predictions (/api/predictions)",
            "Smart Charging Recommendations (/api/charging/recommend)",
            "Cybersecurity Anomaly Detection (/api/cybersecurity)",
            "Analytics & Reports (/api/analytics)",
        ],
        "planned": [],
    }
