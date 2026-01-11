import { motion, AnimatePresence } from 'framer-motion'
import { 
  LayoutDashboard, 
  BookOpen, 
  Heart, 
  Briefcase, 
  Sparkles,
  TrendingUp,
  Calendar,
  Settings,
  Moon,
  Sun,
  MessageCircle,
  Target,
  Users,
  CheckSquare,
  Brain,
  Dumbbell,
  LogOut,
  X
} from 'lucide-react'
import AccountSwitcher from './AccountSwitcher'
import { useAuth } from '../context/AuthContext'
import './Sidebar.css'

const NAV_ITEMS = [
  { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { id: 'companions', icon: Brain, label: 'AI Companions', color: 'var(--accent-primary)', highlight: true },
  { id: 'tasks', icon: CheckSquare, label: 'Tasks', color: '#f59e0b' },
  { id: 'chat', icon: MessageCircle, label: 'Quick Chat', color: '#10b981' },
  { id: 'personal', icon: Target, label: 'Personal Space', color: '#8b5cf6' },
]

const CATEGORY_ITEMS = [
  { id: 'study', icon: BookOpen, label: 'Study', color: 'var(--color-study)' },
  { id: 'health', icon: Heart, label: 'Health', color: 'var(--color-health)' },
  { id: 'work', icon: Briefcase, label: 'Work', color: 'var(--color-work)' },
  { id: 'life', icon: Sparkles, label: 'Life', color: 'var(--color-life)' },
]

const TOOLS_ITEMS = [
  { id: 'insights', icon: TrendingUp, label: 'Insights', color: '#10b981' },
  { id: 'calendar', icon: Calendar, label: 'Timeline', color: '#3b82f6' },
  { id: 'settings', icon: Settings, label: 'Settings' },
]

function Sidebar({ activeView, setActiveView, userData, isOpen = true, onToggle }) {
  const { isAuthenticated } = useAuth()
  
  const getCategoryCount = (category) => {
    return userData.categories
      .filter(c => c.category === category.toUpperCase())
      .reduce((sum, c) => sum + c.count, 0)
  }

  const handleNavClick = (id) => {
    setActiveView(id)
    // Close sidebar on mobile after navigation
    if (window.innerWidth <= 768 && onToggle) {
      onToggle()
    }
  }

  return (
    <>
      {/* Mobile overlay */}
      <AnimatePresence>
        {isOpen && window.innerWidth <= 768 && (
          <motion.div 
            className="sidebar-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onToggle}
          />
        )}
      </AnimatePresence>

      <aside className={`sidebar ${isOpen ? 'open' : 'collapsed'}`}>
        <div className="sidebar-close-mobile" onClick={onToggle}>
          <X size={20} />
        </div>

        {isAuthenticated && (
          <div className="sidebar-account">
            <AccountSwitcher />
          </div>
        )}

        <nav className="sidebar-nav">
          <div className="nav-section">
            <span className="nav-label">Main</span>
            {NAV_ITEMS.map(item => (
              <motion.button
                key={item.id}
                className={`nav-item ${activeView === item.id ? 'active' : ''} ${item.highlight ? 'highlight' : ''}`}
                onClick={() => handleNavClick(item.id)}
                whileHover={{ x: 4 }}
                whileTap={{ scale: 0.98 }}
              >
                <item.icon 
                  size={20} 
                  style={{ color: item.color || 'currentColor' }}
                />
                <span className="nav-item-label">{item.label}</span>
              </motion.button>
            ))}
          </div>

          <div className="nav-section">
            <span className="nav-label">Categories</span>
            {CATEGORY_ITEMS.map(item => (
              <motion.button
                key={item.id}
                className={`nav-item ${activeView === item.id ? 'active' : ''}`}
                onClick={() => handleNavClick(item.id)}
                whileHover={{ x: 4 }}
                whileTap={{ scale: 0.98 }}
              >
                <item.icon 
                  size={20} 
                  style={{ color: item.color || 'currentColor' }}
                />
                <span className="nav-item-label">{item.label}</span>
                <span className="nav-item-count">
                  {getCategoryCount(item.id)}
                </span>
              </motion.button>
            ))}
          </div>

          <div className="nav-section">
            <span className="nav-label">Tools</span>
            {TOOLS_ITEMS.map(item => (
              <motion.button
                key={item.id}
                className={`nav-item ${activeView === item.id ? 'active' : ''}`}
                onClick={() => handleNavClick(item.id)}
                whileHover={{ x: 4 }}
                whileTap={{ scale: 0.98 }}
              >
                <item.icon 
                  size={20} 
                  style={{ color: item.color || 'currentColor' }}
                />
                <span className="nav-item-label">{item.label}</span>
              </motion.button>
            ))}
          </div>
        </nav>

        <div className="sidebar-footer">
          <div className="mood-indicator">
            <Sun size={16} />
            <span>Day Mode</span>
          </div>
        </div>
      </aside>
    </>
  )
}

export default Sidebar
