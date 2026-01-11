/**
 * Notifications API Routes
 * Handles notification settings and notification management
 */

const express = require('express');
const router = express.Router();
const pool = require('../db/init');

// Middleware to check authentication
const requireAuth = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, error: 'Authentication required' });
  }
  next();
};

router.use(requireAuth);

// =============================================
// NOTIFICATION SETTINGS
// =============================================

/**
 * GET /api/notifications/settings
 * Get user's notification settings
 */
router.get('/settings', async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Try to get existing settings
    let result = await pool.query(
      'SELECT * FROM notification_settings WHERE user_id = $1',
      [userId]
    );
    
    // If no settings exist, create defaults
    if (result.rows.length === 0) {
      result = await pool.query(
        `INSERT INTO notification_settings (user_id) 
         VALUES ($1) 
         RETURNING *`,
        [userId]
      );
    }
    
    const settings = result.rows[0];
    
    res.json({
      success: true,
      settings: {
        pushEnabled: settings.push_enabled,
        emailEnabled: settings.email_enabled,
        soundEnabled: settings.sound_enabled,
        messages: settings.messages_enabled,
        reminders: settings.reminders_enabled,
        insights: settings.insights_enabled,
        tasks: settings.tasks_enabled,
        streaks: settings.streaks_enabled,
        updates: settings.updates_enabled,
        marketing: settings.marketing_enabled,
        quietHoursEnabled: settings.quiet_hours_enabled,
        quietHoursStart: settings.quiet_hours_start,
        quietHoursEnd: settings.quiet_hours_end
      }
    });
  } catch (error) {
    console.error('Error fetching notification settings:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch settings' });
  }
});

/**
 * PUT /api/notifications/settings
 * Update user's notification settings
 */
router.put('/settings', async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      pushEnabled,
      emailEnabled,
      soundEnabled,
      messages,
      reminders,
      insights,
      tasks,
      streaks,
      updates,
      marketing,
      quietHoursEnabled,
      quietHoursStart,
      quietHoursEnd
    } = req.body;
    
    // Upsert settings
    const result = await pool.query(
      `INSERT INTO notification_settings (
        user_id, push_enabled, email_enabled, sound_enabled,
        messages_enabled, reminders_enabled, insights_enabled,
        tasks_enabled, streaks_enabled, updates_enabled, marketing_enabled,
        quiet_hours_enabled, quiet_hours_start, quiet_hours_end, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, NOW())
      ON CONFLICT (user_id) 
      DO UPDATE SET
        push_enabled = COALESCE($2, notification_settings.push_enabled),
        email_enabled = COALESCE($3, notification_settings.email_enabled),
        sound_enabled = COALESCE($4, notification_settings.sound_enabled),
        messages_enabled = COALESCE($5, notification_settings.messages_enabled),
        reminders_enabled = COALESCE($6, notification_settings.reminders_enabled),
        insights_enabled = COALESCE($7, notification_settings.insights_enabled),
        tasks_enabled = COALESCE($8, notification_settings.tasks_enabled),
        streaks_enabled = COALESCE($9, notification_settings.streaks_enabled),
        updates_enabled = COALESCE($10, notification_settings.updates_enabled),
        marketing_enabled = COALESCE($11, notification_settings.marketing_enabled),
        quiet_hours_enabled = COALESCE($12, notification_settings.quiet_hours_enabled),
        quiet_hours_start = COALESCE($13, notification_settings.quiet_hours_start),
        quiet_hours_end = COALESCE($14, notification_settings.quiet_hours_end),
        updated_at = NOW()
      RETURNING *`,
      [
        userId, pushEnabled, emailEnabled, soundEnabled,
        messages, reminders, insights, tasks, streaks, updates, marketing,
        quietHoursEnabled, quietHoursStart, quietHoursEnd
      ]
    );
    
    const settings = result.rows[0];
    
    res.json({
      success: true,
      message: 'Settings updated successfully',
      settings: {
        pushEnabled: settings.push_enabled,
        emailEnabled: settings.email_enabled,
        soundEnabled: settings.sound_enabled,
        messages: settings.messages_enabled,
        reminders: settings.reminders_enabled,
        insights: settings.insights_enabled,
        tasks: settings.tasks_enabled,
        streaks: settings.streaks_enabled,
        updates: settings.updates_enabled,
        marketing: settings.marketing_enabled,
        quietHoursEnabled: settings.quiet_hours_enabled,
        quietHoursStart: settings.quiet_hours_start,
        quietHoursEnd: settings.quiet_hours_end
      }
    });
  } catch (error) {
    console.error('Error updating notification settings:', error);
    res.status(500).json({ success: false, error: 'Failed to update settings' });
  }
});

