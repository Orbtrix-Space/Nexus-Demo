"""J2-perturbed Keplerian orbit propagator for the NEXUS demo constellation.

Demo-grade: secular J2 effects only on RAAN, argument of perigee, and mean
anomaly. Solves Kepler's equation with Newton iteration. ECI -> ECEF via a
simple GMST rotation. NOT for flight use.
"""
from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone, timedelta
from typing import Dict, List, Tuple

import numpy as np

from .constellation import (
    ALTITUDE_KM,
    ARG_PERIGEE_DEG,
    CONSTELLATION,
    ECCENTRICITY,
    INCLINATION_DEG,
    LTAN_HOUR,
)

MU_EARTH = 398600.4418
R_EARTH = 6378.137
J2 = 1.08262668e-3
OMEGA_EARTH = 7.2921150e-5


def _epoch() -> datetime:
    now = datetime.now(timezone.utc)
    return datetime(now.year, now.month, now.day, tzinfo=timezone.utc)


def _gmst_rad(t: datetime) -> float:
    if t.tzinfo is None:
        t = t.replace(tzinfo=timezone.utc)
    y, m = t.year, t.month
    d = t.day + (t.hour + (t.minute + (t.second + t.microsecond / 1e6) / 60.0) / 60.0) / 24.0
    if m <= 2:
        y -= 1
        m += 12
    a = y // 100
    b = 2 - a + a // 4
    jd = int(365.25 * (y + 4716)) + int(30.6001 * (m + 1)) + d + b - 1524.5
    t_ut1 = (jd - 2451545.0) / 36525.0
    gmst_sec = (
        67310.54841
        + (876600.0 * 3600.0 + 8640184.812866) * t_ut1
        + 0.093104 * t_ut1**2
        - 6.2e-6 * t_ut1**3
    )
    gmst_sec = gmst_sec % 86400.0
    if gmst_sec < 0:
        gmst_sec += 86400.0
    return (gmst_sec / 240.0) * np.pi / 180.0


def _ltan_to_raan(epoch: datetime, ltan_hour: float) -> float:
    n_days = (epoch - datetime(2000, 1, 1, 12, 0, 0, tzinfo=timezone.utc)).total_seconds() / 86400.0
    L = np.deg2rad((280.460 + 0.9856474 * n_days) % 360.0)
    g = np.deg2rad((357.528 + 0.9856003 * n_days) % 360.0)
    lam = L + np.deg2rad(1.915) * np.sin(g) + np.deg2rad(0.020) * np.sin(2 * g)
    eps = np.deg2rad(23.439)
    ra_sun = np.arctan2(np.cos(eps) * np.sin(lam), np.cos(lam))
    raan = ra_sun + (ltan_hour - 12.0) * np.pi / 12.0
    return raan % (2 * np.pi)


@dataclass
class StateVector:
    time: datetime
    r_eci: np.ndarray
    v_eci: np.ndarray


@dataclass
class OrbitalElements:
    sat_id: str
    a_km: float
    e: float
    i_rad: float
    raan0_rad: float
    argp0_rad: float
    M0_rad: float
    epoch: datetime
    n_rad_s: float
    raan_dot: float
    argp_dot: float
    M_dot: float


def _build_elements(sat_id: str, raan_offset_deg: float, mean_anomaly_offset_deg: float = 0.0) -> OrbitalElements:
    a = R_EARTH + ALTITUDE_KM
    e = ECCENTRICITY
    i = np.deg2rad(INCLINATION_DEG)
    epoch = _epoch()
    raan0 = (_ltan_to_raan(epoch, LTAN_HOUR) + np.deg2rad(raan_offset_deg)) % (2 * np.pi)
    argp0 = np.deg2rad(ARG_PERIGEE_DEG)
    M0 = np.deg2rad(mean_anomaly_offset_deg)
    n = np.sqrt(MU_EARTH / a**3)
    p = a * (1 - e**2)
    factor = (3.0 / 2.0) * J2 * (R_EARTH / p) ** 2 * n
    raan_dot = -factor * np.cos(i)
    argp_dot = factor * (2.0 - 2.5 * np.sin(i) ** 2)
    m_dot = n + factor * np.sqrt(1 - e**2) * (1.0 - 1.5 * np.sin(i) ** 2)
    return OrbitalElements(sat_id, a, e, i, raan0, argp0, M0, epoch, n, raan_dot, argp_dot, m_dot)


# Build elements for each satellite. Stagger mean anomaly so all three sats are
# at different orbit phases at epoch — produces visibly distinct ground tracks.
_ELEMENTS: Dict[str, OrbitalElements] = {
    s.sat_id: _build_elements(s.sat_id, s.raan_offset_deg, mean_anomaly_offset_deg=s.raan_offset_deg)
    for s in CONSTELLATION
}


