import type { OrbitDef } from "../components/Sidebar";
import type { SatelliteInfo } from "../api/client";
import { PageHeader } from "./PageHeader";

interface Props {
  missionName: string;
  orbit: OrbitDef;
  satellites: SatelliteInfo[];
}

const R_EARTH = 6378.137;
const MU = 398600.4418;

function periodMin(altKm: number): number {
  const a = R_EARTH + altKm;
  return (2 * Math.PI * Math.sqrt((a * a * a) / MU)) / 60;
}

export function OrbitDefinitionPage({ missionName, orbit, satellites }: Props) {
  const avgPeriod = satellites.length
    ? satellites.reduce((s, x) => s + periodMin(x.altitude_km), 0) / satellites.length
    : 0;
  const avgAlt = satellites.length
    ? satellites.reduce((s, x) => s + x.altitude_km, 0) / satellites.length
    : 0;

  return (
    <div className="grid grid-rows-[auto_5rem_minmax(0,1fr)] gap-3 min-h-0 h-full">
      <PageHeader
        title="Orbit Definition"
        subtitle="constellation parameters · demo locked"
      />

      {/* Top row: 4 compact stat tiles */}
      <div className="grid grid-cols-4 gap-3 min-h-0">
        <StatTile label="Mission" value={missionName || "—"} mono={false} />
        <StatTile label="Constellation Size" value={`${satellites.length}`} suffix="sats" />
        <StatTile label="Avg Period" value={avgPeriod ? avgPeriod.toFixed(1) : "—"} suffix="min" />
        <StatTile label="Avg Altitude" value={avgAlt ? avgAlt.toFixed(0) : "—"} suffix="km" />
      </div>

      {/* Bottom: orbital diagram (left) + constellation detail table (right) */}
      <div className="grid grid-cols-[24rem_1fr] gap-3 min-h-0">
        <OrbitalDiagram orbit={orbit} satellites={satellites} />
        <ConstellationTable satellites={satellites} />
      </div>
    </div>
  );
}

