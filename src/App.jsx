import React, { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { useAuthStore } from './store/authStore'
import { runAutoBackupRoutine } from './lib/backupService'
import SplashScreen from './components/SplashScreen'
import Layout from './components/Layout'
// Route-level code splitting: first load only downloads the shell and
// the page being opened, instead of every report/settings page.
const LoginPage = lazy(() => import('./pages/LoginPage'))
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const AllMembersPage = lazy(() => import('./pages/AllMembersPage'))
const VOListPage = lazy(() => import('./pages/VOListPage'))
const VODetailPage = lazy(() => import('./pages/VODetailPage'))
const DueReportPage = lazy(() => import('./pages/DueReportPage'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))
const TodayKistiPage = lazy(() => import('./pages/TodayKistiPage'))
const TomorrowKistiPage = lazy(() => import('./pages/TomorrowKistiPage'))
const CollectionsPage = lazy(() => import('./pages/CollectionsPage'))
const TotalDueAmountPage = lazy(() => import('./pages/TotalDueAmountPage'))
const NewLoanPage = lazy(() => import('./pages/NewLoanPage'))
const BookCollectionPage = lazy(() => import('./pages/BookCollectionPage'))
const NotesPage = lazy(() => import('./pages/NotesPage'))
const UnwrittenKhataPage = lazy(() => import('./pages/UnwrittenKhataPage'))
const LatePayersPage = lazy(() => import('./pages/LatePayersPage'))
const NextWeekKistiPage = lazy(() => import('./pages/NextWeekKistiPage'))
const FirstKistiPage = lazy(() => import('./pages/FirstKistiPage'))
const SecondKistiPage = lazy(() => import('./pages/SecondKistiPage'))
const CurrentYearKistiPage = lazy(() => import('./pages/CurrentYearKistiPage'))
const LastKistiPage = lazy(() => import('./pages/LastKistiPage'))

const PageLoading = () => (
  <div className="min-h-[40vh] flex items-center justify-center" role="status" aria-live="polite">
    <div className="flex flex-col items-center gap-3">
      <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full spinner" />
      <p className="text-slate-500 text-sm" style={{ fontFamily: "'Hind Siliguri', sans-serif" }}>
        পেজ লোড হচ্ছে...
      </p>
    </div>
  </div>
)

// Protected Route wrapper
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuthStore()
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full spinner" />
          <p className="text-slate-500 text-sm" style={{ fontFamily: "'Hind Siliguri', sans-serif" }}>
            লোড হচ্ছে...
          </p>
        </div>
      </div>
    )
  }
  if (!user) return <Navigate to="/login" replace />
  return children
}

// Public Route (redirect if logged in)
const PublicRoute = ({ children }) => {
  const { user, loading } = useAuthStore()
  if (loading) return null
  if (user) return <Navigate to="/dashboard" replace />
  return children
}

const App = () => {
  const { initialize } = useAuthStore()
  const [showSplash, setShowSplash] = useState(true)
  const autoBackupStartedForRef = useRef(null)

  useEffect(() => {
    // Session/auth initialize শেষ হওয়ার পরেই auto-backup যাচাই —
    // আগে user check করলে session load না হওয়ায় user null থাকত,
    // ফলে daily backup কখনোই শুরু হতো না (race condition)।
    // backups bucket শুধু admin-এর (ধাপ ১), তাই auto-backupও শুধু admin login-এ
    const maybeRunAutoBackup = ({ user, role }) => {
      if (user && role === 'admin' && autoBackupStartedForRef.current !== user.id) {
        autoBackupStartedForRef.current = user.id
        runAutoBackupRoutine()
      }
    }
    // পরে login হলেও (session ছাড়া অ্যাপ খুললে) auto-backup চলবে
    const unsubscribe = useAuthStore.subscribe((state) => maybeRunAutoBackup(state))
    const start = async () => {
      await initialize()
      maybeRunAutoBackup(useAuthStore.getState())
    }
    start()
    return unsubscribe
  }, [initialize])

  return (
    <BrowserRouter>
      {/* Splash Screen */}
      {showSplash && (
        <SplashScreen onFinish={() => setShowSplash(false)} />
      )}

      {/* Toaster */}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            fontFamily: "'Hind Siliguri', 'Noto Sans Bengali', sans-serif",
            fontSize: '14px',
            borderRadius: '12px',
            boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
          },
          success: {
            style: {
              background: '#f0fdf4',
              color: '#15803d',
              border: '1px solid #86efac',
            },
            iconTheme: { primary: '#22c55e', secondary: '#fff' },
          },
          error: {
            style: {
              background: '#fef2f2',
              color: '#991b1b',
              border: '1px solid #fca5a5',
            },
            iconTheme: { primary: '#ef4444', secondary: '#fff' },
          },
        }}
      />

      {/* Routes load underneath the short splash overlay. */}
      <Suspense fallback={<PageLoading />}>
        <Routes>
          <Route path="/login" element={
            <PublicRoute>
              <LoginPage />
            </PublicRoute>
          } />

          <Route path="/" element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="members" element={<AllMembersPage />} />
            <Route path="vo-list" element={<VOListPage />} />
            <Route path="vo/:voNumber" element={<VODetailPage />} />
            <Route path="due-report" element={<DueReportPage />} />
            <Route path="today-kisti" element={<TodayKistiPage />} />
            <Route path="tomorrow-kisti" element={<TomorrowKistiPage />} />
            <Route path="next-week-kisti" element={<NextWeekKistiPage />} />
            <Route path="collections" element={<CollectionsPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="total-due-amount" element={<TotalDueAmountPage />} />
            <Route path="new-loan" element={<NewLoanPage />} />
            <Route path="book-collection" element={<BookCollectionPage />} />
            <Route path="notes" element={<NotesPage />} />
            <Route path="unwritten-khata" element={<UnwrittenKhataPage />} />
            <Route path="late-payers" element={<LatePayersPage />} />
            <Route path="first-kisti" element={<FirstKistiPage />} />
            <Route path="second-kisti" element={<SecondKistiPage />} />
            <Route path="kisti-current-year" element={<CurrentYearKistiPage />} />
            {/* পুরোনো route: bookmark/লিংক যেন ভেঙে না যায় */}
            <Route path="kisti-2026" element={<Navigate to="/kisti-current-year" replace />} />
            <Route path="last-kisti" element={<LastKistiPage />} />
          </Route>

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}

export default App
