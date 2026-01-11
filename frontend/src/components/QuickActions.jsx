import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Zap, 
  Timer, 
  Smile, 
  Droplet, 
  BookOpen, 
  CheckSquare,
  Coffee,
  Moon,
  Sun,
  Target,
  Flame,
  StickyNote,
  X,
  Clock,
  Play,
  Plus
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import './QuickActions.css'

const QUICK_ACTIONS = [
  {
    id: 'timer-5',
    icon: Timer,
    label: '5 min timer',
    color: '#6366f1',
    action: 'timer',
    config: { minutes: 5 }
  },
  {
    id: 'timer-25',
    icon: Coffee,
    label: 'Pomodoro',
    color: '#ec4899',
    action: 'timer',
    config: { minutes: 25, type: 'pomodoro' }
  },
  {
    id: 'log-mood',
    icon: Smile,
    label: 'Log mood',
    color: '#f59e0b',
    action: 'mood'
  },
  {
    id: 'log-water',
    icon: Droplet,
    label: 'Log water',
    color: '#3b82f6',
    action: 'water'
  },
  {
    id: 'start-study',
    icon: BookOpen,
    label: 'Study session',
    color: '#10b981',
    action: 'study'
  },
  {
    id: 'quick-task',
    icon: CheckSquare,
    label: 'Quick task',
    color: '#8b5cf6',
    action: 'task'
  },
  {
    id: 'quick-note',
    icon: StickyNote,
    label: 'Quick note',
    color: '#f97316',
    action: 'note'
  },
  {
    id: 'log-habit',
    icon: Flame,
    label: 'Log habit',
    color: '#ef4444',
    action: 'habit'
  }
]

const MOODS = [
  { emoji: '😊', label: 'Happy', value: 'happy' },
  { emoji: '😌', label: 'Calm', value: 'calm' },
  { emoji: '😐', label: 'Neutral', value: 'neutral' },
  { emoji: '😔', label: 'Sad', value: 'sad' },
  { emoji: '😤', label: 'Frustrated', value: 'frustrated' },
  { emoji: '😴', label: 'Tired', value: 'tired' },
  { emoji: '🤩', label: 'Excited', value: 'excited' },
  { emoji: '😰', label: 'Anxious', value: 'anxious' }
]

