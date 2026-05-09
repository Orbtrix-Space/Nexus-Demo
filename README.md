# Orbital Intel · Nexus EO Tasking (v4.2)

A **sales-demo prototype** of an Earth-observation **constellation tasking
& optimization** dashboard. Upload a target deck, run the priority-aware
optimizer against a 3-satellite NEXUS constellation, and see the result on
a Gantt timeline, four donut breakdowns, four KPI tiles, a vertical yield
gauge, a virtualized request table, and a CesiumJS 3D globe.

> **This is a sales demo, not a flight tool.** Demo-grade math (secular J2,
> spherical Earth, mock weather). Do not use for mission planning.

---

## Stack

**Frontend** — `frontend/`
- React 18 + Vite + TypeScript
- Tailwind CSS (custom palette in [colors.ts](frontend/src/theme/colors.ts))
- `lucide-react` for icons (1.75 stroke)
- `recharts` for the donut cluster
- `vis-timeline` for the constellation Gantt
- `framer-motion` for KPI count-up + panel fade-in
- `@tanstack/react-virtual` for the requests table
- `cesium` + `vite-plugin-cesium` for the lazy-loaded 3D view

**Backend** — `backend/`
- Python 3.10+ / FastAPI / Uvicorn
- `numpy`, `pandas`, `openpyxl`, `pydantic`, `python-dateutil`

**Explicit non-goals** — no Grafana, no Docker, no Redis, no Celery, no DB,
no SGP4, no real weather APIs, no auth.

---

## Quick start

Two terminals.

### 1) Backend
```bash
cd backend
pip install -r requirements.txt
uvicorn nexus.main:app --reload   # http://127.0.0.1:8000
```

### 2) Frontend
```bash
cd frontend
cp .env.example .env            # optional: paste a Cesium Ion token
npm install
npm run dev                     # http://localhost:5173
```

Vite proxies `/api/*` to the backend, so the dev experience is single-origin.

(Re)generate the sample target deck:

```bash
python backend/scripts/make_sample.py
```

---

## What the demo shows

1. **Upload** `samples/target_deck_sample.xlsx` (30 rows, globally
   distributed, mixed priorities, deliberately overlapping windows).
2. **Run Optimization** — backend propagates 3 satellites, computes
   per-AOI access windows, scores with mock weather, and assigns greedily
   per satellite. Returns scheduled passes, rejection reasons, KPIs, and
   donut-ready aggregates.
3. **KPI strip** — Capacity Utilization / Avg Priority Served / Avg Cloud
   Tolerance / Total Targets Tasked. Each tile animates count-up and shows
   a `vs FIFO …` delta when **Compare to Baseline** is on.
4. **Tasking Yield gauge** — phone-shaped vertical card, big percent in
   periwinkle, animated track fill underneath.
5. **Constellation Gantt** — three swimlanes (NX-01/02/03) plus a
   `REJECTED` lane. Imaging passes in periwinkle, GS downlinks as a thin
   info bar at the bottom of each lane, rejected blocks hatched red. The
   `Priority / Weather / Conflict` tabs in the top nav fade non-matching
   blocks to 30%.
6. **Pie cluster** — four Recharts donuts: Scheduled vs Rejected,
   Rejection Reasons, Priority Served, Load by Satellite. Each animates
   slice draw on mount.
7. **Requests table** — collapsible, virtualized via `@tanstack/react-virtual`.
   Click a row to focus the corresponding block in the Gantt.
8. **3D Tasking View** — globe icon in the sidebar lazy-loads CesiumJS,
   plots orbit polylines and animated satellites, AOI pins (color-coded by
   priority), and the Svalbard ground station. Bottom dock has play/pause,
   speed multipliers (1× / 60× / 600× / 3000×), and a horizon scrub bar.

### Compare to Baseline (the money shot)

When the toggle is on, the backend runs the optimizer twice — once with
priority scoring, once with FIFO ordering — and the frontend overlays
`vs FIFO …` deltas on each KPI card. With the bundled sample:

| KPI                      | Priority | FIFO  | Δ        |
| ------------------------ | -------- | ----- | -------- |
| Capacity Utilization     | 0.16     | 0.14  | ▲ better |
| Avg Priority Served      | **3.00** | 2.27  | ▲ +32%   |
| Avg Cloud Cover Observed | 11.0%    | 12.3% | ▼ better |
| Total Scheduled          | 12       | 11    | ▲ +1     |

