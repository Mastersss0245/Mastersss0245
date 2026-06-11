import { create } from 'zustand'
import { generateId } from '../lib/helpers'
import { supabase } from '../lib/supabase'

export type ThreatLevel   = 'CRITICAL' | 'MEDIUM' | 'LOW'
export type MissionStatus = 'ACTIVE' | 'SUCCESS' | 'FAILED'

export interface Mission {
  id: string; title: string; threatLevel: ThreatLevel; status: MissionStatus
  deadline: string; goalId?: string; createdAt: string
}
export interface Goal { id: string; title: string; deadline: string; subMissionIds: string[] }
export interface Habit {
  id: string; name: string; icon: string
  streak: number; longestStreak: number; lastCompletedDate: string | null
  completedDates: string[]
}

export interface AppState {
  userId:          string | null
  isLoading:       boolean
  missions:        Mission[]
  goals:           Goal[]
  habits:          Habit[]
  focusMissionId:  string | null

  loadFromDb:        () => Promise<void>
  signOut:           () => Promise<void>
  addMission:        (title: string, threatLevel: ThreatLevel, deadline: string, goalId?: string) => void
  completeMission:   (id: string) => void
  failMission:       (id: string) => void
  deleteMission:     (id: string) => void
  addGoal:           (title: string, deadline: string) => void
  setFocusMission:   (id: string | null) => void
  deleteGoal:        (id: string) => void
  linkMissionToGoal: (missionId: string, goalId: string) => void
  resetStore:        () => void
  toggleHabit:       (id: string) => void
  addHabit:          (name: string, icon: string) => void
  deleteHabit:       (id: string) => void
}

function dateStr(offsetDays = 0) {
  const d = new Date(); d.setDate(d.getDate() + offsetDays); return d.toISOString().slice(0, 10)
}

// ─── Fire-and-forget helper ──────────────────────────────────────────────────
// Supabase resolves (never rejects) with { error } on failure, so we must inspect
// the resolved value — not just catch rejections — or RLS/constraint errors vanish.
function fire(q: PromiseLike<{ error: unknown }>) {
  q.then(
    res => { if (res && res.error) console.error('[DB]', res.error) },
    err => console.error('[DB]', err),
  )
}

