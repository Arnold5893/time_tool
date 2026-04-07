import { useState } from 'react'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'
import { useStore } from '@/store'
import { statsForDateRange, getWeekRange, formatHours } from '@/utils/stats'

const STORAGE_KEY = 'tt_week_notes'

function loadNotes(): Record<string, string> {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') } catch { return {} }
}
function saveNotes(n: Record<string, string>) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(n))
}

export default function WeekReview() {
  const sessions = useStore(s => s.sessions)
  const records = useStore(s => s.records)
  const categories = useStore(s => s.categories)

  const [weekOffset, setWeekOffset] = useState(0)
  const [rowNotes, setRowNotes] = useState<Record<string, string>>(loadNotes)
  const [weekNote, setWeekNote] = useState(() => {
    try { return JSON.parse(localStorage.getItem('tt_week_summary') ?? '{}') } catch { return {} }
  })

  const baseDate = new Date()
  baseDate.setDate(baseDate.getDate() + weekOffset * 7)
  const { start, end } = getWeekRange(baseDate)

  const stats = statsForDateRange(sessions, records, categories, start, end)

  // Add white "unused" slice: reference = 8h × 7 days
  const WEEK_REFERENCE = 8 * 3600 * 7
  const totalFocus = stats.reduce((sum, s) => sum + s.seconds, 0)
  const unusedSeconds = Math.max(0, WEEK_REFERENCE - totalFocus)
  const pieData = unusedSeconds > 0
    ? [...stats, { categoryId: null, label: '未记录', color: '#ffffff', seconds: unusedSeconds }]
    : stats

  // Custom pie tooltip
  const CustomTooltip = ({ active, payload }: { active?: boolean; payload?: any[] }) => {
    if (!active || !payload?.length) return null
    const entry = payload[0]?.payload
    if (!entry || entry.color === '#ffffff') return null

    // Build session total map
    const sessionTotals: Record<string, number> = {}
    for (const s of sessions) {
      sessionTotals[s.recordId] = (sessionTotals[s.recordId] ?? 0) + s.duration
    }

    // Filter records in range for this category, then aggregate by name
    const nameMap: Record<string, number> = {}
    for (const r of records) {
      if (r.date < start || r.date > end) continue
      const secs = sessionTotals[r.id] ?? 0
      if (secs <= 0) continue
      const belongsHere = entry.isTemp
        ? r.categoryId === null && r.name === entry.label
        : r.categoryId === entry.categoryId
      if (!belongsHere) continue
      nameMap[r.name] = (nameMap[r.name] ?? 0) + secs
    }

    const items = Object.entries(nameMap)
    if (items.length === 0) return null

    return (
      <div style={{
        background: 'transparent',
        fontFamily: 'var(--font-sketch)',
        fontSize: 13,
        color: 'rgba(80, 80, 80, 0.72)',
        lineHeight: 1.8,
        pointerEvents: 'none',
      }}>
        {items.map(([name, secs]) => (
          <div key={name}>{name} · {formatHours(secs)}</div>
        ))}
      </div>
    )
  }

  const weekKey = start
  const saveRowNote = (key: string, val: string) => {
    const updated = { ...rowNotes, [key]: val }
    setRowNotes(updated)
    saveNotes(updated)
  }
  const saveWeekNote = (val: string) => {
    const updated = { ...weekNote, [weekKey]: val }
    setWeekNote(updated)
    localStorage.setItem('tt_week_summary', JSON.stringify(updated))
  }

  return (
    <div>
      {/* Week navigation */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 28 }}>
        <button className="btn-sketch" onClick={() => setWeekOffset(o => o - 1)}>← last week</button>
        <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 16 }}>
          {start} ~ {end}
        </span>
        <button className="btn-sketch" onClick={() => setWeekOffset(o => o + 1)} disabled={weekOffset >= 0}>next week →</button>
      </div>

      {stats.length === 0 ? (
        <p style={{ color: 'var(--text-mute)' }}>本周暂无专注记录</p>
      ) : (
        <div style={{ display: 'flex', gap: 40, alignItems: 'flex-start' }}>
          {/* Pie chart */}
          <div style={{ width: 240, height: 240, flexShrink: 0 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="seconds" nameKey="label" cx="50%" cy="50%" outerRadius={100} strokeWidth={1.5} stroke="#e0e0e0">
                  {pieData.map((s, i) => (
                    <Cell key={i} fill={s.color} stroke={s.color === '#ffffff' ? '#ddd' : '#e0e0e0'} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Table */}
          <div style={{ flex: 1 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'var(--font-sketch)' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border)' }}>
                  <th style={{ textAlign: 'left', padding: '6px 12px', fontSize: 20, fontWeight: 700 }}>Event</th>
                  <th style={{ textAlign: 'left', padding: '6px 12px', fontSize: 20, fontWeight: 700 }}>Hours</th>
                  <th style={{ textAlign: 'left', padding: '6px 12px', fontSize: 20, fontWeight: 700 }}>write down something</th>
                </tr>
              </thead>
              <tbody>
                {stats.map((s, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid #eee' }}>
                    <td style={{ padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ width: 10, height: 10, borderRadius: '50%', background: s.color, display: 'inline-block', border: '1.5px solid #666' }} />
                      {s.label}
                    </td>
                    <td style={{ padding: '8px 12px', color: 'var(--text-mute)' }}>{formatHours(s.seconds)}</td>
                    <td style={{ padding: '8px 12px' }}>
                      <input
                        className="input-sketch"
                        placeholder="write…"
                        value={rowNotes[`${weekKey}_${s.categoryId ?? 'temp'}`] ?? ''}
                        onChange={e => saveRowNote(`${weekKey}_${s.categoryId ?? 'temp'}`, e.target.value)}
                        style={{ borderBottom: 'none', outline: 'none' }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Week summary */}
      <div style={{ marginTop: 32 }}>
        <h4 style={{ fontFamily: 'var(--font-sketch)', fontSize: 16, marginBottom: 8 }}>本周复盘</h4>
        <textarea
          style={{
            width: '100%', minHeight: 100,
            border: '2px solid var(--border)',
            borderRadius: 4,
            padding: 12,
            fontFamily: 'var(--font-sketch)',
            fontSize: 15,
            resize: 'vertical',
            background: 'white',
            outline: 'none',
          }}
          placeholder="记录本周的感受、收获、改进…"
          value={weekNote[weekKey] ?? ''}
          onChange={e => saveWeekNote(e.target.value)}
        />
      </div>
    </div>
  )
}
