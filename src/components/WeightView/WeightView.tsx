import { useState, useMemo, useEffect } from 'react'
import { getRecentWeights, getWeight } from '../../storage'
import WeightEntry from '../WeightEntry'
import WeightChart from './WeightChart'

function formatDate(date: string) {
  return new Date(date + 'T12:00:00').toLocaleDateString(undefined, {
    weekday: 'short', month: 'short', day: 'numeric',
  })
}

interface Props {
  selectedDate: string
}

export default function WeightView({ selectedDate }: Props) {
  const [saveCount, setSaveCount] = useState(0)
  // Chart reflects the 7-day window ending at selectedDate
  const weights = useMemo(() => getRecentWeights(7, selectedDate), [selectedDate, saveCount])

  function handleSave() {
    setSaveCount(c => c + 1)
  }

  // Sync weight data when another tab writes to localStorage
  useEffect(() => {
    function handleStorage(e: StorageEvent) {
      if (e.key?.startsWith('weight_')) setSaveCount(c => c + 1)
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  const history = [...weights]
    .reverse()
    .filter(w => w.kg !== null) as Array<{ date: string; kg: number }>

  return (
    <div className="content">
      <div className="card">
        <h2>7-Day Trend</h2>
        <WeightChart data={weights} />
      </div>

      <WeightEntry key={selectedDate} date={selectedDate} initial={getWeight(selectedDate)} onSave={handleSave} />

      {history.length > 0 && (
        <div className="card">
          <h2>History</h2>
          <ul className="entry-list">
            {history.map(w => (
              <li key={w.date}>
                <span>{formatDate(w.date)}</span>
                <span className="entry-meta">{w.kg} kg</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
