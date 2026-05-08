import { useState } from 'react'
import type { ExerciseEntry, SetRecord } from '../types'
import { saveExerciseEntries, saveCardioKcal, saveStrengthKcal, getRecentExerciseEntries } from '../storage'

interface Props {
  date: string
  entries: ExerciseEntry[]
  onChange: (entries: ExerciseEntry[]) => void
  cardioKcal: number
  onCardioKcalChange: (kcal: number) => void
  strengthKcal: number
  onStrengthKcalChange: (kcal: number) => void
}

function setLabel(s: SetRecord): string {
  if (s.weight !== undefined && s.weight >= 0) return `${s.reps}×${s.weight}kg`
  return `${s.reps} reps`
}

function strengthSummary(e: ExerciseEntry): string {
  if (!e.setRecords?.length) return ''
  return e.setRecords.map(setLabel).join(' · ')
}

function strengthStats(e: ExerciseEntry): string {
  const records = e.setRecords ?? []
  if (records.length === 0) return ''
  const volume = records.reduce((sum, s) =>
    s.weight !== undefined ? sum + s.reps * s.weight : sum, 0)
  const parts = [`${records.length} sets`]
  if (volume > 0) parts.push(`${volume}kg volume`)
  return parts.join(' · ')
}

const PREVIEW_COUNT = 3

