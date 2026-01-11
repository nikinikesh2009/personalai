import { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  TrendingUp, 
  TrendingDown,
  Zap, 
  Target,
  Calendar,
  BarChart3,
  PieChart,
  Activity,
  Clock,
  Flame,
  Award,
  AlertCircle,
  CheckCircle,
  ArrowUp,
  ArrowDown,
  Minus,
  BookOpen,
  Heart,
  Briefcase,
  Sparkles,
  RefreshCw
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import './InsightsPage.css'

const CATEGORY_CONFIG = {
  STUDY: { icon: BookOpen, color: 'var(--color-study)', label: 'Study' },
  HEALTH: { icon: Heart, color: 'var(--color-health)', label: 'Health' },
  WORK: { icon: Briefcase, color: 'var(--color-work)', label: 'Work' },
  LIFE: { icon: Sparkles, color: 'var(--color-life)', label: 'Life' }
}

function InsightsPage() {
  const { getAuthHeader } = useAuth()
  const [memories, setMemories] = useState([])
  const [patterns, setPatterns] = useState({})
  const [isLoading, setIsLoading] = useState(true)
  const [timeRange, setTimeRange] = useState('week')

  useEffect(() => {
    fetchInsightsData()
  }, [])

  const fetchInsightsData = async () => {
    setIsLoading(true)
    try {
      const headers = getAuthHeader()
      const [memoriesRes, patternsRes] = await Promise.all([
        fetch('/api/memory/recent?limit=100', { headers }),
        fetch('/api/memory/patterns', { headers })
      ])

      if (memoriesRes.ok) {
        const data = await memoriesRes.json()
        setMemories(data.memories || [])
      }
      if (patternsRes.ok) {
        const data = await patternsRes.json()
        setPatterns(data.patterns || {})
      }
    } catch (error) {
      console.error('Failed to fetch insights:', error)
    } finally {
      setIsLoading(false)
    }
  }

  // Calculate analytics
  const analytics = useMemo(() => {
    if (memories.length === 0) return null

    // Category distribution
    const categoryCount = {}
    const emotionalStates = {}
    const confidenceLevels = { high: 0, medium: 0, low: 0 }
    const dailyActivity = {}

    memories.forEach(m => {
      // Category count
      categoryCount[m.category] = (categoryCount[m.category] || 0) + 1
      
      // Emotional states
      if (m.emotional_state) {
        emotionalStates[m.emotional_state] = (emotionalStates[m.emotional_state] || 0) + 1
      }

      // Confidence levels
      if (m.confidence_level) {
        confidenceLevels[m.confidence_level] = (confidenceLevels[m.confidence_level] || 0) + 1
      }

      // Daily activity
      const date = new Date(m.created_at).toLocaleDateString()
      dailyActivity[date] = (dailyActivity[date] || 0) + 1
    })

    // Calculate percentages
    const total = memories.length
    const categoryPercentages = Object.entries(categoryCount).map(([cat, count]) => ({
      category: cat,
      count,
      percentage: Math.round((count / total) * 100)
    })).sort((a, b) => b.count - a.count)

    // Activity trend
    const dates = Object.keys(dailyActivity).sort()
    const recentDays = dates.slice(-7)
    const avgActivity = recentDays.length > 0 
      ? Math.round(recentDays.reduce((sum, d) => sum + dailyActivity[d], 0) / recentDays.length)
      : 0

    // Dominant emotion
    const dominantEmotion = Object.entries(emotionalStates)
      .sort((a, b) => b[1] - a[1])[0]

    return {
      total,
      categoryPercentages,
      emotionalStates,
      confidenceLevels,
      avgActivity,
      dominantEmotion: dominantEmotion ? dominantEmotion[0] : 'neutral',
      recentDays,
      dailyActivity
    }
  }, [memories])

  // Generate insights
  const insights = useMemo(() => {
    if (!analytics) return []

    const result = []

    // Category balance insight
    if (analytics.categoryPercentages.length > 0) {
      const top = analytics.categoryPercentages[0]
      const isImbalanced = top.percentage > 50

      result.push({
        type: isImbalanced ? 'warning' : 'positive',
        icon: isImbalanced ? AlertCircle : CheckCircle,
        title: isImbalanced ? 'Category Imbalance' : 'Good Balance',
        message: isImbalanced 
          ? `${top.percentage}% of your activities are in ${CATEGORY_CONFIG[top.category]?.label}. Consider diversifying!`
          : 'Your activities are well distributed across categories.',
        color: isImbalanced ? '#f59e0b' : '#10b981'
      })
    }

    // Activity trend
    if (analytics.avgActivity > 0) {
      const trend = analytics.avgActivity >= 5 ? 'high' : analytics.avgActivity >= 2 ? 'moderate' : 'low'
      result.push({
        type: trend === 'low' ? 'tip' : 'positive',
        icon: Activity,
        title: `${trend.charAt(0).toUpperCase() + trend.slice(1)} Activity`,
        message: `You're averaging ${analytics.avgActivity} entries per day. ${
          trend === 'low' ? 'Try to log more activities!' : 'Keep up the momentum!'
        }`,
        color: trend === 'high' ? '#10b981' : trend === 'moderate' ? '#3b82f6' : '#ef4444'
      })
    }

    // Emotional state insight
    if (analytics.dominantEmotion) {
      const positiveEmotions = ['excited', 'happy', 'confident', 'motivated', 'focused']
      const isPositive = positiveEmotions.includes(analytics.dominantEmotion)
      
      result.push({
        type: isPositive ? 'positive' : 'neutral',
        icon: Heart,
        title: 'Emotional Trend',
        message: `Your dominant emotional state is "${analytics.dominantEmotion}". ${
          isPositive ? 'Great energy!' : 'Remember to take care of yourself.'
        }`,
        color: isPositive ? '#10b981' : '#8b5cf6'
      })
    }

    // Confidence insight
    const totalConfidence = Object.values(analytics.confidenceLevels).reduce((a, b) => a + b, 0)
    if (totalConfidence > 0) {
      const highPct = Math.round((analytics.confidenceLevels.high / totalConfidence) * 100)
      result.push({
        type: highPct > 50 ? 'positive' : 'tip',
        icon: Zap,
        title: 'Confidence Level',
        message: `${highPct}% of your activities show high confidence. ${
          highPct > 50 ? 'You\'re crushing it!' : 'Focus on your strengths to build confidence.'
        }`,
        color: highPct > 50 ? '#10b981' : '#f59e0b'
      })
    }

    return result
  }, [analytics])

  if (isLoading) {
    return (
      <div className="insights-page loading">
        <div className="spinner"></div>
        <p>Analyzing your patterns...</p>
      </div>
    )
  }

  return (
    <motion.div 
      className="insights-page"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="insights-header">
        <div>
          <h1>Insights</h1>
          <p className="insights-subtitle">Understand your patterns and growth</p>
        </div>
        <button className="refresh-btn" onClick={fetchInsightsData}>
          <RefreshCw size={18} />
        </button>
      </div>

      {/* Time Range Selector */}
      <div className="time-range-selector">
        {['week', 'month', 'all'].map(range => (
          <button
            key={range}
            className={`range-btn ${timeRange === range ? 'active' : ''}`}
            onClick={() => setTimeRange(range)}
          >
            {range === 'all' ? 'All Time' : `This ${range.charAt(0).toUpperCase() + range.slice(1)}`}
          </button>
        ))}
      </div>

      {!analytics ? (
        <div className="empty-state card">
          <BarChart3 size={48} />
          <h3>No Data Yet</h3>
          <p>Start tracking your activities to see insights here</p>
        </div>
      ) : (
        <>
          {/* Stats Overview */}
          <div className="stats-grid">
            <motion.div 
              className="stat-card card"
              whileHover={{ scale: 1.02 }}
            >
              <div className="stat-icon" style={{ background: 'rgba(59, 130, 246, 0.1)' }}>
                <Activity size={24} style={{ color: 'var(--accent-primary)' }} />
              </div>
              <div className="stat-content">
                <span className="stat-value">{analytics.total}</span>
                <span className="stat-label">Total Entries</span>
              </div>
            </motion.div>

            <motion.div 
              className="stat-card card"
              whileHover={{ scale: 1.02 }}
            >
              <div className="stat-icon" style={{ background: 'rgba(16, 185, 129, 0.1)' }}>
                <TrendingUp size={24} style={{ color: '#10b981' }} />
              </div>
              <div className="stat-content">
                <span className="stat-value">{analytics.avgActivity}</span>
                <span className="stat-label">Daily Average</span>
              </div>
            </motion.div>

            <motion.div 
              className="stat-card card"
              whileHover={{ scale: 1.02 }}
            >
              <div className="stat-icon" style={{ background: 'rgba(245, 158, 11, 0.1)' }}>
                <Flame size={24} style={{ color: '#f59e0b' }} />
              </div>
              <div className="stat-content">
                <span className="stat-value">{analytics.recentDays.length}</span>
                <span className="stat-label">Active Days</span>
              </div>
            </motion.div>

            <motion.div 
              className="stat-card card"
              whileHover={{ scale: 1.02 }}
            >
              <div className="stat-icon" style={{ background: 'rgba(139, 92, 246, 0.1)' }}>
                <Award size={24} style={{ color: '#8b5cf6' }} />
              </div>
              <div className="stat-content">
                <span className="stat-value">{analytics.confidenceLevels.high}</span>
                <span className="stat-label">High Confidence</span>
              </div>
            </motion.div>
          </div>

          {/* Category Distribution */}
          <div className="insights-grid">
            <motion.div 
              className="distribution-card card"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
            >
              <h3>
                <PieChart size={18} />
                Category Distribution
              </h3>
              <div className="distribution-bars">
                {analytics.categoryPercentages.map((cat, idx) => {
                  const config = CATEGORY_CONFIG[cat.category] || {}
                  return (
                    <div key={cat.category} className="dist-item">
                      <div className="dist-label">
                        {config.icon && <config.icon size={16} style={{ color: config.color }} />}
                        <span>{config.label || cat.category}</span>
                        <span className="dist-count">{cat.count}</span>
                      </div>
                      <div className="dist-bar-container">
                        <motion.div 
                          className="dist-bar"
                          style={{ background: config.color || 'var(--accent-primary)' }}
                          initial={{ width: 0 }}
                          animate={{ width: `${cat.percentage}%` }}
                          transition={{ delay: 0.2 + idx * 0.1, duration: 0.5 }}
                        />
                        <span className="dist-pct">{cat.percentage}%</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </motion.div>

            {/* AI Insights */}
            <motion.div 
              className="ai-insights-card card"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
            >
              <h3>
                <Zap size={18} />
                AI Recommendations
              </h3>
              <div className="insights-list">
                <AnimatePresence>
                  {insights.map((insight, idx) => (
                    <motion.div
                      key={idx}
                      className="insight-item"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.3 + idx * 0.1 }}
                    >
                      <div 
                        className="insight-icon"
                        style={{ background: `${insight.color}20`, color: insight.color }}
                      >
                        <insight.icon size={18} />
                      </div>
                      <div className="insight-content">
                        <h4>{insight.title}</h4>
                        <p>{insight.message}</p>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </motion.div>
          </div>

          {/* Activity Timeline */}
          <motion.div 
            className="timeline-card card"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <h3>
              <Calendar size={18} />
              Recent Activity
            </h3>
            <div className="timeline-chart">
              {analytics.recentDays.map((date, idx) => {
                const count = analytics.dailyActivity[date] || 0
                const maxCount = Math.max(...Object.values(analytics.dailyActivity))
                const height = maxCount > 0 ? (count / maxCount) * 100 : 0
                
                return (
                  <div key={date} className="timeline-bar-wrapper">
                    <motion.div 
                      className="timeline-bar"
                      initial={{ height: 0 }}
                      animate={{ height: `${height}%` }}
                      transition={{ delay: 0.4 + idx * 0.05, duration: 0.3 }}
                    />
                    <span className="timeline-label">
                      {new Date(date).toLocaleDateString('en', { weekday: 'short' })}
                    </span>
                    <span className="timeline-count">{count}</span>
                  </div>
                )
              })}
            </div>
          </motion.div>
        </>
      )}
    </motion.div>
  )
}

export default InsightsPage
