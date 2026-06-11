import { useState } from 'react'
import { useStore } from '../store/useStore'
import { useT } from '../lib/i18n'
import type { Dict } from '../lib/i18n'
import type { Goal, Mission } from '../store/useStore'

const THREAT_PILL: Record<string, string> = { CRITICAL: 'pill pill-red', MEDIUM: 'pill pill-amber', LOW: 'pill pill-green' }
const STATUS_ICON:  Record<string, string> = { ACTIVE: '○', SUCCESS: '✓', FAILED: '✗' }
const STATUS_COLOR: Record<string, string> = { ACTIVE: 'var(--text-3)', SUCCESS: 'var(--green)', FAILED: 'var(--red)' }

function countdown(deadline: string, t: Dict): { text: string; color: string } {
  const diff = new Date(deadline).getTime() - Date.now()
  if (diff <= 0) return { text: t.goals.overdue, color: 'var(--red)' }
  const d = Math.floor(diff / 86400000)
  const h = Math.floor((diff % 86400000) / 3600000)
  if (d > 0) return { text: `${d}d ${h}h ${t.goals.left}`, color: d <= 3 ? 'var(--amber)' : 'var(--text-2)' }
  return { text: `${h}h ${Math.floor((diff % 3600000) / 60000)}m ${t.goals.left}`, color: 'var(--red)' }
}

function GoalCard({ goal, missions, onDelete, onLink, t }: {
  goal: Goal; missions: Mission[]; onDelete: () => void; onLink: (missionId: string) => void; t: Dict
}) {
  const [showLink, setShowLink] = useState(false)
  const linked = missions.filter(m => goal.subMissionIds.includes(m.id))
  const done   = linked.filter(m => m.status === 'SUCCESS').length
  const total  = linked.length
  const pct    = total > 0 ? Math.round((done / total) * 100) : 0
  const cd     = countdown(goal.deadline, t)

  const isComplete = total > 0 && done === total
  const unlinkable = missions.filter(m => m.status === 'ACTIVE' && !goal.subMissionIds.includes(m.id))

  return (
    <div className="card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px', opacity: isComplete ? 0.8 : 1 }}>
      {/* Header */}
      <div className="flex items-start justify-between" style={{ gap: '8px' }}>
        <div style={{ flex: 1 }}>
          <div className="flex items-center" style={{ gap: '8px', marginBottom: '8px' }}>
            {isComplete
              ? <span className="pill pill-green">{t.goals.achievedB}</span>
              : <span className="pill pill-blue">{t.goals.inProgress}</span>}
            <span style={{ fontSize: '11px', color: cd.color, fontWeight: 500 }}>{cd.text}</span>
          </div>
          <h3 style={{ fontWeight: 600, fontSize: '15px', color: 'var(--text)', lineHeight: 1.35 }}>{goal.title}</h3>
        </div>
        <button onClick={onDelete} className="btn btn-ghost btn-sm shrink-0"
          style={{ color: 'var(--text-3)', padding: '4px 8px' }}
          onMouseEnter={e => { e.currentTarget.style.color = 'var(--red)'; e.currentTarget.style.borderColor = 'var(--red-bd)' }}
          onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-3)'; e.currentTarget.style.borderColor = 'var(--border-mid)' }}
        >✕</button>
      </div>

      {/* Progress */}
      <div>
        <div className="flex justify-between" style={{ fontSize: '12px', marginBottom: '7px', color: 'var(--text-2)' }}>
          <span>{t.goals.progress}</span>
          <span className="font-mono" style={{ fontWeight: 600, color: pct === 100 ? 'var(--green)' : 'var(--text)' }}>
            {total === 0 ? t.goals.noLinked : `${done}/${total} · ${pct}%`}
          </span>
        </div>
        {total > 0 && (
          <div className="bar-track" style={{ height: 8 }}>
            <div style={{ width: `${pct}%`, height: '100%', borderRadius: 999, background: pct === 100 ? 'var(--green)' : 'var(--accent)', transition: 'width 0.6s ease' }} />
          </div>
        )}
      </div>

      {/* Linked missions */}
      {linked.length > 0 && (
        <div className="flex flex-col" style={{ gap: '7px' }}>
          {linked.map(m => (
            <div key={m.id} className="flex items-center" style={{ gap: '8px', fontSize: '12px' }}>
              <span style={{ color: STATUS_COLOR[m.status], fontWeight: 700 }}>{STATUS_ICON[m.status]}</span>
              <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--text)', textDecoration: m.status === 'SUCCESS' ? 'line-through' : 'none', opacity: m.status === 'SUCCESS' ? 0.55 : 1 }}>{m.title}</span>
              <span className={THREAT_PILL[m.threatLevel]} style={{ fontSize: '10px', padding: '2px 7px' }}>{m.threatLevel}</span>
            </div>
          ))}
        </div>
      )}

      {/* Link mission */}
      <div style={{ paddingTop: '4px', borderTop: '1px solid var(--border)' }}>
        {!showLink ? (
          <button onClick={() => setShowLink(true)} style={{ fontSize: '12px', fontWeight: 500, color: 'var(--accent-text)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
            {t.goals.linkMission}
          </button>
        ) : (
          <div className="flex" style={{ gap: '8px' }}>
            <select className="input" style={{ flex: 1, fontSize: '12px', padding: '6px 10px' }} defaultValue=""
              onChange={e => { if (e.target.value) { onLink(e.target.value); setShowLink(false) } }}>
              <option value="" disabled>{t.goals.chooseMission}</option>
              {unlinkable.map(m => <option key={m.id} value={m.id}>{m.title}</option>)}
            </select>
            <button onClick={() => setShowLink(false)} className="btn btn-ghost btn-sm">{t.goals.cancel}</button>
          </div>
        )}
      </div>
    </div>
  )
}

