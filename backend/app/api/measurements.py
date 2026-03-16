"""Body measurements API routes."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.deps import CurrentUser
from app.database import get_db
from app.models.body_measurement import BodyMeasurement
from app.schemas.body_measurement import (
    BodyMeasurementCreate,
    BodyMeasurementResponse,
    BodyMeasurementUpdate,
)

router = APIRouter(prefix="/measurements", tags=["measurements"])


def _has_any_value(data: BodyMeasurementCreate) -> bool:
    """Check if at least one measurement value is provided."""
    return any(
        v is not None
        for v in [
            data.weight_kg,
            data.waist_cm,
            data.chest_cm,
            data.hip_cm,
            data.neck_cm,
            data.bicep_cm,
            data.thigh_cm,
            data.body_fat_percent,
        ]
    ) or (data.notes and data.notes.strip())


@router.get("", response_model=list[BodyMeasurementResponse])
async def list_measurements(
    current_user: CurrentUser,
    db: Annotated[AsyncSession, Depends(get_db)],
    limit: int = Query(100, ge=1, le=365),
) -> list[BodyMeasurementResponse]:
    """List body measurements, most recent first."""
    stmt = (
        select(BodyMeasurement)
        .where(BodyMeasurement.user_id == current_user.id)
        .order_by(BodyMeasurement.measured_at.desc())
        .limit(limit)
    )
    result = await db.execute(stmt)
    measurements = list(result.scalars().all())
    return [BodyMeasurementResponse.model_validate(m) for m in measurements]


@router.post("", response_model=BodyMeasurementResponse, status_code=status.HTTP_201_CREATED)
async def create_measurement(
    data: BodyMeasurementCreate,
    current_user: CurrentUser,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> BodyMeasurementResponse:
    """Create a new body measurement."""
    if not _has_any_value(data):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Add at least one measurement (weight, waist, etc.)",
        )
    m = BodyMeasurement(
        user_id=current_user.id,
        measured_at=data.measured_at,
        weight_kg=data.weight_kg,
        waist_cm=data.waist_cm,
        chest_cm=data.chest_cm,
        hip_cm=data.hip_cm,
        neck_cm=data.neck_cm,
        bicep_cm=data.bicep_cm,
        thigh_cm=data.thigh_cm,
        body_fat_percent=data.body_fat_percent,
        notes=data.notes,
    )
    db.add(m)
    await db.flush()
    await db.refresh(m)
    return BodyMeasurementResponse.model_validate(m)


@router.get("/{measurement_id}", response_model=BodyMeasurementResponse)
async def get_measurement(
    measurement_id: int,
    current_user: CurrentUser,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> BodyMeasurementResponse:
    """Get a single measurement by ID."""
    result = await db.execute(
        select(BodyMeasurement).where(
            BodyMeasurement.id == measurement_id,
            BodyMeasurement.user_id == current_user.id,
        )
    )
    m = result.scalar_one_or_none()
    if not m:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Measurement not found")
    return BodyMeasurementResponse.model_validate(m)


@router.patch("/{measurement_id}", response_model=BodyMeasurementResponse)
async def update_measurement(
    measurement_id: int,
    data: BodyMeasurementUpdate,
    current_user: CurrentUser,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> BodyMeasurementResponse:
    """Update a body measurement."""
    result = await db.execute(
        select(BodyMeasurement).where(
            BodyMeasurement.id == measurement_id,
            BodyMeasurement.user_id == current_user.id,
        )
    )
    m = result.scalar_one_or_none()
    if not m:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Measurement not found")
    updates = data.model_dump(exclude_unset=True)
    for k, v in updates.items():
        setattr(m, k, v)
    await db.flush()
    await db.refresh(m)
    return BodyMeasurementResponse.model_validate(m)


@router.delete("/{measurement_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_measurement(
    measurement_id: int,
    current_user: CurrentUser,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    """Delete a body measurement."""
    result = await db.execute(
        select(BodyMeasurement).where(
            BodyMeasurement.id == measurement_id,
            BodyMeasurement.user_id == current_user.id,
        )
    )
    m = result.scalar_one_or_none()
    if not m:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Measurement not found")
    await db.delete(m)
