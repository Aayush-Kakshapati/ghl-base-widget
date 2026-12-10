import { useMemo } from 'react'
import { UserPlanContext } from './UserPlanContext'
import { useGetUserPlanInfoQuery } from '../../hooks/queries'
import { useSSO } from '../sso/useSSO'

export function UserPlanProvider({ children }) {
  const { sso } = useSSO()
  const location_id = sso?.location_id

  const {
    data: userPlan,
    isLoading,
    error,
    refetch,
  } = useGetUserPlanInfoQuery({ location_id })

  const value = useMemo(
    () => ({
      userPlan: userPlan || null,
      isLoading,
      error,
      refetch,
    }),
    [userPlan, isLoading, error, refetch]
  )

  return (
    <UserPlanContext.Provider value={value}>
      {children}
    </UserPlanContext.Provider>
  )
}
