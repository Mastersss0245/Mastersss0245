import { useState, useRef, useEffect } from 'react'
import { NavLink } from 'react-router-dom'
import { useMissions } from '../hooks/useMissions'
import { useStore } from '../store/useStore'
import { useT, useLang } from '../lib/i18n'

function formatCd(deadline: string) {
  const diff = new Date(deadline).getTime() - Date.now()
  if (diff <= 0) return 'OVERDUE'
  const h = Math.floor(diff / 3600000)
  const m = Math.floor((diff % 3600000) / 60000)
  if (h >= 24) return `${Math.floor(h / 24)}d ${h % 24}h`
  return `${h}h ${m}m`
}

export default function NavBar() {
  const { criticalMissions, overdueMissions } = useMissions()
  const signOut = useStore(s => s.signOut)
  const resetStore = useStore(s => s.resetStore)
  const t = useT()
  const lang = useLang(s => s.lang)
  const toggleLang = useLang(s => s.toggle)
  const [alertOpen, setAlertOpen] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)
  const ref = useRef<HTMLElement>(null)

  const links = [
    { to: '/',       label: t.nav.operations, icon: '◇' },
    { to: '/goals',  label: t.nav.objectives, icon: '◎' },
    { to: '/habits', label: t.nav.habits,     icon: '↻' },
  ]

  const overdueSet  = new Set(overdueMissions.map(m => m.id))
  const critOnly    = criticalMissions.filter(m => !overdueSet.has(m.id))
  const totalAlerts = overdueMissions.length + critOnly.length

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setAlertOpen(false)
    }
    if (alertOpen) document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [alertOpen])

  return (
    <aside
      ref={ref}
      style={{
        width: '232px', minHeight: '100vh', flexShrink: 0, position: 'relative', zIndex: 40,
        background: 'var(--surface-2)',
        borderRight: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column',
      }}
    >
      {/* ── Logo ── */}
      <div style={{ padding: '18px 16px 12px', display: 'flex', alignItems: 'center', gap: '10px' }}>
        <div style={{
          width: '30px', height: '30px', flexShrink: 0, borderRadius: '8px',
          background: 'linear-gradient(135deg, #e6b551, #b8862a)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: '#1a140a', fontWeight: 700, fontSize: '15px',
          boxShadow: '0 2px 6px rgba(212,162,58,0.35)',
        }}>L</div>
        <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text)', letterSpacing: '-0.01em' }}>
          Life OS
        </div>
      </div>

      {/* ── Nav links ── */}
      <nav style={{ flex: 1, padding: '4px 8px' }}>
        {links.map(({ to, label, icon }) => (
          <NavLink
            key={to} to={to} end={to === '/'}
            style={({ isActive }) => ({
              display: 'flex', alignItems: 'center', gap: '10px',
              padding: '7px 10px', marginBottom: '2px', borderRadius: '7px',
              textDecoration: 'none',
              color: isActive ? 'var(--accent-text)' : 'var(--text-2)',
              background: isActive ? 'var(--accent-soft)' : 'transparent',
              fontSize: '13.5px', fontWeight: isActive ? 600 : 500,
              transition: 'all 0.12s',
            })}
            onMouseEnter={e => { if (!e.currentTarget.style.background.includes('238')) e.currentTarget.style.background = 'var(--hover)' }}
            onMouseLeave={e => { const active = e.currentTarget.getAttribute('aria-current'); if (!active) e.currentTarget.style.background = 'transparent' }}
          >
            <span style={{ fontSize: '15px', width: '18px', textAlign: 'center', flexShrink: 0, opacity: 0.85 }}>{icon}</span>
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* ── Bottom ── */}
      <div style={{ padding: '8px', borderTop: '1px solid var(--border)' }}>
        {/* Language toggle */}
        <div style={{ display: 'flex', background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: '7px', padding: '3px', marginBottom: '6px' }}>
          {(['en', 'th'] as const).map(l => (
            <button key={l} onClick={() => { if (lang !== l) toggleLang() }}
              style={{
                flex: 1, padding: '5px', borderRadius: '5px', border: 'none', cursor: 'pointer',
                fontSize: '12px', fontWeight: 600, fontFamily: 'inherit', transition: 'all 0.12s',
                background: lang === l ? 'var(--surface)' : 'transparent',
                color: lang === l ? 'var(--accent-text)' : 'var(--text-3)',
                boxShadow: lang === l ? 'var(--shadow-sm)' : 'none',
              }}>
              {l === 'en' ? 'EN' : 'ไทย'}
            </button>
          ))}
        </div>

        <button
          onClick={() => setAlertOpen(v => !v)}
          style={{
            width: '100%', display: 'flex', alignItems: 'center', gap: '10px', padding: '7px 10px',
            borderRadius: '7px', background: alertOpen ? 'var(--hover)' : 'transparent', border: 'none', cursor: 'pointer',
            color: totalAlerts > 0 ? 'var(--red)' : 'var(--text-2)', fontSize: '13.5px', fontWeight: 500, fontFamily: 'inherit',
          }}
          onMouseEnter={e => { if (!alertOpen) e.currentTarget.style.background = 'var(--hover)' }}
          onMouseLeave={e => { if (!alertOpen) e.currentTarget.style.background = 'transparent' }}
        >
          <span style={{ fontSize: '15px', width: '18px', textAlign: 'center' }}>{totalAlerts > 0 ? '🔔' : '🔕'}</span>
          <span>{totalAlerts > 0 ? t.nav.alerts : t.nav.noAlerts}</span>
          {totalAlerts > 0 && (
            <span style={{
              marginLeft: 'auto', minWidth: '19px', height: '19px', padding: '0 5px',
              background: 'var(--red)', color: '#fff', fontSize: '11px', fontWeight: 700,
              borderRadius: '999px', display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>{totalAlerts > 9 ? '9+' : totalAlerts}</span>
          )}
        </button>
        <button
          onClick={() => signOut()}
          style={{
            width: '100%', display: 'flex', alignItems: 'center', gap: '10px', padding: '7px 10px',
            borderRadius: '7px', background: 'transparent', border: 'none', cursor: 'pointer',
            color: 'var(--text-3)', fontSize: '13px', fontWeight: 500, fontFamily: 'inherit',
          }}
          onMouseEnter={e => e.currentTarget.style.background = 'var(--hover)'}
          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
        >
          <span style={{ fontSize: '15px', width: '18px', textAlign: 'center' }}>⏻</span>
          <span>{t.nav.logout}</span>
        </button>
        <button
          onClick={() => setResetOpen(true)}
          style={{
            width: '100%', display: 'flex', alignItems: 'center', gap: '10px', padding: '7px 10px',
            borderRadius: '7px', background: 'transparent', border: 'none', cursor: 'pointer',
            color: 'var(--text-3)', fontSize: '13px', fontWeight: 500, fontFamily: 'inherit',
          }}
          onMouseEnter={e => { e.currentTarget.style.background = 'var(--red-bg)'; e.currentTarget.style.color = 'var(--red)' }}
          onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--text-3)' }}
        >
          <span style={{ fontSize: '15px', width: '18px', textAlign: 'center' }}>🗑</span>
          <span>{t.settings.resetTitle}</span>
        </button>
      </div>

      {/* ── Alert popup ── */}
      {alertOpen && (
        <div className="card" style={{
          position: 'fixed', left: '240px', bottom: '54px', width: '320px',
          boxShadow: 'var(--shadow-md)', zIndex: 60, overflow: 'hidden', padding: 0,
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '11px 14px', borderBottom: '1px solid var(--border)' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text)' }}>{t.nav.alertHead}</span>
            <span style={{ fontSize: '12px', color: 'var(--text-3)' }}>{totalAlerts} {t.nav.active}</span>
          </div>
          <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
            {totalAlerts === 0 ? (
              <div style={{ padding: '28px 14px', textAlign: 'center', color: 'var(--text-3)', fontSize: '13px' }}>{t.nav.allClear}</div>
            ) : (
              <>
                {overdueMissions.map(m => (
                  <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 14px', borderBottom: '1px solid var(--border)' }}>
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--red)', flexShrink: 0 }} />
                    <span style={{ flex: 1, fontSize: '13px', color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.title}</span>
                    <span className="pill pill-red">{t.nav.overdue}</span>
                  </div>
                ))}
                {critOnly.map(m => (
                  <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 14px', borderBottom: '1px solid var(--border)' }}>
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--amber)', flexShrink: 0 }} />
                    <span style={{ flex: 1, fontSize: '13px', color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.title}</span>
                    <span className="pill pill-amber">{formatCd(m.deadline)}</span>
                  </div>
                ))}
              </>
            )}
          </div>
        </div>
      )}

      {/* ── Reset confirm modal ── */}
      {resetOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: 'rgba(17,19,24,0.45)', backdropFilter: 'blur(4px)' }} onClick={() => setResetOpen(false)}>
          <div className="card" style={{ maxWidth: '360px', width: '100%', padding: '26px', textAlign: 'center', boxShadow: 'var(--shadow-md)' }} onClick={e => e.stopPropagation()}>
            <div style={{ fontSize: '34px', marginBottom: '12px' }}>⚠️</div>
            <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text)', marginBottom: '6px' }}>{t.settings.sure}</div>
            <div style={{ fontSize: '13px', color: 'var(--text-2)', marginBottom: '8px' }}>{t.settings.resetDesc}</div>
            <div style={{ fontSize: '12px', color: 'var(--red)', fontWeight: 600, marginBottom: '20px' }}>{t.settings.sureDesc}</div>
            <div className="flex" style={{ gap: '10px' }}>
              <button onClick={() => setResetOpen(false)} className="btn btn-ghost" style={{ flex: 1 }}>{t.settings.cancel}</button>
              <button onClick={() => { resetStore(); setResetOpen(false) }} className="btn" style={{ flex: 1, background: 'var(--red)', color: '#fff', border: 'none' }}>{t.settings.yesReset}</button>
            </div>
          </div>
        </div>
      )}
    </aside>
  )
}
