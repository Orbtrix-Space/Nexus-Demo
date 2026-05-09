import {
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
} from "recharts";
import { Info } from "lucide-react";
import { motion } from "framer-motion";
import { colors } from "../theme/colors";

interface Props {
  scheduled: number;
  rejected: number;
}

export function TaskingYieldGauge({ scheduled, rejected }: Props) {
  const total = scheduled + rejected;
  const pct = total > 0 ? Math.round((scheduled / total) * 100) : 0;
  const data = [{ name: "yield", value: pct, fill: colors.accent }];

  return (
    <div className="bg-surface border border-border rounded-xl p-4 shadow-inner-hl flex flex-col h-full min-h-0 overflow-hidden">
      <div className="flex items-center justify-between">
        <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-textMuted">
          Tasking Yield
        </div>
        <div
          className="text-textMuted hover:text-textSecondary transition cursor-help"
          title="Percentage of submitted requests successfully scheduled."
        >
          <Info size={13} strokeWidth={1.75} />
        </div>
      </div>

      <div className="flex-1 min-h-0 relative">
        <ResponsiveContainer width="100%" height="100%">
          <RadialBarChart
            innerRadius="72%"
            outerRadius="100%"
            barSize={10}
            data={data}
            startAngle={90}
            endAngle={-270}
          >
            <PolarAngleAxis type="number" domain={[0, 100]} tick={false} axisLine={false} />
            <RadialBar
              background={{ fill: colors.borderSoft }}
              dataKey="value"
              cornerRadius={5}
              isAnimationActive
              animationDuration={700}
            />
          </RadialBarChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <motion.div
            key={pct}
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="text-4xl font-bold font-mono tracking-tight text-accent leading-none"
          >
            {total > 0 ? `${pct}%` : "—"}
          </motion.div>
          <div className="text-[10px] uppercase tracking-[0.18em] text-textMuted mt-2">
            Yield
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-textMuted shrink-0">
        <div className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
          {scheduled} scheduled
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-danger" />
          {rejected} rejected
        </div>
      </div>
    </div>
  );
}
