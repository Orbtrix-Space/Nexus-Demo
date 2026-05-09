export const colors = {
  // All surfaces = true black. Borders carry every visual separation.
  bg:            "#000000",
  surface:       "#000000",
  surfaceAlt:    "#000000",
  surfaceDeep:   "#000000",
  border:        "#1C1C1C",
  borderSoft:    "#141414",

  // Text
  textPrimary:   "#E6ECFF",
  textSecondary: "#94A3B8",
  textMuted:     "#64748B",

  // Brand / data — cyan kept ONLY for primary actions + key data points
  accent:        "#22D3EE",
  accentDeep:    "#0891B2",
  accentSoft:    "#0E1E22",
  accent2:       "#A5B4FC",  // periwinkle reserved for secondary data only

  // Semantics
  warn:          "#F59E0B",
  danger:        "#EF4444",
  ok:            "#22D3EE",
  info:          "#60A5FA",

  // Insight statuses
  statusClear:        "#22D3EE",
  statusRescheduled:  "#FACC15",
  statusRejected:     "#FB923C",
} as const;

export type ColorToken = keyof typeof colors;
