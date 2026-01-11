import { motion } from 'framer-motion'
import { 
  LayoutDashboard, 
  MessageCircle, 
  TrendingUp, 
  User,
  Target,
  Brain,
  CheckSquare,
  Calendar,
  Settings
} from 'lucide-react'
import './BottomNav.css'

const NAV_ITEMS = [
  { id: 'dashboard', icon: LayoutDashboard, label: 'Home' },
  { id: 'tasks', icon: CheckSquare, label: 'Tasks' },
  { id: 'companions', icon: Brain, label: 'AI', isMain: true },
  { id: 'insights', icon: TrendingUp, label: 'Insights' },
  { id: 'settings', icon: Settings, label: 'Settings' },
]

function BottomNav({ activeView, setActiveView }) {
  return (
    <nav className="bottom-nav">
      {NAV_ITEMS.map(item => (
        <motion.button
          key={item.id}
          className={`bottom-nav-item ${activeView === item.id ? 'active' : ''} ${item.isMain ? 'main' : ''}`}
          onClick={() => setActiveView(item.id)}
          whileTap={{ scale: 0.9 }}
        >
          {item.isMain ? (
            <div className="main-btn-wrapper">
              <item.icon size={24} />
            </div>
          ) : (
            <>
              <item.icon size={22} />
              <span>{item.label}</span>
            </>
          )}
        </motion.button>
      ))}
    </nav>
  )
}

export default BottomNav
