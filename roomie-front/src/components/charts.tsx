import { useState } from 'react'

/* ---------- Línea suave con área degradada (Gasto Semanal / Tendencias) ---------- */

export function LineChart({
  labels,
  values,
  height = 200,
  prefix = '$',
}: {
  labels: string[]
  values: number[]
  height?: number
  prefix?: string
}) {
  const [hover, setHover] = useState<number | null>(null)
  const W = 600
  const H = 160
  const pad = 12
  const max = Math.max(...values) * 1.15
  const min = Math.min(...values) * 0.6
  const x = (i: number) => pad + (i * (W - pad * 2)) / (values.length - 1)
  const y = (v: number) => H - pad - ((v - min) / (max - min)) * (H - pad * 2)

  // Curva suave (Catmull-Rom → Bézier)
  const pts = values.map((v, i) => [x(i), y(v)] as const)
  let d = `M ${pts[0][0]},${pts[0][1]}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[Math.min(pts.length - 1, i + 2)]
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C ${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p2[0]},${p2[1]}`
  }
  const area = `${d} L ${x(values.length - 1)},${H - 2} L ${x(0)},${H - 2} Z`

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H + 24}`}
        className="w-full"
        style={{ height }}
        onMouseLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id="lineFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#lineFill)" />
        <path d={d} fill="none" stroke="#2563eb" strokeWidth="2.5" strokeLinecap="round" />
        {pts.map(([px, py], i) => (
          <g key={i}>
            {/* zona de hover generosa */}
            <rect
              x={px - (W / values.length) / 2}
              y={0}
              width={W / values.length}
              height={H}
              fill="transparent"
              onMouseEnter={() => setHover(i)}
            />
            {(i % 2 === 0 || hover === i) && (
              <circle
                cx={px}
                cy={py}
                r={hover === i ? 5 : 4}
                fill="#2563eb"
                stroke="#fff"
                strokeWidth="2"
              />
            )}
            <text
              x={px}
              y={H + 16}
              textAnchor="middle"
              className="fill-slate-400"
              fontSize="11"
            >
              {labels[i]}
            </text>
          </g>
        ))}
        {hover !== null && (
          <g>
            <line
              x1={pts[hover][0]}
              y1={pad}
              x2={pts[hover][0]}
              y2={H - pad}
              stroke="#cbd5e1"
              strokeDasharray="3 3"
            />
            <rect
              x={Math.min(Math.max(pts[hover][0] - 32, 2), W - 66)}
              y={Math.max(pts[hover][1] - 34, 2)}
              width="64"
              height="24"
              rx="6"
              fill="#0f172a"
            />
            <text
              x={Math.min(Math.max(pts[hover][0], 34), W - 34)}
              y={Math.max(pts[hover][1] - 18, 18)}
              textAnchor="middle"
              fill="#fff"
              fontSize="12"
              fontWeight="600"
            >
              {prefix}
              {values[hover].toFixed(2)}
            </text>
          </g>
        )}
      </svg>
    </div>
  )
}

/* ---------- Barras verticales (Gasto total del mes) ---------- */

export function BarChart({
  labels,
  values,
  height = 190,
}: {
  labels: string[]
  values: number[]
  height?: number
}) {
  const [hover, setHover] = useState<number | null>(null)
  const max = Math.max(...values)
  return (
    <div className="flex items-end gap-2 sm:gap-3" style={{ height }}>
      {values.map((v, i) => {
        const last = i === values.length - 1
        return (
          <div
            key={i}
            className="relative flex flex-1 flex-col items-center justify-end gap-1.5 self-stretch"
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
          >
            {hover === i && (
              <span className="absolute -top-1 rounded-md bg-slate-900 px-2 py-0.5 text-[11px] font-semibold text-white">
                ${v.toFixed(0)}
              </span>
            )}
            <div
              className={`w-full max-w-10 rounded-t-md transition-colors ${
                last ? 'bg-brand-600' : hover === i ? 'bg-brand-500' : 'bg-brand-200'
              }`}
              style={{ height: `${(v / max) * 78}%` }}
            />
            <span className="text-[11px] text-slate-400">{labels[i]}</span>
          </div>
        )
      })}
    </div>
  )
}

/* ---------- Donut (Gastos por categoría) ---------- */

export interface DonutSlice {
  label: string
  value: number
  color: string
}

export function Donut({
  slices,
  size = 150,
  thickness = 16,
  centerTop,
  centerBottom,
}: {
  slices: DonutSlice[]
  size?: number
  thickness?: number
  centerTop: string
  centerBottom?: string
}) {
  const total = slices.reduce((s, x) => s + x.value, 0)
  const r = (size - thickness) / 2
  const C = 2 * Math.PI * r
  const gap = 3 // separación entre segmentos
  let offset = 0
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0">
      <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
        {slices.map((s, i) => {
          const len = (s.value / total) * C
          const el = (
            <circle
              key={i}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={s.color}
              strokeWidth={thickness}
              strokeDasharray={`${Math.max(len - gap, 1)} ${C - Math.max(len - gap, 1)}`}
              strokeDashoffset={-offset}
              strokeLinecap="round"
            />
          )
          offset += len
          return el
        })}
      </g>
      <text
        x="50%"
        y={centerBottom ? '46%' : '50%'}
        textAnchor="middle"
        dominantBaseline="central"
        className="fill-slate-900"
        fontSize={size * 0.16}
        fontWeight="700"
      >
        {centerTop}
      </text>
      {centerBottom && (
        <text
          x="50%"
          y="61%"
          textAnchor="middle"
          dominantBaseline="central"
          className="fill-slate-400"
          fontSize={size * 0.075}
          fontWeight="500"
        >
          {centerBottom}
        </text>
      )}
    </svg>
  )
}

/* ---------- Barra de progreso ---------- */

export function Progress({
  pct,
  color = 'bg-brand-600',
  className = '',
}: {
  pct: number
  color?: string
  className?: string
}) {
  return (
    <div className={`h-1.5 w-full overflow-hidden rounded-full bg-slate-100 ${className}`}>
      <div
        className={`h-full rounded-full ${color}`}
        style={{ width: `${Math.min(pct, 100)}%` }}
      />
    </div>
  )
}
