interface Props {
  date: string
  today: string
  onPrev: () => void
  onNext: () => void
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

function formatShort(date: string) {
  return new Date(date + 'T12:00:00').toLocaleDateString(undefined, {
    weekday: 'short', month: 'short', day: 'numeric',
  })
}

export default function DateNav({ date, today, onPrev, onNext }: Props) {
  const isToday = date === today
  const isYesterday = date === offsetDateStr(today, -1)
  const label = isToday
    ? `Today · ${formatKorean(date)}`
    : isYesterday
    ? `Yesterday · ${formatKorean(date)}`
    : formatShort(date)
  return (
    <div className="date-nav">
      <button className="date-nav-btn" onClick={onPrev} aria-label="Previous day">‹</button>
      <span className="date-nav-label">{label}</span>
      <button className="date-nav-btn" onClick={onNext} disabled={isToday} aria-label="Next day">›</button>
    </div>
  )
}
