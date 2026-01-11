/**
 * Widget Service
 * Creates and manages user widgets (countdowns, trackers, timetables, etc.)
 * Lumana can create these dynamically based on user requests
 */

const { getDatabase } = require('../db/init');

// Widget type definitions - Enhanced with more types
const WIDGET_TYPES = {
  COUNTDOWN: 'countdown',
  ATTENDANCE_TRACKER: 'attendance_tracker',
  HABIT_TRACKER: 'habit_tracker',
  TIMETABLE: 'timetable',
  GOAL_TRACKER: 'goal_tracker',
  CHECKLIST: 'checklist',
  PROGRESS_BAR: 'progress_bar',
  // New widget types
  TIMER: 'timer',
  STOPWATCH: 'stopwatch',
  POMODORO: 'pomodoro',
  WATER_TRACKER: 'water_tracker',
  MOOD_TRACKER: 'mood_tracker',
  STUDY_TIMER: 'study_timer',
  DAY_COUNTER: 'day_counter',
  NOTE: 'note',
  CLASS_SCHEDULE: 'class_schedule',
  EXAM_COUNTDOWN: 'exam_countdown'
};

// Patterns to detect widget creation requests
const WIDGET_PATTERNS = [
  // Countdown patterns
  { 
    patterns: [/countdown/i, /timer.*for/i, /days?\s*(?:left|until|remaining)/i, /how\s*(?:many|much)\s*days?\s*(?:left|until|till)/i],
    type: WIDGET_TYPES.COUNTDOWN,
    extract: (text) => {
      // Try to extract date or event name
      const dateMatch = text.match(/(?:until|for|to|till)\s+(.+?)(?:\?|$|\.)/i);
      const daysMatch = text.match(/(\d+)\s*days?/i);
      const hoursMatch = text.match(/(\d+)\s*(?:hours?|hrs?)/i);
      const minutesMatch = text.match(/(\d+)\s*(?:minutes?|mins?)/i);
      const secondsMatch = text.match(/(\d+)\s*(?:seconds?|secs?)/i);
      
      // Calculate total milliseconds from all time units
      let totalMs = 0;
      if (daysMatch) totalMs += parseInt(daysMatch[1]) * 24 * 60 * 60 * 1000;
      if (hoursMatch) totalMs += parseInt(hoursMatch[1]) * 60 * 60 * 1000;
      if (minutesMatch) totalMs += parseInt(minutesMatch[1]) * 60 * 1000;
      if (secondsMatch) totalMs += parseInt(secondsMatch[1]) * 1000;
      
      return {
        eventName: dateMatch ? dateMatch[1].trim() : 'My Event',
        days: daysMatch ? parseInt(daysMatch[1]) : null,
        hours: hoursMatch ? parseInt(hoursMatch[1]) : null,
        minutes: minutesMatch ? parseInt(minutesMatch[1]) : null,
        seconds: secondsMatch ? parseInt(secondsMatch[1]) : null,
        totalMs: totalMs > 0 ? totalMs : null
      };
    }
  },
  // Attendance/Lecture tracker patterns
  {
    patterns: [/attendance/i, /lecture/i, /class.*track/i, /track.*class/i, /did\s*i\s*attend/i, /mark.*(?:present|absent)/i, /lecturing\s*days/i],
    type: WIDGET_TYPES.ATTENDANCE_TRACKER,
    extract: (text) => {
      const subjectMatch = text.match(/(?:for|track|of)\s+(.+?)(?:\?|$|\.)/i);
      const daysMatch = text.match(/(\d+)\s*(?:days?|classes?|lectures?)/i);
      return {
        subject: subjectMatch ? subjectMatch[1].trim() : 'My Classes',
        totalClasses: daysMatch ? parseInt(daysMatch[1]) : 30
      };
    }
  },
  // Habit tracker patterns
  {
    patterns: [/habit/i, /daily.*track/i, /track.*daily/i, /streak/i, /routine/i],
    type: WIDGET_TYPES.HABIT_TRACKER,
    extract: (text) => {
      const habitMatch = text.match(/(?:track|for|habit)\s+(.+?)(?:\?|$|\.)/i);
      return {
        habitName: habitMatch ? habitMatch[1].trim() : 'My Habit',
        frequency: 'daily'
      };
    }
  },
  // Timetable patterns
  {
    patterns: [/timetable/i, /schedule/i, /weekly.*plan/i, /day.*plan/i],
    type: WIDGET_TYPES.TIMETABLE,
    extract: (text) => {
      return {
        name: 'My Timetable',
        type: 'weekly'
      };
    }
  },
  // Goal tracker patterns
  {
    patterns: [/goal/i, /target/i, /milestone/i, /achieve/i],
    type: WIDGET_TYPES.GOAL_TRACKER,
    extract: (text) => {
      const goalMatch = text.match(/(?:goal|target|achieve)\s+(.+?)(?:\?|$|\.)/i);
      return {
        goalName: goalMatch ? goalMatch[1].trim() : 'My Goal',
        targetValue: 100,
        currentValue: 0
      };
    }
  },
  // Checklist patterns
  {
    patterns: [/checklist/i, /todo/i, /to-do/i, /task.*list/i, /list.*task/i],
    type: WIDGET_TYPES.CHECKLIST,
    extract: (text) => {
      const nameMatch = text.match(/(?:checklist|todo|list)\s+(?:for\s+)?(.+?)(?:\?|$|\.)/i);
      return {
        name: nameMatch ? nameMatch[1].trim() : 'My Checklist',
        items: []
      };
    }
  },
  // Progress bar patterns
  {
    patterns: [/progress/i, /track.*percent/i, /completion/i],
    type: WIDGET_TYPES.PROGRESS_BAR,
    extract: (text) => {
      const nameMatch = text.match(/(?:progress|track)\s+(?:for\s+|of\s+)?(.+?)(?:\?|$|\.)/i);
      return {
        name: nameMatch ? nameMatch[1].trim() : 'My Progress',
        current: 0,
        total: 100
      };
    }
  },
  // Timer patterns (countdown timer with minutes/seconds)
  {
    patterns: [/timer\s*(?:for)?\s*\d+/i, /\d+\s*(?:min|minute|sec|second).*timer/i, /set.*timer/i, /start.*timer/i],
    type: WIDGET_TYPES.TIMER,
    extract: (text) => {
      const minMatch = text.match(/(\d+)\s*(?:min|minute)/i);
      const secMatch = text.match(/(\d+)\s*(?:sec|second)/i);
      const minutes = minMatch ? parseInt(minMatch[1]) : 5;
      const seconds = secMatch ? parseInt(secMatch[1]) : 0;
      const nameMatch = text.match(/(?:timer\s+(?:for\s+)?)?(.+?)(?:\s+timer)?$/i);
      return {
        name: 'Timer',
        minutes,
        seconds,
        totalSeconds: minutes * 60 + seconds
      };
    }
  },
  // Stopwatch patterns
  {
    patterns: [/stopwatch/i, /track\s*time/i, /time\s*tracker/i, /elapsed\s*time/i],
    type: WIDGET_TYPES.STOPWATCH,
    extract: (text) => {
      const nameMatch = text.match(/(?:stopwatch|timer)\s+(?:for\s+)?(.+?)(?:\?|$|\.)/i);
      return {
        name: nameMatch ? nameMatch[1].trim() : 'Stopwatch'
      };
    }
  },
  // Pomodoro patterns
  {
    patterns: [/pomodoro/i, /focus\s*timer/i, /work\s*timer/i, /study\s*session/i],
    type: WIDGET_TYPES.POMODORO,
    extract: (text) => {
      const workMatch = text.match(/(\d+)\s*(?:min|minute).*work/i);
      const breakMatch = text.match(/(\d+)\s*(?:min|minute).*break/i);
      return {
        name: 'Pomodoro',
        workDuration: workMatch ? parseInt(workMatch[1]) : 25,
        breakDuration: breakMatch ? parseInt(breakMatch[1]) : 5,
        longBreakDuration: 15,
        sessionsBeforeLongBreak: 4
      };
    }
  },
  // Water tracker patterns
  {
    patterns: [/water/i, /hydration/i, /drink.*track/i, /glass.*water/i],
    type: WIDGET_TYPES.WATER_TRACKER,
    extract: (text) => {
      const goalMatch = text.match(/(\d+)\s*(?:glass|cup|liter|litre)/i);
      return {
        name: 'Water Tracker',
        dailyGoal: goalMatch ? parseInt(goalMatch[1]) : 8,
        unit: 'glasses'
      };
    }
  },
  // Mood tracker patterns
  {
    patterns: [/mood/i, /feeling/i, /emotion/i, /how.*feel/i],
    type: WIDGET_TYPES.MOOD_TRACKER,
    extract: (text) => {
      return {
        name: 'Mood Tracker'
      };
    }
  },
  // Study timer patterns
  {
    patterns: [/study\s*timer/i, /study.*track/i, /track.*study/i, /learning\s*timer/i],
    type: WIDGET_TYPES.STUDY_TIMER,
    extract: (text) => {
      const subjectMatch = text.match(/(?:for|study)\s+(.+?)(?:\?|$|\.)/i);
      return {
        name: 'Study Timer',
        subject: subjectMatch ? subjectMatch[1].trim() : 'General Study'
      };
    }
  },
  // Day counter patterns
  {
    patterns: [/day\s*counter/i, /days\s*since/i, /count.*days/i, /streak.*days/i],
    type: WIDGET_TYPES.DAY_COUNTER,
    extract: (text) => {
      const eventMatch = text.match(/(?:since|from|for)\s+(.+?)(?:\?|$|\.)/i);
      return {
        name: eventMatch ? eventMatch[1].trim() : 'Day Counter',
        startDate: new Date().toISOString()
      };
    }
  },
  // Note widget patterns
  {
    patterns: [/note/i, /memo/i, /reminder\s*note/i, /sticky/i, /quick\s*note/i],
    type: WIDGET_TYPES.NOTE,
    extract: (text) => {
      const titleMatch = text.match(/(?:note|memo)\s+(?:about|for|titled)?\s*(.+?)(?:\?|$|\.)/i);
      return {
        name: titleMatch ? titleMatch[1].trim() : 'Quick Note',
        content: ''
      };
    }
  },
  // Class schedule patterns
  {
    patterns: [/class\s*schedule/i, /lecture\s*schedule/i, /course\s*schedule/i, /weekly\s*classes/i],
    type: WIDGET_TYPES.CLASS_SCHEDULE,
    extract: (text) => {
      return {
        name: 'Class Schedule'
      };
    }
  },
  // Exam countdown patterns
  {
    patterns: [/exam/i, /test\s*countdown/i, /exam\s*date/i, /finals/i],
    type: WIDGET_TYPES.EXAM_COUNTDOWN,
    extract: (text) => {
      const examMatch = text.match(/(?:exam|test|finals)\s+(?:for\s+|in\s+)?(.+?)(?:\?|$|\.)/i);
      const daysMatch = text.match(/(\d+)\s*days?/i);
      return {
        name: examMatch ? examMatch[1].trim() + ' Exam' : 'Exam Countdown',
        daysUntil: daysMatch ? parseInt(daysMatch[1]) : 30
      };
    }
  }
];

