import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Search, 
  Bell, 
  Plus,
  Menu,
  X,
  Settings,
  User,
  LogOut,
  HelpCircle,
  Command,
  Sparkles,
  Sun,
  Moon,
  Check,
  Trash2,
  Zap,
  Focus
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import './TopNav.css'

function TopNav({ onMenuToggle, onQuickAdd, onQuickActions, onFocusMode, user: propUser, activeView, setActiveView }) {
  const { user: authUser, logout, getAuthHeader } = useAuth()
  const { theme, toggleTheme, isDark } = useTheme()
  const user = propUser || authUser
  const [showSearch, setShowSearch] = useState(false)
  const [showNotifications, setShowNotifications] = useState(false)
  const [showUserMenu, setShowUserMenu] = useState(false)
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loadingNotifications, setLoadingNotifications] = useState(false)

  // Fetch notifications on mount and when dropdown opens
  useEffect(() => {
    fetchNotificationCount()
    // Poll for new notifications every 30 seconds
    const interval = setInterval(fetchNotificationCount, 30000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    if (showNotifications) {
      fetchNotifications()
    }
  }, [showNotifications])

  const fetchNotificationCount = async () => {
    try {
      const response = await fetch('/api/notifications/count', {
        headers: getAuthHeader()
      })
      const data = await response.json()
      if (data.success) {
        setUnreadCount(data.count)
      }
    } catch (error) {
      console.error('Failed to fetch notification count:', error)
    }
  }

  const fetchNotifications = async () => {
    setLoadingNotifications(true)
    try {
      const response = await fetch('/api/notifications?limit=10', {
        headers: getAuthHeader()
      })
      const data = await response.json()
      if (data.success) {
        setNotifications(data.notifications)
        setUnreadCount(data.unreadCount)
      }
    } catch (error) {
      console.error('Failed to fetch notifications:', error)
    } finally {
      setLoadingNotifications(false)
    }
  }

  const markAsRead = async (id) => {
    try {
      await fetch(`/api/notifications/${id}/read`, {
        method: 'PUT',
        headers: getAuthHeader()
      })
      setNotifications(prev => prev.map(n => 
        n.id === id ? { ...n, isRead: true } : n
      ))
      setUnreadCount(prev => Math.max(0, prev - 1))
    } catch (error) {
      console.error('Failed to mark notification as read:', error)
    }
  }

  const markAllAsRead = async () => {
    try {
      await fetch('/api/notifications/read-all', {
        method: 'PUT',
        headers: getAuthHeader()
      })
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })))
      setUnreadCount(0)
    } catch (error) {
      console.error('Failed to mark all as read:', error)
    }
  }

  const dismissNotification = async (id) => {
    try {
      await fetch(`/api/notifications/${id}`, {
        method: 'DELETE',
        headers: getAuthHeader()
      })
      setNotifications(prev => prev.filter(n => n.id !== id))
    } catch (error) {
      console.error('Failed to dismiss notification:', error)
    }
  }

  const getTimeAgo = (date) => {
    const seconds = Math.floor((new Date() - new Date(date)) / 1000)
    if (seconds < 60) return 'Just now'
    const minutes = Math.floor(seconds / 60)
    if (minutes < 60) return `${minutes}m ago`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours}h ago`
    const days = Math.floor(hours / 24)
    return `${days}d ago`
  }

  const handleSettingsClick = () => {
    setActiveView('settings')
    setShowUserMenu(false)
  }

  return (
    <header className="top-nav">
      <div className="top-nav-left">
        <button 
          className="menu-toggle"
          onClick={onMenuToggle}
          aria-label="Toggle menu"
        >
          <Menu size={20} />
        </button>
        
        <div className="brand">
          <span className="brand-icon">✨</span>
          <span className="brand-text">Lumana</span>
        </div>
      </div>

      <div className="top-nav-center">
        <div className={`search-container ${showSearch ? 'expanded' : ''}`}>
          <Search size={18} className="search-icon" />
          <input
            type="text"
            placeholder="Search anything... (⌘K)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => setShowSearch(true)}
            onBlur={() => !searchQuery && setShowSearch(false)}
          />
          <div className="search-shortcut">
            <Command size={12} />
            <span>K</span>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {mobileSearchOpen && (
          <motion.div 
            className="mobile-search-overlay"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            <Search size={18} className="search-icon" />
            <input
              type="text"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              autoFocus
            />
            <button className="close-search" onClick={() => setMobileSearchOpen(false)}>
              <X size={20} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="top-nav-right">
        <button 
          className="nav-icon-btn mobile-search-trigger"
          onClick={() => setMobileSearchOpen(true)}
        >
          <Search size={20} />
        </button>

        {/* Theme Toggle Button */}
        <motion.button
          className="nav-icon-btn theme-toggle-btn"
          onClick={toggleTheme}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
        >
          <AnimatePresence mode="wait" initial={false}>
            {isDark ? (
              <motion.div
                key="sun"
                initial={{ rotate: -90, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                exit={{ rotate: 90, opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <Sun size={20} />
              </motion.div>
            ) : (
              <motion.div
                key="moon"
                initial={{ rotate: 90, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                exit={{ rotate: -90, opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <Moon size={20} />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.button>

        {/* Focus Mode Button */}
        <motion.button
          className="nav-icon-btn focus-mode-btn"
          onClick={onFocusMode}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          title="Focus Mode"
        >
          <Focus size={20} />
        </motion.button>

        {/* Quick Actions Button */}
        <motion.button
          className="nav-icon-btn quick-actions-btn"
          onClick={onQuickActions}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          title="Quick Actions"
        >
          <Zap size={20} />
        </motion.button>

        <motion.button 
          className="quick-add-btn"
          onClick={onQuickAdd}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <Plus size={18} />
          <span>Quick Add</span>
        </motion.button>

        <div className="nav-icon-group">
          <button 
            className="nav-icon-btn"
            onClick={() => setShowNotifications(!showNotifications)}
          >
            <Bell size={20} />
            {unreadCount > 0 && (
              <span className="notification-badge">{unreadCount}</span>
            )}
          </button>

          <AnimatePresence>
            {showNotifications && (
              <motion.div 
                className="dropdown notifications-dropdown"
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                transition={{ duration: 0.15 }}
              >
                <div className="dropdown-header">
                  <h4>Notifications</h4>
                  {unreadCount > 0 && (
                    <button className="mark-read" onClick={markAllAsRead}>
                      <Check size={14} />
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="notifications-list">
                  {loadingNotifications ? (
                    <div className="notification-loading">Loading...</div>
                  ) : notifications.length === 0 ? (
                    <div className="notification-empty">
                      <Bell size={32} style={{ opacity: 0.3, marginBottom: '0.5rem' }} />
                      <p>No notifications yet</p>
                    </div>
                  ) : (
                    notifications.map(notif => (
                      <div 
                        key={notif.id} 
                        className={`notification-item ${!notif.isRead ? 'unread' : ''}`}
                        onClick={() => !notif.isRead && markAsRead(notif.id)}
                      >
                        <div className="notification-dot"></div>
                        <div className="notification-content">
                          <p className="notification-title">{notif.title}</p>
                          <p className="notification-message">{notif.body}</p>
                          <span className="notification-time">{getTimeAgo(notif.createdAt)}</span>
                        </div>
                        <button 
                          className="notification-dismiss"
                          onClick={(e) => {
                            e.stopPropagation()
                            dismissNotification(notif.id)
                          }}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))
                  )}
                </div>
                <div className="dropdown-footer">
                  <button onClick={() => {
                    setActiveView('settings')
                    setShowNotifications(false)
                  }}>
                    <Settings size={14} />
                    Notification settings
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="user-menu-container">
          <button 
            className="user-avatar-btn"
            onClick={() => setShowUserMenu(!showUserMenu)}
          >
            {user?.photoURL ? (
              <img src={user.photoURL} alt={user.displayName} />
            ) : (
              <div className="avatar-placeholder">
                {user?.displayName?.charAt(0) || user?.email?.charAt(0) || 'U'}
              </div>
            )}
          </button>

          <AnimatePresence>
            {showUserMenu && (
              <motion.div 
                className="dropdown user-dropdown"
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                transition={{ duration: 0.15 }}
              >
                <div className="user-info">
                  <div className="user-avatar-large">
                    {user?.photoURL ? (
                      <img src={user.photoURL} alt={user.displayName} />
                    ) : (
                      <div className="avatar-placeholder large">
                        {user?.displayName?.charAt(0) || 'U'}
                      </div>
                    )}
                  </div>
                  <div className="user-details">
                    <p className="user-name">{user?.displayName || 'User'}</p>
                    <p className="user-email">{user?.email}</p>
                  </div>
                </div>
                <div className="dropdown-divider"></div>
                <button className="dropdown-item" onClick={() => { setActiveView('profile'); setShowUserMenu(false); }}>
                  <User size={16} />
                  <span>Profile</span>
                </button>
                <button className="dropdown-item" onClick={handleSettingsClick}>
                  <Settings size={16} />
                  <span>Settings</span>
                </button>
                <button className="dropdown-item" onClick={() => { setActiveView('help'); setShowUserMenu(false); }}>
                  <HelpCircle size={16} />
                  <span>Help & Support</span>
                </button>
                <div className="dropdown-divider"></div>
                <button className="dropdown-item logout" onClick={logout}>
                  <LogOut size={16} />
                  <span>Sign Out</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Click outside to close dropdowns */}
      {(showNotifications || showUserMenu) && (
        <div 
          className="dropdown-overlay"
          onClick={() => {
            setShowNotifications(false)
            setShowUserMenu(false)
          }}
        />
      )}
    </header>
  )
}

export default TopNav
