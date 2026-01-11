import { useMemo } from 'react'
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar
} from 'recharts'
import { format, subDays, parseISO, startOfDay } from 'date-fns'
import './ActivityChart.css'

function ActivityChart({ memories }) {
  const chartData = useMemo(() => {
    // Generate last 14 days
    const days = []
    for (let i = 13; i >= 0; i--) {
      const date = subDays(new Date(), i)
      const dateStr = format(date, 'yyyy-MM-dd')
      
      // Count entries per category for this day
      const dayMemories = memories.filter(m => 
        m.timestamp?.startsWith(dateStr)
      )
      
      const study = dayMemories.filter(m => m.category === 'STUDY').length
      const health = dayMemories.filter(m => m.category === 'HEALTH').length
      const work = dayMemories.filter(m => m.category === 'WORK').length
      const life = dayMemories.filter(m => m.category === 'LIFE').length
      
      days.push({
        date: dateStr,
        label: format(date, 'EEE'),
        fullDate: format(date, 'MMM d'),
        study,
        health,
        work,
        life,
        total: study + health + work + life
      })
    }
    
    return days
  }, [memories])

  const hasData = chartData.some(d => d.total > 0)

  return (
    <div className="activity-chart card">
      <div className="chart-header">
        <h3>Activity Trend</h3>
        <div className="chart-legend">
          <span className="legend-item study">Study</span>
          <span className="legend-item health">Health</span>
          <span className="legend-item work">Work</span>
          <span className="legend-item life">Life</span>
        </div>
      </div>

      <div className="chart-container">
        {hasData ? (
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="studyGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="healthGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="workGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="lifeGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ec4899" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#ec4899" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis 
                dataKey="label" 
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#64748b', fontSize: 12 }}
              />
              <YAxis 
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#64748b', fontSize: 12 }}
                allowDecimals={false}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area 
                type="monotone" 
                dataKey="study" 
                stackId="1"
                stroke="#6366f1" 
                fill="url(#studyGradient)"
                strokeWidth={2}
              />
              <Area 
                type="monotone" 
                dataKey="health" 
                stackId="1"
                stroke="#10b981" 
                fill="url(#healthGradient)"
                strokeWidth={2}
              />
              <Area 
                type="monotone" 
                dataKey="work" 
                stackId="1"
                stroke="#f59e0b" 
                fill="url(#workGradient)"
                strokeWidth={2}
              />
              <Area 
                type="monotone" 
                dataKey="life" 
                stackId="1"
                stroke="#ec4899" 
                fill="url(#lifeGradient)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="empty-chart">
            <p>Start logging to see your activity trends</p>
            <span>Your data will appear here as you use Lumana</span>
          </div>
        )}
      </div>
    </div>
  )
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null

  const data = payload[0]?.payload

  return (
    <div className="chart-tooltip">
      <div className="tooltip-header">{data?.fullDate}</div>
      <div className="tooltip-items">
        {data?.study > 0 && <div className="tooltip-item study">Study: {data.study}</div>}
        {data?.health > 0 && <div className="tooltip-item health">Health: {data.health}</div>}
        {data?.work > 0 && <div className="tooltip-item work">Work: {data.work}</div>}
        {data?.life > 0 && <div className="tooltip-item life">Life: {data.life}</div>}
        {data?.total === 0 && <div className="tooltip-item muted">No entries</div>}
      </div>
    </div>
  )
}

export default ActivityChart
