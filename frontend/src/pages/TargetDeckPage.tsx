import { useMemo, useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import type { ImagingRequest, ScheduledTask, RejectedRequest } from "../api/client";
import { PageHeader } from "./PageHeader";

interface Props {
  requests: ImagingRequest[];
  scheduled: ScheduledTask[];
  rejected: RejectedRequest[];
}

const PRIORITY_PILL: Record<number, string> = {
  5: "bg-danger/15 text-danger border-danger/30",
  4: "bg-warn/15 text-warn border-warn/30",
  3: "bg-info/15 text-info border-info/30",
  2: "bg-accent/15 text-accent border-accent/30",
  1: "bg-textMuted/15 text-textMuted border-textMuted/30",
};

const REJECTION_LABEL: Record<string, string> = {
  no_access: "No Access",
  weather: "Weather",
  conflict_lower_priority: "Conflict",
};

function fmt(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

export function TargetDeckPage({ requests, scheduled, rejected }: Props) {
  const scheduledMap = useMemo(() => new Map(scheduled.map((s) => [s.request_id, s])), [scheduled]);
  const rejectedMap  = useMemo(() => new Map(rejected.map((r)  => [r.request_id, r])),  [rejected]);

  const parentRef = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: requests.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 36,
    overscan: 8,
  });

  return (
    <div className="grid grid-rows-[auto_minmax(0,1fr)] gap-3 min-h-0 h-full">
      <PageHeader
        title="Target Deck"
        subtitle={`${requests.length} target${requests.length === 1 ? "" : "s"} · ${scheduled.length} scheduled · ${rejected.length} rejected`}
      />

      <div className="bg-surface border border-border rounded-lg flex flex-col min-h-0 overflow-hidden">
        {requests.length === 0 ? (
          <div className="flex-1 grid place-items-center text-textMuted text-[12px] py-12">
            Drop an .xlsx target deck in the sidebar to populate this page.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-[110px_1.6fr_120px_140px_60px_80px_1.2fr] px-5 py-2 bg-surfaceAlt text-[10px] font-semibold uppercase tracking-[0.14em] text-textMuted border-b border-border shrink-0">
              <div>ID</div>
              <div>AOI</div>
              <div>Lat / Lon</div>
              <div>Window (UTC)</div>
              <div className="text-center">Pri</div>
              <div className="text-center">Cloud Max</div>
              <div>Outcome</div>
            </div>

            <div ref={parentRef} className="flex-1 overflow-y-auto min-h-0">
              <div
                style={{ height: virtualizer.getTotalSize(), position: "relative" }}
              >
                {virtualizer.getVirtualItems().map((vi) => {
                  const r = requests[vi.index];
                  const sched = scheduledMap.get(r.request_id);
                  const rej = rejectedMap.get(r.request_id);
                  return (
                    <div
                      key={r.request_id}
                      style={{
                        position: "absolute",
                        top: 0, left: 0, width: "100%",
                        height: vi.size,
                        transform: `translateY(${vi.start}px)`,
                      }}
                      className="grid grid-cols-[110px_1.6fr_120px_140px_60px_80px_1.2fr] px-5 items-center text-[12px] border-b border-borderSoft hover:bg-white/[0.02] transition"
                    >
                      <div className="font-mono text-[11px] text-textSecondary truncate">
                        {r.request_id}
                      </div>
                      <div className="text-textPrimary truncate">{r.aoi_name}</div>
                      <div className="text-textMuted text-[11px] font-mono truncate">
                        {r.lat_deg.toFixed(2)}, {r.lon_deg.toFixed(2)}
                      </div>
                      <div className="text-textMuted text-[11px]">
                        {fmt(r.start_time)} → {fmt(r.stop_time)}
                      </div>
                      <div className="text-center">
                        <span
                          className={`inline-block text-[10px] font-medium px-2 py-0.5 rounded-full border ${PRIORITY_PILL[r.priority]}`}
                        >
                          P{r.priority}
                        </span>
                      </div>
                      <div className="text-center text-textMuted font-mono text-[11px]">
                        {r.cloud_max_pct}%
                      </div>
                      <div className="truncate">
                        {sched ? (
                          <span className="inline-flex items-center gap-2 text-[11px] text-accent">
                            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                            Scheduled · {sched.sat_id} · {sched.max_elevation_deg.toFixed(0)}°
                          </span>
                        ) : rej ? (
                          <span className="inline-flex items-center gap-2 text-[11px] text-danger">
                            <span className="h-1.5 w-1.5 rounded-full bg-danger" />
                            {REJECTION_LABEL[rej.reason] || rej.reason}
                            {rej.detail && (
                              <span className="text-textMuted text-[10px]"> · {rej.detail}</span>
                            )}
                          </span>
                        ) : (
                          <span className="text-textMuted text-[11px]">—</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
