import { useState, useEffect, useRef } from 'react'
import { useStore } from '../store/useStore'
import { useMissions } from '../hooks/useMissions'
import { useT } from '../lib/i18n'
import type { Mission, ThreatLevel, MissionStatus } from '../store/useStore'

function useNow() {
  const [now, setNow] = useState(new Date())
  useEffect(() => { const id = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(id) }, [])
  return now
}

function Countdown({ deadline, now, overdueLabel }: { deadline: string; now: Date; overdueLabel: string }) {
  const diff = new Date(deadline).getTime() - now.getTime()
  if (diff <= 0)
    return <span className="font-mono font-semibold" style={{ color: 'var(--red)' }}>{overdueLabel}</span>
  const s = Math.floor(diff / 1000)
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600)
  const m = Math.floor((s % 3600) / 60), sec = s % 60
  if (d > 0) return <span className="font-mono" style={{ color: 'var(--text-2)' }}>{d}d {h}h {m}m</span>
  if (h > 0) return <span className="font-mono font-semibold" style={{ color: 'var(--amber)' }}>{h}h {m}m {sec}s</span>
  return <span className="font-mono font-semibold" style={{ color: 'var(--red)' }}>{m}m {sec}s</span>
}

const threatCfg: Record<ThreatLevel, { pill: string; dot: string }> = {
  CRITICAL: { pill: 'pill pill-red',   dot: '#d4292e' },
  MEDIUM:   { pill: 'pill pill-amber', dot: '#b06f00' },
  LOW:      { pill: 'pill pill-green', dot: '#1a7f50' },
}
const statusCfg: Record<MissionStatus, { pill: string }> = {
  ACTIVE:  { pill: 'pill pill-blue'  },
  SUCCESS: { pill: 'pill pill-green' },
  FAILED:  { pill: 'pill pill-red'   },
}

function StatCard({ label, value, sub, pct, accent }: {
  label: string; value: string | number; sub?: string; pct?: number; accent?: string
}) {
  return (
    <div className="card" style={{ padding: '16px 18px' }}>
      <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-2)', letterSpacing: '0.01em' }}>{label}</div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginTop: '8px' }}>
        <span style={{ fontSize: '28px', fontWeight: 700, color: 'var(--text)', lineHeight: 1, letterSpacing: '-0.02em' }}>{value}</span>
        {sub && <span style={{ fontSize: '12px', color: 'var(--text-3)' }}>{sub}</span>}
      </div>
      {pct !== undefined && (
        <div className="bar-track" style={{ marginTop: '12px' }}>
          <div className="bar-fill" style={{ width: `${Math.min(pct, 100)}%`, background: accent ?? 'var(--accent)' }} />
        </div>
      )}
    </div>
  )
}

function parseCommand(raw: string) {
  const parts = raw.trim().split(/\s+/)
  const cmd = parts[0] ?? '', args: string[] = [], flags: Record<string, string> = {}
  for (let i = 1; i < parts.length; i++) {
    const p = parts[i]
    if (p.startsWith('--')) { const eq = p.indexOf('='); if (eq !== -1) flags[p.slice(2, eq)] = p.slice(eq + 1); else flags[p.slice(2)] = 'true' }
    else args.push(p)
  }
  return { cmd, args, flags }
}

type FilterTab = MissionStatus | 'ALL'

