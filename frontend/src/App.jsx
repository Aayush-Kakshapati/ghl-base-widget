import { Suspense } from 'react'
import MainLayout from './layouts/MainLayout'
import { ROUTES } from './Routes'
import { Routes, Route } from 'react-router-dom'
import Loader from './components/common/Loader'

function App() {
  return (
    <MainLayout>
      <Suspense fallback={<Loader />}>
        <Routes>
          {ROUTES.map((route) => (
            <Route
              key={route.path}
              path={route.path}
              element={<route.component />}
            />
          ))}
        </Routes>
      </Suspense>
    </MainLayout>
  )
}

export default App
