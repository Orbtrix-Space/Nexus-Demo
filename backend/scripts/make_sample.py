"""Generate samples/target_deck_sample.xlsx with 30 rows tuned for the demo.

Run from repo root:  python backend/scripts/make_sample.py

Tuning notes:
- Tight (~90 min) windows clustered in the same regions so the 3 NEXUS sats
  cannot serve every request — capacity constraints are real.
- Inside each cluster, *low-priority rows are listed FIRST*. FIFO (baseline)
  fills capacity in row order, so it picks the low-priority targets and ends
  up rejecting the high-priority ones. Priority-aware scheduling reverses
  this. That gap is the demo's money shot.
- A handful of intentionally tight `cloud_max_pct` thresholds and shadow-zone
  windows produce visible 'Weather' and 'No Access' rejection slices.
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from pathlib import Path

import pandas as pd


def main() -> None:
    today = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)

    # Each cluster: 4-5 targets in the same region competing for the same
    # ~90 min window. Low-priority rows listed first to defeat FIFO.
    # (name, lat, lon, priority, duration_sec, cloud_max, win_off_h, win_len_h)
    aois = [
        # --- Asia/Pacific cluster (offset 0h, 3h window) ---
        ("Yokohama Container",    35.44,  139.66, 1, 30, 60, 0,   3),
        ("Port Klang",             3.00,  101.40, 2, 30, 50, 0.5, 3),
        ("Singapore Strait",       1.27,  103.80, 5, 30, 30, 0.5, 3),
        ("Tokyo Bay Port",        35.45,  139.74, 5, 30, 30, 0,   3),
        ("Osaka Industrial",      34.69,  135.50, 4, 30, 35, 0,   3),

        # --- Asia/Pacific second pass (offset 2h, 3h window) ---
        ("Busan Container",       35.10,  129.04, 1, 30, 60, 2,   3),
        ("Hong Kong Harbor",      22.30,  114.20, 2, 30, 50, 2,   3),
        ("Shanghai Yangshan",     30.62,  122.06, 4, 30, 35, 2,   3),
        ("Vladivostok Naval",     43.12,  131.91, 5, 45, 35, 2,   3),

        # --- Middle East cluster (offset 5h, 3h window) ---
        ("Karachi Refinery",      24.85,   67.05, 1, 30, 60, 5,   3),
        ("Bandar Abbas Naval",    27.18,   56.27, 2, 30, 35, 5,   3),
        ("Mumbai Port",           18.95,   72.83, 4, 30, 40, 5,   3),
        ("Strait of Hormuz",      26.57,   56.25, 5, 30, 25, 5,   3),  # tight cloud
        ("Suez Canal North",      31.25,   32.32, 5, 30, 25, 5.5, 3),  # tight cloud

        # --- Europe cluster (offset 9h, 3h window) ---
        ("Felixstowe Port",       51.96,    1.31, 1, 30, 60, 9,   3),
        ("Antwerp Container",     51.23,    4.40, 2, 30, 50, 9,   3),
        ("Le Havre Port",         49.49,    0.10, 3, 30, 40, 9,   3),
        ("Hamburg Port",          53.55,   10.00, 4, 30, 45, 9,   3),
        ("Rotterdam Harbor",      51.95,    4.14, 5, 45, 40, 9,   3),

        # --- Americas cluster (offset 14h, 3h window) ---
        ("Long Beach Container",  33.76, -118.20, 1, 30, 60, 14,  3),
        ("Galveston Port",        29.30,  -94.78, 2, 30, 50, 14,  3),
        ("Los Angeles Port",      33.74, -118.27, 4, 30, 40, 14,  3),
        ("Houston Refineries",    29.76,  -95.37, 4, 30, 35, 14.5, 3),
        ("San Francisco Bay",     37.78, -122.42, 5, 30, 35, 14,  3),

        # --- Americas second pass (offset 16h) ---
        ("Cape Canaveral",        28.49,  -80.58, 3, 30, 35, 16,  3),
        ("Panama Canal",           9.08,  -79.68, 3, 30, 40, 16,  3),

        # --- Tight cloud thresholds → expected weather rejections ---
        ("Lagos Port",             6.45,    3.40, 3, 30, 10, 12,  3),
        ("Mombasa Harbor",        -4.05,   39.67, 2, 30, 10, 12,  3),

        # --- Shadow / no-access ---
        ("Mid-Atlantic Buoy",      0.00,  -30.00, 1, 30, 60, 23,  0.25),

        # --- Polar opportunistic ---
        ("Antarctic Peninsula",  -64.00,  -60.00, 1, 60, 60, 6,   12),
    ]

    rows = []
    for i, (name, lat, lon, pri, dur, cloud, off_h, len_h) in enumerate(aois):
        win_start = today + timedelta(hours=off_h)
        rows.append({
            "request_id": f"REQ-{i + 1:03d}",
            "aoi_name": name,
            "lat_deg": lat,
            "lon_deg": lon,
            "start_time": win_start.isoformat(),
            "stop_time": (win_start + timedelta(hours=len_h)).isoformat(),
            "priority": pri,
            "duration_sec": dur,
            "cloud_max_pct": cloud,
        })

    df = pd.DataFrame(rows)
    out = Path(__file__).resolve().parent.parent.parent / "samples" / "target_deck_sample.xlsx"
    out.parent.mkdir(exist_ok=True)
    df.to_excel(out, index=False)
    print(f"Wrote {out} with {len(df)} rows")


if __name__ == "__main__":
    main()
