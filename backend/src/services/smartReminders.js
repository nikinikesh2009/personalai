/**
 * Smart Reminder Service
 * AI-initiated reminders and proactive questions
 * 
 * Features:
 * - Scheduled reminders for widgets
 * - Proactive questions based on user patterns
 * - Water/break/study reminders
 * - Goal check-ins
 * - Memory-based contextual questions
 */

const { getDatabase, pool } = require('../db/init');
const memoryStore = require('./memoryStore');

// Reminder types
const REMINDER_TYPES = {
  WATER: 'water',
  BREAK: 'break',
  STUDY: 'study',
  HABIT: 'habit',
  GOAL_CHECKIN: 'goal_checkin',
  MOOD_CHECKIN: 'mood_checkin',
  WIDGET_UPDATE: 'widget_update',
  ATTENDANCE: 'attendance',
  CUSTOM: 'custom',
  PROACTIVE_QUESTION: 'proactive_question'
};

// Proactive question templates based on context
const PROACTIVE_QUESTIONS = {
  morning: [
    "Good morning! 🌅 How are you feeling today? Ready to crush it?",
    "Rise and shine! ☀️ What's your main focus for today?",
    "Hey there! 👋 Got any exciting plans for today?",
    "Morning! 🌞 How did you sleep? Feeling energized?"
  ],
  afternoon: [
    "Hey! How's your day going so far? 🌤️",
    "Quick check-in! 💫 Made any progress on your goals today?",
    "Afternoon vibes! ☕ How are you holding up?",
    "Hey! Just thinking about you 💭 How's everything going?"
  ],
  evening: [
    "Evening check-in! 🌙 How was your day?",
    "Hey! Winding down? 🌆 What was the best part of your day?",
    "Just checking in! 💫 Did you accomplish what you wanted today?",
    "Evening! 🌙 How are you feeling about today's progress?"
  ],
  afterAbsence: [
    "Hey! Haven't heard from you in a while! 💭 Everything okay?",
    "Yooo where've you been?! 👀 Missed our chats! How's it going?",
    "Welcome back! 🎉 What have you been up to?",
    "Hey stranger! 👋 Good to see you again! What's new?"
  ],
  goalProgress: [
    "Hey! Just thinking about your goal to {goal} 🎯 How's that coming along?",
    "Quick question! 💭 Made any progress on {goal}?",
    "Checking in on {goal}! 📊 Where are you at with that?",
    "Remember your goal to {goal}? 🔥 Any updates?"
  ],
  habitReminder: [
    "Hey! 🔔 Don't forget your daily {habit}! Keep that streak going! 🔥",
    "Quick reminder for {habit}! 💪 You've got this!",
    "Time for {habit}! 🎯 Consistency is key!",
    "Psst! 👋 {habit} time! Let's keep that momentum going!"
  ],
  waterReminder: [
    "💧 Time for some water! Your body will thank you!",
    "Hydration check! 💧 Have you had water recently?",
    "Water break! 💙 Stay hydrated, stay focused!",
    "Hey! 💧 Don't forget to drink some water!"
  ],
  studyReminder: [
    "📚 Ready for a study session? Let's get focused!",
    "Study time! 📖 What topic are you tackling today?",
    "Hey! 🧠 Want to start a study session? I'll keep you company!",
    "Focus mode activated! 📚 What are we learning today?"
  ],
  attendanceReminder: [
    "📚 Don't forget to mark your attendance for today's classes!",
    "Hey! 🎓 Did you have any classes today? Let's update your attendance!",
    "Attendance check! 📋 Any lectures to log today?",
    "Class update time! 📚 How many lectures did you attend today?"
  ]
};

class SmartReminders {
  /**
   * Get the database instance
   */
  getDb() {
    return getDatabase();
  }

  /**
   * Get reminders for a user
   */
  async getReminders(userId) {
    try {
      const db = this.getDb();
      if (db.reminders && typeof db.reminders.getAll === 'function') {
        return await db.reminders.getAll(userId);
      }
      return [];
    } catch (error) {
      console.error('Error getting reminders:', error);
      return [];
    }
  }