class WidgetService {
  getDb() {
    return getDatabase();
  }

  /**
   * Detect if user message is requesting a widget
   */
  detectWidgetRequest(message) {
    const lowerMessage = message.toLowerCase();
    
    // Check for creation intent - more flexible detection
    const createIntent = /(?:create|make|build|start|set\s*up|track|i\s*want|can\s*you|help\s*me|give\s*me|add|need|show\s*me|want)/i.test(message);
    
    // Also detect direct widget mentions without explicit create intent
    const directMention = /(?:timer|countdown|habit|attendance|timetable|schedule|goal|checklist|todo|to-do|progress|stopwatch|pomodoro|water|mood|study|exam|note|memo)/i.test(lowerMessage);
    
    if (!createIntent && !directMention) return null;

    for (const widgetPattern of WIDGET_PATTERNS) {
      for (const pattern of widgetPattern.patterns) {
        if (pattern.test(lowerMessage)) {
          const extracted = widgetPattern.extract(message);
          return {
            type: widgetPattern.type,
            detected: true,
            extractedData: extracted
          };
        }
      }
    }

    return null;
  }

  /**
   * Create a widget based on detected type
   */
  async createWidget(userId, widgetType, userInput, extractedData) {
    const db = this.getDb();
    
    let title, config, data;

    switch (widgetType) {
      case WIDGET_TYPES.COUNTDOWN:
        title = extractedData.eventName || 'Countdown';
        // Use totalMs if available (includes days, hours, minutes, seconds)
        // Otherwise fall back to days only, then default to 30 days
        let targetDateMs;
        if (extractedData.totalMs) {
          targetDateMs = Date.now() + extractedData.totalMs;
        } else if (extractedData.days) {
          targetDateMs = Date.now() + extractedData.days * 24 * 60 * 60 * 1000;
        } else {
          targetDateMs = Date.now() + 30 * 24 * 60 * 60 * 1000; // default 30 days
        }
        config = {
          eventName: extractedData.eventName,
          targetDate: new Date(targetDateMs).toISOString(),
          showHours: true,
          showMinutes: true
        };
        data = { createdAt: new Date().toISOString() };
        break;

      case WIDGET_TYPES.ATTENDANCE_TRACKER:
        title = extractedData.subject || 'Attendance Tracker';
        config = {
          subject: extractedData.subject,
          totalClasses: extractedData.totalClasses || 30,
          requiredPercentage: 75
        };
        data = { 
          attended: [],
          missed: [],
          history: []
        };
        break;

      case WIDGET_TYPES.HABIT_TRACKER:
        title = extractedData.habitName || 'Habit Tracker';
        config = {
          habitName: extractedData.habitName,
          frequency: extractedData.frequency || 'daily',
          goal: 30
        };
        data = {
          completedDates: [],
          currentStreak: 0,
          bestStreak: 0
        };
        break;

      case WIDGET_TYPES.TIMETABLE:
        title = extractedData.name || 'My Timetable';
        config = {
          type: 'weekly',
          startDay: 'monday'
        };
        data = {
          monday: [],
          tuesday: [],
          wednesday: [],
          thursday: [],
          friday: [],
          saturday: [],
          sunday: []
        };
        break;

      case WIDGET_TYPES.GOAL_TRACKER:
        title = extractedData.goalName || 'Goal Tracker';
        config = {
          goalName: extractedData.goalName,
          targetValue: extractedData.targetValue || 100,
          unit: '',
          deadline: null
        };
        data = {
          currentValue: 0,
          history: []
        };
        break;

      case WIDGET_TYPES.CHECKLIST:
        title = extractedData.name || 'Checklist';
        config = {
          name: extractedData.name
        };
        data = {
          items: []
        };
        break;

      case WIDGET_TYPES.PROGRESS_BAR:
        title = extractedData.name || 'Progress Tracker';
        config = {
          name: extractedData.name,
          total: extractedData.total || 100
        };
        data = {
          current: 0,
          history: []
        };
        break;

      // New widget types
      case WIDGET_TYPES.TIMER:
        title = extractedData.name || 'Timer';
        config = {
          name: extractedData.name,
          minutes: extractedData.minutes || 5,
          seconds: extractedData.seconds || 0,
          totalSeconds: extractedData.totalSeconds || 300
        };
        data = {
          isRunning: false,
          remainingSeconds: extractedData.totalSeconds || 300,
          createdAt: new Date().toISOString()
        };
        break;

      case WIDGET_TYPES.STOPWATCH:
        title = extractedData.name || 'Stopwatch';
        config = {
          name: extractedData.name
        };
        data = {
          isRunning: false,
          elapsedSeconds: 0,
          laps: [],
          createdAt: new Date().toISOString()
        };
        break;

      case WIDGET_TYPES.POMODORO:
        title = extractedData.name || 'Pomodoro Timer';
        config = {
          workDuration: extractedData.workDuration || 25,
          breakDuration: extractedData.breakDuration || 5,
          longBreakDuration: extractedData.longBreakDuration || 15,
          sessionsBeforeLongBreak: extractedData.sessionsBeforeLongBreak || 4
        };
        data = {
          isRunning: false,
          currentSession: 1,
          totalSessions: 0,
          isBreak: false,
          remainingSeconds: (extractedData.workDuration || 25) * 60,
          createdAt: new Date().toISOString()
        };
        break;

      case WIDGET_TYPES.WATER_TRACKER:
        title = extractedData.name || 'Water Tracker';
        config = {
          dailyGoal: extractedData.dailyGoal || 8,
          unit: extractedData.unit || 'glasses'
        };
        data = {
          todayCount: 0,
          lastUpdated: new Date().toISOString(),
          history: []
        };
        break;

      case WIDGET_TYPES.MOOD_TRACKER:
        title = extractedData.name || 'Mood Tracker';
        config = {
          name: extractedData.name
        };
        data = {
          entries: [],
          lastUpdated: null
        };
        break;

      case WIDGET_TYPES.STUDY_TIMER:
        title = extractedData.subject ? `${extractedData.subject} Study Timer` : 'Study Timer';
        config = {
          subject: extractedData.subject || 'General Study'
        };
        data = {
          isRunning: false,
          totalSeconds: 0,
          todaySeconds: 0,
          sessions: [],
          lastUpdated: new Date().toISOString()
        };
        break;

      case WIDGET_TYPES.DAY_COUNTER:
        title = extractedData.name || 'Day Counter';
        config = {
          name: extractedData.name,
          startDate: extractedData.startDate || new Date().toISOString(),
          countUp: true
        };
        data = {
          createdAt: new Date().toISOString()
        };
        break;

      case WIDGET_TYPES.NOTE:
        title = extractedData.name || 'Quick Note';
        config = {
          name: extractedData.name
        };
        data = {
          content: extractedData.content || '',
          lastUpdated: new Date().toISOString()
        };
        break;

      case WIDGET_TYPES.CLASS_SCHEDULE:
        title = extractedData.name || 'Class Schedule';
        config = {
          name: extractedData.name
        };
        data = {
          classes: [],
          createdAt: new Date().toISOString()
        };
        break;

      case WIDGET_TYPES.EXAM_COUNTDOWN:
        title = extractedData.name || 'Exam Countdown';
        config = {
          examName: extractedData.name,
          targetDate: new Date(Date.now() + (extractedData.daysUntil || 30) * 24 * 60 * 60 * 1000).toISOString()
        };
        data = {
          createdAt: new Date().toISOString()
        };
        break;

      default:
        throw new Error(`Unknown widget type: ${widgetType}`);
    }

    const widget = await db.widgets.create(userId, widgetType, title, config, data);
    
    // Also save pinned status if specified
    if (extractedData.pinned) {
      await this.pinWidget(widget.id, userId, true);
    }
    
    return widget;
  }

