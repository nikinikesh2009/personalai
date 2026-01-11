import { useState } from 'react'
import { motion } from 'framer-motion'
import { 
  ArrowLeft, 
  Lock, 
  Eye, 
  EyeOff,
  Check,
  AlertCircle,
  Shield
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import './SettingsSubpage.css'

function ChangePassword({ onBack }) {
  const { getAuthHeader } = useAuth()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false
  })
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState(null)

  const passwordStrength = (password) => {
    let strength = 0
    if (password.length >= 8) strength++
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength++
    if (/\d/.test(password)) strength++
    if (/[^a-zA-Z0-9]/.test(password)) strength++
    return strength
  }

  const getStrengthLabel = (strength) => {
    const labels = ['Very Weak', 'Weak', 'Fair', 'Strong', 'Very Strong']
    return labels[strength] || 'Very Weak'
  }

  const getStrengthColor = (strength) => {
    const colors = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#10b981']
    return colors[strength] || colors[0]
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setMessage(null)

    if (newPassword !== confirmPassword) {
      setMessage({ type: 'error', text: 'New passwords do not match' })
      return
    }

    if (newPassword.length < 8) {
      setMessage({ type: 'error', text: 'Password must be at least 8 characters' })
      return
    }

    setIsLoading(true)

    try {
      const response = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeader()
        },
        body: JSON.stringify({ currentPassword, newPassword })
      })

      const data = await response.json()

      if (response.ok) {
        setMessage({ type: 'success', text: 'Password changed successfully!' })
        setCurrentPassword('')
        setNewPassword('')
        setConfirmPassword('')
      } else {
        setMessage({ type: 'error', text: data.error || 'Failed to change password' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Something went wrong. Please try again.' })
    } finally {
      setIsLoading(false)
    }
  }

  const toggleShowPassword = (field) => {
    setShowPasswords(prev => ({ ...prev, [field]: !prev[field] }))
  }

  const strength = passwordStrength(newPassword)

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
          <h1>Change Password</h1>
          <p>Update your password to keep your account secure</p>
        </div>
      </div>

      <div className="subpage-content">
        <div className="settings-card">
          <div className="card-header">
            <Lock size={20} />
            <h3>Update Password</h3>
          </div>

          <form onSubmit={handleSubmit} className="password-form">
            <div className="form-group">
              <label>Current Password</label>
              <div className="password-input">
                <input
                  type={showPasswords.current ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  disabled={isLoading}
                />
                <button 
                  type="button" 
                  className="toggle-visibility"
                  onClick={() => toggleShowPassword('current')}
                >
                  {showPasswords.current ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label>New Password</label>
              <div className="password-input">
                <input
                  type={showPasswords.new ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  disabled={isLoading}
                />
                <button 
                  type="button" 
                  className="toggle-visibility"
                  onClick={() => toggleShowPassword('new')}
                >
                  {showPasswords.new ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              
              {newPassword && (
                <div className="password-strength">
                  <div className="strength-bar">
                    {[0, 1, 2, 3].map(i => (
                      <div 
                        key={i} 
                        className={`strength-segment ${i < strength ? 'filled' : ''}`}
                        style={{ backgroundColor: i < strength ? getStrengthColor(strength) : undefined }}
                      />
                    ))}
                  </div>
                  <span style={{ color: getStrengthColor(strength) }}>
                    {getStrengthLabel(strength)}
                  </span>
                </div>
              )}
            </div>

            <div className="form-group">
              <label>Confirm New Password</label>
              <div className="password-input">
                <input
                  type={showPasswords.confirm ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  disabled={isLoading}
                />
                <button 
                  type="button" 
                  className="toggle-visibility"
                  onClick={() => toggleShowPassword('confirm')}
                >
                  {showPasswords.confirm ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {confirmPassword && newPassword !== confirmPassword && (
                <span className="field-error">Passwords do not match</span>
              )}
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
              disabled={isLoading || !currentPassword || !newPassword || !confirmPassword}
            >
              {isLoading ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>

        {/* Password Requirements */}
        <div className="settings-card">
          <div className="card-header">
            <Shield size={20} />
            <h3>Password Requirements</h3>
          </div>
          <ul className="requirements-list">
            <li className={newPassword.length >= 8 ? 'met' : ''}>
              <Check size={14} />
              At least 8 characters
            </li>
            <li className={/[a-z]/.test(newPassword) && /[A-Z]/.test(newPassword) ? 'met' : ''}>
              <Check size={14} />
              Mix of uppercase and lowercase letters
            </li>
            <li className={/\d/.test(newPassword) ? 'met' : ''}>
              <Check size={14} />
              At least one number
            </li>
            <li className={/[^a-zA-Z0-9]/.test(newPassword) ? 'met' : ''}>
              <Check size={14} />
              At least one special character
            </li>
          </ul>
        </div>
      </div>
    </motion.div>
  )
}

export default ChangePassword
