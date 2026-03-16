"""Pydantic schemas for BodyMeasurement."""

from datetime import date

from pydantic import BaseModel


class BodyMeasurementCreate(BaseModel):
    """Schema for creating a body measurement."""

    measured_at: date
    weight_kg: float | None = None
    waist_cm: float | None = None
    chest_cm: float | None = None
    hip_cm: float | None = None
    neck_cm: float | None = None
    bicep_cm: float | None = None
    thigh_cm: float | None = None
    body_fat_percent: float | None = None
    notes: str | None = None


class BodyMeasurementUpdate(BaseModel):
    """Schema for updating a body measurement."""

    measured_at: date | None = None
    weight_kg: float | None = None
    waist_cm: float | None = None
    chest_cm: float | None = None
    hip_cm: float | None = None
    neck_cm: float | None = None
    bicep_cm: float | None = None
    thigh_cm: float | None = None
    body_fat_percent: float | None = None
    notes: str | None = None


class BodyMeasurementResponse(BaseModel):
    """Schema for body measurement in API responses."""

    id: int
    measured_at: date
    weight_kg: float | None = None
    waist_cm: float | None = None
    chest_cm: float | None = None
    hip_cm: float | None = None
    neck_cm: float | None = None
    bicep_cm: float | None = None
    thigh_cm: float | None = None
    body_fat_percent: float | None = None
    notes: str | None = None

    model_config = {"from_attributes": True}
