import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import { BookOpen, Dumbbell, Briefcase, Sparkles, FileText } from 'lucide-react'
import './CategoryBreakdown.css'

const CATEGORY_CONFIG = {
  STUDY: { color: '#6366f1', Icon: BookOpen, label: 'Study' },
  HEALTH: { color: '#10b981', Icon: Dumbbell, label: 'Health' },
  WORK: { color: '#f59e0b', Icon: Briefcase, label: 'Work' },
  LIFE: { color: '#ec4899', Icon: Sparkles, label: 'Life' }
}

function CategoryBreakdown({ categories }) {
  // Aggregate by main category
  const aggregated = categories.reduce((acc, cat) => {
    if (!acc[cat.category]) {
      acc[cat.category] = { category: cat.category, count: 0, subcategories: [] }
    }
    acc[cat.category].count += cat.count
    acc[cat.category].subcategories.push(cat.subcategory)
    return acc
  }, {})

  const chartData = Object.values(aggregated).map(cat => ({
    name: cat.category,
    value: cat.count,
    config: CATEGORY_CONFIG[cat.category] || { color: '#94a3b8', Icon: FileText, label: cat.category }
  }))

  const total = chartData.reduce((sum, d) => sum + d.value, 0)

  return (
    <div className="category-breakdown card">
      <h3>Category Mix</h3>

      {chartData.length > 0 ? (
        <>
          <div className="pie-container">
            <ResponsiveContainer width="100%" height={160}>
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={70}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {chartData.map((entry, index) => (
                    <Cell key={index} fill={entry.config.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip total={total} />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pie-center">
              <span className="pie-total">{total}</span>
              <span className="pie-label">entries</span>
            </div>
          </div>

          <div className="category-list">
            {chartData.map((cat, index) => {
              const IconComponent = cat.config.Icon
              return (
                <div key={index} className="category-item">
                  <span className="cat-icon"><IconComponent size={16} /></span>
                  <span className="cat-name">{cat.config.label}</span>
                  <span className="cat-count">{cat.value}</span>
                  <div className="cat-bar">
                    <div 
                      className="cat-bar-fill"
                      style={{ 
                        width: `${(cat.value / total) * 100}%`,
                        background: cat.config.color
                      }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </>
      ) : (
        <div className="empty-state">
          <p>No data yet</p>
          <span>Start sharing to see your category breakdown</span>
        </div>
      )}
    </div>
  )
}

function CustomTooltip({ active, payload, total }) {
  if (!active || !payload?.length) return null

  const data = payload[0]
  const percentage = Math.round((data.value / total) * 100)
  const IconComponent = data.payload.config.Icon

  return (
    <div className="pie-tooltip">
      <span className="tooltip-icon"><IconComponent size={14} /></span>
      <span className="tooltip-name">{data.payload.config.label}</span>
      <span className="tooltip-value">{percentage}%</span>
    </div>
  )
}

export default CategoryBreakdown
