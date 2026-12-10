import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { SSOContext } from './SSOContext'
import { apiService } from '../../services/api'
import { useNavigate } from 'react-router-dom'
import Logrocket from '../../utils/logrocket'
import CrispUtils from '../../utils/crisp'

async function requestUserKey() {
  return await new Promise((resolve) => {
    function onMessage(event) {
      const data = event?.data
      if (data && data.message === 'REQUEST_USER_DATA_RESPONSE') {
        window.removeEventListener('message', onMessage)
        resolve(data.payload)
      }
    }
    window.addEventListener('message', onMessage)
    window.parent.postMessage({ message: 'REQUEST_USER_DATA' }, '*')
  })
}


export function SSOProvider({ children }) {
  const [sso, setSso] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [hasNavigatedToSettings, setHasNavigatedToSettings] = useState(false)
  const [error, setError] = useState(null)
  const mountedRef = useRef(true)
  const hasLoggedRef = useRef(false)
  const navigate = useNavigate()

  const run = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const key = await requestUserKey()
      const data = await apiService.processSSOKey(key, hasLoggedRef)
      if (mountedRef.current) {
        if (!data?.location_name) {
          setError(new Error('Unable to process location information'))
        } else {
          setSso(data)
        }
      }
    } catch (err) {
      if (mountedRef.current) setError(err instanceof Error ? err : new Error('SSO failed'))
    } finally {
      if (mountedRef.current) setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    mountedRef.current = true
    run()
    return () => {
      mountedRef.current = false
    }
  }, [run])

  // Set LogRocket and Crisp data when the SSO data is loaded
  useEffect(() => {
    if (sso?.location_id) {
      CrispUtils.addCrispData(sso?.location_id, sso?.email, sso?.location_name, sso?.plan);
      Logrocket.addLogData(sso?.location_id, sso?.email, sso?.location_name, sso?.plan);
    }
  }, [sso])

  // Navigate to settings if the user has not setup their account
  useEffect(() => {
    if (sso) {
      if (!sso?.has_setup_done && !hasNavigatedToSettings) {
        // navigate('/settings')
        setHasNavigatedToSettings(true)
      }
    }
  }, [sso, navigate, hasNavigatedToSettings])

  const refresh = useCallback(async () => {
    mountedRef.current = true
    run()
    return () => {
      mountedRef.current = false
    }
  }, [run])

  // Check whether the current location's plan has a feature enabled.
  const hasFeature = useCallback(
    (key) => Boolean(sso?.features?.[key]?.enabled),
    [sso]
  )

  // Get the numeric limit of an enabled feature (null = unlimited / disabled).
  const featureLimit = useCallback(
    (key) => sso?.features?.[key]?.limit ?? null,
    [sso]
  )

  const value = useMemo(() => ({
    sso,
    isLoading,
    error,
    refresh,
    hasFeature,
    featureLimit,
  }), [sso, isLoading, error, refresh, hasFeature, featureLimit])

  return (
    <SSOContext.Provider value={value}>
      {children}
    </SSOContext.Provider>
  )
}


