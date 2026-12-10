import { useContext } from 'react'
import { SSOContext } from './SSOContext'

export function useSSO() {
  return useContext(SSOContext)
}


