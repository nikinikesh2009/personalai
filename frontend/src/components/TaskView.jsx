import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Plus,
  Circle,
  CircleDot,
  PlayCircle,
  PauseCircle,
  CheckCircle,
  Loader2,
  Trash2,
  MoreVertical,
  Zap,
  ChevronRight
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import './TaskView.css'

const TASK_STATES = {
  not_started: { label: 'Not Started', icon: Circle, color: '#6b7280' },
  touched: { label: 'Touched', icon: CircleDot, color: '#f59e0b' },
  in_progress: { label: 'In Progress', icon: PlayCircle, color: '#3b82f6' },
  almost_there: { label: 'Almost There', icon: Zap, color: '#10b981' },
  parked: { label: 'Parked', icon: PauseCircle, color: '#8b5cf6' },
  done: { label: 'Done', icon: CheckCircle, color: '#22c55e' }
}

function TaskView() {
  const { getAuthHeader } = useAuth()
  const [tasks, setTasks] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [newTaskInput, setNewTaskInput] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const [stats, setStats] = useState(null)
  const [expandedTask, setExpandedTask] = useState(null)
  const [filter, setFilter] = useState('active') // 'active', 'all', 'done'

  useEffect(() => {
    loadTasks()
    loadStats()
  }, [filter])

  const loadTasks = async () => {
    try {
      const params = new URLSearchParams()
      if (filter === 'done') {
        params.append('status', 'done')
        params.append('includeCompleted', 'true')
      } else if (filter === 'all') {
        params.append('includeCompleted', 'true')
      }
      
      const response = await fetch(`/api/tasks?${params}`, {
        headers: { ...getAuthHeader() }
      })
      const data = await response.json()
      if (data.success) {
        setTasks(data.tasks)
      }
    } catch (error) {
      console.error('Failed to load tasks:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const loadStats = async () => {
    try {
      const response = await fetch('/api/tasks/stats', {
        headers: { ...getAuthHeader() }
      })
      const data = await response.json()
      if (data.success) {
        setStats(data.stats)
      }
    } catch (error) {
      console.error('Failed to load stats:', error)
    }
  }

  const createTask = async (e) => {
    e.preventDefault()
    if (!newTaskInput.trim() || isCreating) return

    setIsCreating(true)
    try {
      const response = await fetch('/api/tasks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeader()
        },
        body: JSON.stringify({ input: newTaskInput.trim() })
      })
      const data = await response.json()
      if (data.success) {
        setTasks(prev => [data.task, ...prev])
        setNewTaskInput('')
        loadStats()
      }
    } catch (error) {
      console.error('Failed to create task:', error)
    } finally {
      setIsCreating(false)
    }
  }

  const addEffort = async (taskId, amount) => {
    try {
      const response = await fetch(`/api/tasks/${taskId}/effort`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeader()
        },
        body: JSON.stringify({ amount })
      })
      const data = await response.json()
      if (data.success) {
        setTasks(prev => prev.map(t => t.id === taskId ? data.task : t))
        loadStats()
      }
    } catch (error) {
      console.error('Failed to add effort:', error)
    }
  }

  const updateStatus = async (taskId, status) => {
    try {
      const response = await fetch(`/api/tasks/${taskId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeader()
        },
        body: JSON.stringify({ status })
      })
      const data = await response.json()
      if (data.success) {
        if (status === 'done' && filter === 'active') {
          setTasks(prev => prev.filter(t => t.id !== taskId))
        } else {
          setTasks(prev => prev.map(t => t.id === taskId ? data.task : t))
        }
        loadStats()
      }
    } catch (error) {
      console.error('Failed to update status:', error)
    }
  }

  const deleteTask = async (taskId) => {
    try {
      const response = await fetch(`/api/tasks/${taskId}`, {
        method: 'DELETE',
        headers: { ...getAuthHeader() }
      })
      const data = await response.json()
      if (data.success) {
        setTasks(prev => prev.filter(t => t.id !== taskId))
        loadStats()
      }
    } catch (error) {
      console.error('Failed to delete task:', error)
    }
  }

  return (
    <div className="task-view">
      <header className="task-header">
        <div className="task-title">
          <h1>Tasks</h1>
          <p>No deadlines. No overdue. Just momentum.</p>
        </div>
        
        {stats && (
          <div className="task-stats">
            <div className="stat-item">
              <span className="stat-value">{stats.total}</span>
              <span className="stat-label">Total</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">{Math.round(stats.avgMomentum)}%</span>
              <span className="stat-label">Avg Momentum</span>
            </div>
          </div>
        )}
      </header>

      {/* Create Task */}
      <form className="create-task" onSubmit={createTask}>
        <input
          type="text"
          value={newTaskInput}
          onChange={(e) => setNewTaskInput(e.target.value)}
          placeholder="What do you need to do? (natural language)"
          disabled={isCreating}
        />
        <button type="submit" disabled={!newTaskInput.trim() || isCreating}>
          {isCreating ? <Loader2 size={18} className="spin" /> : <Plus size={18} />}
        </button>
      </form>

      {/* Filters */}
      <div className="task-filters">
        {['active', 'all', 'done'].map(f => (
          <button
            key={f}
            className={`filter-btn ${filter === f ? 'active' : ''}`}
            onClick={() => setFilter(f)}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {/* Task List */}
      <div className="task-list">
        {isLoading ? (
          <div className="loading-state">
            <Loader2 size={24} className="spin" />
            <span>Loading tasks...</span>
          </div>
        ) : tasks.length === 0 ? (
          <div className="empty-state">
            <Circle size={48} strokeWidth={1} />
            <p>No tasks yet. Create one above.</p>
          </div>
        ) : (
          <AnimatePresence>
            {tasks.map((task, index) => {
              const stateConfig = TASK_STATES[task.status] || TASK_STATES.not_started
              const StateIcon = stateConfig.icon
              const isExpanded = expandedTask === task.id
              
              return (
                <motion.div
                  key={task.id}
                  className={`task-item ${task.status} ${isExpanded ? 'expanded' : ''}`}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -100 }}
                  transition={{ delay: index * 0.05 }}
                  layout
                >
                  <div className="task-main" onClick={() => setExpandedTask(isExpanded ? null : task.id)}>
                    <div className="task-status" style={{ color: stateConfig.color }}>
                      <StateIcon size={20} />
                    </div>
                    
                    <div className="task-content">
                      <span className="task-title-text">{task.title}</span>
                      <div className="task-meta">
                        <span className="task-state-label" style={{ color: stateConfig.color }}>
                          {stateConfig.label}
                        </span>
                        {task.domain && (
                          <span className="task-domain">{task.domain}</span>
                        )}
                      </div>
                    </div>
                    
                    <div className="task-momentum">
                      <div className="momentum-bar">
                        <div 
                          className="momentum-fill"
                          style={{ 
                            width: `${task.momentum}%`,
                            background: stateConfig.color
                          }}
                        />
                      </div>
                      <span className="momentum-value">{Math.round(task.momentum)}%</span>
                    </div>
                    
                    <ChevronRight size={18} className={`expand-icon ${isExpanded ? 'rotated' : ''}`} />
                  </div>

                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        className="task-expanded"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                      >
                        <div className="effort-buttons">
                          <span className="effort-label">Add effort:</span>
                          <button onClick={() => addEffort(task.id, 'tiny')}>Tiny</button>
                          <button onClick={() => addEffort(task.id, 'small')}>Small</button>
                          <button onClick={() => addEffort(task.id, 'medium')}>Medium</button>
                          <button onClick={() => addEffort(task.id, 'large')}>Large</button>
                        </div>

                        <div className="status-buttons">
                          <span className="status-label">Change status:</span>
                          {Object.entries(TASK_STATES).map(([key, config]) => (
                            <button
                              key={key}
                              className={task.status === key ? 'active' : ''}
                              onClick={() => updateStatus(task.id, key)}
                              style={{ '--btn-color': config.color }}
                            >
                              {config.label}
                            </button>
                          ))}
                        </div>

                        <div className="task-actions">
                          <button className="delete-btn" onClick={() => deleteTask(task.id)}>
                            <Trash2 size={14} />
                            Delete
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              )
            })}
          </AnimatePresence>
        )}
      </div>
    </div>
  )
}

export default TaskView
