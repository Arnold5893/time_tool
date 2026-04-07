import { useState, useRef, useEffect } from 'react'
import { ActivityCalendar } from 'react-activity-calendar'
import { useStore } from '@/store'

const YEAR_BTN_WIDTH = 110
const GAP = 16
const BLOCK_MARGIN = 3
const WEEKS = 53

function calcBlockSize(containerWidth: number): number {
  const available = containerWidth - YEAR_BTN_WIDTH - GAP
  const bs = Math.floor((available + BLOCK_MARGIN) / WEEKS) - BLOCK_MARGIN
  return Math.max(bs, 8)
}

export default function YearReview() {
  const sessions = useStore(s => s.sessions)
  const records = useStore(s => s.records)

  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [showYearPicker, setShowYearPicker] = useState(false)
  const [blockSize, setBlockSize] = useState(16)

  const containerRef = useRef<HTMLDivElement>(null)
  const pickerRef = useRef<HTMLDivElement>(null)

  const [yearNote, setYearNote] = useState<Record<string, string>>(() => {
    try { return JSON.parse(localStorage.getItem('tt_year_summary') ?? '{}') } catch { return {} }
  })

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const update = () => setBlockSize(calcBlockSize(el.getBoundingClientRect().width))
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node))
        setShowYearPicker(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  // Aggregate by date
  const dayMap: Record<string, number> = {}
  const recordMap = Object.fromEntries(records.map(r => [r.id, r]))
  for (const s of sessions) {
    const rec = recordMap[s.recordId]
    if (!rec || !rec.date.startsWith(String(year))) continue
    dayMap[rec.date] = (dayMap[rec.date] ?? 0) + s.duration
  }

  const maxSeconds = Math.max(...Object.values(dayMap), 1)
  const calData = Object.entries(dayMap).map(([date, secs]) => ({
    date,
    count: Math.round(secs / 60),
    level: Math.min(4, Math.ceil((secs / maxSeconds) * 4)) as 0 | 1 | 2 | 3 | 4,
  })).sort((a, b) => a.date.localeCompare(b.date))

  // Always span the full year so the heatmap shows all 53 columns
  const startDate = `${year}-01-01`
  const endDate = `${year}-12-31`
  if (!calData.some(d => d.date === startDate)) calData.unshift({ date: startDate, count: 0, level: 0 })
  if (!calData.some(d => d.date === endDate)) calData.push({ date: endDate, count: 0, level: 0 })

  const totalDays = Object.keys(dayMap).length
  const daysInYear = year % 4 === 0 ? 366 : 365

  const saveNote = (val: string) => {
    const updated = { ...yearNote, [year]: val }
    setYearNote(updated)
    localStorage.setItem('tt_year_summary', JSON.stringify(updated))
  }

  const availableYears = Array.from(
    { length: now.getFullYear() - 2020 + 1 },
    (_, i) => 2020 + i
  ).reverse()

  return (
    <div>
      {/* Row: [heatmap flex-1] [Year button] */}
      <div ref={containerRef} style={{ display: 'flex', alignItems: 'flex-end', gap: GAP, marginBottom: 12 }}>
        <div style={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
          <ActivityCalendar
            data={calData}
            colorScheme="light"
            theme={{ light: ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39'] }}
            blockSize={blockSize}
            blockMargin={BLOCK_MARGIN}
            blockRadius={2}
            fontSize={12}
            showWeekdayLabels={false}
            labels={{
              legend: { less: 'Less', more: 'More' },
              totalCount: `{{count}} 分钟专注`,
              months: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
            }}
            style={{ fontFamily: 'var(--font-sketch)' }}
          />
        </div>

        <div ref={pickerRef} style={{ position: 'relative', flexShrink: 0, width: YEAR_BTN_WIDTH }}>
          <button
            className="btn-sketch"
            style={{ fontSize: 13, padding: '4px 0', width: '100%' }}
            onClick={() => setShowYearPicker(v => !v)}
          >
            Year: {year} ▾
          </button>
          {showYearPicker && (
            <div
              className="sketch-border"
              style={{
                position: 'absolute',
                bottom: 'calc(100% + 6px)',
                right: 0,
                background: 'white',
                minWidth: YEAR_BTN_WIDTH,
                zIndex: 20,
                display: 'flex',
                flexDirection: 'column',
                padding: '4px 0',
              }}
            >
              {availableYears.map(y => (
                <button
                  key={y}
                  onClick={() => { setYear(y); setShowYearPicker(false) }}
                  style={{
                    border: 'none',
                    background: y === year ? '#f0f0f0' : 'transparent',
                    padding: '6px 16px',
                    cursor: 'pointer',
                    fontFamily: 'var(--font-sketch)',
                    fontSize: 14,
                    textAlign: 'left',
                    fontWeight: y === year ? 600 : 400,
                  }}
                >
                  {y}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 14, color: 'var(--text-mute)', marginBottom: 24 }}>
        已记录 <strong style={{ color: 'var(--text)' }}>{totalDays}</strong> / {daysInYear} 天
      </div>

      <div>
        <h4 style={{ fontFamily: 'var(--font-sketch)', fontSize: 16, marginBottom: 8 }}>年度总结</h4>
        <textarea
          style={{
            width: '100%', minHeight: 120,
            border: '2px solid var(--border)', borderRadius: 4,
            padding: 12,
            fontFamily: 'var(--font-sketch)', fontSize: 15,
            resize: 'vertical', background: 'white', outline: 'none',
          }}
          placeholder="这一年你完成了什么？"
          value={yearNote[year] ?? ''}
          onChange={e => saveNote(e.target.value)}
        />
      </div>
    </div>
  )
}
