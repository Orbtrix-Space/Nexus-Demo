import { motion, useMotionValue, useTransform, animate } from "framer-motion";
import { useEffect } from "react";

interface Props {
  label: string;
  value: string;
  delta?: {
    label: string;
    direction: "up" | "down" | "flat";
    isImprovement: boolean;
  };
  numeric?: number;
  format?: (n: number) => string;
}

export function KpiCard({ label, value, delta, numeric, format }: Props) {
  const mv = useMotionValue(0);
  const display = useTransform(mv, (v) => (format ? format(v) : v.toFixed(0)));

  useEffect(() => {
    if (numeric === undefined) return;
    const controls = animate(mv, numeric, { duration: 0.7, ease: "easeOut" });
    return () => controls.stop();
  }, [numeric, mv]);

  const chipCls = delta
    ? delta.direction === "flat"
      ? "bg-textMuted/10 text-textMuted border-textMuted/20"
      : delta.isImprovement
        ? "bg-ok/10 text-ok border-ok/30"
        : "bg-danger/10 text-danger border-danger/30"
    : "";

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="bg-surface border border-border rounded-xl px-4 py-2.5 shadow-inner-hl flex flex-col justify-between min-h-0 overflow-hidden"
    >
      <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-textMuted">
        {label}
      </div>
      <div className="flex items-baseline gap-3 mt-0.5">
        <div className="text-3xl font-bold tracking-tight text-accent font-mono leading-none">
          {numeric !== undefined ? <motion.span>{display}</motion.span> : value}
        </div>
        {delta && (
          <div
            className={
              "text-xs px-2 py-0.5 rounded-md border font-medium tracking-wide whitespace-nowrap " +
              chipCls
            }
          >
            {delta.direction === "up" && "▲ "}
            {delta.direction === "down" && "▼ "}
            {delta.label}
          </div>
        )}
      </div>
    </motion.div>
  );
}
