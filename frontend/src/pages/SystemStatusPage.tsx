import type { SatelliteInfo } from "../api/client";
import { PageHeader } from "./PageHeader";

interface Props {
  satellites: SatelliteInfo[];
  backendOnline: boolean;
}

export function SystemStatusPage({ satellites, backendOnline }: Props) {
  const items = [
    { label: "API",            value: backendOnline ? "ONLINE"  : "UNREACHABLE", detail: "FastAPI · :8000",   ok: backendOnline },
    { label: "Constellation",  value: `${satellites.length} sats`,                detail: "SSO · 500 km · 97.4°", ok: satellites.length > 0 },
    { label: "Ground Station", value: "SVALBARD",                                 detail: "78.23° N · 15.40° E",  ok: true },
    { label: "Optimizer",      value: "GREEDY · J2",                              detail: "priority-aware · per-sat non-overlap", ok: true },
    { label: "Weather Mock",   value: "DETERMINISTIC",                            detail: "seed-stable · per-AOI cloud %", ok: true },
    { label: "Demo Mode",      value: "ACTIVE",                                   detail: "no auth · no DB · no SGP4", ok: true },
  ];

  return (
    <div className="h-full min-h-0 flex flex-col gap-3 overflow-hidden">
      <PageHeader
        title="System Status"
        subtitle="services and components in the demo stack"
      />
      {/* Fixed-height card rows so cards don't balloon when the page area is tall */}
      <div className="grid grid-cols-3 auto-rows-[7rem] gap-3 shrink-0">
        {items.map((it) => (
          <div
            key={it.label}
            className="bg-surface border border-border rounded-lg px-5 py-3 flex flex-col justify-between min-h-0 overflow-hidden"
          >
            <div className="text-[10.5px] font-semibold tracking-[0.18em] uppercase text-textMuted">
              {it.label}
            </div>
            <div className="flex items-center gap-2.5">
              <span className={"h-2 w-2 rounded-full shrink-0 " + (it.ok ? "bg-accent" : "bg-danger")} />
              <span className={"text-base font-medium tracking-[0.06em] truncate " + (it.ok ? "text-textPrimary" : "text-danger")}>
                {it.value}
              </span>
            </div>
            <div className="text-[10px] tracking-[0.12em] uppercase text-textMuted/80 truncate">
              {it.detail}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
