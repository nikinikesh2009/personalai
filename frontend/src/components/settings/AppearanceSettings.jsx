import { useState } from 'react'
import { motion } from 'framer-motion'
import { 
  ArrowLeft, 
  Palette, 
  Sun, 
  Moon, 
  Monitor,
  Type,
  Maximize,
  Sparkles
} from 'lucide-react'
import { useTheme } from '../../context/ThemeContext'
import './SettingsSubpage.css'

function AppearanceSettings({ onBack }) {
  const { theme, isDark, toggleTheme, setLightTheme, setDarkTheme } = useTheme()
  const [fontSize, setFontSize] = useState('medium')
  const [animations, setAnimations] = useState(true)
  const [compactMode, setCompactMode] = useState(false)

  const themes = [
    { id: 'light', name: 'Light', icon: Sun, description: 'Clean and bright' },
    { id: 'dark', name: 'Dark', icon: Moon, description: 'Easy on the eyes' },
    { id: 'system', name: 'System', icon: Monitor, description: 'Match your device' },
  ]

  const fontSizes = [
    { id: 'small', label: 'Small', size: '14px' },
    { id: 'medium', label: 'Medium', size: '16px' },
    { id: 'large', label: 'Large', size: '18px' },
  ]

  const handleThemeSelect = (themeId) => {
    if (themeId === 'light') setLightTheme()
    else if (themeId === 'dark') setDarkTheme()
    // System theme would need additional logic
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
          <h1>Appearance</h1>
          <p>Customize how Lumana looks and feels</p>
        </div>
      </div>

      <div className="subpage-content">
        {/* Theme Selection */}
        <div className="settings-card">
          <div className="card-header">
            <Palette size={20} />
            <h3>Theme</h3>
          </div>
          <p className="card-description">Choose your preferred color scheme</p>
          
          <div className="theme-grid">
            {themes.map(t => (
              <motion.button
                key={t.id}
                className={`theme-option ${theme === t.id ? 'active' : ''}`}
                onClick={() => handleThemeSelect(t.id)}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <div className={`theme-preview ${t.id}`}>
                  <t.icon size={24} />
                </div>
                <span className="theme-name">{t.name}</span>
                <span className="theme-desc">{t.description}</span>
              </motion.button>
            ))}
          </div>
        </div>

        {/* Font Size */}
        <div className="settings-card">
          <div className="card-header">
            <Type size={20} />
            <h3>Font Size</h3>
          </div>
          <p className="card-description">Adjust the text size for better readability</p>
          
          <div className="font-size-options">
            {fontSizes.map(fs => (
              <button
                key={fs.id}
                className={`font-size-btn ${fontSize === fs.id ? 'active' : ''}`}
                onClick={() => setFontSize(fs.id)}
              >
                <span style={{ fontSize: fs.size }}>{fs.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Display Options */}
        <div className="settings-card">
          <div className="card-header">
            <Maximize size={20} />
            <h3>Display Options</h3>
          </div>
          
          <div className="preference-list">
            <div className="preference-item">
              <div className="preference-info">
                <Sparkles size={18} />
                <div>
                  <span className="preference-label">Animations</span>
                  <span className="preference-desc">Enable smooth transitions and effects</span>
                </div>
              </div>
              <div 
                className={`toggle ${animations ? 'active' : ''}`}
                onClick={() => setAnimations(!animations)}
              >
                <div className="toggle-knob"></div>
              </div>
            </div>
            
            <div className="preference-item">
              <div className="preference-info">
                <Maximize size={18} />
                <div>
                  <span className="preference-label">Compact Mode</span>
                  <span className="preference-desc">Reduce spacing for more content</span>
                </div>
              </div>
              <div 
                className={`toggle ${compactMode ? 'active' : ''}`}
                onClick={() => setCompactMode(!compactMode)}
              >
                <div className="toggle-knob"></div>
              </div>
            </div>
          </div>
        </div>

        {/* Preview */}
        <div className="settings-card preview-card">
          <div className="card-header">
            <Monitor size={20} />
            <h3>Preview</h3>
          </div>
          <div className="theme-preview-box">
            <div className="preview-header">
              <div className="preview-dot"></div>
              <div className="preview-dot"></div>
              <div className="preview-dot"></div>
            </div>
            <div className="preview-content">
              <div className="preview-sidebar"></div>
              <div className="preview-main">
                <div className="preview-card-mini"></div>
                <div className="preview-card-mini"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

export default AppearanceSettings
