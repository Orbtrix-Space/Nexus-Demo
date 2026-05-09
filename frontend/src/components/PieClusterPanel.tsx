import { motion } from "framer-motion";
import type { Aggregates, SatelliteInfo } from "../api/client";
import { colors } from "../theme/colors";

interface Props {
  aggregates: Aggregates | null;
  satellites: SatelliteInfo[];
}

/* ---- Cohesive cool palette: cyan = primary signal, slates = inactive,
       blue/indigo for cool-distinct multi-category. No warning reds. ---- */

// Scheduled (primary) vs Rejected (muted)
const YIELD_COLORS = [colors.accent /* #22D3EE */, "#475569" /* slate-600 */];

// Rejection Reasons: cool tri-tone, no warning yellow/red
const REJECTION_COLORS = ["#60A5FA" /* blue-400 */, "#94A3B8" /* slate-400 */, "#475569" /* slate-600 */];

// Priority Served: cyan ramp (P1 lightest → P5 deepest)
const PRIORITY_COLORS = ["#A5F3FC", "#67E8F9", "#22D3EE", "#0891B2", "#0E7490"];

interface DonutDatum { name: string; value: number; color: string; }

/* ---- Hand-drawn SVG donut: thin stroke, 1° gaps, faint background track. ---- */
function DonutSvg({ data }: { data: DonutDatum[] }) {
  const R = 46;
  const r = 40;          // 6-unit stroke — thin and elegant
  const trackR = (R + r) / 2;
  const stroke = R - r;
  const gapDeg = 1;
  const total = data.reduce((a, b) => a + b.value, 0);

  // Empty state: faint track only
  if (total === 0) {
    return (
      <svg viewBox="-50 -50 100 100" className="w-full h-full block">
        <circle r={trackR} fill="none" stroke="rgba(148, 163, 184, 0.10)" strokeWidth={stroke} />
      </svg>
    );
  }

  const nonZero = data.filter((d) => d.value > 0);

  // Single-segment (100%): solid stroked circle, no path arc weirdness
  if (nonZero.length === 1) {
    const d = nonZero[0];
    return (
      <svg viewBox="-50 -50 100 100" className="w-full h-full block">
        <circle r={trackR} fill="none" stroke="rgba(148, 163, 184, 0.10)" strokeWidth={stroke} />
        <circle r={trackR} fill="none" stroke={d.color} strokeWidth={stroke} />
      </svg>
    );
  }

  let acc = 0;
  return (
    <svg viewBox="-50 -50 100 100" className="w-full h-full block">
      {/* Background "track" gives the ring presence even when one segment dominates */}
      <circle r={trackR} fill="none" stroke="rgba(148, 163, 184, 0.08)" strokeWidth={stroke} />
      {nonZero.map((d) => {
        const frac = d.value / total;
        const startDeg = acc * 360 + gapDeg / 2;
        const endDeg = (acc + frac) * 360 - gapDeg / 2;
        acc += frac;
        if (endDeg <= startDeg) return null;
        const a0 = ((startDeg - 90) * Math.PI) / 180;
        const a1 = ((endDeg - 90) * Math.PI) / 180;
        const x0 = Math.cos(a0) * R, y0 = Math.sin(a0) * R;
        const x1 = Math.cos(a1) * R, y1 = Math.sin(a1) * R;
        const xi0 = Math.cos(a0) * r, yi0 = Math.sin(a0) * r;
        const xi1 = Math.cos(a1) * r, yi1 = Math.sin(a1) * r;
        const large = endDeg - startDeg > 180 ? 1 : 0;
        const path = `M ${x0} ${y0} A ${R} ${R} 0 ${large} 1 ${x1} ${y1} L ${xi1} ${yi1} A ${r} ${r} 0 ${large} 0 ${xi0} ${yi0} Z`;
        return <path key={d.name} d={path} fill={d.color} />;
      })}
    </svg>
  );
}

