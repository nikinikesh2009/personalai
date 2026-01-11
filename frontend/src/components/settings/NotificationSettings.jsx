import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  ArrowLeft, 
  Bell, 
  MessageSquare, 
  Mail, 
  Smartphone,
  Calendar,
  Zap,
  Volume2,
  VolumeX,
  CheckCircle,
  AlertCircle,
  Loader,
  Clock,
  Moon
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import './SettingsSubpage.css'

function NotificationSettings({ onBack }) {
  const { getAuthHeader } = useAuth()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState(null)
  const [settings, setSettings] = useState({
    pushEnabled: true,
    emailEnabled: true,
    soundEnabled: true,
    messages: true,
    reminders: true,
    insights: true,
    tasks: true,
    streaks: true,
    updates: false,
    marketing: false,
    quietHoursEnabled: false,
    quietHoursStart: '22:00',
    quietHoursEnd: '08:00'
  })

  // Fetch settings on mount
  useEffect(() => {
    fetchSettings()
  }, [])

  const fetchSettings = async () => {
    try {
      const response = await fetch('/api/notifications/settings', {
        headers: getAuthHeader()
      })
      const data = await response.json()
      
      if (data.success) {
        setSettings(data.settings)
      }
    } catch (error) {
      console.error('Failed to fetch notification settings:', error)
      setMessage({ type: 'error', text: 'Failed to load settings' })
    } finally {
      setLoading(false)
    }
  }

  const toggleSetting = async (key) => {
    const newValue = !settings[key]
    
    // Optimistic update
    setSettings(prev => ({ ...prev, [key]: newValue }))
    setSaving(true)
    
    try {
      const response = await fetch(`/api/notifications/settings/${key}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeader()
        },
        body: JSON.stringify({ value: newValue })
      })
      
      const data = await response.json()
      
      if (data.success) {
        setMessage({ type: 'success', text: 'Setting updated!' })
        setTimeout(() => setMessage(null), 2000)
      } else {
        // Revert on failure
        setSettings(prev => ({ ...prev, [key]: !newValue }))
        setMessage({ type: 'error', text: 'Failed to update setting' })
      }
    } catch (error) {
      console.error('Failed to toggle setting:', error)
      setSettings(prev => ({ ...prev, [key]: !newValue }))
      setMessage({ type: 'error', text: 'Failed to update setting' })
    } finally {
      setSaving(false)
    }
  }

  const updateQuietHours = async (field, value) => {
    setSettings(prev => ({ ...prev, [field]: value }))
    
    try {
      await fetch('/api/notifications/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeader()
        },
        body: JSON.stringify({
          ...settings,
          [field]: value
        })
      })
    } catch (error) {
      console.error('Failed to update quiet hours:', error)
    }
  }

  const requestPushPermission = async () => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission()
      if (permission === 'granted') {
        setMessage({ type: 'success', text: 'Push notifications enabled!' })
        toggleSetting('pushEnabled')
      } else {
        setMessage({ type: 'error', text: 'Push notifications denied by browser' })
      }
    } else {
      setMessage({ type: 'error', text: 'Push notifications not supported' })
    }
  }

  if (loading) {
    return (
      <div className="settings-subpage">
        <div className="subpage-header">
          <button className="back-btn" onClick={onBack}>
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1>Notifications</h1>
            <p>Loading settings...</p>
          </div>
        </div>
        <div className="loading-container" style={{ padding: '3rem', textAlign: 'center' }}>
          <Loader className="spin" size={32} style={{ animation: 'spin 1s linear infinite' }} />
        </div>
      </div>
    )
  }

  return (
    <motion.div 
      className="settings-subpage"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
    >
      <div className="subpage-header">
        <button className="back-btn" onClick={onBack}>
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1>Notifications</h1>
          <p>Choose what you want to be notified about</p>
        </div>
      </div>

      <AnimatePresence>
        {message && (
          <motion.div 
            className={`message ${message.type}`}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            {message.type === 'success' ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
            {message.text}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="subpage-content">
        {/* Main Toggles */}
        <div className="settings-card">
          <div className="card-header">
            <Bell size={20} />
            <h3>Notification Channels</h3>
          </div>
          
          <div className="preference-list">
            <div className="preference-item">
              <div className="preference-info">
                <Smartphone size={18} />
                <div>
                  <span className="preference-label">Push Notifications</span>
                  <span className="preference-desc">Receive notifications on this device</span>
                </div>
              </div>
              <motion.div 
                className={`toggle ${settings.pushEnabled ? 'active' : ''}`}
                onClick={() => settings.pushEnabled ? toggleSetting('pushEnabled') : requestPushPermission()}
                whileTap={{ scale: 0.95 }}
              >
                <div className="toggle-knob"></div>
              </motion.div>
            </div>
            
            <div className="preference-item">
              <div className="preference-info">
                <Mail size={18} />
                <div>
                  <span className="preference-label">Email Notifications</span>
                  <span className="preference-desc">Get important updates via email</span>
                </div>
              </div>
              <motion.div 
                className={`toggle ${settings.emailEnabled ? 'active' : ''}`}
                onClick={() => toggleSetting('emailEnabled')}
                whileTap={{ scale: 0.95 }}
              >
                <div className="toggle-knob"></div>
              </motion.div>
            </div>
            
            <div className="preference-item">
              <div className="preference-info">
                {settings.soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
                <div>
                  <span className="preference-label">Sound</span>
                  <span className="preference-desc">Play sound for notifications</span>
                </div>
              </div>
              <motion.div 
                className={`toggle ${settings.soundEnabled ? 'active' : ''}`}
                onClick={() => toggleSetting('soundEnabled')}
                whileTap={{ scale: 0.95 }}
              >
                <div className="toggle-knob"></div>
              </motion.div>
            </div>
          </div>
        </div>

        {/* Notification Types */}
        <div className="settings-card">
          <div className="card-header">
            <MessageSquare size={20} />
            <h3>Notification Types</h3>
          </div>
          <p className="card-description">Choose which notifications you want to receive</p>
          
          <div className="preference-list">
            <div className="preference-item">
              <div className="preference-info">
                <MessageSquare size={18} />
                <div>
                  <span className="preference-label">AI Messages</span>
                  <span className="preference-desc">Responses from Lumana</span>
                </div>
              </div>
              <motion.div 
                className={`toggle ${settings.messages ? 'active' : ''}`}
                onClick={() => toggleSetting('messages')}
                whileTap={{ scale: 0.95 }}
              >
                <div className="toggle-knob"></div>
              </motion.div>
            </div>
            
            <div className="preference-item">
              <div className="preference-info">
                <Calendar size={18} />
                <div>
                  <span className="preference-label">Reminders</span>
                  <span className="preference-desc">Task and event reminders</span>
                </div>
              </div>
              <motion.div 
                className={`toggle ${settings.reminders ? 'active' : ''}`}
                onClick={() => toggleSetting('reminders')}
                whileTap={{ scale: 0.95 }}
              >
                <div className="toggle-knob"></div>
              </motion.div>
            </div>
            
            <div className="preference-item">
              <div className="preference-info">
                <Zap size={18} />
                <div>
                  <span className="preference-label">Insights</span>
                  <span className="preference-desc">Weekly summaries and AI insights</span>
                </div>
              </div>
              <motion.div 
                className={`toggle ${settings.insights ? 'active' : ''}`}
                onClick={() => toggleSetting('insights')}
                whileTap={{ scale: 0.95 }}
              >
                <div className="toggle-knob"></div>
              </motion.div>
            </div>

            <div className="preference-item">
              <div className="preference-info">
                <CheckCircle size={18} />
                <div>
                  <span className="preference-label">Task Updates</span>
                  <span className="preference-desc">Task completions and deadlines</span>
                </div>
              </div>
              <motion.div 
                className={`toggle ${settings.tasks ? 'active' : ''}`}
                onClick={() => toggleSetting('tasks')}
                whileTap={{ scale: 0.95 }}
              >
                <div className="toggle-knob"></div>
              </motion.div>
            </div>
            
            <div className="preference-item">
              <div className="preference-info">
                <Zap size={18} />
                <div>
                  <span className="preference-label">Streak Alerts</span>
                  <span className="preference-desc">Don't lose your streaks!</span>
                </div>
              </div>
              <motion.div 
                className={`toggle ${settings.streaks ? 'active' : ''}`}
                onClick={() => toggleSetting('streaks')}
                whileTap={{ scale: 0.95 }}
              >
                <div className="toggle-knob"></div>
              </motion.div>
            </div>

            <div className="preference-item">
              <div className="preference-info">
                <Bell size={18} />
                <div>
                  <span className="preference-label">Product Updates</span>
                  <span className="preference-desc">New features and improvements</span>
                </div>
              </div>
              <motion.div 
                className={`toggle ${settings.updates ? 'active' : ''}`}
                onClick={() => toggleSetting('updates')}
                whileTap={{ scale: 0.95 }}
              >
                <div className="toggle-knob"></div>
              </motion.div>
            </div>

            <div className="preference-item">
              <div className="preference-info">
                <Mail size={18} />
                <div>
                  <span className="preference-label">Marketing</span>
                  <span className="preference-desc">Tips, offers, and promotions</span>
                </div>
              </div>
              <motion.div 
                className={`toggle ${settings.marketing ? 'active' : ''}`}
                onClick={() => toggleSetting('marketing')}
                whileTap={{ scale: 0.95 }}
              >
                <div className="toggle-knob"></div>
              </motion.div>
            </div>
          </div>
        </div>

        {/* Quiet Hours */}
        <div className="settings-card">
          <div className="card-header">
            <Moon size={20} />
            <h3>Quiet Hours</h3>
          </div>
          <p className="card-description">
            Set times when you don't want to receive notifications
          </p>
          
          <div className="preference-item" style={{ paddingTop: '1rem' }}>
            <div className="preference-info">
              <Clock size={18} />
              <div>
                <span className="preference-label">Enable Quiet Hours</span>
                <span className="preference-desc">Pause notifications during set hours</span>
              </div>
            </div>
            <motion.div 
              className={`toggle ${settings.quietHoursEnabled ? 'active' : ''}`}
              onClick={() => toggleSetting('quietHoursEnabled')}
              whileTap={{ scale: 0.95 }}
            >
              <div className="toggle-knob"></div>
            </motion.div>
          </div>
          
          <AnimatePresence>
            {settings.quietHoursEnabled && (
              <motion.div 
                className="quiet-hours"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
              >
                <div className="time-range">
                  <div className="time-input">
                    <label>From</label>
                    <input 
                      type="time" 
                      value={settings.quietHoursStart} 
                      onChange={(e) => updateQuietHours('quietHoursStart', e.target.value)}
                    />
                  </div>
                  <span className="time-separator">to</span>
                  <div className="time-input">
                    <label>To</label>
                    <input 
                      type="time" 
                      value={settings.quietHoursEnd}
                      onChange={(e) => updateQuietHours('quietHoursEnd', e.target.value)}
                    />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Test Notification */}
        <div className="settings-card">
          <div className="card-header">
            <Bell size={20} />
            <h3>Test Notifications</h3>
          </div>
          <p className="card-description">
            Send a test notification to make sure everything is working
          </p>
          <button 
            className="primary-btn"
            style={{ marginTop: '1rem' }}
            onClick={async () => {
              try {
                // Browser notification
                if (settings.pushEnabled && 'Notification' in window && Notification.permission === 'granted') {
                  new Notification('Lumana Test', {
                    body: 'Notifications are working! 🎉',
                    icon: '/lumana-icon.png'
                  })
                }
                
                // Also create in database
                await fetch('/api/notifications', {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    ...getAuthHeader()
                  },
                  body: JSON.stringify({
                    type: 'system',
                    title: 'Test Notification',
                    body: 'This is a test notification from Lumana!',
                    icon: 'bell'
                  })
                })
                
                setMessage({ type: 'success', text: 'Test notification sent!' })
                setTimeout(() => setMessage(null), 3000)
              } catch (error) {
                setMessage({ type: 'error', text: 'Failed to send test notification' })
              }
            }}
          >
            <Bell size={18} />
            Send Test Notification
          </button>
        </div>
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .spin {
          animation: spin 1s linear infinite;
        }
      `}</style>
    </motion.div>
  )
}

export default NotificationSettings
