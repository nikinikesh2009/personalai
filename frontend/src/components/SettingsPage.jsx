import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  User, 
  Bell, 
  Palette, 
  Shield, 
  LogOut, 
  ChevronRight,
  Moon,
  Sun,
  Smartphone,
  Mail,
  Lock,
  Key,
  Globe,
  HelpCircle,
  Info,
  Heart,
  Zap,
  Check
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import {
  EmailSettings,
  ChangePassword,
  AppearanceSettings,
  NotificationSettings,
  LanguageSettings,
  PrivacySettings,
  TwoFactorAuth,
  ActiveSessions,
  AboutPage,
  FeedbackPage
} from './settings'
import './SettingsPage.css'

const SETTINGS_SECTIONS = [
  {
    id: 'account',
    title: 'Account',
    icon: User,
    items: [
      { id: 'profile', label: 'Edit Profile', icon: User, action: 'profile' },
      { id: 'email', label: 'Email Settings', icon: Mail, action: 'email' },
      { id: 'password', label: 'Change Password', icon: Lock, action: 'password' },
    ]
  },
  {
    id: 'preferences',
    title: 'Preferences',
    icon: Palette,
    items: [
      { id: 'theme', label: 'Appearance', icon: Palette, action: 'theme', hasToggle: true },
      { id: 'notifications', label: 'Notifications', icon: Bell, action: 'notifications', hasToggle: true },
      { id: 'language', label: 'Language', icon: Globe, action: 'language', value: 'English' },
    ]
  },
  {
    id: 'privacy',
    title: 'Privacy & Security',
    icon: Shield,
    items: [
      { id: 'privacy', label: 'Privacy Settings', icon: Shield, action: 'privacy' },
      { id: '2fa', label: 'Two-Factor Auth', icon: Key, action: '2fa', hasToggle: true },
      { id: 'sessions', label: 'Active Sessions', icon: Smartphone, action: 'sessions' },
    ]
  },
  {
    id: 'support',
    title: 'Support',
    icon: HelpCircle,
    items: [
      { id: 'help', label: 'Help Center', icon: HelpCircle, action: 'help' },
      { id: 'about', label: 'About Lumana', icon: Info, action: 'about' },
      { id: 'feedback', label: 'Send Feedback', icon: Heart, action: 'feedback' },
    ]
  }
]

