import { useState } from 'react'
import { motion } from 'framer-motion'
import { 
  ArrowLeft, 
  Mail, 
  Check, 
  AlertCircle,
  Shield,
  Send
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import './SettingsSubpage.css'

function EmailSettings({ onBack }) {
  const { user } = useAuth()
  const [email, setEmail] = useState(user?.email || '')
  const [newEmail, setNewEmail] = useState('')
  const [verificationSent, setVerificationSent] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState(null)

  const handleChangeEmail = async (e) => {
    e.preventDefault()
    if (!newEmail || newEmail === email) return

    setIsLoading(true)
    setMessage(null)

    // Simulate API call
    setTimeout(() => {
      setVerificationSent(true)
      setMessage({ type: 'success', text: 'Verification email sent to your new address!' })
      setIsLoading(false)
    }, 1500)
  }

  const handleResendVerification = () => {
    setIsLoading(true)
    setTimeout(() => {
      setMessage({ type: 'success', text: 'Verification email resent!' })
      setIsLoading(false)
    }, 1000)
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
          <h1>Email Settings</h1>
          <p>Manage your email address and preferences</p>
        </div>
      </div>

      <div className="subpage-content">
        {/* Current Email */}
        <div className="settings-card">
          <div className="card-header">
            <Mail size={20} />
            <h3>Current Email</h3>
          </div>
          <div className="email-display">
            <span className="email-address">{email}</span>
            <span className="email-badge verified">
              <Check size={14} />
              Verified
            </span>
          </div>
        </div>

        {/* Change Email */}
        <div className="settings-card">
          <div className="card-header">
            <Send size={20} />
            <h3>Change Email Address</h3>
          </div>
          <p className="card-description">
            Enter a new email address. We'll send a verification link to confirm the change.
          </p>
          
          <form onSubmit={handleChangeEmail} className="email-form">
            <div className="form-group">
              <label>New Email Address</label>
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="Enter new email address"
                disabled={isLoading}
              />
            </div>
            
            {message && (
              <motion.div 
                className={`message ${message.type}`}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
              >
                {message.type === 'success' ? <Check size={16} /> : <AlertCircle size={16} />}
                {message.text}
              </motion.div>
            )}

            <button 
              type="submit" 
              className="primary-btn"
              disabled={isLoading || !newEmail || newEmail === email}
            >
              {isLoading ? 'Sending...' : 'Send Verification Email'}
            </button>
          </form>
        </div>

        {/* Email Preferences */}
        <div className="settings-card">
          <div className="card-header">
            <Shield size={20} />
            <h3>Email Preferences</h3>
          </div>
          
          <div className="preference-list">
            <div className="preference-item">
              <div className="preference-info">
                <span className="preference-label">Security Alerts</span>
                <span className="preference-desc">Get notified about account security</span>
              </div>
              <div className="toggle active">
                <div className="toggle-knob"></div>
              </div>
            </div>
            
            <div className="preference-item">
              <div className="preference-info">
                <span className="preference-label">Weekly Digest</span>
                <span className="preference-desc">Summary of your activity and insights</span>
              </div>
              <div className="toggle active">
                <div className="toggle-knob"></div>
              </div>
            </div>
            
            <div className="preference-item">
              <div className="preference-info">
                <span className="preference-label">Product Updates</span>
                <span className="preference-desc">New features and improvements</span>
              </div>
              <div className="toggle">
                <div className="toggle-knob"></div>
              </div>
            </div>
            
            <div className="preference-item">
              <div className="preference-info">
                <span className="preference-label">Marketing Emails</span>
                <span className="preference-desc">Tips, offers, and promotions</span>
              </div>
              <div className="toggle">
                <div className="toggle-knob"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

export default EmailSettings
