import { KpiCard } from "../components/KpiCard";
import { DashboardDonuts } from "../components/DashboardDonuts";
import { InsightsTable } from "../components/InsightsTable";
import type { ImagingRequest, RejectedRequest, ScheduledTask, Aggregates, KPIs } from "../api/client";
import { PageHeader } from "./PageHeader";

interface Props {
  kpis: KPIs | null | undefined;
  baselineKpis: KPIs | null | undefined;
  aggregates: Aggregates | null;
  requests: ImagingRequest[];
  scheduled: ScheduledTask[];
  rejected: RejectedRequest[];
}

export function DashboardOverview({
  kpis: k, baselineKpis: b, aggregates, requests, scheduled, rejected,
}: Props) {
  const deltaFor = (
    primary: number | undefined,
    baseline: number | undefined | null,
    higherBetter: boolean,
    fmt: (v: number) => string
  ) => {
    if (primary === undefined || baseline === undefined || baseline === null) return undefined;
    const diff = primary - baseline;
    const direction: "up" | "down" | "flat" =
      Math.abs(diff) < 1e-6 ? "flat" : diff > 0 ? "up" : "down";
    const isImprovement =
      direction === "flat" ? false : higherBetter ? diff > 0 : diff < 0;
    return { label: fmt(baseline), direction, isImprovement };
  };

  return (
    /* Strict flex column: every row has its own min-h-0 + overflow-hidden so no
       row can spill into another. Donuts get the flex-1 leftover slice. */
    <div className="h-full min-h-0 flex flex-col gap-3 overflow-hidden">
      <PageHeader
        title="Dashboard Overview"
        subtitle="real-time tasking performance · cyan = primary signal"
      />

      {/* Row 1 — KPIs (fixed h-20) */}
      <div className="grid grid-cols-4 gap-3 h-20 shrink-0 min-w-0">
        <KpiCard
          label="Capacity Utilization"
          value={k ? `${k.capacity_utilization_pct.toFixed(1)}%` : "—"}
          numeric={k?.capacity_utilization_pct}
          format={(v) => `${v.toFixed(1)}%`}
          delta={deltaFor(k?.capacity_utilization_pct, b?.capacity_utilization_pct, true, (v) => `${v.toFixed(1)}%`)}
        />
        <KpiCard
          label="Avg Priority Served"
          value={k ? `P${k.avg_priority_served.toFixed(1)}` : "—"}
          numeric={k?.avg_priority_served}
          format={(v) => `P${v.toFixed(1)}`}
          delta={deltaFor(k?.avg_priority_served, b?.avg_priority_served, true, (v) => `P${v.toFixed(2)}`)}
        />
        <KpiCard
          label="Avg Cloud Cover"
          value={k ? `${k.avg_cloud_cover_pct.toFixed(0)}%` : "—"}
          numeric={k?.avg_cloud_cover_pct}
          format={(v) => `${v.toFixed(0)}%`}
          delta={deltaFor(k?.avg_cloud_cover_pct, b?.avg_cloud_cover_pct, false, (v) => `${v.toFixed(0)}%`)}
        />
        <KpiCard
          label="Total Targets Tasked"
          value={k ? `${k.scheduled.toLocaleString()}` : "—"}
          numeric={k?.scheduled}
          format={(v) => `${Math.round(v).toLocaleString()}`}
          delta={deltaFor(k?.scheduled, b?.scheduled, true, (v) => `${v}`)}
        />
      </div>

      {/* Row 2 — Donuts (fixed compact height — content is text + legend, no vis) */}
      <div className="h-36 shrink-0 min-w-0">
        <DashboardDonuts aggregates={aggregates} />
      </div>

      {/* Row 3 — Insights table (flex-1, fills remaining vertical space) */}
      <div className="flex-1 min-h-0 min-w-0">
        <InsightsTable
          requests={requests}
          scheduled={scheduled}
          rejected={rejected}
        />
      </div>
    </div>
  );
}
