import { useState } from 'react'
import { saveWeight } from '../storage'

interface Props {
  date: string
  initial: number | null
  onSave?: (kg: number) => void
}

export default function WeightEntry({ date, initial, onSave }: Props) {
  const [input, setInput] = useState(initial !== null ? String(initial) : '')
  const [editing, setEditing] = useState(initial === null)

  function handleSave() {
    const kg = parseFloat(input)
    if (isNaN(kg) || kg <= 0) return
    saveWeight(date, kg)
    setEditing(false)
    onSave?.(kg)
  }

  return (
    <div className="card">
      <h2>Weight</h2>
      {/* Display `initial` directly so any external update (other tab, same-tab save) is reflected immediately */}
      {!editing && initial !== null ? (
        <div className="row-between">
          <span className="big-value">{initial} kg</span>
          <button className="btn-secondary" onClick={() => setEditing(true)}>Edit</button>
        </div>
      ) : (
        <div className="form-row">
          <input
            type="number"
            step="0.1"
            min="0"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') handleSave() }}
            placeholder="e.g. 72.5"
          />
          <span className="unit">kg</span>
          <button onClick={handleSave}>Save</button>
        </div>
      )}
    </div>
  )
}
