"""NEXUS demo constellation: 3 SSO satellites at ~500 km, evenly spaced in RAAN."""
from __future__ import annotations

from dataclasses import dataclass
from typing import Dict, List


@dataclass(frozen=True)
class Satellite:
    sat_id: str
    raan_offset_deg: float
    color: str  # hex, used by frontend


CONSTELLATION: List[Satellite] = [
    Satellite(sat_id="NX-01", raan_offset_deg=0.0,   color="#A5B4FC"),
    Satellite(sat_id="NX-02", raan_offset_deg=120.0, color="#60A5FA"),
    Satellite(sat_id="NX-03", raan_offset_deg=240.0, color="#6366F1"),
]

SAT_BY_ID: Dict[str, Satellite] = {s.sat_id: s for s in CONSTELLATION}

# Shared orbital parameters across the three satellites.
ALTITUDE_KM = 500.0
INCLINATION_DEG = 97.4
LTAN_HOUR = 10.5
ECCENTRICITY = 0.0011
ARG_PERIGEE_DEG = 90.0
