/**
 * Recurring Reminders Service
 * Handles scheduled, recurring reminders like "remind me every day at 9am"
 */

const { pool } = require('../db/init');

const RECURRENCE_TYPES = {
  ONCE: 'once',
  DAILY: 'daily',
  WEEKDAYS: 'weekdays',
  WEEKENDS: 'weekends',
  WEEKLY: 'weekly',
  MONTHLY: 'monthly',
  CUSTOM: 'custom'
};

class RecurringReminders {
  /**
   * Create a recurring reminder from natural language
   */
  async createFromNaturalLanguage(userId, message) {
    const parsed = this.parseReminderRequest(message);
    
    if (!parsed) {
      return null;
    }

    return await this.createReminder(userId, parsed);
  }

  /**
   * Parse natural language reminder request
   */
  parseReminderRequest(message) {
    const lowerMessage = message.toLowerCase();
    
    // Check if this is a reminder request
    const reminderPatterns = [
      /remind\s*(?:me)?\s*(?:to|about)?\s*(.+?)(?:\s+(?:at|every|daily|weekly|tomorrow|in\s+\d+))/i,
      /(?:set|create|add)\s*(?:a)?\s*reminder\s*(?:to|for|about)?\s*(.+?)(?:\s+(?:at|every|daily|weekly|tomorrow|in\s+\d+))/i,
      /every\s*(?:day|morning|night|week|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\s*(?:at)?\s*(.+)/i
    ];

    let reminderText = null;
    for (const pattern of reminderPatterns) {
      const match = message.match(pattern);
      if (match) {
        reminderText = match[1]?.trim();
        break;
      }
    }

    if (!reminderText && !lowerMessage.includes('remind')) {
      return null;
    }

    // Parse time
    const timeInfo = this.parseTime(message);
    
    // Parse recurrence
    const recurrence = this.parseRecurrence(message);

    // Extract the actual reminder message
    let cleanMessage = reminderText || message;
    cleanMessage = cleanMessage
      .replace(/remind\s*(?:me)?\s*(?:to|about)?/i, '')
      .replace(/every\s*(?:day|morning|night|week|weekday|weekend)/i, '')
      .replace(/at\s*\d{1,2}(?::\d{2})?\s*(?:am|pm)?/i, '')
      .replace(/daily|weekly|monthly/i, '')
      .replace(/tomorrow|today/i, '')
      .replace(/in\s*\d+\s*(?:minutes?|hours?|days?)/i, '')
      .trim();

    if (!cleanMessage || cleanMessage.length < 2) {
      cleanMessage = 'Reminder';
    }

    return {
      message: cleanMessage,
      time: timeInfo.time,
      nextTrigger: timeInfo.nextTrigger,
      recurrence: recurrence,
      originalMessage: message
    };
  }

  /**
   * Parse time from message
   */
  parseTime(message) {
    const now = new Date();
    let targetTime = null;
    let hour = 9; // Default to 9 AM
    let minute = 0;

    // Match specific time patterns
    const timePatterns = [
      /at\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i,
      /(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i
    ];

    for (const pattern of timePatterns) {
      const match = message.match(pattern);
      if (match) {
        hour = parseInt(match[1]);
        minute = match[2] ? parseInt(match[2]) : 0;
        const period = match[3]?.toLowerCase();
        
        if (period === 'pm' && hour !== 12) {
          hour += 12;
        } else if (period === 'am' && hour === 12) {
          hour = 0;
        }
        break;
      }
    }

    // Check for relative time
    const relativeMatch = message.match(/in\s*(\d+)\s*(minutes?|hours?|days?)/i);
    if (relativeMatch) {
      const amount = parseInt(relativeMatch[1]);
      const unit = relativeMatch[2].toLowerCase();
      
      targetTime = new Date();
      if (unit.startsWith('minute')) {
        targetTime.setMinutes(targetTime.getMinutes() + amount);
      } else if (unit.startsWith('hour')) {
        targetTime.setHours(targetTime.getHours() + amount);
      } else if (unit.startsWith('day')) {
        targetTime.setDate(targetTime.getDate() + amount);
      }
    }

    // Check for tomorrow
    if (/tomorrow/i.test(message)) {
      targetTime = new Date();
      targetTime.setDate(targetTime.getDate() + 1);
      targetTime.setHours(hour, minute, 0, 0);
    }

    // Check for morning/evening shortcuts
    if (/morning/i.test(message)) {
      hour = 8;
    } else if (/evening|night/i.test(message)) {
      hour = 20;
    } else if (/afternoon/i.test(message)) {
      hour = 14;
    }

    // Calculate next trigger time
    if (!targetTime) {
      targetTime = new Date();
      targetTime.setHours(hour, minute, 0, 0);
      
      // If time has passed today, schedule for tomorrow
      if (targetTime <= now) {
        targetTime.setDate(targetTime.getDate() + 1);
      }
    }

    return {
      time: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
      hour,
      minute,
      nextTrigger: targetTime.toISOString()
    };
  }

  /**
   * Parse recurrence pattern from message
   */
  parseRecurrence(message) {
    const lowerMessage = message.toLowerCase();

    if (/every\s*day|daily/i.test(lowerMessage)) {
      return { type: RECURRENCE_TYPES.DAILY, interval: 1 };
    }

    if (/every\s*weekday|weekdays/i.test(lowerMessage)) {
      return { type: RECURRENCE_TYPES.WEEKDAYS, days: [1, 2, 3, 4, 5] };
    }

    if (/every\s*weekend|weekends/i.test(lowerMessage)) {
      return { type: RECURRENCE_TYPES.WEEKENDS, days: [0, 6] };
    }

    if (/every\s*week|weekly/i.test(lowerMessage)) {
      return { type: RECURRENCE_TYPES.WEEKLY, interval: 1 };
    }

    if (/every\s*month|monthly/i.test(lowerMessage)) {
      return { type: RECURRENCE_TYPES.MONTHLY, interval: 1 };
    }

    // Check for specific days
    const dayPatterns = {
      sunday: 0, monday: 1, tuesday: 2, wednesday: 3,
      thursday: 4, friday: 5, saturday: 6
    };
    
    const days = [];
    for (const [dayName, dayNum] of Object.entries(dayPatterns)) {
      if (lowerMessage.includes(dayName)) {
        days.push(dayNum);
      }
    }
    
    if (days.length > 0) {
      return { type: RECURRENCE_TYPES.CUSTOM, days };
    }

    // Default to one-time reminder
    return { type: RECURRENCE_TYPES.ONCE };
  }

  /**
   * Create a reminder in the database
   */
  async createReminder(userId, reminderData) {
    try {
      const result = await pool.query(
        `INSERT INTO recurring_reminders 
         (user_id, message, time, next_trigger, recurrence_type, recurrence_config, enabled, original_message)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        [
          userId,
          reminderData.message,
          reminderData.time,
          reminderData.nextTrigger,
          reminderData.recurrence.type,
          JSON.stringify(reminderData.recurrence),
          true,
          reminderData.originalMessage
        ]
      );

      return this.formatReminder(result.rows[0]);
    } catch (error) {
      console.error('Error creating reminder:', error);
      throw error;
    }
  }

  /**
   * Get all reminders for a user
   */
  async getReminders(userId, includeDisabled = false) {
    try {
      let query = 'SELECT * FROM recurring_reminders WHERE user_id = $1';
      if (!includeDisabled) {
        query += ' AND enabled = true';
      }
      query += ' ORDER BY next_trigger ASC';

      const result = await pool.query(query, [userId]);
      return result.rows.map(r => this.formatReminder(r));
    } catch (error) {
      console.error('Error getting reminders:', error);
      return [];
    }
  }

  /**
   * Get due reminders (ready to trigger)
   */
  async getDueReminders() {
    try {
      const result = await pool.query(
        `SELECT * FROM recurring_reminders 
         WHERE enabled = true 
         AND next_trigger <= NOW()
         ORDER BY next_trigger ASC`
      );
      return result.rows.map(r => this.formatReminder(r));
    } catch (error) {
      console.error('Error getting due reminders:', error);
      return [];
    }
  }

  /**
   * Update reminder after it triggers
   */
  async updateAfterTrigger(reminderId) {
    try {
      const result = await pool.query(
        'SELECT * FROM recurring_reminders WHERE id = $1',
        [reminderId]
      );

      if (result.rows.length === 0) return null;

      const reminder = result.rows[0];
      const recurrence = typeof reminder.recurrence_config === 'string' 
        ? JSON.parse(reminder.recurrence_config) 
        : reminder.recurrence_config;

      if (recurrence.type === RECURRENCE_TYPES.ONCE) {
        // One-time reminder - disable it
        await pool.query(
          'UPDATE recurring_reminders SET enabled = false, last_triggered = NOW() WHERE id = $1',
          [reminderId]
        );
      } else {
        // Calculate next trigger time
        const nextTrigger = this.calculateNextTrigger(reminder.time, recurrence);
        await pool.query(
          'UPDATE recurring_reminders SET next_trigger = $1, last_triggered = NOW() WHERE id = $2',
          [nextTrigger, reminderId]
        );
      }

      return true;
    } catch (error) {
      console.error('Error updating reminder:', error);
      return false;
    }
  }

  /**
   * Calculate next trigger time based on recurrence
   */
  calculateNextTrigger(time, recurrence) {
    const [hour, minute] = time.split(':').map(Number);
    let next = new Date();
    next.setHours(hour, minute, 0, 0);

    // Move to next occurrence
    switch (recurrence.type) {
      case RECURRENCE_TYPES.DAILY:
        next.setDate(next.getDate() + 1);
        break;

      case RECURRENCE_TYPES.WEEKDAYS:
        do {
          next.setDate(next.getDate() + 1);
        } while (!recurrence.days.includes(next.getDay()));
        break;

      case RECURRENCE_TYPES.WEEKENDS:
        do {
          next.setDate(next.getDate() + 1);
        } while (!recurrence.days.includes(next.getDay()));
        break;

      case RECURRENCE_TYPES.WEEKLY:
        next.setDate(next.getDate() + 7);
        break;

      case RECURRENCE_TYPES.MONTHLY:
        next.setMonth(next.getMonth() + 1);
        break;

      case RECURRENCE_TYPES.CUSTOM:
        if (recurrence.days && recurrence.days.length > 0) {
          do {
            next.setDate(next.getDate() + 1);
          } while (!recurrence.days.includes(next.getDay()));
        } else {
          next.setDate(next.getDate() + 1);
        }
        break;

      default:
        next.setDate(next.getDate() + 1);
    }

    return next.toISOString();
  }

  /**
   * Toggle reminder enabled/disabled
   */
  async toggleReminder(reminderId, userId) {
    try {
      const result = await pool.query(
        `UPDATE recurring_reminders 
         SET enabled = NOT enabled 
         WHERE id = $1 AND user_id = $2
         RETURNING *`,
        [reminderId, userId]
      );
      return result.rows[0] ? this.formatReminder(result.rows[0]) : null;
    } catch (error) {
      console.error('Error toggling reminder:', error);
      return null;
    }
  }

  /**
   * Delete a reminder
   */
  async deleteReminder(reminderId, userId) {
    try {
      await pool.query(
        'DELETE FROM recurring_reminders WHERE id = $1 AND user_id = $2',
        [reminderId, userId]
      );
      return true;
    } catch (error) {
      console.error('Error deleting reminder:', error);
      return false;
    }
  }

  /**
   * Format reminder for API response
   */
  formatReminder(row) {
    return {
      id: row.id,
      message: row.message,
      time: row.time,
      nextTrigger: row.next_trigger,
      lastTriggered: row.last_triggered,
      recurrence: typeof row.recurrence_config === 'string' 
        ? JSON.parse(row.recurrence_config) 
        : row.recurrence_config,
      enabled: row.enabled,
      createdAt: row.created_at
    };
  }

  /**
   * Get friendly recurrence description
   */
  getRecurrenceDescription(recurrence) {
    switch (recurrence.type) {
      case RECURRENCE_TYPES.ONCE:
        return 'One time';
      case RECURRENCE_TYPES.DAILY:
        return 'Every day';
      case RECURRENCE_TYPES.WEEKDAYS:
        return 'Weekdays';
      case RECURRENCE_TYPES.WEEKENDS:
        return 'Weekends';
      case RECURRENCE_TYPES.WEEKLY:
        return 'Every week';
      case RECURRENCE_TYPES.MONTHLY:
        return 'Every month';
      case RECURRENCE_TYPES.CUSTOM:
        if (recurrence.days) {
          const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
          return recurrence.days.map(d => dayNames[d]).join(', ');
        }
        return 'Custom';
      default:
        return 'Unknown';
    }
  }
}

module.exports = new RecurringReminders();
module.exports.RECURRENCE_TYPES = RECURRENCE_TYPES;
