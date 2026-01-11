import { useState } from 'react'
import { motion } from 'framer-motion'
import { 
  ArrowLeft, 
  Globe, 
  Check
} from 'lucide-react'
import './SettingsSubpage.css'

const LANGUAGES = [
  { code: 'en', name: 'English', native: 'English', flag: '🇺🇸' },
  { code: 'es', name: 'Spanish', native: 'Español', flag: '🇪🇸' },
  { code: 'fr', name: 'French', native: 'Français', flag: '🇫🇷' },
  { code: 'de', name: 'German', native: 'Deutsch', flag: '🇩🇪' },
  { code: 'it', name: 'Italian', native: 'Italiano', flag: '🇮🇹' },
  { code: 'pt', name: 'Portuguese', native: 'Português', flag: '🇵🇹' },
  { code: 'ja', name: 'Japanese', native: '日本語', flag: '🇯🇵' },
  { code: 'ko', name: 'Korean', native: '한국어', flag: '🇰🇷' },
  { code: 'zh', name: 'Chinese', native: '中文', flag: '🇨🇳' },
  { code: 'hi', name: 'Hindi', native: 'हिन्दी', flag: '🇮🇳' },
  { code: 'ar', name: 'Arabic', native: 'العربية', flag: '🇸🇦' },
  { code: 'ru', name: 'Russian', native: 'Русский', flag: '🇷🇺' },
]

function LanguageSettings({ onBack }) {
  const [selectedLanguage, setSelectedLanguage] = useState('en')
  const [searchQuery, setSearchQuery] = useState('')

  const filteredLanguages = LANGUAGES.filter(lang => 
    lang.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    lang.native.toLowerCase().includes(searchQuery.toLowerCase())
  )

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
          <h1>Language</h1>
          <p>Choose your preferred language</p>
        </div>
      </div>

      <div className="subpage-content">
        <div className="settings-card">
          <div className="card-header">
            <Globe size={20} />
            <h3>Select Language</h3>
          </div>
          
          <div className="search-box">
            <input
              type="text"
              placeholder="Search languages..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          
          <div className="language-list">
            {filteredLanguages.map(lang => (
              <motion.button
                key={lang.code}
                className={`language-item ${selectedLanguage === lang.code ? 'active' : ''}`}
                onClick={() => setSelectedLanguage(lang.code)}
                whileHover={{ x: 4 }}
                whileTap={{ scale: 0.98 }}
              >
                <span className="language-flag">{lang.flag}</span>
                <div className="language-info">
                  <span className="language-name">{lang.name}</span>
                  <span className="language-native">{lang.native}</span>
                </div>
                {selectedLanguage === lang.code && (
                  <Check size={20} className="check-icon" />
                )}
              </motion.button>
            ))}
          </div>
        </div>

        <div className="settings-card info-card">
          <p>
            🌍 Language settings affect the entire app interface. 
            Some content from AI may still appear in English.
          </p>
        </div>
      </div>
    </motion.div>
  )
}

export default LanguageSettings
