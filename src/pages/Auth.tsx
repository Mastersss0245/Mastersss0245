import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useT } from '../lib/i18n'

export default function Auth() {
  const t = useT()
  const [mode, setMode]         = useState<'login' | 'register'>('login')
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm]   = useState('')
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState<string | null>(null)
  const [done, setDone]         = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (mode === 'register' && password !== confirm) {
      setError(t.auth.noMatch)
      return
    }
    setLoading(true)
    if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setError(error.message)
    } else {
      const { error } = await supabase.auth.signUp({ email, password })
      if (error) setError(error.message)
      else setDone(true)
    }
    setLoading(false)
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #f0e9d8 0%, #f5f1e8 50%, #ede4ce 100%)',
      display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
      paddingTop: '8vh', padding: '8vh 1rem 1rem',
      fontFamily: "'Inter', system-ui, sans-serif",
    }}>
      <div style={{ width: '100%', maxWidth: '380px' }}>

        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div style={{
            width: '52px', height: '52px', margin: '0 auto 14px', borderRadius: '14px',
            background: 'linear-gradient(135deg, #d9b35a, #b8862a)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', fontWeight: 700, fontSize: '24px',
            boxShadow: '0 6px 20px rgba(198,154,60,0.35)',
          }}>L</div>
          <div style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text)', letterSpacing: '-0.02em' }}>Life OS</div>
          <div style={{ fontSize: '13px', color: 'var(--text-2)', marginTop: '5px' }}>
            {mode === 'login' ? t.auth.welcome : t.auth.createAcct}
          </div>
        </div>

        <div className="card" style={{ padding: '28px', boxShadow: '0 8px 32px rgba(160,130,60,0.12)' }}>
          {done ? (
            <div style={{ textAlign: 'center', padding: '12px 0' }}>
              <div style={{ fontSize: '32px', marginBottom: '10px' }}>📬</div>
              <div style={{ fontWeight: 600, fontSize: '15px', color: 'var(--text)', marginBottom: '6px' }}>{t.auth.checkEmail}</div>
              <div style={{ fontSize: '13px', color: 'var(--text-2)' }}>{t.auth.checkEmailD}</div>
            </div>
          ) : (
            <>
              {/* Toggle */}
              <div style={{ display: 'flex', background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: '8px', padding: '3px', marginBottom: '22px' }}>
                {(['login', 'register'] as const).map(m => (
                  <button key={m} onClick={() => { setMode(m); setError(null); setConfirm('') }}
                    style={{
                      flex: 1, padding: '7px', borderRadius: '6px', border: 'none', cursor: 'pointer',
                      fontSize: '13px', fontWeight: 600, fontFamily: 'inherit', transition: 'all 0.12s',
                      background: mode === m ? 'var(--surface)' : 'transparent',
                      color: mode === m ? 'var(--accent-text)' : 'var(--text-3)',
                      boxShadow: mode === m ? 'var(--shadow-sm)' : 'none',
                    }}>
                    {m === 'login' ? t.auth.signin : t.auth.signup}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-2)', display: 'block', marginBottom: '6px' }}>{t.auth.email}</label>
                  <input type="email" value={email} onChange={e => setEmail(e.target.value)} required className="input" placeholder="you@example.com" />
                </div>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-2)', display: 'block', marginBottom: '6px' }}>{t.auth.password}</label>
                  <input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} className="input" placeholder="••••••••" />
                </div>

                {mode === 'register' && (
                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-2)', display: 'block', marginBottom: '6px' }}>{t.auth.confirm}</label>
                    <input type="password" value={confirm} onChange={e => setConfirm(e.target.value)} required minLength={6} className="input" placeholder="••••••••"
                      style={{ borderColor: confirm && confirm !== password ? 'var(--red)' : undefined }} />
                    {confirm && confirm !== password && <div style={{ fontSize: '12px', color: 'var(--red)', marginTop: '5px' }}>{t.auth.noMatch}</div>}
                    {confirm && confirm === password && <div style={{ fontSize: '12px', color: 'var(--green)', marginTop: '5px' }}>{t.auth.match}</div>}
                  </div>
                )}

                {error && (
                  <div style={{ fontSize: '12px', color: 'var(--red)', background: 'var(--red-bg)', border: '1px solid var(--red-bd)', borderRadius: '8px', padding: '9px 11px' }}>{error}</div>
                )}

                <button type="submit" disabled={loading} className="btn btn-primary" style={{ padding: '11px', marginTop: '2px', opacity: loading ? 0.7 : 1 }}>
                  {loading ? '…' : mode === 'login' ? t.auth.signin : t.auth.createBtn}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