  /**
   * Create a reminder
   */
  async createReminder(userId, type, config) {
    try {
      const db = this.getDb();
      const reminder = {
        userId,
        type,
        config,
        enabled: true,
        createdAt: new Date().toISOString(),
        lastTriggered: null
      };
      
      if (db.reminders && typeof db.reminders.create === 'function') {
        return await db.reminders.create(reminder);
      }
      return reminder;
    } catch (error) {
      console.error('Error creating reminder:', error);
      return null;
    }
  }

  /**
   * Check if it's time for any reminders
   */
  async checkReminders(userId) {
    const now = new Date();
    const hour = now.getHours();
    const reminders = [];

    // Get user's widgets to check for widget-based reminders
    try {
      const db = this.getDb();
      const widgets = await db.widgets.getAll(userId);

      // Check water tracker
      const waterWidget = widgets.find(w => w.widget_type === 'water_tracker');
      if (waterWidget) {
        const lastUpdated = new Date(waterWidget.data.lastUpdated || 0);
        const hoursSinceUpdate = (now - lastUpdated) / (1000 * 60 * 60);
        
        // Remind every 2 hours during waking hours (8am - 10pm)
        if (hoursSinceUpdate >= 2 && hour >= 8 && hour <= 22) {
          reminders.push({
            type: REMINDER_TYPES.WATER,
            message: this.getRandomTemplate('waterReminder'),
            widgetId: waterWidget.id,
            priority: 'low'
          });
        }
      }

      // Check habit trackers
      const habitWidgets = widgets.filter(w => w.widget_type === 'habit_tracker');
      for (const habit of habitWidgets) {
        const today = now.toISOString().split('T')[0];
        const completedToday = (habit.data.completedDates || []).includes(today);
        
        // Remind at 8pm if not completed
        if (!completedToday && hour >= 20 && hour <= 22) {
          reminders.push({
            type: REMINDER_TYPES.HABIT,
            message: this.getRandomTemplate('habitReminder').replace('{habit}', habit.config.habitName || habit.title),
            widgetId: habit.id,
            priority: 'medium'
          });
        }
      }

      // Check attendance tracker (remind at end of day)
      const attendanceWidgets = widgets.filter(w => w.widget_type === 'attendance_tracker');
      if (attendanceWidgets.length > 0 && hour >= 17 && hour <= 19) {
        // Check if any were updated today
        const anyUpdatedToday = attendanceWidgets.some(w => {
          const history = w.data.history || [];
          const today = now.toISOString().split('T')[0];
          return history.some(h => h.date === today);
        });

        if (!anyUpdatedToday) {
          reminders.push({
            type: REMINDER_TYPES.ATTENDANCE,
            message: this.getRandomTemplate('attendanceReminder'),
            priority: 'medium'
          });
        }
      }

      // Check study timer (remind in afternoon)
      const studyWidget = widgets.find(w => w.widget_type === 'study_timer');
      if (studyWidget && hour >= 14 && hour <= 16) {
        const lastUpdated = new Date(studyWidget.data.lastUpdated || 0);
        const today = now.toISOString().split('T')[0];
        const lastDate = lastUpdated.toISOString().split('T')[0];
        
        if (today !== lastDate) {
          reminders.push({
            type: REMINDER_TYPES.STUDY,
            message: this.getRandomTemplate('studyReminder'),
            widgetId: studyWidget.id,
            priority: 'low'
          });
        }
      }

    } catch (error) {
      console.error('Error checking widget reminders:', error);
    }

    // Add time-based proactive check-ins
    const proactiveMessage = await this.getProactiveMessage(userId, hour);
    if (proactiveMessage) {
      reminders.push({
        type: REMINDER_TYPES.PROACTIVE_QUESTION,
        message: proactiveMessage,
        priority: 'low'
      });
    }

    return reminders;
  }

