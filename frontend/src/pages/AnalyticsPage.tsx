import { PieClusterPanel } from "../components/PieClusterPanel";
import type { Aggregates, SatelliteInfo } from "../api/client";
import { PageHeader } from "./PageHeader";

interface Props {
  aggregates: Aggregates | null;
  satellites: SatelliteInfo[];
}

export function AnalyticsPage({ aggregates, satellites }: Props) {
  const scheduled = aggregates?.yield.Scheduled ?? 0;
  const rejected  = aggregates?.yield.Rejected  ?? 0;
  const total     = scheduled + rejected;
  const yieldPct  = total > 0 ? Math.round((scheduled / total) * 100) : 0;

  // Weighted average priority of scheduled targets
  const priorityDist = aggregates?.priority_distribution ?? {};
  const priSum = Object.entries(priorityDist).reduce(
    (acc, [k, v]) => acc + parseInt(k.slice(1)) * v, 0
  );
  const priCount = Object.values(priorityDist).reduce((a, b) => a + b, 0);
  const avgPriority = priCount > 0 ? priSum / priCount : 0;

  // Per-satellite load
  const loadBySat = aggregates?.load_by_satellite ?? {};
  const maxLoad = Math.max(1, ...Object.values(loadBySat));
  const satColorMap = new Map(satellites.map((s) => [s.sat_id, s.color]));

  return (
    <div className="h-full min-h-0 flex flex-col gap-3 overflow-hidden">
      <PageHeader
        title="Analytics"
        subtitle="full breakdowns · yield · rejection mix · priority · sat load"
      />

      {/* KPI strip */}
      <div className="grid grid-cols-4 gap-3 h-20 shrink-0 min-w-0">
        <Tile label="Total Targets" value={`${total}`} />
        <Tile label="Tasking Yield" value={total > 0 ? `${yieldPct}%` : "—"} />
        <Tile
          label="Avg Priority Served"
          value={avgPriority > 0 ? `P${avgPriority.toFixed(1)}` : "—"}
        />
        <Tile label="Constellation" value={`${satellites.length}`} suffix="sats" />
      </div>

      {/* Donut row — fills available vertical space */}
      <div className="flex-1 min-h-0 min-w-0">
        <PieClusterPanel aggregates={aggregates} satellites={satellites} />
      </div>

      {/* Per-satellite load bars */}
      <div className="h-32 shrink-0 min-w-0 bg-surface border border-border rounded-xl px-5 py-3 flex flex-col overflow-hidden">
        <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-textMuted shrink-0">
          Per-Satellite Tasking Load
        </div>
        <div className="flex-1 min-h-0 mt-2 flex flex-col justify-center gap-1.5">
          {satellites.length === 0 && (
            <div className="text-textMuted text-[11px]">Backend offline.</div>
          )}
          {satellites.map((s) => {
            const count = loadBySat[s.sat_id] || 0;
            const pct = (count / maxLoad) * 100;
            const sharePct = total > 0 ? Math.round((count / scheduled || 0) * 100) : 0;
            return (
              <div key={s.sat_id} className="grid grid-cols-[5rem_1fr_4rem] items-center gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-2.5 w-2.5 rounded-sm shrink-0"
                    style={{ background: satColorMap.get(s.sat_id) || "#22D3EE" }}
                  />
                  <span className="text-textSecondary font-mono text-[11px] truncate">
                    {s.sat_id}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-borderSoft overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${pct}%`,
                      background: satColorMap.get(s.sat_id) || "#22D3EE",
                    }}
                  />
                </div>
                <div className="text-right text-[11px] font-mono text-textPrimary tabular-nums">
                  {count}
                  <span className="text-textMuted ml-1.5">
                    {scheduled > 0 ? `${sharePct}%` : ""}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Tile({ label, value, suffix }: { label: string; value: string; suffix?: string }) {
  return (
    <div className="bg-surface border border-border rounded-xl px-4 py-2.5 shadow-inner-hl flex flex-col justify-between min-h-0 overflow-hidden">
      <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-textMuted">
        {label}
      </div>
      <div className="flex items-baseline gap-2 mt-0.5">
        <div className="text-3xl font-bold tracking-tight text-accent font-mono leading-none truncate">
          {value}
        </div>
        {suffix && (
          <div className="text-[11px] uppercase tracking-[0.14em] text-textMuted">
            {suffix}
          </div>
        )}
      </div>
    </div>
  );
}
