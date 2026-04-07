import { useState } from 'react'
import WeekReview from './WeekReview'
import MonthReview from './MonthReview'
import YearReview from './YearReview'

const TABS = ['week', 'month', 'year'] as const
type Tab = typeof TABS[number]

export default function ReviewPage() {
  const [tab, setTab] = useState<Tab>('week')

  return (
    <div>
      <div style={{ display: 'flex', gap: 12, marginBottom: 28 }}>
        {TABS.map(t => (
          <button
            key={t}
            className="btn-sketch"
            style={{
              background: tab === t ? 'var(--text)' : 'white',
              color: tab === t ? 'white' : 'var(--text)',
              textTransform: 'uppercase',
              letterSpacing: 1,
              padding: '6px 24px',
            }}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>
      {tab === 'week'  && <WeekReview />}
      {tab === 'month' && <MonthReview />}
      {tab === 'year'  && <YearReview />}
    </div>
  )
}