function SettingsPage({ setActiveView }) {
  const { user, logout } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const [notifications, setNotifications] = useState(true)
  const [twoFactor, setTwoFactor] = useState(false)
  const [activeSubpage, setActiveSubpage] = useState(null)
  
  const handleToggle = (id) => {
    switch(id) {
      case 'theme':
        toggleTheme()
        break
      case 'notifications':
        setNotifications(!notifications)
        break
      case '2fa':
        setTwoFactor(!twoFactor)
        break
      default:
        break
    }
  }

  const getToggleState = (id) => {
    switch(id) {
      case 'theme': return isDark
      case 'notifications': return notifications
      case '2fa': return twoFactor
      default: return false
    }
  }

  const handleItemClick = (item) => {
    // For toggle items, toggle first
    if (item.hasToggle && item.id !== 'theme' && item.id !== 'notifications') {
      handleToggle(item.id)
    }
    
    // Navigate to sub-pages
    switch(item.action) {
      case 'profile':
        if (setActiveView) setActiveView('profile')
        break
      case 'help':
        if (setActiveView) setActiveView('help')
        break
      case 'email':
        setActiveSubpage('email')
        break
      case 'password':
        setActiveSubpage('password')
        break
      case 'theme':
        setActiveSubpage('appearance')
        break
      case 'notifications':
        setActiveSubpage('notifications')
        break
      case 'language':
        setActiveSubpage('language')
        break
      case 'privacy':
        setActiveSubpage('privacy')
        break
      case '2fa':
        setActiveSubpage('2fa')
        break
      case 'sessions':
        setActiveSubpage('sessions')
        break
      case 'about':
        setActiveSubpage('about')
        break
      case 'feedback':
        setActiveSubpage('feedback')
        break
      default:
        break
    }
  }

  const handleBack = () => {
    setActiveSubpage(null)
  }

  // Render sub-pages
  const renderSubpage = () => {
    switch(activeSubpage) {
      case 'email':
        return <EmailSettings onBack={handleBack} />
      case 'password':
        return <ChangePassword onBack={handleBack} />
      case 'appearance':
        return <AppearanceSettings onBack={handleBack} />
      case 'notifications':
        return <NotificationSettings onBack={handleBack} />
      case 'language':
        return <LanguageSettings onBack={handleBack} />
      case 'privacy':
        return <PrivacySettings onBack={handleBack} />
      case '2fa':
        return <TwoFactorAuth onBack={handleBack} />
      case 'sessions':
        return <ActiveSessions onBack={handleBack} />
      case 'about':
        return <AboutPage onBack={handleBack} />
      case 'feedback':
        return <FeedbackPage onBack={handleBack} />
      default:
        return null
    }
  }

  // If a subpage is active, render it
  if (activeSubpage) {
    return (
      <AnimatePresence mode="wait">
        <motion.div
          key={activeSubpage}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.2 }}
        >
          {renderSubpage()}
        </motion.div>
      </AnimatePresence>
    )
  }

  return (
    <motion.div 
      className="settings-page"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="settings-header">
        <h1>Settings</h1>
        <p className="settings-subtitle">Manage your account and preferences</p>
      </div>

      {/* Profile Card */}
      <motion.div 
        className="profile-card card"
        whileHover={{ scale: 1.01 }}
        transition={{ duration: 0.2 }}
        onClick={() => setActiveView && setActiveView('profile')}
        style={{ cursor: 'pointer' }}
      >
        <div className="profile-avatar">
          {user?.photoURL ? (
            <img src={user.photoURL} alt={user.displayName} />
          ) : (
            <div className="avatar-placeholder">
              {user?.displayName?.charAt(0) || user?.email?.charAt(0) || 'U'}
            </div>
          )}
          <div className="avatar-status online"></div>
        </div>
        <div className="profile-info">
          <h3>{user?.displayName || 'User'}</h3>
          <p>{user?.email}</p>
          <div className="profile-stats">
            <div className="stat">
              <Zap size={14} />
              <span>Premium</span>
            </div>
            <div className="stat">
              <Check size={14} />
              <span>Verified</span>
            </div>
          </div>
        </div>
        <button className="edit-profile-btn">
          Edit
        </button>
      </motion.div>

      {/* Settings Sections */}
      <div className="settings-sections">
        {SETTINGS_SECTIONS.map((section, idx) => (
          <motion.div 
            key={section.id}
            className="settings-section card"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
          >
            <div className="section-header">
              <section.icon size={18} />
              <h3>{section.title}</h3>
            </div>
            <div className="section-items">
              {section.items.map(item => (
                <motion.button
                  key={item.id}
                  className="settings-item"
                  onClick={() => handleItemClick(item)}
                  whileHover={{ x: 4 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <div className="item-left">
                    <item.icon size={20} />
                    <span>{item.label}</span>
                  </div>
                  <div className="item-right">
                    {item.value && <span className="item-value">{item.value}</span>}
                    {item.hasToggle ? (
                      <div className={`toggle ${getToggleState(item.id) ? 'active' : ''}`}>
                        <div className="toggle-knob"></div>
                      </div>
                    ) : (
                      <ChevronRight size={18} />
                    )}
                  </div>
                </motion.button>
              ))}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Logout Button */}
      <motion.button
        className="logout-btn"
        onClick={logout}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
      >
        <LogOut size={20} />
        <span>Sign Out</span>
      </motion.button>

      <div className="settings-footer">
        <p>Lumana v1.0.0</p>
        <p>Made with <Heart size={14} className="heart-icon" /> for your personal growth</p>
      </div>
    </motion.div>
  )
}

export default SettingsPage