  /**
   * Get a proactive message based on time and user context
   */
  async getProactiveMessage(userId, hour) {
    // Determine time of day
    let timeOfDay;
    if (hour >= 5 && hour < 12) {
      timeOfDay = 'morning';
    } else if (hour >= 12 && hour < 17) {
      timeOfDay = 'afternoon';
    } else if (hour >= 17 && hour < 22) {
      timeOfDay = 'evening';
    } else {
      return null; // Don't send messages at night
    }

    // Check user's recent activity
    try {
      const recentMemories = await memoryStore.getRecentMemories(userId, null, 5);
      
      // If no recent activity in 3+ days, send "after absence" message
      if (recentMemories.length > 0) {
        const lastActivity = new Date(recentMemories[0].timestamp);
        const daysSince = (Date.now() - lastActivity.getTime()) / (1000 * 60 * 60 * 24);
        
        if (daysSince >= 3) {
          return this.getRandomTemplate('afterAbsence');
        }
      }

      // Random chance to send a check-in (10% chance)
      if (Math.random() < 0.1) {
        return this.getRandomTemplate(timeOfDay);
      }

    } catch (error) {
      console.error('Error getting proactive message:', error);
    }

    return null;
  }

  /**
   * Get a random template from a category
   */
  getRandomTemplate(category) {
    const templates = PROACTIVE_QUESTIONS[category];
    if (!templates) return null;
    return templates[Math.floor(Math.random() * templates.length)];
  }

  /**
   * Generate contextual questions based on user's memories and patterns
   */
  async generateContextualQuestion(userId) {
    try {
      const memories = await memoryStore.getRecentMemories(userId, null, 20);
      const patterns = await memoryStore.detectPatterns(userId, null);

      // Look for topics user frequently discusses
      const topics = {};
      memories.forEach(m => {
        if (m.category) {
          topics[m.category] = (topics[m.category] || 0) + 1;
        }
        if (m.subcategory) {
          topics[m.subcategory] = (topics[m.subcategory] || 0) + 1;
        }
      });

      // Find top topic
      let topTopic = null;
      let topCount = 0;
      for (const [topic, count] of Object.entries(topics)) {
        if (count > topCount) {
          topCount = count;
          topTopic = topic;
        }
      }

      if (topTopic) {
        const questionTemplates = [
          `Hey! How's your ${topTopic.replace(/_/g, ' ')} going? 🤔`,
          `Just thinking about you! Any updates on ${topTopic.replace(/_/g, ' ')}?`,
          `Quick question - how are you feeling about ${topTopic.replace(/_/g, ' ')} lately?`,
          `Curious! Made any progress with ${topTopic.replace(/_/g, ' ')}? 💭`
        ];
        return questionTemplates[Math.floor(Math.random() * questionTemplates.length)];
      }

      // Check emotional patterns
      const recentEmotions = memories
        .filter(m => m.emotional_state)
        .map(m => m.emotional_state);
      
      const negativeEmotions = ['stressed', 'frustrated', 'anxious', 'overwhelmed'];
      const hasNegative = recentEmotions.some(e => negativeEmotions.includes(e));

      if (hasNegative) {
        const supportTemplates = [
          "Hey, I noticed things have been a bit tough lately. How are you really doing? 💙",
          "Just checking in on you 💜 How are you feeling today?",
          "I'm here for you! How's everything going? Let's talk 💭",
          "Sending good vibes your way! 🌟 How can I help today?"
        ];
        return supportTemplates[Math.floor(Math.random() * supportTemplates.length)];
      }

    } catch (error) {
      console.error('Error generating contextual question:', error);
    }

    return null;
  }

  /**
   * Get a summary of pending reminders for a user
   */
  async getReminderSummary(userId) {
    const reminders = await this.checkReminders(userId);
    
    return {
      total: reminders.length,
      byType: reminders.reduce((acc, r) => {
        acc[r.type] = (acc[r.type] || 0) + 1;
        return acc;
      }, {}),
      highPriority: reminders.filter(r => r.priority === 'high').length,
      reminders
    };
  }
}

module.exports = new SmartReminders();
