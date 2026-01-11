import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { Zap, AlertCircle, TrendingUp, Coffee } from 'lucide-react'
import './InsightsPanel.css'

function InsightsPanel({ memories }) {
  const insights = useMemo(() => {
    const result = []

    if (memories.length === 0) {
      return [{
        type: 'welcome',
        icon: Zap,
        title: 'Ready to start',
        message: 'Share what you\'re up to and I\'ll learn your patterns',
        color: 'var(--accent-primary)'
      }]
    }

    // Check for fatigue
    const recentMemories = memories.slice(0, 10)
    const fatigueCount = recentMemories.filter(m => 
      m.emotional_state === 'fatigued' || m.emotional_state === 'frustrated'
    ).length

    if (fatigueCount >= 3) {
      result.push({
        type: 'warning',
        icon: Coffee,
        title: 'Energy Check',
        message: 'You\'ve been pushing hard lately. Consider taking a lighter day.',
        color: 'var(--color-work)'
      })
    }

    // Check dominant category
    const categoryCount = {}
    recentMemories.forEach(m => {
      categoryCount[m.category] = (categoryCount[m.category] || 0) + 1
    })
    
    const dominant = Object.entries(categoryCount)
      .sort((a, b) => b[1] - a[1])[0]

    if (dominant && dominant[1] >= 5) {
      const categoryMessages = {
        STUDY: 'You\'ve been focused on learning. Balance with some movement!',
        HEALTH: 'Great fitness focus! Make sure to give yourself recovery time.',
        WORK: 'Lots of work activity. Don\'t forget to step back and recharge.',
        LIFE: 'Deep in reflection mode. That\'s great for clarity!'
      }
      
      result.push({
        type: 'trend',
        icon: TrendingUp,
        title: `${dominant[0]} Focus`,
        message: categoryMessages[dominant[0]] || 'Keep up the great work!',
        color: getCategoryColor(dominant[0])
      })
    }

    // Check for low confidence
    const lowConfidence = recentMemories.filter(m => m.confidence_level === 'low')
    if (lowConfidence.length >= 2) {
      const topics = [...new Set(lowConfidence.map(m => m.subcategory))]
      result.push({
        type: 'tip',
        icon: AlertCircle,
        title: 'Areas to Review',
        message: `You might want to revisit: ${topics.slice(0, 2).join(', ')}`,
        color: '#ef4444'
      })
    }

    // Add a positive insight if nothing negative
    if (result.length === 0) {
      result.push({
        type: 'positive',
        icon: Zap,
        title: 'Looking Good!',
        message: 'Your patterns look balanced. Keep doing what you\'re doing!',
        color: 'var(--color-health)'
      })
    }

    return result.slice(0, 3)
  }, [memories])

  return (
    <div className="insights-panel card">
      <h3>AI Insights</h3>
      
      <div className="insights-list">
        {insights.map((insight, index) => (
          <motion.div
            key={index}
            className="insight-item"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <div 
              className="insight-icon"
              style={{ backgroundColor: insight.color }}
            >
              <insight.icon size={16} color="white" strokeWidth={2} />
            </div>
            <div className="insight-content">
              <span className="insight-title">{insight.title}</span>
              <p className="insight-message">{insight.message}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  )
}

function getCategoryColor(category) {
  const colors = {
    STUDY: 'var(--color-study)',
    HEALTH: 'var(--color-health)',
    WORK: 'var(--color-work)',
    LIFE: 'var(--color-life)'
  }
  return colors[category] || 'var(--accent-primary)'
}

export default InsightsPanel
