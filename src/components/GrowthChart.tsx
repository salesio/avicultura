import type { GrowthLog } from '../types';
import { STANDARD_WEIGHT_CURVE } from '../utils/format';

interface Props {
  logs: GrowthLog[];
  targetWeightGrams: number;
  compact?: boolean;
}

export function GrowthChart({ logs, targetWeightGrams, compact = false }: Props) {
  const actualPoints = logs
    .filter((l) => l.avgWeightGrams > 0)
    .sort((a, b) => a.dayOfLife - b.dayOfLife)
    .map((l) => ({ day: l.dayOfLife, weight: l.avgWeightGrams }));

  const maxDay = Math.max(42, ...actualPoints.map((p) => p.day));
  const maxWeight = Math.max(targetWeightGrams, 2700, ...actualPoints.map((p) => p.weight));

  const W = compact ? 340 : 620;
  const H = compact ? 135 : 240;
  const padL = compact ? 38 : 52;
  const padR = compact ? 12 : 20;
  const padT = compact ? 14 : 20;
  const padB = compact ? 24 : 34;

  const x = (day: number) => padL + (day / maxDay) * (W - padL - padR);
  const y = (w: number) => H - padB - (w / maxWeight) * (H - padT - padB);

  const stdPath = STANDARD_WEIGHT_CURVE.map(
    (p, idx) => `${idx === 0 ? 'M' : 'L'} ${x(p.day).toFixed(1)} ${y(p.weight).toFixed(1)}`
  ).join(' ');

  const actualPath = actualPoints
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${x(p.day).toFixed(1)} ${y(p.weight).toFixed(1)}`)
    .join(' ');

  const areaPath =
    actualPoints.length > 0
      ? `${actualPath} L ${x(actualPoints[actualPoints.length - 1].day).toFixed(1)} ${y(0).toFixed(1)} L ${x(actualPoints[0].day).toFixed(1)} ${y(0).toFixed(1)} Z`
      : '';

  const yTicks = compact ? [0, 1000, 2000] : [0, 500, 1000, 1500, 2000, 2500].filter((t) => t <= maxWeight);
  const xTicks = compact ? [1, 14, 28, 42] : [1, 7, 14, 21, 28, 35, 42].filter((d) => d <= maxDay);

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto">
        <defs>
          <linearGradient id="tmcelArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#007a3d" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#007a3d" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {yTicks.map((t) => (
          <g key={t}>
            <line
              x1={padL}
              y1={y(t)}
              x2={W - padR}
              y2={y(t)}
              stroke="#e5e7eb"
              strokeDasharray="3 3"
            />
            <text x={padL - 5} y={y(t) + 3} textAnchor="end" className="fill-stone-400 text-[9px]">
              {t >= 1000 ? `${t / 1000}kg` : `${t}g`}
            </text>
          </g>
        ))}

        {xTicks.map((d) => (
          <g key={d}>
            <text x={x(d)} y={H - 6} textAnchor="middle" className="fill-stone-400 text-[9px]">
              D{d}
            </text>
          </g>
        ))}

        {/* Standard curve */}
        <path
          d={stdPath}
          fill="none"
          stroke="#d9a700"
          strokeWidth={compact ? 1.5 : 2}
          strokeDasharray="4 3"
        />

        {/* Actual area + line */}
        {actualPoints.length > 1 && <path d={areaPath} fill="url(#tmcelArea)" />}
        {actualPoints.length > 0 && (
          <path
            d={actualPath}
            fill="none"
            stroke="#007a3d"
            strokeWidth={compact ? 2.5 : 3}
            strokeLinecap="round"
          />
        )}

        {/* Actual dots */}
        {actualPoints.map((p, idx) => (
          <g key={p.day}>
            <circle
              cx={x(p.day)}
              cy={y(p.weight)}
              r={compact ? 3 : 4.5}
              fill={idx === actualPoints.length - 1 ? '#fcd116' : '#007a3d'}
              stroke="#005c2e"
              strokeWidth={1.5}
            />
            {(!compact || idx === actualPoints.length - 1) && (
              <text
                x={x(p.day)}
                y={y(p.weight) - 7}
                textAnchor="middle"
                className="fill-[#005c2e] text-[9px] font-bold"
              >
                {p.weight}g
              </text>
            )}
          </g>
        ))}
      </svg>

      <div className="flex items-center justify-between text-[11px] text-stone-500 mt-1 px-1">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-[#007a3d] inline-block rounded" /> Peso Real
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 border-t-2 border-dashed border-[#d9a700] inline-block" /> Meta Cobb/Ross
        </span>
      </div>
    </div>
  );
}
