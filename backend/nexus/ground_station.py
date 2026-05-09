"""Single ground station configuration (Svalbard SvalSat).

Computes downlink contact windows for every satellite in the constellation.
"""
from __future__ import annotations

from datetime import datetime
from typing import Dict, List, Tuple

from . import visibility
from .constellation import CONSTELLATION

GS_NAME = "Svalbard"
GS_LAT_DEG = 78.23
GS_LON_DEG = 15.39
GS_ALT_KM = 0.0
GS_MIN_ELEV_DEG = 5.0


def get_info() -> dict:
    return {
        "name": GS_NAME,
        "lat_deg": GS_LAT_DEG,
        "lon_deg": GS_LON_DEG,
        "alt_km": GS_ALT_KM,
        "min_elevation_deg": GS_MIN_ELEV_DEG,
    }


def contacts_for(sat_id: str, t0: datetime, tf: datetime) -> List[Tuple[datetime, datetime, float]]:
    return visibility.access_windows(
        sat_id, GS_LAT_DEG, GS_LON_DEG, t0, tf,
        step_sec=15, min_elev_deg=GS_MIN_ELEV_DEG, alt_km=GS_ALT_KM,
    )


def all_contacts(t0: datetime, tf: datetime) -> Dict[str, List[Tuple[datetime, datetime, float]]]:
    return {s.sat_id: contacts_for(s.sat_id, t0, tf) for s in CONSTELLATION}
