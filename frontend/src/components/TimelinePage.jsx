import { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  BookOpen,
  Heart,
  Briefcase,
  Sparkles,
  Filter,
  Grid,
  List
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import './TimelinePage.css'

const CATEGORY_CONFIG = {
  STUDY: { icon: BookOpen, color: 'var(--color-study)', label: 'Study', bg: 'var(--color-study-bg)' },
  HEALTH: { icon: Heart, color: 'var(--color-health)', label: 'Health', bg: 'var(--color-health-bg)' },
  WORK: { icon: Briefcase, color: 'var(--color-work)', label: 'Work', bg: 'var(--color-work-bg)' },
  LIFE: { icon: Sparkles, color: 'var(--color-life)', label: 'Life', bg: 'var(--color-life-bg)' }
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

function TimelinePage() {
  const { getAuthHeader } = useAuth()
  const [memories, setMemories] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [currentDate, setCurrentDate] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState(null)
  const [viewMode, setViewMode] = useState('calendar') // 'calendar' or 'list'
  const [filterCategory, setFilterCategory] = useState('all')

  useEffect(() => {
    fetchMemories()
  }, [])

  const fetchMemories = async () => {
    setIsLoading(true)
    try {
      const headers = getAuthHeader()
      const res = await fetch('/api/memory/recent?limit=200', { headers })
      if (res.ok) {
        const data = await res.json()
        setMemories(data.memories || [])
      }
    } catch (error) {
      console.error('Failed to fetch memories:', error)
    } finally {
      setIsLoading(false)
    }
  }

  // Get calendar data
  const calendarData = useMemo(() => {
    const year = currentDate.getFullYear()
    const month = currentDate.getMonth()
    
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const startPadding = firstDay.getDay()
    const daysInMonth = lastDay.getDate()

    // Create calendar grid
    const days = []
    
    // Add padding for previous month
    for (let i = 0; i < startPadding; i++) {
      const prevDate = new Date(year, month, -startPadding + i + 1)
      days.push({ date: prevDate, isOtherMonth: true })
    }

    // Add current month days
    for (let i = 1; i <= daysInMonth; i++) {
      days.push({ date: new Date(year, month, i), isOtherMonth: false })
    }

    // Add padding for next month
    const remaining = 42 - days.length
    for (let i = 1; i <= remaining; i++) {
      days.push({ date: new Date(year, month + 1, i), isOtherMonth: true })
    }

    return days
  }, [currentDate])

  // Group memories by date
  const memoriesByDate = useMemo(() => {
    const grouped = {}
    memories.forEach(m => {
      const dateStr = new Date(m.created_at).toDateString()
      if (!grouped[dateStr]) grouped[dateStr] = []
      grouped[dateStr].push(m)
    })
    return grouped
  }, [memories])

  // Get memories for a specific date
  const getMemoriesForDate = (date) => {
    return memoriesByDate[date.toDateString()] || []
  }

  // Filter memories for selected date
  const selectedDateMemories = useMemo(() => {
    if (!selectedDate) return []
    let mems = getMemoriesForDate(selectedDate)
    if (filterCategory !== 'all') {
      mems = mems.filter(m => m.category === filterCategory)
    }
    return mems
  }, [selectedDate, filterCategory, memoriesByDate])

  // Navigate months
  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1))
  }

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1))
  }

  const goToToday = () => {
    setCurrentDate(new Date())
    setSelectedDate(new Date())
  }

  const isToday = (date) => {
    const today = new Date()
    return date.toDateString() === today.toDateString()
  }

  const isSelected = (date) => {
    return selectedDate && date.toDateString() === selectedDate.toDateString()
  }

  if (isLoading) {
    return (
      <div className="timeline-page loading">
        <div className="spinner"></div>
        <p>Loading timeline...</p>
      </div>
    )
  }

  return (
    <motion.div 
      className="timeline-page"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="timeline-header">
        <div>
          <h1>Timeline</h1>
          <p className="timeline-subtitle">View your journey over time</p>
        </div>
        <div className="timeline-actions">
          <button 
            className={`view-btn ${viewMode === 'calendar' ? 'active' : ''}`}
            onClick={() => setViewMode('calendar')}
          >
            <Grid size={18} />
          </button>
          <button 
            className={`view-btn ${viewMode === 'list' ? 'active' : ''}`}
            onClick={() => setViewMode('list')}
          >
            <List size={18} />
          </button>
        </div>
      </div>

      <div className="timeline-content">
        {/* Calendar Section */}
        <div className="calendar-section card">
          <div className="calendar-nav">
            <button className="nav-btn" onClick={prevMonth}>
              <ChevronLeft size={20} />
            </button>
            <div className="calendar-title">
              <h2>{MONTHS[currentDate.getMonth()]} {currentDate.getFullYear()}</h2>
              <button className="today-btn" onClick={goToToday}>Today</button>
            </div>
            <button className="nav-btn" onClick={nextMonth}>
              <ChevronRight size={20} />
            </button>
          </div>

          <div className="calendar-grid">
            {/* Day headers */}
            {DAYS.map(day => (
              <div key={day} className="calendar-header-cell">{day}</div>
            ))}

            {/* Calendar days */}
            {calendarData.map((day, idx) => {
              const dayMemories = getMemoriesForDate(day.date)
              const hasActivity = dayMemories.length > 0
              const categories = [...new Set(dayMemories.map(m => m.category))]

              return (
                <motion.button
                  key={idx}
                  className={`calendar-day ${day.isOtherMonth ? 'other-month' : ''} ${isToday(day.date) ? 'today' : ''} ${isSelected(day.date) ? 'selected' : ''} ${hasActivity ? 'has-activity' : ''}`}
                  onClick={() => setSelectedDate(day.date)}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <span className="day-number">{day.date.getDate()}</span>
                  {hasActivity && (
                    <div className="day-indicators">
                      {categories.slice(0, 3).map(cat => (
                        <div 
                          key={cat}
                          className="indicator"
                          style={{ background: CATEGORY_CONFIG[cat]?.color }}
                        />
                      ))}
                    </div>
                  )}
                </motion.button>
              )
            })}
          </div>
        </div>

        {/* Details Section */}
        <div className="details-section">
          {selectedDate ? (
            <>
              <div className="details-header">
                <h3>
                  {selectedDate.toLocaleDateString('en-US', { 
                    weekday: 'long', 
                    month: 'long', 
                    day: 'numeric' 
                  })}
                </h3>
                <div className="filter-dropdown">
                  <Filter size={16} />
                  <select 
                    value={filterCategory} 
                    onChange={(e) => setFilterCategory(e.target.value)}
                  >
                    <option value="all">All Categories</option>
                    {Object.entries(CATEGORY_CONFIG).map(([key, cfg]) => (
                      <option key={key} value={key}>{cfg.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="activities-list">
                <AnimatePresence>
                  {selectedDateMemories.length > 0 ? (
                    selectedDateMemories.map((memory, idx) => {
                      const config = CATEGORY_CONFIG[memory.category] || {}
                      const Icon = config.icon || Sparkles
                      
                      return (
                        <motion.div
                          key={memory.id || idx}
                          className="activity-item card"
                          initial={{ opacity: 0, x: 20 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -20 }}
                          transition={{ delay: idx * 0.05 }}
                        >
                          <div 
                            className="activity-icon"
                            style={{ background: config.bg, color: config.color }}
                          >
                            <Icon size={18} />
                          </div>
                          <div className="activity-content">
                            <p className="activity-text">{memory.content}</p>
                            <div className="activity-meta">
                              <span className="activity-category" style={{ color: config.color }}>
                                {config.label}
                              </span>
                              {memory.subcategory && (
                                <span className="activity-subcategory">
                                  {memory.subcategory}
                                </span>
                              )}
                              <span className="activity-time">
                                <Clock size={12} />
                                {new Date(memory.created_at).toLocaleTimeString('en-US', { 
                                  hour: 'numeric', 
                                  minute: '2-digit' 
                                })}
                              </span>
                            </div>
                          </div>
                        </motion.div>
                      )
                    })
                  ) : (
                    <div className="no-activities">
                      <Calendar size={32} />
                      <p>No activities on this day</p>
                    </div>
                  )}
                </AnimatePresence>
              </div>
            </>
          ) : (
            <div className="select-date-prompt">
              <Calendar size={48} />
              <h3>Select a Date</h3>
              <p>Click on a day to see your activities</p>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  )
}

export default TimelinePage
