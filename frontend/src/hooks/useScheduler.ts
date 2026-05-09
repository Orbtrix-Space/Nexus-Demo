import { useCallback, useEffect, useState } from "react";
import * as api from "../api/client";

export interface SchedulerState {
  requests: api.ImagingRequest[];
  warnings: api.ValidationWarning[];
  fileName: string;
  schedule: api.ScheduleResponse | null;
  satellites: api.SatelliteInfo[];
  loading: boolean;
  uploading: boolean;
  error: string | null;
  status: { kind: "idle" | "ok" | "err"; text: string };
}

export interface SchedulerActions {
  upload: (file: File) => Promise<void>;
  run: (horizonStart: Date, horizonEnd: Date, compareBaseline: boolean) => Promise<void>;
  clearError: () => void;
}

export function useScheduler(): SchedulerState & SchedulerActions {
  const [requests, setRequests] = useState<api.ImagingRequest[]>([]);
  const [warnings, setWarnings] = useState<api.ValidationWarning[]>([]);
  const [fileName, setFileName] = useState<string>("");
  const [schedule, setSchedule] = useState<api.ScheduleResponse | null>(null);
  const [satellites, setSatellites] = useState<api.SatelliteInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<SchedulerState["status"]>({ kind: "idle", text: "Awaiting target deck." });

  useEffect(() => {
    api.getSatellites().then(setSatellites).catch(() => { /* backend not up yet */ });
  }, []);

  const upload = useCallback(async (file: File) => {
    setUploading(true);
    setError(null);
    setStatus({ kind: "idle", text: `Parsing ${file.name}…` });
    setFileName(file.name);
    try {
      const data = await api.uploadDeck(file);
      setRequests(data.requests);
      setWarnings(data.warnings || []);
      setSchedule(null);
      setStatus({ kind: "ok", text: `Parsed ${data.requests.length} targets · ready to optimize.` });
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setError(msg);
      setStatus({ kind: "err", text: msg });
    } finally {
      setUploading(false);
    }
  }, []);

  const run = useCallback(
    async (horizonStart: Date, horizonEnd: Date, compareBaseline: boolean) => {
      if (requests.length === 0) return;
      setLoading(true);
      setError(null);
      try {
        const data = await api.runSchedule({
          horizon_start: horizonStart.toISOString(),
          horizon_end: horizonEnd.toISOString(),
          requests: requests.map((r) => ({
            ...r,
            start_time: new Date(r.start_time).toISOString(),
            stop_time: new Date(r.stop_time).toISOString(),
          })),
          compare_baseline: compareBaseline,
        });
        setSchedule(data);
        setStatus({ kind: "ok", text: `Scheduled ${data.kpis.scheduled} of ${requests.length} targets.` });
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        setError(msg);
        setStatus({ kind: "err", text: msg });
      } finally {
        setLoading(false);
      }
    },
    [requests]
  );

  return {
    requests, warnings, fileName, schedule, satellites,
    loading, uploading, error, status,
    upload, run,
    clearError: () => setError(null),
  };
}
