import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Focus, 
  X, 
  Play, 
  Pause, 
  RotateCcw,
  Volume2,
  VolumeX,
  Coffee,
  Moon,
  Timer,
  MessageCircle,
  Minimize2,
  Maximize2
} from 'lucide-react'
import './FocusMode.css'

const FOCUS_PRESETS = [
  { id: 'pomodoro', label: 'Pomodoro', minutes: 25, break: 5, icon: Coffee },
  { id: 'deep-work', label: 'Deep Work', minutes: 90, break: 15, icon: Focus },
  { id: 'quick', label: 'Quick Focus', minutes: 15, break: 3, icon: Timer },
  { id: 'custom', label: 'Custom', minutes: null, break: null, icon: Timer }
]

export default function FocusMode({ isActive, onClose, onChatOpen }) {
  const [preset, setPreset] = useState(FOCUS_PRESETS[0])
  const [customMinutes, setCustomMinutes] = useState(30)
  const [isRunning, setIsRunning] = useState(false)
  const [isBreak, setIsBreak] = useState(false)
  const [secondsLeft, setSecondsLeft] = useState(FOCUS_PRESETS[0].minutes * 60)
  const [totalSeconds, setTotalSeconds] = useState(FOCUS_PRESETS[0].minutes * 60)
  const [sessionsCompleted, setSessionsCompleted] = useState(0)
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [isMinimized, setIsMinimized] = useState(false)
  const audioRef = useRef(null)
  const tickRef = useRef(null)

  useEffect(() => {
    // Initialize audio
    audioRef.current = new Audio()
    return () => {
      if (tickRef.current) clearInterval(tickRef.current)
    }
  }, [])

  useEffect(() => {
    if (isRunning && secondsLeft > 0) {
      tickRef.current = setInterval(() => {
        setSecondsLeft(prev => {
          if (prev <= 1) {
            handleTimerComplete()
            return 0
          }
          return prev - 1
        })
      }, 1000)
    } else {
      if (tickRef.current) clearInterval(tickRef.current)
    }
    return () => {
      if (tickRef.current) clearInterval(tickRef.current)
    }
  }, [isRunning])

  const handleTimerComplete = () => {
    setIsRunning(false)
    if (soundEnabled) {
      playSound('complete')
    }
    
    // Show browser notification
    if (Notification.permission === 'granted') {
      new Notification(isBreak ? 'Break Over!' : 'Focus Session Complete!', {
        body: isBreak ? 'Time to get back to work! 💪' : 'Great job! Take a break 🎉',
        icon: '/icons/icon-192x192.png'
      })
    }

    if (!isBreak) {
      setSessionsCompleted(prev => prev + 1)
      // Automatically start break
      if (preset.break) {
        setIsBreak(true)
        const breakSeconds = preset.break * 60
        setSecondsLeft(breakSeconds)
        setTotalSeconds(breakSeconds)
        setTimeout(() => setIsRunning(true), 2000)
      }
    } else {
      // End of break, ready for next session
      setIsBreak(false)
      const workMinutes = preset.id === 'custom' ? customMinutes : preset.minutes
      setSecondsLeft(workMinutes * 60)
      setTotalSeconds(workMinutes * 60)
    }
  }

  const playSound = (type) => {
    if (!audioRef.current || !soundEnabled) return
    
    // Use Web Audio API to generate sounds
    const audioContext = new (window.AudioContext || window.webkitAudioContext)()
    const oscillator = audioContext.createOscillator()
    const gainNode = audioContext.createGain()
    
    oscillator.connect(gainNode)
    gainNode.connect(audioContext.destination)
    
    if (type === 'complete') {
      // Cheerful completion sound
      oscillator.frequency.setValueAtTime(523.25, audioContext.currentTime) // C5
      oscillator.frequency.setValueAtTime(659.25, audioContext.currentTime + 0.1) // E5
      oscillator.frequency.setValueAtTime(783.99, audioContext.currentTime + 0.2) // G5
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5)
      oscillator.start(audioContext.currentTime)
      oscillator.stop(audioContext.currentTime + 0.5)
    } else if (type === 'tick') {
      oscillator.frequency.setValueAtTime(1000, audioContext.currentTime)
      gainNode.gain.setValueAtTime(0.1, audioContext.currentTime)
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.05)
      oscillator.start(audioContext.currentTime)
      oscillator.stop(audioContext.currentTime + 0.05)
    }
  }

  const selectPreset = (newPreset) => {
    setPreset(newPreset)
    setIsRunning(false)
    setIsBreak(false)
    const minutes = newPreset.id === 'custom' ? customMinutes : newPreset.minutes
    setSecondsLeft(minutes * 60)
    setTotalSeconds(minutes * 60)
  }

  const toggleTimer = () => {
    if (!isRunning && secondsLeft === 0) {
      // Reset timer
      const minutes = preset.id === 'custom' ? customMinutes : preset.minutes
      setSecondsLeft(minutes * 60)
      setTotalSeconds(minutes * 60)
    }
    setIsRunning(!isRunning)
  }

  const resetTimer = () => {
    setIsRunning(false)
    setIsBreak(false)
    const minutes = preset.id === 'custom' ? customMinutes : preset.minutes
    setSecondsLeft(minutes * 60)
    setTotalSeconds(minutes * 60)
  }

  const formatTime = (secs) => {
    const mins = Math.floor(secs / 60)
    const remainingSecs = secs % 60
    return `${String(mins).padStart(2, '0')}:${String(remainingSecs).padStart(2, '0')}`
  }

  const progress = totalSeconds > 0 ? ((totalSeconds - secondsLeft) / totalSeconds) * 100 : 0

  if (!isActive) return null

  if (isMinimized) {
    return (
      <motion.div 
        className="focus-mode-mini"
        initial={{ opacity: 0, x: 100 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 100 }}
        onClick={() => setIsMinimized(false)}
      >
        <div className={`mini-timer ${isBreak ? 'break' : ''}`}>
          <Focus size={16} />
          <span>{formatTime(secondsLeft)}</span>
          {isRunning && <div className="mini-pulse" />}
        </div>
      </motion.div>
    )
  }

  return (
    <AnimatePresence>
      <motion.div 
        className={`focus-mode-overlay ${isBreak ? 'break-mode' : ''}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <motion.div 
          className="focus-mode-container"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
        >
          {/* Header */}
          <div className="focus-header">
            <div className="focus-title">
              <Focus size={24} />
              <h2>{isBreak ? 'Break Time' : 'Focus Mode'}</h2>
            </div>
            <div className="focus-controls">
              <button 
                className="focus-btn icon-btn"
                onClick={() => setSoundEnabled(!soundEnabled)}
                title={soundEnabled ? 'Mute' : 'Unmute'}
              >
                {soundEnabled ? <Volume2 size={20} /> : <VolumeX size={20} />}
              </button>
              <button 
                className="focus-btn icon-btn"
                onClick={() => setIsMinimized(true)}
                title="Minimize"
              >
                <Minimize2 size={20} />
              </button>
              <button 
                className="focus-btn icon-btn close"
                onClick={onClose}
                title="Exit Focus Mode"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {/* Timer Display */}
          <div className="focus-timer-section">
            <div className="timer-ring">
              <svg viewBox="0 0 200 200">
                <circle 
                  cx="100" cy="100" r="90" 
                  className="timer-ring-bg"
                />
                <circle 
                  cx="100" cy="100" r="90" 
                  className="timer-ring-progress"
                  style={{ 
                    strokeDasharray: `${2 * Math.PI * 90}`,
                    strokeDashoffset: `${2 * Math.PI * 90 * (1 - progress / 100)}`
                  }}
                />
              </svg>
              <div className="timer-display">
                <span className="timer-time">{formatTime(secondsLeft)}</span>
                <span className="timer-label">
                  {isBreak ? 'Break' : isRunning ? 'Focusing...' : 'Ready'}
                </span>
              </div>
            </div>

            <div className="timer-actions">
              <button 
                className="timer-action-btn secondary"
                onClick={resetTimer}
                disabled={!isRunning && secondsLeft === totalSeconds}
              >
                <RotateCcw size={20} />
              </button>
              <button 
                className={`timer-action-btn primary ${isRunning ? 'running' : ''}`}
                onClick={toggleTimer}
              >
                {isRunning ? <Pause size={28} /> : <Play size={28} />}
              </button>
              <button 
                className="timer-action-btn secondary"
                onClick={onChatOpen}
                title="Quick chat"
              >
                <MessageCircle size={20} />
              </button>
            </div>
          </div>

          {/* Presets */}
          <div className="focus-presets">
            <h3>Session Type</h3>
            <div className="presets-grid">
              {FOCUS_PRESETS.map((p) => (
                <button
                  key={p.id}
                  className={`preset-btn ${preset.id === p.id ? 'active' : ''}`}
                  onClick={() => selectPreset(p)}
                  disabled={isRunning}
                >
                  <p.icon size={18} />
                  <span>{p.label}</span>
                  {p.minutes && <small>{p.minutes} min</small>}
                </button>
              ))}
            </div>

            {preset.id === 'custom' && (
              <div className="custom-time-input">
                <input
                  type="number"
                  min="1"
                  max="180"
                  value={customMinutes}
                  onChange={(e) => {
                    const val = Math.max(1, Math.min(180, parseInt(e.target.value) || 1))
                    setCustomMinutes(val)
                    if (!isRunning) {
                      setSecondsLeft(val * 60)
                      setTotalSeconds(val * 60)
                    }
                  }}
                  disabled={isRunning}
                />
                <span>minutes</span>
              </div>
            )}
          </div>

          {/* Stats */}
          <div className="focus-stats">
            <div className="stat">
              <span className="stat-value">{sessionsCompleted}</span>
              <span className="stat-label">Sessions</span>
            </div>
            <div className="stat">
              <span className="stat-value">{sessionsCompleted * (preset.minutes || customMinutes)}</span>
              <span className="stat-label">Minutes</span>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
