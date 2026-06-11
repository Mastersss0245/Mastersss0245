import { useState } from 'react'
import { useStore } from '../store/useStore'
import { useT } from '../lib/i18n'
import type { Dict } from '../lib/i18n'
import type { Habit } from '../store/useStore'

const TODAY = new Date().toISOString().slice(0, 10)

const ICON_OPTIONS = ['🏃','📚','✍️','📵','🧘','💪','🥗','💧','🎯','🛌','🎸','🧹','💻','🌅','🚴']

type Range = '7d' | 'month' | '3m'

function isoOffset(days: number): string {
  const d = new Date(); d.setDate(d.getDate() - days); return d.toISOString().slice(0, 10)
}

// All dates in the selected range, oldest → newest, as YYYY-MM-DD (UTC, matches stored dates)
function rangeDates(range: Range): string[] {
  if (range === '7d') return Array.from({ length: 7 }, (_, i) => isoOffset(6 - i))
  if (range === '3m') return Array.from({ length: 90 }, (_, i) => isoOffset(89 - i))
  const [y, m, d] = TODAY.split('-').map(Number)
  return Array.from({ length: d }, (_, i) => `${y}-${String(m).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`)
}

function HabitHistory({ habit, dates, range }: { habit: Habit; dates: string[]; range: Range }) {
  const done = new Set(habit.completedDates)
  const cfg = range === '7d'
    ? { size: 26, radius: 7, gap: 6, label: true }
    : range === 'month'
    ? { size: 15, radius: 4, gap: 4, label: false }
    : { size: 10, radius: 2, gap: 3, label: false }

  return (
    <div className="flex flex-wrap" style={{ gap: cfg.gap }}>
      {dates.map(d => {
        const did     = done.has(d)
        const isToday = d === TODAY
        return (
          <div key={d} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px' }}>
            <div
              title={d}
              style={{
                width: cfg.size, height: cfg.size, borderRadius: cfg.radius, flexShrink: 0,
                background: did ? 'var(--green)' : 'var(--surface-2)',
                border: `1px solid ${isToday ? 'var(--accent)' : did ? 'var(--green-bd)' : 'var(--border)'}`,
                boxShadow: isToday ? '0 0 0 1px var(--accent)' : 'none',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '11px', fontWeight: 700, color: did ? '#fff' : 'var(--text-3)',
              }}
            >{cfg.label && did ? '✓' : ''}</div>
            {cfg.label && <span style={{ fontSize: '10px', color: 'var(--text-3)' }}>{d.slice(8)}</span>}
          </div>
        )
      })}
    </div>
  )
}

function HabitCard({ habit, dates, range, onToggle, onDelete, t }: {
  habit: Habit; dates: string[]; range: Range; onToggle: () => void; onDelete: () => void; t: Dict
}) {
  const done       = habit.completedDates.includes(TODAY)
  const broken     = !done && habit.streak > 0 && habit.lastCompletedDate !== new Date(Date.now() - 86400000).toISOString().slice(0,10)
  const doneInRange = dates.reduce((n, d) => n + (habit.completedDates.includes(d) ? 1 : 0), 0)

  return (
    <div className="card" style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: '14px', borderColor: done ? 'var(--green-bd)' : undefined, background: done ? 'var(--green-bg)' : undefined }}>
      <div className="flex items-center" style={{ gap: '16px' }}>
        <div style={{ fontSize: '26px', width: '40px', textAlign: 'center', flexShrink: 0 }}>{habit.icon}</div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="flex items-center" style={{ gap: '8px', marginBottom: '3px' }}>
            <span style={{ fontWeight: 600, fontSize: '14px', color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{habit.name}</span>
            {done && <span className="pill pill-green">{t.habits.doneB}</span>}
          </div>
          <div className="flex items-center" style={{ gap: '14px', fontSize: '12px', color: 'var(--text-2)' }}>
            <span style={{ fontWeight: 600, color: habit.streak >= 3 ? 'var(--amber)' : 'var(--text-3)' }}>
              {habit.streak > 0 ? '🔥' : '·'} {habit.streak}d {t.habits.streak}
            </span>
            <span style={{ color: 'var(--text-3)' }}>{t.habits.best} {habit.longestStreak}d</span>
            <span style={{ fontWeight: 600, color: 'var(--accent-text)' }}>{doneInRange}/{dates.length} {t.habits.daysUnit}</span>
            {broken && <span style={{ fontWeight: 600, color: 'var(--red)' }}>{t.habits.atRisk}</span>}
          </div>
        </div>

        <div className="flex items-center" style={{ gap: '8px', flexShrink: 0 }}>
          <button onClick={onToggle} title={done ? 'Mark as not done' : 'Mark as done'}
            style={{
              width: '38px', height: '38px', borderRadius: '50%', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '17px', fontWeight: 700,
              border: done ? 'none' : '2px solid var(--border-strong)',
              background: done ? 'var(--green)' : 'var(--surface)',
              color: done ? '#fff' : 'var(--text-3)', transition: 'all 0.13s',
            }}>{done ? '✓' : '○'}</button>
          <button onClick={onDelete} className="btn btn-ghost btn-sm" style={{ color: 'var(--text-3)', padding: '4px 8px' }}
            onMouseEnter={e => { e.currentTarget.style.color = 'var(--red)'; e.currentTarget.style.borderColor = 'var(--red-bd)' }}
            onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-3)'; e.currentTarget.style.borderColor = 'var(--border-mid)' }}
          >✕</button>
        </div>
      </div>

      {/* History */}
      <div style={{ paddingTop: '12px', borderTop: '1px solid var(--border)' }}>
        <HabitHistory habit={habit} dates={dates} range={range} />
      </div>
    </div>
  )
}