The sample is deliberately ordered with low-priority rows listed first in
each cluster, so a FIFO scheduler grabs the wrong targets — and Nexus's
priority-aware optimizer reverses that.

---

## Repo layout

```
nexus-demo/
├── backend/
│   ├── nexus/                   # Python package (renamed from `app` to dodge naming collisions)
│   │   ├── main.py              # FastAPI routes + CORS
│   │   ├── models.py            # Pydantic schemas
│   │   ├── ingest.py            # Excel parser
│   │   ├── propagator.py        # J2 secular, ECI/ECEF
│   │   ├── visibility.py        # Per-sat access, 5° min elev
│   │   ├── weather.py           # Deterministic mock
│   │   ├── optimizer.py         # Greedy + per-sat non-overlap + aggregates
│   │   ├── ground_station.py    # Svalbard, per-sat contacts
│   │   └── constellation.py     # NX-01/02/03 metadata
│   ├── scripts/
│   │   └── make_sample.py
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── main.tsx
│   │   ├── App.tsx
│   │   ├── theme/
│   │   │   ├── colors.ts        # Strict palette
│   │   │   └── globals.css      # vis-timeline overrides + base styles
│   │   ├── components/
│   │   │   ├── XLogo.tsx
│   │   │   ├── TopNav.tsx
│   │   │   ├── Sidebar.tsx
│   │   │   ├── KpiCard.tsx
│   │   │   ├── TaskingYieldGauge.tsx
│   │   │   ├── ConstellationGantt.tsx
│   │   │   ├── PieClusterPanel.tsx
│   │   │   ├── RequestsTable.tsx
│   │   │   └── Globe3DOverlay.tsx
│   │   ├── hooks/useScheduler.ts
│   │   └── api/client.ts
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── tsconfig.json
│   ├── postcss.config.js
│   └── vite.config.ts
├── samples/
│   └── target_deck_sample.xlsx
└── README.md
```

---

## API surface

| Method | Path                  | Purpose                                                   |
| ------ | --------------------- | --------------------------------------------------------- |
| POST   | `/api/upload`         | Parse + validate `.xlsx`, return requests + warnings      |
| POST   | `/api/schedule`       | Run propagation → visibility → weather → optimizer        |
| GET    | `/api/satellites`     | Constellation metadata (NX-01/02/03 + colors)             |
| GET    | `/api/ground-station` | Svalbard metadata                                          |
| GET    | `/api/metrics`        | Prometheus-style minimal hook for an optional Grafana sidecar |

`POST /api/schedule` body:
```json
{
  "horizon_start": "2026-05-08T00:00:00Z",
  "horizon_end": "2026-05-09T00:00:00Z",
  "requests": [...],
  "compare_baseline": true
}
```

Response includes `scheduled`, `rejected`, `gs_contacts`, `ground_tracks`
(per satellite), `kpis`, `baseline_kpis` (when comparing), and
`aggregates` (the four donut datasets).

---

## Algorithms

**J2 propagator** — secular drift on RAAN, argument of perigee, and mean
anomaly. Newton-iterated Kepler solver. ECI → ECEF via low-precision
IAU-82 GMST. Spherical-Earth geodetic. **No SGP4. No drag. No SRP.**

**Constellation** — three SSO satellites at ~500 km, 97.4° inclination,
10:30 LTAN, RAAN evenly spaced 0°/120°/240° with matching mean-anomaly
offsets so each sat traces a distinct ground track at any instant.

**Visibility** — 15-second sampling, 5° minimum elevation, ENU local
frame at the AOI. Spherical Earth.

**Weather** — SHA-256 hash of `(aoi_name, date, hour)` seeds Python
`random`. Deterministic, weighted toward decent imaging weather, never
flickers across reruns.

**Optimizer** — greedy assignment, scored as
```
score = priority * 100 + max_elevation_deg − cloud_cover_pct * 0.5
```
Per-satellite non-overlap with a 20s slew/setup buffer. Each request is
scheduled at most once across the constellation (whichever sat scores
best wins).

---

## Out of scope

- SGP4 / high-fidelity perturbations
- Real weather APIs
- Authentication, multi-user, persistence
- Grafana (use `/api/metrics` if needed)

---

**Demo only. Not a flight tool.**
