"""Geometric access window computation, per satellite.

Spherical Earth, point AOI, 5 deg minimum elevation. Demo grade.
"""
from __future__ import annotations

from datetime import datetime, timezone
from typing import List, Tuple

import numpy as np

from . import propagator
from .propagator import R_EARTH

MIN_ELEVATION_DEG = 5.0


def _site_ecef(lat_deg: float, lon_deg: float, alt_km: float = 0.0) -> np.ndarray:
    lat = np.deg2rad(lat_deg)
    lon = np.deg2rad(lon_deg)
    r = R_EARTH + alt_km
    return np.array([r * np.cos(lat) * np.cos(lon), r * np.cos(lat) * np.sin(lon), r * np.sin(lat)])


def _enu_basis(lat_deg: float, lon_deg: float):
    lat = np.deg2rad(lat_deg)
    lon = np.deg2rad(lon_deg)
    sin_lat, cos_lat = np.sin(lat), np.cos(lat)
    sin_lon, cos_lon = np.sin(lon), np.cos(lon)
    e_hat = np.array([-sin_lon, cos_lon, 0.0])
    n_hat = np.array([-sin_lat * cos_lon, -sin_lat * sin_lon, cos_lat])
    u_hat = np.array([cos_lat * cos_lon, cos_lat * sin_lon, sin_lat])
    return e_hat, n_hat, u_hat


def _elevation_deg(sat_ecef: np.ndarray, site_ecef: np.ndarray, e_hat, n_hat, u_hat) -> float:
    rho = sat_ecef - site_ecef
    rho_n = rho / np.linalg.norm(rho)
    up = float(np.dot(rho_n, u_hat))
    return float(np.rad2deg(np.arcsin(np.clip(up, -1.0, 1.0))))


def access_windows(
    sat_id: str,
    lat_deg: float,
    lon_deg: float,
    t0: datetime,
    tf: datetime,
    step_sec: int = 15,
    min_elev_deg: float = MIN_ELEVATION_DEG,
    alt_km: float = 0.0,
) -> List[Tuple[datetime, datetime, float]]:
    """Return list of (start, end, max_elev_deg) for the given satellite."""
    if t0.tzinfo is None: t0 = t0.replace(tzinfo=timezone.utc)
    if tf.tzinfo is None: tf = tf.replace(tzinfo=timezone.utc)
    states = propagator.propagate(sat_id, t0, tf, step_sec=step_sec)
    site = _site_ecef(lat_deg, lon_deg, alt_km)
    e_hat, n_hat, u_hat = _enu_basis(lat_deg, lon_deg)

    elevs: List[Tuple[datetime, float]] = []
    for s in states:
        r_ecef = propagator.eci_to_ecef(s.r_eci, s.time)
        elv = _elevation_deg(r_ecef, site, e_hat, n_hat, u_hat)
        elevs.append((s.time, elv))

    windows: List[Tuple[datetime, datetime, float]] = []
    in_pass = False
    pass_start: datetime = t0
    pass_max = -90.0
    for t, elv in elevs:
        if elv >= min_elev_deg:
            if not in_pass:
                in_pass = True
                pass_start = t
                pass_max = elv
            else:
                pass_max = max(pass_max, elv)
        else:
            if in_pass:
                windows.append((pass_start, t, pass_max))
                in_pass = False
                pass_max = -90.0
    if in_pass:
        windows.append((pass_start, elevs[-1][0], pass_max))
    return windows


def intersect_window(
    win: Tuple[datetime, datetime, float],
    req_start: datetime,
    req_stop: datetime,
) -> Tuple[datetime, datetime, float] | None:
    s = max(win[0], req_start)
    e = min(win[1], req_stop)
    if e <= s:
        return None
    return (s, e, win[2])
