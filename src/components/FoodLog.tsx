import { useState, useMemo } from 'react'
import type { FoodEntry, MealType } from '../types'
import { saveFoodEntries, getRecentFoodEntries } from '../storage'

interface Props {
  date: string
  entries: FoodEntry[]
  onChange: (entries: FoodEntry[]) => void
  recentsVersion?: number
}

const PREVIEW_COUNT = 3
const MEAL_TYPES: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack']
const MEAL_LABELS: Record<MealType, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snack: 'Snack',
}

export default function FoodLog({ date, entries, onChange, recentsVersion }: Props) {
  const [expanded, setExpanded] = useState(false)
  const [mealType, setMealType] = useState<MealType>('breakfast')
  const [name, setName] = useState('')
  const [kcal, setKcal] = useState('')
  const [protein, setProtein] = useState('')
  const [carbs, setCarbs] = useState('')
  const [sugar, setSugar] = useState('')
  const [fat, setFat] = useState('')

  const recentItems = useMemo(() => getRecentFoodEntries(7), [entries, date, recentsVersion])

  function prefill(e: FoodEntry) {
    setName(e.name)
    setKcal(String(e.kcal))
    setProtein(String(e.protein))
    setCarbs(e.carbs !== undefined ? String(e.carbs) : '')
    setSugar(e.sugar !== undefined ? String(e.sugar) : '')
    setFat(e.fat !== undefined ? String(e.fat) : '')
  }

  function handleAdd() {
    const k = parseInt(kcal, 10)
    const p = parseFloat(protein)
    if (!name.trim() || isNaN(k) || isNaN(p)) return
    const entry: FoodEntry = {
      id: crypto.randomUUID(),
      name: name.trim(),
      kcal: k,
      protein: p,
      carbs: carbs !== '' ? parseFloat(carbs) : undefined,
      sugar: sugar !== '' ? parseFloat(sugar) : undefined,
      fat: fat !== '' ? parseFloat(fat) : undefined,
      mealType,
    }
    const updated = [...entries, entry]
    saveFoodEntries(date, updated)
    onChange(updated)
    setName(''); setKcal(''); setProtein('')
    setCarbs(''); setSugar(''); setFat('')
  }

  function handleDelete(id: string) {
    const updated = entries.filter(e => e.id !== id)
    saveFoodEntries(date, updated)
    onChange(updated)
  }

  function onEnter(e: React.KeyboardEvent) {
    if (e.key === 'Enter') handleAdd()
  }

  return (
    <div className="card">
      <h2>Food</h2>

      {recentItems.length > 0 && (
        <div className="recent-section">
          <p className="recent-label">Recent</p>
          <div className="recent-chips">
            {recentItems.map(r => (
              <button key={r.id} className="recent-chip" onClick={() => prefill(r)}>
                {r.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="type-toggle">
        {MEAL_TYPES.map(m => (
          <button
            key={m}
            className={mealType === m ? 'type-btn active' : 'type-btn'}
            onClick={() => { setMealType(m); setExpanded(false) }}
          >
            {MEAL_LABELS[m]}
          </button>
        ))}
      </div>

      <div className="form-row">
        <input
          value={name}
          onChange={e => setName(e.target.value)}
          onKeyDown={onEnter}
          placeholder="Food name"
          className="input-grow"
        />
        <input
          type="number"
          value={kcal}
          onChange={e => setKcal(e.target.value)}
          onKeyDown={onEnter}
          placeholder="kcal"
          className="input-short"
        />
        <input
          type="number"
          value={protein}
          onChange={e => setProtein(e.target.value)}
          onKeyDown={onEnter}
          placeholder="protein g"
          className="input-short"
        />
      </div>
      <div className="form-row" style={{ marginTop: 8 }}>
        <input
          type="number"
          value={carbs}
          onChange={e => setCarbs(e.target.value)}
          onKeyDown={onEnter}
          placeholder="carbs g"
          className="input-macro"
        />
        <input
          type="number"
          value={sugar}
          onChange={e => setSugar(e.target.value)}
          onKeyDown={onEnter}
          placeholder="sugar g"
          className="input-macro"
        />
        <input
          type="number"
          value={fat}
          onChange={e => setFat(e.target.value)}
          onKeyDown={onEnter}
          placeholder="fat g"
          className="input-macro"
        />
        <button onClick={handleAdd}>Add</button>
      </div>

      {(() => {
        const mealEntries = entries.filter(e => (e.mealType ?? 'snack') === mealType)
        if (mealEntries.length === 0) {
          return <p className="entry-macros" style={{ marginTop: 12 }}>No entries yet</p>
        }
        const visibleEntries = expanded ? mealEntries : mealEntries.slice(-PREVIEW_COUNT)
        return (
          <>
            <ul className="entry-list">
              {visibleEntries.map(e => (
                <li key={e.id}>
                  <div className="entry-main">
                    <span className="entry-left">{e.name}</span>
                    <span className="entry-right">
                      <span className="entry-meta">{e.kcal} kcal</span>
                      <button className="btn-delete" onClick={() => handleDelete(e.id)} aria-label="Delete">×</button>
                    </span>
                  </div>
                  <p className="entry-macros">
                    P {e.protein ?? 0}g · C {e.carbs ?? 0}g · S {e.sugar ?? 0}g · F {e.fat ?? 0}g
                  </p>
                </li>
              ))}
            </ul>
            {mealEntries.length > PREVIEW_COUNT && (
              <button className="btn-secondary" style={{ width: '100%', marginTop: 8 }} onClick={() => setExpanded(v => !v)}>
                {expanded ? 'Collapse' : `Show all (${mealEntries.length})`}
              </button>
            )}
          </>
        )
      })()}
    </div>
  )
}
