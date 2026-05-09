import type { Aggregates } from "../api/client";

interface Props {
  aggregates: Aggregates | null;
}

export function DashboardDonuts({ aggregates }: Props) {
  // Derive Tasking Yield numbers
  const scheduled = aggregates?.yield.Scheduled ?? 0;
  const rejected  = aggregates?.yield.Rejected  ?? 0;
  const total     = scheduled + rejected;
  const yieldPct  = total > 0 ? `${Math.round((scheduled / total) * 100)}%` : "—";

  // Derive Rejection Reasons numbers
  const weather   = aggregates?.rejection_breakdown.Weather      ?? 0;
  const conflict  = aggregates?.rejection_breakdown.Conflict     ?? 0;
  const capacity  = aggregates?.rejection_breakdown["No Access"] ?? 0;
  const rejTotal  = weather + conflict + capacity;

  return (
    <div className="grid grid-cols-2 gap-3 h-full min-h-0 min-w-0">
      {/* TASKING YIELD */}
      <div className="bg-[#0A0A0F] border border-[#1A1A24] rounded-xl p-4 h-full min-h-0 overflow-hidden flex items-center gap-5">
        {/* LEFT: number block — fixed width, isolated */}
        <div className="flex flex-col items-start shrink-0 w-28">
          <div className="text-[11px] tracking-[0.14em] text-zinc-500 uppercase mb-1">
            Tasking Yield
          </div>
          <div className="text-5xl font-bold text-cyan-400 leading-none font-mono">
            {yieldPct}
          </div>
          <div className="text-[10px] tracking-[0.14em] text-zinc-500 uppercase mt-2">
            of {total}
          </div>
        </div>

        {/* RIGHT: legend rows — takes remaining space */}
        <div className="flex-1 min-w-0 flex flex-col justify-center gap-2">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-cyan-400"></span>
              <span className="text-zinc-300 tracking-wider">SCHEDULED</span>
            </div>
            <span className="text-zinc-200 font-mono">{scheduled}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-400"></span>
              <span className="text-zinc-300 tracking-wider">REJECTED</span>
            </div>
            <span className="text-zinc-200 font-mono">{rejected}</span>
          </div>
        </div>
      </div>

      {/* REJECTION REASONS */}
      <div className="bg-[#0A0A0F] border border-[#1A1A24] rounded-xl p-4 h-full min-h-0 overflow-hidden flex items-center gap-5">
        <div className="flex flex-col items-start shrink-0 w-28">
          <div className="text-[11px] tracking-[0.14em] text-zinc-500 uppercase mb-1">
            Rejection Reasons
          </div>
          <div className="text-5xl font-bold text-cyan-400 leading-none font-mono">
            {rejTotal}
          </div>
          <div className="text-[10px] tracking-[0.14em] text-zinc-500 uppercase mt-2">
            of {total}
          </div>
        </div>

        <div className="flex-1 min-w-0 flex flex-col justify-center gap-2">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-400"></span>
              <span className="text-zinc-300 tracking-wider">WEATHER</span>
            </div>
            <span className="text-zinc-200 font-mono">{weather}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-yellow-500"></span>
              <span className="text-zinc-300 tracking-wider">CONFLICT</span>
            </div>
            <span className="text-zinc-200 font-mono">{conflict}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-indigo-400"></span>
              <span className="text-zinc-300 tracking-wider">CAPACITY</span>
            </div>
            <span className="text-zinc-200 font-mono">{capacity}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
