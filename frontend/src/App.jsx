import { useState, useEffect, lazy, Suspense } from 'react'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import Sidebar from './components/Sidebar'
import TopNav from './components/TopNav'
import BottomNav from './components/BottomNav'
import LoginPage from './components/LoginPage'
import RegisterPage from './components/RegisterPage'
import AuthCallback from './components/AuthCallback'
import InsightsPage from './components/InsightsPage'
import TimelinePage from './components/TimelinePage'
import SettingsPage from './components/SettingsPage'
import ErrorBoundary from './components/ErrorBoundary'
import AnimatedBackground from './components/AnimatedBackground'
import QuickActions from './components/QuickActions'
import FocusMode from './components/FocusMode'
import { registerServiceWorker, requestNotificationPermission } from './services/notificationService'
import { AnimatePresence, motion } from 'framer-motion'
import './styles/index.css'

// Lazy load heavy components
const Dashboard = lazy(() => import('./components/Dashboard'))
const ChatZone = lazy(() => import('./components/ChatZone'))
const PersonalSpace = lazy(() => import('./components/PersonalSpace'))
const CompanionHub = lazy(() => import('./components/CompanionHub'))
const CompanionZone = lazy(() => import('./components/CompanionZone'))
const TaskView = lazy(() => import('./components/TaskView'))
const AIInsight = lazy(() => import('./components/AIInsight'))
const QuickInput = lazy(() => import('./components/QuickInput'))
const ProfilePage = lazy(() => import('./components/ProfilePage'))
const HelpPage = lazy(() => import('./components/HelpPage'))

// Loading fallback component
function PageLoader() {
  return (
    <div className="page-loader">
      <div className="loader-spinner"></div>
    </div>
  )
}

