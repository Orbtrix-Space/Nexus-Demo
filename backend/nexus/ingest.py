"""Excel ingest for imaging requests."""
from __future__ import annotations

from datetime import datetime, timezone
from io import BytesIO
from typing import List, Tuple

import pandas as pd
from dateutil import parser as dt_parser

from .models import ImagingRequest, ValidationWarning

REQUIRED_COLUMNS = [
    "request_id",
    "aoi_name",
    "lat_deg",
    "lon_deg",
    "start_time",
    "stop_time",
    "priority",
]
OPTIONAL_COLUMNS = ["duration_sec", "cloud_max_pct"]


def _to_utc(value) -> datetime:
    if isinstance(value, datetime):
        dt = value
    elif isinstance(value, pd.Timestamp):
        dt = value.to_pydatetime()
    else:
        dt = dt_parser.parse(str(value))
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    else:
        dt = dt.astimezone(timezone.utc)
    return dt


def parse_excel(file_bytes: bytes) -> Tuple[List[ImagingRequest], List[ValidationWarning]]:
    df = pd.read_excel(BytesIO(file_bytes))
    warnings: List[ValidationWarning] = []
    requests: List[ImagingRequest] = []

    missing = [c for c in REQUIRED_COLUMNS if c not in df.columns]
    if missing:
        warnings.append(ValidationWarning(row=0, message=f"Missing columns: {', '.join(missing)}"))
        return [], warnings

    for idx, row in df.iterrows():
        row_num = int(idx) + 2  # +2 for header + 1-indexing
        rid = str(row.get("request_id", "")).strip()
        try:
            duration = row.get("duration_sec")
            if pd.isna(duration):
                duration = 30
            cloud_max = row.get("cloud_max_pct") if "cloud_max_pct" in df.columns else 40
            if pd.isna(cloud_max):
                cloud_max = 40
            req = ImagingRequest(
                request_id=rid,
                aoi_name=str(row["aoi_name"]).strip(),
                lat_deg=float(row["lat_deg"]),
                lon_deg=float(row["lon_deg"]),
                start_time=_to_utc(row["start_time"]),
                stop_time=_to_utc(row["stop_time"]),
                priority=int(row["priority"]),
                duration_sec=int(duration),
                cloud_max_pct=int(cloud_max),
            )
            if req.stop_time <= req.start_time:
                warnings.append(ValidationWarning(row=row_num, request_id=rid, message="stop_time <= start_time"))
                continue
            if not (-90 <= req.lat_deg <= 90):
                warnings.append(ValidationWarning(row=row_num, request_id=rid, message="lat_deg out of range"))
                continue
            if not (-180 <= req.lon_deg <= 180):
                warnings.append(ValidationWarning(row=row_num, request_id=rid, message="lon_deg out of range"))
                continue
            requests.append(req)
        except Exception as exc:
            warnings.append(ValidationWarning(row=row_num, request_id=rid or None, message=f"Parse error: {exc}"))

    return requests, warnings
