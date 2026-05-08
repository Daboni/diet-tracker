const W = 300
const H = 96
const PAD_X = 16
const PAD_TOP = 16
const PAD_BOTTOM = 24
const CHART_W = W - PAD_X * 2
const CHART_H = H - PAD_TOP - PAD_BOTTOM

interface DayPoint {
  date: string
  kg: number | null
}

function dayLabel(date: string) {
  return new Date(date + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short' })
}

export default function WeightChart({ data }: { data: DayPoint[] }) {
  const filled = data.filter(d => d.kg !== null) as Array<{ date: string; kg: number }>

  if (filled.length < 2) {
    return <p className="chart-empty">Log weight on 2+ days to see your trend.</p>
  }

  const kgs = filled.map(p => p.kg)
  const minKg = Math.min(...kgs)
  const maxKg = Math.max(...kgs)
  const range = maxKg - minKg || 1

  const cx = (i: number) => PAD_X + (i / (data.length - 1)) * CHART_W
  const cy = (kg: number) => PAD_TOP + (1 - (kg - minKg) / range) * CHART_H

  const plotted = data
    .map((d, i) => (d.kg !== null ? { i, kg: d.kg } : null))
    .filter(Boolean) as Array<{ i: number; kg: number }>

  const polyline = plotted.map(p => `${cx(p.i)},${cy(p.kg)}`).join(' ')

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="weight-chart" aria-hidden="true">
      {/* baseline */}
      <line
        x1={PAD_X} y1={PAD_TOP + CHART_H}
        x2={W - PAD_X} y2={PAD_TOP + CHART_H}
        stroke="var(--border)" strokeWidth="1"
      />

      {/* day labels */}
      {data.map((d, i) => (
        <text key={i} x={cx(i)} y={H - 6} textAnchor="middle" fontSize="9" fill="var(--text-muted)">
          {dayLabel(d.date)}
        </text>
      ))}

      {/* trend line */}
      <polyline
        points={polyline}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {/* dots + value labels */}
      {plotted.map((p, i) => (
        <g key={i}>
          <circle cx={cx(p.i)} cy={cy(p.kg)} r="3.5" fill="var(--accent)" />
          <text
            x={cx(p.i)} y={cy(p.kg) - 7}
            textAnchor="middle" fontSize="9"
            fill="var(--accent)" fontWeight="600"
          >
            {p.kg}
          </text>
        </g>
      ))}
    </svg>
  )
}
