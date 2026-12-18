interface TooltipPayloadItem {
  name?: string;
  value?: number | string;
  color?: string;
  dataKey?: string;
  payload?: Record<string, unknown>;
}

interface ChartTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string | number;
  valueSuffix?: string;
}

export function ChartTooltip({ active, payload, label, valueSuffix = '' }: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-xl border border-white/15 bg-[#091328]/95 px-3.5 py-2.5 shadow-2xl backdrop-blur-xl text-xs">
      {label !== undefined && label !== '' && (
        <p className="font-medium text-white mb-1.5 max-w-[220px] leading-snug">{String(label)}</p>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={`${entry.dataKey || entry.name || idx}`} className="flex items-center justify-between gap-4">
            <span className="text-slate-300 truncate max-w-[160px]">{entry.name || 'Value'}</span>
            <span className="font-mono font-medium text-blue-200 tabular-nums whitespace-nowrap">
              {entry.value}
              {valueSuffix}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
