import { useCallback, useMemo, useState } from "react";
import { TopNav, type FilterMode } from "./components/TopNav";
import { Sidebar, type ViewKey, type OrbitDef } from "./components/Sidebar";
import { useScheduler } from "./hooks/useScheduler";

import { DashboardOverview } from "./pages/DashboardOverview";
import { SchedulingPage }    from "./pages/SchedulingPage";
import { TargetDeckPage }    from "./pages/TargetDeckPage";
import { AnalyticsPage }     from "./pages/AnalyticsPage";
import { OrbitDefinitionPage } from "./pages/OrbitDefinitionPage";
import { SystemStatusPage }  from "./pages/SystemStatusPage";

function pad(n: number) { return String(n).padStart(2, "0"); }

function toLocalInput(d: Date) {
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}
function fromLocalInput(s: string) { return new Date(`${s}:00Z`); }

function defaultHorizon() {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), now.getUTCHours()));
  const end = new Date(start.getTime() + 24 * 3600 * 1000);
  return { start: toLocalInput(start), end: toLocalInput(end) };
}

export default function App() {
  const init = defaultHorizon();
  const [view, setView] = useState<ViewKey>("dashboard");
  const [horizonStart, setHorizonStart] = useState(init.start);
  const [horizonEnd, setHorizonEnd] = useState(init.end);
  const [compareBaseline, setCompareBaseline] = useState(true);
  const [filter, setFilter] = useState<FilterMode>("all");
  const [focusReq, setFocusReq] = useState<string | null>(null);

  const [missionName, setMissionName] = useState("PACIFIC RECON · Q2");
  const [orbit, setOrbit] = useState<OrbitDef>({
    inclination: "97.4",
    sma: "6878.137",
    raan: "22.0",
  });

  const sched = useScheduler();

  const horizonStartDate = useMemo(() => fromLocalInput(horizonStart), [horizonStart]);
  const horizonEndDate   = useMemo(() => fromLocalInput(horizonEnd),   [horizonEnd]);

  const onRun = useCallback(() => {
    setFilter("all");                          // never land on a filtered view post-run
    sched.run(horizonStartDate, horizonEndDate, compareBaseline);
    if (view === "dashboard" || view === "scheduling") return;
    setView("dashboard");
  }, [sched, horizonStartDate, horizonEndDate, compareBaseline, view]);

  // Switching pages always clears any active topnav filter so the destination
  // page renders a complete view by default. The chips remain available for
  // intentional drill-down within the current page.
  const handleViewChange = useCallback((v: ViewKey) => {
    setView(v);
    setFilter("all");
  }, []);

  // Alert counts derived from the schedule.
  const alerts = useMemo(() => {
    if (!sched.schedule) return { priority: 0, weather: 0, conflict: 0 };
    const r = sched.schedule.rejected;
    return {
      priority: r.filter((x) => x.priority >= 4).length,
      weather:  r.filter((x) => x.reason === "weather").length,
      conflict: r.filter((x) => x.reason === "conflict_lower_priority").length,
    };
  }, [sched.schedule]);

  const k = sched.schedule?.kpis;
  const b = sched.schedule?.baseline_kpis;

  return (
    <div className="h-full w-full overflow-hidden flex flex-col bg-bg">
      <TopNav filter={filter} onFilterChange={setFilter} alerts={alerts} />

      <div className="flex-1 min-h-0 flex">
        <Sidebar
          view={view}
          onViewChange={handleViewChange}
          fileName={sched.fileName}
          requestsCount={sched.requests.length}
          warnings={sched.warnings}
          status={sched.status}
          missionName={missionName}
          setMissionName={setMissionName}
          orbit={orbit}
          setOrbit={setOrbit}
          horizonStart={horizonStart}
          horizonEnd={horizonEnd}
          setHorizonStart={setHorizonStart}
          setHorizonEnd={setHorizonEnd}
          compareBaseline={compareBaseline}
          setCompareBaseline={setCompareBaseline}
          onUpload={sched.upload}
          onRun={onRun}
          loading={sched.loading}
          uploading={sched.uploading}
        />

        <main className="flex-1 min-w-0 min-h-0 p-4 overflow-hidden">
          {view === "dashboard" && (
            <DashboardOverview
              kpis={k}
              baselineKpis={b}
              aggregates={sched.schedule?.aggregates ?? null}
              requests={sched.requests}
              scheduled={sched.schedule?.scheduled ?? []}
              rejected={sched.schedule?.rejected ?? []}
            />
          )}
          {view === "scheduling" && (
            <SchedulingPage
              scheduled={sched.schedule?.scheduled ?? []}
              rejected={sched.schedule?.rejected ?? []}
              gsContacts={sched.schedule?.gs_contacts ?? []}
              satellites={sched.satellites}
              horizonStart={horizonStartDate}
              horizonEnd={horizonEndDate}
              filter={filter}
              focusReq={focusReq}
            />
          )}
          {view === "targets" && (
            <TargetDeckPage
              requests={sched.requests}
              scheduled={sched.schedule?.scheduled ?? []}
              rejected={sched.schedule?.rejected ?? []}
            />
          )}
          {view === "orbit" && (
            <OrbitDefinitionPage
              missionName={missionName}
              orbit={orbit}
              satellites={sched.satellites}
            />
          )}
          {view === "analytics" && (
            <AnalyticsPage
              aggregates={sched.schedule?.aggregates ?? null}
              satellites={sched.satellites}
            />
          )}
          {view === "status" && (
            <SystemStatusPage
              satellites={sched.satellites}
              backendOnline={sched.satellites.length > 0}
            />
          )}
        </main>
      </div>
    </div>
  );
}