export default function QuickActions({ isOpen, onClose, onActionComplete }) {
  const { getAuthHeader } = useAuth()
  const [activeAction, setActiveAction] = useState(null)
  const [loading, setLoading] = useState(false)
  const [customMinutes, setCustomMinutes] = useState(10)
  const [noteContent, setNoteContent] = useState('')
  const [taskContent, setTaskContent] = useState('')
  const noteInputRef = useRef(null)
  const taskInputRef = useRef(null)

  useEffect(() => {
    if (activeAction === 'note' && noteInputRef.current) {
      noteInputRef.current.focus()
    }
    if (activeAction === 'task' && taskInputRef.current) {
      taskInputRef.current.focus()
    }
  }, [activeAction])

  const handleAction = async (action) => {
    if (action.action === 'mood' || action.action === 'note' || action.action === 'task') {
      setActiveAction(action.action)
      return
    }

    setLoading(true)
    try {
      if (action.action === 'timer') {
        // Create a countdown widget
        await fetch('/api/widgets', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
          body: JSON.stringify({
            widget_type: action.config.type === 'pomodoro' ? 'pomodoro' : 'countdown',
            title: action.config.type === 'pomodoro' ? 'Pomodoro Session' : `${action.config.minutes} min timer`,
            config: {
              targetDate: new Date(Date.now() + action.config.minutes * 60 * 1000).toISOString(),
              minutes: action.config.minutes
            }
          })
        })
        showToast(`${action.config.minutes} minute timer started! ⏱️`)
      } else if (action.action === 'water') {
        // Log water intake
        await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
          body: JSON.stringify({ message: 'I just drank a glass of water' })
        })
        showToast('Water logged! 💧 Stay hydrated!')
      } else if (action.action === 'study') {
        // Start study timer
        await fetch('/api/widgets', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
          body: JSON.stringify({
            widget_type: 'study_timer',
            title: 'Study Session',
            config: { subject: 'General Study' },
            data: { isRunning: true, startedAt: new Date().toISOString() }
          })
        })
        showToast('Study session started! 📚 Focus mode activated!')
      } else if (action.action === 'habit') {
        // Log habit completion
        await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
          body: JSON.stringify({ message: 'I completed my daily habit' })
        })
        showToast('Habit logged! 🔥 Keep the streak going!')
      }

      onActionComplete?.()
      onClose()
    } catch (error) {
      console.error('Quick action failed:', error)
      showToast('Something went wrong. Try again!')
    } finally {
      setLoading(false)
    }
  }

  const handleMoodLog = async (mood) => {
    setLoading(true)
    try {
      await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({ message: `I'm feeling ${mood.value} today ${mood.emoji}` })
      })
      showToast(`Mood logged: ${mood.emoji} ${mood.label}`)
      onActionComplete?.()
      onClose()
    } catch (error) {
      console.error('Failed to log mood:', error)
    } finally {
      setLoading(false)
      setActiveAction(null)
    }
  }

  const handleQuickNote = async () => {
    if (!noteContent.trim()) return
    setLoading(true)
    try {
      await fetch('/api/widgets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({
          widget_type: 'note',
          title: 'Quick Note',
          config: { name: 'Quick Note' },
          data: { content: noteContent, lastUpdated: new Date().toISOString() }
        })
      })
      showToast('Note saved! 📝')
      setNoteContent('')
      onActionComplete?.()
      onClose()
    } catch (error) {
      console.error('Failed to save note:', error)
    } finally {
      setLoading(false)
      setActiveAction(null)
    }
  }

  const handleQuickTask = async () => {
    if (!taskContent.trim()) return
    setLoading(true)
    try {
      await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({ 
          title: taskContent,
          naturalLanguage: taskContent
        })
      })
      showToast('Task added! ✅')
      setTaskContent('')
      onActionComplete?.()
      onClose()
    } catch (error) {
      console.error('Failed to add task:', error)
    } finally {
      setLoading(false)
      setActiveAction(null)
    }
  }

  const handleCustomTimer = async () => {
    setLoading(true)
    try {
      await fetch('/api/widgets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({
          widget_type: 'countdown',
          title: `${customMinutes} min timer`,
          config: {
            targetDate: new Date(Date.now() + customMinutes * 60 * 1000).toISOString(),
            minutes: customMinutes
          }
        })
      })
      showToast(`${customMinutes} minute timer started! ⏱️`)
      onActionComplete?.()
      onClose()
    } catch (error) {
      console.error('Failed to start timer:', error)
    } finally {
      setLoading(false)
    }
  }

  const showToast = (message) => {
    // Create a simple toast notification
    const toast = document.createElement('div')
    toast.className = 'quick-toast'
    toast.textContent = message
    document.body.appendChild(toast)
    
    setTimeout(() => {
      toast.classList.add('show')
    }, 10)
    
    setTimeout(() => {
      toast.classList.remove('show')
      setTimeout(() => toast.remove(), 300)
    }, 3000)
  }

  if (!isOpen) return null

  return (
    <AnimatePresence>
      <motion.div 
        className="quick-actions-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <motion.div 
          className="quick-actions-panel"
          initial={{ opacity: 0, y: 50, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 50, scale: 0.95 }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="quick-actions-header">
            <div className="header-content">
              <Zap size={20} />
              <h3>Quick Actions</h3>
            </div>
            <button className="close-btn" onClick={onClose}>
              <X size={20} />
            </button>
          </div>

          {!activeAction && (
            <>
              <div className="quick-actions-grid">
                {QUICK_ACTIONS.map((action) => (
                  <motion.button
                    key={action.id}
                    className="quick-action-btn"
                    style={{ '--action-color': action.color }}
                    onClick={() => handleAction(action)}
                    disabled={loading}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <div className="action-icon">
                      <action.icon size={24} />
                    </div>
                    <span className="action-label">{action.label}</span>
                  </motion.button>
                ))}
              </div>

              <div className="custom-timer-section">
                <h4><Clock size={16} /> Custom Timer</h4>
                <div className="custom-timer-controls">
                  <input
                    type="number"
                    min="1"
                    max="180"
                    value={customMinutes}
                    onChange={(e) => setCustomMinutes(Math.max(1, Math.min(180, parseInt(e.target.value) || 1)))}
                    className="timer-input"
                  />
                  <span className="timer-label">minutes</span>
                  <button 
                    className="start-timer-btn"
                    onClick={handleCustomTimer}
                    disabled={loading}
                  >
                    <Play size={16} /> Start
                  </button>
                </div>
              </div>
            </>
          )}

          {activeAction === 'mood' && (
            <motion.div 
              className="mood-selector"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <button className="back-btn" onClick={() => setActiveAction(null)}>
                ← Back
              </button>
              <h4>How are you feeling?</h4>
              <div className="mood-grid">
                {MOODS.map((mood) => (
                  <button
                    key={mood.value}
                    className="mood-btn"
                    onClick={() => handleMoodLog(mood)}
                    disabled={loading}
                  >
                    <span className="mood-emoji">{mood.emoji}</span>
                    <span className="mood-label">{mood.label}</span>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {activeAction === 'note' && (
            <motion.div 
              className="note-input-section"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <button className="back-btn" onClick={() => setActiveAction(null)}>
                ← Back
              </button>
              <h4>Quick Note</h4>
              <textarea
                ref={noteInputRef}
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Type your note..."
                className="note-textarea"
                rows={4}
              />
              <button 
                className="save-btn"
                onClick={handleQuickNote}
                disabled={loading || !noteContent.trim()}
              >
                Save Note
              </button>
            </motion.div>
          )}

          {activeAction === 'task' && (
            <motion.div 
              className="task-input-section"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <button className="back-btn" onClick={() => setActiveAction(null)}>
                ← Back
              </button>
              <h4>Quick Task</h4>
              <input
                ref={taskInputRef}
                type="text"
                value={taskContent}
                onChange={(e) => setTaskContent(e.target.value)}
                placeholder="What do you need to do?"
                className="task-input"
                onKeyDown={(e) => e.key === 'Enter' && handleQuickTask()}
              />
              <button 
                className="save-btn"
                onClick={handleQuickTask}
                disabled={loading || !taskContent.trim()}
              >
                Add Task
              </button>
            </motion.div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
