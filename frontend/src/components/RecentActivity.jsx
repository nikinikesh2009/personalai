import { motion } from 'framer-motion'
import { format } from 'date-fns'
import { Clock, ArrowRight, BookOpen, Dumbbell, Briefcase, Sparkles, Meh, Flame, Frown, Moon, FileText } from 'lucide-react'
import './RecentActivity.css'

const CATEGORY_CONFIG = {
  STUDY: { color: '#6366f1', Icon: BookOpen },
  HEALTH: { color: '#10b981', Icon: Dumbbell },
  WORK: { color: '#f59e0b', Icon: Briefcase },
  LIFE: { color: '#ec4899', Icon: Sparkles }
}

const EMOTION_ICONS = {
  neutral: Meh,
  motivated: Flame,
  frustrated: Frown,
  fatigued: Moon
}

function RecentActivity({ memories }) {
  const recentMemories = memories.slice(0, 8)

  return (
    <div className="recent-activity card">
      <div className="activity-header">
        <h3>Recent Activity</h3>
        <button className="view-all-btn">
          View all <ArrowRight size={14} />
        </button>
      </div>

      {recentMemories.length > 0 ? (
        <div className="activity-list">
          {recentMemories.map((memory, index) => {
            const config = CATEGORY_CONFIG[memory.category] || { color: '#71717a', Icon: FileText }
            const EmotionIcon = EMOTION_ICONS[memory.emotional_state] || null
            
            return (
              <motion.div
                key={memory.id || index}
                className="activity-item"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <div 
                  className="activity-icon"
                  style={{ background: config.color }}
                >
                  <config.Icon size={16} />
                </div>
                
                <div className="activity-content">
                  <p className="activity-text">{memory.content_summary}</p>
                  <div className="activity-meta">
                    <span className="activity-category">{memory.subcategory}</span>
                    <span className="activity-time">
                      <Clock size={12} />
                      {formatTime(memory.timestamp)}
                    </span>
                  </div>
                </div>

                <div className="activity-indicators">
                  {EmotionIcon && <span className="emotion-icon"><EmotionIcon size={14} /></span>}
                  <span 
                    className={`confidence-badge ${memory.confidence_level}`}
                  >
                    {memory.confidence_level}
                  </span>
                </div>
              </motion.div>
            )
          })}
        </div>
      ) : (
        <div className="empty-activity">
          <p>No activity yet</p>
          <span>Share something with Lumana to get started!</span>
        </div>
      )}
    </div>
  )
}

function formatTime(timestamp) {
  if (!timestamp) return 'Just now'
  
  try {
    const date = new Date(timestamp)
    const now = new Date()
    const diffMs = now - date
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)

    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    if (diffDays < 7) return `${diffDays}d ago`
    
    return format(date, 'MMM d')
  } catch {
    return 'Recently'
  }
}

export default RecentActivity
