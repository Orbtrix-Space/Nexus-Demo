"""Orbital Intel (Nexus) — FastAPI backend.

Frontend is a Vite/React app served separately; this backend exposes JSON only.

CORS origins:
- Default (dev): allow all, so Vite on :5173 and Playwright at any port work.
- Production: set the env var `ALLOWED_ORIGINS` to a comma-separated list,
  e.g. `https://nexus-demo.orbtix.space,https://nexus-demo.onrender.com`.
"""
from __future__ import annotations

import os
from typing import List

from fastapi import FastAPI, File, HTTPException, Response, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from . import ground_station, ingest, optimizer, propagator
from .constellation import CONSTELLATION
from .models import (
    GroundStationInfo,
    SatelliteInfo,
    ScheduleHorizon,
    ScheduleResponse,
    UploadResponse,
)

app = FastAPI(title="Orbital Intel · Nexus EO Tasking", version="4.2.0")

_origins_env = os.getenv("ALLOWED_ORIGINS", "").strip()
allowed_origins = [o.strip() for o in _origins_env.split(",") if o.strip()] or ["*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
async def health() -> dict:
    """Lightweight liveness probe — used by Render and uptime pingers."""
    return {"status": "ok", "satellites": len(CONSTELLATION)}


@app.post("/api/upload", response_model=UploadResponse)
async def upload(file: UploadFile = File(...)) -> UploadResponse:
    if not file.filename or not file.filename.lower().endswith((".xlsx", ".xls")):
        raise HTTPException(status_code=400, detail="Please upload an .xlsx file")
    data = await file.read()
    requests, warnings = ingest.parse_excel(data)
    return UploadResponse(requests=requests, warnings=warnings)


@app.post("/api/schedule", response_model=ScheduleResponse)
async def schedule(payload: ScheduleHorizon) -> ScheduleResponse:
    if payload.horizon_end <= payload.horizon_start:
        raise HTTPException(status_code=400, detail="horizon_end must be after horizon_start")

    primary = optimizer.schedule(
        payload.requests, payload.horizon_start, payload.horizon_end, use_priority=True,
    )

    baseline_kpis = None
    if payload.compare_baseline:
        baseline = optimizer.schedule(
            payload.requests, payload.horizon_start, payload.horizon_end, use_priority=False,
        )
        baseline_kpis = baseline["kpis"]

    gs_per_sat = ground_station.all_contacts(payload.horizon_start, payload.horizon_end)
    gs_contacts = [
        {"sat_id": sid, "start": s, "end": e, "max_elevation_deg": round(float(elv), 2)}
        for sid, windows in gs_per_sat.items()
        for (s, e, elv) in windows
    ]

    tracks = propagator.all_ground_tracks(payload.horizon_start, payload.horizon_end, step_sec=60)

    return ScheduleResponse(
        scheduled=primary["scheduled"],
        rejected=primary["rejected"],
        gs_contacts=gs_contacts,
        ground_tracks=tracks,
        kpis=primary["kpis"],
        baseline_kpis=baseline_kpis,
        aggregates=primary["aggregates"],
    )


@app.get("/api/satellites", response_model=List[SatelliteInfo])
async def satellites() -> List[SatelliteInfo]:
    return [SatelliteInfo(**info) for info in propagator.get_constellation_info()]


@app.get("/api/ground-station", response_model=GroundStationInfo)
async def ground_station_info() -> GroundStationInfo:
    return GroundStationInfo(**ground_station.get_info())


@app.get("/api/metrics")
async def metrics() -> Response:
    """Prometheus-style metrics hook for an optional Grafana sidecar.

    Intentionally minimal — just constellation cardinality so an integration
    can verify connectivity.
    """
    body = (
        "# HELP nexus_satellites_total Number of satellites in the demo constellation\n"
        "# TYPE nexus_satellites_total gauge\n"
        f"nexus_satellites_total {len(CONSTELLATION)}\n"
    )
    return Response(content=body, media_type="text/plain; version=0.0.4")
