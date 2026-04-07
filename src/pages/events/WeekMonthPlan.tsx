import { useState } from 'react'
import { useStore } from '@/store'
import Modal from '@/components/Modal'

type ModalType = 'addPlan' | 'addTask' | null

export default function WeekMonthPlan() {
  const plans = useStore(s => s.plans)
  const tasks = useStore(s => s.tasks)
  const categories = useStore(s => s.categories)
  const { addPlan, addTask, deletePlan, deleteTask } = useStore(s => s)

  const [modal, setModal] = useState<ModalType>(null)
  // New plan
  const [planName, setPlanName] = useState('')
  const [planType, setPlanType] = useState<'week' | 'month'>('week')
  const [planCatId, setPlanCatId] = useState('')
  // New task (always bound to a specific plan)
  const [taskTargetPlanId, setTaskTargetPlanId] = useState('')
  const [taskName, setTaskName] = useState('')

  const getCatName = (id: string) => categories.find(c => c.id === id)?.name ?? ''
  const getCatColor = (id: string) => categories.find(c => c.id === id)?.color ?? '#ccc'
  const planTasks = (planId: string) => tasks.filter(t => t.planId === planId && t.status === 'todo')

  const handleAddPlan = () => {
    if (!planName.trim() || !planCatId) return
    addPlan(planName.trim(), planType, planCatId)
    setPlanName(''); setPlanCatId('')
    setModal(null)
  }

  const openAddTask = (planId: string) => {
    setTaskTargetPlanId(planId)
    setTaskName('')
    setModal('addTask')
  }

  const handleAddTask = () => {
    if (!taskName.trim()) return
    const plan = plans.find(p => p.id === taskTargetPlanId)
    addTask(taskName.trim(), plan?.categoryId ?? '', taskTargetPlanId)
    setTaskName('')
    setModal(null)
  }

  return (
    <div>
      <div style={{ display: 'flex', gap: 12, marginBottom: 24 }}>
        <button className="btn-sketch" onClick={() => setModal('addPlan')}>+ 新建计划</button>
      </div>

      {plans.map(plan => (
        <div key={plan.id} style={{ marginBottom: 28 }}>
          {/* Plan header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
            <span style={{
              width: 12, height: 12, borderRadius: '50%',
              background: getCatColor(plan.categoryId),
              border: '1.5px solid var(--border)',
            }} />
            <span style={{ fontFamily: 'var(--font-sketch)', fontWeight: 600, fontSize: 17 }}>
              {plan.name}
            </span>
            <span style={{ fontSize: 12, color: 'var(--text-mute)', background: '#f0f0f0', padding: '2px 8px', borderRadius: 10 }}>
              {plan.type === 'week' ? '周计划' : '月计划'}
            </span>
            <span style={{ fontSize: 12, color: 'var(--text-mute)' }}>{getCatName(plan.categoryId)}</span>
            <button
              className="btn-sketch"
              style={{ fontSize: 12, padding: '3px 10px' }}
              onClick={() => openAddTask(plan.id)}
            >
              + 添加任务
            </button>
            <button
              className="btn-sketch"
              style={{ fontSize: 12, padding: '3px 10px', color: '#999' }}
              onClick={() => deletePlan(plan.id)}
            >
              删除计划
            </button>
          </div>

          {/* Plan tasks */}
          <div style={{ paddingLeft: 24, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {planTasks(plan.id).length === 0 ? (
              <span style={{ fontSize: 13, color: 'var(--text-mute)' }}>暂无任务</span>
            ) : (
              planTasks(plan.id).map(t => (
                <div key={t.id} className="sketch-border-sm" style={{ padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: getCatColor(t.categoryId), flexShrink: 0 }} />
                  <span style={{ flex: 1, fontFamily: 'var(--font-sketch)', fontSize: 15 }}>{t.name}</span>
                  {t.categoryId && <span style={{ fontSize: 12, color: 'var(--text-mute)' }}>{getCatName(t.categoryId)}</span>}
                  <button className="btn-sketch" style={{ fontSize: 11, padding: '2px 8px' }} onClick={() => deleteTask(t.id)}>✕</button>
                </div>
              ))
            )}
          </div>
        </div>
      ))}

      {plans.length === 0 && (
        <p style={{ color: 'var(--text-mute)', fontSize: 14 }}>暂无计划，点击上方按钮新建</p>
      )}

      {/* Modal: New plan */}
      {modal === 'addPlan' && (
        <Modal title="新建计划" onClose={() => setModal(null)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={{ fontSize: 13, color: 'var(--text-mute)' }}>计划名称</label>
              <input className="input-sketch" value={planName} onChange={e => setPlanName(e.target.value)} placeholder="如：四月健身计划" autoFocus />
            </div>
            <div>
              <label style={{ fontSize: 13, color: 'var(--text-mute)' }}>类型</label>
              <select className="input-sketch" value={planType} onChange={e => setPlanType(e.target.value as 'week' | 'month')}>
                <option value="week">周计划</option>
                <option value="month">月计划</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: 13, color: 'var(--text-mute)' }}>所属分类</label>
              <select className="input-sketch" value={planCatId} onChange={e => setPlanCatId(e.target.value)}>
                <option value="">请选择分类</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
              <button className="btn-sketch" onClick={() => setModal(null)}>取消</button>
              <button className="btn-sketch primary" onClick={handleAddPlan}>创建</button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal: Add task to a plan */}
      {modal === 'addTask' && (
        <Modal
          title={`添加任务 · ${plans.find(p => p.id === taskTargetPlanId)?.name ?? ''}`}
          onClose={() => setModal(null)}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={{ fontSize: 13, color: 'var(--text-mute)' }}>任务名称</label>
              <input className="input-sketch" value={taskName} onChange={e => setTaskName(e.target.value)} placeholder="任务名称" autoFocus />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
              <button className="btn-sketch" onClick={() => setModal(null)}>取消</button>
              <button className="btn-sketch primary" onClick={handleAddTask}>添加</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
