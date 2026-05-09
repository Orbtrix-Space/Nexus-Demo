import { Bell, CloudRain, Layers, Shield } from "lucide-react";
import { NexusWordmark } from "./NexusWordmark";

export type FilterMode = "all" | "priority" | "weather" | "conflict";

interface Props {
  filter: FilterMode;
  onFilterChange: (f: FilterMode) => void;
  alerts?: { priority: number; weather: number; conflict: number };
}

export function TopNav({ filter, onFilterChange, alerts }: Props) {
  return (
    <header className="h-14 px-5 flex items-center justify-between bg-surfaceAlt border-b border-border shrink-0">
      <div className="flex items-center text-textPrimary">
        <NexusWordmark className="text-2xl" />
      </div>

      <div className="flex items-center gap-2">
        <AlertChip
          icon={<Shield size={12} strokeWidth={1.75} />}
          label="Priority"
          count={alerts?.priority ?? 0}
          active={filter === "priority"}
          onClick={() => onFilterChange(filter === "priority" ? "all" : "priority")}
          color="text-accent"
        />
        <AlertChip
          icon={<CloudRain size={12} strokeWidth={1.75} />}
          label="Weather"
          count={alerts?.weather ?? 0}
          active={filter === "weather"}
          onClick={() => onFilterChange(filter === "weather" ? "all" : "weather")}
          color="text-warn"
        />
        <AlertChip
          icon={<Layers size={12} strokeWidth={1.75} />}
          label="Conflict"
          count={alerts?.conflict ?? 0}
          active={filter === "conflict"}
          onClick={() => onFilterChange(filter === "conflict" ? "all" : "conflict")}
          color="text-danger"
        />

        <span className="ml-2 bg-warn text-black font-semibold rounded-full px-3 py-1 text-[10.5px] tracking-[0.18em]">
          DEMO MODE
        </span>
        <button
          className="relative p-2 rounded-full hover:bg-white/5 text-textSecondary transition"
          aria-label="Notifications"
        >
          <Bell size={15} strokeWidth={1.75} />
          <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-warn" />
        </button>
        <div className="h-8 w-8 rounded-full bg-surface border border-border grid place-items-center text-[11px] font-semibold text-textSecondary">
          OP
        </div>
      </div>
    </header>
  );
}

function AlertChip({
  icon, label, count, active, onClick, color,
}: {
  icon: React.ReactNode;
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
  color: string;
}) {
  return (
    <button
      onClick={onClick}
      className={
        "flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[10.5px] tracking-[0.14em] uppercase transition " +
        (active
          ? "bg-accentSoft border-accent/40 text-accent"
          : "border-border text-textSecondary hover:bg-white/[0.03]")
      }
    >
      <span className={color}>{icon}</span>
      {label}
      <span className="text-textMuted font-mono text-[10px]">{count}</span>
    </button>
  );
}