/**
 * PATCH /api/notifications/settings/:key
 * Toggle a single notification setting
 */
router.patch('/settings/:key', async (req, res) => {
  try {
    const userId = req.user.id;
    const { key } = req.params;
    const { value } = req.body;
    
    // Map frontend keys to database columns
    const keyMap = {
      pushEnabled: 'push_enabled',
      emailEnabled: 'email_enabled',
      soundEnabled: 'sound_enabled',
      messages: 'messages_enabled',
      reminders: 'reminders_enabled',
      insights: 'insights_enabled',
      tasks: 'tasks_enabled',
      streaks: 'streaks_enabled',
      updates: 'updates_enabled',
      marketing: 'marketing_enabled',
      quietHoursEnabled: 'quiet_hours_enabled'
    };
    
    const dbColumn = keyMap[key];
    if (!dbColumn) {
      return res.status(400).json({ success: false, error: 'Invalid setting key' });
    }
    
    // First ensure settings exist
    await pool.query(
      `INSERT INTO notification_settings (user_id) 
       VALUES ($1) 
       ON CONFLICT (user_id) DO NOTHING`,
      [userId]
    );
    
    // Update the specific setting
    const result = await pool.query(
      `UPDATE notification_settings 
       SET ${dbColumn} = $2, updated_at = NOW()
       WHERE user_id = $1
       RETURNING *`,
      [userId, value]
    );
    
    res.json({
      success: true,
      key,
      value: result.rows[0][dbColumn]
    });
  } catch (error) {
    console.error('Error toggling notification setting:', error);
    res.status(500).json({ success: false, error: 'Failed to update setting' });
  }
});

// =============================================
// NOTIFICATIONS
// =============================================

/**
 * GET /api/notifications
 * Get user's notifications
 */
router.get('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const { unreadOnly, limit = 50 } = req.query;
    
    let query = `
      SELECT * FROM notifications 
      WHERE user_id = $1 AND is_dismissed = FALSE
    `;
    const params = [userId];
    
    if (unreadOnly === 'true') {
      query += ' AND is_read = FALSE';
    }
    
    query += ' ORDER BY created_at DESC LIMIT $2';
    params.push(parseInt(limit));
    
    const result = await pool.query(query, params);
    
    // Get unread count
    const countResult = await pool.query(
      'SELECT COUNT(*) FROM notifications WHERE user_id = $1 AND is_read = FALSE AND is_dismissed = FALSE',
      [userId]
    );
    
    res.json({
      success: true,
      notifications: result.rows.map(n => ({
        id: n.id,
        type: n.type,
        title: n.title,
        body: n.body,
        icon: n.icon,
        actionUrl: n.action_url,
        isRead: n.is_read,
        createdAt: n.created_at,
        metadata: n.metadata
      })),
      unreadCount: parseInt(countResult.rows[0].count)
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch notifications' });
  }
});

/**
 * POST /api/notifications
 * Create a new notification (internal use or system)
 */