function Donut({
  title,
  total,
  data,
}: {
  title: string;
  total: number;
  data: DonutDatum[];
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="bg-surface border border-border rounded-xl p-4 flex flex-col min-h-0 overflow-hidden h-full"
    >
      <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-textMuted shrink-0">
        {title}
      </div>

      {/* Donut: fixed 150×150 square so SVG and the center label share an
          identical bounding box at every viewport. */}
      <div className="flex-1 min-h-0 mt-2 flex items-center justify-center">
        <div className="relative w-[150px] h-[150px] shrink-0">
          <DonutSvg data={data} />
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <div className="text-[34px] font-semibold font-mono text-textPrimary leading-none tabular-nums">
              {total}
            </div>
            <div className="text-[8px] font-medium uppercase tracking-[0.32em] text-textMuted/70 mt-2">
              total
            </div>
          </div>
        </div>
      </div>

      {/* Vertically aligned legend: 6px dot swatch matches segment fill exactly,
          name + value spaced via grid so columns line up across rows. */}
      <div className="shrink-0 mt-3 flex flex-col gap-1.5">
        {data.map((d) => (
          <div
            key={d.name}
            className="grid grid-cols-[10px_1fr_auto] items-center gap-2.5 text-[11px]"
          >
            <span
              className="h-[6px] w-[6px] rounded-full block"
              style={{ background: d.color }}
            />
            <span className="text-textSecondary truncate">{d.name}</span>
            <span className="text-textPrimary font-mono tabular-nums">{d.value}</span>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

function EmptyDonut({ title }: { title: string }) {
  return (
    <div className="bg-surface border border-border rounded-xl p-4 flex flex-col min-h-0 overflow-hidden h-full">
      <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-textMuted">
        {title}
      </div>
      <div className="flex-1 grid place-items-center text-textMuted/60 text-[11px]">
        No data yet
      </div>
    </div>
  );
}

export function PieClusterPanel({ aggregates, satellites }: Props) {
  if (!aggregates) {
    return (
      <div className="grid grid-cols-4 gap-3 h-full min-h-0">
        {["Scheduled vs Rejected", "Rejection Reasons", "Priority Served", "Load by Satellite"].map(
          (t) => <EmptyDonut key={t} title={t} />
        )}
      </div>
    );
  }

  const yieldData: DonutDatum[] = [
    { name: "Scheduled", value: aggregates.yield.Scheduled, color: YIELD_COLORS[0] },
    { name: "Rejected",  value: aggregates.yield.Rejected,  color: YIELD_COLORS[1] },
  ];
  const yieldTotal = yieldData.reduce((a, b) => a + b.value, 0);

  const rejectionData: DonutDatum[] = [
    { name: "No Access", value: aggregates.rejection_breakdown["No Access"], color: REJECTION_COLORS[0] },
    { name: "Weather",   value: aggregates.rejection_breakdown.Weather,      color: REJECTION_COLORS[1] },
    { name: "Conflict",  value: aggregates.rejection_breakdown.Conflict,     color: REJECTION_COLORS[2] },
  ].filter((d) => d.value > 0);
  const rejectionTotal = rejectionData.reduce((a, b) => a + b.value, 0);

  const priorityData: DonutDatum[] = (["P1", "P2", "P3", "P4", "P5"] as const)
    .map((p, i) => ({
      name: p,
      value: aggregates.priority_distribution[p] || 0,
      color: PRIORITY_COLORS[i],
    }))
    .filter((d) => d.value > 0);
  const priorityTotal = priorityData.reduce((a, b) => a + b.value, 0);

  const satColorMap = new Map(satellites.map((s) => [s.sat_id, s.color]));
  const loadData: DonutDatum[] = Object.entries(aggregates.load_by_satellite)
    .map(([sat, count]) => ({
      name: sat,
      value: count,
      color: satColorMap.get(sat) || colors.accent,
    }))
    .filter((d) => d.value > 0);
  const loadTotal = loadData.reduce((a, b) => a + b.value, 0);

  return (
    <div className="grid grid-cols-4 gap-3 h-full min-h-0">
      <Donut title="Scheduled vs Rejected" total={yieldTotal}    data={yieldData}    />
      <Donut title="Rejection Reasons"     total={rejectionTotal} data={rejectionData} />
      <Donut title="Priority Served"       total={priorityTotal} data={priorityData} />
      <Donut title="Load by Satellite"     total={loadTotal}     data={loadData}     />
    </div>
  );
}
