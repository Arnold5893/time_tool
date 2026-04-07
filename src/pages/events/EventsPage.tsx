import { useState } from 'react'
import DailyPlan from './DailyPlan'
import WeekMonthPlan from './WeekMonthPlan'

const TABS = ['日计划', '周/月计划'] as const
type Tab = typeof TABS[number]

export default function EventsPage() {
  const [tab, setTab] = useState<Tab>('日计划')

  return (
    <div>
      {/* Tabs */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 28 }}>
        {TABS.map(t => (
          <button
            key={t}
            className="btn-sketch"
            style={{
              background: tab === t ? 'var(--text)' : 'white',
              color: tab === t ? 'white' : 'var(--text)',
              padding: '6px 24px',
            }}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === '日计划' && <DailyPlan />}
      {tab === '周/月计划' && <WeekMonthPlan />}
    </div>
  )
}
