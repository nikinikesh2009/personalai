/**
 * Conversational Widget Builder Service
 * Detects when user wants to start something new and guides them
 * through creating widgets/charts via natural conversation
 */

const { getDatabase } = require('../db/init');

// Patterns that indicate user is starting something new
const START_PATTERNS = [
  // Starting patterns
  { regex: /(?:i(?:'m| am)|gonna|going to|want to|wanna|about to|starting|planning to|decided to|thinking (?:of|about))\s+(?:start|begin|learn|do|try|build|create|work on|pursue|develop|practice)/i, type: 'start' },
  { regex: /(?:new|starting)\s+(?:project|habit|goal|challenge|journey|routine|workout|diet|study|course|learning)/i, type: 'start' },
  { regex: /(?:i(?:'m| am)|gonna|going to)\s+(?:get into|pick up|take on|commit to)/i, type: 'start' },
  { regex: /(?:decided|committed|determined)\s+to\s+(?:\w+)/i, type: 'start' },
  
  // Learning/Skill patterns
  { regex: /(?:learning|studying|practicing|mastering)\s+(?:a new\s+)?(\w+(?:\s+\w+)?)/i, type: 'learning', extractTopic: true },
  { regex: /(?:want to|wanna|gonna|going to)\s+learn\s+(.+?)(?:\.|!|\?|$)/i, type: 'learning', extractTopic: true },
  
  // Fitness/Health patterns
  { regex: /(?:starting|doing|trying)\s+(?:a\s+)?(?:new\s+)?(?:workout|exercise|gym|fitness|running|jogging|diet|eating|weight loss)/i, type: 'fitness' },
  { regex: /(?:lose|losing|gain|gaining)\s+(?:\d+)?\s*(?:kg|lbs?|pounds?|kilos?|weight)/i, type: 'fitness' },
  
  // Project patterns
  { regex: /(?:building|creating|developing|working on|starting)\s+(?:a\s+)?(?:new\s+)?(?:app|website|project|business|startup|channel|youtube|blog|portfolio)/i, type: 'project' },
  
  // Challenge patterns
  { regex: /(\d+)[\s-]*day\s+challenge/i, type: 'challenge', extractDays: true },
  { regex: /(?:starting|doing|trying)\s+(?:a\s+)?challenge/i, type: 'challenge' },
  
  // Reading/Self-improvement
  { regex: /(?:reading|gonna read|want to read)\s+(.+?)(?:books?)?/i, type: 'reading' },
  { regex: /(?:want to|wanna|gonna|going to)\s+finish\s+(.+)/i, type: 'goal' },
];

// Follow-up question templates based on what user is starting
const FOLLOW_UP_QUESTIONS = {
  start: {
    initial: [
      "Yooo I love that energy! 🔥 Tell me more about what you're starting - what exactly is it and why now?",
      "Ayyy let's GO! 💪 I'm hyped to help you with this. What specifically are you starting and what's your goal?",
      "Okay okay I see you making moves! 🙌 What's this new thing you're starting? Gimme the details!"
    ],
    follow_ups: [
      { question: "What's your target or goal with this?", captures: 'target' },
      { question: "How long are you giving yourself for this?", captures: 'duration' },
      { question: "How often do you wanna work on this - daily, weekly?", captures: 'frequency' },
      { question: "What would success look like for you?", captures: 'success_metric' }
    ]
  },
  learning: {
    initial: [
      "Yooo that's fire! 🔥 Learning {topic} is gonna be sick. What made you wanna pick this up?",
      "Ayyy let's go! 📚 {topic} is a great choice. How much time are you thinking of putting into this?",
      "I'm hyped for you fr! 🙌 {topic} is gonna open so many doors. Got a specific goal in mind?"
    ],
    follow_ups: [
      { question: "How many hours a day/week are you thinking?", captures: 'study_hours' },
      { question: "Want me to create a study tracker for you?", captures: 'create_tracker', type: 'confirmation' },
      { question: "Any deadline or target date in mind?", captures: 'deadline' }
    ],
    suggested_widgets: ['study_timer', 'progress_bar', 'habit_tracker', 'day_counter']
  },
  fitness: {
    initial: [
      "YESSS get that fitness journey started! 💪🔥 What's the main goal - lose weight, build muscle, just feel better?",
      "Ayyy I'm here for this health glow-up! 🏋️ Tell me more - what specifically are you trying to achieve?",
      "Let's GO fitness mode! 💪 What got you motivated to start this?"
    ],
    follow_ups: [
      { question: "How many days a week you thinking?", captures: 'workout_days' },
      { question: "Any specific target - weight, strength, endurance?", captures: 'target' },
      { question: "Want me to set up a tracker to monitor your progress?", captures: 'create_tracker', type: 'confirmation' }
    ],
    suggested_widgets: ['habit_tracker', 'progress_bar', 'day_counter', 'checklist']
  },
  project: {
    initial: [
      "YOOO a new project! 🚀 I'm hyped! What's the vision? Tell me everything!",
      "Ayyy let's build something sick! 💪 What kind of project we talking about?",
      "Project mode ACTIVATED! 🔥 What are we creating and who's it for?"
    ],
    follow_ups: [
      { question: "What's the timeline looking like?", captures: 'timeline' },
      { question: "What are the main milestones or phases?", captures: 'milestones' },
      { question: "Want me to create a progress tracker for this project?", captures: 'create_tracker', type: 'confirmation' }
    ],
    suggested_widgets: ['progress_bar', 'checklist', 'countdown', 'goal_tracker']
  },
  challenge: {
    initial: [
      "A challenge?! YESSS I'm so here for this! 🔥 What's the challenge about?",
      "Challenge accepted fr fr! 💪 Tell me the details - what are the rules?",
      "Ayyy let's crush this challenge together! 🙌 What are you committing to?"
    ],
    follow_ups: [
      { question: "How many days is this challenge?", captures: 'duration' },
      { question: "What counts as completing each day?", captures: 'daily_task' },
      { question: "Want me to create a challenge tracker to keep you accountable?", captures: 'create_tracker', type: 'confirmation' }
    ],
    suggested_widgets: ['day_counter', 'habit_tracker', 'progress_bar', 'checklist']
  },
  goal: {
    initial: [
      "Ayyy setting goals! I love it! 🎯 What's driving this goal for you?",
      "Goal-setting mode ON! 💪 That's the first step to crushing it. Tell me more!",
      "Let's make this goal REAL! 🔥 What does achieving this look like for you?"
    ],
    follow_ups: [
      { question: "When do you want to achieve this by?", captures: 'deadline' },
      { question: "How will you measure progress?", captures: 'measurement' },
      { question: "Want me to set up a goal tracker for you?", captures: 'create_tracker', type: 'confirmation' }
    ],
    suggested_widgets: ['goal_tracker', 'progress_bar', 'countdown', 'checklist']
  },
  reading: {
    initial: [
      "Reading journey! 📚 I love it! What kind of books are you into?",
      "Ayyy book club time! 🙌 What's on your reading list?",
      "Reading is such a power move! 💪 How many books you aiming for?"
    ],
    follow_ups: [
      { question: "How many books are you aiming for?", captures: 'book_target' },
      { question: "Any specific books in mind?", captures: 'book_list' },
      { question: "Want me to create a reading tracker?", captures: 'create_tracker', type: 'confirmation' }
    ],
    suggested_widgets: ['progress_bar', 'checklist', 'goal_tracker']
  }
};

// Session storage for ongoing conversations
const conversationSessions = new Map();

class ConversationalWidgetBuilder {
  constructor() {
    this.sessionTimeout = 10 * 60 * 1000; // 10 minutes
  }

  getDb() {
    return getDatabase();
  }

  /**
   * Detect if user is starting something new that warrants follow-up
   */
  detectNewStart(message) {
    const lowerMessage = message.toLowerCase();
    
    for (const pattern of START_PATTERNS) {
      const match = message.match(pattern.regex);
      if (match) {
        const result = {
          detected: true,
          type: pattern.type,
          topic: null,
          days: null,
          originalMatch: match[0]
        };

        // Extract topic if pattern supports it
        if (pattern.extractTopic && match[1]) {
          result.topic = match[1].trim().replace(/^(how to |to )/, '');
        }

        // Extract days if pattern supports it
        if (pattern.extractDays && match[1]) {
          result.days = parseInt(match[1]);
        }

        return result;
      }
    }

    return { detected: false };
  }

  /**
   * Check if user is confirming widget creation
   */
  isConfirmation(message) {
    const positivePatterns = [
      /^(yes|yeah|yup|yep|sure|ok|okay|absolutely|definitely|please|do it|go ahead|let's do it|create it|make it|set it up)/i,
      /that would be (great|awesome|helpful|nice|cool)/i,
      /^(ye+s*|y+e+a+h*|yu+p*)/i
    ];
    
    return positivePatterns.some(p => p.test(message.trim()));
  }

  /**
   * Check if user is declining
   */
  isDecline(message) {
    const negativePatterns = [
      /^(no|nah|nope|not now|maybe later|skip|pass)/i,
      /don't need|no thanks|not right now/i
    ];
    
    return negativePatterns.some(p => p.test(message.trim()));
  }

  /**
   * Get or create a conversation session for widget building
   */
  getSession(userId) {
    const session = conversationSessions.get(userId);
    if (session && Date.now() - session.lastActivity < this.sessionTimeout) {
      session.lastActivity = Date.now();
      return session;
    }
    return null;
  }

  /**
   * Create a new conversation session
   */
  createSession(userId, detectedStart) {
    const session = {
      userId,
      type: detectedStart.type,
      topic: detectedStart.topic,
      days: detectedStart.days,
      stage: 'initial',
      collectedData: {},
      lastActivity: Date.now(),
      questionIndex: 0,
      awaitingConfirmation: false,
      suggestedWidget: null
    };
    conversationSessions.set(userId, session);
    return session;
  }

  /**
   * Clear a conversation session
   */
  clearSession(userId) {
    conversationSessions.delete(userId);
  }

  /**
   * Process message in context of widget building conversation
   */
  async processMessage(userId, message) {
    // Check for existing session first
    let session = this.getSession(userId);

    // If awaiting confirmation for widget creation
    if (session && session.awaitingConfirmation) {
      if (this.isConfirmation(message)) {
        // Create the widget!
        const result = await this.createWidgetFromSession(userId, session);
        this.clearSession(userId);
        return {
          handled: true,
          response: result.response,
          widgetCreated: true,
          widget: result.widget
        };
      } else if (this.isDecline(message)) {
        this.clearSession(userId);
        return {
          handled: true,
          response: "No worries at all! 👍 The offer stands whenever you're ready. Just let me know if you change your mind! 🙌"
        };
      }
      // Otherwise, continue conversation normally but keep session
    }

    // Check if this is a new start without existing session
    if (!session) {
      const detected = this.detectNewStart(message);
      if (detected.detected) {
        session = this.createSession(userId, detected);
        return {
          handled: true,
          response: this.generateInitialResponse(session),
          sessionStarted: true
        };
      }
      return { handled: false };
    }

    // We have an active session - collect data from response
    const template = FOLLOW_UP_QUESTIONS[session.type];
    if (template && template.follow_ups && session.questionIndex < template.follow_ups.length) {
      const currentQuestion = template.follow_ups[session.questionIndex];
      
      // Store the captured data
      session.collectedData[currentQuestion.captures] = message;
      session.questionIndex++;

      // Check if user just answered with confirmation intent
      if (currentQuestion.captures === 'create_tracker' && this.isConfirmation(message)) {
        session.awaitingConfirmation = true;
        const widgetType = this.suggestBestWidget(session);
        session.suggestedWidget = widgetType;
        
        return {
          handled: true,
          response: this.generateWidgetConfirmation(session, widgetType)
        };
      }

      // Ask next question or offer to create widget
      if (session.questionIndex >= 2) {
        // After 2+ questions, offer to create widget
        session.awaitingConfirmation = true;
        const widgetType = this.suggestBestWidget(session);
        session.suggestedWidget = widgetType;
        
        return {
          handled: true,
          response: this.generateWidgetOffer(session, widgetType)
        };
      }

      // Ask next follow-up question
      const nextQuestion = template.follow_ups[session.questionIndex];
      const encouragement = this.getRandomEncouragement();
      
      return {
        handled: true,
        response: `${encouragement} ${nextQuestion.question}`
      };
    }

    // Session exists but no more questions - offer widget
    if (!session.awaitingConfirmation) {
      session.awaitingConfirmation = true;
      const widgetType = this.suggestBestWidget(session);
      session.suggestedWidget = widgetType;
      
      return {
        handled: true,
        response: this.generateWidgetOffer(session, widgetType)
      };
    }

    return { handled: false };
  }

  /**
   * Generate initial response based on what user is starting
   */
  generateInitialResponse(session) {
    const template = FOLLOW_UP_QUESTIONS[session.type] || FOLLOW_UP_QUESTIONS.start;
    const responses = template.initial;
    let response = responses[Math.floor(Math.random() * responses.length)];
    
    // Replace placeholders
    if (session.topic) {
      response = response.replace('{topic}', session.topic);
    }
    
    return response;
  }

  /**
   * Suggest the best widget type based on collected data
   */
  suggestBestWidget(session) {
    const template = FOLLOW_UP_QUESTIONS[session.type];
    const suggested = template?.suggested_widgets || ['progress_bar'];
    
    // Smart selection based on collected data
    const data = session.collectedData;
    
    if (data.duration || session.days) {
      // If there's a specific duration, day counter or countdown is good
      if (session.days && session.days <= 100) {
        return 'habit_tracker'; // For challenges
      }
      return 'day_counter';
    }
    
    if (data.target || data.measurement) {
      return 'goal_tracker';
    }
    
    if (data.study_hours || session.type === 'learning') {
      return 'study_timer';
    }
    
    if (data.workout_days || session.type === 'fitness') {
      return 'habit_tracker';
    }
    
    if (data.milestones) {
      return 'checklist';
    }
    
    // Default to first suggested
    return suggested[0] || 'progress_bar';
  }

  /**
   * Generate widget confirmation message
   */
  generateWidgetConfirmation(session, widgetType) {
    const widgetNames = {
      habit_tracker: 'habit tracker',
      study_timer: 'study timer',
      goal_tracker: 'goal tracker',
      progress_bar: 'progress tracker',
      day_counter: 'day counter',
      checklist: 'checklist',
      countdown: 'countdown timer'
    };

    const name = widgetNames[widgetType] || 'tracker';
    const topic = session.topic || session.collectedData.target || 'your new goal';

    return `Perfect! 🎯 I'll create a **${name}** for "${topic}" right now! This'll help you track your progress and stay motivated. Watch your Personal Space - it's about to get a new widget! 🔥`;
  }

  /**
   * Generate widget offer based on conversation
   */
  generateWidgetOffer(session, widgetType) {
    const widgetNames = {
      habit_tracker: 'habit tracker',
      study_timer: 'study timer', 
      goal_tracker: 'goal tracker',
      progress_bar: 'progress tracker',
      day_counter: 'day counter',
      checklist: 'checklist',
      countdown: 'countdown'
    };

    const name = widgetNames[widgetType] || 'tracker';
    const topic = session.topic || 'this';

    const offers = [
      `This sounds awesome! 🔥 Want me to create a **${name}** to help you track ${topic}? It'll show up in your Personal Space and you can update it anytime!`,
      `Love the dedication! 💪 I can set up a **${name}** for you to visualize your progress on ${topic}. Should I create it for you?`,
      `Yo I'm hyped for you! 🙌 How about I make a **${name}** widget so you can actually SEE your progress on ${topic}? Just say yes and it's done!`
    ];

    return offers[Math.floor(Math.random() * offers.length)];
  }

  /**
   * Create widget based on session data
   */
  async createWidgetFromSession(userId, session) {
    const widgetService = require('./widgetService');
    const widgetType = session.suggestedWidget || this.suggestBestWidget(session);
    const topic = session.topic || session.collectedData.target || 'My Goal';

    let extractedData = {
      name: topic,
      habitName: topic,
      goalName: topic,
      subject: topic
    };

    // Add collected data
    if (session.collectedData.duration) {
      const daysMatch = session.collectedData.duration.match(/(\d+)/);
      if (daysMatch) {
        extractedData.days = parseInt(daysMatch[1]);
        extractedData.goal = parseInt(daysMatch[1]);
      }
    }

    if (session.days) {
      extractedData.days = session.days;
      extractedData.goal = session.days;
    }

    if (session.collectedData.target) {
      const numMatch = session.collectedData.target.match(/(\d+)/);
      if (numMatch) {
        extractedData.targetValue = parseInt(numMatch[1]);
      }
    }

    try {
      const widget = await widgetService.createWidget(
        userId,
        widgetType,
        `Create ${widgetType} for ${topic}`,
        extractedData
      );

      const responses = [
        `DONE! 🎉 Your "${widget.title}" is now live in your Personal Space! Go check it out - you can update it, track progress, and watch yourself crush this goal! Let's gooo! 🔥`,
        `Created! ✨ Your "${widget.title}" widget is ready! Head to Personal Space to see it. Every time you make progress, update it - I wanna see you WIN! 💪`,
        `Boom! 💥 "${widget.title}" is all set up! Find it in your Personal Space. This is gonna help you stay on track fr fr! You got this! 🙌`
      ];

      return {
        widget,
        response: responses[Math.floor(Math.random() * responses.length)]
      };
    } catch (error) {
      console.error('Widget creation error:', error);
      return {
        widget: null,
        response: "Oops, had a little hiccup creating the widget! 😅 But no worries - you can always say 'create a tracker for [your goal]' and I'll set it up for you!"
      };
    }
  }

  /**
   * Get random encouragement phrase
   */
  getRandomEncouragement() {
    const phrases = [
      "Love it! 🔥",
      "Okay okay! 💪",
      "I see you! 🙌",
      "That's what's up! ✨",
      "Bet! 🎯",
      "Fire energy! 🔥",
      "Sick! 💪"
    ];
    return phrases[Math.floor(Math.random() * phrases.length)];
  }

  /**
   * Extract data points from user messages for chart generation
   */
  extractChartData(messages) {
    const dataPoints = [];
    
    for (const msg of messages) {
      const text = msg.content || msg;
      
      // Extract numbers with context
      const numberMatches = text.match(/(\d+(?:\.\d+)?)\s*(hours?|mins?|minutes?|days?|pages?|chapters?|kg|lbs?|miles?|km|reps?|sets?|%|percent)/gi);
      
      if (numberMatches) {
        for (const match of numberMatches) {
          const numMatch = match.match(/(\d+(?:\.\d+)?)/);
          const unitMatch = match.match(/(hours?|mins?|minutes?|days?|pages?|chapters?|kg|lbs?|miles?|km|reps?|sets?|%|percent)/i);
          
          if (numMatch && unitMatch) {
            dataPoints.push({
              value: parseFloat(numMatch[1]),
              unit: unitMatch[1].toLowerCase(),
              timestamp: msg.timestamp || new Date()
            });
          }
        }
      }
    }

    return dataPoints;
  }

  /**
   * Generate chart configuration from extracted data
   */
  generateChartConfig(dataPoints, topic) {
    if (dataPoints.length === 0) return null;

    // Group by unit
    const byUnit = {};
    for (const point of dataPoints) {
      const unit = point.unit;
      if (!byUnit[unit]) byUnit[unit] = [];
      byUnit[unit].push(point);
    }

    // Pick the most common unit
    const mostCommon = Object.entries(byUnit)
      .sort((a, b) => b[1].length - a[1].length)[0];

    if (!mostCommon) return null;

    const [unit, points] = mostCommon;
    const values = points.map(p => p.value);
    const total = values.reduce((a, b) => a + b, 0);
    const average = total / values.length;
    const max = Math.max(...values);

    return {
      type: values.length > 5 ? 'progress_bar' : 'goal_tracker',
      data: {
        name: topic || 'Progress',
        current: total,
        target: Math.ceil(max * 1.5),
        history: points.map(p => ({ value: p.value, date: p.timestamp })),
        unit: unit
      }
    };
  }
}

module.exports = new ConversationalWidgetBuilder();
