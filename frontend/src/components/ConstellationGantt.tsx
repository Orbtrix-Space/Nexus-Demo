import { useEffect, useMemo, useRef } from "react";
import { Timeline, type TimelineOptions } from "vis-timeline/standalone";
import { DataSet } from "vis-data/standalone";
import "vis-timeline/styles/vis-timeline-graph2d.css";
import type {
  GsContact, RejectedRequest, ScheduledTask, SatelliteInfo,
} from "../api/client";
import type { FilterMode } from "./TopNav";

interface Props {
  scheduled: ScheduledTask[];
  rejected: RejectedRequest[];
  gsContacts: GsContact[];
  satellites: SatelliteInfo[];
  horizonStart: Date;
  horizonEnd: Date;
  filter: FilterMode;
  /** When set, scroll/highlight that request_id in the timeline. */
  focusRequestId?: string | null;
}

const ZOOMS: { label: string; hours: number | null }[] = [
  { label: "1H", hours: 1 },
  { label: "6H", hours: 6 },
  { label: "24H", hours: 24 },
  { label: "FIT", hours: null },
];

function fmt(t: string | Date) {
  const d = typeof t === "string" ? new Date(t) : t;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} UTC`;
}

function escape(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]!));
}

export function ConstellationGantt({
  scheduled, rejected, gsContacts, satellites, horizonStart, horizonEnd, filter, focusRequestId,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<Timeline | null>(null);
  const itemsRef = useRef<DataSet<any> | null>(null);

  const items = useMemo(() => {
    let id = 0;
    const out: any[] = [];

    const taskFiltered = (t: ScheduledTask): boolean => {
      if (filter === "all") return false;
      if (filter === "priority") return t.priority < 4;
      if (filter === "weather") return t.cloud_cover_pct < 30;
      if (filter === "conflict") return true; // none of these are conflict; fade all
      return false;
    };
    const rejectFiltered = (r: RejectedRequest): boolean => {
      if (filter === "all") return false;
      if (filter === "priority") return r.priority < 4;
      if (filter === "weather") return r.reason !== "weather";
      if (filter === "conflict") return r.reason !== "conflict_lower_priority";
      return false;
    };
    const gsFiltered = (): boolean => filter !== "all" && filter !== "weather";

    scheduled.forEach((t) => {
      out.push({
        id: `s${id++}`,
        group: t.sat_id,
        start: t.start,
        end: t.end,
        content: escape(t.aoi_name),
        className: "task-imaging" + (taskFiltered(t) ? " task-faded" : ""),
        title: `
          <div><strong>${escape(t.aoi_name)}</strong> · P${t.priority} · ${escape(t.sat_id)}</div>
          <div>${fmt(t.start)} → ${fmt(t.end)}</div>
          <div>Max elevation: ${t.max_elevation_deg.toFixed(1)}°</div>
          <div>Cloud: ${t.cloud_cover_pct}% · ${escape(t.weather_condition)}</div>
          <div>Score: ${t.score.toFixed(1)}</div>
        `,
        type: "range",
      });
    });

    gsContacts.forEach((g) => {
      out.push({
        id: `g${id++}`,
        group: g.sat_id,
        start: g.start,
        end: g.end,
        content: "",
        className: "task-gs" + (gsFiltered() ? " task-faded" : ""),
        title: `<div><strong>Svalbard downlink</strong> · ${escape(g.sat_id)}</div>
          <div>${fmt(g.start)} → ${fmt(g.end)}</div>
          <div>Max elevation: ${g.max_elevation_deg.toFixed(1)}°</div>`,
        type: "range",
      });
    });

    rejected.forEach((r) => {
      // Rejected blocks live in a synthetic group so they're visible alongside.
      out.push({
        id: `r${id++}`,
        group: "REJECTED",
        start: r.requested_start,
        end: r.requested_end,
        content: escape(r.aoi_name),
        className: "task-rejected" + (rejectFiltered(r) ? " task-faded" : ""),
        title: `<div><strong>${escape(r.aoi_name)}</strong> · P${r.priority}</div>
          <div style="color:#EF4444">Rejected: ${escape(r.reason.replace(/_/g, " "))}</div>
          ${r.detail ? `<div style="color:#94A3B8">${escape(r.detail)}</div>` : ""}
          <div>Window: ${fmt(r.requested_start)} → ${fmt(r.requested_end)}</div>`,
        type: "range",
      });
    });
    return out;
  }, [scheduled, rejected, gsContacts, filter]);

  // Init timeline once.
  useEffect(() => {
    if (!containerRef.current || timelineRef.current) return;
    const groupList = [
      ...satellites.map((s) => ({ id: s.sat_id, content: s.sat_id })),
      { id: "REJECTED", content: "REJECTED" },
    ];
    const groups = new DataSet(groupList);
    const dataset = new DataSet<any>(items);
    itemsRef.current = dataset;

    const opts: TimelineOptions = {
      stack: false,
      horizontalScroll: true,
      zoomKey: "ctrlKey",
      orientation: "top",
      margin: { item: 5, axis: 6 },
      height: "100%",
      showCurrentTime: true,
      tooltip: { followMouse: true, overflowMethod: "flip" },
      start: horizonStart,
      end: horizonEnd,
    };
    const tl = new Timeline(containerRef.current, dataset, groups, opts);
    timelineRef.current = tl;

    // First redraw runs synchronously inside the constructor — but if the
    // container hadn't fully laid out yet, items end up flagged hidden.
    // Force a second redraw on the next frame, plus one after fonts settle.
    requestAnimationFrame(() => { try { tl.redraw(); } catch {} });
    setTimeout(() => { try { tl.redraw(); } catch {} }, 200);

    return () => {
      try { timelineRef.current?.destroy(); } catch {}
      timelineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [satellites.length]);

  // Replace items when data/filter changes.
  useEffect(() => {
    if (!itemsRef.current || !timelineRef.current) return;
    itemsRef.current.clear();
    itemsRef.current.add(items);
    timelineRef.current.setWindow(horizonStart, horizonEnd, { animation: true });
  }, [items, horizonStart, horizonEnd]);

  // Resize observer keeps vis-timeline aligned with the panel.
  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver(() => {
      try { timelineRef.current?.redraw(); } catch {}
    });
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  // Focus a specific request when the user clicks its row in the table.
  useEffect(() => {
    if (!focusRequestId || !timelineRef.current) return;
    const match = items.find(
      (it) => typeof it.title === "string" && it.title.includes(focusRequestId)
    );
    if (match) {
      try {
        timelineRef.current.focus(match.id, { animation: true });
      } catch { /* item not in dataset */ }
    }
  }, [focusRequestId, items]);

  const zoom = (hours: number | null) => {
    if (!timelineRef.current) return;
    const start = horizonStart;
    const end = hours
      ? new Date(start.getTime() + hours * 3600 * 1000)
      : horizonEnd;
    timelineRef.current.setWindow(start, end, { animation: true });
  };

  return (
    <div className="bg-surface border border-border rounded-xl shadow-inner-hl flex flex-col h-full min-h-0 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-border shrink-0">
        <div>
          <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-textMuted">
            Constellation Schedule
          </div>
          <div className="text-[10px] text-textMuted/80 mt-0.5">
            NX-01 / 02 / 03 · imaging passes · GS downlinks · rejected windows
          </div>
        </div>
        <div className="flex items-center gap-1">
          {ZOOMS.map((z) => (
            <button
              key={z.label}
              onClick={() => zoom(z.hours)}
              className="px-2.5 py-1 text-[10px] font-medium tracking-[0.1em] rounded-md border border-border text-textSecondary hover:bg-white/5 transition"
            >
              {z.label}
            </button>
          ))}
        </div>
      </div>
      <div ref={containerRef} className="flex-1 min-h-0" />
    </div>
  );
}
