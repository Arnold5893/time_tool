import { create } from 'zustand'
import { nanoid } from 'nanoid'
import type { Category, Plan, Task, Record, Session, AppSettings } from '@/types'
import {
  loadCategories, saveCategories,
  loadPlans, savePlans,
  loadTasks, saveTasks,
  loadRecords, saveRecords,
  loadSessions, saveSessions,
  loadSettings, saveSettings,
  loadTimerPaused, saveTimerPaused, clearTimerPaused,
} from '@/storage'

// ---- Timer state ----
export interface TimerState {
  isRunning: boolean
  isPaused: boolean
  selectedDuration: number // seconds
  elapsed: number          // seconds
  selectedTaskId: string | null
  activeSessionStart: number | null // timestamp ms
  activeRecordId: string | null
}

interface AppState {
  categories: Category[]
  plans: Plan[]
  tasks: Task[]
  records: Record[]
  sessions: Session[]
  settings: AppSettings
  timer: TimerState

  // Category actions
  addCategory: (name: string, color: string) => void
  updateCategory: (id: string, name: string, color: string) => void
  deleteCategory: (id: string) => void

  // Plan actions
  addPlan: (name: string, type: 'week' | 'month', categoryId: string) => void
  deletePlan: (id: string) => void

  // Task actions
  addTask: (name: string, categoryId: string, planId: string | null) => Task
  updateTaskStatus: (id: string, status: 'todo' | 'done') => void
  deleteTask: (id: string) => void

  // Record actions
  addManualRecord: (name: string, categoryId: string | null, date: string, duration: number, taskId?: string | null) => void

  // Timer actions
  setSelectedDuration: (seconds: number) => void
  selectTask: (taskId: string | null) => void
  startTimer: () => void
  pauseTimer: () => void
  resumeTimer: () => void
  finishTimer: () => void  // stop + save elapsed time
  resetTimer: () => void   // stop + discard (no save)
  tickTimer: () => void    // called every second

  // Settings actions
  updateSettings: (patch: Partial<AppSettings>) => void

  // Init
  hydrate: () => void

  // Internal
  _finalizeSession: () => void
}

