import type { Category, Plan, Task, Record, Session, AppSettings } from '@/types'

const KEYS = {
  categories: 'tt_categories',
  plans: 'tt_plans',
  tasks: 'tt_tasks',
  records: 'tt_records',
  sessions: 'tt_sessions',
  settings: 'tt_settings',
  timerPaused: 'tt_timer_paused',
} as const

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function save<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value))
}

// ---- Categories ----
export const loadCategories = (): Category[] => load(KEYS.categories, [])
export const saveCategories = (data: Category[]) => save(KEYS.categories, data)

// ---- Plans ----
export const loadPlans = (): Plan[] => load(KEYS.plans, [])
export const savePlans = (data: Plan[]) => save(KEYS.plans, data)

// ---- Tasks ----
export const loadTasks = (): Task[] => load(KEYS.tasks, [])
export const saveTasks = (data: Task[]) => save(KEYS.tasks, data)

// ---- Records ----
export const loadRecords = (): Record[] => load(KEYS.records, [])
export const saveRecords = (data: Record[]) => save(KEYS.records, data)

// ---- Sessions ----
export const loadSessions = (): Session[] => load(KEYS.sessions, [])
export const saveSessions = (data: Session[]) => save(KEYS.sessions, data)

// ---- Settings ----
const DEFAULT_SETTINGS: AppSettings = {
  timerMode: 'countdown',
  breakReminder: false,
  soundEnabled: false,
}
export const loadSettings = (): AppSettings => load(KEYS.settings, DEFAULT_SETTINGS)
export const saveSettings = (data: AppSettings) => save(KEYS.settings, data)

// ---- Timer paused state (survives page refresh) ----
export interface PersistedTimerPaused {
  elapsed: number
  selectedDuration: number
  selectedTaskId: string | null
  activeSessionStart: number | null
  activeRecordId: string | null
}
export const loadTimerPaused = (): PersistedTimerPaused | null =>
  load<PersistedTimerPaused | null>(KEYS.timerPaused, null)
export const saveTimerPaused = (data: PersistedTimerPaused) => save(KEYS.timerPaused, data)
export const clearTimerPaused = () => localStorage.removeItem(KEYS.timerPaused)

// ---- Export helpers ----
export function exportJSON() {
  const data = {
    categories: loadCategories(),
    plans: loadPlans(),
    tasks: loadTasks(),
    records: loadRecords(),
    sessions: loadSessions(),
  }
  return JSON.stringify(data, null, 2)
}

export function exportCSV(): string {
  const sessions = loadSessions()
  const records = loadRecords()
  const tasks = loadTasks()
  const categories = loadCategories()

  const recordMap = Object.fromEntries(records.map(r => [r.id, r]))
  const taskMap = Object.fromEntries(tasks.map(t => [t.id, t]))
  const catMap = Object.fromEntries(categories.map(c => [c.id, c]))

  const rows = [['date', 'task', 'category', 'duration_min', 'start', 'end']]
  for (const s of sessions) {
    const rec = recordMap[s.recordId]
    if (!rec) continue
    const task = rec.taskId ? taskMap[rec.taskId] : null
    const cat = rec.categoryId ? catMap[rec.categoryId] : null
    rows.push([
      rec.date,
      task?.name ?? rec.name,
      cat?.name ?? '',
      String(Math.round(s.duration / 60)),
      new Date(s.startTime).toISOString(),
      new Date(s.endTime).toISOString(),
    ])
  }
  return rows.map(r => r.join(',')).join('\n')
}
