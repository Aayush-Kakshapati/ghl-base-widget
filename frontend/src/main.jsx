import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import 'primereact/resources/themes/lara-light-cyan/theme.css'
import 'primereact/resources/primereact.min.css'
import App from './App.jsx'
import { ToastProvider } from './providers/toast/Toast.jsx'
import { SSOProvider } from './providers/sso/SSOProvider.jsx'
import { UserPlanProvider } from './providers/userPlan/UserPlanProvider.jsx'

import Logrocket from './utils/logrocket';
import CrispUtils from './utils/crisp';
Logrocket.init();
CrispUtils.init();

// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 3, // 3 minutes
      gcTime: 1000 * 60 * 6, // 6 minutes (cacheTime renamed to gcTime in v5)
      retry: false, // disable auto-retries globally
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: false,
    },
  },
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <SSOProvider>
          <UserPlanProvider>
            <ToastProvider>
              <App />
            </ToastProvider>
          </UserPlanProvider>
        </SSOProvider>
      </BrowserRouter>

      {import.meta.env.DEV && (
        <ReactQueryDevtools initialIsOpen={false} />
      )}
      
    </QueryClientProvider>
  </StrictMode>,
)