export const useStore = create<AppState>((set, get) => ({
  categories: [],
  plans: [],
  tasks: [],
  records: [],
  sessions: [],
  settings: loadSettings(),
  timer: {
    isRunning: false,
    isPaused: false,
    selectedDuration: 30 * 60,
    elapsed: 0,
    selectedTaskId: null,
    activeSessionStart: null,
    activeRecordId: null,
  },

  hydrate: () => {
    const persisted = loadTimerPaused()
    const timerPatch = persisted
      ? {
          isRunning: false,
          isPaused: true,
          elapsed: persisted.elapsed,
          selectedDuration: persisted.selectedDuration,
          selectedTaskId: persisted.selectedTaskId,
          activeSessionStart: persisted.activeSessionStart,
          activeRecordId: persisted.activeRecordId,
        }
      : {}
    set(s => ({
      categories: loadCategories(),
      plans: loadPlans(),
      tasks: loadTasks(),
      records: loadRecords(),
      sessions: loadSessions(),
      settings: loadSettings(),
      timer: { ...s.timer, ...timerPatch },
    }))
  },

  // ---- Categories ----
  addCategory: (name, color) => {
    const updated = [...get().categories, { id: nanoid(), name, color }]
    saveCategories(updated)
    set({ categories: updated })
  },
  updateCategory: (id, name, color) => {
    const updated = get().categories.map(c => c.id === id ? { ...c, name, color } : c)
    saveCategories(updated)
    set({ categories: updated })
  },
  deleteCategory: (id) => {
    const updated = get().categories.filter(c => c.id !== id)
    saveCategories(updated)
    set({ categories: updated })
  },

  // ---- Plans ----
  addPlan: (name, type, categoryId) => {
    const updated = [...get().plans, { id: nanoid(), name, type, categoryId }]
    savePlans(updated)
    set({ plans: updated })
  },
  deletePlan: (id) => {
    const updatedPlans = get().plans.filter(p => p.id !== id)
    const updatedTasks = get().tasks.filter(t => t.planId !== id)
    savePlans(updatedPlans)
    saveTasks(updatedTasks)
    set({ plans: updatedPlans, tasks: updatedTasks })
  },

  // ---- Tasks ----
  addTask: (name, categoryId, planId) => {
    const task = { id: nanoid(), name, categoryId, planId, status: 'todo' as const, completedDate: null, createdDate: new Date().toISOString().slice(0, 10) }
    const updated = [...get().tasks, task]
    saveTasks(updated)
    set({ tasks: updated })
    return task
  },
  updateTaskStatus: (id, status) => {
    const completedDate = status === 'done' ? new Date().toISOString().slice(0, 10) : null
    const updated = get().tasks.map(t => t.id === id ? { ...t, status, completedDate } : t)
    saveTasks(updated)
    set({ tasks: updated })
  },
  deleteTask: (id) => {
    const updated = get().tasks.filter(t => t.id !== id)
    saveTasks(updated)
    set({ tasks: updated })
  },

  // ---- Records ----
  addManualRecord: (name, categoryId, date, duration, taskId = null) => {
    const record: Record = { id: nanoid(), taskId, name, categoryId, date, duration }
    const session: Session = {
      id: nanoid(),
      recordId: record.id,
      startTime: Date.now(),
      endTime: Date.now() + duration * 1000,
      duration,
    }
    const updatedRecords = [...get().records, record]
    const updatedSessions = [...get().sessions, session]
    saveRecords(updatedRecords)
    saveSessions(updatedSessions)
    set({ records: updatedRecords, sessions: updatedSessions })
  },

  // ---- Timer ----
  setSelectedDuration: (seconds) => {
    set(s => ({ timer: { ...s.timer, selectedDuration: seconds, elapsed: 0 } }))
  },
  selectTask: (taskId) => {
    set(s => ({ timer: { ...s.timer, selectedTaskId: taskId } }))
  },
  startTimer: () => {
    const { timer, tasks, records } = get()
    if (!timer.selectedTaskId) return  // must select a task first
    const today = new Date().toISOString().slice(0, 10)
    const task = tasks.find(t => t.id === timer.selectedTaskId)!

    // create or reuse record for today+task
    let record = records.find(
      r => r.taskId === timer.selectedTaskId && r.date === today
    )
    if (!record) {
      record = {
        id: nanoid(),
        taskId: task.id,
        name: task.name,
        categoryId: task.categoryId ?? null,
        date: today,
        duration: 0,
      }
      const updatedRecords = [...records, record]
      saveRecords(updatedRecords)
      set({ records: updatedRecords })
    }

    set(s => ({
      timer: {
        ...s.timer,
        isRunning: true,
        isPaused: false,
        elapsed: 0,
        activeSessionStart: Date.now(),
        activeRecordId: record!.id,
      },
    }))
  },
  pauseTimer: () => {
    const { timer } = get()
    if (!timer.isRunning || !timer.activeSessionStart) return
    // Compute accurate elapsed before pausing
    const elapsed = Math.round((Date.now() - timer.activeSessionStart) / 1000)
    set(s => ({ timer: { ...s.timer, isRunning: false, isPaused: true, elapsed } }))
    saveTimerPaused({
      elapsed,
      selectedDuration: timer.selectedDuration,
      selectedTaskId: timer.selectedTaskId,
      activeSessionStart: timer.activeSessionStart,
      activeRecordId: timer.activeRecordId,
    })
  },
  resumeTimer: () => {
    clearTimerPaused()
    set(s => ({
      timer: {
        ...s.timer,
        isRunning: true,
        isPaused: false,
        activeSessionStart: Date.now() - s.timer.elapsed * 1000,
      },
    }))
  },
  finishTimer: () => {
    const { timer } = get()
    if (timer.activeSessionStart && timer.elapsed > 0) {
      get()._finalizeSession()
    }
    clearTimerPaused()
    set(s => ({
      timer: {
        ...s.timer,
        isRunning: false,
        isPaused: false,
        elapsed: 0,
        activeSessionStart: null,
        activeRecordId: null,
      },
    }))
  },
  resetTimer: () => {
    clearTimerPaused()
    set(s => ({
      timer: {
        ...s.timer,
        isRunning: false,
        isPaused: false,
        elapsed: 0,
        activeSessionStart: null,
        activeRecordId: null,
      },
    }))
  },
  tickTimer: () => {
    const { timer, settings } = get()
    if (!timer.isRunning || !timer.activeSessionStart) return

    // Use real wall-clock time instead of counting ticks,
    // so background tab throttling doesn't slow the timer down.
    const newElapsed = Math.round((Date.now() - timer.activeSessionStart) / 1000)

    // countdown finish
    if (settings.timerMode === 'countdown' && newElapsed >= timer.selectedDuration) {
      get()._finalizeSession()
      set(s => ({
        timer: {
          ...s.timer,
          isRunning: false,
          isPaused: false,
          elapsed: s.timer.selectedDuration,
          activeSessionStart: null,
          activeRecordId: null,
        },
      }))
      return
    }
    set(s => ({ timer: { ...s.timer, elapsed: newElapsed } }))
  },

  // internal: save session to storage
  _finalizeSession: () => {
    const { timer, records, sessions } = get()
    if (!timer.activeRecordId || !timer.activeSessionStart) return
    const now = Date.now()
    // When paused, use stored elapsed (wall-clock would include pause time)
    const duration = timer.isPaused
      ? timer.elapsed
      : Math.round((now - timer.activeSessionStart) / 1000)
    if (duration < 1) return

    const session: Session = {
      id: nanoid(),
      recordId: timer.activeRecordId,
      startTime: timer.activeSessionStart,
      endTime: timer.isPaused ? timer.activeSessionStart + duration * 1000 : now,
      duration,
    }
    // update record duration
    const updatedRecords = records.map(r =>
      r.id === timer.activeRecordId ? { ...r, duration: r.duration + duration } : r
    )
    const updatedSessions = [...sessions, session]
    saveRecords(updatedRecords)
    saveSessions(updatedSessions)
    set({ records: updatedRecords, sessions: updatedSessions })
  },

  // ---- Settings ----
  updateSettings: (patch) => {
    const updated = { ...get().settings, ...patch }
    saveSettings(updated)
    set({ settings: updated })
  },
} as AppState))
