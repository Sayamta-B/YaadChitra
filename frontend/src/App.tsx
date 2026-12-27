import { Navigate, Route, Routes } from 'react-router'
import LandingPage from './pages/landing/LandingPage'
import LoginPage from './pages/auth/LoginPage'
import RegisterPage from './pages/auth/RegisterPage'
import OrganizerPage from './pages/organizer/OrganizerPage'
import OrganizerEventPage from './pages/organizer/OrganizerEventPage'
import GuestEventPage from './pages/guest/GuestEventPage'
import GuestJoinPage from './pages/guest/GuestJoinPage'
import ProtectedRoute from './routes/ProtectedRoute'

function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route
        path="/organizer"
        element={
          <ProtectedRoute>
            <OrganizerPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/organizer/events/:publicId"
        element={
          <ProtectedRoute>
            <OrganizerEventPage />
          </ProtectedRoute>
        }
      />
      <Route path="/join" element={<GuestJoinPage />} />
      <Route path="/e/:publicId" element={<GuestEventPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
