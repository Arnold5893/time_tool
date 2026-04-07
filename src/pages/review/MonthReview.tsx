import { useState } from 'react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts'
import { useStore } from '@/store'
import { getWeekRange } from '@/utils/stats'

function getWeeksInMonth(year: number, month: number): { start: string; end: string; label: string }[] {
  const weeks: { start: string; end: string; label: string }[] = []
  const d = new Date(year, month, 1)
  let week = 1
  while (d.getMonth() === month) {
    const { start, end } = getWeekRange(d)
    const label = `W${week}`
    weeks.push({ start, end, label })
    d.setDate(d.getDate() + 7)
    week++
  }
  return weeks
}

export default function MonthReview() {
  const sessions = useStore(s => s.sessions)
  const records = useStore(s => s.records)
  const categories = useStore(s => s.categories)

  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth())
  const [monthNote, setMonthNote] = useState<Record<string, string>>(() => {
    try { return JSON.parse(localStorage.getItem('tt_month_summary') ?? '{}') } catch { return {} }
  })

  const weeks = getWeeksInMonth(year, month)
  const recordMap = Object.fromEntries(records.map(r => [r.id, r]))

  // Build chart data: [{label: 'W1', catId: secs, ...}]
  const chartData = weeks.map(w => {
    const entry: Record<string, string | number> = { label: w.label }
    for (const cat of categories) {
      let secs = 0
      for (const s of sessions) {
        const rec = recordMap[s.recordId]
        if (!rec) continue
        if (rec.date < w.start || rec.date > w.end) continue
        if (rec.categoryId === cat.id) secs += s.duration
      }
      entry[cat.id] = Math.round(secs / 60) // minutes
    }
    return entry
  })

  const monthKey = `${year}-${String(month + 1).padStart(2, '0')}`
  const saveMonthNote = (val: string) => {
    const updated = { ...monthNote, [monthKey]: val }
    setMonthNote(updated)
    localStorage.setItem('tt_month_summary', JSON.stringify(updated))
  }

  const prevMonth = () => {
    if (month === 0) { setYear(y => y - 1); setMonth(11) }
    else setMonth(m => m - 1)
  }
  const nextMonth = () => {
    if (month === 11) { setYear(y => y + 1); setMonth(0) }
    else setMonth(m => m + 1)
  }

  const MONTH_NAMES = ['一月','二月','三月','四月','五月','六月','七月','八月','九月','十月','十一月','十二月']

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 28 }}>
        <button className="btn-sketch" onClick={prevMonth}>← last month</button>
        <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 16 }}>
          {year} · {MONTH_NAMES[month]}
        </span>
        <button className="btn-sketch" onClick={nextMonth} disabled={year === now.getFullYear() && month >= now.getMonth()}>
          next month →
        </button>
      </div>

      {categories.length === 0 ? (
        <p style={{ color: 'var(--text-mute)' }}>暂无分类数据</p>
      ) : (
        <ResponsiveContainer width="100%" height={320}>
          <LineChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
            <XAxis dataKey="label" fontFamily="var(--font-sketch)" />
            <YAxis unit="m" fontFamily="var(--font-sketch)" />
            <Tooltip
              formatter={(v, name) => {
                const cat = categories.find(c => c.id === String(name))
                return [`${Number(v)}m`, cat?.name ?? String(name)]
              }}
            />
            <Legend formatter={(value) => categories.find(c => c.id === value)?.name ?? value} />
            {categories.map(cat => (
              <Line
                key={cat.id}
                type="monotone"
                dataKey={cat.id}
                stroke={cat.color}
                strokeWidth={2.5}
                dot={{ r: 4, stroke: cat.color, fill: 'white', strokeWidth: 2 }}
                activeDot={{ r: 6 }}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      )}

      <div style={{ marginTop: 32 }}>
        <h4 style={{ fontFamily: 'var(--font-sketch)', fontSize: 16, marginBottom: 8 }}>月度总结</h4>
        <textarea
          style={{
            width: '100%', minHeight: 100,
            border: '2px solid var(--border)', borderRadius: 4,
            padding: 12,
            fontFamily: 'var(--font-sketch)', fontSize: 15,
            resize: 'vertical', background: 'white', outline: 'none',
          }}
          placeholder="记录你这一个月的感想："
          value={monthNote[monthKey] ?? ''}
          onChange={e => saveMonthNote(e.target.value)}
        />
      </div>
    </div>
  )
}
