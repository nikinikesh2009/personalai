import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { BarChart3, TrendingUp, Target, Calendar } from 'lucide-react'
import './ChatDataViz.css'

// Simple bar chart component for chat
export function ChatBarChart({ data, title, color = '#6366f1' }) {
  if (!data || data.length === 0) return null
  
  const max = Math.max(...data.map(d => d.value), 1)
  
  return (
    <motion.div 
      className="chat-data-viz bar-chart"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="viz-header">
        <BarChart3 size={16} />
        <span>{title}</span>
      </div>
      <div className="bar-chart-container">
        {data.map((item, i) => (
          <div key={i} className="bar-item">
            <div className="bar-label">{item.label}</div>
            <div className="bar-track">
              <motion.div 
                className="bar-fill"
                style={{ backgroundColor: color }}
                initial={{ width: 0 }}
                animate={{ width: `${(item.value / max) * 100}%` }}
                transition={{ delay: i * 0.1, duration: 0.5 }}
              />
            </div>
            <div className="bar-value">{item.value}</div>
          </div>
        ))}
      </div>
    </motion.div>
  )
}

// Progress ring for goals
export function ChatProgressRing({ current, total, label, color = '#10b981' }) {
  const percentage = Math.min((current / total) * 100, 100)
  const circumference = 2 * Math.PI * 40
  const strokeDashoffset = circumference - (percentage / 100) * circumference
  
  return (
    <motion.div 
      className="chat-data-viz progress-ring"
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
    >
      <div className="ring-container">
        <svg width="100" height="100" viewBox="0 0 100 100">
          <circle
            cx="50"
            cy="50"
            r="40"
            fill="none"
            stroke="rgba(0,0,0,0.1)"
            strokeWidth="8"
          />
          <motion.circle
            cx="50"
            cy="50"
            r="40"
            fill="none"
            stroke={color}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 1, ease: "easeOut" }}
            transform="rotate(-90 50 50)"
          />
        </svg>
        <div className="ring-center">
          <span className="ring-percentage">{Math.round(percentage)}%</span>
        </div>
      </div>
      <div className="ring-label">
        <Target size={14} />
        <span>{label}</span>
      </div>
      <div className="ring-values">
        <span>{current}</span>
        <span className="separator">/</span>
        <span>{total}</span>
      </div>
    </motion.div>
  )
}

// Timeline/Schedule view
export function ChatTimeline({ events, title }) {
  if (!events || events.length === 0) return null
  
  return (
    <motion.div 
      className="chat-data-viz timeline"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="viz-header">
        <Calendar size={16} />
        <span>{title}</span>
      </div>
      <div className="timeline-container">
        {events.map((event, i) => (
          <motion.div 
            key={i} 
            className="timeline-item"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.1 }}
          >
            <div className="timeline-dot" style={{ backgroundColor: event.color || '#6366f1' }} />
            <div className="timeline-content">
              <div className="timeline-time">{event.time}</div>
              <div className="timeline-title">{event.title}</div>
              {event.description && (
                <div className="timeline-desc">{event.description}</div>
              )}
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  )
}

// Trend indicator
export function ChatTrend({ value, change, label, isPositiveGood = true }) {
  const isPositive = change >= 0
  const isGood = isPositiveGood ? isPositive : !isPositive
  
  return (
    <motion.div 
      className="chat-data-viz trend"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
    >
      <div className="trend-value">{value}</div>
      <div className={`trend-change ${isGood ? 'positive' : 'negative'}`}>
        <TrendingUp size={14} style={{ transform: isPositive ? 'none' : 'rotate(180deg)' }} />
        <span>{isPositive ? '+' : ''}{change}%</span>
      </div>
      <div className="trend-label">{label}</div>
    </motion.div>
  )
}

// Data table for structured info
export function ChatTable({ headers, rows, title }) {
  if (!rows || rows.length === 0) return null
  
  return (
    <motion.div 
      className="chat-data-viz table"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      {title && (
        <div className="viz-header">
          <BarChart3 size={16} />
          <span>{title}</span>
        </div>
      )}
      <div className="table-container">
        <table>
          <thead>
            <tr>
              {headers.map((header, i) => (
                <th key={i}>{header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <motion.tr 
                key={i}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                {row.map((cell, j) => (
                  <td key={j}>{cell}</td>
                ))}
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
    </motion.div>
  )
}

// Stats cards grid
export function ChatStatsGrid({ stats }) {
  if (!stats || stats.length === 0) return null
  
  return (
    <motion.div 
      className="chat-data-viz stats-grid"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      {stats.map((stat, i) => (
        <motion.div 
          key={i}
          className="stat-card"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.1 }}
        >
          <div className="stat-icon" style={{ color: stat.color || '#6366f1' }}>
            {stat.icon || <BarChart3 size={20} />}
          </div>
          <div className="stat-value">{stat.value}</div>
          <div className="stat-label">{stat.label}</div>
        </motion.div>
      ))}
    </motion.div>
  )
}

export default {
  ChatBarChart,
  ChatProgressRing,
  ChatTimeline,
  ChatTrend,
  ChatTable,
  ChatStatsGrid
}
