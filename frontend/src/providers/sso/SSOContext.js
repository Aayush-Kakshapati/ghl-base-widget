import { createContext } from 'react'

export const SSOContext = createContext({
  sso: null,
  isLoading: true,
  error: null,
  refresh: async () => {},
})


