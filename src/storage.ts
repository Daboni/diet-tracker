import type { FoodEntry, ExerciseEntry } from './types'

function key(prefix: string, date: string) {
  return `${prefix}_${date}`
}

export function getWeight(date: string): number | null {
  const v = localStorage.getItem(key('weight', date))
  if (v === null) return null
  const n = parseFloat(v)
  return Number.isFinite(n) ? n : null
}

export function saveWeight(date: string, kg: number): void {
  localStorage.setItem(key('weight', date), String(kg))
}

export function getFoodEntries(date: string): FoodEntry[] {
  const raw = localStorage.getItem(key('food', date))
  if (!raw) return []
  try { return JSON.parse(raw) as FoodEntry[] } catch { return [] }
}

export function saveFoodEntries(date: string, entries: FoodEntry[]): void {
  localStorage.setItem(key('food', date), JSON.stringify(entries))
}

export function getExerciseEntries(date: string): ExerciseEntry[] {
  const raw = localStorage.getItem(key('exercise', date))
  if (!raw) return []
  try { return JSON.parse(raw) as ExerciseEntry[] } catch { return [] }
}

export function saveExerciseEntries(date: string, entries: ExerciseEntry[]): void {
  localStorage.setItem(key('exercise', date), JSON.stringify(entries))
}

function dateString(d: Date): string {
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mm}-${dd}`
}

export function getRecentFoodEntries(days: number): FoodEntry[] {
  const seen = new Set<string>()
  const result: FoodEntry[] = []
  for (let i = 0; i < days; i++) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const entries = getFoodEntries(dateString(d))
    for (const e of [...entries].reverse()) {
      const nameKey = e.name.toLowerCase()
      if (!seen.has(nameKey)) {
        seen.add(nameKey)
        result.push(e)
        if (result.length >= 8) return result
      }
    }
  }
  return result
}

export function getRecentExerciseEntries(days: number): Array<{ name: string; type?: 'cardio' | 'strength' }> {
  const seen = new Set<string>()
  const result: Array<{ name: string; type?: 'cardio' | 'strength' }> = []
  for (let i = 0; i < days; i++) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const entries = getExerciseEntries(dateString(d))
    for (const e of [...entries].reverse()) {
      const nameKey = e.name.toLowerCase()
      if (!seen.has(nameKey)) {
        seen.add(nameKey)
        result.push({ name: e.name, type: e.type })
        if (result.length >= 8) return result
      }
    }
  }
  return result
}

export function getWater(date: string): number {
  const v = localStorage.getItem(key('water', date))
  if (v === null) return 0
  const n = parseInt(v, 10)
  return Number.isFinite(n) ? n : 0
}

export function saveWater(date: string, ml: number): void {
  localStorage.setItem(key('water', date), String(ml))
}

export function getCardioKcal(date: string): number {
  const v = localStorage.getItem(key('cardio_kcal', date))
  if (v === null) return 0
  const n = parseInt(v, 10)
  return Number.isFinite(n) && n > 0 ? n : 0
}

export function saveCardioKcal(date: string, kcal: number): void {
  localStorage.setItem(key('cardio_kcal', date), String(kcal))
}

export function getStrengthKcal(date: string): number {
  const v = localStorage.getItem(key('strength_kcal', date))
  if (v === null) return 0
  const n = parseInt(v, 10)
  return Number.isFinite(n) && n > 0 ? n : 0
}

export function saveStrengthKcal(date: string, kcal: number): void {
  localStorage.setItem(key('strength_kcal', date), String(kcal))
}

export function getWaterTarget(): number {
  const v = localStorage.getItem('water_target')
  if (v === null) return 2000
  const n = parseInt(v, 10)
  return Number.isFinite(n) && n > 0 ? n : 2000
}

export function saveWaterTarget(ml: number): void {
  localStorage.setItem('water_target', String(ml))
}

export function getRecentWeights(days: number, anchor?: string): Array<{ date: string; kg: number | null }> {
  const result: Array<{ date: string; kg: number | null }> = []
  const base = anchor ? new Date(anchor + 'T12:00:00') : new Date()
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(base)
    d.setDate(d.getDate() - i)
    const date = dateString(d)
    result.push({ date, kg: getWeight(date) })
  }
  return result
}
