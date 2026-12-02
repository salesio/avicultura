import type { GrowthLog } from '../types';
import { STANDARD_WEIGHT_CURVE } from '../utils/format';

interface Props {
  logs: GrowthLog[];
  targetWeightGrams: number;
}

export function GrowthChart({ logs, targetWeightGrams }: Props) {
  const actualPoints = logs
    .filter((l) => l.avgWeightGrams > 0)
    .sort((a, b) => a.dayOfLife - b.dayOfLife)
    .map((l) => ({ day: l.dayOfLife, weight: l.avgWeightGrams }));

  const maxDay = Math.max(42, ...actualPoints.map((p) => p.day));
  const maxWeight = Math.max(
    targetWeightGrams,
    2700,
    ...actualPoints.map((p) => p.weight)
  );

  const W = 620;
  const H = 240;
  const padL = 52;
  const padR = 20;
  const padT = 20;
  const padB = 34;

  const x = (day: number) => padL + (day / maxDay) * (W - padL - padR);
  const y = (w: number) => H - padB - (w / maxWeight) * (H - padT - padB);

  const stdPath = STANDARD_WEIGHT_CURVE.map(
    (p, idx) => `${idx === 0 ? 'M' : 'L'} ${x(p.day).toFixed(1)} ${y(p.weight).toFixed(1)}`
  ).join(' ');

  const actualPath = actualPoints
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${x(p.day).toFixed(1)} ${y(p.weight).toFixed(1)}`)
    .join(' ');

  const yTicks = [0, 500, 1000, 1500, 2000, 2500].filter((t) => t <= maxWeight);
  const xTicks = [1, 7, 14, 21, 28, 35, 42].filter((d) => d <= maxDay);

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[460px] h-auto">
        {/* Horizontal grid */}
        {yTicks.map((t) => (
          <g key={t}>
            <line
              x1={padL}
              y1={y(t)}
              x2={W - padR}
              y2={y(t)}
              stroke="#e7e5e4"
              strokeDasharray="3 3"
            />
            <text x={padL - 8} y={y(t) + 4} textAnchor="end" className="fill-stone-500 text-[10px]">
              {t}g
            </text>
          </g>
        ))}

        {/* X ticks */}
        {xTicks.map((d) => (
          <g key={d}>
            <line x1={x(d)} y1={padT} x2={x(d)} y2={H - padB} stroke="#f5f5f4" />
            <text x={x(d)} y={H - 12} textAnchor="middle" className="fill-stone-500 text-[10px]">
              Dia {d}
            </text>
          </g>
        ))}

        {/* Standard curve */}
        <path
          d={stdPath}
          fill="none"
          stroke="#a8a29e"
          strokeWidth={2}
          strokeDasharray="5 4"
        />

        {/* Actual curve */}
        {actualPoints.length > 0 && (
          <path d={actualPath} fill="none" stroke="#d97706" strokeWidth={3} strokeLinecap="round" />
        )}

        {/* Actual dots */}
        {actualPoints.map((p) => (
          <g key={p.day}>
            <circle cx={x(p.day)} cy={y(p.weight)} r={4.5} fill="#d97706" stroke="#fff" strokeWidth={1.5} />
            <text
              x={x(p.day)}
              y={y(p.weight) - 9}
              textAnchor="middle"
              className="fill-amber-800 text-[10px] font-semibold"
            >
              {p.weight}g
            </text>
          </g>
        ))}
      </svg>

      <div className="flex items-center gap-6 text-xs text-stone-600 mt-1 px-2">
        <span className="inline-flex items-center gap-2">
          <span className="w-4 h-0.5 bg-amber-600 inline-block" /> Peso Real do Lote
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-4 h-0.5 border-t-2 border-dashed border-stone-400 inline-block" /> Curva Padrão (Cobb/Ross)
        </span>
      </div>
    </div>
  );
}
