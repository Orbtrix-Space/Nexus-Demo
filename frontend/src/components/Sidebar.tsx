import { useRef, useState } from "react";
import {
  Activity, BarChart3, Compass, LayoutGrid, Target, UploadCloud,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type ViewKey =
  | "dashboard"
  | "orbit"
  | "targets"
  | "scheduling"
  | "analytics"
  | "status";

export interface OrbitDef {
  inclination: string;
  sma: string;
  raan: string;
}

interface Props {
  view: ViewKey;
  onViewChange: (v: ViewKey) => void;

  fileName: string;
  requestsCount: number;
  warnings: { row: number; request_id?: string | null; message: string }[];
  status: { kind: "idle" | "ok" | "err"; text: string };

  missionName: string;
  setMissionName: (v: string) => void;
  orbit: OrbitDef;
  setOrbit: (v: OrbitDef) => void;

  horizonStart: string;
  horizonEnd: string;
  setHorizonStart: (v: string) => void;
  setHorizonEnd: (v: string) => void;
  compareBaseline: boolean;
  setCompareBaseline: (v: boolean) => void;

  onUpload: (file: File) => void;
  onRun: () => void;
  loading: boolean;
  uploading: boolean;
}

const NAV_ITEMS: { id: ViewKey; label: string; icon: LucideIcon }[] = [
  { id: "dashboard",  label: "Dashboard",        icon: LayoutGrid },
  { id: "orbit",      label: "Orbit Definition", icon: Compass },
  { id: "targets",    label: "Target Deck",      icon: Target },
  { id: "scheduling", label: "Scheduling",       icon: Activity },
  { id: "analytics",  label: "Analytics",        icon: BarChart3 },
  { id: "status",     label: "System Status",    icon: Activity },
];

const sectionLabel = "text-[10px] font-semibold tracking-[0.18em] uppercase text-textMuted";

export function Sidebar({
  view, onViewChange,
  fileName, requestsCount, warnings, status,
  missionName, setMissionName, orbit, setOrbit,
  horizonStart, horizonEnd, setHorizonStart, setHorizonEnd,
  compareBaseline, setCompareBaseline,
  onUpload, onRun, loading, uploading,
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);

  const statusColor =
    status.kind === "ok" ? "text-accent" : status.kind === "err" ? "text-danger" : "text-textMuted";

  return (
    <aside className="w-72 shrink-0 bg-surfaceAlt border-r border-border flex flex-col min-h-0">
      {/* NAVIGATION — pinned, never scrolls */}
      <section className="px-4 pt-4 pb-3 border-b border-border flex flex-col gap-2 shrink-0">
        <div className={sectionLabel}>Navigation</div>
        <nav className="flex flex-col">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = view === id;
            return (
              <button
                key={id}
                onClick={() => onViewChange(id)}
                className={
                  "flex items-center gap-3 px-2 py-1.5 rounded-md text-[12px] tracking-[0.04em] transition " +
                  (active
                    ? "bg-accentSoft text-accent"
                    : "text-textSecondary hover:bg-white/[0.03] hover:text-textPrimary")
                }
              >
                <Icon size={14} strokeWidth={1.75} />
                <span className="uppercase tracking-[0.1em] text-[11px] font-medium">
                  {label}
                </span>
                {active && (
                  <span className="ml-auto h-1.5 w-1.5 rounded-full bg-accent" />
                )}
              </button>
            );
          })}
        </nav>
      </section>

      {/* MISSION SETUP — scrolls if cramped */}
      <div className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-4 min-h-0">
        <section className="flex flex-col gap-3">
          <div className={sectionLabel}>Mission Setup</div>

          <div>
            <div className="text-[10px] font-medium tracking-[0.14em] uppercase text-textMuted mb-1">
              Mission Name
            </div>
            <input
              type="text"
              value={missionName}
              onChange={(e) => setMissionName(e.target.value)}
              placeholder="e.g. PACIFIC RECON Q2"
              className="w-full bg-surfaceDeep border border-border rounded-md px-2.5 py-1.5 text-xs text-textPrimary placeholder:text-textMuted focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <div className="text-[10px] font-medium tracking-[0.14em] uppercase text-textMuted mb-1">
              Orbit Definition
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              <OrbitField label="Inc" suffix="°" value={orbit.inclination}
                onChange={(v) => setOrbit({ ...orbit, inclination: v })} />
              <OrbitField label="SMA" suffix="km" value={orbit.sma}
                onChange={(v) => setOrbit({ ...orbit, sma: v })} />
              <OrbitField label="RAAN" suffix="°" value={orbit.raan}
                onChange={(v) => setOrbit({ ...orbit, raan: v })} />
            </div>
            <div className="text-[9px] text-textMuted/70 tracking-[0.1em] uppercase mt-1">
              demo · constellation locked
            </div>
          </div>

          <div>
            <div className="text-[10px] font-medium tracking-[0.14em] uppercase text-textMuted mb-1">
              Target Deck
            </div>
            <div
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => {
                e.preventDefault(); setDrag(false);
                if (e.dataTransfer.files?.[0]) onUpload(e.dataTransfer.files[0]);
              }}
              className={
                "h-20 border border-dashed rounded-md px-3 py-2 flex items-center gap-2.5 cursor-pointer transition " +
                (drag ? "border-accent bg-accent/5" : "border-border hover:bg-white/[0.02]")
              }
            >
              <UploadCloud size={16} strokeWidth={1.75} className="text-accent shrink-0" />
              <div className="min-w-0 flex-1">
                <div
                  className="text-xs font-medium text-textPrimary leading-tight truncate"
                  title={fileName || undefined}
                >
                  {fileName ? fileName : "Drop .xlsx Target Deck"}
                </div>
                <div className="text-[10px] text-textMuted truncate mt-1">
                  {fileName ? `${requestsCount} targets` : "or click to browse"}
                </div>
              </div>
              <input
                ref={fileRef}
                type="file"
                accept=".xlsx,.xls"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && onUpload(e.target.files[0])}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="text-[10px] font-medium tracking-[0.14em] uppercase text-textMuted mb-1">
                Horizon Start
              </div>
              <input
                type="datetime-local"
                value={horizonStart}
                onChange={(e) => setHorizonStart(e.target.value)}
                className="w-full bg-surfaceDeep border border-border rounded-md px-2 py-1.5 text-[11px] text-textPrimary focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <div className="text-[10px] font-medium tracking-[0.14em] uppercase text-textMuted mb-1">
                Horizon End
              </div>
              <input
                type="datetime-local"
                value={horizonEnd}
                onChange={(e) => setHorizonEnd(e.target.value)}
                className="w-full bg-surfaceDeep border border-border rounded-md px-2 py-1.5 text-[11px] text-textPrimary focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-medium text-textPrimary">Compare to Baseline</div>
              <div className="text-[10px] text-textMuted">FIFO benchmark overlay</div>
            </div>
            <label className="switch">
              <input
                type="checkbox"
                checked={compareBaseline}
                onChange={(e) => setCompareBaseline(e.target.checked)}
              />
              <span className="slider" />
            </label>
          </div>

          {warnings.length > 0 && (
            <div className="text-[11px] text-warn space-y-1 max-h-16 overflow-y-auto">
              {warnings.slice(0, 3).map((w, i) => (
                <div key={i}>
                  Row {w.row}{w.request_id ? ` (${w.request_id})` : ""}: {w.message}
                </div>
              ))}
              {warnings.length > 3 && <div>… and {warnings.length - 3} more</div>}
            </div>
          )}
        </section>
      </div>

      {/* ACTIONS — pinned at bottom, never scrolls */}
      <section className="px-4 pt-3 pb-3 border-t border-border flex flex-col gap-2 shrink-0">
        <div className={sectionLabel}>Actions</div>
        <button
          onClick={onRun}
          disabled={requestsCount === 0 || loading || uploading}
          className="w-full bg-accent text-bg font-semibold text-xs tracking-[0.18em] uppercase rounded-md py-2.5 transition hover:bg-accentDeep hover:text-textPrimary disabled:bg-surfaceDeep disabled:text-textMuted disabled:cursor-not-allowed"
        >
          {loading ? "Optimizing…" : "Run Optimization"}
        </button>
      </section>

      {/* Status bar */}
      <div className={"border-t border-border px-4 py-1.5 text-[10px] tracking-[0.06em] truncate shrink-0 " + statusColor}>
        {status.text}
      </div>
    </aside>
  );
}

function OrbitField({
  label, value, onChange, suffix,
}: { label: string; value: string; onChange: (v: string) => void; suffix: string }) {
  return (
    <div className="bg-surfaceDeep border border-border rounded-md px-2 py-1.5 flex flex-col gap-0.5 focus-within:border-accent transition">
      <div className="text-[8.5px] tracking-[0.18em] uppercase text-textMuted">{label}</div>
      <div className="flex items-baseline gap-0.5">
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="bg-transparent w-full text-[11px] font-mono text-textPrimary focus:outline-none"
        />
        <span className="text-[9px] text-textMuted">{suffix}</span>
      </div>
    </div>
  );
}
