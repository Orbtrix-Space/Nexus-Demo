"""Deterministic mock weather forecast.

Hashes (aoi_name, date, hour) to seed Python's random module so the same
inputs always return the same forecast — UI doesn't flicker on rerun.
"""
from __future__ import annotations

import hashlib
import random
from datetime import datetime
from typing import Tuple

CONDITIONS = ["Clear", "Partly Cloudy", "Overcast", "Storm"]
# Cloud-cover ranges per condition (inclusive).
_RANGES = {
    "Clear": (0, 15),
    "Partly Cloudy": (15, 55),
    "Overcast": (55, 90),
    "Storm": (80, 100),
}


def _seed(aoi_name: str, t: datetime) -> int:
    key = f"{aoi_name}|{t.year:04d}-{t.month:02d}-{t.day:02d}|{t.hour:02d}"
    h = hashlib.sha256(key.encode("utf-8")).hexdigest()
    return int(h[:12], 16)


def forecast(aoi_name: str, t: datetime) -> dict:
    rng = random.Random(_seed(aoi_name, t))
    # Weighted toward decent imaging weather — demo flow needs some passes.
    cond = rng.choices(CONDITIONS, weights=[40, 35, 20, 5], k=1)[0]
    lo, hi = _RANGES[cond]
    cloud = rng.randint(lo, hi)
    confidence = round(rng.uniform(0.55, 0.95), 2)
    return {
        "cloud_cover_pct": cloud,
        "condition": cond,
        "confidence": confidence,
    }
