import { motion } from 'framer-motion'
import { TrendingUp, Brain, Flame, Target } from 'lucide-react'
import './OverviewCards.css'

function OverviewCards({ userData }) {
  const { memories, categories } = userData

  // Calculate stats
  const totalEntries = memories.length
  const todayEntries = memories.filter(m => {
    const today = new Date().toISOString().split('T')[0]
    return m.timestamp?.startsWith(today)
  }).length

  const weekEntries = memories.filter(m => {
    const weekAgo = new Date()
    weekAgo.setDate(weekAgo.getDate() - 7)
    return new Date(m.timestamp) >= weekAgo
  }).length

  const topCategory = categories.length > 0 
    ? categories.reduce((a, b) => a.count > b.count ? a : b)
    : null

  const emotionalBalance = memories.length > 0
    ? Math.round((memories.filter(m => m.emotional_state !== 'frustrated' && m.emotional_state !== 'fatigued').length / memories.length) * 100)
    : 100

  const cards = [
    {
      icon: Brain,
      label: 'Total Memories',
      value: totalEntries,
      subtext: `${todayEntries} today`,
      color: 'var(--accent-primary)',
      trend: weekEntries > 0 ? `+${weekEntries} this week` : 'Start tracking!'
    },
    {
      icon: Flame,
      label: 'Active Streak',
      value: calculateStreak(memories),
      subtext: 'days',
      color: 'var(--color-health)',
      trend: 'Keep it going!'
    },
    {
      icon: Target,
      label: 'Focus Area',
      value: topCategory?.category || 'None',
      subtext: topCategory ? `${topCategory.count} entries` : 'Start logging',
      color: getCategoryColor(topCategory?.category),
      trend: topCategory?.subcategory || ''
    },
    {
      icon: TrendingUp,
      label: 'Well-being',
      value: `${emotionalBalance}%`,
      subtext: 'positive days',
      color: emotionalBalance >= 70 ? 'var(--color-health)' : 'var(--color-work)',
      trend: emotionalBalance >= 70 ? 'Looking good!' : 'Take it easy'
    }
  ]

  return (
    <div className="overview-cards">
      {cards.map((card, index) => (
        <motion.div
          key={index}
          className="overview-card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
          style={{ '--card-color': card.color }}
        >
          <div className="card-icon" style={{ backgroundColor: card.color }}>
            <card.icon size={20} color="white" strokeWidth={2} />
          </div>
          <div className="card-content">
            <span className="card-label">{card.label}</span>
            <div className="card-value">{card.value}</div>
            <span className="card-subtext">{card.subtext}</span>
          </div>
          <div className="card-trend">{card.trend}</div>
        </motion.div>
      ))}
    </div>
  )
}

function calculateStreak(memories) {
  if (memories.length === 0) return 0
  
  const dates = [...new Set(memories.map(m => m.timestamp?.split('T')[0]))]
    .sort((a, b) => new Date(b) - new Date(a))
  
  let streak = 0
  const today = new Date()
  
  for (let i = 0; i < dates.length; i++) {
    const expectedDate = new Date(today)
    expectedDate.setDate(expectedDate.getDate() - i)
    const expected = expectedDate.toISOString().split('T')[0]
    
    if (dates.includes(expected)) {
      streak++
    } else {
      break
    }
  }
  
  return streak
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

export default OverviewCards
