/**
 * Task System
 * Natural language task creation and momentum-based tracking
 * 
 * Task States:
 * - not_started: Task hasn't been touched
 * - touched: User acknowledged/started briefly
 * - in_progress: Actively working
 * - almost_there: Near completion
 * - parked: Intentionally paused
 * - done: Completed
 * 
 * NO overdue, NO red warnings, NO deadlines by default
 * Progress is momentum-based, not time-based
 */

const { pool } = require('../db/init');

const TASK_STATES = {
  NOT_STARTED: 'not_started',
  TOUCHED: 'touched',
  IN_PROGRESS: 'in_progress',
  ALMOST_THERE: 'almost_there',
  PARKED: 'parked',
  DONE: 'done'
};

// State progression for visual representation
const STATE_PROGRESS = {
  [TASK_STATES.NOT_STARTED]: 0,
  [TASK_STATES.TOUCHED]: 15,
  [TASK_STATES.IN_PROGRESS]: 50,
  [TASK_STATES.ALMOST_THERE]: 85,
  [TASK_STATES.PARKED]: null, // Special case
  [TASK_STATES.DONE]: 100
};

class TaskSystem {
  /**
   * Create a task from natural language
   */
  async createTask(userId, naturalLanguage, domain = null) {
    const parsed = this.parseNaturalLanguage(naturalLanguage);
    
    try {
      const result = await pool.query(
        `INSERT INTO tasks (user_id, domain, title, description, status, momentum, created_from)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [userId, domain, parsed.title, parsed.description, TASK_STATES.NOT_STARTED, 0, naturalLanguage]
      );
      
      return this.formatTask(result.rows[0]);
    } catch (error) {
      console.error('Create task error:', error);
      throw error;
    }
  }

  /**
   * Parse natural language into task components
   */
  parseNaturalLanguage(input) {
    // Extract potential task from natural language
    let title = input;
    let description = null;
    
    // Common patterns
    const patterns = [
      /^(?:i need to|i want to|i should|gotta|need to|must|should|gonna)\s+(.+)/i,
      /^(?:remind me to|don't forget to|remember to)\s+(.+)/i,
      /^(?:todo:|task:|-|\*)\s*(.+)/i
    ];
    
    for (const pattern of patterns) {
      const match = input.match(pattern);
      if (match) {
        title = match[1].trim();
        break;
      }
    }
    
    // Clean up title
    title = title.replace(/^(to\s+)/i, '');
    title = title.charAt(0).toUpperCase() + title.slice(1);
    
    // If title is long, split into title and description
    if (title.length > 100) {
      const splitPoint = title.lastIndexOf(' ', 100);
      description = title.substring(splitPoint + 1);
      title = title.substring(0, splitPoint) + '...';
    }
    
    return { title, description };
  }

  /**
   * Update task with effort (increases momentum)
   */
  async addEffort(taskId, userId, effortData = {}) {
    const { amount = 'small', notes } = effortData;
    
    // Small effort ALWAYS increases progress
    const momentumIncrease = {
      tiny: 3,
      small: 8,
      medium: 15,
      large: 25
    }[amount] || 8;

    try {
      // Get current task
      const current = await pool.query(
        'SELECT * FROM tasks WHERE id = $1 AND user_id = $2',
        [taskId, userId]
      );
      
      if (current.rows.length === 0) return null;
      
      const task = current.rows[0];
      const newMomentum = Math.min(100, (task.momentum || 0) + momentumIncrease);
      
      // Auto-progress status based on momentum
      let newStatus = task.status;
      if (task.status === TASK_STATES.NOT_STARTED && newMomentum > 0) {
        newStatus = TASK_STATES.TOUCHED;
      } else if (task.status === TASK_STATES.TOUCHED && newMomentum >= 20) {
        newStatus = TASK_STATES.IN_PROGRESS;
      } else if (task.status === TASK_STATES.IN_PROGRESS && newMomentum >= 75) {
        newStatus = TASK_STATES.ALMOST_THERE;
      }
      
      // Update effort history
      const effortHistory = task.effort_history || [];
      effortHistory.push({
        timestamp: new Date().toISOString(),
        amount,
        notes,
        momentumBefore: task.momentum,
        momentumAfter: newMomentum
      });
      
      const result = await pool.query(
        `UPDATE tasks 
         SET momentum = $3, status = $4, effort_history = $5, updated_at = NOW()
         WHERE id = $1 AND user_id = $2
         RETURNING *`,
        [taskId, userId, newMomentum, newStatus, JSON.stringify(effortHistory)]
      );
      
      return this.formatTask(result.rows[0]);
    } catch (error) {
      console.error('Add effort error:', error);
      throw error;
    }
  }

  /**
   * Update task status directly
   */
  async updateStatus(taskId, userId, newStatus) {
    if (!Object.values(TASK_STATES).includes(newStatus)) {
      throw new Error('Invalid task status');
    }
    
    try {
      const updateData = { status: newStatus };
      
      // Handle completion
      if (newStatus === TASK_STATES.DONE) {
        updateData.completed_at = new Date();
        updateData.momentum = 100;
      }
      
      // Handle parking (preserve momentum)
      if (newStatus === TASK_STATES.PARKED) {
        // Just update status, keep momentum where it is
      }
      
      const result = await pool.query(
        `UPDATE tasks 
         SET status = $3, 
             momentum = COALESCE($4, momentum),
             completed_at = $5,
             updated_at = NOW()
         WHERE id = $1 AND user_id = $2
         RETURNING *`,
        [taskId, userId, updateData.status, updateData.momentum || null, updateData.completed_at || null]
      );
      
      return this.formatTask(result.rows[0]);
    } catch (error) {
      console.error('Update status error:', error);
      throw error;
    }
  }

  /**
   * Get all tasks for a user
   */
  async getTasks(userId, options = {}) {
    const { domain, status, includeCompleted = false, limit = 50 } = options;
    
    let query = 'SELECT * FROM tasks WHERE user_id = $1';
    const params = [userId];
    let paramIndex = 2;
    
    if (!includeCompleted) {
      query += ` AND status != 'done'`;
    }
    
    if (domain) {
      query += ` AND domain = $${paramIndex++}`;
      params.push(domain);
    }
    
    if (status) {
      query += ` AND status = $${paramIndex++}`;
      params.push(status);
    }
    
    query += ` ORDER BY 
      CASE status
        WHEN 'in_progress' THEN 1
        WHEN 'almost_there' THEN 2
        WHEN 'touched' THEN 3
        WHEN 'not_started' THEN 4
        WHEN 'parked' THEN 5
        WHEN 'done' THEN 6
      END,
      updated_at DESC
      LIMIT $${paramIndex}`;
    params.push(limit);
    
    try {
      const result = await pool.query(query, params);
      return result.rows.map(t => this.formatTask(t));
    } catch (error) {
      console.error('Get tasks error:', error);
      return [];
    }
  }

  /**
   * Get task by ID
   */
  async getTask(taskId, userId) {
    try {
      const result = await pool.query(
        'SELECT * FROM tasks WHERE id = $1 AND user_id = $2',
        [taskId, userId]
      );
      return result.rows[0] ? this.formatTask(result.rows[0]) : null;
    } catch (error) {
      console.error('Get task error:', error);
      return null;
    }
  }

  /**
   * Delete a task
   */
  async deleteTask(taskId, userId) {
    try {
      const result = await pool.query(
        'DELETE FROM tasks WHERE id = $1 AND user_id = $2 RETURNING id',
        [taskId, userId]
      );
      return result.rows.length > 0;
    } catch (error) {
      console.error('Delete task error:', error);
      return false;
    }
  }

  /**
   * Detect task from natural conversation
   */
  detectTaskIntent(message) {
    const taskIndicators = [
      /(?:i need to|i want to|i should|gotta|need to|must|should|gonna)\s+/i,
      /(?:remind me to|don't forget to|remember to)\s+/i,
      /(?:add task|create task|new task)/i,
      /(?:todo:|task:)/i
    ];
    
    return taskIndicators.some(pattern => pattern.test(message));
  }

  /**
   * Format task for frontend
   */
  formatTask(task) {
    if (!task) return null;
    
    return {
      id: task.id,
      title: task.title,
      description: task.description,
      domain: task.domain,
      status: task.status,
      statusLabel: this.getStatusLabel(task.status),
      momentum: task.momentum || 0,
      progressDisplay: this.getProgressDisplay(task.status, task.momentum),
      effortHistory: typeof task.effort_history === 'string' 
        ? JSON.parse(task.effort_history) 
        : (task.effort_history || []),
      createdFrom: task.created_from,
      createdAt: task.created_at,
      updatedAt: task.updated_at,
      completedAt: task.completed_at,
      isParked: task.status === TASK_STATES.PARKED
    };
  }

  getStatusLabel(status) {
    const labels = {
      [TASK_STATES.NOT_STARTED]: 'Not Started',
      [TASK_STATES.TOUCHED]: 'Touched',
      [TASK_STATES.IN_PROGRESS]: 'In Progress',
      [TASK_STATES.ALMOST_THERE]: 'Almost There',
      [TASK_STATES.PARKED]: 'Parked',
      [TASK_STATES.DONE]: 'Done'
    };
    return labels[status] || 'Unknown';
  }

  getProgressDisplay(status, momentum) {
    if (status === TASK_STATES.PARKED) {
      return {
        type: 'parked',
        value: momentum,
        label: 'Paused'
      };
    }
    
    if (status === TASK_STATES.DONE) {
      return {
        type: 'complete',
        value: 100,
        label: 'Complete'
      };
    }
    
    return {
      type: 'momentum',
      value: momentum,
      label: `${momentum}% momentum`
    };
  }

  /**
   * Get task statistics
   */
  async getStats(userId) {
    try {
      const result = await pool.query(`
        SELECT 
          status,
          COUNT(*) as count,
          AVG(momentum) as avg_momentum
        FROM tasks
        WHERE user_id = $1
        GROUP BY status
      `, [userId]);
      
      const stats = {
        total: 0,
        byStatus: {},
        avgMomentum: 0
      };
      
      let totalMomentum = 0;
      let activeTasks = 0;
      
      for (const row of result.rows) {
        stats.byStatus[row.status] = {
          count: parseInt(row.count),
          avgMomentum: parseFloat(row.avg_momentum) || 0
        };
        stats.total += parseInt(row.count);
        
        if (row.status !== TASK_STATES.DONE && row.status !== TASK_STATES.PARKED) {
          totalMomentum += (parseFloat(row.avg_momentum) || 0) * parseInt(row.count);
          activeTasks += parseInt(row.count);
        }
      }
      
      stats.avgMomentum = activeTasks > 0 ? totalMomentum / activeTasks : 0;
      
      return stats;
    } catch (error) {
      console.error('Get stats error:', error);
      return { total: 0, byStatus: {}, avgMomentum: 0 };
    }
  }
}

module.exports = {
  taskSystem: new TaskSystem(),
  TASK_STATES
};
