import type { Session, Record as AppRecord, Category } from '@/types'

export type CategoryStat = {
  categoryId: string | null
  label: string
  color: string
  seconds: number
  isTemp?: boolean  // true = uncategorized individual task
}

/** Get ISO week number for a date */
export function getWeekNumber(d: Date): number {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  date.setUTCDate(date.getUTCDate() + 4 - (date.getUTCDay() || 7))
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1))
  return Math.ceil((((date.getTime() - yearStart.getTime()) / 86400000) + 1) / 7)
}

export function getWeekRange(date: Date): { start: string; end: string } {
  const d = new Date(date)
  const day = d.getDay() || 7
  d.setDate(d.getDate() - day + 1)
  const start = d.toISOString().slice(0, 10)
  d.setDate(d.getDate() + 6)
  const end = d.toISOString().slice(0, 10)
  return { start, end }
}

// Deterministic color from a string (so same task name always gets same color)
function nameToColor(name: string): string {
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash)
  const h = Math.abs(hash) % 360
  return `hsl(${h}, 45%, 65%)`
}

export function statsForDateRange(
  sessions: Session[],
  records: AppRecord[],
  categories: Category[],
  startDate: string,
  endDate: string,
): CategoryStat[] {
  const recordMap = Object.fromEntries(records.map(r => [r.id, r]))
  const catMap = Object.fromEntries(categories.map(c => [c.id, c]))

  const catAccum: { [catId: string]: number } = {}
  const tempAccum: { [name: string]: number } = {}

  for (const s of sessions) {
    const rec = recordMap[s.recordId]
    if (!rec) continue
    if (rec.date < startDate || rec.date > endDate) continue
    // skip orphan records created before task-required fix
    if (rec.taskId === null && rec.name === '专注') continue
    if (rec.categoryId) {
      catAccum[rec.categoryId] = (catAccum[rec.categoryId] ?? 0) + s.duration
    } else {
      const name = rec.name || '未命名'
      tempAccum[name] = (tempAccum[name] ?? 0) + s.duration
    }
  }

  const result: CategoryStat[] = []

  for (const [catId, secs] of Object.entries(catAccum)) {
    const cat = catMap[catId]
    if (cat) result.push({ categoryId: catId, label: cat.name, color: cat.color, seconds: secs })
  }

  for (const [name, secs] of Object.entries(tempAccum)) {
    result.push({
      categoryId: null,
      label: name,
      color: nameToColor(name),
      seconds: secs,
      isTemp: true,
    })
  }

  return result.sort((a, b) => b.seconds - a.seconds)
}

export function formatHours(secs: number): string {
  const h = secs / 3600
  return h >= 1 ? `${h.toFixed(1)}h` : `${Math.round(secs / 60)}m`
}
