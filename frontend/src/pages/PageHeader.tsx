interface Props {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}

export function PageHeader({ title, subtitle, right }: Props) {
  return (
    <div className="flex items-end justify-between min-h-0 shrink-0">
      <div>
        <div className="text-base font-semibold tracking-[0.2em] uppercase text-textPrimary">
          {title}
        </div>
        {subtitle && (
          <div className="text-[10px] text-textMuted tracking-[0.14em] uppercase mt-0.5">
            {subtitle}
          </div>
        )}
      </div>
      {right && <div>{right}</div>}
    </div>
  );
}
