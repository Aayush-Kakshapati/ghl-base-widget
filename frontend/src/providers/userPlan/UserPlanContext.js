import { createContext } from 'react'

export const UserPlanContext = createContext({
  userPlanInfo: null,
  isLoading: false,
  error: null,
  refetch: async () => {},
})