def get_constellation_info() -> List[dict]:
    out = []
    for s in CONSTELLATION:
        el = _ELEMENTS[s.sat_id]
        out.append({
            "sat_id": s.sat_id,
            "color": s.color,
            "altitude_km": ALTITUDE_KM,
            "inclination_deg": INCLINATION_DEG,
            "ltan_hour": LTAN_HOUR,
            "raan_deg": float(np.rad2deg(el.raan0_rad)),
            "arg_perigee_deg": ARG_PERIGEE_DEG,
            "eccentricity": ECCENTRICITY,
            "epoch": el.epoch,
        })
    return out


def _solve_kepler(M: float, e: float, tol: float = 1e-10, max_iter: int = 30) -> float:
    E = M if e < 0.8 else np.pi
    for _ in range(max_iter):
        f = E - e * np.sin(E) - M
        fp = 1.0 - e * np.cos(E)
        dE = f / fp
        E -= dE
        if abs(dE) < tol:
            break
    return E


def _state_at(t: datetime, el: OrbitalElements) -> StateVector:
    if t.tzinfo is None:
        t = t.replace(tzinfo=timezone.utc)
    dt = (t - el.epoch).total_seconds()
    raan = el.raan0_rad + el.raan_dot * dt
    argp = el.argp0_rad + el.argp_dot * dt
    M = (el.M0_rad + el.M_dot * dt) % (2 * np.pi)
    E = _solve_kepler(M, el.e)
    cosE, sinE = np.cos(E), np.sin(E)
    a, e = el.a_km, el.e
    r_pf = np.array([a * (cosE - e), a * np.sqrt(1 - e**2) * sinE, 0.0])
    n = el.n_rad_s
    factor = a * n / (1 - e * cosE)
    v_pf = np.array([-factor * sinE, factor * np.sqrt(1 - e**2) * cosE, 0.0])
    cos_O, sin_O = np.cos(raan), np.sin(raan)
    cos_i, sin_i = np.cos(el.i_rad), np.sin(el.i_rad)
    cos_w, sin_w = np.cos(argp), np.sin(argp)
    R = np.array([
        [cos_O * cos_w - sin_O * sin_w * cos_i, -cos_O * sin_w - sin_O * cos_w * cos_i, sin_O * sin_i],
        [sin_O * cos_w + cos_O * sin_w * cos_i, -sin_O * sin_w + cos_O * cos_w * cos_i, -cos_O * sin_i],
        [sin_w * sin_i,                          cos_w * sin_i,                          cos_i],
    ])
    return StateVector(time=t, r_eci=R @ r_pf, v_eci=R @ v_pf)


def propagate(sat_id: str, t0: datetime, tf: datetime, step_sec: int = 30) -> List[StateVector]:
    if sat_id not in _ELEMENTS:
        raise ValueError(f"Unknown satellite: {sat_id}")
    if t0.tzinfo is None: t0 = t0.replace(tzinfo=timezone.utc)
    if tf.tzinfo is None: tf = tf.replace(tzinfo=timezone.utc)
    el = _ELEMENTS[sat_id]
    total = (tf - t0).total_seconds()
    n_steps = int(total // step_sec) + 1
    out: List[StateVector] = []
    for k in range(n_steps + 1):
        t = t0 + timedelta(seconds=k * step_sec)
        if t > tf:
            t = tf
        out.append(_state_at(t, el))
        if t == tf:
            break
    return out


def eci_to_ecef(r_eci: np.ndarray, t: datetime) -> np.ndarray:
    theta = _gmst_rad(t)
    cos_t, sin_t = np.cos(theta), np.sin(theta)
    R = np.array([[cos_t, sin_t, 0.0], [-sin_t, cos_t, 0.0], [0.0, 0.0, 1.0]])
    return R @ r_eci


def ecef_to_geodetic(r_ecef: np.ndarray) -> Tuple[float, float, float]:
    x, y, z = r_ecef
    r = float(np.linalg.norm(r_ecef))
    lat = float(np.rad2deg(np.arcsin(z / r)))
    lon = float(np.rad2deg(np.arctan2(y, x)))
    alt = r - R_EARTH
    if lon > 180.0: lon -= 360.0
    if lon < -180.0: lon += 360.0
    return lat, lon, alt


def ground_track(sat_id: str, t0: datetime, tf: datetime, step_sec: int = 60) -> List[dict]:
    states = propagate(sat_id, t0, tf, step_sec=step_sec)
    out: List[dict] = []
    for s in states:
        r_ecef = eci_to_ecef(s.r_eci, s.time)
        lat, lon, alt = ecef_to_geodetic(r_ecef)
        out.append({"time": s.time, "lat_deg": lat, "lon_deg": lon, "alt_km": alt})
    return out


def all_ground_tracks(t0: datetime, tf: datetime, step_sec: int = 60) -> Dict[str, List[dict]]:
    return {s.sat_id: ground_track(s.sat_id, t0, tf, step_sec) for s in CONSTELLATION}
