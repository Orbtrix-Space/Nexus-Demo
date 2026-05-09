import { useMemo } from "react";
import type { ImagingRequest, RejectedRequest, ScheduledTask } from "../api/client";

interface Props {
  requests: ImagingRequest[];
  scheduled: ScheduledTask[];
  rejected: RejectedRequest[];
}

type Status = "CLEAR" | "RESCHEDULED" | "REJECTED";

interface Row {
  id: string;
  aoi: string;
  priority: number;
  satellite: string;
  cloud: string;
  reason: string;
  status: Status;
}

const STATUS_CLS: Record<Status, string> = {
  CLEAR:       "text-accent",
  RESCHEDULED: "text-statusRescheduled",
  REJECTED:    "text-statusRejected",
};

const STATUS_DOT: Record<Status, string> = {
  CLEAR:       "bg-accent",
  RESCHEDULED: "bg-statusRescheduled",
  REJECTED:    "bg-statusRejected",
};

function fmtTime(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} UTC`;
}

export function InsightsTable({ scheduled, rejected }: Props) {
  const rows = useMemo<Row[]>(() => {
    const out: Row[] = [];

    // Scheduled tasks → CLEAR
    scheduled.forEach((s) => {
      out.push({
        id: s.request_id,
        aoi: s.aoi_name,
        priority: s.priority,
        satellite: s.sat_id,
        cloud: `${s.cloud_cover_pct}% · ${s.weather_condition}`,
        reason: fmtTime(s.start),
        status: "CLEAR",
      });
    });

    // Rejected → RESCHEDULED for conflict, REJECTED for weather/no_access
    rejected.forEach((r) => {
      const status: Status = r.reason === "conflict_lower_priority" ? "RESCHEDULED" : "REJECTED";
      const reason =
        r.reason === "weather"   ? "Cloud cover above tolerance" :
        r.reason === "no_access" ? "No satellite access in window" :
                                    "Displaced by higher-priority task";
      out.push({
        id: r.request_id,
        aoi: r.aoi_name,
        priority: r.priority,
        satellite: "—",
        cloud: r.reason === "weather" ? "Above tolerance" : "—",
        reason,
        status,
      });
    });

    // Sort: REJECTED first (drama), then RESCHEDULED, then CLEAR. Within each, by priority desc.
    const order: Record<Status, number> = { REJECTED: 0, RESCHEDULED: 1, CLEAR: 2 };
    out.sort((a, b) => {
      if (a.status !== b.status) return order[a.status] - order[b.status];
      return b.priority - a.priority;
    });
    return out;
  }, [scheduled, rejected]);

  return (
    <div className="bg-surface border border-border rounded-lg flex flex-col h-full min-h-0 overflow-hidden">
      <div className="px-4 py-3 border-b border-border flex items-center justify-between shrink-0">
        <div>
          <div className="text-[10.5px] font-semibold tracking-[0.18em] uppercase text-textMuted">
            Weather & Conflict Insights
          </div>
          <div className="text-[10px] text-textMuted/80 mt-0.5">
            color-coded outcome per target · scrollable
          </div>
        </div>
        <div className="flex items-center gap-3 text-[10px] tracking-[0.14em] uppercase">
          <span className="flex items-center gap-1.5 text-textSecondary">
            <span className={"h-1.5 w-1.5 rounded-full " + STATUS_DOT.CLEAR} /> Clear
          </span>
          <span className="flex items-center gap-1.5 text-textSecondary">
            <span className={"h-1.5 w-1.5 rounded-full " + STATUS_DOT.RESCHEDULED} /> Rescheduled
          </span>
          <span className="flex items-center gap-1.5 text-textSecondary">
            <span className={"h-1.5 w-1.5 rounded-full " + STATUS_DOT.REJECTED} /> Rejected
          </span>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto">
        {rows.length === 0 ? (
          <div className="grid place-items-center h-full text-textMuted text-[11px] py-10">
            Run optimization to populate insights.
          </div>
        ) : (
          <table className="w-full text-[11.5px] border-separate border-spacing-0">
            <thead className="sticky top-0 z-10 bg-[#0A0A0F]">
              <tr className="text-[10px] tracking-[0.14em] uppercase text-textMuted">
                <th className="text-left font-medium px-4 py-2 border-b border-border bg-[#0A0A0F]">Target</th>
                <th className="text-left font-medium px-4 py-2 border-b border-border bg-[#0A0A0F] w-16">Pri</th>
                <th className="text-left font-medium px-4 py-2 border-b border-border bg-[#0A0A0F] w-24">Sat</th>
                <th className="text-left font-medium px-4 py-2 border-b border-border bg-[#0A0A0F]">Window / Reason</th>
                <th className="text-left font-medium px-4 py-2 border-b border-border bg-[#0A0A0F] w-44">Cloud</th>
                <th className="text-left font-medium px-4 py-2 border-b border-border bg-[#0A0A0F] w-32">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr
                  key={`${r.id}-${i}`}
                  className="hover:bg-white/[0.02] transition"
                >
                  <td className="px-4 py-2 text-textPrimary border-b border-borderSoft truncate">
                    {r.aoi}
                    <span className="text-textMuted font-mono text-[10px] ml-2">{r.id}</span>
                  </td>
                  <td className="px-4 py-2 border-b border-borderSoft">
                    <span className="text-textSecondary font-mono">P{r.priority}</span>
                  </td>
                  <td className="px-4 py-2 border-b border-borderSoft">
                    <span className="text-textMuted font-mono">{r.satellite}</span>
                  </td>
                  <td className="px-4 py-2 text-textSecondary border-b border-borderSoft truncate">
                    {r.reason}
                  </td>
                  <td className="px-4 py-2 text-textMuted border-b border-borderSoft truncate">
                    {r.cloud}
                  </td>
                  <td className="px-4 py-2 border-b border-borderSoft">
                    <span className={"inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.14em] " + STATUS_CLS[r.status]}>
                      <span className={"h-1.5 w-1.5 rounded-full " + STATUS_DOT[r.status]} />
                      {r.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
