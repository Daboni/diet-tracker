interface Props {
  kcal: number
  exerciseKcal: number
  waterMl: number
  waterTarget: number
  selectedDate: string
  today: string
  onFoodClick?: () => void
  onExerciseClick?: () => void
  onWaterClick?: () => void
}

function offsetDateStr(date: string, days: number): string {
  const d = new Date(date + 'T12:00:00')
  d.setDate(d.getDate() + days)
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mm}-${dd}`
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

function formatKorean(date: string): string {
  const d = new Date(date + 'T12:00:00')
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEKDAYS[d.getDay()]})`
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr + 'T12:00:00')
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export default function DailySummary({ kcal, exerciseKcal, waterMl, waterTarget, selectedDate, today, onFoodClick, onExerciseClick, onWaterClick }: Props) {
  const isToday = selectedDate === today
  const isYesterday = selectedDate === offsetDateStr(today, -1)
  const title = isToday
    ? `Today · ${formatKorean(selectedDate)}`
    : isYesterday
    ? `Yesterday · ${formatKorean(selectedDate)}`
    : formatDate(selectedDate)

  const foodSummary = kcal > 0 ? `${kcal} kcal` : '—'
  const exerciseSummary = exerciseKcal > 0 ? `${exerciseKcal} kcal` : '—'
  const waterPct = Math.min(Math.round((waterMl / waterTarget) * 100), 100)
  const waterSummary = waterMl > 0
    ? `${(waterMl / 1000).toFixed(1)} / ${(waterTarget / 1000).toFixed(1)}L · ${waterPct}%`
    : '—'

  return (
    <div className="card">
      <h2>{title}</h2>
      <div
        className={`summary-row${onFoodClick ? ' summary-row--tappable' : ''}`}
        onClick={onFoodClick}
        role={onFoodClick ? 'button' : undefined}
        tabIndex={onFoodClick ? 0 : undefined}
      >
        <span className="summary-label">🍽️ Food</span>
        <span className="summary-value">
          {foodSummary}
          {onFoodClick && <span className="summary-chevron">›</span>}
        </span>
      </div>
      <div
        className={`summary-row${onExerciseClick ? ' summary-row--tappable' : ''}`}
        onClick={onExerciseClick}
        role={onExerciseClick ? 'button' : undefined}
        tabIndex={onExerciseClick ? 0 : undefined}
      >
        <span className="summary-label">💪 Exercise</span>
        <span className="summary-value">
          {exerciseSummary}
          {onExerciseClick && <span className="summary-chevron">›</span>}
        </span>
      </div>
      <div
        className={`summary-row${onWaterClick ? ' summary-row--tappable' : ''}`}
        onClick={onWaterClick}
        role={onWaterClick ? 'button' : undefined}
        tabIndex={onWaterClick ? 0 : undefined}
      >
        <span className="summary-label">💧 Water</span>
        <span className="summary-value">
          {waterSummary}
          {onWaterClick && <span className="summary-chevron">›</span>}
        </span>
      </div>
    </div>
  )
}
