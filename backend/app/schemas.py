from datetime import date
from typing import Annotated, Literal
from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
Crop = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
Area = Annotated[float, Field(gt=0, allow_inf_nan=False)]
Irrigation = Literal['flood', 'drip', 'sprinkler']

class FarmCreate(BaseModel):
    model_config = ConfigDict(extra='forbid')
    name: Name
    owner_name: Name
    area_hectares: Area
    crop: Crop
    irrigation_type: Irrigation
    automation_installed_on: date

    @field_validator('crop')
    @classmethod
    def normalize_crop(cls, value):
        return value.lower()

class FarmUpdate(FarmCreate):
    # Missing fields are allowed; explicit null is not a valid update.
    name: Name | None = None
    owner_name: Name | None = None
    area_hectares: Area | None = None
    crop: Crop | None = None
    irrigation_type: Irrigation | None = None
    automation_installed_on: date | None = None

    @field_validator('*', mode='before')
    @classmethod
    def reject_null(cls, value):
        if value is None:
            raise ValueError('Field cannot be null')
        return value

    @field_validator('crop')
    @classmethod
    def normalize_crop(cls, value):
        return value.lower() if value else value

class FarmOut(FarmCreate):
    model_config = ConfigDict(from_attributes=True)
    id: int

class ReadingCreate(BaseModel):
    model_config = ConfigDict(extra='forbid')
    reading_date: date
    volume_m3: Annotated[float, Field(ge=0, allow_inf_nan=False)]

    @field_validator('reading_date')
    @classmethod
    def no_future(cls, value):
        if value > date.today():
            raise ValueError('Reading date cannot be in the future')
        return value

class ReadingOut(ReadingCreate):
    model_config = ConfigDict(from_attributes=True)
    id: int
    farm_id: int
    source: Literal['manual', 'csv']
    is_flagged: bool
    flag_reason: str | None

class RejectedRow(BaseModel):
    row: int
    reason: str

class UploadReport(BaseModel):
    saved: int
    flagged: int
    rejected: list[RejectedRow]

class Summary(BaseModel):
    status: Literal['ok', 'insufficient_data']
    baseline_count: int
    post_count: int
    baseline_daily: float | None = None
    post_daily: float | None = None
    reduction_percent: float | None = None
    water_saved_m3: float | None = None
    credits: int | None = None
