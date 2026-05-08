export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack'

export interface FoodEntry {
  id: string
  name: string
  kcal: number
  protein: number
  carbs?: number
  sugar?: number
  fat?: number
  mealType?: MealType
}

export interface SetRecord {
  reps: number
  weight?: number  // kg
}

export interface ExerciseEntry {
  id: string
  name: string
  type?: 'cardio' | 'strength'
  // cardio fields
  duration?: number
  memo?: string
  // strength fields
  setRecords?: SetRecord[]
}
