import { useContext } from 'react'
import { UserPlanContext } from './UserPlanContext'

export function useUserPlan() {
  return useContext(UserPlanContext)
}
