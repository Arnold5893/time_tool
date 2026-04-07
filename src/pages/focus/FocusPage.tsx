import { useEffect, useRef, useState } from 'react'
import { useStore } from '@/store'
import ClockDial from './ClockDial'

function playBeep() {
  try {
    const ctx = new AudioContext()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.type = 'sine'
    osc.frequency.value = 880
    gain.gain.setValueAtTime(0.4, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2)
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 1.2)
  } catch {
    // AudioContext not available
  }
}

const DURATION_OPTIONS = [
  { label: '25 min', value: 25 * 60 },
  { label: '30 min', value: 30 * 60 },
  { label: '45 min', value: 45 * 60 },
  { label: '60 min', value: 60 * 60 },
]

export default function FocusPage() {
  const timer = useStore(s => s.timer)
  const settings = useStore(s => s.settings)
  const tasks = useStore(s => s.tasks)
  const categories = useStore(s => s.categories)
  const {
    setSelectedDuration, selectTask,
    startTimer, pauseTimer, resumeTimer, finishTimer, resetTimer, tickTimer,
  } = useStore(s => s)

  const [customMin, setCustomMin] = useState('')
  const [showCustom, setShowCustom] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const prevIsRunningRef = useRef(false)

  const isCountdown = settings.timerMode === 'countdown'

  // Request notification permission when breakReminder is enabled
  useEffect(() => {
    if (settings.breakReminder && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission()
    }
  }, [settings.breakReminder])

  // Detect countdown finish → show notification + play sound
  useEffect(() => {
    const wasRunning = prevIsRunningRef.current
    prevIsRunningRef.current = timer.isRunning
    if (wasRunning && !timer.isRunning && !timer.isPaused && isCountdown && timer.elapsed >= timer.selectedDuration) {
      if (settings.soundEnabled) {
        playBeep()
      }
      if (settings.breakReminder && 'Notification' in window && Notification.permission === 'granted') {
        new Notification('专注完成！', {
          body: '倒计时结束，好好休息一下吧 ☕',
          silent: true,
        })
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timer.isRunning])

  // Timer interval
  useEffect(() => {
    if (timer.isRunning) {
      intervalRef.current = setInterval(tickTimer, 1000)
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [timer.isRunning, tickTimer])

  // When the tab becomes visible again, immediately sync the timer
  // so the display catches up without waiting for the next interval tick.
  useEffect(() => {
    const onVisible = () => {
      if (timer.isRunning) tickTimer()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [timer.isRunning, tickTimer])

  const activeTasks = tasks.filter(t => t.status === 'todo')

  const getCatColor = (catId: string) => {
    return categories.find(c => c.id === catId)?.color ?? '#ccc'
  }
  const getCatName = (catId: string) => {
    return categories.find(c => c.id === catId)?.name ?? ''
  }

  const handleDurationSelect = (val: string) => {
    if (val === 'custom') {
      setShowCustom(true)
    } else {
      setShowCustom(false)
      setSelectedDuration(Number(val))
    }
  }

  const applyCustom = () => {
    const mins = parseInt(customMin)
    if (!isNaN(mins) && mins > 0) {
      setSelectedDuration(mins * 60)
      setShowCustom(false)
    }
  }

  const isFinished = isCountdown && timer.elapsed >= timer.selectedDuration

  return (
    <div style={{ display: 'flex', gap: 64, alignItems: 'center', justifyContent: 'center', height: '100%' }}>
      {/* Left: Clock */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24, flex: '0 0 320px' }}>
        <ClockDial
          totalSeconds={timer.selectedDuration}
          elapsed={timer.elapsed}
          mode={settings.timerMode}
        />

        {/* Duration selector */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
          <select
            className="input-sketch"
            style={{ width: 140, textAlign: 'center' }}
            value={DURATION_OPTIONS.find(o => o.value === timer.selectedDuration)?.value ?? 'custom'}
            onChange={e => handleDurationSelect(e.target.value)}
            disabled={timer.isRunning || timer.isPaused}
          >
            {DURATION_OPTIONS.map(o => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
            <option value="custom">自定义</option>
          </select>
          {showCustom && (
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input
                className="input-sketch"
                type="number"
                placeholder="分钟"
                value={customMin}
                onChange={e => setCustomMin(e.target.value)}
                style={{ width: 80 }}
              />
              <button className="btn-sketch primary" onClick={applyCustom}>确定</button>
            </div>
          )}
        </div>

        {/* Controls */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
          {!timer.isRunning && !timer.isPaused && (
            <>
              <div style={{ display: 'flex', gap: 12 }}>
                <button
                  className="btn-sketch primary"
                  onClick={startTimer}
                  disabled={isFinished || !timer.selectedTaskId}
                  title={!timer.selectedTaskId ? '请先在右侧选择一个任务' : ''}
                >
                  开始专注
                </button>
              </div>
              {!timer.selectedTaskId && (
                <span style={{ fontSize: 13, color: 'var(--text-mute)', fontFamily: 'var(--font-sketch)' }}>
                  ← 请先选择右侧任务
                </span>
              )}
            </>
          )}
          {timer.isRunning && (
            <div style={{ display: 'flex', gap: 12 }}>
              <button className="btn-sketch" onClick={pauseTimer}>暂停</button>
              <button className="btn-sketch primary" onClick={finishTimer}>结束</button>
              <button className="btn-sketch" onClick={resetTimer}>重置</button>
            </div>
          )}
          {timer.isPaused && (
            <div style={{ display: 'flex', gap: 12 }}>
              <button className="btn-sketch primary" onClick={resumeTimer}>继续</button>
              <button className="btn-sketch" onClick={finishTimer}>结束</button>
              <button className="btn-sketch" onClick={resetTimer}>重置</button>
            </div>
          )}
        </div>

        {isFinished && (
          <div style={{
            fontFamily: 'var(--font-sketch)',
            fontSize: 18,
            color: 'var(--accent)',
            fontWeight: 600,
          }}>
            🎉 专注完成！
          </div>
        )}
      </div>

      {/* Right: Task list */}
      <div style={{ flex: '0 0 380px' }}>
        <h2 style={{ fontFamily: 'var(--font-sketch)', fontSize: 22, marginBottom: 16, marginTop: 0 }}>
          任务选择
        </h2>
        {activeTasks.length === 0 ? (
          <div style={{ color: 'var(--text-mute)', fontFamily: 'var(--font-sketch)', fontSize: 15 }}>
            暂无待办任务，请在「事件」页面添加
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {activeTasks.map(task => (
              <div
                key={task.id}
                onClick={() => selectTask(task.id)}
                className="sketch-border-sm"
                style={{
                  padding: '10px 16px',
                  cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: 12,
                  background: timer.selectedTaskId === task.id ? '#f5f0ff' : 'white',
                  transition: 'background 120ms',
                }}
              >
                <span style={{
                  width: 12, height: 12, borderRadius: '50%',
                  background: getCatColor(task.categoryId),
                  flexShrink: 0,
                  border: '1.5px solid var(--border)',
                }} />
                <span style={{ flex: 1, fontFamily: 'var(--font-sketch)', fontSize: 16 }}>
                  {task.name}
                </span>
                {task.categoryId && (
                  <span style={{ fontSize: 12, color: 'var(--text-mute)' }}>
                    {getCatName(task.categoryId)}
                  </span>
                )}
                {timer.selectedTaskId === task.id && (
                  <span style={{ fontSize: 14 }}>✓</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