function AppContent() {
  const { isAuthenticated, isLoading, user, getAuthHeader } = useAuth()
  const [authView, setAuthView] = useState('login')
  const [activeView, setActiveView] = useState('dashboard')
  const [selectedCompanion, setSelectedCompanion] = useState(null)
  const [sidebarOpen, setSidebarOpen] = useState(window.innerWidth > 768)
  const [showQuickAdd, setShowQuickAdd] = useState(false)
  const [showQuickActions, setShowQuickActions] = useState(false)
  const [showFocusMode, setShowFocusMode] = useState(false)
  const [userData, setUserData] = useState({
    categories: [],
    memories: [],
    patterns: {},
    todayMood: null
  })
  const [aiSuggestion, setAiSuggestion] = useState(null)
  const [isApiLoading, setIsApiLoading] = useState(false)

  // Check if on auth callback route
  const isAuthCallback = window.location.pathname === '/auth/callback'

  // Register service worker and request notification permissions on mount
  useEffect(() => {
    const initPWA = async () => {
      try {
        await registerServiceWorker()
        // Request notification permission after a brief delay (better UX)
        setTimeout(() => {
          requestNotificationPermission()
        }, 3000)
      } catch (error) {
        console.log('PWA initialization skipped:', error.message)
      }
    }
    initPWA()
  }, [])

  const fetchUserData = async () => {
    try {
      const headers = getAuthHeader()
      const [categoriesRes, memoriesRes] = await Promise.all([
        fetch('/api/memory/categories', { headers }),
        fetch('/api/memory/recent?limit=50', { headers })
      ])
      
      let categoriesData = { success: false, categories: [] }
      let memoriesData = { success: false, memories: [] }
      
      try {
        if (categoriesRes.ok) {
          const text = await categoriesRes.text()
          if (text) categoriesData = JSON.parse(text)
        }
      } catch (e) {
        console.error('Failed to parse categories:', e)
      }
      
      try {
        if (memoriesRes.ok) {
          const text = await memoriesRes.text()
          if (text) memoriesData = JSON.parse(text)
        }
      } catch (e) {
        console.error('Failed to parse memories:', e)
      }
      
      setUserData(prev => ({
        ...prev,
        categories: categoriesData.success ? categoriesData.categories : [],
        memories: memoriesData.success ? memoriesData.memories : []
      }))
    } catch (error) {
      console.error('Failed to fetch user data:', error)
    }
  }

  useEffect(() => {
    if (isAuthenticated) {
      fetchUserData()
    }
  }, [isAuthenticated])

  const handleUserInput = async (message) => {
    setIsApiLoading(true)
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...getAuthHeader()
        },
        body: JSON.stringify({ message, userId: user?.id })
      })
      
      const data = await response.json()
      setAiSuggestion({
        message: data.recommendation,
        context: data.context,
        timestamp: new Date()
      })
      
      // Refresh data after new input
      fetchUserData()
    } catch (error) {
      console.error('Failed to get AI response:', error)
      setAiSuggestion({
        message: "I'm having a moment — let me think about that again.",
        error: true,
        timestamp: new Date()
      })
    } finally {
      setIsApiLoading(false)
    }
  }

  // Show loading while checking auth
  if (isLoading) {
    return (
      <div className="app-loading">
        <motion.div 
          className="loading-brand"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
        >
          <span className="loading-icon">✨</span>
          <span className="loading-text">Lumana</span>
        </motion.div>
        <div className="spinner"></div>
      </div>
    )
  }

  // Handle OAuth callback
  if (isAuthCallback) {
    return <AuthCallback />
  }

  // Show auth pages if not logged in
  if (!isAuthenticated) {
    return authView === 'login' ? (
      <LoginPage onSwitchToRegister={() => setAuthView('register')} />
    ) : (
      <RegisterPage onSwitchToLogin={() => setAuthView('login')} />
    )
  }

  const handleToggleSidebar = () => {
    setSidebarOpen(!sidebarOpen)
  }

  const handleQuickAdd = () => {
    setShowQuickAdd(true)
  }

  const handleQuickAction = async (action) => {
    // Handle quick action from QuickActions component
    if (action.type === 'focus') {
      setShowFocusMode(true)
      setShowQuickActions(false)
    } else {
      await handleUserInput(action.message || action.type)
    }
  }

  // Main app
  return (
    <div className={`app ${sidebarOpen ? 'sidebar-open' : 'sidebar-collapsed'}`}>
      <TopNav 
        onMenuToggle={handleToggleSidebar}
        onQuickAdd={handleQuickAdd}
        onQuickActions={() => setShowQuickActions(true)}
        onFocusMode={() => setShowFocusMode(true)}
        user={user}
        activeView={activeView}
        setActiveView={setActiveView}
      />
      
      <Sidebar 
        activeView={activeView} 
        setActiveView={(view) => {
          setActiveView(view)
          setSelectedCompanion(null)
        }} 
        userData={userData}
        isOpen={sidebarOpen}
        onToggle={handleToggleSidebar}
      />
      
      <main className="main-content">
        <Suspense fallback={<PageLoader />}>
          {activeView === 'dashboard' && (
            <header className="main-header">
              <div className="greeting">
                <h1>Hey {user?.displayName?.split(' ')[0] || 'there'} ✨</h1>
                <p className="subtitle">Your AI companions are ready to help</p>
              </div>
              <QuickInput onSubmit={handleUserInput} isLoading={isApiLoading} />
            </header>
          )}

          <AnimatePresence mode="wait">
            {aiSuggestion && activeView === 'dashboard' && (
              <AIInsight 
                suggestion={aiSuggestion} 
                onDismiss={() => setAiSuggestion(null)} 
              />
            )}
          </AnimatePresence>

          {activeView === 'chat' ? (
            <ChatZone onNavigate={setActiveView} />
          ) : activeView === 'personal' ? (
            <PersonalSpace />
          ) : activeView === 'companions' ? (
            selectedCompanion ? (
              <CompanionZone 
                domain={selectedCompanion} 
                onBack={() => setSelectedCompanion(null)} 
              />
            ) : (
              <CompanionHub onSelectCompanion={setSelectedCompanion} />
            )
          ) : activeView === 'tasks' ? (
            <TaskView />
          ) : activeView === 'insights' ? (
            <InsightsPage />
          ) : activeView === 'calendar' ? (
            <TimelinePage />
          ) : activeView === 'settings' ? (
            <SettingsPage setActiveView={setActiveView} />
          ) : activeView === 'profile' ? (
            <ProfilePage />
          ) : activeView === 'help' ? (
            <HelpPage />
          ) : (
            <Dashboard 
              userData={userData} 
              activeView={activeView}
              onRefresh={fetchUserData}
            />
          )}
        </Suspense>
      </main>

      <BottomNav 
        activeView={activeView} 
        setActiveView={(view) => {
          setActiveView(view)
          setSelectedCompanion(null)
        }} 
      />

      {/* Quick Add Modal */}
      <AnimatePresence>
        {showQuickAdd && (
          <motion.div 
            className="modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowQuickAdd(false)}
          >
            <motion.div 
              className="quick-add-modal"
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
            >
              <h3>Quick Add</h3>
              <QuickInput 
                onSubmit={(input) => {
                  handleUserInput(input)
                  setShowQuickAdd(false)
                }} 
                isLoading={isApiLoading} 
                autoFocus
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quick Actions Panel */}
      <QuickActions 
        isOpen={showQuickActions}
        onClose={() => setShowQuickActions(false)}
        onActionComplete={handleQuickAction}
      />

      {/* Focus Mode Overlay */}
      <FocusMode 
        isActive={showFocusMode}
        onClose={() => setShowFocusMode(false)}
      />
    </div>
  )
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <AnimatedBackground />
          <AppContent />
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  )
}

export default App