router.post('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const { type, title, body, icon, actionUrl, metadata } = req.body;
    
    if (!type || !title) {
      return res.status(400).json({ success: false, error: 'Type and title required' });
    }
    
    // Check if user has this notification type enabled
    const settingsResult = await pool.query(
      'SELECT * FROM notification_settings WHERE user_id = $1',
      [userId]
    );
    
    if (settingsResult.rows.length > 0) {
      const settings = settingsResult.rows[0];
      const typeMap = {
        message: 'messages_enabled',
        reminder: 'reminders_enabled',
        insight: 'insights_enabled',
        task: 'tasks_enabled',
        streak: 'streaks_enabled',
        update: 'updates_enabled'
      };
      
      const settingKey = typeMap[type];
      if (settingKey && !settings[settingKey]) {
        return res.json({
          success: true,
          skipped: true,
          reason: 'Notification type disabled by user'
        });
      }
      
      // Check quiet hours
      if (settings.quiet_hours_enabled) {
        const now = new Date();
        const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
        const start = settings.quiet_hours_start;
        const end = settings.quiet_hours_end;
        
        // Check if current time is within quiet hours
        if (start <= end) {
          // Normal range (e.g., 09:00 to 17:00)
          if (currentTime >= start && currentTime <= end) {
            return res.json({
              success: true,
              skipped: true,
              reason: 'User is in quiet hours'
            });
          }
        } else {
          // Overnight range (e.g., 22:00 to 08:00)
          if (currentTime >= start || currentTime <= end) {
            return res.json({
              success: true,
              skipped: true,
              reason: 'User is in quiet hours'
            });
          }
        }
      }
    }
    
    const result = await pool.query(
      `INSERT INTO notifications (user_id, type, title, body, icon, action_url, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [userId, type, title, body, icon, actionUrl, metadata || {}]
    );
    
    res.json({
      success: true,
      notification: result.rows[0]
    });
  } catch (error) {
    console.error('Error creating notification:', error);
    res.status(500).json({ success: false, error: 'Failed to create notification' });
  }
});

/**
 * PUT /api/notifications/:id/read
 * Mark a notification as read
 */
router.put('/:id/read', async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    
    await pool.query(
      `UPDATE notifications 
       SET is_read = TRUE, read_at = NOW() 
       WHERE id = $1 AND user_id = $2`,
      [id, userId]
    );
    
    res.json({ success: true });
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({ success: false, error: 'Failed to update notification' });
  }
});

/**
 * PUT /api/notifications/read-all
 * Mark all notifications as read
 */
router.put('/read-all', async (req, res) => {
  try {
    const userId = req.user.id;
    
    await pool.query(
      `UPDATE notifications 
       SET is_read = TRUE, read_at = NOW() 
       WHERE user_id = $1 AND is_read = FALSE`,
      [userId]
    );
    
    res.json({ success: true, message: 'All notifications marked as read' });
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    res.status(500).json({ success: false, error: 'Failed to update notifications' });
  }
});

/**
 * DELETE /api/notifications/:id
 * Dismiss/delete a notification
 */
router.delete('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    
    await pool.query(
      `UPDATE notifications 
       SET is_dismissed = TRUE 
       WHERE id = $1 AND user_id = $2`,
      [id, userId]
    );
    
    res.json({ success: true });
  } catch (error) {
    console.error('Error dismissing notification:', error);
    res.status(500).json({ success: false, error: 'Failed to dismiss notification' });
  }
});

/**
 * DELETE /api/notifications
 * Clear all notifications
 */
router.delete('/', async (req, res) => {
  try {
    const userId = req.user.id;
    
    await pool.query(
      `UPDATE notifications 
       SET is_dismissed = TRUE 
       WHERE user_id = $1`,
      [userId]
    );
    
    res.json({ success: true, message: 'All notifications cleared' });
  } catch (error) {
    console.error('Error clearing notifications:', error);
    res.status(500).json({ success: false, error: 'Failed to clear notifications' });
  }
});

/**
 * GET /api/notifications/count
 * Get unread notification count
 */
router.get('/count', async (req, res) => {
  try {
    const userId = req.user.id;
    
    const result = await pool.query(
      'SELECT COUNT(*) FROM notifications WHERE user_id = $1 AND is_read = FALSE AND is_dismissed = FALSE',
      [userId]
    );
    
    res.json({
      success: true,
      count: parseInt(result.rows[0].count)
    });
  } catch (error) {
    console.error('Error getting notification count:', error);
    res.status(500).json({ success: false, error: 'Failed to get count' });
  }
});

// =============================================
// RECURRING REMINDERS
// =============================================

const recurringReminders = require('../services/recurringReminders');

/**
 * GET /api/notifications/reminders
 * Get all recurring reminders
 */
router.get('/reminders', async (req, res) => {
  try {
    const userId = req.user.id;
    const includeDisabled = req.query.includeDisabled === 'true';
    
    const reminders = await recurringReminders.getReminders(userId, includeDisabled);
    
    res.json({
      success: true,
      reminders
    });
  } catch (error) {
    console.error('Error getting reminders:', error);
    res.status(500).json({ success: false, error: 'Failed to get reminders' });
  }
});

/**
 * POST /api/notifications/reminders
 * Create a recurring reminder
 */
router.post('/reminders', async (req, res) => {
  try {
    const userId = req.user.id;
    const { message } = req.body;
    
    if (!message) {
      return res.status(400).json({ success: false, error: 'Message is required' });
    }
    
    const reminder = await recurringReminders.createFromNaturalLanguage(userId, message);
    
    if (!reminder) {
      return res.status(400).json({ 
        success: false, 
        error: 'Could not parse reminder. Try "Remind me to exercise every day at 9am"'
      });
    }
    
    res.json({
      success: true,
      reminder
    });
  } catch (error) {
    console.error('Error creating reminder:', error);
    res.status(500).json({ success: false, error: 'Failed to create reminder' });
  }
});

/**
 * PUT /api/notifications/reminders/:id/toggle
 * Toggle reminder enabled/disabled
 */
router.put('/reminders/:id/toggle', async (req, res) => {
  try {
    const userId = req.user.id;
    const reminderId = parseInt(req.params.id);
    
    const reminder = await recurringReminders.toggleReminder(reminderId, userId);
    
    if (!reminder) {
      return res.status(404).json({ success: false, error: 'Reminder not found' });
    }
    
    res.json({
      success: true,
      reminder
    });
  } catch (error) {
    console.error('Error toggling reminder:', error);
    res.status(500).json({ success: false, error: 'Failed to toggle reminder' });
  }
});

/**
 * DELETE /api/notifications/reminders/:id
 * Delete a recurring reminder
 */
router.delete('/reminders/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    const reminderId = parseInt(req.params.id);
    
    const success = await recurringReminders.deleteReminder(reminderId, userId);
    
    res.json({ success });
  } catch (error) {
    console.error('Error deleting reminder:', error);
    res.status(500).json({ success: false, error: 'Failed to delete reminder' });
  }
});

/**
 * GET /api/notifications/pending
 * Get pending reminders ready to fire (for service worker)
 */
router.get('/pending', async (req, res) => {
  try {
    const dueReminders = await recurringReminders.getDueReminders();
    
    const notifications = dueReminders.map(r => ({
      id: r.id,
      title: '⏰ Reminder',
      body: r.message,
      url: '/?view=personal'
    }));
    
    // Mark them as triggered
    for (const reminder of dueReminders) {
      await recurringReminders.updateAfterTrigger(reminder.id);
    }
    
    res.json({
      success: true,
      notifications
    });
  } catch (error) {
    console.error('Error getting pending reminders:', error);
    res.status(500).json({ success: false, error: 'Failed to get pending reminders' });
  }
});

// =============================================
// WEEKLY REPORTS
// =============================================

const weeklyReports = require('../services/weeklyReports');

/**
 * GET /api/notifications/reports
 * Get weekly reports
 */
router.get('/reports', async (req, res) => {
  try {
    const userId = req.user.id;
    const limit = parseInt(req.query.limit) || 10;
    
    const reports = await weeklyReports.getReports(userId, limit);
    
    res.json({
      success: true,
      reports
    });
  } catch (error) {
    console.error('Error getting reports:', error);
    res.status(500).json({ success: false, error: 'Failed to get reports' });
  }
});

/**
 * POST /api/notifications/reports/generate
 * Generate a new weekly report
 */
router.post('/reports/generate', async (req, res) => {
  try {
    const userId = req.user.id;
    
    const report = await weeklyReports.generateWeeklyReport(userId);
    
    res.json({
      success: true,
      report
    });
  } catch (error) {
    console.error('Error generating report:', error);
    res.status(500).json({ success: false, error: 'Failed to generate report' });
  }
});

module.exports = router;
