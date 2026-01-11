import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Timer, 
  Calendar, 
  CheckSquare, 
  Target, 
  TrendingUp,
  Clock,
  Trash2,
  Plus,
  Check,
  X,
  RefreshCw,
  Flame,
  BookOpen,
  Edit3,
  Maximize2,
  MoreVertical,
  BarChart3,
  Settings,
  Save,
  ChevronLeft,
  Copy,
  Pin,
  Droplet,
  Smile,
  Play,
  Pause,
  RotateCcw,
  Coffee,
  Flag,
  CheckCircle,
  AlertTriangle,
  PartyPopper,
  MapPin,
  User,
  Wrench,
  GraduationCap,
  Sparkles
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import './PersonalSpace.css'

// Widget type icons - Extended with new types
const WIDGET_ICONS = {
  countdown: Timer,
  attendance_tracker: BookOpen,
  habit_tracker: Flame,
  timetable: Calendar,
  goal_tracker: Target,
  checklist: CheckSquare,
  progress_bar: TrendingUp,
  timer: Clock,
  stopwatch: Clock,
  pomodoro: Coffee,
  water_tracker: Droplet,
  mood_tracker: Smile,
  study_timer: BookOpen,
  day_counter: Calendar,
  note: Edit3,
  class_schedule: Calendar,
  exam_countdown: BookOpen
}

// Simple mini chart component
function MiniChart({ data, color = '#6366f1', height = 60 }) {
  if (!data || data.length === 0) {
    return <div className="mini-chart empty">No data yet</div>
  }
  
  const values = data.slice(-14).map(d => typeof d === 'object' ? (d.value || (d.present ? 1 : 0)) : d)
  const max = Math.max(...values, 1)
  
  return (
    <div className="mini-chart" style={{ height }}>
      <div className="chart-bars">
        {values.map((value, i) => (
          <div 
            key={i} 
            className="chart-bar"
            style={{ 
              height: `${(value / max) * 100}%`,
              backgroundColor: color
            }}
          />
        ))}
      </div>
      <div className="chart-label">Last {values.length} entries</div>
    </div>
  )
}

// Attendance History Chart
function AttendanceChart({ history }) {
  const last14 = (history || []).slice(-14)
  
  return (
    <div className="attendance-chart">
      <h4><BarChart3 size={16} /> Attendance History</h4>
      <div className="attendance-calendar">
        {last14.map((entry, i) => (
          <div 
            key={i} 
            className={`cal-day ${entry.present ? 'present' : 'absent'}`}
            title={`${entry.date}: ${entry.present ? 'Present' : 'Absent'}`}
          >
            {new Date(entry.date).getDate()}
          </div>
        ))}
      </div>
      {last14.length === 0 && <p className="no-data">Start marking attendance to see history!</p>}
    </div>
  )
}

// Habit Streak Chart
function HabitChart({ completedDates }) {
  const last30 = []
  for (let i = 29; i >= 0; i--) {
    const date = new Date()
    date.setDate(date.getDate() - i)
    const dateStr = date.toISOString().split('T')[0]
    last30.push({
      date: dateStr,
      completed: (completedDates || []).includes(dateStr)
    })
  }
  
  return (
    <div className="habit-chart">
      <h4><Flame size={16} /> 30-Day Overview</h4>
      <div className="habit-grid">
        {last30.map((day, i) => (
          <div 
            key={i} 
            className={`habit-day ${day.completed ? 'completed' : ''}`}
            title={`${day.date}: ${day.completed ? 'Done' : 'Missed'}`}
          />
        ))}
      </div>
    </div>
  )
}

// Progress History Chart
function ProgressChart({ history, total }) {
  const last10 = (history || []).slice(-10)
  
  return (
    <div className="progress-chart">
      <h4><TrendingUp size={16} /> Progress Over Time</h4>
      {last10.length > 0 ? (
        <div className="progress-line-chart">
          {last10.map((entry, i) => (
            <div key={i} className="chart-point-wrapper">
              <div 
                className="chart-point"
                style={{ bottom: `${(entry.value / total) * 100}%` }}
                title={`${entry.value}/${total}`}
              />
              {i < last10.length - 1 && (
                <div 
                  className="chart-line"
                  style={{ 
                    height: `${Math.abs(((last10[i+1]?.value || 0) - entry.value) / total) * 100}%`,
                    bottom: `${Math.min(entry.value, last10[i+1]?.value || 0) / total * 100}%`
                  }}
                />
              )}
            </div>
          ))}
        </div>
      ) : (
        <p className="no-data">Update progress to see history!</p>
      )}
    </div>
  )
}

