import { useState, useEffect, useRef, useCallback } from 'react'
import type { FoodEntry, ExerciseEntry } from './types'
import { getFoodEntries, getExerciseEntries, getCardioKcal, getStrengthKcal, getWater, getWaterTarget } from './storage'
import FoodLog from './components/FoodLog'
import ExerciseLog from './components/ExerciseLog'
import WaterLog from './components/WaterLog'
import DailySummary from './components/DailySummary'
import WeightView from './components/WeightView/WeightView'
import DateNav from './components/DateNav'
import Nav from './components/Nav'

type Tab = 'log' | 'weight'

function fmt(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1)
}

function todayDate() {
  const d = new Date()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mm}-${dd}`
}

function offsetDate(date: string, days: number): string {
  const d = new Date(date + 'T12:00:00')
  d.setDate(d.getDate() + days)
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mm}-${dd}`
}

export default function App() {
  const [tab, setTab] = useState<Tab>('log')
  const [today, setToday] = useState(todayDate)
  const [selectedDate, setSelectedDate] = useState(todayDate)

  const [foodEntries, setFoodEntries] = useState<FoodEntry[]>(() => getFoodEntries(todayDate()))
  const [exerciseEntries, setExerciseEntries] = useState<ExerciseEntry[]>(() => getExerciseEntries(todayDate()))
  const [cardioKcal, setCardioKcal] = useState<number>(() => getCardioKcal(todayDate()))
  const [strengthKcal, setStrengthKcal] = useState<number>(() => getStrengthKcal(todayDate()))
  const [waterMl, setWaterMl] = useState<number>(() => getWater(todayDate()))
  const [waterTarget, setWaterTarget] = useState<number>(() => getWaterTarget())
  const [recentsVersion, setRecentsVersion] = useState(0)

  const foodRef    = useRef<HTMLDivElement>(null)
  const exerciseRef = useRef<HTMLDivElement>(null)
  const waterRef   = useRef<HTMLDivElement>(null)

  const scrollToFood    = useCallback(() => foodRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), [])
  const scrollToExercise = useCallback(() => exerciseRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), [])
  const scrollToWater   = useCallback(() => waterRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), [])

  // Track whether the user is currently viewing today's date, so midnight
  // handlers know whether to advance selectedDate along with today.
  const viewingTodayRef = useRef(true)
  useEffect(() => {
    viewingTodayRef.current = selectedDate === today
  }, [selectedDate, today])

  // Advance both today and (if user is on today's view) selectedDate + entries.
  function advanceToNewDay() {
    const newToday = todayDate()
    setToday(newToday)
    if (viewingTodayRef.current) {
      setSelectedDate(newToday)
      setFoodEntries(getFoodEntries(newToday))
      setExerciseEntries(getExerciseEntries(newToday))
      setCardioKcal(getCardioKcal(newToday))
      setStrengthKcal(getStrengthKcal(newToday))
      setWaterMl(getWater(newToday))
    }
  }

  // Re-check date when the tab becomes visible (handles staying open past midnight).
  useEffect(() => {
    function handleVisibility() {
      if (document.visibilityState === 'visible') advanceToNewDay()
    }
    document.addEventListener('visibilitychange', handleVisibility)
    return () => document.removeEventListener('visibilitychange', handleVisibility)
  }, [])

  // Schedule a timeout for the next local midnight so the date rolls over
  // even when the page stays in the foreground all night.
  useEffect(() => {
    function msUntilMidnight() {
      const now = new Date()
      const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
      return next.getTime() - now.getTime()
    }
    const id = setTimeout(advanceToNewDay, msUntilMidnight())
    return () => clearTimeout(id)
  }, [today])

  // Sync state when another tab writes to localStorage.
  useEffect(() => {
    function handleStorage(e: StorageEvent) {
      if (e.key === `food_${selectedDate}`) setFoodEntries(getFoodEntries(selectedDate))
      if (e.key === `exercise_${selectedDate}`) setExerciseEntries(getExerciseEntries(selectedDate))
      if (e.key === `cardio_kcal_${selectedDate}`) setCardioKcal(getCardioKcal(selectedDate))
      if (e.key === `strength_kcal_${selectedDate}`) setStrengthKcal(getStrengthKcal(selectedDate))
      if (e.key === `water_${selectedDate}`) setWaterMl(getWater(selectedDate))
      // Any food_ write from another tab may change the recent-items list.
      if (e.key?.startsWith('food_')) setRecentsVersion(v => v + 1)
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [selectedDate])

  function goBack() {
    const newDate = offsetDate(selectedDate, -1)
    setSelectedDate(newDate)
    setFoodEntries(getFoodEntries(newDate))
    setExerciseEntries(getExerciseEntries(newDate))
    setCardioKcal(getCardioKcal(newDate))
    setStrengthKcal(getStrengthKcal(newDate))
    setWaterMl(getWater(newDate))
  }

  function goForward() {
    const newDate = offsetDate(selectedDate, 1)
    if (newDate > today) return
    setSelectedDate(newDate)
    setFoodEntries(getFoodEntries(newDate))
    setExerciseEntries(getExerciseEntries(newDate))
    setCardioKcal(getCardioKcal(newDate))
    setStrengthKcal(getStrengthKcal(newDate))
    setWaterMl(getWater(newDate))
  }

  const totalKcal    = foodEntries.reduce((s, e) => s + e.kcal, 0)
  const totalProtein = foodEntries.reduce((s, e) => s + e.protein, 0)
  const totalCarbs   = foodEntries.reduce((s, e) => s + (e.carbs ?? 0), 0)
  const totalSugar   = foodEntries.reduce((s, e) => s + (e.sugar ?? 0), 0)
  const totalFat     = foodEntries.reduce((s, e) => s + (e.fat ?? 0), 0)

  return (
    <div className="app">
      <header className="app-header">
        <h1>Diet Tracker</h1>
      </header>

      <DateNav date={selectedDate} today={today} onPrev={goBack} onNext={goForward} />

      {tab === 'log' && (
        <>
          <div className="totals-bar">
            <div className="total-item">
              <span className="total-value">{fmt(totalKcal)}</span>
              <span className="total-label">kcal</span>
            </div>
            <div className="total-item">
              <span className="total-value">{fmt(totalProtein)}g</span>
              <span className="total-label">protein</span>
            </div>
            <div className="total-item">
              <span className="total-value">{fmt(totalCarbs)}g</span>
              <span className="total-label">carbs</span>
            </div>
            <div className="total-item">
              <span className="total-value">{fmt(totalSugar)}g</span>
              <span className="total-label">sugar</span>
            </div>
            <div className="total-item">
              <span className="total-value">{fmt(totalFat)}g</span>
              <span className="total-label">fat</span>
            </div>
          </div>

          <main className="content">
            <DailySummary kcal={totalKcal} exerciseKcal={cardioKcal + strengthKcal} waterMl={waterMl} waterTarget={waterTarget} selectedDate={selectedDate} today={today} onFoodClick={scrollToFood} onExerciseClick={scrollToExercise} onWaterClick={scrollToWater} />
            <div ref={waterRef}><WaterLog key={`water-${selectedDate}`} date={selectedDate} ml={waterMl} onChange={setWaterMl} target={waterTarget} onTargetChange={setWaterTarget} /></div>
            <div ref={foodRef}><FoodLog key={`food-${selectedDate}`} date={selectedDate} entries={foodEntries} onChange={setFoodEntries} recentsVersion={recentsVersion} /></div>
            <div ref={exerciseRef}><ExerciseLog key={`exercise-${selectedDate}`} date={selectedDate} entries={exerciseEntries} onChange={setExerciseEntries} cardioKcal={cardioKcal} onCardioKcalChange={setCardioKcal} strengthKcal={strengthKcal} onStrengthKcalChange={setStrengthKcal} /></div>
          </main>
        </>
      )}

      {tab === 'weight' && <WeightView selectedDate={selectedDate} />}

      <Nav active={tab} onChange={setTab} />
    </div>
  )
}
