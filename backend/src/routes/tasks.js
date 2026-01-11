/**
 * Task System Routes
 * Natural language task management
 */

const express = require('express');
const router = express.Router();
const { taskSystem, TASK_STATES } = require('../services/taskSystem');
const { authenticateToken } = require('./auth');

/**
 * POST /api/tasks
 * Create a task from natural language
 */
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { input, domain } = req.body;
    const userId = req.user.userId;

    if (!input || typeof input !== 'string' || input.trim().length === 0) {
      return res.status(400).json({
        error: 'Input is required'
      });
    }

    const task = await taskSystem.createTask(userId, input.trim(), domain);

    res.json({
      success: true,
      task
    });

  } catch (error) {
    console.error('Create task error:', error);
    res.status(500).json({
      error: 'Failed to create task'
    });
  }
});

/**
 * GET /api/tasks
 * Get all tasks for user
 */
router.get('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { domain, status, includeCompleted, limit } = req.query;

    const tasks = await taskSystem.getTasks(userId, {
      domain,
      status,
      includeCompleted: includeCompleted === 'true',
      limit: parseInt(limit) || 50
    });

    res.json({
      success: true,
      tasks,
      count: tasks.length
    });

  } catch (error) {
    console.error('Get tasks error:', error);
    res.status(500).json({
      error: 'Failed to fetch tasks',
      tasks: []
    });
  }
});

/**
 * GET /api/tasks/stats
 * Get task statistics
 */
router.get('/stats', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const stats = await taskSystem.getStats(userId);

    res.json({
      success: true,
      stats
    });

  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({
      error: 'Failed to fetch stats',
      stats: null
    });
  }
});

/**
 * GET /api/tasks/:id
 * Get a single task
 */
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const taskId = parseInt(req.params.id);

    const task = await taskSystem.getTask(taskId, userId);

    if (!task) {
      return res.status(404).json({
        error: 'Task not found'
      });
    }

    res.json({
      success: true,
      task
    });

  } catch (error) {
    console.error('Get task error:', error);
    res.status(500).json({
      error: 'Failed to fetch task'
    });
  }
});

/**
 * POST /api/tasks/:id/effort
 * Add effort to a task (increases momentum)
 */
router.post('/:id/effort', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const taskId = parseInt(req.params.id);
    const { amount, notes } = req.body;

    const task = await taskSystem.addEffort(taskId, userId, { amount, notes });

    if (!task) {
      return res.status(404).json({
        error: 'Task not found'
      });
    }

    res.json({
      success: true,
      task,
      message: `Momentum increased to ${task.momentum}%`
    });

  } catch (error) {
    console.error('Add effort error:', error);
    res.status(500).json({
      error: 'Failed to add effort'
    });
  }
});

/**
 * PATCH /api/tasks/:id/status
 * Update task status directly
 */
router.patch('/:id/status', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const taskId = parseInt(req.params.id);
    const { status } = req.body;

    if (!Object.values(TASK_STATES).includes(status)) {
      return res.status(400).json({
        error: 'Invalid status',
        validStatuses: Object.values(TASK_STATES)
      });
    }

    const task = await taskSystem.updateStatus(taskId, userId, status);

    if (!task) {
      return res.status(404).json({
        error: 'Task not found'
      });
    }

    res.json({
      success: true,
      task
    });

  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({
      error: 'Failed to update status'
    });
  }
});

/**
 * DELETE /api/tasks/:id
 * Delete a task
 */
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const taskId = parseInt(req.params.id);

    const deleted = await taskSystem.deleteTask(taskId, userId);

    if (!deleted) {
      return res.status(404).json({
        error: 'Task not found'
      });
    }

    res.json({
      success: true,
      message: 'Task deleted'
    });

  } catch (error) {
    console.error('Delete task error:', error);
    res.status(500).json({
      error: 'Failed to delete task'
    });
  }
});

/**
 * GET /api/tasks/states
 * Get available task states
 */
router.get('/meta/states', authenticateToken, async (req, res) => {
  res.json({
    success: true,
    states: TASK_STATES,
    descriptions: {
      [TASK_STATES.NOT_STARTED]: 'Task has not been touched yet',
      [TASK_STATES.TOUCHED]: 'User acknowledged or started briefly',
      [TASK_STATES.IN_PROGRESS]: 'Actively working on this',
      [TASK_STATES.ALMOST_THERE]: 'Near completion',
      [TASK_STATES.PARKED]: 'Intentionally paused',
      [TASK_STATES.DONE]: 'Completed'
    }
  });
});

module.exports = router;
