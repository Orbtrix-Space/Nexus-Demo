"""Greedy priority-aware imaging scheduler for the 3-sat NEXUS constellation.

For each request, build candidate slots per satellite (each candidate carries
its sat_id), filter by mock cloud cover, score, and assign greedily with a
20s slew buffer enforced *per satellite* — so NX-01/02/03 can run parallel
passes.
"""
from __future__ import annotations

from collections import Counter, defaultdict
from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Any, Dict, List, Tuple

from . import visibility, weather
from .constellation import CONSTELLATION
from .models import ImagingRequest

SLEW_BUFFER_SEC = 20


@dataclass
class Candidate:
    request: ImagingRequest
    sat_id: str
    start: datetime
    end: datetime
    max_elev_deg: float
    cloud_pct: int
    weather_condition: str
    weather_confidence: float
    score: float


def _build_candidates(
    requests: List[ImagingRequest],
    horizon_start: datetime,
    horizon_end: datetime,
) -> Tuple[List[Candidate], Dict[str, str]]:
    candidates: List[Candidate] = []
    rejections: Dict[str, str] = {}

    for req in requests:
        win_start = max(req.start_time, horizon_start)
        win_end = min(req.stop_time, horizon_end)
        if win_end <= win_start:
            rejections[req.request_id] = "no_access:window outside horizon"
            continue

        per_request_candidates: List[Candidate] = []
        feasible_any = False
        weather_blocked_all = True

        for sat in CONSTELLATION:
            access = visibility.access_windows(
                sat.sat_id, req.lat_deg, req.lon_deg, win_start, win_end, step_sec=15,
            )
            for w in access:
                inter = visibility.intersect_window(w, req.start_time, req.stop_time)
                if inter is None:
                    continue
                slot_start, slot_end, max_elv = inter
                if (slot_end - slot_start).total_seconds() < req.duration_sec:
                    continue
                feasible_any = True
                wx = weather.forecast(req.aoi_name, slot_start)
                if wx["cloud_cover_pct"] > req.cloud_max_pct:
                    continue
                weather_blocked_all = False
                score = req.priority * 100.0 + max_elv - wx["cloud_cover_pct"] * 0.5
                per_request_candidates.append(Candidate(
                    request=req,
                    sat_id=sat.sat_id,
                    start=slot_start,
                    end=slot_start + timedelta(seconds=req.duration_sec),
                    max_elev_deg=float(max_elv),
                    cloud_pct=int(wx["cloud_cover_pct"]),
                    weather_condition=wx["condition"],
                    weather_confidence=float(wx["confidence"]),
                    score=float(score),
                ))

        candidates.extend(per_request_candidates)
        if not feasible_any:
            rejections[req.request_id] = "no_access:no satellite pass"
        elif weather_blocked_all:
            rejections[req.request_id] = "weather:all passes exceed cloud_max_pct"

    return candidates, rejections


def _greedy_assign(
    candidates: List[Candidate],
    use_priority: bool = True,
    buffer_sec: int = SLEW_BUFFER_SEC,
) -> List[Candidate]:
    if use_priority:
        ordered = sorted(candidates, key=lambda c: (-c.score, c.start))
    else:
        ordered = sorted(candidates, key=lambda c: (c.request.start_time, c.start))

    placed_by_sat: Dict[str, List[Candidate]] = defaultdict(list)
    placed_request_ids: set[str] = set()

    for cand in ordered:
        if cand.request.request_id in placed_request_ids:
            continue
        ok = True
        for s in placed_by_sat[cand.sat_id]:
            if cand.end + timedelta(seconds=buffer_sec) <= s.start: continue
            if cand.start >= s.end + timedelta(seconds=buffer_sec): continue
            ok = False
            break
        if ok:
            placed_by_sat[cand.sat_id].append(cand)
            placed_request_ids.add(cand.request.request_id)

    out: List[Candidate] = []
    for v in placed_by_sat.values():
        out.extend(v)
    return out


