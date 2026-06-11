import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { supabase } from './lib/supabase'
import { useStore } from './store/useStore'
import NavBar from './components/NavBar'
import QuickAddButton from './components/QuickAddButton'
import FocusMode from './components/FocusMode'
import Auth from './pages/Auth'
import OperationRoom from './pages/OperationRoom'
import Goals from './pages/Goals'
import Habits from './pages/Habits'

function LoadingScreen() {
  return (
    <div style={{
      minHeight: '100vh', background: '#f5f1e8',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: "'Inter', system-ui, sans-serif",
    }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{
          width: '40px', height: '40px', margin: '0 auto 16px', borderRadius: '11px',
          background: 'linear-gradient(135deg, #d9b35a, #b8862a)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: '#fff', fontWeight: 700, fontSize: '20px',
          boxShadow: '0 4px 14px rgba(198,154,60,0.4)',
        }}>L</div>
        <div style={{ fontSize: '13px', color: '#9ca3af', fontWeight: 500 }}>Loading Life OS…</div>
      </div>
    </div>
  )
}

export default function App() {
  const [authReady, setAuthReady] = useState(false)
  const [loggedIn,  setLoggedIn]  = useState(false)
  const loadFromDb = useStore(s => s.loadFromDb)
  const isLoading  = useStore(s => s.isLoading)

  useEffect(() => {
    // onAuthStateChange fires immediately with INITIAL_SESSION — no need for getSession()
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setLoggedIn(!!session)
      setAuthReady(true)
      if (session) {
        loadFromDb()
      } else {
        useStore.setState({ isLoading: false })
      }
    })
    return () => subscription.unsubscribe()
  }, [])

  if (!authReady || isLoading) return <LoadingScreen />
  if (!loggedIn) return <Auth />

  return (
    <BrowserRouter>
      <div style={{ display: 'flex', height: '100vh', background: 'var(--bg)', overflow: 'hidden' }}>
        <NavBar />
        <main style={{ flex: 1, overflowY: 'auto' }}>
          <Routes>
            <Route path="/"       element={<OperationRoom />} />
            <Route path="/goals"  element={<Goals />} />
            <Route path="/habits" element={<Habits />} />
          </Routes>
        </main>
        <QuickAddButton />
        <FocusMode />
      </div>
    </BrowserRouter>
  )
}
