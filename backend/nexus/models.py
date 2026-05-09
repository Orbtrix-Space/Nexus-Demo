from __future__ import annotations

from datetime import datetime
from typing import Any, Dict, List, Optional, Literal

from pydantic import BaseModel, Field


class ImagingRequest(BaseModel):
    request_id: str
    aoi_name: str
    lat_deg: float
    lon_deg: float
    start_time: datetime
    stop_time: datetime
    priority: int = Field(ge=1, le=5)
    duration_sec: int = 30
    cloud_max_pct: int = 40


class ValidationWarning(BaseModel):
    row: int
    request_id: Optional[str] = None
    message: str


class UploadResponse(BaseModel):
    requests: List[ImagingRequest]
    warnings: List[ValidationWarning]


class ScheduleHorizon(BaseModel):
    horizon_start: datetime
    horizon_end: datetime
    requests: List[ImagingRequest]
    compare_baseline: bool = True


class ScheduledTask(BaseModel):
    request_id: str
    aoi_name: str
    lat_deg: float
    lon_deg: float
    priority: int
    sat_id: str
    start: datetime
    end: datetime
    max_elevation_deg: float
    cloud_cover_pct: int
    weather_condition: str
    weather_confidence: float
    score: float


class RejectedRequest(BaseModel):
    request_id: str
    aoi_name: str
    priority: int
    reason: Literal["no_access", "weather", "conflict_lower_priority"]
    detail: Optional[str] = None
    requested_start: datetime
    requested_end: datetime


class GsContact(BaseModel):
    sat_id: str
    start: datetime
    end: datetime
    max_elevation_deg: float


class GroundTrackPoint(BaseModel):
    time: datetime
    lat_deg: float
    lon_deg: float
    alt_km: float


class KPIs(BaseModel):
    scheduled: int
    rejected: int
    avg_priority_served: float
    capacity_utilization_pct: float
    avg_cloud_cover_pct: float
    avg_cloud_tolerance_pct: float


class ScheduleResponse(BaseModel):
    scheduled: List[ScheduledTask]
    rejected: List[RejectedRequest]
    gs_contacts: List[GsContact]
    ground_tracks: Dict[str, List[GroundTrackPoint]]
    kpis: KPIs
    baseline_kpis: Optional[KPIs] = None
    aggregates: Dict[str, Dict[str, int]]


class SatelliteInfo(BaseModel):
    sat_id: str
    color: str
    altitude_km: float
    inclination_deg: float
    ltan_hour: float
    raan_deg: float
    arg_perigee_deg: float
    eccentricity: float
    epoch: datetime


class GroundStationInfo(BaseModel):
    name: str
    lat_deg: float
    lon_deg: float
    alt_km: float
    min_elevation_deg: float
