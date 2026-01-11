import { useState } from 'react'
import { motion } from 'framer-motion'
import { 
  User, 
  Mail, 
  Camera, 
  Save, 
  Loader2, 
  Shield, 
  Key, 
  History 
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import './ProfilePage.css'

function ProfilePage() {
  const { user } = useAuth()
  const [isEditing, setIsEditing] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [formData, setFormData] = useState({
    displayName: user?.displayName || '',
    email: user?.email || '',
    bio: 'Digital explorer and productivity enthusiast.',
    location: 'Internet',
    website: ''
  })

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsLoading(true)
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1500))
    setIsLoading(false)
    setIsEditing(false)
  }

  return (
    <motion.div 
      className="profile-page"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <header className="profile-header">
        <div className="cover-photo">
          <div className="cover-gradient" />
        </div>
        
        <div className="profile-actions">
          {!isEditing ? (
            <button className="btn btn-primary" onClick={() => setIsEditing(true)}>
              Edit Profile
            </button>
          ) : (
            <div className="edit-actions">
              <button className="btn btn-ghost" onClick={() => setIsEditing(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={isLoading}>
                {isLoading ? <Loader2 className="spin" size={18} /> : <Save size={18} />}
                Save Changes
              </button>
            </div>
          )}
        </div>

        <div className="profile-identity">
          <div className="avatar-wrapper">
            {user?.photoURL ? (
              <img src={user.photoURL} alt={formData.displayName} className="profile-avatar" />
            ) : (
              <div className="profile-avatar-placeholder">
                {formData.displayName.charAt(0)}
              </div>
            )}
            {isEditing && (
              <button className="change-avatar-btn">
                <Camera size={20} />
              </button>
            )}
          </div>
          
          <div className="identity-text">
            <h1>{formData.displayName}</h1>
            <p className="email">{formData.email}</p>
          </div>
        </div>
      </header>

      <div className="profile-content">
        <div className="profile-grid">
          {/* Main Info */}
          <section className="profile-card main-info">
            <div className="card-header">
              <h2>Basic Information</h2>
            </div>
            
            <form onSubmit={handleSubmit} className="profile-form">
              <div className="form-group">
                <label>Display Name</label>
                <div className="input-wrapper">
                  <User size={18} className="input-icon" />
                  <input 
                    type="text" 
                    name="displayName"
                    value={formData.displayName}
                    onChange={handleChange}
                    disabled={!isEditing}
                    className={!isEditing ? 'readonly' : ''}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Email Address</label>
                <div className="input-wrapper">
                  <Mail size={18} className="input-icon" />
                  <input 
                    type="email" 
                    name="email"
                    value={formData.email}
                    disabled
                    className="readonly"
                  />
                </div>
              </div>

              <div className="form-group full-width">
                <label>Bio</label>
                <textarea 
                  name="bio"
                  value={formData.bio}
                  onChange={handleChange}
                  disabled={!isEditing}
                  rows={4}
                  className={!isEditing ? 'readonly' : ''}
                  placeholder="Tell us a little about yourself..."
                />
              </div>
            </form>
          </section>

          {/* Stats & Account */}
          <div className="side-column">
            <section className="profile-card stats-card">
              <h3>Account Status</h3>
              <div className="status-item">
                <Shield size={20} className="status-icon active" />
                <div className="status-details">
                  <span className="status-label">Account Verified</span>
                  <span className="status-date">Since Jan 2026</span>
                </div>
              </div>
              <div className="status-item">
                <Key size={20} className="status-icon" />
                <div className="status-details">
                  <span className="status-label">2FA Enabled</span>
                  <span className="status-link">Manage Security</span>
                </div>
              </div>
            </section>

            <section className="profile-card activity-summary">
              <h3>Recent History</h3>
              <div className="history-list">
                <div className="history-item">
                  <History size={16} />
                  <span>Logged in today at 9:00 AM</span>
                </div>
                <div className="history-item">
                  <History size={16} />
                  <span>Updated profile settings</span>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

export default ProfilePage
