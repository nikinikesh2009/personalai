/**
 * Proactive Check-In Scheduler
 * Runs periodic check-ins for active users and creates notifications
 */

const checkInService = require('./checkInService');
const { proactiveMessaging } = require('./proactiveMessaging');
const { pool } = require('../db/init');

class ProactiveScheduler {
  constructor() {
    this.isRunning = false;
    this.checkInterval = null;
    this.userCheckIntervals = new Map(); // Track per-user intervals
  }

  /**
   * Start the proactive scheduler
   */
  start() {
    if (this.isRunning) return;
    
    console.log('🔔 Proactive scheduler started');
    this.isRunning = true;
    
    // Check every 5 minutes for users who need check-ins
    this.checkInterval = setInterval(() => {
      this.processCheckIns();
    }, 5 * 60 * 1000); // 5 minutes
    
    // Also run immediately on start
    setTimeout(() => this.processCheckIns(), 10000); // 10 second delay
  }

  /**
   * Stop the scheduler
   */
  stop() {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
    this.isRunning = false;
    console.log('🔔 Proactive scheduler stopped');
  }

  /**
   * Process check-ins for all active users
   */
  async processCheckIns() {
    try {
      // Get users who have been active in the last 24 hours
      const activeUsers = await this.getActiveUsers();
      
      for (const user of activeUsers) {
        await this.processUserCheckIn(user);
      }
    } catch (error) {
      console.error('Proactive scheduler error:', error);
    }
  }

  /**
   * Get users who have been active recently
   */
  async getActiveUsers() {
    try {
      const result = await pool.query(`
        SELECT DISTINCT user_id, 
               MAX(timestamp) as last_activity
        FROM domain_conversations
        WHERE timestamp > NOW() - INTERVAL '24 hours'
        GROUP BY user_id
      `);
      return result.rows;
    } catch (error) {
      console.error('Get active users error:', error);
      return [];
    }
  }

  /**
   * Process check-in for a specific user
   */
  async processUserCheckIn(user) {
    try {
      const userId = user.user_id;
      
      // Check notification settings first
      const settingsResult = await pool.query(
        'SELECT * FROM notification_settings WHERE user_id = $1',
        [userId]
      );
      
      // If user has disabled notifications, skip
      if (settingsResult.rows.length > 0) {
        const settings = settingsResult.rows[0];
        if (!settings.messages_enabled) {
          return; // User disabled AI messages
        }
        
        // Check quiet hours
        if (settings.quiet_hours_enabled) {
          const now = new Date();
          const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
          const start = settings.quiet_hours_start;
          const end = settings.quiet_hours_end;
          
          // Check if in quiet hours
          if (start <= end) {
            if (currentTime >= start && currentTime <= end) return;
          } else {
            if (currentTime >= start || currentTime <= end) return;
          }
        }
      }
      
      // Check if we should send a check-in (rate limiting)
      const lastCheckIn = await this.getLastCheckIn(userId);
      const shouldSend = await checkInService.shouldSendCheckIn(userId, lastCheckIn);
      
      if (!shouldSend) {
        return;
      }
      
      // Random chance to actually send (30% chance per check cycle)
      // This makes it feel more natural and less predictable
      if (Math.random() > 0.30) {
        return;
      }
      
      // Generate the check-in message
      const checkIn = await checkInService.generateCheckIn(userId);
      
      if (checkIn.success && checkIn.message) {
        // Store as notification
        await this.createCheckInNotification(userId, checkIn);
        
        // Update last check-in time
        await this.updateLastCheckIn(userId);
        
        console.log(`📨 Check-in sent to user ${userId}: ${checkIn.type}`);
      }
    } catch (error) {
      console.error(`Check-in error for user ${user.user_id}:`, error);
    }
  }

  /**
   * Get user's last check-in time
   */
  async getLastCheckIn(userId) {
    try {
      const result = await pool.query(`
        SELECT created_at FROM notifications
        WHERE user_id = $1 AND type = 'checkin'
        ORDER BY created_at DESC
        LIMIT 1
      `, [userId]);
      
      return result.rows.length > 0 ? result.rows[0].created_at : null;
    } catch (error) {
      return null;
    }
  }

  /**
   * Update user's last check-in time
   */
  async updateLastCheckIn(userId) {
    // The notification creation itself serves as the timestamp
  }

  /**
   * Create a notification for the check-in
   */
  async createCheckInNotification(userId, checkIn) {
    try {
      await pool.query(`
        INSERT INTO notifications (user_id, type, title, body, icon, metadata)
        VALUES ($1, 'checkin', $2, $3, 'message-circle', $4)
      `, [
        userId,
        'Lumana wants to chat! 💬',
        checkIn.message,
        JSON.stringify({ checkInType: checkIn.type })
      ]);
    } catch (error) {
      console.error('Create check-in notification error:', error);
    }
  }

  /**
   * Trigger an immediate check-in for a user (called from chat route)
   */
  async triggerCheckIn(userId) {
    try {
      const checkIn = await checkInService.generateCheckIn(userId);
      
      if (checkIn.success) {
        await this.createCheckInNotification(userId, checkIn);
        return checkIn;
      }
      
      return null;
    } catch (error) {
      console.error('Trigger check-in error:', error);
      return null;
    }
  }

  /**
   * Get pending check-in for a user (to show in chat)
   */
  async getPendingCheckIn(userId) {
    try {
      const result = await pool.query(`
        SELECT * FROM notifications
        WHERE user_id = $1 
          AND type = 'checkin' 
          AND is_read = FALSE
          AND created_at > NOW() - INTERVAL '2 hours'
        ORDER BY created_at DESC
        LIMIT 1
      `, [userId]);
      
      if (result.rows.length > 0) {
        const notification = result.rows[0];
        // Mark as read so it doesn't show again
        await pool.query(
          'UPDATE notifications SET is_read = TRUE, read_at = NOW() WHERE id = $1',
          [notification.id]
        );
        return {
          message: notification.body,
          type: 'checkin',
          timestamp: notification.created_at
        };
      }
      
      return null;
    } catch (error) {
      console.error('Get pending check-in error:', error);
      return null;
    }
  }
}

// Create singleton instance
const proactiveScheduler = new ProactiveScheduler();

module.exports = { proactiveScheduler };