export default function Goals() {
  const t = useT()
  const goals       = useStore(s => s.goals)
  const missions    = useStore(s => s.missions)
  const addGoal     = useStore(s => s.addGoal)
  const deleteGoal  = useStore(s => s.deleteGoal)
  const linkMission = useStore(s => s.linkMissionToGoal)

  const [showForm, setShowForm] = useState(false)
  const [title, setTitle]       = useState('')
  const [deadline, setDeadline] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() + 30); return d.toISOString().slice(0, 10)
  })

  const totalGoals  = goals.length
  const achieved    = goals.filter(g => {
    const linked = missions.filter(m => g.subMissionIds.includes(m.id))
    return linked.length > 0 && linked.every(m => m.status === 'SUCCESS')
  }).length
  const totalLinked = goals.reduce((s, g) => s + g.subMissionIds.length, 0)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const val = title.trim(); if (!val) return
    addGoal(val, new Date(deadline).toISOString())
    setTitle(''); setShowForm(false)
  }

  const stats = [
    { label: t.goals.total,    value: totalGoals,            color: 'var(--text)' },
    { label: t.goals.active,   value: totalGoals - achieved, color: 'var(--blue)' },
    { label: t.goals.achieved, value: achieved,              color: 'var(--green)' },
    { label: t.goals.linked,   value: totalLinked,           color: 'var(--amber)' },
  ]

  return (
    <div style={{ height: '100vh', overflowY: 'auto', padding: '24px 28px' }}>
      <div style={{ maxWidth: '1080px', margin: '0 auto' }}>

        {/* Header */}
        <div className="flex items-center" style={{ gap: '14px', marginBottom: '20px' }}>
          <div>
            <h1 style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text)', letterSpacing: '-0.02em' }}>{t.goals.title}</h1>
            <p style={{ fontSize: '13px', color: 'var(--text-2)', marginTop: '3px' }}>{t.goals.subtitle}</p>
          </div>
          <button onClick={() => setShowForm(v => !v)} className={showForm ? 'btn btn-ghost' : 'btn btn-primary'} style={{ marginLeft: 'auto' }}>
            {showForm ? t.goals.cancel : t.goals.new}
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4" style={{ gap: '14px', marginBottom: '20px' }}>
          {stats.map(s => (
            <div key={s.label} className="card" style={{ padding: '14px 18px' }}>
              <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-2)' }}>{s.label}</div>
              <div style={{ fontSize: '26px', fontWeight: 700, color: s.color, marginTop: '6px', letterSpacing: '-0.02em' }}>{s.value}</div>
            </div>
          ))}
        </div>

        {/* New form */}
        {showForm && (
          <form onSubmit={handleSubmit} className="card" style={{ padding: '20px', marginBottom: '20px', display: 'flex', gap: '14px', alignItems: 'flex-end' }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-2)', marginBottom: '7px' }}>{t.goals.objTitle}</div>
              <input autoFocus type="text" value={title} onChange={e => setTitle(e.target.value)} placeholder={t.goals.objTitlePh} className="input" />
            </div>
            <div>
              <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-2)', marginBottom: '7px' }}>{t.goals.deadline}</div>
              <input type="date" value={deadline} onChange={e => setDeadline(e.target.value)} className="input font-mono" style={{ fontSize: '12px', color: 'var(--text-2)' }} />
            </div>
            <button type="submit" disabled={!title.trim()} className="btn btn-primary" style={{ opacity: title.trim() ? 1 : 0.45 }}>{t.goals.create}</button>
          </form>
        )}

        {/* Grid */}
        {goals.length === 0 ? (
          <div className="card" style={{ padding: '56px', textAlign: 'center' }}>
            <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-2)', marginBottom: '6px' }}>{t.goals.empty}</div>
            <div style={{ fontSize: '13px', color: 'var(--text-3)', marginBottom: '20px' }}>{t.goals.emptyHint}</div>
            <button onClick={() => setShowForm(true)} className="btn btn-primary">{t.goals.setFirst}</button>
          </div>
        ) : (
          <div className="grid grid-cols-2" style={{ gap: '16px' }}>
            {goals.map(g => (
              <GoalCard key={g.id} goal={g} missions={missions} onDelete={() => deleteGoal(g.id)} onLink={(missionId) => linkMission(missionId, g.id)} t={t} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
