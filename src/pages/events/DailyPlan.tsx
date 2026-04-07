import { useState } from 'react'
import { useStore } from '@/store'
import Modal from '@/components/Modal'
import type { Task } from '@/types'

type ModalType = 'addTodo' | 'addManual' | 'checkDone' | null

export default function DailyPlan() {
  const today = new Date().toISOString().slice(0, 10)

  const tasks = useStore(s => s.tasks)
  const plans = useStore(s => s.plans)
  const records = useStore(s => s.records)
  const sessions = useStore(s => s.sessions)
  const categories = useStore(s => s.categories)
  const { addTask, updateTaskStatus, addManualRecord } = useStore(s => s)

  const [modal, setModal] = useState<ModalType>(null)
  const [todoName, setTodoName] = useState('')
  const [todoCatId, setTodoCatId] = useState('')
  const [manualName, setManualName] = useState('')
  const [manualCatId, setManualCatId] = useState('')
  const [manualDuration, setManualDuration] = useState('')
  const [manualDate, setManualDate] = useState(today)
  const [pendingTask, setPendingTask] = useState<Task | null>(null)
  const [checkDuration, setCheckDuration] = useState('')

  // ---- Derived data ----
  const sessionTotalFor = (recordId: string) =>
    sessions.filter(s => s.recordId === recordId).reduce((sum, s) => sum + s.duration, 0)

  // Time logged today for a task (via timer or manual)
  const taskTimeToday = (taskId: string) => {
    const record = records.find(r => r.taskId === taskId && r.date === today)
    return record ? sessionTotalFor(record.id) : 0
  }

  // Manual records (no linked task) logged today
  const manualRecords = records.filter(r =>
    r.taskId === null && r.date === today && sessionTotalFor(r.id) > 0
  )

  // Left column: plan tasks completed today
  const planTasksDone = tasks.filter(t =>
    t.planId !== null && t.status === 'done' && t.completedDate === today
  )

  // Left column: ad-hoc tasks completed today
  const adHocTasksDone = tasks.filter(t =>
    t.planId === null && t.status === 'done' && t.completedDate === today
  )

  // Right column: plan tasks pending
  const planTasksTodo = tasks.filter(t => t.planId !== null && t.status === 'todo')

  // Right column: ad-hoc tasks pending — only show tasks created today
  const adHocTasksTodo = tasks.filter(t => t.planId === null && t.status === 'todo' && t.createdDate === today)

  // ---- Helpers ----
  const getPlanName = (planId: string | null) =>
    planId ? plans.find(p => p.id === planId)?.name ?? '' : ''

  const getCatName = (id: string | null) =>
    id ? categories.find(c => c.id === id)?.name ?? '' : ''

  const getCatColor = (id: string | null) =>
    id ? categories.find(c => c.id === id)?.color ?? '#ccc' : '#ccc'

  const formatDur = (secs: number) => {
    if (secs <= 0) return ''
    const h = Math.floor(secs / 3600)
    const m = Math.floor((secs % 3600) / 60)
    return h > 0 ? `${h}h ${m}m` : `${m}m`
  }

  // ---- Handlers ----
  const handleAddTodo = () => {
    if (!todoName.trim()) return
    addTask(todoName.trim(), todoCatId, null)
    setTodoName(''); setTodoCatId('')
    setModal(null)
  }

  const handleManualRecord = () => {
    const dur = parseFloat(manualDuration)
    if (!manualName.trim() || isNaN(dur) || dur <= 0) return
    addManualRecord(manualName.trim(), manualCatId || null, manualDate, Math.round(dur * 60))
    setManualName(''); setManualCatId(''); setManualDuration(''); setManualDate(today)
    setModal(null)
  }

  const handleTickTask = (task: Task) => {
    setPendingTask(task)
    setCheckDuration('')
    setModal('checkDone')
  }

  const handleCheckDone = () => {
    if (!pendingTask) return
    const dur = parseFloat(checkDuration)
    if (isNaN(dur) || dur <= 0) return
    addManualRecord(pendingTask.name, pendingTask.categoryId || null, today, Math.round(dur * 60), pendingTask.id)
    updateTaskStatus(pendingTask.id, 'done')
    setPendingTask(null)
    setModal(null)
  }

  // ---- Shared sub-components ----
  const TaskRow = ({ task, showPlan = false }: { task: Task; showPlan?: boolean }) => {
    const timeStr = formatDur(taskTimeToday(task.id))
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <input
          type="checkbox"
          style={{ accentColor: 'var(--accent)', cursor: 'pointer', width: 16, height: 16 }}
          onChange={() => handleTickTask(task)}
        />
        <span style={{ flex: 1, fontFamily: 'var(--font-sketch)', fontSize: 15 }}>{task.name}</span>
        {showPlan && task.planId && (
          <span style={{ fontSize: 12, color: 'var(--accent)', opacity: 0.8 }}>{getPlanName(task.planId)}</span>
        )}
        {task.categoryId && (
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: getCatColor(task.categoryId) }} />
            <span style={{ fontSize: 12, color: 'var(--text-mute)' }}>{getCatName(task.categoryId)}</span>
          </span>
        )}
        {timeStr && <span style={{ fontSize: 12, color: 'var(--text-mute)', fontFamily: 'var(--font-sketch)' }}>{timeStr}</span>}
      </div>
    )
  }

  const DoneTaskRow = ({ task }: { task: Task }) => {
    const timeStr = formatDur(taskTimeToday(task.id))
    return (
      <div className="sketch-border-sm" style={{ padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 10, opacity: 0.7, background: 'white' }}>
        <span style={{ width: 10, height: 10, borderRadius: '50%', background: getCatColor(task.categoryId), border: '1.5px solid #aaa', flexShrink: 0 }} />
        <span style={{ flex: 1, fontFamily: 'var(--font-sketch)', fontSize: 15, textDecoration: 'line-through' }}>{task.name}</span>
        {task.categoryId && <span style={{ fontSize: 12, color: 'var(--text-mute)' }}>{getCatName(task.categoryId)}</span>}
        {timeStr && <span style={{ fontSize: 12, color: 'var(--text-mute)', fontFamily: 'var(--font-sketch)' }}>{timeStr}</span>}
      </div>
    )
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '40px 40px' }}>

      {/* ── 上左：计划任务 ── */}
      <div>
        <h3 style={{ margin: '0 0 12px', fontFamily: 'var(--font-sketch)', fontSize: 21 }}>计划任务</h3>
        {planTasksTodo.length === 0 ? (
          <p style={{ color: 'var(--text-mute)', fontSize: 14 }}>暂无进行中的计划任务</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {planTasksTodo.map(t => <TaskRow key={t.id} task={t} showPlan />)}
          </div>
        )}
      </div>

      {/* ── 上右：今日已完成 ── */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h3 style={{ margin: 0, fontFamily: 'var(--font-sketch)', fontSize: 21 }}>今日已完成</h3>
          <button className="btn-sketch" style={{ fontSize: 13 }} onClick={() => setModal('addManual')}>
            + 手动记录
          </button>
        </div>
        {planTasksDone.length === 0 && manualRecords.length === 0 ? (
          <p style={{ color: 'var(--text-mute)', fontSize: 14 }}>今日暂无计划任务完成</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {planTasksDone.map(t => <DoneTaskRow key={t.id} task={t} />)}
            {manualRecords.map(r => (
              <div key={r.id} className="sketch-border-sm" style={{ padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 10, opacity: 0.7, background: 'white' }}>
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: getCatColor(r.categoryId), border: '1.5px solid #aaa', flexShrink: 0 }} />
                <span style={{ flex: 1, fontFamily: 'var(--font-sketch)', fontSize: 15, textDecoration: 'line-through' }}>{r.name}</span>
                {r.categoryId && <span style={{ fontSize: 12, color: 'var(--text-mute)' }}>{getCatName(r.categoryId)}</span>}
                <span style={{ fontSize: 12, color: 'var(--text-mute)', fontFamily: 'var(--font-sketch)' }}>{formatDur(sessionTotalFor(r.id))}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── 下左：临时任务 ── */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h3 style={{ margin: 0, fontFamily: 'var(--font-sketch)', fontSize: 21 }}>临时任务</h3>
          <button className="btn-sketch" style={{ fontSize: 13 }} onClick={() => setModal('addTodo')}>
            + 添加临时任务
          </button>
        </div>
        {adHocTasksTodo.length === 0 ? (
          <p style={{ color: 'var(--text-mute)', fontSize: 14 }}>暂无临时任务</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {adHocTasksTodo.map(t => <TaskRow key={t.id} task={t} />)}
          </div>
        )}
      </div>

      {/* ── 下右：已完成的临时任务 ── */}
      <div>
        <h3 style={{ margin: '0 0 12px', fontFamily: 'var(--font-sketch)', fontSize: 21 }}>已完成的临时任务</h3>
        {adHocTasksDone.length === 0 ? (
          <p style={{ color: 'var(--text-mute)', fontSize: 14 }}>今日暂无临时任务完成</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {adHocTasksDone.map(t => <DoneTaskRow key={t.id} task={t} />)}
          </div>
        )}
      </div>

      {/* Modal: Check-done */}
      {modal === 'checkDone' && pendingTask && (
        <Modal title="完成任务" onClose={() => { setPendingTask(null); setModal(null) }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <p style={{ margin: 0, fontFamily: 'var(--font-sketch)', fontSize: 15 }}>
              「{pendingTask.name}」已完成，是否记录时长？
            </p>
            <div>
              <label style={{ fontSize: 13, color: 'var(--text-mute)' }}>花费时长（分钟，可选）</label>
              <input
                className="input-sketch"
                type="number"
                placeholder="例：45"
                value={checkDuration}
                onChange={e => setCheckDuration(e.target.value)}
                autoFocus
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button className="btn-sketch" onClick={() => { setPendingTask(null); setModal(null) }}>取消</button>
              <button
                className="btn-sketch primary"
                onClick={handleCheckDone}
                disabled={!checkDuration || parseFloat(checkDuration) <= 0}
              >
                完成
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal: Add ad-hoc task */}
      {modal === 'addTodo' && (
        <Modal title="添加临时任务" onClose={() => setModal(null)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={{ fontSize: 13, color: 'var(--text-mute)' }}>任务名称</label>
              <input className="input-sketch" value={todoName} onChange={e => setTodoName(e.target.value)} placeholder="任务名称" autoFocus />
            </div>
            <div>
              <label style={{ fontSize: 13, color: 'var(--text-mute)' }}>分类（可选）</label>
              <select className="input-sketch" value={todoCatId} onChange={e => setTodoCatId(e.target.value)}>
                <option value="">无分类</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
              <button className="btn-sketch" onClick={() => setModal(null)}>取消</button>
              <button className="btn-sketch primary" onClick={handleAddTodo}>添加</button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal: Manual record */}
      {modal === 'addManual' && (
        <Modal title="手动记录完成任务" onClose={() => setModal(null)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={{ fontSize: 13, color: 'var(--text-mute)' }}>任务名称</label>
              <input className="input-sketch" value={manualName} onChange={e => setManualName(e.target.value)} placeholder="任务名称" autoFocus />
            </div>
            <div>
              <label style={{ fontSize: 13, color: 'var(--text-mute)' }}>分类（可选）</label>
              <select className="input-sketch" value={manualCatId} onChange={e => setManualCatId(e.target.value)}>
                <option value="">无分类</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize: 13, color: 'var(--text-mute)' }}>时长（分钟）</label>
              <input className="input-sketch" type="number" value={manualDuration} onChange={e => setManualDuration(e.target.value)} placeholder="例：45" />
            </div>
            <div>
              <label style={{ fontSize: 13, color: 'var(--text-mute)' }}>日期</label>
              <input className="input-sketch" type="date" value={manualDate} onChange={e => setManualDate(e.target.value)} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
              <button className="btn-sketch" onClick={() => setModal(null)}>取消</button>
              <button className="btn-sketch primary" onClick={handleManualRecord}>记录</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
