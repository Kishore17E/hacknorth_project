import { lazy, Suspense, type ReactNode } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { ErrorBoundary } from './components/common/ErrorBoundary'
import { ThemeApplier } from './components/common/ThemeApplier'
import { AstryxLinks, AstryxTheme } from './components/common/AstryxRoot'
import { AdminLayout } from './components/layout/AdminLayout'
import { PublicLayout } from './components/layout/PublicLayout'
import { Skeleton } from './components/ui/States'
import { TourProvider } from './components/tour/DemoTour'
import { ConfirmProvider } from './context/ConfirmContext'
import { PetitionsProvider } from './context/PetitionsContext'
import { SettingsProvider } from './context/SettingsContext'
import { ToastProvider } from './context/ToastContext'
import { WorkspaceProvider } from './context/WorkspaceContext'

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
const DemoLogin = lazy(() => import('./pages/public/DemoLogin'))
const HelpCentre = lazy(() => import('./pages/public/HelpCentre'))
const EvidenceCentre = lazy(() => import('./pages/admin/EvidenceCentre'))
const Departments = lazy(() => import('./pages/admin/Departments'))
const Emergency = lazy(() => import('./pages/admin/Emergency'))
const PendingQueue = lazy(() => import('./pages/admin/PendingQueue'))
const History = lazy(() => import('./pages/admin/History'))
const Escalations = lazy(() => import('./pages/admin/Escalations'))
const WeeklyBrief = lazy(() => import('./pages/admin/WeeklyBrief'))
const Transparency = lazy(() => import('./pages/public/Transparency'))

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
       <AstryxTheme>
        <ToastProvider>
          <ConfirmProvider>
            <PetitionsProvider>
             <WorkspaceProvider>
              <BrowserRouter>
                <ThemeApplier />
                <AstryxLinks>
                <TourProvider>
                <Routes>
                  <Route element={<PublicLayout />}>
                    <Route index element={<S><Landing /></S>} />
                    <Route path="submit" element={<S><SubmitPetition /></S>} />
                    <Route path="track" element={<S><TrackPetition /></S>} />
                    <Route path="track/:ref" element={<S><TrackPetition /></S>} />
                    <Route path="login" element={<S><DemoLogin /></S>} />
                    <Route path="help" element={<S><HelpCentre /></S>} />
                    <Route path="transparency" element={<S><Transparency /></S>} />
                    <Route path="*" element={<S><NotFound /></S>} />
                  </Route>
                  <Route path="admin" element={<AdminLayout />}>
                    <Route index element={<S><Dashboard /></S>} />
                    <Route path="emergency" element={<S><Emergency /></S>} />
                    <Route path="pending" element={<S><PendingQueue /></S>} />
                    <Route path="escalations" element={<S><Escalations /></S>} />
                    <Route path="brief" element={<S><WeeklyBrief /></S>} />
                    <Route path="history" element={<S><History /></S>} />
                    <Route path="petitions" element={<S><Petitions /></S>} />
                    <Route path="petitions/:ref" element={<S><PetitionDetail /></S>} />
                    <Route path="map" element={<S><IntelligenceMap /></S>} />
                    <Route path="evidence" element={<S><EvidenceCentre /></S>} />
                    <Route path="departments" element={<S><Departments /></S>} />
                    <Route path="departments/:dept" element={<S><Departments /></S>} />
                    <Route path="analytics" element={<S><Analytics /></S>} />
                    <Route path="recommendations" element={<S><Recommendations /></S>} />
                    <Route path="settings" element={<S><SettingsPage /></S>} />
                  </Route>
                </Routes>
                </TourProvider>
                </AstryxLinks>
              </BrowserRouter>
             </WorkspaceProvider>
            </PetitionsProvider>
          </ConfirmProvider>
        </ToastProvider>
       </AstryxTheme>
      </SettingsProvider>
    </ErrorBoundary>
  )
}
