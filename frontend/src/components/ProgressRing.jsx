import { useMemo } from 'react'
import { motion } from 'framer-motion'
import './ProgressRing.css'

function ProgressRing({ userData }) {
  const { memories } = userData

  // Calculate weekly progress
  const weeklyStats = useMemo(() => {
    const now = new Date()
    const weekAgo = new Date(now)
    weekAgo.setDate(weekAgo.getDate() - 7)

    const weekMemories = memories.filter(m => 
      new Date(m.timestamp) >= weekAgo
    )

    const daysActive = new Set(
      weekMemories.map(m => m.timestamp?.split('T')[0])
    ).size

    return {
      daysActive,
      totalEntries: weekMemories.length,
      percentage: Math.round((daysActive / 7) * 100)
    }
  }, [memories])

  const circumference = 2 * Math.PI * 54
  const strokeDashoffset = circumference - (weeklyStats.percentage / 100) * circumference

  return (
    <div className="progress-ring card">
      <h3>Weekly Progress</h3>
      
      <div className="ring-container">
        <svg width="140" height="140" viewBox="0 0 140 140">
          {/* Background ring */}
          <circle
            cx="70"
            cy="70"
            r="54"
            fill="none"
            stroke="var(--bg-input)"
            strokeWidth="10"
          />
          
          {/* Progress ring */}
          <motion.circle
            cx="70"
            cy="70"
            r="54"
            fill="none"
            stroke="url(#progressGradient)"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 1, ease: "easeOut" }}
            transform="rotate(-90 70 70)"
          />
          
          <defs>
            <linearGradient id="progressGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#0d9488" />
              <stop offset="100%" stopColor="#14b8a6" />
            </linearGradient>
          </defs>
        </svg>
        
        <div className="ring-center">
          <motion.span 
            className="ring-value"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
          >
            {weeklyStats.daysActive}
          </motion.span>
          <span className="ring-label">of 7 days</span>
        </div>
      </div>

      <div className="progress-stats">
        <div className="stat-item">
          <span className="stat-value">{weeklyStats.totalEntries}</span>
          <span className="stat-label">Entries</span>
        </div>
        <div className="stat-divider" />
        <div className="stat-item">
          <span className="stat-value">{weeklyStats.percentage}%</span>
          <span className="stat-label">Consistency</span>
        </div>
      </div>

      <p className="progress-message">
        {getMotivationalMessage(weeklyStats.daysActive)}
      </p>
    </div>
  )
}

function getMotivationalMessage(daysActive) {
  if (daysActive === 0) return "Start today — every journey begins with a single step"
  if (daysActive <= 2) return "Good start! Keep showing up"
  if (daysActive <= 4) return "You're building momentum!"
  if (daysActive <= 6) return "Almost a full week! You're crushing it"
  return "Perfect week! You're unstoppable!"
}

export default ProgressRing
