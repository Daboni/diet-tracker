import { useState } from 'react'
import { saveWater, saveWaterTarget } from '../storage'

interface Props {
  date: string
  ml: number
  onChange: (ml: number) => void
  target: number
  onTargetChange: (ml: number) => void
}

const PRESETS = [
  { ml: 1500, label: '1.5L' },
  { ml: 2000, label: '2.0L' },
  { ml: 2500, label: '2.5L' },
]

function formatMl(ml: number): string {
  return `${(ml / 1000).toFixed(1)}L`
}

export default function WaterLog({ date, ml, onChange, target, onTargetChange }: Props) {
  const [flashKey, setFlashKey] = useState(0)

  const pct = Math.min(Math.round((ml / target) * 100), 100)
  const reached = ml >= target

  function handleAdd(amount: number) {
    const updated = Math.max(0, ml + amount)
    saveWater(date, updated)
    onChange(updated)
    setFlashKey(k => k + 1)
  }

  function handleSetTarget(preset: number) {
    saveWaterTarget(preset)
    onTargetChange(preset)
  }

  return (
    <div className="card">
      <h2>Water</h2>
      <p className="big-value">
        {formatMl(ml)}{' '}
        <span className="total-label">/ {formatMl(target)}</span>
      </p>
      <div className="water-progress">
        <div
          key={flashKey}
          className={`water-progress-fill${reached ? ' water-progress-fill--reached' : ''}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="entry-macros">
        {reached ? 'Goal reached!' : `${pct}%`}
      </p>
      <div className="form-row" style={{ marginTop: 12 }}>
        <button className="btn-secondary" onClick={() => handleAdd(-100)} disabled={ml <= 0}>−100 ml</button>
        <button onClick={() => handleAdd(200)}>+200 ml</button>
        <button onClick={() => handleAdd(500)}>+500 ml</button>
      </div>
      <p className="recent-label" style={{ marginTop: 16 }}>Daily target</p>
      <div className="type-toggle">
        {PRESETS.map(p => (
          <button
            key={p.ml}
            className={target === p.ml ? 'type-btn active' : 'type-btn'}
            onClick={() => handleSetTarget(p.ml)}
          >
            {p.label}
          </button>
        ))}
      </div>
    </div>
  )
}
