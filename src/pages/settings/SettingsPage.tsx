import { useState } from 'react'
import { useStore } from '@/store'
import Modal from '@/components/Modal'
import { exportJSON, exportCSV } from '@/storage'
import { loadSessions, loadRecords } from '@/storage'

const MORANDI_COLORS = [
  '#ff4d2e', '#a1fa91', '#72bff7', '#ffec71',
  '#ceadff', '#ff7676', '#3eea94', '#ff75b8',
  '#ffff75', '#77a2ff', '#998dff', '#00a2ff',
]

type CatModal = { mode: 'add' } | { mode: 'edit'; id: string; name: string; color: string } | null

export default function SettingsPage() {
  const settings = useStore(s => s.settings)
  const categories = useStore(s => s.categories)
  const { updateSettings, addCategory, updateCategory, deleteCategory } = useStore(s => s)

  const [catModal, setCatModal] = useState<CatModal>(null)
  const [catName, setCatName] = useState('')
  const [catColor, setCatColor] = useState(MORANDI_COLORS[0])

  // History filter
  const [filterStart, setFilterStart] = useState('')
  const [filterEnd, setFilterEnd] = useState('')

  const openAdd = () => { setCatName(''); setCatColor(MORANDI_COLORS[0]); setCatModal({ mode: 'add' }) }
  const openEdit = (c: { id: string; name: string; color: string }) => {
    setCatName(c.name); setCatColor(c.color); setCatModal({ mode: 'edit', ...c })
  }

  const handleSaveCat = () => {
    if (!catName.trim()) return
    if (catModal?.mode === 'add') {
      addCategory(catName.trim(), catColor)
    } else if (catModal?.mode === 'edit') {
      updateCategory(catModal.id, catName.trim(), catColor)
    }
    setCatModal(null)
  }

  const download = (content: string, filename: string) => {
    const blob = new Blob([content], { type: 'text/plain' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = filename
    a.click()
  }

  const filteredSessions = () => {
    const sessions = loadSessions()
    const records = loadRecords()
    if (!filterStart && !filterEnd) return { sessions, records }
    const relevantRecords = records.filter(r =>
      (!filterStart || r.date >= filterStart) &&
      (!filterEnd   || r.date <= filterEnd)
    )
    const ids = new Set(relevantRecords.map(r => r.id))
    return {
      records: relevantRecords,
      sessions: sessions.filter(s => ids.has(s.recordId)),
    }
  }

  return (
    <div style={{ maxWidth: 640 }}>
      {/* Timer settings */}
      <section style={{ marginBottom: 40 }}>
        <h2 style={{ fontFamily: 'var(--font-sketch)', fontSize: 20, marginBottom: 20, marginTop: 0 }}>计时设置</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 15, width: 120 }}>计时模式</span>
            <div style={{ display: 'flex', gap: 8 }}>
              {(['countdown', 'countup'] as const).map(m => (
                <button
                  key={m}
                  className="btn-sketch"
                  style={{
                    background: settings.timerMode === m ? 'var(--text)' : 'white',
                    color: settings.timerMode === m ? 'white' : 'var(--text)',
                  }}
                  onClick={() => updateSettings({ timerMode: m })}
                >
                  {m === 'countdown' ? '倒计时' : '正计时'}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 15, width: 120 }}>休息提醒</span>
            <button
              className="btn-sketch"
              style={{
                background: settings.breakReminder ? 'var(--text)' : 'white',
                color: settings.breakReminder ? 'white' : 'var(--text)',
              }}
              onClick={() => updateSettings({ breakReminder: !settings.breakReminder })}
            >
              {settings.breakReminder ? '开启' : '关闭'}
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 15, width: 120 }}>提醒音效</span>
            <button
              className="btn-sketch"
              style={{
                background: settings.soundEnabled ? 'var(--text)' : 'white',
                color: settings.soundEnabled ? 'white' : 'var(--text)',
              }}
              onClick={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
            >
              {settings.soundEnabled ? '开启' : '关闭'}
            </button>
          </div>
        </div>
      </section>

      {/* Category management */}
      <section style={{ marginBottom: 40 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <h2 style={{ fontFamily: 'var(--font-sketch)', fontSize: 20, margin: 0 }}>分类管理</h2>
          <button className="btn-sketch primary" onClick={openAdd}>+ 新建分类</button>
        </div>
        {categories.length === 0 ? (
          <p style={{ color: 'var(--text-mute)', fontSize: 14 }}>暂无分类</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {categories.map(c => (
              <div key={c.id} className="sketch-border-sm" style={{ padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 12, background: 'white' }}>
                <span style={{ width: 20, height: 20, borderRadius: '50%', background: c.color, border: '2px solid var(--border)', flexShrink: 0 }} />
                <span style={{ flex: 1, fontFamily: 'var(--font-sketch)', fontSize: 16 }}>{c.name}</span>
                <button className="btn-sketch" style={{ fontSize: 13, padding: '3px 12px' }} onClick={() => openEdit(c)}>编辑</button>
                <button className="btn-sketch danger" style={{ fontSize: 13, padding: '3px 12px' }} onClick={() => deleteCategory(c.id)}>删除</button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* History export */}
      <section>
        <h2 style={{ fontFamily: 'var(--font-sketch)', fontSize: 20, marginBottom: 16, marginTop: 0 }}>历史数据</h2>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 16 }}>
          <input className="input-sketch" type="date" value={filterStart} onChange={e => setFilterStart(e.target.value)} style={{ width: 150 }} />
          <span style={{ fontFamily: 'var(--font-sketch)' }}>至</span>
          <input className="input-sketch" type="date" value={filterEnd} onChange={e => setFilterEnd(e.target.value)} style={{ width: 150 }} />
          <button className="btn-sketch" style={{ fontSize: 13 }} onClick={() => { setFilterStart(''); setFilterEnd('') }}>重置</button>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn-sketch" onClick={() => {
            const { sessions, records } = filteredSessions()
            const data = { records, sessions }
            download(JSON.stringify(data, null, 2), `time_tool_${filterStart || 'all'}.json`)
          }}>
            导出 JSON
          </button>
          <button className="btn-sketch" onClick={() => {
            download(exportCSV(), `time_tool_${filterStart || 'all'}.csv`)
          }}>
            导出 CSV
          </button>
          <button className="btn-sketch danger" onClick={() => {
            if (confirm('确定要导出全部数据？')) download(exportJSON(), 'time_tool_backup.json')
          }}>
            完整备份
          </button>
        </div>
      </section>

      {/* Category modal */}
      {catModal && (
        <Modal title={catModal.mode === 'add' ? '新建分类' : '编辑分类'} onClose={() => setCatModal(null)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={{ fontSize: 13, color: 'var(--text-mute)' }}>分类名称</label>
              <input className="input-sketch" value={catName} onChange={e => setCatName(e.target.value)} placeholder="如：学习 / 运动 / 工作" autoFocus />
            </div>
            <div>
              <label style={{ fontSize: 13, color: 'var(--text-mute)', display: 'block', marginBottom: 8 }}>颜色</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {MORANDI_COLORS.map(color => (
                  <button
                    key={color}
                    onClick={() => setCatColor(color)}
                    style={{
                      width: 28, height: 28, borderRadius: '50%', background: color,
                      border: catColor === color ? '3px solid var(--border)' : '2px solid #ccc',
                      cursor: 'pointer', padding: 0,
                    }}
                  />
                ))}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10 }}>
                <span style={{ fontSize: 13, color: 'var(--text-mute)' }}>自定义：</span>
                <input type="color" value={catColor} onChange={e => setCatColor(e.target.value)} style={{ width: 36, height: 28, cursor: 'pointer', border: 'none' }} />
                <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 13 }}>{catColor}</span>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
              <button className="btn-sketch" onClick={() => setCatModal(null)}>取消</button>
              <button className="btn-sketch primary" onClick={handleSaveCat}>
                {catModal.mode === 'add' ? '创建' : '保存'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
