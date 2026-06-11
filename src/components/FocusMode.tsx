import { useState, useEffect, useCallback } from 'react'
import { useStore } from '../store/useStore'
import { useT } from '../lib/i18n'

function useNow() {
  const [now, setNow] = useState(new Date())
  useEffect(() => { const id = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(id) }, [])
  return now
}

const threatPill: Record<string, string> = { CRITICAL: 'pill pill-red', MEDIUM: 'pill pill-amber', LOW: 'pill pill-green' }

export default function FocusMode() {
  const t = useT()
  const threatLabel: Record<string, string> = { CRITICAL: t.focus.critical, MEDIUM: t.focus.medium, LOW: t.focus.low }
  const now             = useNow()
  const focusMissionId  = useStore(s => s.focusMissionId)
  const missions        = useStore(s => s.missions)
  const setFocusMission = useStore(s => s.setFocusMission)
  const completeMission = useStore(s => s.completeMission)
  const failMission     = useStore(s => s.failMission)

  const mission = missions.find(m => m.id === focusMissionId)
  const close   = useCallback(() => setFocusMission(null), [setFocusMission])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    if (focusMissionId) window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [focusMissionId, close])

  if (!focusMissionId || !mission) return null

  const diff = new Date(mission.deadline).getTime() - now.getTime()
  const s = Math.max(Math.floor(diff / 1000), 0)
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60
  const isUrgent = diff < 3600000 && diff > 0
  const timerColor = diff <= 0 ? 'var(--red)' : isUrgent ? 'var(--amber)' : 'var(--text)'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: 'rgba(23,25,30,0.55)', backdropFilter: 'blur(8px)' }} onClick={close}>
      <div className="card" style={{ maxWidth: '440px', width: '100%', padding: '40px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px', boxShadow: 'var(--shadow-md)' }} onClick={e => e.stopPropagation()}>
        <div style={{ fontSize: '11px', fontWeight: 600, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--text-3)' }}>{t.focus.mode}</div>

        <span className={threatPill[mission.threatLevel]}>{threatLabel[mission.threatLevel]}</span>

        <div style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text)', lineHeight: 1.35 }}>{mission.title}</div>

        <hr className="divider" style={{ width: '100%' }} />

        <div className="font-mono" style={{ fontSize: '56px', fontWeight: 700, color: timerColor, letterSpacing: '0.04em' }}>
          {diff <= 0 ? 'OVERDUE' : `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`}
        </div>

        {mission.status === 'ACTIVE' ? (
          <div className="flex" style={{ gap: '12px', marginTop: '4px' }}>
            <button onClick={() => { completeMission(mission.id); close() }} className="btn" style={{ padding: '10px 24px', background: 'var(--green-bg)', color: 'var(--green)', border: '1px solid var(--green-bd)' }}>{t.focus.complete}</button>
            <button onClick={() => { failMission(mission.id); close() }} className="btn" style={{ padding: '10px 24px', background: 'var(--red-bg)', color: 'var(--red)', border: '1px solid var(--red-bd)' }}>{t.focus.failed}</button>
          </div>
        ) : (
          <div style={{ fontSize: '14px', fontWeight: 600, color: mission.status === 'SUCCESS' ? 'var(--green)' : 'var(--red)' }}>
            {mission.status === 'SUCCESS' ? t.focus.doneComplete : t.focus.doneFailed}
          </div>
        )}

        <button onClick={close} style={{ fontSize: '12px', color: 'var(--text-3)', background: 'none', border: 'none', cursor: 'pointer' }}>{t.focus.esc}</button>
      </div>
    </div>
  )
}
