import { motion } from 'framer-motion'
import { X, Lightbulb, ArrowRight, BookOpen, Dumbbell, Briefcase, Sparkles } from 'lucide-react'
import './AIInsight.css'

const CATEGORY_COLORS = {
  STUDY: 'var(--color-study)',
  HEALTH: 'var(--color-health)',
  WORK: 'var(--color-work)',
  LIFE: 'var(--color-life)'
}

const CATEGORY_ICONS = {
  STUDY: BookOpen,
  HEALTH: Dumbbell,
  WORK: Briefcase,
  LIFE: Sparkles
}

function AIInsight({ suggestion, onDismiss }) {
  const category = suggestion.context?.category
  const accentColor = CATEGORY_COLORS[category] || 'var(--accent-primary)'

  return (
    <motion.div 
      className="ai-insight"
      initial={{ opacity: 0, y: -20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -20, scale: 0.95 }}
      transition={{ type: "spring", stiffness: 300, damping: 25 }}
      style={{ '--insight-color': accentColor }}
    >
      <div className="insight-glow" />
      
      <div className="insight-header">
        <div className="insight-icon">
          <Lightbulb size={20} />
        </div>
        <span className="insight-label">Lumana suggests</span>
        <button className="dismiss-btn" onClick={onDismiss}>
          <X size={18} />
        </button>
      </div>

      <div className="insight-content">
        <p className="insight-message">{suggestion.message}</p>
        
        {suggestion.context && (
          <div className="insight-context">
            {(() => {
              const IconComponent = CATEGORY_ICONS[category]
              return (
                <span 
                  className="context-badge"
                  style={{ background: accentColor }}
                >
                  {IconComponent && <IconComponent size={14} />} {category}
                  {suggestion.context.subcategory && (
                    <span className="subcategory"> → {suggestion.context.subcategory}</span>
                  )}
                </span>
              )
            })()}
            
            {suggestion.context.emotionalState && suggestion.context.emotionalState !== 'neutral' && (
              <span className="emotion-badge">
                Detected: {suggestion.context.emotionalState}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="insight-actions">
        <button className="action-btn primary">
          Got it <ArrowRight size={16} />
        </button>
        <button className="action-btn secondary" onClick={onDismiss}>
          Maybe later
        </button>
      </div>
    </motion.div>
  )
}

export default AIInsight