// ─── Store ────────────────────────────────────────────────────────────────────
export const useStore = create<AppState>((set, get) => ({
  userId:         null,
  isLoading:      true,
  missions:       [],
  goals:          [],
  habits:         [],
  focusMissionId: null,

  // ── Auth ──────────────────────────────────────────────────────────────────
  loadFromDb: async () => {
    set({ isLoading: true })
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { set({ isLoading: false, userId: null }); return }

    const uid = user.id

    const [
      { data: missionsData },
      { data: goalsData },
      { data: habitsData },
    ] = await Promise.all([
      supabase.from('missions').select('*').eq('user_id', uid).order('created_at'),
      supabase.from('goals').select('*').eq('user_id', uid),
      supabase.from('habits').select('*').eq('user_id', uid),
    ])

    set({
      userId:    uid,
      isLoading: false,
      missions: (missionsData ?? []).map(m => ({
        id: m.id, title: m.title, threatLevel: m.threat_level as ThreatLevel,
        status: m.status as MissionStatus, deadline: m.deadline,
        goalId: m.goal_id ?? undefined, createdAt: m.created_at,
      })),
      goals: (goalsData ?? []).map(g => ({ id: g.id, title: g.title, deadline: g.deadline, subMissionIds: g.sub_mission_ids ?? [] })),
      habits: (habitsData ?? []).map(h => ({
        id: h.id, name: h.name, icon: h.icon,
        streak: h.streak, longestStreak: h.longest_streak, lastCompletedDate: h.last_completed_date,
        completedDates: h.completed_dates ?? [],
      })),
    })
  },

  signOut: async () => {
    await supabase.auth.signOut()
    set({ userId: null, isLoading: false, missions: [], goals: [], habits: [], focusMissionId: null })
  },

  // ── Missions ──────────────────────────────────────────────────────────────
  addMission: (title, threatLevel, deadline, goalId) => {
    const id = generateId(); const createdAt = new Date().toISOString()
    set(s => ({ missions: [...s.missions, { id, title, threatLevel, status: 'ACTIVE', deadline, goalId, createdAt }] }))
    const uid = get().userId; if (!uid) return
    fire(supabase.from('missions').insert({ id, user_id: uid, title, threat_level: threatLevel, status: 'ACTIVE', deadline, goal_id: goalId ?? null, created_at: createdAt }))
  },

  completeMission: (id) => {
    const mission = get().missions.find(m => m.id === id); if (!mission) return
    set(s => ({ missions: s.missions.map(m => m.id === id ? { ...m, status: 'SUCCESS' } : m) }))
    const uid = get().userId; if (!uid) return
    fire(supabase.from('missions').update({ status: 'SUCCESS' }).eq('id', id).eq('user_id', uid))
  },

  failMission: (id) => {
    const m = get().missions.find(m => m.id === id); if (!m) return
    set(s => ({ missions: s.missions.map(m => m.id === id ? { ...m, status: 'FAILED' } : m) }))
    const uid = get().userId; if (!uid) return
    fire(supabase.from('missions').update({ status: 'FAILED' }).eq('id', id).eq('user_id', uid))
  },

  deleteMission: (id) => {
    set(s => ({ missions: s.missions.filter(m => m.id !== id) }))
    const uid = get().userId; if (!uid) return
    fire(supabase.from('missions').delete().eq('id', id).eq('user_id', uid))
  },

  // ── Goals ─────────────────────────────────────────────────────────────────
  addGoal: (title, deadline) => {
    const id = generateId()
    set(s => ({ goals: [...s.goals, { id, title, deadline, subMissionIds: [] }] }))
    const uid = get().userId; if (!uid) return
    fire(supabase.from('goals').insert({ id, user_id: uid, title, deadline, sub_mission_ids: [] }))
  },

  deleteGoal: (id) => {
    set(s => ({
      goals:    s.goals.filter(g => g.id !== id),
      missions: s.missions.map(m => m.goalId === id ? { ...m, goalId: undefined } : m),
    }))
    const uid = get().userId; if (!uid) return
    fire(supabase.from('goals').delete().eq('id', id).eq('user_id', uid))
    fire(supabase.from('missions').update({ goal_id: null }).eq('goal_id', id).eq('user_id', uid))
  },

  linkMissionToGoal: (missionId, goalId) => {
    set(s => ({
      missions: s.missions.map(m => m.id === missionId ? { ...m, goalId } : m),
      goals: s.goals.map(g =>
        g.id === goalId && !g.subMissionIds.includes(missionId)
          ? { ...g, subMissionIds: [...g.subMissionIds, missionId] }
          : g.subMissionIds.includes(missionId) && g.id !== goalId
          ? { ...g, subMissionIds: g.subMissionIds.filter(id => id !== missionId) }
          : g
      ),
    }))
    const uid = get().userId; if (!uid) return
    const newIds = get().goals.find(g => g.id === goalId)?.subMissionIds ?? []
    fire(supabase.from('missions').update({ goal_id: goalId }).eq('id', missionId).eq('user_id', uid))
    fire(supabase.from('goals').update({ sub_mission_ids: newIds }).eq('id', goalId).eq('user_id', uid))
  },

  // ── Focus ─────────────────────────────────────────────────────────────────
  setFocusMission: (id) => set({ focusMissionId: id }),

  // ── Habits ────────────────────────────────────────────────────────────────
  toggleHabit: (id) => {
    const today     = dateStr(0)
    const yesterday = dateStr(-1)
    const habit     = get().habits.find(h => h.id === id); if (!habit) return
    if (habit.completedDates.includes(today)) {
      // Undo today's completion
      const streak         = Math.max(habit.streak - 1, 0)
      const completedDates = habit.completedDates.filter(d => d !== today)
      set(s => ({ habits: s.habits.map(h => h.id === id ? { ...h, lastCompletedDate: yesterday, streak, completedDates } : h) }))
      const uid = get().userId; if (!uid) return
      fire(supabase.from('habits').update({ last_completed_date: yesterday, streak, completed_dates: completedDates }).eq('id', id).eq('user_id', uid))
    } else {
      const newStreak      = habit.lastCompletedDate === yesterday ? habit.streak + 1 : 1
      const longestStreak  = Math.max(newStreak, habit.longestStreak)
      const completedDates = [...habit.completedDates, today]
      set(s => ({ habits: s.habits.map(h => h.id === id ? { ...h, lastCompletedDate: today, streak: newStreak, longestStreak, completedDates } : h) }))
      const uid = get().userId; if (!uid) return
      fire(supabase.from('habits').update({ last_completed_date: today, streak: newStreak, longest_streak: longestStreak, completed_dates: completedDates }).eq('id', id).eq('user_id', uid))
    }
  },

  addHabit: (name, icon) => {
    const id = generateId()
    set(s => ({ habits: [...s.habits, { id, name, icon, streak: 0, longestStreak: 0, lastCompletedDate: null, completedDates: [] }] }))
    const uid = get().userId; if (!uid) return
    fire(supabase.from('habits').insert({ id, user_id: uid, name, icon, streak: 0, longest_streak: 0, last_completed_date: null, completed_dates: [] }))
  },

  deleteHabit: (id) => {
    set(s => ({ habits: s.habits.filter(h => h.id !== id) }))
    const uid = get().userId; if (!uid) return
    fire(supabase.from('habits').delete().eq('id', id).eq('user_id', uid))
  },

  // ── Reset ─────────────────────────────────────────────────────────────────
  resetStore: async () => {
    const uid = get().userId
    set({ missions: [], goals: [], habits: [], focusMissionId: null })
    if (!uid) return
    const tables = ['missions', 'goals', 'habits'] as const
    const results = await Promise.all(tables.map(tbl => supabase.from(tbl).delete().eq('user_id', uid)))
    results.forEach((r, i) => { if (r.error) console.error(`[DB] reset ${tables[i]} failed`, r.error) })
  },
}))
