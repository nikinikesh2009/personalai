import { useState } from 'react'
import { motion } from 'framer-motion'
import { 
  ArrowLeft, 
  Smartphone,
  Monitor,
  Globe,
  Clock,
  MapPin,
  LogOut,
  Shield,
  AlertTriangle
} from 'lucide-react'
import './SettingsSubpage.css'

function ActiveSessions({ onBack }) {
  const [sessions, setSessions] = useState([
    {
      id: 1,
      device: 'Windows PC',
      browser: 'Chrome',
      icon: Monitor,
      location: 'New York, USA',
      ip: '192.168.1.xxx',
      lastActive: 'Now',
      current: true
    },
    {
      id: 2,
      device: 'iPhone 14',
      browser: 'Safari',
      icon: Smartphone,
      location: 'New York, USA',
      ip: '192.168.1.xxx',
      lastActive: '2 hours ago',
      current: false
    },
    {
      id: 3,
      device: 'MacBook Pro',
      browser: 'Firefox',
      icon: Monitor,
      location: 'Boston, USA',
      ip: '10.0.0.xxx',
      lastActive: '1 day ago',
      current: false
    },
    {
      id: 4,
      device: 'Android Phone',
      browser: 'Chrome Mobile',
      icon: Smartphone,
      location: 'Unknown',
      ip: '203.0.113.xxx',
      lastActive: '3 days ago',
      current: false
    }
  ])

  const handleRevokeSession = (sessionId) => {
    setSessions(sessions.filter(s => s.id !== sessionId))
  }

  const handleRevokeAll = () => {
    setSessions(sessions.filter(s => s.current))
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
          <h1>Active Sessions</h1>
          <p>Manage devices that are signed in to your account</p>
        </div>
      </div>

      <div className="subpage-content">
        {/* Security Alert */}
        {sessions.some(s => s.location === 'Unknown') && (
          <motion.div 
            className="settings-card warning-card"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <AlertTriangle size={20} />
            <div>
              <h4>Unrecognized Device Detected</h4>
              <p>We noticed a login from an unknown location. If this wasn't you, revoke the session immediately.</p>
            </div>
          </motion.div>
        )}

        {/* Current Session */}
        <div className="settings-card">
          <div className="card-header">
            <Shield size={20} />
            <h3>Current Session</h3>
          </div>
          
          {sessions.filter(s => s.current).map(session => (
            <div key={session.id} className="session-item current">
              <div className="session-icon">
                <session.icon size={24} />
              </div>
              <div className="session-info">
                <div className="session-device">
                  <span className="device-name">{session.device}</span>
                  <span className="current-badge">This device</span>
                </div>
                <div className="session-details">
                  <span><Globe size={14} /> {session.browser}</span>
                  <span><MapPin size={14} /> {session.location}</span>
                  <span><Clock size={14} /> {session.lastActive}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Other Sessions */}
        <div className="settings-card">
          <div className="card-header">
            <Smartphone size={20} />
            <h3>Other Sessions</h3>
            {sessions.filter(s => !s.current).length > 0 && (
              <button 
                className="revoke-all-btn"
                onClick={handleRevokeAll}
              >
                Revoke All
              </button>
            )}
          </div>
          
          {sessions.filter(s => !s.current).length === 0 ? (
            <p className="no-sessions">No other active sessions</p>
          ) : (
            <div className="sessions-list">
              {sessions.filter(s => !s.current).map(session => (
                <motion.div 
                  key={session.id} 
                  className={`session-item ${session.location === 'Unknown' ? 'suspicious' : ''}`}
                  initial={{ opacity: 1 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <div className="session-icon">
                    <session.icon size={24} />
                  </div>
                  <div className="session-info">
                    <div className="session-device">
                      <span className="device-name">{session.device}</span>
                      {session.location === 'Unknown' && (
                        <span className="warning-badge">Unknown Location</span>
                      )}
                    </div>
                    <div className="session-details">
                      <span><Globe size={14} /> {session.browser}</span>
                      <span><MapPin size={14} /> {session.location}</span>
                      <span><Clock size={14} /> {session.lastActive}</span>
                    </div>
                  </div>
                  <button 
                    className="revoke-btn"
                    onClick={() => handleRevokeSession(session.id)}
                  >
                    <LogOut size={16} />
                    Revoke
                  </button>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Security Tips */}
        <div className="settings-card info-card">
          <h4>🔒 Security Tips</h4>
          <ul>
            <li>Regularly review your active sessions</li>
            <li>Revoke access from devices you don't recognize</li>
            <li>Enable two-factor authentication for extra security</li>
            <li>Use strong, unique passwords</li>
          </ul>
        </div>
      </div>
    </motion.div>
  )
}

export default ActiveSessions
