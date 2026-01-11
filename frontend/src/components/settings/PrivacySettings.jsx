import { useState } from 'react'
import { motion } from 'framer-motion'
import { 
  ArrowLeft, 
  Shield, 
  Eye, 
  EyeOff,
  Users,
  Database,
  Download,
  Trash2,
  AlertTriangle
} from 'lucide-react'
import './SettingsSubpage.css'

function PrivacySettings({ onBack }) {
  const [settings, setSettings] = useState({
    profileVisible: true,
    showActivity: true,
    allowDataCollection: true,
    shareInsights: false
  })
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  const toggleSetting = (key) => {
    setSettings(prev => ({ ...prev, [key]: !prev[key] }))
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
          <h1>Privacy Settings</h1>
          <p>Control your data and privacy preferences</p>
        </div>
      </div>

      <div className="subpage-content">
        {/* Profile Privacy */}
        <div className="settings-card">
          <div className="card-header">
            <Users size={20} />
            <h3>Profile Privacy</h3>
          </div>
          
          <div className="preference-list">
            <div className="preference-item">
              <div className="preference-info">
                {settings.profileVisible ? <Eye size={18} /> : <EyeOff size={18} />}
                <div>
                  <span className="preference-label">Public Profile</span>
                  <span className="preference-desc">Allow others to see your profile</span>
                </div>
              </div>
              <div 
                className={`toggle ${settings.profileVisible ? 'active' : ''}`}
                onClick={() => toggleSetting('profileVisible')}
              >
                <div className="toggle-knob"></div>
              </div>
            </div>
            
            <div className="preference-item">
              <div className="preference-info">
                <Eye size={18} />
                <div>
                  <span className="preference-label">Show Activity Status</span>
                  <span className="preference-desc">Let others see when you're online</span>
                </div>
              </div>
              <div 
                className={`toggle ${settings.showActivity ? 'active' : ''}`}
                onClick={() => toggleSetting('showActivity')}
              >
                <div className="toggle-knob"></div>
              </div>
            </div>
          </div>
        </div>

        {/* Data & Analytics */}
        <div className="settings-card">
          <div className="card-header">
            <Database size={20} />
            <h3>Data & Analytics</h3>
          </div>
          
          <div className="preference-list">
            <div className="preference-item">
              <div className="preference-info">
                <Database size={18} />
                <div>
                  <span className="preference-label">Usage Analytics</span>
                  <span className="preference-desc">Help improve Lumana by sharing usage data</span>
                </div>
              </div>
              <div 
                className={`toggle ${settings.allowDataCollection ? 'active' : ''}`}
                onClick={() => toggleSetting('allowDataCollection')}
              >
                <div className="toggle-knob"></div>
              </div>
            </div>
            
            <div className="preference-item">
              <div className="preference-info">
                <Shield size={18} />
                <div>
                  <span className="preference-label">Share Insights</span>
                  <span className="preference-desc">Contribute to community insights (anonymous)</span>
                </div>
              </div>
              <div 
                className={`toggle ${settings.shareInsights ? 'active' : ''}`}
                onClick={() => toggleSetting('shareInsights')}
              >
                <div className="toggle-knob"></div>
              </div>
            </div>
          </div>
        </div>

        {/* Data Management */}
        <div className="settings-card">
          <div className="card-header">
            <Download size={20} />
            <h3>Your Data</h3>
          </div>
          
          <div className="data-actions">
            <button className="action-btn secondary">
              <Download size={18} />
              <span>Download My Data</span>
            </button>
            <p className="action-desc">
              Get a copy of all your data including memories, tasks, and settings.
            </p>
          </div>
        </div>

        {/* Danger Zone */}
        <div className="settings-card danger-card">
          <div className="card-header">
            <Trash2 size={20} />
            <h3>Danger Zone</h3>
          </div>
          
          {!showDeleteConfirm ? (
            <div className="data-actions">
              <button 
                className="action-btn danger"
                onClick={() => setShowDeleteConfirm(true)}
              >
                <Trash2 size={18} />
                <span>Delete All My Data</span>
              </button>
              <p className="action-desc">
                Permanently delete all your data. This action cannot be undone.
              </p>
            </div>
          ) : (
            <motion.div 
              className="delete-confirm"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <AlertTriangle size={24} className="warning-icon" />
              <p>Are you sure? This will permanently delete:</p>
              <ul>
                <li>All your memories and conversations</li>
                <li>All tasks and widgets</li>
                <li>All settings and preferences</li>
              </ul>
              <div className="confirm-actions">
                <button 
                  className="action-btn secondary"
                  onClick={() => setShowDeleteConfirm(false)}
                >
                  Cancel
                </button>
                <button className="action-btn danger">
                  Yes, Delete Everything
                </button>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </motion.div>
  )
}

export default PrivacySettings
