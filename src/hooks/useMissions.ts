import { useStore } from '../store/useStore'

export function useMissions() {
  const missions = useStore(s => s.missions)
  const addMission = useStore(s => s.addMission)
  const completeMission = useStore(s => s.completeMission)
  const failMission = useStore(s => s.failMission)
  const deleteMission = useStore(s => s.deleteMission)

  const activeMissions = missions.filter(m => m.status === 'ACTIVE')
  const criticalMissions = activeMissions.filter(m => m.threatLevel === 'CRITICAL')
  const overdueMissions = activeMissions.filter(m => new Date(m.deadline) < new Date())

  return {
    missions,
    activeMissions,
    criticalMissions,
    overdueMissions,
    addMission,
    completeMission,
    failMission,
    deleteMission,
  }
}
