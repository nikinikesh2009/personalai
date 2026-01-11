import { motion } from 'framer-motion'
import { Sun, Moon } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import './ThemeToggle.css'

function ThemeToggle({ size = 'normal' }) {
  const { theme, toggleTheme, isDark } = useTheme()

  return (
    <motion.button
      className={`theme-toggle ${size}`}
      onClick={toggleTheme}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
    >
      <div className="toggle-track">
        <motion.div 
          className="toggle-thumb"
          layout
          transition={{ type: "spring", stiffness: 500, damping: 30 }}
        />
        <div className="toggle-icons">
          <Sun className={`sun-icon ${!isDark ? 'active' : ''}`} size={14} />
          <Moon className={`moon-icon ${isDark ? 'active' : ''}`} size={14} />
        </div>
      </div>
      <span className="toggle-label">{isDark ? 'Dark' : 'Light'}</span>
    </motion.button>
  )
}

export default ThemeToggle
