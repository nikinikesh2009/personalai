import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import OverviewCards from './OverviewCards'
import ActivityChart from './ActivityChart'
import CategoryBreakdown from './CategoryBreakdown'
import RecentActivity from './RecentActivity'
import ProgressRing from './ProgressRing'
import InsightsPanel from './InsightsPanel'
import { Timer, Clock, Flame, BookOpen, Target, Droplet, Smile, Coffee, Pin, ChevronRight } from 'lucide-react'
import './Dashboard.css'

// Widget type icons for pinned widgets
const WIDGET_ICONS = {
  countdown: Timer,
  attendance_tracker: BookOpen,
  habit_tracker: Flame,
  timer: Clock,
  pomodoro: Coffee,
  water_tracker: Droplet,
  mood_tracker: Smile,
  goal_tracker: Target,
  day_counter: Timer,
  exam_countdown: BookOpen
}

// Mini widget renderers for dashboard
function DashboardWidgetMini({ widget }) {
  switch (widget.widget_type) {
    case 'countdown':
    case 'exam_countdown': {
      const target = new Date(widget.config?.targetDate)
      const days = Math.ceil((target - new Date()) / (1000 * 60 * 60 * 24))
      return (
        <div className="dash-widget-content countdown">
          <span className="dash-widget-value">{days}</span>
          <span className="dash-widget-label">days left</span>
        </div>
      )
    }
    case 'attendance_tracker': {
      const attended = widget.data?.attended?.length || 0
      const total = widget.config?.totalClasses || 30
      const pct = Math.round((attended / total) * 100)
      return (
        <div className="dash-widget-content attendance">
          <span className="dash-widget-value">{pct}%</span>
          <span className="dash-widget-label">{attended}/{total} classes</span>
        </div>
      )
    }
    case 'habit_tracker': {
      const streak = widget.data?.currentStreak || 0
      return (
        <div className="dash-widget-content habit">
          <span className="dash-widget-value"><Flame size={16} /> {streak}</span>
          <span className="dash-widget-label">day streak</span>
        </div>
      )
    }
    case 'water_tracker': {
      const count = widget.data?.todayCount || 0
      const goal = widget.config?.dailyGoal || 8
      return (
        <div className="dash-widget-content water">
          <span className="dash-widget-value"><Droplet size={16} /> {count}/{goal}</span>
          <span className="dash-widget-label">glasses today</span>
        </div>
      )
    }
    case 'day_counter': {
      const start = new Date(widget.config?.startDate || widget.created_at)
      const days = Math.floor((new Date() - start) / (1000 * 60 * 60 * 24))
      return (
        <div className="dash-widget-content day-counter">
          <span className="dash-widget-value">{days}</span>
          <span className="dash-widget-label">days</span>
        </div>
      )
    }
    case 'goal_tracker': {
      const current = widget.data?.currentValue || 0
      const target = widget.config?.targetValue || 100
      const pct = Math.round((current / target) * 100)
      return (
        <div className="dash-widget-content goal">
          <span className="dash-widget-value">{pct}%</span>
          <span className="dash-widget-label">{current}/{target}</span>
        </div>
      )
    }
    default:
      return (
        <div className="dash-widget-content">
          <span className="dash-widget-label">{widget.title}</span>
        </div>
      )
  }
}

function Dashboard({ userData, activeView, onRefresh }) {
  const { getAuthHeader, user } = useAuth()
  const [pinnedWidgets, setPinnedWidgets] = useState([])
  const [loadingWidgets, setLoadingWidgets] = useState(true)

  // Fetch pinned widgets
  useEffect(() => {
    const fetchPinnedWidgets = async () => {
      if (!user) return
      try {
        const response = await fetch('/api/widgets', { 
          headers: { ...getAuthHeader() } 
        })
        const data = await response.json()
        if (data.success) {
          setPinnedWidgets(data.widgets.filter(w => w.pinned))
        }
      } catch (err) {
        console.error('Failed to load pinned widgets:', err)
      } finally {
        setLoadingWidgets(false)
      }
    }
    fetchPinnedWidgets()
  }, [user])

  // Filter data based on active view
  const getFilteredData = () => {
    if (activeView === 'dashboard') {
      return userData
    }
    
    const categoryFilter = activeView.toUpperCase()
    return {
      ...userData,
      memories: userData.memories.filter(m => m.category === categoryFilter),
      categories: userData.categories.filter(c => c.category === categoryFilter)
    }
  }

  const filteredData = getFilteredData()
  const isFiltered = activeView !== 'dashboard'

  return (
    <motion.div 
      className="dashboard"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      {isFiltered && (
        <div className="view-header">
          <h2 className="view-title">
            {activeView.charAt(0).toUpperCase() + activeView.slice(1)} Overview
          </h2>
          <p className="view-subtitle">
            {filteredData.memories.length} entries tracked
          </p>
        </div>
      )}

      {/* Pinned Widgets Section */}
      {pinnedWidgets.length > 0 && !isFiltered && (
        <div className="pinned-widgets-section">
          <div className="section-header">
            <h3><Pin size={16} /> Quick Access</h3>
          </div>
          <div className="pinned-widgets-row">
            {pinnedWidgets.slice(0, 4).map(widget => {
              const Icon = WIDGET_ICONS[widget.widget_type] || Target
              return (
                <motion.div 
                  key={widget.id}
                  className={`dash-pinned-widget ${widget.widget_type}`}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <div className="dash-widget-header">
                    <Icon size={16} />
                    <span>{widget.title}</span>
                  </div>
                  <DashboardWidgetMini widget={widget} />
                </motion.div>
              )
            })}
            {pinnedWidgets.length > 4 && (
              <div className="more-widgets">
                <ChevronRight size={20} />
                <span>+{pinnedWidgets.length - 4} more</span>
              </div>
            )}
          </div>
        </div>
      )}

      <OverviewCards userData={filteredData} />

      <div className="dashboard-grid">
        <div className="grid-main">
          <ActivityChart memories={filteredData.memories} />
          <RecentActivity memories={filteredData.memories} />
        </div>
        
        <div className="grid-side">
          <ProgressRing userData={filteredData} />
          <CategoryBreakdown categories={filteredData.categories} />
          <InsightsPanel memories={filteredData.memories} />
        </div>
      </div>
    </motion.div>
  )
}

export default Dashboard
