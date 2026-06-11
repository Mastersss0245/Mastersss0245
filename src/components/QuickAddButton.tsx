import { useState } from 'react'
import { useMissions } from '../hooks/useMissions'
import { useT } from '../lib/i18n'
import type { ThreatLevel } from '../store/useStore'

export default function QuickAddButton() {
  const t = useT()
  const THREATS: Array<{ value: ThreatLevel; label: string; dot: string }> = [
    { value: 'CRITICAL', label: t.quick.critical, dot: 'var(--red)' },
    { value: 'MEDIUM',   label: t.quick.medium,   dot: 'var(--amber)' },
    { value: 'LOW',      label: t.quick.low,      dot: 'var(--green)' },
  ]
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [threat, setThreat] = useState<ThreatLevel>('MEDIUM')
  const [deadline, setDeadline] = useState(() => {
    const d = new Date(); d.setHours(23, 59, 0, 0); return d.toISOString().slice(0, 16)
  })
  const { addMission } = useMissions()

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    addMission(title.trim(), threat, new Date(deadline).toISOString())
    setTitle(''); setThreat('MEDIUM'); setOpen(false)
  }

  return (
    <>
      {open && <div className="fixed inset-0 z-40" style={{ background: 'rgba(17,19,24,0.18)' }} onClick={() => setOpen(false)} />}

      {open && (
        <div className="card fixed bottom-24 right-6 z-50 w-80" style={{ boxShadow: 'var(--shadow-md)' }}>
          <div className="flex items-center justify-between" style={{ padding: '13px 16px', borderBottom: '1px solid var(--border)' }}>
            <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text)' }}>{t.quick.title}</span>
            <button onClick={() => setOpen(false)} className="cursor-pointer" style={{ color: 'var(--text-3)', fontSize: '16px', lineHeight: 1, background: 'none', border: 'none' }}>✕</button>
          </div>
          <form onSubmit={handleSubmit} style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <input
              autoFocus type="text" placeholder={t.quick.titlePh}
              value={title} onChange={e => setTitle(e.target.value)}
              className="input"
            />
            <div style={{ display: 'inline-flex', background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: '8px', padding: '3px', gap: '2px' }}>
              {THREATS.map(t => (
                <button key={t.value} type="button" onClick={() => setThreat(t.value)}
                  style={{
                    flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px',
                    padding: '6px', borderRadius: '6px', fontSize: '12px', fontWeight: 600, cursor: 'pointer',
                    border: 'none', fontFamily: 'inherit', transition: 'all 0.12s',
                    background: threat === t.value ? 'var(--surface)' : 'transparent',
                    color: threat === t.value ? 'var(--text)' : 'var(--text-3)',
                    boxShadow: threat === t.value ? 'var(--shadow-sm)' : 'none',
                  }}
                >
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: t.dot }} />
                  {t.label}
                </button>
              ))}
            </div>
            <input type="datetime-local" value={deadline} onChange={e => setDeadline(e.target.value)}
              className="input font-mono" style={{ fontSize: '12px', color: 'var(--text-2)' }}
            />
            <button type="submit" disabled={!title.trim()} className="btn btn-primary" style={{ padding: '9px', opacity: title.trim() ? 1 : 0.45 }}>
              {t.quick.add}
            </button>
          </form>
        </div>
      )}

      <button
        onClick={() => setOpen(v => !v)}
        className="fixed bottom-6 right-6 z-50 cursor-pointer"
        style={{
          width: '52px', height: '52px', borderRadius: '14px',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '24px', fontWeight: 400, lineHeight: 1,
          background: 'linear-gradient(135deg, #e6b551, #b8862a)',
          color: '#1a140a', border: 'none',
          boxShadow: '0 4px 14px rgba(212,162,58,0.45)',
          transition: 'transform 0.2s, box-shadow 0.2s',
          transform: open ? 'rotate(45deg)' : 'none',
        }}
        onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 6px 20px rgba(212,162,58,0.6)' }}
        onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 4px 14px rgba(212,162,58,0.45)' }}
      >
        +
      </button>
    </>
  )
}