export default function OperationRoom() {
  const now = useNow()
  const t = useT()
  const threatLabel: Record<ThreatLevel, string> = { CRITICAL: t.ops.critical, MEDIUM: t.ops.medium, LOW: t.ops.low }
  const statusLabel: Record<MissionStatus, string> = { ACTIVE: t.ops.sActive, SUCCESS: t.ops.sComplete, FAILED: t.ops.sFailed }
  const FILTERS: { key: FilterTab; label: string }[] = [
    { key: 'ALL',     label: t.ops.fAll },
    { key: 'ACTIVE',  label: t.ops.fActive },
    { key: 'SUCCESS', label: t.ops.fComplete },
    { key: 'FAILED',  label: t.ops.fFailed },
  ]
  const { missions, addMission, completeMission, failMission, deleteMission } = useMissions()
  const setFocusMission = useStore(s => s.setFocusMission)
  const [cmdInput, setCmdInput] = useState('')
  const [cmdLog, setCmdLog] = useState<Array<{ text: string; type: 'out' | 'ok' | 'err' | 'patch' }>>([])
  const [filter, setFilter] = useState<FilterTab>('ALL')
  const [cmdHistory, setCmdHistory] = useState<string[]>([])
  const [histIdx, setHistIdx] = useState(-1)
  const inputRef = useRef<HTMLInputElement>(null)
  const logRef = useRef<HTMLDivElement>(null)

  const active   = missions.filter(m => m.status === 'ACTIVE')
  const critical = active.filter(m => m.threatLevel === 'CRITICAL')
  const weekAgo  = new Date(now.getTime() - 7 * 86400000)
  const weekM    = missions.filter(m => new Date(m.createdAt) >= weekAgo)
  const winRate  = weekM.length ? Math.round(weekM.filter(m => m.status === 'SUCCESS').length / weekM.length * 100) : 0

  const displayed = [...missions]
    .filter(m => filter === 'ALL' || m.status === filter)
    .sort((a, b) => {
      if (a.status === 'ACTIVE' && b.status !== 'ACTIVE') return -1
      if (a.status !== 'ACTIVE' && b.status === 'ACTIVE') return 1
      const ord: Record<ThreatLevel, number> = { CRITICAL: 0, MEDIUM: 1, LOW: 2 }
      return ord[a.threatLevel] - ord[b.threatLevel]
    })

  function pushLog(text: string, type: 'out' | 'ok' | 'err' | 'patch') {
    setCmdLog(prev => [...prev.slice(-49), { text, type }])
    setTimeout(() => logRef.current?.scrollTo(0, logRef.current.scrollHeight), 0)
  }

  function findMission(q: string): Mission | undefined {
    return missions.find(m => m.id.startsWith(q) || m.title.toLowerCase().includes(q.toLowerCase()))
  }

  function execCommand(raw: string) {
    const trimmed = raw.trim(); if (!trimmed) return
    pushLog(`> ${trimmed}`, 'out')
    setCmdHistory(h => [trimmed, ...h].slice(0, 50)); setHistIdx(-1)
    const { cmd, args, flags } = parseCommand(trimmed); const title = args.join(' ')
    switch (cmd.toLowerCase()) {
      case '/add_mission': {
        if (!title) { pushLog('[ERR] /add_mission <title> [--threat=CRITICAL|MEDIUM|LOW] [--deadline=<dt>]', 'err'); break }
        const t = (flags.threat ?? 'MEDIUM').toUpperCase() as ThreatLevel
        if (!['CRITICAL','MEDIUM','LOW'].includes(t)) { pushLog('[ERR] --threat must be CRITICAL, MEDIUM, or LOW', 'err'); break }
        const dl = flags.deadline ? new Date(flags.deadline).toISOString() : new Date(Date.now() + 86400000).toISOString()
        addMission(title, t, dl); pushLog(`[OK] Added: "${title}" [${t}]`, 'ok'); break
      }
      case '/complete': { const m = findMission(title); if (!m) { pushLog(`[ERR] Not found: "${title}"`, 'err'); break }; completeMission(m.id); pushLog(`[OK] Complete: "${m.title}"`, 'ok'); break }
      case '/fail':     { const m = findMission(title); if (!m) { pushLog(`[ERR] Not found: "${title}"`, 'err'); break }; failMission(m.id);     pushLog(`[ERR] Failed: "${m.title}"`, 'err');    break }
      case '/delete':   { const m = findMission(title); if (!m) { pushLog(`[ERR] Not found: "${title}"`, 'err'); break }; deleteMission(m.id);   pushLog(`[PATCH] Removed: "${m.title}"`, 'patch'); break }
      case '/help':
        pushLog('/add_mission <title> [--threat=X] [--deadline=X]', 'out')
        pushLog('/complete <title|id>   /fail <title|id>   /delete <title|id>', 'out')
        break
      default: pushLog(`[ERR] Unknown: ${cmd} — type /help`, 'err')
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowUp') { e.preventDefault(); const n = Math.min(histIdx+1, cmdHistory.length-1); setHistIdx(n); setCmdInput(cmdHistory[n]??'') }
    else if (e.key === 'ArrowDown') { e.preventDefault(); const n = Math.max(histIdx-1,-1); setHistIdx(n); setCmdInput(n===-1?'':cmdHistory[n]) }
  }

  const logStyle: Record<string, React.CSSProperties> = {
    out: { color: '#9aa3b3' }, ok: { color: '#4ade80' }, err: { color: '#f87171' }, patch: { color: '#fbbf24' },
  }

  return (
    <div className="flex flex-col h-screen" style={{ padding: '24px 28px', gap: '18px' }} onClick={() => inputRef.current?.focus()}>

      {/* ── Header ── */}
      <div className="flex items-center shrink-0" style={{ gap: '14px' }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text)', letterSpacing: '-0.02em', lineHeight: 1.1 }}>{t.ops.title}</h1>
          <p style={{ fontSize: '13px', color: 'var(--text-2)', marginTop: '3px' }}>{t.ops.subtitle}</p>
        </div>
      </div>

      {/* ── Stat cards ── */}
      <div className="grid grid-cols-4 shrink-0" style={{ gap: '14px' }}>
        <StatCard label={t.ops.active}   value={active.length}   sub={`${critical.length} ${t.ops.prioritySub}`} pct={Math.min(active.length/10*100,100)} />
        <StatCard label={t.ops.priority} value={critical.length} sub={critical.length>0?t.ops.attention:t.ops.clear} pct={Math.min(critical.length*25,100)} accent={critical.length>0?'var(--red)':'#cbd0d8'} />
        <StatCard label={t.ops.total}    value={missions.length} sub={`${missions.filter(m=>m.status==='SUCCESS').length} ${t.ops.done}`} />
        <StatCard label={t.ops.winRate}  value={`${winRate}%`}    sub={weekM.length?`${weekM.length} ${t.ops.thisWeek}`:t.ops.noData} pct={winRate} accent={winRate>=70?'var(--green)':winRate>=40?'var(--amber)':'var(--red)'} />
      </div>

      {/* ── Toolbar ── */}
      <div className="flex items-center shrink-0" style={{ gap: '8px' }}>
        <div style={{ display: 'inline-flex', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '8px', padding: '3px' }}>
          {FILTERS.map(f => (
            <button
              key={f.key}
              onClick={e => { e.stopPropagation(); setFilter(f.key) }}
              style={{
                padding: '5px 13px', borderRadius: '6px', fontSize: '13px', fontWeight: 600, cursor: 'pointer',
                border: 'none', fontFamily: 'inherit', transition: 'all 0.12s',
                background: filter === f.key ? 'var(--accent-soft)' : 'transparent',
                color: filter === f.key ? 'var(--accent-text)' : 'var(--text-2)',
              }}
            >{f.label}</button>
          ))}
        </div>
        <span style={{ marginLeft: 'auto', fontSize: '13px', color: 'var(--text-3)' }}>{displayed.length} {t.ops.missions}</span>
      </div>

      {/* ── Table ── */}
      <div className="card flex-1" style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column', padding: 0 }}>
        <div style={{
          display: 'grid', gridTemplateColumns: '130px 1fr 130px 110px 150px',
          padding: '10px 18px', flexShrink: 0,
          borderBottom: '1px solid var(--border)', background: 'var(--surface-2)',
        }}>
          {[t.ops.colPriority, t.ops.colMission, t.ops.colTime, t.ops.colStatus, ''].map((h, i) => (
            <div key={i} style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.05em', textAlign: i === 4 ? 'right' : 'left' }}>{h}</div>
          ))}
        </div>

        <div style={{ overflowY: 'auto', flex: 1 }}>
          {displayed.length === 0 && (
            <div style={{ padding: '64px 18px', textAlign: 'center' }}>
              <div style={{ fontSize: '15px', color: 'var(--text-2)', fontWeight: 600 }}>{t.ops.empty}</div>
              <div style={{ fontSize: '13px', color: 'var(--text-3)', marginTop: '5px' }}>{t.ops.emptyHint}</div>
            </div>
          )}
          {displayed.map(m => {
            const tc = threatCfg[m.threatLevel]
            const sc = statusCfg[m.status]
            const isDim = m.status !== 'ACTIVE'
            return (
              <div
                key={m.id}
                style={{
                  display: 'grid', gridTemplateColumns: '130px 1fr 130px 110px 150px',
                  padding: '12px 18px', alignItems: 'center',
                  borderBottom: '1px solid var(--border)',
                  opacity: isDim ? 0.6 : 1, transition: 'background 0.1s',
                }}
                onMouseEnter={e => (e.currentTarget.style.background = 'var(--hover)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
              >
                <div><span className={tc.pill}><span style={{ width: '6px', height: '6px', borderRadius: '50%', background: tc.dot }} />{threatLabel[m.threatLevel]}</span></div>
                <div style={{ fontWeight: 600, fontSize: '14px', color: isDim ? 'var(--text-2)' : 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', paddingRight: '12px' }}>{m.title}</div>
                <div style={{ fontSize: '13px' }}>{m.status === 'ACTIVE' ? <Countdown deadline={m.deadline} now={now} overdueLabel={t.ops.overdue} /> : <span style={{ color: 'var(--text-3)' }}>—</span>}</div>
                <div><span className={sc.pill}>{statusLabel[m.status]}</span></div>
                <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                  {m.status === 'ACTIVE' && (
                    <>
                      <button className="btn btn-ghost btn-sm" onClick={e => { e.stopPropagation(); setFocusMission(m.id) }}>{t.ops.focus}</button>
                      <button className="btn btn-sm" onClick={e => { e.stopPropagation(); completeMission(m.id) }} style={{ background: 'var(--green-bg)', color: 'var(--green)', border: '1px solid var(--green-bd)' }}>✓</button>
                      <button className="btn btn-sm" onClick={e => { e.stopPropagation(); failMission(m.id) }} style={{ background: 'var(--red-bg)', color: 'var(--red)', border: '1px solid var(--red-bd)' }}>✗</button>
                    </>
                  )}
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={e => { e.stopPropagation(); deleteMission(m.id) }}
                    style={{ color: 'var(--text-3)' }}
                    onMouseEnter={e => { e.currentTarget.style.color = 'var(--red)'; e.currentTarget.style.borderColor = 'var(--red-bd)' }}
                    onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-3)'; e.currentTarget.style.borderColor = 'var(--border-mid)' }}
                  >{t.ops.delete}</button>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* ── Command log ── */}
      {cmdLog.length > 0 && (
        <div
          ref={logRef}
          onClick={e => e.stopPropagation()}
          className="shrink-0 font-mono"
          style={{ height: '76px', overflowY: 'auto', background: '#16181d', borderRadius: '8px', padding: '10px 14px' }}
        >
          {cmdLog.map((l, i) => (
            <div key={i} style={{ fontSize: '12px', lineHeight: 1.7, ...logStyle[l.type] }}>{l.text}</div>
          ))}
        </div>
      )}

      {/* ── Command input ── */}
      <form
        onSubmit={e => { e.preventDefault(); execCommand(cmdInput); setCmdInput('') }}
        onClick={e => e.stopPropagation()}
        className="shrink-0"
        style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'var(--surface)', border: '1px solid var(--border-mid)', borderRadius: '10px', padding: '10px 14px', boxShadow: 'var(--shadow-sm)' }}
      >
        <span style={{ fontSize: '13px', color: 'var(--accent)', fontFamily: 'monospace', fontWeight: 700 }}>›</span>
        <input
          ref={inputRef} type="text" value={cmdInput}
          onChange={e => setCmdInput(e.target.value)} onKeyDown={handleKeyDown}
          placeholder={t.ops.cmdPlaceholder}
          style={{ flex: 1, background: 'transparent', border: 'none', outline: 'none', fontSize: '13px', color: 'var(--text)', fontFamily: "'JetBrains Mono', monospace" }}
          spellCheck={false} autoComplete="off" autoFocus
        />
      </form>
    </div>
  )
}