def _build_aggregates(
    scheduled: List[Candidate],
    rejected: List[Dict[str, Any]],
) -> Dict[str, Any]:
    """Pie-chart-ready aggregates for the frontend cluster panel."""
    yield_counts = {"Scheduled": len(scheduled), "Rejected": len(rejected)}

    reasons = Counter(r["reason"] for r in rejected)
    rejection_breakdown = {
        "No Access":  reasons.get("no_access", 0),
        "Weather":    reasons.get("weather", 0),
        "Conflict":   reasons.get("conflict_lower_priority", 0),
    }

    pri_counts = Counter(c.request.priority for c in scheduled)
    priority_distribution = {f"P{p}": pri_counts.get(p, 0) for p in (5, 4, 3, 2, 1)}

    sat_counts = Counter(c.sat_id for c in scheduled)
    load_by_satellite = {s.sat_id: sat_counts.get(s.sat_id, 0) for s in CONSTELLATION}

    return {
        "yield": yield_counts,
        "rejection_breakdown": rejection_breakdown,
        "priority_distribution": priority_distribution,
        "load_by_satellite": load_by_satellite,
    }


def schedule(
    requests: List[ImagingRequest],
    horizon_start: datetime,
    horizon_end: datetime,
    use_priority: bool = True,
) -> Dict[str, Any]:
    candidates, rejections = _build_candidates(requests, horizon_start, horizon_end)
    scheduled = _greedy_assign(candidates, use_priority=use_priority)

    scheduled_ids = {c.request.request_id for c in scheduled}
    rejected: List[Dict[str, Any]] = []
    for req in requests:
        if req.request_id in scheduled_ids:
            continue
        if req.request_id in rejections:
            kind, _, detail = rejections[req.request_id].partition(":")
        else:
            kind, detail = "conflict_lower_priority", "displaced by higher-scoring task"
        rejected.append({
            "request_id": req.request_id,
            "aoi_name": req.aoi_name,
            "priority": req.priority,
            "reason": kind,
            "detail": detail or None,
            "requested_start": req.start_time,
            "requested_end": req.stop_time,
        })

    horizon_seconds = (horizon_end - horizon_start).total_seconds()
    used_seconds = sum((c.end - c.start).total_seconds() for c in scheduled)
    # Capacity is across N satellites in parallel.
    capacity_seconds = horizon_seconds * len(CONSTELLATION)
    util = (used_seconds / capacity_seconds * 100.0) if capacity_seconds > 0 else 0.0

    if scheduled:
        avg_priority = sum(c.request.priority for c in scheduled) / len(scheduled)
        avg_cloud = sum(c.cloud_pct for c in scheduled) / len(scheduled)
        avg_tolerance = sum(c.request.cloud_max_pct for c in scheduled) / len(scheduled)
    else:
        avg_priority = 0.0
        avg_cloud = 0.0
        avg_tolerance = 0.0

    return {
        "scheduled": [
            {
                "request_id": c.request.request_id,
                "aoi_name": c.request.aoi_name,
                "lat_deg": c.request.lat_deg,
                "lon_deg": c.request.lon_deg,
                "priority": c.request.priority,
                "sat_id": c.sat_id,
                "start": c.start,
                "end": c.end,
                "max_elevation_deg": round(c.max_elev_deg, 2),
                "cloud_cover_pct": c.cloud_pct,
                "weather_condition": c.weather_condition,
                "weather_confidence": c.weather_confidence,
                "score": round(c.score, 2),
            }
            for c in scheduled
        ],
        "rejected": rejected,
        "kpis": {
            "scheduled": len(scheduled),
            "rejected": len(rejected),
            "avg_priority_served": round(avg_priority, 2),
            "capacity_utilization_pct": round(util, 2),
            "avg_cloud_cover_pct": round(avg_cloud, 1),
            "avg_cloud_tolerance_pct": round(avg_tolerance, 1),
        },
        "aggregates": _build_aggregates(scheduled, rejected),
    }
