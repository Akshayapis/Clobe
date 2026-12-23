import { formatINR } from '../types';

export function RevenueAreaChart({
  data,
}: {
  data: Array<{ label: string; volume: number; count: number }>;
}) {
  const width = 760;
  const height = 220;
  const padX = 42;
  const padY = 24;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const maxVal = Math.max(1000, ...data.map((d) => d.volume));
  const stepX = data.length > 1 ? innerW / (data.length - 1) : innerW;

  const points = data.map((d, idx) => {
    const x = padX + idx * stepX;
    const y = padY + innerH - (d.volume / maxVal) * innerH;
    return { x, y, ...d };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padY + innerH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padY + innerH).toFixed(1)} Z`
      : '';

  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const labelStride = Math.max(1, Math.ceil(data.length / 7));

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[460px] h-auto">
        <defs>
          <linearGradient id="guruAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#0282ad" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {ticks.map((t) => {
          const y = padY + innerH - t * innerH;
          return (
            <g key={t}>
              <line x1={padX} x2={width - padX} y1={y} y2={y} stroke="currentColor" className="text-slate-200 dark:text-slate-800" strokeDasharray="4 4" />
              <text x={padX - 6} y={y + 4} textAnchor="end" fontSize="9.5" className="fill-slate-400">
                {t === 0 ? '₹0' : `₹${Math.round((maxVal * t) / 1000)}k`}
              </text>
            </g>
          );
        })}

        {areaPath && <path d={areaPath} fill="url(#guruAreaGrad)" />}
        {linePath && <path d={linePath} fill="none" stroke="#0282ad" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />}

        {points.map((p, idx) => (
          <g key={p.label + idx}>
            <circle cx={p.x} cy={p.y} r={p.volume > 0 ? 4 : 2.5} fill="#0ea5e9" stroke="#ffffff" strokeWidth="1.5">
              <title>{`${p.label}: ${formatINR(p.volume)} (${p.count} orders)`}</title>
            </circle>
            {idx % labelStride === 0 && (
              <text x={p.x} y={height - 4} textAnchor="middle" fontSize="9.5" className="fill-slate-400">
                {p.label}
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}