export default function Habits() {
  const habits      = useStore(s => s.habits)
  const toggleHabit = useStore(s => s.toggleHabit)
  const addHabit    = useStore(s => s.addHabit)
  const deleteHabit = useStore(s => s.deleteHabit)

  const [showForm, setShowForm] = useState(false)
  const [range, setRange]       = useState<Range>('7d')
  const t = useT()
  const [name, setName] = useState('')
  const [icon, setIcon] = useState('🎯')

  const dates       = rangeDates(range)
  const doneToday   = habits.filter(h => h.completedDates.includes(TODAY)).length
  const total       = habits.length
  const allDone     = total > 0 && doneToday === total
  const bestStreak  = Math.max(0, ...habits.map(h => h.longestStreak))
  const totalStreak = habits.reduce((s, h) => s + h.streak, 0)
  const pct         = total > 0 ? Math.round((doneToday / total) * 100) : 0

  const RANGES: { key: Range; label: string }[] = [
    { key: '7d',    label: t.habits.range7 },
    { key: 'month', label: t.habits.rangeMonth },
    { key: '3m',    label: t.habits.range3m },
  ]

  function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    const n = name.trim(); if (!n) return
    addHabit(n, icon)
    setName(''); setIcon('🎯'); setShowForm(false)
  }

  const stats = [
    { label: t.habits.today,         value: `${doneToday}/${total}`, color: allDone ? 'var(--green)' : 'var(--text)' },
    { label: t.habits.activeStreaks, value: totalStreak,             color: 'var(--amber)' },
    { label: t.habits.bestStreak,    value: `${bestStreak}d`,        color: 'var(--text)' },
  ]

  return (
    <div style={{ height: '100vh', overflowY: 'auto', padding: '24px 28px' }}>
      <div style={{ maxWidth: '760px', margin: '0 auto' }}>

        {/* Header */}
        <div className="flex items-center" style={{ gap: '14px', marginBottom: '20px' }}>
          <div>
            <h1 style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text)', letterSpacing: '-0.02em' }}>{t.habits.title}</h1>
            <p style={{ fontSize: '13px', color: 'var(--text-2)', marginTop: '3px' }}>{t.habits.subtitle}</p>
          </div>
          <button onClick={() => setShowForm(v => !v)} className={showForm ? 'btn btn-ghost' : 'btn btn-primary'} style={{ marginLeft: 'auto' }}>
            {showForm ? t.habits.cancel : t.habits.add}
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3" style={{ gap: '14px', marginBottom: '20px' }}>
          {stats.map(s => (
            <div key={s.label} className="card" style={{ padding: '14px 18px' }}>
              <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-2)' }}>{s.label}</div>
              <div style={{ fontSize: '22px', fontWeight: 700, color: s.color, marginTop: '6px', letterSpacing: '-0.02em' }}>{s.value}</div>
            </div>
          ))}
        </div>

        {/* Daily progress */}
        {total > 0 && (
          <div style={{ marginBottom: '20px' }}>
            <div className="flex justify-between" style={{ fontSize: '12px', marginBottom: '7px', color: 'var(--text-2)' }}>
              <span>{t.habits.completion}</span>
              <span className="font-mono" style={{ fontWeight: 600, color: allDone ? 'var(--green)' : 'var(--text)' }}>{pct}%</span>
            </div>
            <div className="bar-track" style={{ height: 8 }}>
              <div style={{ width: `${pct}%`, height: '100%', borderRadius: 999, background: allDone ? 'var(--green)' : 'var(--accent)', transition: 'width 0.6s ease' }} />
            </div>
          </div>
        )}

        {/* All done banner */}
        {allDone && (
          <div className="card" style={{ marginBottom: '20px', padding: '14px 18px', display: 'flex', alignItems: 'center', gap: '12px', background: 'var(--green-bg)', borderColor: 'var(--green-bd)' }}>
            <span style={{ fontSize: '22px' }}>🎉</span>
            <div style={{ fontWeight: 600, fontSize: '14px', color: 'var(--green)' }}>{t.habits.allComplete}</div>
          </div>
        )}

        {/* Add form */}
        {showForm && (
          <form onSubmit={handleAdd} className="card" style={{ padding: '20px', marginBottom: '20px' }}>
            <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text)', marginBottom: '14px' }}>{t.habits.newHabit}</div>
            <div className="flex items-end" style={{ gap: '14px' }}>
              <div>
                <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-2)', marginBottom: '7px' }}>{t.habits.icon}</div>
                <div className="flex flex-wrap" style={{ gap: '4px', width: '168px' }}>
                  {ICON_OPTIONS.map(ic => (
                    <button key={ic} type="button" onClick={() => setIcon(ic)}
                      style={{ width: '28px', height: '28px', borderRadius: '7px', fontSize: '15px', cursor: 'pointer', transition: 'all 0.12s',
                        background: icon === ic ? 'var(--accent-soft)' : 'var(--surface-2)', border: `1px solid ${icon === ic ? 'var(--accent)' : 'var(--border)'}` }}>{ic}</button>
                  ))}
                </div>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-2)', marginBottom: '7px' }}>{t.habits.name}</div>
                <div className="flex items-center" style={{ gap: '8px' }}>
                  <span style={{ fontSize: '20px' }}>{icon}</span>
                  <input autoFocus type="text" value={name} onChange={e => setName(e.target.value)} placeholder={t.habits.namePh} className="input" style={{ flex: 1 }} />
                </div>
              </div>
              <button type="submit" disabled={!name.trim()} className="btn btn-primary" style={{ alignSelf: 'flex-end', opacity: name.trim() ? 1 : 0.45 }}>{t.habits.addBtn}</button>
            </div>
          </form>
        )}

        {/* History range selector */}
        {total > 0 && (
          <div className="flex items-center" style={{ gap: '10px', marginBottom: '14px' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-2)' }}>{t.habits.history}</span>
            <div style={{ display: 'inline-flex', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '8px', padding: '3px' }}>
              {RANGES.map(r => (
                <button key={r.key} onClick={() => setRange(r.key)}
                  style={{
                    padding: '5px 13px', borderRadius: '6px', fontSize: '13px', fontWeight: 600, cursor: 'pointer',
                    border: 'none', fontFamily: 'inherit', transition: 'all 0.12s',
                    background: range === r.key ? 'var(--accent-soft)' : 'transparent',
                    color: range === r.key ? 'var(--accent-text)' : 'var(--text-2)',
                  }}>
                  {r.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* List */}
        {habits.length === 0 ? (
          <div className="card" style={{ padding: '56px', textAlign: 'center' }}>
            <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-2)', marginBottom: '6px' }}>{t.habits.empty}</div>
            <div style={{ fontSize: '13px', color: 'var(--text-3)', marginBottom: '20px' }}>{t.habits.emptyHint}</div>
            <button onClick={() => setShowForm(true)} className="btn btn-primary">{t.habits.addFirst}</button>
          </div>
        ) : (
          <div className="flex flex-col" style={{ gap: '12px' }}>
            {habits.map(h => (
              <HabitCard key={h.id} habit={h} dates={dates} range={range} onToggle={() => toggleHabit(h.id)} onDelete={() => deleteHabit(h.id)} t={t} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
