"""
Prediction API routes for EV Intelligence ML models (SOC, SOH, RUL).

Never trains models on backend startup and never returns fabricated predictions.
When no trained artifact exists for a requested task, responds honestly with HTTP 503.
"""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from app.core.security import get_current_user

from app.ml.inference import (
    ModelNotTrainedError,
    get_all_model_statuses,
    run_task_prediction,
)

router = APIRouter(
    prefix="/api/predictions",
    tags=["ML Predictions"],
    dependencies=[Depends(get_current_user)],
)


class PredictionRequest(BaseModel):
    """Generic numeric feature dictionary validated against the trained pipeline's schema."""

    features: dict[str, float] = Field(
        ...,
        description="Key-value mapping matching the trained model's required feature names.",
    )


@router.get("/status", summary="Get actual training status and evaluation metrics for SOC/SOH/RUL")
def prediction_status() -> dict[str, Any]:
    return get_all_model_statuses()


def _execute_prediction(task: str, features: dict[str, float]) -> dict[str, Any]:
    try:
        return run_task_prediction(task, features)
    except ModelNotTrainedError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc


@router.post("/soc", summary="Predict State of Charge (SOC) using trained model")
def predict_soc(payload: PredictionRequest) -> dict[str, Any]:
    return _execute_prediction("soc", payload.features)


@router.post("/soh", summary="Estimate State of Health (SOH) using trained model")
def predict_soh(payload: PredictionRequest) -> dict[str, Any]:
    return _execute_prediction("soh", payload.features)


@router.post("/rul", summary="Estimate Remaining Useful Life (RUL) using trained model")
def predict_rul(payload: PredictionRequest) -> dict[str, Any]:
    return _execute_prediction("rul", payload.features)