export default function ExerciseLog({ date, entries, onChange, cardioKcal, onCardioKcalChange, strengthKcal, onStrengthKcalChange }: Props) {
  const [expanded, setExpanded] = useState(false)
  const [cardioKcalInput, setCardioKcalInput] = useState(cardioKcal > 0 ? String(cardioKcal) : '')
  const [strengthKcalInput, setStrengthKcalInput] = useState(strengthKcal > 0 ? String(strengthKcal) : '')
  const [type, setType] = useState<'cardio' | 'strength'>('cardio')
  const [name, setName] = useState('')
  // cardio
  const [duration, setDuration] = useState('')
  const [memo, setMemo] = useState('')
  // strength — per-set inputs
  const [reps, setReps] = useState('')
  const [weight, setWeight] = useState('')
  const [setRecords, setSetRecords] = useState<SetRecord[]>([])

  const [recentItems, setRecentItems] = useState(() => getRecentExerciseEntries(7))

  function handleKcalSave(kind: 'cardio' | 'strength') {
    const input = kind === 'cardio' ? cardioKcalInput : strengthKcalInput
    const setInput = kind === 'cardio' ? setCardioKcalInput : setStrengthKcalInput
    const n = parseInt(input, 10)
    const value = Number.isFinite(n) && n > 0 ? n : 0
    if (kind === 'cardio') { saveCardioKcal(date, value); onCardioKcalChange(value) }
    else { saveStrengthKcal(date, value); onStrengthKcalChange(value) }
    if (value === 0) setInput('')
  }

  function handleKcalAdjust(kind: 'cardio' | 'strength', delta: number) {
    const input = kind === 'cardio' ? cardioKcalInput : strengthKcalInput
    const base = parseInt(input, 10) || 0
    const value = Math.max(0, base + delta)
    const display = value > 0 ? String(value) : ''
    if (kind === 'cardio') {
      setCardioKcalInput(display); saveCardioKcal(date, value); onCardioKcalChange(value)
    } else {
      setStrengthKcalInput(display); saveStrengthKcal(date, value); onStrengthKcalChange(value)
    }
  }

  function switchType(t: 'cardio' | 'strength') {
    setType(t)
    setName(''); setDuration(''); setMemo('')
    setReps(''); setWeight(''); setSetRecords([])
  }

  function handleAddSet() {
    const repsNum = parseInt(reps, 10)
    if (!Number.isFinite(repsNum) || repsNum < 1) return
    const weightNum = parseFloat(weight)
    const s: SetRecord = { reps: repsNum }
    if (weight !== '' && Number.isFinite(weightNum) && weightNum >= 0) s.weight = weightNum
    setSetRecords(prev => [...prev, s])
    setReps('')
    setWeight('')
  }

  function handleDeleteSet(index: number) {
    setSetRecords(prev => prev.filter((_, i) => i !== index))
  }

  function handleAddCardio() {
    if (!name.trim()) return
    const mins = parseInt(duration, 10)
    if (isNaN(mins) || mins <= 0) return
    const entry: ExerciseEntry = {
      id: crypto.randomUUID(),
      name: name.trim(),
      type: 'cardio',
      duration: mins,
      ...(memo.trim() ? { memo: memo.trim() } : {}),
    }
    const updated = [...entries, entry]
    saveExerciseEntries(date, updated)
    onChange(updated)
    setRecentItems(getRecentExerciseEntries(7))
    setName(''); setDuration(''); setMemo('')
  }

  function handleLogExercise() {
    if (!name.trim() || setRecords.length === 0) return
    const trimmedName = name.trim()
    const existingIndex = entries.findIndex(
      e => e.type === 'strength' && e.name === trimmedName
    )
    let updated: ExerciseEntry[]
    if (existingIndex !== -1) {
      const existing = entries[existingIndex]
      const merged: ExerciseEntry = {
        ...existing,
        setRecords: [...(existing.setRecords ?? []), ...setRecords],
      }
      updated = entries.map((e, i) => i === existingIndex ? merged : e)
    } else {
      updated = [...entries, {
        id: crypto.randomUUID(),
        name: trimmedName,
        type: 'strength',
        setRecords,
      }]
    }
    saveExerciseEntries(date, updated)
    onChange(updated)
    setRecentItems(getRecentExerciseEntries(7))
    setSetRecords([])
    setReps('')
    setWeight('')
  }

  function handleDelete(id: string) {
    const updated = entries.filter(e => e.id !== id)
    saveExerciseEntries(date, updated)
    onChange(updated)
  }

  function onEnterCardio(e: React.KeyboardEvent) {
    if (e.key === 'Enter') handleAddCardio()
  }

  function onEnterSet(e: React.KeyboardEvent) {
    if (e.key === 'Enter') handleAddSet()
  }

  const cardioTotal = entries
    .filter(e => (e.type ?? 'cardio') === 'cardio')
    .reduce((s, e) => s + (e.duration ?? 0), 0)
  const strengthCount = entries.filter(e => e.type === 'strength').length
  const summaryParts: string[] = []
  if (cardioTotal > 0) summaryParts.push(`${cardioTotal} min cardio`)
  if (strengthCount > 0) summaryParts.push(`${strengthCount} strength ${strengthCount === 1 ? 'entry' : 'entries'}`)

  const canLog = name.trim().length > 0 && setRecords.length > 0

  return (
    <div className="card">
      <h2>Exercise</h2>

      {recentItems.length > 0 && (
        <div className="recent-section">
          <p className="recent-label">Recent</p>
          <div className="recent-chips">
            {recentItems.map(r => (
              <button
                key={r.name}
                className="recent-chip"
                onClick={() => {
                  setName(r.name)
                  if (r.type) setType(r.type)
                }}
              >
                {r.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="type-toggle">
        <button
          className={type === 'cardio' ? 'type-btn active' : 'type-btn'}
          onClick={() => switchType('cardio')}
        >
          Cardio
        </button>
        <button
          className={type === 'strength' ? 'type-btn active' : 'type-btn'}
          onClick={() => switchType('strength')}
        >
          Strength
        </button>
      </div>

      {type === 'cardio' ? (
        <>
          <div className="form-row">
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              onKeyDown={onEnterCardio}
              placeholder="Exercise name"
              className="input-grow"
            />
            <input
              type="number"
              value={duration}
              onChange={e => setDuration(e.target.value)}
              onKeyDown={onEnterCardio}
              placeholder="min"
              className="input-short"
            />
          </div>
          <div className="form-row" style={{ marginTop: 8 }}>
            <input
              value={memo}
              onChange={e => setMemo(e.target.value)}
              onKeyDown={onEnterCardio}
              placeholder="Memo (optional)"
              className="input-grow"
            />
            <button onClick={handleAddCardio}>Add</button>
          </div>
        </>
      ) : (
        <>
          <div className="form-row">
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Exercise name"
              className="input-grow"
            />
          </div>
          <div className="form-row" style={{ marginTop: 8 }}>
            <input
              type="number"
              value={reps}
              onChange={e => setReps(e.target.value)}
              onKeyDown={onEnterSet}
              placeholder="reps"
              className="input-macro"
            />
            <input
              type="number"
              value={weight}
              onChange={e => setWeight(e.target.value)}
              onKeyDown={onEnterSet}
              placeholder="kg (opt)"
              className="input-macro"
            />
            <button className="btn-secondary" onClick={handleAddSet}>+ Set</button>
          </div>

          {setRecords.length > 0 && (
            <ul className="entry-list" style={{ marginTop: 8 }}>
              {setRecords.map((s, i) => (
                <li key={i}>
                  <div className="entry-main">
                    <span className="entry-left">{setLabel(s)}</span>
                    <span className="entry-right">
                      <button className="btn-delete" onClick={() => handleDeleteSet(i)} aria-label="Delete set">×</button>
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="form-row" style={{ marginTop: 8 }}>
            <button onClick={handleLogExercise} disabled={!canLog} style={{ flex: 1, opacity: canLog ? 1 : 0.4 }}>
              Log Exercise
            </button>
          </div>
        </>
      )}

      {entries.length === 0 && (
        <p className="entry-macros" style={{ marginTop: 12 }}>No entries yet</p>
      )}
      {entries.length > 0 && (() => {
        const visibleEntries = expanded ? entries : entries.slice(-PREVIEW_COUNT)
        return (
          <>
            <ul className="entry-list">
              {visibleEntries.map(e => {
                const isStrength = e.type === 'strength'
                const summary = isStrength ? strengthSummary(e) : `${e.duration ?? 0} min${e.memo ? ` · ${e.memo}` : ''}`
                const stats = isStrength ? strengthStats(e) : ''
                return (
                  <li key={e.id}>
                    <div className="entry-main">
                      <span className="entry-name">
                        <span className="exercise-tag">{isStrength ? 'strength' : 'cardio'}</span>
                        {e.name}
                      </span>
                      <button className="btn-delete" onClick={() => handleDelete(e.id)} aria-label="Delete">×</button>
                    </div>
                    {summary && <p className="entry-macros">{summary}</p>}
                    {stats && <p className="entry-macros">{stats}</p>}
                  </li>
                )
              })}
            </ul>
            {entries.length > PREVIEW_COUNT && (
              <button className="btn-secondary" style={{ width: '100%', marginTop: 4 }} onClick={() => setExpanded(v => !v)}>
                {expanded ? 'Collapse' : `Show all (${entries.length})`}
              </button>
            )}
            {summaryParts.length > 0 && (
              <p className="section-total">{summaryParts.join(' · ')}</p>
            )}
          </>
        )
      })()}

      <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
        <p className="recent-label" style={{ marginBottom: 8 }}>Calories burned</p>
        <div className="form-row" style={{ alignItems: 'center', marginBottom: 6 }}>
          <span style={{ flex: 1, fontSize: 14, color: 'var(--text-muted)' }}>Cardio</span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button className="btn-secondary" onClick={() => handleKcalAdjust('cardio', 50)}>+50</button>
            <button className="btn-secondary" onClick={() => handleKcalAdjust('cardio', 100)}>+100</button>
            <input
              type="number"
              value={cardioKcalInput}
              onChange={e => setCardioKcalInput(e.target.value)}
              onBlur={() => handleKcalSave('cardio')}
              onKeyDown={e => e.key === 'Enter' && handleKcalSave('cardio')}
              placeholder="kcal"
              className="input-short"
            />
          </div>
        </div>
        <div className="form-row" style={{ alignItems: 'center' }}>
          <span style={{ flex: 1, fontSize: 14, color: 'var(--text-muted)' }}>Strength</span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button className="btn-secondary" onClick={() => handleKcalAdjust('strength', 50)}>+50</button>
            <button className="btn-secondary" onClick={() => handleKcalAdjust('strength', 100)}>+100</button>
            <input
              type="number"
              value={strengthKcalInput}
              onChange={e => setStrengthKcalInput(e.target.value)}
              onBlur={() => handleKcalSave('strength')}
              onKeyDown={e => e.key === 'Enter' && handleKcalSave('strength')}
              placeholder="kcal"
              className="input-short"
            />
          </div>
        </div>
      </div>
    </div>
  )
}
