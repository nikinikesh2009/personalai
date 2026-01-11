/**
 * Widgets Routes
 * API endpoints for managing user widgets (Personal Space tools)
 */

const express = require('express');
const router = express.Router();
const widgetService = require('../services/widgetService');
const { authenticateToken } = require('./auth');

/**
 * GET /api/widgets/pinned
 * Get pinned widgets for dashboard (MUST be before /:id routes)
 */
router.get('/pinned', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const pinnedWidgets = await widgetService.getPinnedWidgets(userId);
    
    res.json({
      success: true,
      widgets: pinnedWidgets,
      count: pinnedWidgets.length
    });
  } catch (error) {
    console.error('Get pinned widgets error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch pinned widgets'
    });
  }
});

/**
 * GET /api/widgets/types
 * Get available widget types (MUST be before /:id routes)
 */
router.get('/types', authenticateToken, (req, res) => {
  const widgetTypes = [
    { type: 'countdown', name: 'Countdown Timer', icon: '⏳', description: 'Count down to an important date or event' },
    { type: 'attendance_tracker', name: 'Attendance Tracker', icon: '📚', description: 'Track your class attendance' },
    { type: 'habit_tracker', name: 'Habit Tracker', icon: '🔥', description: 'Build and track daily habits' },
    { type: 'timetable', name: 'Timetable', icon: '📅', description: 'Your weekly class schedule' },
    { type: 'goal_tracker', name: 'Goal Tracker', icon: '🎯', description: 'Track progress on your goals' },
    { type: 'checklist', name: 'Checklist', icon: '✅', description: 'To-do list for tasks' },
    { type: 'progress_bar', name: 'Progress Bar', icon: '📊', description: 'Track completion percentage' },
    { type: 'timer', name: 'Timer', icon: '⏱️', description: 'Countdown timer for focused work' },
    { type: 'stopwatch', name: 'Stopwatch', icon: '⏱️', description: 'Track elapsed time' },
    { type: 'pomodoro', name: 'Pomodoro Timer', icon: '🍅', description: '25/5 focus and break intervals' },
    { type: 'water_tracker', name: 'Water Tracker', icon: '💧', description: 'Stay hydrated throughout the day' },
    { type: 'mood_tracker', name: 'Mood Tracker', icon: '😊', description: 'Log your daily mood' },
    { type: 'study_timer', name: 'Study Timer', icon: '📖', description: 'Track study time by subject' },
    { type: 'day_counter', name: 'Day Counter', icon: '📆', description: 'Count days since a date' },
    { type: 'note', name: 'Quick Note', icon: '📝', description: 'Sticky notes for reminders' },
    { type: 'class_schedule', name: 'Class Schedule', icon: '🎓', description: 'Your class timetable' },
    { type: 'exam_countdown', name: 'Exam Countdown', icon: '📖', description: 'Countdown to exam dates' }
  ];
  
  res.json({
    success: true,
    types: widgetTypes
  });
});

/**
 * GET /api/widgets
 * Get all widgets for the authenticated user
 */
router.get('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const widgets = await widgetService.getUserWidgets(userId);
    
    res.json({
      success: true,
      widgets,
      count: widgets.length
    });
  } catch (error) {
    console.error('Get widgets error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch widgets'
    });
  }
});

/**
 * GET /api/widgets/:id
 * Get a specific widget
 */
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const widgetId = parseInt(req.params.id);
    
    const widget = await widgetService.getWidget(widgetId, userId);
    
    if (!widget) {
      return res.status(404).json({
        success: false,
        error: 'Widget not found'
      });
    }
    
    res.json({
      success: true,
      widget
    });
  } catch (error) {
    console.error('Get widget error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch widget'
    });
  }
});

/**
 * POST /api/widgets
 * Create a new widget manually
 */
router.post('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { widgetType, title, config, data } = req.body;
    
    if (!widgetType || !title) {
      return res.status(400).json({
        success: false,
        error: 'Widget type and title are required'
      });
    }
    
    const widget = await widgetService.createWidget(userId, widgetType, title, { ...config, name: title });
    
    res.json({
      success: true,
      widget,
      message: widgetService.generateCreationResponse(widget)
    });
  } catch (error) {
    console.error('Create widget error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create widget'
    });
  }
});

/**
 * PUT /api/widgets/:id
 * Update a widget
 */
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const widgetId = parseInt(req.params.id);
    const updates = req.body;
    
    const widget = await widgetService.updateWidget(widgetId, userId, updates);
    
    if (!widget) {
      return res.status(404).json({
        success: false,
        error: 'Widget not found'
      });
    }
    
    res.json({
      success: true,
      widget
    });
  } catch (error) {
    console.error('Update widget error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update widget'
    });
  }
});

/**
 * PUT /api/widgets/:id/data
 * Update widget data (for tracking actions like marking attendance)
 */
router.put('/:id/data', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const widgetId = parseInt(req.params.id);
    const newData = req.body;
    
    const widget = await widgetService.updateWidgetData(widgetId, userId, newData);
    
    if (!widget) {
      return res.status(404).json({
        success: false,
        error: 'Widget not found'
      });
    }
    
    res.json({
      success: true,
      widget
    });
  } catch (error) {
    console.error('Update widget data error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update widget data'
    });
  }
});

/**
 * DELETE /api/widgets/:id
 * Delete a widget
 */
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const widgetId = parseInt(req.params.id);
    
    const deleted = await widgetService.deleteWidget(widgetId, userId);
    
    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: 'Widget not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Widget deleted'
    });
  } catch (error) {
    console.error('Delete widget error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete widget'
    });
  }
});

/**
 * PUT /api/widgets/:id/pin
 * Pin/Unpin a widget to dashboard
 */
router.put('/:id/pin', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const widgetId = parseInt(req.params.id);
    const { pinned } = req.body;
    
    const widget = await widgetService.pinWidget(widgetId, userId, pinned !== false);
    
    if (!widget) {
      return res.status(404).json({
        success: false,
        error: 'Widget not found'
      });
    }
    
    res.json({
      success: true,
      widget,
      message: pinned ? 'Widget pinned to dashboard!' : 'Widget unpinned from dashboard'
    });
  } catch (error) {
    console.error('Pin widget error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to pin/unpin widget'
    });
  }
});

module.exports = router;
