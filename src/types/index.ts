export interface Category {
  id: string
  name: string
  color: string
}

export interface Plan {
  id: string
  name: string
  type: 'week' | 'month'
  categoryId: string
}

export type TaskStatus = 'todo' | 'done'

export interface Task {
  id: string
  name: string
  categoryId: string
  planId: string | null
  status: TaskStatus
  completedDate: string | null  // YYYY-MM-DD, set when status becomes 'done'
  createdDate: string           // YYYY-MM-DD, set on creation
}

export interface Record {
  id: string
  taskId: string | null
  name: string
  categoryId: string | null
  date: string // YYYY-MM-DD
  duration: number // seconds
}

export interface Session {
  id: string
  recordId: string
  startTime: number // timestamp ms
  endTime: number  // timestamp ms
  duration: number // seconds
}

export interface AppSettings {
  timerMode: 'countdown' | 'countup'
  breakReminder: boolean
  soundEnabled: boolean
}
