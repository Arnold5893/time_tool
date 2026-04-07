import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from '@/components/Layout'
import FocusPage from '@/pages/focus/FocusPage'
import EventsPage from '@/pages/events/EventsPage'
import ReviewPage from '@/pages/review/ReviewPage'
import SettingsPage from '@/pages/settings/SettingsPage'
import { useStore } from '@/store'

export default function App() {
  const hydrate = useStore(s => s.hydrate)
  useEffect(() => { hydrate() }, [hydrate])

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/focus" replace />} />
          <Route path="focus"    element={<FocusPage />} />
          <Route path="events/*" element={<EventsPage />} />
          <Route path="review/*" element={<ReviewPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