  /**
   * Pin/Unpin a widget to dashboard
   */
  async pinWidget(widgetId, userId, pinned = true) {
    const db = this.getDb();
    return await db.widgets.togglePin(widgetId, userId, pinned);
  }

  /**
   * Get pinned widgets for dashboard
   */
  async getPinnedWidgets(userId) {
    const db = this.getDb();
    return await db.widgets.getPinned(userId);
  }

  /**
   * Get all widgets for a user
   */
  async getUserWidgets(userId) {
    const db = this.getDb();
    return await db.widgets.getAll(userId);
  }

  /**
   * Get a specific widget
   */
  async getWidget(widgetId, userId) {
    const db = this.getDb();
    return await db.widgets.getById(widgetId, userId);
  }

  /**
   * Update widget data (e.g., mark attendance, update progress)
   */
  async updateWidget(widgetId, userId, updates) {
    const db = this.getDb();
    return await db.widgets.update(widgetId, userId, updates);
  }

  /**
   * Update widget data specifically (for tracking actions)
   */
  async updateWidgetData(widgetId, userId, newData) {
    const db = this.getDb();
    const widget = await db.widgets.getById(widgetId, userId);
    if (!widget) return null;

    const mergedData = { ...widget.data, ...newData };
    return await db.widgets.update(widgetId, userId, { data: mergedData });
  }