function StatTile({
  label, value, suffix, mono = true,
}: {
  label: string;
  value: string;
  suffix?: string;
  mono?: boolean;
}) {
  return (
    <div className="bg-surface border border-border rounded-lg px-4 py-3 flex flex-col justify-between min-h-0 overflow-hidden">
      <div className="text-[10px] font-semibold tracking-[0.18em] uppercase text-textMuted">
        {label}
      </div>
      <div className="flex items-baseline gap-2 mt-1">
        <div
          className={
            "text-2xl text-textPrimary leading-none tracking-tight truncate " +
            (mono ? "font-mono font-bold text-accent" : "font-semibold")
          }
        >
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

function OrbitalDiagram({
  orbit, satellites,
}: { orbit: OrbitDef; satellites: SatelliteInfo[] }) {
  /* Top-down schematic: Earth disc in the center, three orbital plane
     ellipses oriented at each satellite's RAAN. SSO at inc 97.4° looks like
     a thin ellipse from above. Sat dots placed at RAAN angle on the orbit. */
  return (
    <div className="bg-surface border border-border rounded-lg p-4 flex flex-col min-h-0 overflow-hidden">
      <div className="text-[10px] font-semibold tracking-[0.18em] uppercase text-textMuted shrink-0">
        Orbital Planes
      </div>
      <div className="flex-1 min-h-0 grid place-items-center">
        <svg viewBox="-150 -150 300 300" className="w-full h-full max-h-full">
          {/* Earth disc */}
          <circle
            r={50}
            fill="#050507"
            stroke="#1C1C1C"
            strokeWidth={1}
          />
          {/* Equator-ish ring */}
          <circle
            r={50}
            fill="none"
            stroke="#22D3EE"
            strokeOpacity={0.18}
            strokeDasharray="2 4"
          />
          <text
            x={0}
            y={3}
            textAnchor="middle"
            fontFamily="Poppins, sans-serif"
            fontSize={8}
            fill="#94A3B8"
            letterSpacing="0.2em"
          >
            EARTH
          </text>

          {/* Each satellite's orbital plane */}
          {satellites.map((s) => {
            const a = (s.raan_deg * Math.PI) / 180;
            return (
              <g key={s.sat_id} transform={`rotate(${s.raan_deg})`}>
                <ellipse
                  rx={120}
                  ry={20}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={1.4}
                  opacity={0.85}
                />
                {/* Sat marker on the ellipse */}
                <circle
                  cx={120}
                  cy={0}
                  r={3.5}
                  fill={s.color}
                />
                <text
                  x={134}
                  y={3}
                  fontFamily="Poppins, sans-serif"
                  fontSize={8}
                  fill={s.color}
                  letterSpacing="0.1em"
                  // counter-rotate label so it stays readable
                  transform={`rotate(${-s.raan_deg} 134 0)`}
                >
                  {s.sat_id}
                </text>
              </g>
            );
          })}

          {satellites.length === 0 && (
            <text
              x={0}
              y={130}
              textAnchor="middle"
              fontFamily="Poppins, sans-serif"
              fontSize={9}
              fill="#64748B"
            >
              backend offline
            </text>
          )}
        </svg>
      </div>

      <div className="grid grid-cols-3 gap-2 shrink-0 mt-3">
        <DiagramKey label="INC" value={`${orbit.inclination}°`} />
        <DiagramKey label="SMA" value={`${orbit.sma}`} suffix="km" />
        <DiagramKey label="RAAN0" value={`${orbit.raan}°`} />
      </div>
    </div>
  );
}

function DiagramKey({
  label, value, suffix,
}: { label: string; value: string; suffix?: string }) {
  return (
    <div className="bg-surfaceDeep border border-borderSoft rounded-md px-2 py-1.5">
      <div className="text-[8.5px] tracking-[0.18em] uppercase text-textMuted">{label}</div>
      <div className="flex items-baseline gap-1 mt-0.5">
        <div className="text-[11px] font-mono text-accent">{value}</div>
        {suffix && <div className="text-[9px] text-textMuted">{suffix}</div>}
      </div>
    </div>
  );
}

function ConstellationTable({ satellites }: { satellites: SatelliteInfo[] }) {
  return (
    <div className="bg-surface border border-border rounded-lg flex flex-col min-h-0 overflow-hidden">
      <div className="px-5 py-3 border-b border-border shrink-0 flex items-center justify-between">
        <div>
          <div className="text-[10px] font-semibold tracking-[0.18em] uppercase text-textMuted">
            Constellation Detail
          </div>
          <div className="text-[10px] text-textMuted/80 mt-0.5">
            per-satellite orbital elements
          </div>
        </div>
        <div className="text-[10px] tracking-[0.14em] uppercase text-textMuted font-mono">
          {satellites.length} live
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto">
        <table className="w-full text-[12px] border-separate border-spacing-0">
          <thead className="sticky top-0 z-10 bg-[#0A0A0F]">
            <tr className="text-[10px] tracking-[0.14em] uppercase text-textMuted">
              <Th>Satellite</Th>
              <Th>Altitude</Th>
              <Th>Inc.</Th>
              <Th>RAAN</Th>
              <Th>LTAN</Th>
              <Th>Period</Th>
              <Th>Ecc</Th>
              <Th>Color</Th>
            </tr>
          </thead>
          <tbody>
            {satellites.map((s) => (
              <tr key={s.sat_id} className="hover:bg-white/[0.02] transition">
                <Td className="text-textPrimary font-mono">{s.sat_id}</Td>
                <Td className="text-textSecondary font-mono">{s.altitude_km.toFixed(0)} km</Td>
                <Td className="text-textSecondary font-mono">{s.inclination_deg.toFixed(2)}°</Td>
                <Td className="text-textSecondary font-mono">{s.raan_deg.toFixed(2)}°</Td>
                <Td className="text-textSecondary font-mono">{s.ltan_hour.toFixed(1)}h</Td>
                <Td className="text-textSecondary font-mono">{periodMin(s.altitude_km).toFixed(2)} min</Td>
                <Td className="text-textSecondary font-mono">{s.eccentricity.toFixed(4)}</Td>
                <Td>
                  <span className="inline-flex items-center gap-2 text-textMuted font-mono text-[11px]">
                    <span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} />
                    {s.color}
                  </span>
                </Td>
              </tr>
            ))}
            {satellites.length === 0 && (
              <tr>
                <td colSpan={8} className="text-center text-textMuted py-10 text-[11px]">
                  Backend not reachable.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return (
    <th className="text-left font-medium px-5 py-2 border-b border-border bg-[#0A0A0F]">
      {children}
    </th>
  );
}

function Td({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <td className={"px-5 py-2 border-b border-borderSoft " + className}>
      {children}
    </td>
  );
}
