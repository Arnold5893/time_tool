import { type ReactNode } from 'react'

interface Props {
  title: string
  onClose: () => void
  children: ReactNode
}

export default function Modal({ title, onClose, children }: Props) {
  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0,
        background: 'rgba(0,0,0,0.35)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        zIndex: 100,
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="sketch-border"
        style={{
          background: 'white',
          padding: '28px 32px',
          minWidth: 340,
          maxWidth: '90vw',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h3 style={{ margin: 0, fontSize: 20, fontFamily: 'var(--font-sketch)' }}>{title}</h3>
          <button className="btn-sketch" onClick={onClose} style={{ padding: '2px 10px', fontSize: 18 }}>✕</button>
        </div>
        {children}
      </div>
    </div>
  )
}