  /**
   * Delete a widget
   */
  async deleteWidget(widgetId, userId) {
    const db = this.getDb();
    return await db.widgets.delete(widgetId, userId);
  }

  /**
   * Detect if user message is requesting to edit a widget
   */
  detectEditRequest(message) {
    const editPatterns = [
      /(?:change|update|edit|modify|set)\s+(?:my\s+)?(?:countdown|timer)/i,
      /(?:change|update|edit|modify|set)\s+(?:my\s+)?(?:attendance|tracker)/i,
      /(?:change|update|edit|modify|set)\s+(?:my\s+)?(?:habit)/i,
      /(?:change|update|edit|modify|set)\s+(?:my\s+)?(?:progress)/i,
      /(?:change|update|edit|modify|set)\s+(?:my\s+)?(?:goal)/i,
      /(?:change|update|edit)\s+(?:the\s+)?target/i,
      /(?:change|update|edit)\s+(?:the\s+)?(?:date|deadline)/i,
      /(?:add|put|set)\s+(\d+)\s+(?:more\s+)?(?:days?|classes?)/i,
      /(?:rename|change.*name)/i
    ];

    for (const pattern of editPatterns) {
      if (pattern.test(message)) {
        return { detected: true, message };
      }
    }

    return null;
  }

  /**
   * Parse edit instructions from user message
   */
  parseEditInstructions(message, widgets) {
    const result = { widgetId: null, updates: {} };
    const lowerMessage = message.toLowerCase();

    // Find which widget to edit
    for (const widget of widgets) {
      const titleLower = widget.title.toLowerCase();
      if (lowerMessage.includes(titleLower) || 
          lowerMessage.includes(widget.widget_type.replace('_', ' '))) {
        result.widgetId = widget.id;
        result.widget = widget;
        break;
      }
    }

    // If no specific widget found, try to match by type
    if (!result.widgetId) {
      const typeMatches = {
        'countdown': widgets.find(w => w.widget_type === 'countdown'),
        'timer': widgets.find(w => w.widget_type === 'countdown'),
        'attendance': widgets.find(w => w.widget_type === 'attendance_tracker'),
        'habit': widgets.find(w => w.widget_type === 'habit_tracker'),
        'progress': widgets.find(w => w.widget_type === 'progress_bar'),
        'goal': widgets.find(w => w.widget_type === 'goal_tracker'),
        'checklist': widgets.find(w => w.widget_type === 'checklist')
      };

      for (const [keyword, widget] of Object.entries(typeMatches)) {
        if (lowerMessage.includes(keyword) && widget) {
          result.widgetId = widget.id;
          result.widget = widget;
          break;
        }
      }
    }

    if (!result.widgetId) return null;

    // Parse what to update
    const daysMatch = message.match(/(\d+)\s*days?/i);
    const percentMatch = message.match(/(\d+)\s*%/i);
    const dateMatch = message.match(/(?:to|until|for)\s+(.+?)(?:\?|$|\.)/i);
    const nameMatch = message.match(/(?:rename|name.*to|call.*it)\s+["\']?(.+?)["\']?(?:\?|$|\.)/i);
    const totalMatch = message.match(/(?:total|target).*?(\d+)/i);

    if (daysMatch) {
      const days = parseInt(daysMatch[1]);
      if (result.widget.widget_type === 'countdown') {
        result.updates.config = {
          ...result.widget.config,
          targetDate: new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString()
        };
      } else if (result.widget.widget_type === 'habit_tracker') {
        result.updates.config = { ...result.widget.config, goal: days };
      }
    }

    if (totalMatch) {
      const total = parseInt(totalMatch[1]);
      if (result.widget.widget_type === 'attendance_tracker') {
        result.updates.config = { ...result.widget.config, totalClasses: total };
      } else if (result.widget.widget_type === 'progress_bar') {
        result.updates.config = { ...result.widget.config, total };
      }
    }

    if (percentMatch && result.widget.widget_type === 'attendance_tracker') {
      result.updates.config = { ...result.widget.config, requiredPercentage: parseInt(percentMatch[1]) };
    }

    if (nameMatch) {
      result.updates.title = nameMatch[1].trim();
    }

    return Object.keys(result.updates).length > 0 ? result : null;
  }

  /**
   * Edit a widget based on parsed instructions
   */
  async editWidget(userId, editInstructions) {
    const db = this.getDb();
    const { widgetId, updates } = editInstructions;
    return await db.widgets.update(widgetId, userId, updates);
  }

  /**
   * Generate response for widget edit
   */
  generateEditResponse(widget, updates) {
    const changes = [];
    if (updates.title) changes.push(`renamed to "${updates.title}"`);
    if (updates.config?.targetDate) changes.push('new countdown date set');
    if (updates.config?.totalClasses) changes.push(`total classes changed to ${updates.config.totalClasses}`);
    if (updates.config?.goal) changes.push(`goal updated to ${updates.config.goal} days`);
    if (updates.config?.total) changes.push(`target updated to ${updates.config.total}`);
    if (updates.config?.requiredPercentage) changes.push(`required attendance changed to ${updates.config.requiredPercentage}%`);
    if (updates.pinned !== undefined) changes.push(updates.pinned ? 'pinned to dashboard' : 'unpinned from dashboard');

    return `Done! ✨ Updated your "${widget.title}" widget - ${changes.join(', ')}. Check your Personal Space to see the changes! 🔥`;
  }

  /**
   * Generate a friendly response for widget creation
   */
  generateCreationResponse(widget) {
    const responses = {
      [WIDGET_TYPES.COUNTDOWN]: `Yooo I got you! 🔥 Created a countdown for "${widget.title}"! Check your Personal Space to see it ticking down. You got this! 💪`,
      [WIDGET_TYPES.ATTENDANCE_TRACKER]: `Ayyy attendance tracker is LIVE! 📚 "${widget.title}" is ready to go. Just tap to mark your lectures - I'll keep track of everything for you! Let's hit that attendance goal! 🎯`,
      [WIDGET_TYPES.HABIT_TRACKER]: `Habit tracker locked and loaded! 🔥 "${widget.title}" is all set up. Check in daily and let's build that streak together! You're gonna crush this! 💪`,
      [WIDGET_TYPES.TIMETABLE]: `Your timetable "${widget.title}" is ready! 📅 Head to Personal Space to add your schedule. Let's get organized! ✨`,
      [WIDGET_TYPES.GOAL_TRACKER]: `Goal tracker activated! 🎯 "${widget.title}" is ready to track your progress. Let's turn this goal into reality! You got this! 🚀`,
      [WIDGET_TYPES.CHECKLIST]: `Checklist "${widget.title}" is ready to go! ✅ Add your tasks and start checking them off. Productivity mode: ON! 💪`,
      [WIDGET_TYPES.PROGRESS_BAR]: `Progress tracker is LIVE! 📊 "${widget.title}" will show you how far you've come. Let's fill that bar up! 🔥`,
      // New widget type responses
      [WIDGET_TYPES.TIMER]: `Timer is SET! ⏱️ "${widget.title}" is ready to go. Just hit start when you're ready to count down! ⚡`,
      [WIDGET_TYPES.STOPWATCH]: `Stopwatch is ready! ⏱️ "${widget.title}" is all set. Hit start to begin tracking time! Let's go! 🏃`,
      [WIDGET_TYPES.POMODORO]: `Pomodoro timer activated! 🍅 "${widget.title}" is ready for focused work sessions. 25 mins on, 5 mins break - let's get productive! 💪`,
      [WIDGET_TYPES.WATER_TRACKER]: `Water tracker is LIVE! 💧 "${widget.title}" will help you stay hydrated. Don't forget to log your glasses! Your body will thank you! 💙`,
      [WIDGET_TYPES.MOOD_TRACKER]: `Mood tracker created! 😊 "${widget.title}" is ready. Track how you're feeling daily - I'll help you see patterns! 🌈`,
      [WIDGET_TYPES.STUDY_TIMER]: `Study timer ready! 📚 "${widget.title}" will track your study sessions. Let's rack up those study hours! 🧠✨`,
      [WIDGET_TYPES.DAY_COUNTER]: `Day counter started! 📆 "${widget.title}" is counting. Watch those days add up! Every day counts! 🔥`,
      [WIDGET_TYPES.NOTE]: `Note created! 📝 "${widget.title}" is ready for your thoughts. Write away! ✏️`,
      [WIDGET_TYPES.CLASS_SCHEDULE]: `Class schedule is UP! 📅 "${widget.title}" is ready. Add your classes and never miss a lecture! 🎓`,
      [WIDGET_TYPES.EXAM_COUNTDOWN]: `Exam countdown started! 📖 "${widget.title}" is ticking. Let's make every day count towards that A! You got this! 🎯`
    };

    return responses[widget.widget_type] || `Created "${widget.title}"! Check your Personal Space to see it! 🎉`;
  }

  /**
   * Detect pin/unpin requests
   */
  detectPinRequest(message) {
    const pinPatterns = [
      /pin\s+(?:the\s+)?(.+?)\s+(?:to\s+)?(?:dashboard|home|homescreen)/i,
      /add\s+(?:the\s+)?(.+?)\s+to\s+(?:dashboard|home|homescreen)/i,
      /show\s+(?:the\s+)?(.+?)\s+on\s+(?:dashboard|home|homescreen)/i,
      /put\s+(?:the\s+)?(.+?)\s+on\s+(?:dashboard|home|homescreen)/i
    ];
    
    const unpinPatterns = [
      /unpin\s+(?:the\s+)?(.+?)\s+(?:from\s+)?(?:dashboard|home|homescreen)/i,
      /remove\s+(?:the\s+)?(.+?)\s+from\s+(?:dashboard|home|homescreen)/i,
      /hide\s+(?:the\s+)?(.+?)\s+(?:from\s+)?(?:dashboard|home|homescreen)/i
    ];

    for (const pattern of pinPatterns) {
      const match = message.match(pattern);
      if (match) {
        return { action: 'pin', widgetName: match[1].trim() };
      }
    }

    for (const pattern of unpinPatterns) {
      const match = message.match(pattern);
      if (match) {
        return { action: 'unpin', widgetName: match[1].trim() };
      }
    }

    return null;
  }

  /**
   * Find widget by name or type
   */
  findWidgetByName(widgets, name) {
    const nameLower = name.toLowerCase();
    return widgets.find(w => 
      w.title.toLowerCase().includes(nameLower) ||
      w.widget_type.replace('_', ' ').includes(nameLower)
    );
  }

  /**
   * Handle pin/unpin request
   */
  async handlePinRequest(userId, pinRequest) {
    const widgets = await this.getUserWidgets(userId);
    const widget = this.findWidgetByName(widgets, pinRequest.widgetName);
    
    if (!widget) {
      return {
        success: false,
        message: `Hmm, I couldn't find a widget called "${pinRequest.widgetName}". Check your Personal Space to see what widgets you have! 🔍`
      };
    }

    const isPinning = pinRequest.action === 'pin';
    await this.pinWidget(widget.id, userId, isPinning);

    return {
      success: true,
      message: isPinning 
        ? `Done! 📌 "${widget.title}" is now pinned to your dashboard! You'll see it right on your home screen! 🏠`
        : `Got it! "${widget.title}" has been unpinned from your dashboard. It's still in your Personal Space! 👍`
    };
  }
}

module.exports = new WidgetService();
