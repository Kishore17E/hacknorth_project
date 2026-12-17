import { lazy, Suspense, type ReactNode } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { ErrorBoundary } from './components/common/ErrorBoundary'
import { AdminLayout } from './components/layout/AdminLayout'
import { PublicLayout } from './components/layout/PublicLayout'
import { Skeleton } from './components/ui/States'
import { ConfirmProvider } from './context/ConfirmContext'
import { PetitionsProvider } from './context/PetitionsContext'
import { SettingsProvider } from './context/SettingsContext'
import { ToastProvider } from './context/ToastContext'

const Landing = lazy(() => import('./pages/public/Landing'))
const SubmitPetition = lazy(() => import('./pages/public/SubmitPetition'))
const TrackPetition = lazy(() => import('./pages/public/TrackPetition'))
const Dashboard = lazy(() => import('./pages/admin/Dashboard'))
const Petitions = lazy(() => import('./pages/admin/Petitions'))
const PetitionDetail = lazy(() => import('./pages/admin/PetitionDetail'))
const IntelligenceMap = lazy(() => import('./pages/admin/IntelligenceMap'))
const Analytics = lazy(() => import('./pages/admin/Analytics'))
const Recommendations = lazy(() => import('./pages/admin/Recommendations'))
const SettingsPage = lazy(() => import('./pages/admin/SettingsPage'))
const NotFound = lazy(() => import('./pages/NotFound'))

const Fallback = () => (
  <div className="mx-auto max-w-6xl space-y-4 p-6">
    <Skeleton className="h-8 w-64" />
    <Skeleton className="h-40 w-full" />
  </div>
)
const S = ({ children }: { children: ReactNode }) => <Suspense fallback={<Fallback />}>{children}</Suspense>

export default function App() {
  return (
    <ErrorBoundary>
      <SettingsProvider>
        <ToastProvider>
          <ConfirmProvider>
            <PetitionsProvider>
              <BrowserRouter>
                <Routes>
                  <Route element={<PublicLayout />}>
                    <Route index element={<S><Landing /></S>} />
                    <Route path="submit" element={<S><SubmitPetition /></S>} />
                    <Route path="track" element={<S><TrackPetition /></S>} />
                    <Route path="track/:ref" element={<S><TrackPetition /></S>} />
                    <Route path="*" element={<S><NotFound /></S>} />
                  </Route>
                  <Route path="admin" element={<AdminLayout />}>
                    <Route index element={<S><Dashboard /></S>} />
                    <Route path="petitions" element={<S><Petitions /></S>} />
                    <Route path="petitions/:ref" element={<S><PetitionDetail /></S>} />
                    <Route path="map" element={<S><IntelligenceMap /></S>} />
                    <Route path="analytics" element={<S><Analytics /></S>} />
                    <Route path="recommendations" element={<S><Recommendations /></S>} />
                    <Route path="settings" element={<S><SettingsPage /></S>} />
                  </Route>
                </Routes>
              </BrowserRouter>
            </PetitionsProvider>
          </ConfirmProvider>
        </ToastProvider>
      </SettingsProvider>
    </ErrorBoundary>
  )
}