// Edit Widget Modal
function EditWidgetModal({ widget, onClose, onSave, getAuthHeader }) {
  const [title, setTitle] = useState(widget.title || '')
  const [config, setConfig] = useState(widget.config || {})
  const [saving, setSaving] = useState(false)
  
  const handleSave = async () => {
    setSaving(true)
    try {
      await fetch(`/api/widgets/${widget.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeader()
        },
        body: JSON.stringify({ title, config })
      })
      onSave()
      onClose()
    } catch (err) {
      console.error('Failed to save widget:', err)
    } finally {
      setSaving(false)
    }
  }
  
  const renderConfigFields = () => {
    switch (widget.widget_type) {
      case 'countdown':
        return (
          <>
            <div className="edit-field">
              <label>Event Name</label>
              <input 
                type="text" 
                value={config.eventName || ''} 
                onChange={e => setConfig({...config, eventName: e.target.value})}
              />
            </div>
            <div className="edit-field">
              <label>Target Date</label>
              <input 
                type="datetime-local" 
                value={config.targetDate?.slice(0, 16) || ''} 
                onChange={e => setConfig({...config, targetDate: new Date(e.target.value).toISOString()})}
              />
            </div>
          </>
        )
      case 'attendance_tracker':
        return (
          <>
            <div className="edit-field">
              <label>Subject/Class Name</label>
              <input 
                type="text" 
                value={config.subject || ''} 
                onChange={e => setConfig({...config, subject: e.target.value})}
              />
            </div>
            <div className="edit-field">
              <label>Total Classes</label>
              <input 
                type="number" 
                value={config.totalClasses || 30} 
                onChange={e => setConfig({...config, totalClasses: parseInt(e.target.value)})}
              />
            </div>
            <div className="edit-field">
              <label>Required Percentage</label>
              <input 
                type="number" 
                value={config.requiredPercentage || 75} 
                onChange={e => setConfig({...config, requiredPercentage: parseInt(e.target.value)})}
              />
            </div>
          </>
        )
      case 'habit_tracker':
        return (
          <>
            <div className="edit-field">
              <label>Habit Name</label>
              <input 
                type="text" 
                value={config.habitName || ''} 
                onChange={e => setConfig({...config, habitName: e.target.value})}
              />
            </div>
            <div className="edit-field">
              <label>Goal (days)</label>
              <input 
                type="number" 
                value={config.goal || 30} 
                onChange={e => setConfig({...config, goal: parseInt(e.target.value)})}
              />
            </div>
          </>
        )
      case 'progress_bar':
        return (
          <>
            <div className="edit-field">
              <label>Progress Name</label>
              <input 
                type="text" 
                value={config.name || ''} 
                onChange={e => setConfig({...config, name: e.target.value})}
              />
            </div>
            <div className="edit-field">
              <label>Total/Target</label>
              <input 
                type="number" 
                value={config.total || 100} 
                onChange={e => setConfig({...config, total: parseInt(e.target.value)})}
              />
            </div>
          </>
        )
      case 'goal_tracker':
        return (
          <>
            <div className="edit-field">
              <label>Goal Name</label>
              <input 
                type="text" 
                value={config.goalName || ''} 
                onChange={e => setConfig({...config, goalName: e.target.value})}
              />
            </div>
            <div className="edit-field">
              <label>Target Value</label>
              <input 
                type="number" 
                value={config.targetValue || 100} 
                onChange={e => setConfig({...config, targetValue: parseInt(e.target.value)})}
              />
            </div>
          </>
        )
      case 'timer':
        return (
          <>
            <div className="edit-field">
              <label>Timer Name</label>
              <input 
                type="text" 
                value={config.name || ''} 
                onChange={e => setConfig({...config, name: e.target.value})}
              />
            </div>
            <div className="edit-field">
              <label>Minutes</label>
              <input 
                type="number" 
                value={config.minutes || 5} 
                onChange={e => {
                  const mins = parseInt(e.target.value) || 0
                  setConfig({...config, minutes: mins, totalSeconds: mins * 60 + (config.seconds || 0)})
                }}
              />
            </div>
            <div className="edit-field">
              <label>Seconds</label>
              <input 
                type="number" 
                value={config.seconds || 0} 
                onChange={e => {
                  const secs = parseInt(e.target.value) || 0
                  setConfig({...config, seconds: secs, totalSeconds: (config.minutes || 0) * 60 + secs})
                }}
              />
            </div>
          </>
        )
      case 'stopwatch':
        return (
          <>
            <div className="edit-field">
              <label>Stopwatch Name</label>
              <input 
                type="text" 
                value={config.name || ''} 
                onChange={e => setConfig({...config, name: e.target.value})}
              />
            </div>
          </>
        )
      case 'pomodoro':
        return (
          <>
            <div className="edit-field">
              <label>Work Duration (minutes)</label>
              <input 
                type="number" 
                value={config.workDuration || 25} 
                onChange={e => setConfig({...config, workDuration: parseInt(e.target.value)})}
              />
            </div>
            <div className="edit-field">
              <label>Break Duration (minutes)</label>
              <input 
                type="number" 
                value={config.breakDuration || 5} 
                onChange={e => setConfig({...config, breakDuration: parseInt(e.target.value)})}
              />
            </div>
            <div className="edit-field">
              <label>Long Break Duration (minutes)</label>
              <input 
                type="number" 
                value={config.longBreakDuration || 15} 
                onChange={e => setConfig({...config, longBreakDuration: parseInt(e.target.value)})}
              />
            </div>
          </>
        )
      case 'water_tracker':
        return (
          <>
            <div className="edit-field">
              <label>Daily Goal (glasses)</label>
              <input 
                type="number" 
                value={config.dailyGoal || 8} 
                onChange={e => setConfig({...config, dailyGoal: parseInt(e.target.value)})}
              />
            </div>
          </>
        )
      case 'mood_tracker':
        return (
          <>
            <div className="edit-field">
              <label>Tracker Name</label>
              <input 
                type="text" 
                value={config.name || ''} 
                onChange={e => setConfig({...config, name: e.target.value})}
              />
            </div>
          </>
        )
      case 'study_timer':
        return (
          <>
            <div className="edit-field">
              <label>Subject</label>
              <input 
                type="text" 
                value={config.subject || ''} 
                onChange={e => setConfig({...config, subject: e.target.value})}
              />
            </div>
          </>
        )
      case 'day_counter':
        return (
          <>
            <div className="edit-field">
              <label>Counter Name</label>
              <input 
                type="text" 
                value={config.name || ''} 
                onChange={e => setConfig({...config, name: e.target.value})}
              />
            </div>
            <div className="edit-field">
              <label>Start Date</label>
              <input 
                type="date" 
                value={config.startDate?.slice(0, 10) || ''} 
                onChange={e => setConfig({...config, startDate: new Date(e.target.value).toISOString()})}
              />
            </div>
          </>
        )
      case 'note':
        return (
          <>
            <div className="edit-field">
              <label>Note Title</label>
              <input 
                type="text" 
                value={config.name || ''} 
                onChange={e => setConfig({...config, name: e.target.value})}
              />
            </div>
          </>
        )
      case 'checklist':
        return (
          <>
            <div className="edit-field">
              <label>Checklist Name</label>
              <input 
                type="text" 
                value={config.name || ''} 
                onChange={e => setConfig({...config, name: e.target.value})}
              />
            </div>
          </>
        )
      case 'exam_countdown':
        return (
          <>
            <div className="edit-field">
              <label>Exam Name</label>
              <input 
                type="text" 
                value={config.examName || ''} 
                onChange={e => setConfig({...config, examName: e.target.value})}
              />
            </div>
            <div className="edit-field">
              <label>Exam Date</label>
              <input 
                type="datetime-local" 
                value={config.targetDate?.slice(0, 16) || ''} 
                onChange={e => setConfig({...config, targetDate: new Date(e.target.value).toISOString()})}
              />
            </div>
          </>
        )
      case 'timetable':
      case 'class_schedule':
        return (
          <>
            <div className="edit-field">
              <label>Schedule Name</label>
              <input 
                type="text" 
                value={config.name || ''} 
                onChange={e => setConfig({...config, name: e.target.value})}
              />
            </div>
          </>
        )
      default:
        // Generic fallback for any widget type - allow editing name at minimum
        return (
          <>
            <div className="edit-field">
              <label>Name</label>
              <input 
                type="text" 
                value={config.name || config.habitName || config.goalName || config.subject || ''} 
                onChange={e => setConfig({...config, name: e.target.value})}
              />
            </div>
          </>
        )
    }
  }
  
  return (
    <motion.div 
      className="modal-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div 
        className="edit-modal"
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        onClick={e => e.stopPropagation()}
      >
        <div className="modal-header">
          <h3><Edit3 size={18} /> Edit Widget</h3>
          <button className="modal-close" onClick={onClose}><X size={20} /></button>
        </div>
        <div className="modal-body">
          <div className="edit-field">
            <label>Widget Title</label>
            <input 
              type="text" 
              value={title} 
              onChange={e => setTitle(e.target.value)}
            />
          </div>
          {renderConfigFields()}
        </div>
        <div className="modal-footer">
          <button className="btn-cancel" onClick={onClose}>Cancel</button>
          <button className="btn-save" onClick={handleSave} disabled={saving}>
            <Save size={16} /> {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}

// Expanded Widget View
function ExpandedWidget({ widget, onClose, onUpdate, onEdit, onDelete, getAuthHeader }) {
  const renderExpandedContent = () => {
    switch (widget.widget_type) {
      case 'countdown':
        return <CountdownWidgetExpanded widget={widget} />
      case 'attendance_tracker':
        return <AttendanceWidgetExpanded widget={widget} onUpdate={onUpdate} getAuthHeader={getAuthHeader} />
      case 'habit_tracker':
        return <HabitWidgetExpanded widget={widget} onUpdate={onUpdate} getAuthHeader={getAuthHeader} />
      case 'progress_bar':
        return <ProgressWidgetExpanded widget={widget} onUpdate={onUpdate} getAuthHeader={getAuthHeader} />
      case 'checklist':
        return <ChecklistWidgetExpanded widget={widget} onUpdate={onUpdate} getAuthHeader={getAuthHeader} />
      case 'timer':
        return <TimerWidgetExpanded widget={widget} onUpdate={onUpdate} getAuthHeader={getAuthHeader} />
      case 'stopwatch':
        return <StopwatchWidgetExpanded widget={widget} onUpdate={onUpdate} getAuthHeader={getAuthHeader} />
      case 'pomodoro':
        return <PomodoroWidgetExpanded widget={widget} onUpdate={onUpdate} getAuthHeader={getAuthHeader} />
      case 'water_tracker':
        return <WaterWidgetExpanded widget={widget} onUpdate={onUpdate} getAuthHeader={getAuthHeader} />
      case 'mood_tracker':
        return <MoodWidgetExpanded widget={widget} onUpdate={onUpdate} getAuthHeader={getAuthHeader} />
      case 'study_timer':
        return <StudyTimerWidgetExpanded widget={widget} onUpdate={onUpdate} getAuthHeader={getAuthHeader} />
      case 'day_counter':
        return <DayCounterWidgetExpanded widget={widget} />
      case 'note':
        return <NoteWidgetExpanded widget={widget} onUpdate={onUpdate} getAuthHeader={getAuthHeader} />
      case 'exam_countdown':
        return <ExamCountdownWidgetExpanded widget={widget} />
      case 'timetable':
        return <TimetableWidgetExpanded widget={widget} />
      case 'class_schedule':
        return <ClassScheduleWidgetExpanded widget={widget} />
      case 'goal_tracker':
        return <GoalTrackerWidgetExpanded widget={widget} onUpdate={onUpdate} getAuthHeader={getAuthHeader} />
      default:
        return <p>Widget details</p>
    }
  }
  
  return (
    <motion.div 
      className="expanded-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div 
        className={`expanded-widget ${widget.widget_type}`}
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        onClick={e => e.stopPropagation()}
      >
        <div className="expanded-header">
          <button className="back-btn" onClick={onClose}>
            <ChevronLeft size={20} /> Back
          </button>
          <h2>{widget.title}</h2>
          <div className="expanded-actions">
            <button className="action-btn" onClick={onEdit} title="Edit">
              <Edit3 size={18} />
            </button>
            <button className="action-btn delete" onClick={onDelete} title="Delete">
              <Trash2 size={18} />
            </button>
          </div>
        </div>
        <div className="expanded-content">
          {renderExpandedContent()}
        </div>
      </motion.div>
    </motion.div>
  )
}

// Expanded Countdown
function CountdownWidgetExpanded({ widget }) {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 })
  
  useEffect(() => {
    const calculateTimeLeft = () => {
      const targetDate = new Date(widget.config.targetDate)
      const now = new Date()
      const difference = targetDate - now
      
      if (difference > 0) {
        setTimeLeft({
          days: Math.floor(difference / (1000 * 60 * 60 * 24)),
          hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
          minutes: Math.floor((difference / 1000 / 60) % 60),
          seconds: Math.floor((difference / 1000) % 60)
        })
      }
    }
    
    calculateTimeLeft()
    const timer = setInterval(calculateTimeLeft, 1000)
    return () => clearInterval(timer)
  }, [widget.config.targetDate])
  
  const totalSeconds = timeLeft.days * 86400 + timeLeft.hours * 3600 + timeLeft.minutes * 60 + timeLeft.seconds
  const originalSeconds = (new Date(widget.config.targetDate) - new Date(widget.created_at)) / 1000
  const progress = originalSeconds > 0 ? ((originalSeconds - totalSeconds) / originalSeconds) * 100 : 0
  
  return (
    <div className="countdown-expanded">
      <div className="countdown-big">
        <div className="countdown-unit big">
          <span className="countdown-value">{timeLeft.days}</span>
          <span className="countdown-label">Days</span>
        </div>
        <span className="countdown-sep">:</span>
        <div className="countdown-unit big">
          <span className="countdown-value">{String(timeLeft.hours).padStart(2, '0')}</span>
          <span className="countdown-label">Hours</span>
        </div>
        <span className="countdown-sep">:</span>
        <div className="countdown-unit big">
          <span className="countdown-value">{String(timeLeft.minutes).padStart(2, '0')}</span>
          <span className="countdown-label">Minutes</span>
        </div>
        <span className="countdown-sep">:</span>
        <div className="countdown-unit big">
          <span className="countdown-value">{String(timeLeft.seconds).padStart(2, '0')}</span>
          <span className="countdown-label">Seconds</span>
        </div>
      </div>
      <div className="countdown-progress">
        <div className="progress-fill" style={{ width: `${Math.min(progress, 100)}%` }} />
        <span>{Math.round(progress)}% complete</span>
      </div>
      <div className="countdown-info">
        <p><Target size={14} /> Target: <strong>{new Date(widget.config.targetDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</strong></p>
        <p><Calendar size={14} /> Created: {new Date(widget.created_at).toLocaleDateString()}</p>
      </div>
    </div>
  )
}

// Expanded Attendance
function AttendanceWidgetExpanded({ widget, onUpdate, getAuthHeader }) {
  const [loading, setLoading] = useState(false)
  const attended = widget.data?.attended || []
  const missed = widget.data?.missed || []
  const history = widget.data?.history || []
  const total = widget.config?.totalClasses || 30
  const required = widget.config?.requiredPercentage || 75
  const attendedCount = attended.length
  const percentage = total > 0 ? Math.round((attendedCount / total) * 100) : 0
  const remaining = total - attendedCount - missed.length
  const neededForTarget = Math.ceil((required / 100) * total) - attendedCount
  
  const markAttendance = async (present) => {
    setLoading(true)
    try {
      const today = new Date().toISOString().split('T')[0]
      const newAttended = present ? [...attended, today] : attended
      const newMissed = !present ? [...missed, today] : missed
      
      await fetch(`/api/widgets/${widget.id}/data`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({
          attended: newAttended,
          missed: newMissed,
          history: [...history, { date: today, present, timestamp: new Date().toISOString() }]
        })
      })
      onUpdate()
    } catch (error) {
      console.error('Failed to mark attendance:', error)
    } finally {
      setLoading(false)
    }
  }
  
  return (
    <div className="attendance-expanded">
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value green">{attendedCount}</div>
          <div className="stat-label">Present</div>
        </div>
        <div className="stat-card">
          <div className="stat-value red">{missed.length}</div>
          <div className="stat-label">Absent</div>
        </div>
        <div className="stat-card">
          <div className="stat-value purple">{percentage}%</div>
          <div className="stat-label">Attendance</div>
        </div>
        <div className="stat-card">
          <div className="stat-value orange">{remaining}</div>
          <div className="stat-label">Remaining</div>
        </div>
      </div>
      
      <div className="attendance-status">
        {percentage >= required ? (
          <div className="status-good"><CheckCircle size={16} /> You're on track! Above {required}% requirement</div>
        ) : neededForTarget > remaining ? (
          <div className="status-bad"><AlertTriangle size={16} /> Cannot reach {required}% anymore</div>
        ) : (
          <div className="status-warning"><BarChart3 size={16} /> Need {neededForTarget} more classes for {required}%</div>
        )}
      </div>
      
      <AttendanceChart history={history} />
      
      <div className="action-buttons">
        <button className="big-btn present" onClick={() => markAttendance(true)} disabled={loading}>
          <Check size={20} /> Mark Present
        </button>
        <button className="big-btn absent" onClick={() => markAttendance(false)} disabled={loading}>
          <X size={20} /> Mark Absent
        </button>
      </div>
    </div>
  )
}

// Expanded Habit
function HabitWidgetExpanded({ widget, onUpdate, getAuthHeader }) {
  const [loading, setLoading] = useState(false)
  const completedDates = widget.data?.completedDates || []
  const currentStreak = widget.data?.currentStreak || 0
  const bestStreak = widget.data?.bestStreak || 0
  const goal = widget.config?.goal || 30
  
  const today = new Date().toISOString().split('T')[0]
  const completedToday = completedDates.includes(today)
  const progress = Math.round((completedDates.length / goal) * 100)
  
  const markComplete = async () => {
    if (completedToday) return
    setLoading(true)
    
    try {
      const newCompleted = [...completedDates, today]
      const newStreak = currentStreak + 1
      const newBest = Math.max(bestStreak, newStreak)
      
      await fetch(`/api/widgets/${widget.id}/data`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({ completedDates: newCompleted, currentStreak: newStreak, bestStreak: newBest })
      })
      onUpdate()
    } catch (error) {
      console.error('Failed to mark habit:', error)
    } finally {
      setLoading(false)
    }
  }
  
  return (
    <div className="habit-expanded">
      <div className="streak-display">
        <div className="streak-big">
          <Flame size={48} className="flame-icon" />
          <span className="streak-number">{currentStreak}</span>
          <span className="streak-text">Day Streak</span>
        </div>
        <div className="streak-best">
          <Target size={24} />
          <span>Best: {bestStreak} days</span>
        </div>
      </div>
      
      <div className="goal-progress">
        <div className="goal-bar">
          <div className="goal-fill" style={{ width: `${Math.min(progress, 100)}%` }} />
        </div>
        <span>{completedDates.length} / {goal} days ({progress}%)</span>
      </div>
      
      <HabitChart completedDates={completedDates} />
      
      <button 
        className={`habit-big-btn ${completedToday ? 'completed' : ''}`}
        onClick={markComplete}
        disabled={loading || completedToday}
      >
        {completedToday ? (
          <><Check size={24} /> Already done today! <Flame size={20} /></>
        ) : (
          <><Plus size={24} /> Complete Today's Habit</>
        )}
      </button>
    </div>
  )
}

// Expanded Progress
function ProgressWidgetExpanded({ widget, onUpdate, getAuthHeader }) {
  const [loading, setLoading] = useState(false)
  const [customAmount, setCustomAmount] = useState('')
  const current = widget.data?.current || 0
  const history = widget.data?.history || []
  const total = widget.config?.total || 100
  const percentage = Math.round((current / total) * 100)
  
  const updateProgress = async (increment) => {
    setLoading(true)
    const newValue = Math.max(0, Math.min(total, current + increment))
    
    try {
      await fetch(`/api/widgets/${widget.id}/data`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({ 
          current: newValue,
          history: [...history, { value: newValue, timestamp: new Date().toISOString() }]
        })
      })
      onUpdate()
    } catch (error) {
      console.error('Failed to update progress:', error)
    } finally {
      setLoading(false)
    }
  }
  
  const setCustomProgress = () => {
    const amount = parseInt(customAmount)
    if (!isNaN(amount)) {
      updateProgress(amount - current)
      setCustomAmount('')
    }
  }
  
  return (
    <div className="progress-expanded">
      <div className="progress-display">
        <div className="progress-circle" style={{ '--progress': percentage }}>
          <span className="progress-value">{percentage}%</span>
        </div>
        <div className="progress-stats">
          <p><strong>{current}</strong> / {total}</p>
          <p className="remaining">{total - current} remaining</p>
        </div>
      </div>
      
      <ProgressChart history={history} total={total} />
      
      <div className="progress-controls">
        <div className="quick-buttons">
          <button onClick={() => updateProgress(-10)} disabled={loading}>-10</button>
          <button onClick={() => updateProgress(-1)} disabled={loading}>-1</button>
          <button onClick={() => updateProgress(1)} disabled={loading}>+1</button>
          <button onClick={() => updateProgress(10)} disabled={loading}>+10</button>
        </div>
        <div className="custom-input">
          <input 
            type="number" 
            value={customAmount} 
            onChange={e => setCustomAmount(e.target.value)}
            placeholder="Set to..."
          />
          <button onClick={setCustomProgress} disabled={loading}>Set</button>
        </div>
      </div>
    </div>
  )
}

// Expanded Checklist
function ChecklistWidgetExpanded({ widget, onUpdate, getAuthHeader }) {
  const [newItem, setNewItem] = useState('')
  const [loading, setLoading] = useState(false)
  const items = widget.data?.items || []
  const completed = items.filter(i => i.completed).length
  const percentage = items.length > 0 ? Math.round((completed / items.length) * 100) : 0
  
  const addItem = async () => {
    if (!newItem.trim()) return
    setLoading(true)
    
    try {
      const newItems = [...items, { id: Date.now(), text: newItem, completed: false }]
      await fetch(`/api/widgets/${widget.id}/data`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({ items: newItems })
      })
      setNewItem('')
      onUpdate()
    } catch (error) {
      console.error('Failed to add item:', error)
    } finally {
      setLoading(false)
    }
  }
  
  const toggleItem = async (itemId) => {
    const newItems = items.map(item => 
      item.id === itemId ? { ...item, completed: !item.completed } : item
    )
    
    try {
      await fetch(`/api/widgets/${widget.id}/data`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({ items: newItems })
      })
      onUpdate()
    } catch (error) {
      console.error('Failed to toggle item:', error)
    }
  }
  
  const deleteItem = async (itemId) => {
    const newItems = items.filter(item => item.id !== itemId)
    try {
      await fetch(`/api/widgets/${widget.id}/data`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({ items: newItems })
      })
      onUpdate()
    } catch (error) {
      console.error('Failed to delete item:', error)
    }
  }
  
  return (
    <div className="checklist-expanded">
      <div className="checklist-stats">
        <div className="stat">{completed} / {items.length} completed</div>
        <div className="progress-mini">
          <div className="progress-fill" style={{ width: `${percentage}%` }} />
        </div>
      </div>
      
      <div className="checklist-items-expanded">
        {items.length === 0 ? (
          <p className="no-items">No items yet. Add one below!</p>
        ) : (
          items.map(item => (
            <div 
              key={item.id} 
              className={`checklist-item-exp ${item.completed ? 'completed' : ''}`}
            >
              <div className="item-check" onClick={() => toggleItem(item.id)}>
                {item.completed && <Check size={14} />}
              </div>
              <span onClick={() => toggleItem(item.id)}>{item.text}</span>
              <button className="item-delete" onClick={() => deleteItem(item.id)}>
                <Trash2 size={14} />
              </button>
            </div>
          ))
        )}
      </div>
      
      <div className="add-item-form">
        <input 
          type="text"
          value={newItem}
          onChange={(e) => setNewItem(e.target.value)}
          placeholder="Add new item..."
          onKeyPress={(e) => e.key === 'Enter' && addItem()}
        />
        <button onClick={addItem} disabled={loading}>
          <Plus size={18} /> Add
        </button>
      </div>
    </div>
  )
}

// Expanded Timer Widget
function TimerWidgetExpanded({ widget, onUpdate, getAuthHeader }) {
  const [running, setRunning] = useState(false)
  const [timeLeft, setTimeLeft] = useState(widget.data?.remaining || widget.config?.duration || 300)
  const duration = widget.config?.duration || 300
  
  useEffect(() => {
    let interval
    if (running && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(t => {
          if (t <= 1) {
            setRunning(false)
            return 0
          }
          return t - 1
        })
      }, 1000)
    }
    return () => clearInterval(interval)
  }, [running, timeLeft])
  
  const formatTime = (s) => {
    const hrs = Math.floor(s / 3600)
    const mins = Math.floor((s % 3600) / 60)
    const secs = s % 60
    return hrs > 0 
      ? `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
      : `${mins}:${String(secs).padStart(2, '0')}`
  }
  
  const resetTimer = () => {
    setRunning(false)
    setTimeLeft(duration)
  }
  
  const progress = ((duration - timeLeft) / duration) * 100
  
  return (
    <div className="timer-expanded">
      <div className="timer-circle">
        <svg viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="45" fill="none" stroke="var(--border-color)" strokeWidth="8" />
          <circle 
            cx="50" cy="50" r="45" fill="none" 
            stroke="#8b5cf6" strokeWidth="8"
            strokeDasharray={`${progress * 2.83} 283`}
            transform="rotate(-90 50 50)"
          />
        </svg>
        <div className="timer-display">{formatTime(timeLeft)}</div>
      </div>
      <div className="timer-controls">
        <button className={`timer-btn ${running ? 'pause' : 'start'}`} onClick={() => setRunning(!running)}>
          {running ? <><Pause size={20} /> Pause</> : <><Play size={20} /> Start</>}
        </button>
        <button className="timer-btn reset" onClick={resetTimer}>
          <RefreshCw size={20} /> Reset
        </button>
      </div>
    </div>
  )
}

// Expanded Stopwatch Widget
function StopwatchWidgetExpanded({ widget, onUpdate, getAuthHeader }) {
  const [running, setRunning] = useState(false)
  const [elapsed, setElapsed] = useState(widget.data?.elapsed || 0)
  const [laps, setLaps] = useState(widget.data?.laps || [])
  
  useEffect(() => {
    let interval
    if (running) {
      interval = setInterval(() => setElapsed(e => e + 1), 1000)
    }
    return () => clearInterval(interval)
  }, [running])
  
  const formatTime = (s) => {
    const hrs = Math.floor(s / 3600)
    const mins = Math.floor((s % 3600) / 60)
    const secs = s % 60
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }
  
  const addLap = () => {
    setLaps([...laps, { time: elapsed, id: Date.now() }])
  }
  
  const reset = () => {
    setRunning(false)
    setElapsed(0)
    setLaps([])
  }
  
  return (
    <div className="stopwatch-expanded">
      <div className="stopwatch-display">{formatTime(elapsed)}</div>
      <div className="stopwatch-controls">
        <button className={`sw-btn ${running ? 'pause' : 'start'}`} onClick={() => setRunning(!running)}>
          {running ? <><Pause size={20} /> Pause</> : <><Play size={20} /> Start</>}
        </button>
        {running && <button className="sw-btn lap" onClick={addLap}><Flag size={20} /> Lap</button>}
        <button className="sw-btn reset" onClick={reset}><RefreshCw size={20} /> Reset</button>
      </div>
      {laps.length > 0 && (
        <div className="laps-list">
          <h4>Laps</h4>
          {laps.map((lap, i) => (
            <div key={lap.id} className="lap-item">
              <span>Lap {i + 1}</span>
              <span>{formatTime(lap.time)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// Expanded Pomodoro Widget
function PomodoroWidgetExpanded({ widget, onUpdate, getAuthHeader }) {
  const [running, setRunning] = useState(false)
  const [mode, setMode] = useState('work') // work, break, longBreak
  const [timeLeft, setTimeLeft] = useState(widget.config?.workDuration || 1500)
  const [sessions, setSessions] = useState(widget.data?.completedSessions || 0)
  
  const workDuration = widget.config?.workDuration || 1500
  const breakDuration = widget.config?.breakDuration || 300
  const longBreakDuration = widget.config?.longBreakDuration || 900
  
  useEffect(() => {
    let interval
    if (running && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(t => {
          if (t <= 1) {
            setRunning(false)
            if (mode === 'work') {
              const newSessions = sessions + 1
              setSessions(newSessions)
              setMode(newSessions % 4 === 0 ? 'longBreak' : 'break')
              return newSessions % 4 === 0 ? longBreakDuration : breakDuration
            } else {
              setMode('work')
              return workDuration
            }
          }
          return t - 1
        })
      }, 1000)
    }
    return () => clearInterval(interval)
  }, [running, timeLeft, mode, sessions])
  
  const formatTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
  
  return (
    <div className={`pomodoro-expanded ${mode}`}>
      <div className="pomo-mode">
        {mode === 'work' ? <><Timer size={18} /> Work Time</> : mode === 'break' ? <><Coffee size={18} /> Short Break</> : <><Smile size={18} /> Long Break</>}
      </div>
      <div className="pomo-timer">{formatTime(timeLeft)}</div>
      <div className="pomo-sessions">Sessions today: <strong>{sessions}</strong></div>
      <button className={`pomo-btn ${running ? 'pause' : 'start'}`} onClick={() => setRunning(!running)}>
        {running ? <><Pause size={20} /> Pause</> : <><Play size={20} /> Start</>}
      </button>
    </div>
  )
}

// Expanded Water Tracker Widget
function WaterWidgetExpanded({ widget, onUpdate, getAuthHeader }) {
  const [loading, setLoading] = useState(false)
  const glasses = widget.data?.glasses || 0
  const goal = widget.config?.goal || 8
  const history = widget.data?.history || []
  const percentage = Math.round((glasses / goal) * 100)
  
  const addWater = async () => {
    if (loading) return
    setLoading(true)
    try {
      const today = new Date().toISOString().split('T')[0]
      const newHistory = [...history, { date: today, time: new Date().toISOString() }]
      await fetch(`/api/widgets/${widget.id}/data`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({ glasses: glasses + 1, history: newHistory })
      })
      onUpdate()
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }
  
  return (
    <div className="water-expanded">
      <div className="water-visual">
        <div className="water-bottle">
          <div className="water-fill" style={{ height: `${Math.min(percentage, 100)}%` }} />
        </div>
        <div className="water-stats">
          <div className="water-count">{glasses} / {goal}</div>
          <p>glasses today</p>
        </div>
      </div>
      <button className="water-btn" onClick={addWater} disabled={loading || glasses >= goal}>
        <Plus size={20} /> Add Glass <Droplet size={18} />
      </button>
      {glasses >= goal && <p className="goal-reached"><PartyPopper size={18} /> Daily goal reached!</p>}
    </div>
  )
}

// Expanded Mood Tracker Widget
function MoodWidgetExpanded({ widget, onUpdate, getAuthHeader }) {
  const [loading, setLoading] = useState(false)
  const moods = [
    { emoji: '😊', label: 'Great', value: 5 },
    { emoji: '🙂', label: 'Good', value: 4 },
    { emoji: '😐', label: 'Okay', value: 3 },
    { emoji: '😔', label: 'Low', value: 2 },
    { emoji: '😢', label: 'Bad', value: 1 }
  ]
  const entries = widget.data?.entries || []
  const today = new Date().toISOString().split('T')[0]
  const todayEntry = entries.find(e => e.date === today)
  
  const logMood = async (mood) => {
    if (loading) return
    setLoading(true)
    try {
      const newEntries = [...entries.filter(e => e.date !== today), { date: today, mood: mood.emoji, value: mood.value }]
      await fetch(`/api/widgets/${widget.id}/data`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({ entries: newEntries })
      })
      onUpdate()
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }
  
  const last7 = entries.slice(-7)
  
  return (
    <div className="mood-expanded">
      <h3>How are you feeling today?</h3>
      <div className="mood-options-expanded">
        {moods.map(mood => (
          <button 
            key={mood.value} 
            className={`mood-option ${todayEntry?.value === mood.value ? 'selected' : ''}`}
            onClick={() => logMood(mood)}
            disabled={loading}
          >
            <span className="mood-emoji-big">{mood.emoji}</span>
            <span>{mood.label}</span>
          </button>
        ))}
      </div>
      {last7.length > 0 && (
        <div className="mood-history">
          <h4>Last 7 days</h4>
          <div className="mood-chart">
            {last7.map((entry, i) => (
              <div key={i} className="mood-day">
                <span className="mood-emoji">{entry.mood}</span>
                <span className="mood-date">{new Date(entry.date).toLocaleDateString('en-US', { weekday: 'short' })}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// Expanded Study Timer Widget
function StudyTimerWidgetExpanded({ widget, onUpdate, getAuthHeader }) {
  const [running, setRunning] = useState(false)
  const [sessionTime, setSessionTime] = useState(0)
  const totalSeconds = widget.data?.totalSeconds || 0
  const sessions = widget.data?.sessions || []
  
  useEffect(() => {
    let interval
    if (running) {
      interval = setInterval(() => setSessionTime(t => t + 1), 1000)
    }
    return () => clearInterval(interval)
  }, [running])
  
  const saveSession = async () => {
    if (sessionTime < 60) return // Minimum 1 minute
    try {
      const newSession = { date: new Date().toISOString(), duration: sessionTime }
      await fetch(`/api/widgets/${widget.id}/data`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({ 
          totalSeconds: totalSeconds + sessionTime, 
          sessions: [...sessions, newSession] 
        })
      })
      setSessionTime(0)
      setRunning(false)
      onUpdate()
    } catch (err) { console.error(err) }
  }
  
  const formatTime = (s) => {
    const h = Math.floor(s / 3600)
    const m = Math.floor((s % 3600) / 60)
    const sec = s % 60
    return h > 0 ? `${h}h ${m}m ${sec}s` : `${m}m ${sec}s`
  }
  
  return (
    <div className="study-timer-expanded">
      <div className="study-subject">{widget.config?.subject || 'Study Session'}</div>
      <div className="study-current">{formatTime(sessionTime)}</div>
      <div className="study-total">Total: {formatTime(totalSeconds)}</div>
      <div className="study-controls">
        <button className={`study-btn ${running ? 'pause' : 'start'}`} onClick={() => setRunning(!running)}>
          {running ? <><Pause size={20} /> Pause</> : <><Play size={20} /> Start</>}
        </button>
        {sessionTime > 0 && !running && (
          <button className="study-btn save" onClick={saveSession}>
            <Save size={20} /> Save Session
          </button>
        )}
      </div>
    </div>
  )
}

// Expanded Day Counter Widget
function DayCounterWidgetExpanded({ widget }) {
  const startDate = new Date(widget.config?.startDate || widget.created_at)
  const today = new Date()
  const days = Math.floor((today - startDate) / (1000 * 60 * 60 * 24))
  const weeks = Math.floor(days / 7)
  const months = Math.floor(days / 30)
  
  return (
    <div className="day-counter-expanded">
      <div className="counter-big">
        <span className="counter-number">{days}</span>
        <span className="counter-label">days</span>
      </div>
      <div className="counter-breakdown">
        <div className="breakdown-item"><span>{weeks}</span> weeks</div>
        <div className="breakdown-item"><span>{months}</span> months</div>
      </div>
      <div className="counter-info">
        <p>Started: {startDate.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
        {widget.config?.milestone && <p><Target size={14} /> Milestone: {widget.config.milestone}</p>}
      </div>
    </div>
  )
}

// Expanded Note Widget
function NoteWidgetExpanded({ widget, onUpdate, getAuthHeader }) {
  const [content, setContent] = useState(widget.data?.content || '')
  const [saving, setSaving] = useState(false)
  
  const saveNote = async () => {
    setSaving(true)
    try {
      await fetch(`/api/widgets/${widget.id}/data`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({ content, lastUpdated: new Date().toISOString() })
      })
      onUpdate()
    } catch (err) { console.error(err) }
    finally { setSaving(false) }
  }
  
  return (
    <div className="note-expanded">
      <textarea 
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Write your notes here..."
        className="note-textarea"
      />
      <button className="save-note-btn" onClick={saveNote} disabled={saving}>
        <Save size={16} /> {saving ? 'Saving...' : 'Save Note'}
      </button>
    </div>
  )
}

// Expanded Exam Countdown Widget
function ExamCountdownWidgetExpanded({ widget }) {
  const targetDate = new Date(widget.config?.targetDate)
  const now = new Date()
  const days = Math.ceil((targetDate - now) / (1000 * 60 * 60 * 24))
  const hours = Math.floor(((targetDate - now) % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
  
  return (
    <div className={`exam-countdown-expanded ${days < 7 ? 'urgent' : days < 30 ? 'warning' : ''}`}>
      <div className="exam-subject">{widget.config?.subject || 'Exam'}</div>
      <div className="exam-countdown-big">
        <div className="countdown-unit">
          <span className="countdown-value">{days}</span>
          <span className="countdown-label">Days</span>
        </div>
        <div className="countdown-unit">
          <span className="countdown-value">{hours}</span>
          <span className="countdown-label">Hours</span>
        </div>
      </div>
      <div className="exam-date">
        <Calendar size={14} /> {targetDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
      </div>
      {days < 7 && <div className="exam-warning"><AlertTriangle size={16} /> Less than a week! Time to study hard!</div>}
    </div>
  )
}

// Expanded Timetable Widget
function TimetableWidgetExpanded({ widget }) {
  const schedule = widget.data?.schedule || widget.config?.schedule || []
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
  
  return (
    <div className="timetable-expanded">
      <h3>{widget.config?.title || 'Weekly Schedule'}</h3>
      <div className="timetable-grid">
        {days.map(day => {
          const daySchedule = schedule.filter(s => s.day === day)
          return (
            <div key={day} className="timetable-day">
              <h4>{day}</h4>
              {daySchedule.length > 0 ? (
                daySchedule.map((item, i) => (
                  <div key={i} className="schedule-item">
                    <span className="schedule-time">{item.time}</span>
                    <span className="schedule-subject">{item.subject}</span>
                  </div>
                ))
              ) : (
                <p className="no-classes">No classes</p>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// Expanded Class Schedule Widget
function ClassScheduleWidgetExpanded({ widget }) {
  const classes = widget.data?.classes || widget.config?.classes || []
  
  return (
    <div className="class-schedule-expanded">
      <h3>Class Schedule</h3>
      {classes.length > 0 ? (
        <div className="classes-list">
          {classes.map((cls, i) => (
            <div key={i} className="class-item">
              <div className="class-time">{cls.time}</div>
              <div className="class-details">
                <span className="class-name">{cls.name}</span>
                {cls.location && <span className="class-location"><MapPin size={12} /> {cls.location}</span>}
                {cls.instructor && <span className="class-instructor"><User size={12} /> {cls.instructor}</span>}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="no-classes">No classes scheduled. Edit to add classes.</p>
      )}
    </div>
  )
}

// Expanded Goal Tracker Widget
function GoalTrackerWidgetExpanded({ widget, onUpdate, getAuthHeader }) {
  const [loading, setLoading] = useState(false)
  const [newMilestone, setNewMilestone] = useState('')
  const milestones = widget.data?.milestones || []
  const current = widget.data?.current || 0
  const target = widget.config?.target || 100
  const unit = widget.config?.unit || 'units'
  const percentage = Math.round((current / target) * 100)
  
  const addMilestone = async () => {
    if (!newMilestone.trim()) return
    setLoading(true)
    try {
      const milestone = { id: Date.now(), text: newMilestone, completed: false, date: new Date().toISOString() }
      await fetch(`/api/widgets/${widget.id}/data`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({ milestones: [...milestones, milestone] })
      })
      setNewMilestone('')
      onUpdate()
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }
  
  const toggleMilestone = async (id) => {
    try {
      const updated = milestones.map(m => m.id === id ? { ...m, completed: !m.completed } : m)
      await fetch(`/api/widgets/${widget.id}/data`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({ milestones: updated })
      })
      onUpdate()
    } catch (err) { console.error(err) }
  }
  
  return (
    <div className="goal-tracker-expanded">
      <div className="goal-progress">
        <div className="goal-bar">
          <div className="goal-fill" style={{ width: `${Math.min(percentage, 100)}%` }} />
        </div>
        <div className="goal-stats">
          <span>{current} / {target} {unit}</span>
          <span>{percentage}%</span>
        </div>
      </div>
      <div className="milestones-section">
        <h4>Milestones</h4>
        {milestones.map(m => (
          <div key={m.id} className={`milestone-item ${m.completed ? 'completed' : ''}`} onClick={() => toggleMilestone(m.id)}>
            <div className="milestone-check">{m.completed && <Check size={14} />}</div>
            <span>{m.text}</span>
          </div>
        ))}
        <div className="add-milestone">
          <input 
            type="text" 
            value={newMilestone} 
            onChange={(e) => setNewMilestone(e.target.value)}
            placeholder="Add milestone..."
            onKeyPress={(e) => e.key === 'Enter' && addMilestone()}
          />
          <button onClick={addMilestone} disabled={loading}><Plus size={16} /></button>
        </div>
      </div>
    </div>
  )
}

// Context Menu with Pin option
function ContextMenu({ x, y, widget, onEdit, onExpand, onDuplicate, onPin, onDelete, onClose }) {
  const menuRef = useRef(null)
  
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        onClose()
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [onClose])
  
  // Adjust position if menu would go off screen
  const adjustedX = Math.min(x, window.innerWidth - 180)
  const adjustedY = Math.min(y, window.innerHeight - 220)
  
  return (
    <motion.div 
      ref={menuRef}
      className="context-menu"
      style={{ top: adjustedY, left: adjustedX }}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
    >
      <button onClick={onExpand}><Maximize2 size={16} /> Open</button>
      <button onClick={onEdit}><Edit3 size={16} /> Edit</button>
      <button onClick={onPin}>
        <Pin size={16} /> {widget?.pinned ? 'Unpin from Dashboard' : 'Pin to Dashboard'}
      </button>
      <button onClick={onDuplicate}><Copy size={16} /> Duplicate</button>
      <div className="menu-divider" />
      <button className="delete" onClick={onDelete}><Trash2 size={16} /> Delete</button>
    </motion.div>
  )
}

// Compact Widget Components (for grid view)
function CountdownWidgetMini({ widget }) {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 })
  
  useEffect(() => {
    const calculateTimeLeft = () => {
      const targetDate = new Date(widget.config.targetDate)
      const difference = targetDate - new Date()
      if (difference > 0) {
        setTimeLeft({
          days: Math.floor(difference / (1000 * 60 * 60 * 24)),
          hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
          minutes: Math.floor((difference / 1000 / 60) % 60),
          seconds: Math.floor((difference / 1000) % 60)
        })
      }
    }
    calculateTimeLeft()
    const timer = setInterval(calculateTimeLeft, 1000)
    return () => clearInterval(timer)
  }, [widget.config.targetDate])
  
  return (
    <div className="countdown-display">
      <div className="countdown-units">
        <div className="countdown-unit"><span className="countdown-value">{timeLeft.days}</span><span className="countdown-label">days</span></div>
        <div className="countdown-unit"><span className="countdown-value">{timeLeft.hours}</span><span className="countdown-label">hrs</span></div>
        <div className="countdown-unit"><span className="countdown-value">{timeLeft.minutes}</span><span className="countdown-label">min</span></div>
        <div className="countdown-unit"><span className="countdown-value">{timeLeft.seconds}</span><span className="countdown-label">sec</span></div>
      </div>
    </div>
  )
}

function AttendanceWidgetMini({ widget }) {
  const attended = widget.data?.attended || []
  const total = widget.config?.totalClasses || 30
  const percentage = total > 0 ? Math.round((attended.length / total) * 100) : 0
  
  return (
    <div className="attendance-widget-mini">
      <div className="attendance-circle" style={{ '--percentage': percentage }}>
        <span className="attendance-percent">{percentage}%</span>
      </div>
      <p>{attended.length} / {total}</p>
    </div>
  )
}

function HabitWidgetMini({ widget }) {
  const currentStreak = widget.data?.currentStreak || 0
  const today = new Date().toISOString().split('T')[0]
  const completedToday = (widget.data?.completedDates || []).includes(today)
  
  return (
    <div className="habit-widget-mini">
      <div className="streak-mini">
        <Flame size={24} className={completedToday ? 'active' : ''} />
        <span>{currentStreak}</span>
      </div>
      <p>{completedToday ? <><CheckCircle size={14} /> Done today!</> : 'Tap to complete'}</p>
    </div>
  )
}

function ChecklistWidgetMini({ widget }) {
  const items = widget.data?.items || []
  const completed = items.filter(i => i.completed).length
  
  return (
    <div className="checklist-widget-mini">
      <div className="checklist-progress">
        <span>{completed}/{items.length}</span>
      </div>
      <p>{items.length === 0 ? 'No items' : `${completed} done`}</p>
    </div>
  )
}

function ProgressWidgetMini({ widget }) {
  const current = widget.data?.current || 0
  const total = widget.config?.total || 100
  const percentage = Math.round((current / total) * 100)
  
  return (
    <div className="progress-widget-mini">
      <div className="progress-bar-mini">
        <div className="progress-fill" style={{ width: `${percentage}%` }} />
      </div>
      <p>{current} / {total}</p>
    </div>
  )
}

// Timer Widget Mini
function TimerWidgetMini({ widget }) {
  const [running, setRunning] = useState(false)
  const [remaining, setRemaining] = useState(widget.config?.totalSeconds || 300)
  
  useEffect(() => {
    let interval
    if (running && remaining > 0) {
      interval = setInterval(() => setRemaining(r => r - 1), 1000)
    }
    return () => clearInterval(interval)
  }, [running, remaining])
  
  const formatTime = (s) => {
    const m = Math.floor(s / 60)
    const sec = s % 60
    return `${m}:${String(sec).padStart(2, '0')}`
  }
  
  return (
    <div className="timer-widget-mini">
      <div className="timer-display">{formatTime(remaining)}</div>
      <div className="timer-controls">
        <button onClick={(e) => { e.stopPropagation(); setRunning(!running) }}>
          {running ? <Pause size={16} /> : <Play size={16} />}
        </button>
        <button onClick={(e) => { e.stopPropagation(); setRunning(false); setRemaining(widget.config?.totalSeconds || 300) }}>
          <RotateCcw size={16} />
        </button>
      </div>
    </div>
  )
}

// Stopwatch Widget Mini
function StopwatchWidgetMini({ widget }) {
  const [running, setRunning] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  
  useEffect(() => {
    let interval
    if (running) {
      interval = setInterval(() => setElapsed(e => e + 1), 1000)
    }
    return () => clearInterval(interval)
  }, [running])
  
  const formatTime = (s) => {
    const h = Math.floor(s / 3600)
    const m = Math.floor((s % 3600) / 60)
    const sec = s % 60
    return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}` : `${m}:${String(sec).padStart(2, '0')}`
  }
  
  return (
    <div className="stopwatch-widget-mini">
      <div className="stopwatch-display">{formatTime(elapsed)}</div>
      <div className="stopwatch-controls">
        <button onClick={(e) => { e.stopPropagation(); setRunning(!running) }}>
          {running ? <Pause size={16} /> : <Play size={16} />}
        </button>
        <button onClick={(e) => { e.stopPropagation(); setRunning(false); setElapsed(0) }}>
          <RotateCcw size={16} />
        </button>
      </div>
    </div>
  )
}

// Pomodoro Widget Mini
function PomodoroWidgetMini({ widget }) {
  const [running, setRunning] = useState(false)
  const [isBreak, setIsBreak] = useState(false)
  const workDuration = (widget.config?.workDuration || 25) * 60
  const breakDuration = (widget.config?.breakDuration || 5) * 60
  const [remaining, setRemaining] = useState(workDuration)
  const [sessions, setSessions] = useState(0)
  
  useEffect(() => {
    let interval
    if (running && remaining > 0) {
      interval = setInterval(() => setRemaining(r => r - 1), 1000)
    } else if (running && remaining === 0) {
      if (!isBreak) {
        setSessions(s => s + 1)
        setIsBreak(true)
        setRemaining(breakDuration)
      } else {
        setIsBreak(false)
        setRemaining(workDuration)
      }
    }
    return () => clearInterval(interval)
  }, [running, remaining, isBreak, workDuration, breakDuration])
  
  const formatTime = (s) => {
    const m = Math.floor(s / 60)
    const sec = s % 60
    return `${m}:${String(sec).padStart(2, '0')}`
  }
  
  return (
    <div className={`pomodoro-widget-mini ${isBreak ? 'break' : 'work'}`}>
      <div className="pomodoro-status">{isBreak ? <><Coffee size={14} /> Break</> : <><Timer size={14} /> Focus</>}</div>
      <div className="pomodoro-display">{formatTime(remaining)}</div>
      <div className="pomodoro-sessions"><Flame size={14} /> {sessions} sessions</div>
      <button className="pomodoro-btn" onClick={(e) => { e.stopPropagation(); setRunning(!running) }}>
        {running ? <Pause size={14} /> : <Play size={14} />}
      </button>
    </div>
  )
}

// Water Tracker Widget Mini
function WaterWidgetMini({ widget, onUpdate, getAuthHeader }) {
  const [count, setCount] = useState(widget.data?.todayCount || 0)
  const goal = widget.config?.dailyGoal || 8
  const percentage = Math.min((count / goal) * 100, 100)
  
  const addWater = async (e) => {
    e.stopPropagation()
    const newCount = count + 1
    setCount(newCount)
    try {
      await fetch(`/api/widgets/${widget.id}/data`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({ todayCount: newCount, lastUpdated: new Date().toISOString() })
      })
      if (onUpdate) onUpdate()
    } catch (err) { console.error(err) }
  }
  
  return (
    <div className="water-widget-mini">
      <div className="water-drops">
        {Array.from({ length: goal }).map((_, i) => (
          <div key={i} className={`water-drop ${i < count ? 'filled' : ''}`}><Droplet size={16} /></div>
        ))}
      </div>
      <p>{count} / {goal} glasses</p>
      <button className="add-water-btn" onClick={addWater}>+ Add Glass</button>
    </div>
  )
}

// Mood Tracker Widget Mini
function MoodWidgetMini({ widget, onUpdate, getAuthHeader }) {
  const moods = ['😊', '🙂', '😐', '😔', '😢']
  const todayEntry = widget.data?.entries?.find(e => 
    new Date(e.date).toDateString() === new Date().toDateString()
  )
  
  const logMood = async (e, mood) => {
    e.stopPropagation()
    const today = new Date().toISOString().split('T')[0]
    const entries = [...(widget.data?.entries || [])]
    const existingIndex = entries.findIndex(e => e.date === today)
    if (existingIndex >= 0) {
      entries[existingIndex] = { date: today, mood }
    } else {
      entries.push({ date: today, mood })
    }
    
    try {
      await fetch(`/api/widgets/${widget.id}/data`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({ entries, lastUpdated: new Date().toISOString() })
      })
      if (onUpdate) onUpdate()
    } catch (err) { console.error(err) }
  }
  
  return (
    <div className="mood-widget-mini">
      {todayEntry ? (
        <div className="mood-today">
          <span className="mood-emoji">{todayEntry.mood}</span>
          <p>Today's mood</p>
        </div>
      ) : (
        <>
          <p className="mood-prompt">How are you feeling?</p>
          <div className="mood-options">
            {moods.map(mood => (
              <button key={mood} className="mood-btn" onClick={(e) => logMood(e, mood)}>
                {mood}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

// Study Timer Widget Mini
function StudyTimerWidgetMini({ widget }) {
  const [running, setRunning] = useState(false)
  const [sessionTime, setSessionTime] = useState(0)
  const totalSeconds = widget.data?.totalSeconds || 0
  
  useEffect(() => {
    let interval
    if (running) {
      interval = setInterval(() => setSessionTime(t => t + 1), 1000)
    }
    return () => clearInterval(interval)
  }, [running])
  
  const formatTime = (s) => {
    const h = Math.floor(s / 3600)
    const m = Math.floor((s % 3600) / 60)
    return h > 0 ? `${h}h ${m}m` : `${m}m`
  }
  
  return (
    <div className="study-timer-mini">
      <div className="study-subject">{widget.config?.subject || 'Study'}</div>
      <div className="study-time">{formatTime(totalSeconds + sessionTime)}</div>
      <button className="study-btn" onClick={(e) => { e.stopPropagation(); setRunning(!running) }}>
        {running ? <><Pause size={12} /> Stop</> : <><Play size={12} /> Start</>}
      </button>
    </div>
  )
}

// Day Counter Widget Mini
function DayCounterWidgetMini({ widget }) {
  const startDate = new Date(widget.config?.startDate || widget.created_at)
  const today = new Date()
  const days = Math.floor((today - startDate) / (1000 * 60 * 60 * 24))
  
  return (
    <div className="day-counter-mini">
      <div className="day-count">{days}</div>
      <p>days</p>
    </div>
  )
}

// Note Widget Mini
function NoteWidgetMini({ widget }) {
  const content = widget.data?.content || ''
  const preview = content.slice(0, 80)
  
  return (
    <div className="note-widget-mini">
      <p className="note-preview">{preview || 'Click to add notes...'}{content.length > 80 ? '...' : ''}</p>
    </div>
  )
}

// Exam Countdown Widget Mini
function ExamCountdownWidgetMini({ widget }) {
  const targetDate = new Date(widget.config?.targetDate)
  const now = new Date()
  const days = Math.ceil((targetDate - now) / (1000 * 60 * 60 * 24))
  
  return (
    <div className={`exam-countdown-mini ${days < 7 ? 'urgent' : days < 30 ? 'warning' : ''}`}>
      <div className="exam-days">{days}</div>
      <p>days left</p>
      {days < 7 && <span className="exam-alert"><GraduationCap size={14} /> Crunch time!</span>}
    </div>
  )
}

// Main Personal Space Component
function PersonalSpace() {
  const { getAuthHeader, user } = useAuth()
  const [widgets, setWidgets] = useState([])
  const [loading, setLoading] = useState(true)
  const [contextMenu, setContextMenu] = useState(null)
  const [editingWidget, setEditingWidget] = useState(null)
  const [expandedWidget, setExpandedWidget] = useState(null)
  
  const fetchWidgets = async () => {
    try {
      const response = await fetch('/api/widgets', { headers: { ...getAuthHeader() } })
      const data = await response.json()
      if (data.success) setWidgets(data.widgets)
    } catch (err) {
      console.error('Failed to load widgets:', err)
    } finally {
      setLoading(false)
    }
  }
  
  useEffect(() => { 
    if (user) fetchWidgets() 
  }, [user])
  
  const handleContextMenu = (e, widget) => {
    e.preventDefault()
    e.stopPropagation()
    setContextMenu({ x: e.clientX, y: e.clientY, widget })
  }
  
  const deleteWidget = async (widgetId) => {
    if (!confirm('Delete this widget?')) return
    try {
      await fetch(`/api/widgets/${widgetId}`, { method: 'DELETE', headers: { ...getAuthHeader() } })
      fetchWidgets()
      setContextMenu(null)
      setExpandedWidget(null)
    } catch (err) {
      console.error('Failed to delete widget:', err)
    }
  }
  
  const duplicateWidget = async (widget) => {
    try {
      await fetch('/api/widgets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({
          widget_type: widget.widget_type,
          title: `${widget.title} (copy)`,
          config: widget.config,
          data: {}
        })
      })
      fetchWidgets()
      setContextMenu(null)
    } catch (err) {
      console.error('Failed to duplicate widget:', err)
    }
  }
  
  const togglePinWidget = async (widget) => {
    try {
      await fetch(`/api/widgets/${widget.id}/pin`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({ pinned: !widget.pinned })
      })
      fetchWidgets()
      setContextMenu(null)
    } catch (err) {
      console.error('Failed to pin widget:', err)
    }
  }
  
  const renderMiniWidget = (widget) => {
    switch (widget.widget_type) {
      case 'countdown': return <CountdownWidgetMini widget={widget} />
      case 'attendance_tracker': return <AttendanceWidgetMini widget={widget} />
      case 'habit_tracker': return <HabitWidgetMini widget={widget} />
      case 'checklist': return <ChecklistWidgetMini widget={widget} />
      case 'progress_bar': return <ProgressWidgetMini widget={widget} />
      case 'timer': return <TimerWidgetMini widget={widget} />
      case 'stopwatch': return <StopwatchWidgetMini widget={widget} />
      case 'pomodoro': return <PomodoroWidgetMini widget={widget} />
      case 'water_tracker': return <WaterWidgetMini widget={widget} onUpdate={fetchWidgets} getAuthHeader={getAuthHeader} />
      case 'mood_tracker': return <MoodWidgetMini widget={widget} onUpdate={fetchWidgets} getAuthHeader={getAuthHeader} />
      case 'study_timer': return <StudyTimerWidgetMini widget={widget} />
      case 'day_counter': return <DayCounterWidgetMini widget={widget} />
      case 'note': return <NoteWidgetMini widget={widget} />
      case 'exam_countdown': return <ExamCountdownWidgetMini widget={widget} />
      default: return <p>Unknown widget</p>
    }
  }
  
  const getWidgetIcon = (type) => {
    const Icon = WIDGET_ICONS[type] || Clock
    return <Icon size={20} />
  }
  
  // Separate pinned and unpinned widgets
  const pinnedWidgets = widgets.filter(w => w.pinned)
  const unpinnedWidgets = widgets.filter(w => !w.pinned)
  
  if (loading) {
    return (
      <div className="personal-space loading">
        <RefreshCw className="spin" size={32} />
        <p>Loading your space...</p>
      </div>
    )
  }
  
  return (
    <motion.div className="personal-space" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <div className="space-header">
        <div className="space-title">
          <Target size={24} />
          <div>
            <h2>Personal Space <Sparkles size={18} /></h2>
            <p className="space-subtitle">Your tools, trackers & more</p>
          </div>
        </div>
        <button className="refresh-btn" onClick={fetchWidgets}><RefreshCw size={18} /></button>
      </div>
      
      {/* Pinned Widgets Section */}
      {pinnedWidgets.length > 0 && (
        <div className="pinned-section">
          <h3 className="section-title"><Pin size={16} /> Pinned to Dashboard</h3>
          <div className="widgets-grid pinned">
            <AnimatePresence>
              {pinnedWidgets.map(widget => (
                <motion.div 
                  key={widget.id}
                  className={`widget-card ${widget.widget_type} pinned`}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  onClick={() => setExpandedWidget(widget)}
                  onContextMenu={(e) => handleContextMenu(e, widget)}
                >
                  <div className="pin-badge"><Pin size={12} /></div>
                  <div className="widget-header">
                    <div className="widget-icon">{getWidgetIcon(widget.widget_type)}</div>
                    <h3 className="widget-title">{widget.title}</h3>
                    <button 
                      className="widget-menu"
                      onClick={(e) => { e.stopPropagation(); handleContextMenu(e, widget) }}
                    >
                      <MoreVertical size={16} />
                    </button>
                  </div>
                  <div className="widget-content">{renderMiniWidget(widget)}</div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}
      
      <div className="widgets-container">
        {widgets.length === 0 ? (
          <div className="empty-space">
            <div className="empty-icon"><Wrench size={48} /></div>
            <h3>No widgets yet!</h3>
            <p>Ask Lumana to create trackers, countdowns, or checklists for you!</p>
            <div className="example-prompts">
              <p>Try saying:</p>
              <ul>
                <li>"Create an attendance tracker for my lectures"</li>
                <li>"Start a countdown to my exam"</li>
                <li>"Build a habit tracker for working out"</li>
                <li>"Make a pomodoro timer for studying"</li>
                <li>"Create a water tracker"</li>
                <li>"Set up a mood tracker"</li>
              </ul>
            </div>
          </div>
        ) : (
          <>
            {unpinnedWidgets.length > 0 && (
              <>
                {pinnedWidgets.length > 0 && <h3 className="section-title">All Widgets</h3>}
                <div className="widgets-grid">
                  <AnimatePresence>
                    {unpinnedWidgets.map(widget => (
                      <motion.div 
                        key={widget.id}
                        className={`widget-card ${widget.widget_type}`}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        onClick={() => setExpandedWidget(widget)}
                        onContextMenu={(e) => handleContextMenu(e, widget)}
                      >
                        <div className="widget-header">
                          <div className="widget-icon">{getWidgetIcon(widget.widget_type)}</div>
                          <h3 className="widget-title">{widget.title}</h3>
                          <button 
                            className="widget-menu"
                            onClick={(e) => { e.stopPropagation(); handleContextMenu(e, widget) }}
                          >
                            <MoreVertical size={16} />
                          </button>
                        </div>
                        <div className="widget-content">{renderMiniWidget(widget)}</div>
                        <div className="widget-footer">
                          <span className="click-hint">Click to expand</span>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </>
            )}
          </>
        )}
      </div>
      
      {/* Context Menu */}
      <AnimatePresence>
        {contextMenu && (
          <ContextMenu 
            x={contextMenu.x}
            y={contextMenu.y}
            widget={contextMenu.widget}
            onExpand={() => { setExpandedWidget(contextMenu.widget); setContextMenu(null) }}
            onEdit={() => { setEditingWidget(contextMenu.widget); setContextMenu(null) }}
            onPin={() => togglePinWidget(contextMenu.widget)}
            onDuplicate={() => duplicateWidget(contextMenu.widget)}
            onDelete={() => deleteWidget(contextMenu.widget.id)}
            onClose={() => setContextMenu(null)}
          />
        )}
      </AnimatePresence>
      
      {/* Edit Modal */}
      <AnimatePresence>
        {editingWidget && (
          <EditWidgetModal 
            widget={editingWidget}
            onClose={() => setEditingWidget(null)}
            onSave={fetchWidgets}
            getAuthHeader={getAuthHeader}
          />
        )}
      </AnimatePresence>
      
      {/* Expanded View */}
      <AnimatePresence>
        {expandedWidget && (
          <ExpandedWidget 
            widget={expandedWidget}
            onClose={() => setExpandedWidget(null)}
            onUpdate={fetchWidgets}
            onEdit={() => { setEditingWidget(expandedWidget); setExpandedWidget(null) }}
            onDelete={() => deleteWidget(expandedWidget.id)}
            getAuthHeader={getAuthHeader}
          />
        )}
      </AnimatePresence>
    </motion.div>
  )
}

export default PersonalSpace
