import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { ErrorBoundary } from './components/common/ErrorBoundary'
import { AppLayout } from './components/layout/AppLayout'
import ComplaintDetails from './pages/ComplaintDetails'
import Complaints from './pages/Complaints'
import Dashboard from './pages/Dashboard'
import NotFound from './pages/NotFound'
import SubmitComplaint from './pages/SubmitComplaint'

export default function App() {
  return (
    <ErrorBoundary>
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="complaints" element={<Complaints />} />
          <Route path="complaints/:id" element={<ComplaintDetails />} />
          <Route path="submit" element={<SubmitComplaint />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
    </ErrorBoundary>
  )
}
