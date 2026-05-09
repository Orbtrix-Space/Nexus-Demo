// Backend types (mirror backend/app/models.py).

export interface ImagingRequest {
  request_id: string;
  aoi_name: string;
  lat_deg: number;
  lon_deg: number;
  start_time: string;
  stop_time: string;
  priority: number;
  duration_sec: number;
  cloud_max_pct: number;
}

export interface ValidationWarning {
  row: number;
  request_id?: string | null;
  message: string;
}

export interface UploadResponse {
  requests: ImagingRequest[];
  warnings: ValidationWarning[];
}

export interface ScheduledTask {
  request_id: string;
  aoi_name: string;
  lat_deg: number;
  lon_deg: number;
  priority: number;
  sat_id: string;
  start: string;
  end: string;
  max_elevation_deg: number;
  cloud_cover_pct: number;
  weather_condition: string;
  weather_confidence: number;
  score: number;
}

export type RejectionReason = "no_access" | "weather" | "conflict_lower_priority";

export interface RejectedRequest {
  request_id: string;
  aoi_name: string;
  priority: number;
  reason: RejectionReason;
  detail?: string | null;
  requested_start: string;
  requested_end: string;
}

export interface GsContact {
  sat_id: string;
  start: string;
  end: string;
  max_elevation_deg: number;
}

export interface GroundTrackPoint {
  time: string;
  lat_deg: number;
  lon_deg: number;
  alt_km: number;
}

export interface KPIs {
  scheduled: number;
  rejected: number;
  avg_priority_served: number;
  capacity_utilization_pct: number;
  avg_cloud_cover_pct: number;
  avg_cloud_tolerance_pct: number;
}

export interface Aggregates {
  yield: { Scheduled: number; Rejected: number };
  rejection_breakdown: { "No Access": number; Weather: number; Conflict: number };
  priority_distribution: Record<string, number>;
  load_by_satellite: Record<string, number>;
}

export interface ScheduleResponse {
  scheduled: ScheduledTask[];
  rejected: RejectedRequest[];
  gs_contacts: GsContact[];
  ground_tracks: Record<string, GroundTrackPoint[]>;
  kpis: KPIs;
  baseline_kpis?: KPIs | null;
  aggregates: Aggregates;
}

export interface SatelliteInfo {
  sat_id: string;
  color: string;
  altitude_km: number;
  inclination_deg: number;
  ltan_hour: number;
  raan_deg: number;
  arg_perigee_deg: number;
  eccentricity: number;
  epoch: string;
}

// In dev: empty string + Vite proxy forwards /api/* to the backend on :8000.
// In prod: set VITE_API_URL at build time to the deployed backend origin
// (e.g. "https://nexus-demo-api.onrender.com"); we'll prefix every fetch.
const BASE = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");

async function handle<T>(resp: Response): Promise<T> {
  if (!resp.ok) {
    const err = await resp.json().catch(() => ({}));
    throw new Error(err.detail || `Request failed: ${resp.status}`);
  }
  return resp.json();
}

export async function uploadDeck(file: File): Promise<UploadResponse> {
  const fd = new FormData();
  fd.append("file", file);
  return handle(await fetch(`${BASE}/api/upload`, { method: "POST", body: fd }));
}

export async function runSchedule(payload: {
  horizon_start: string;
  horizon_end: string;
  requests: ImagingRequest[];
  compare_baseline: boolean;
}): Promise<ScheduleResponse> {
  return handle(
    await fetch(`${BASE}/api/schedule`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
  );
}

export async function getSatellites(): Promise<SatelliteInfo[]> {
  return handle(await fetch(`${BASE}/api/satellites`));
}
