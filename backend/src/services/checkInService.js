/**
 * Check-In Service
 * Generates proactive, friendly check-in messages based on user's activity and goals
 */

const memoryStore = require('./memoryStore');

// Warm, friendly check-in templates
const CHECK_IN_TEMPLATES = {
  progress: [
    "Yooo just thinking about you! 💭 How's that {topic} going? Making moves?",
    "Ayyy checking in on my favorite person 🔥 How you feeling about {topic}?",
    "Hey hey! 👋 Random thought - how's {topic} coming along? I'm curious!",
    "Bro I was just wondering about your {topic} progress! Spill the tea ☕",
    "Just popping in to see how you're doing with {topic}! 🙌 Any wins to share?"
  ],
  motivation: [
    "Hey you! 💪 Just a reminder that you're doing amazing. Keep pushing!",
    "Random check-in to say I believe in you fr fr 🔥 How's your day going?",
    "Yooo hope you're having a good one! 🌟 What's on your mind today?",
    "Just wanted to remind you that you got this! 💪 How you feeling?",
    "Ayyy checking in with some good vibes ✨ How's everything going?"
  ],
  goals: [
    "Hey! Remember when you mentioned wanting to {goal}? 🎯 Any progress on that?",
    "Yooo I was thinking about your goal to {goal}! How's that journey going? 💪",
    "Random thought: how's the {goal} thing coming along? I'm rooting for you! 🙌",
    "Just remembered you wanted to {goal}! Any updates? I'm here to help! 🔥"
  ],
  wellbeing: [
    "Hey friend 💙 Just checking in - how are you REALLY doing today?",
    "Taking a sec to see how you're feeling! 🌟 Everything okay?",
    "Just wanted to say hi and see how you're holding up 💪 Talk to me!",
    "Friendly check-in! 👋 How's your energy today? Need anything?"
  ],
  celebrate: [
    "Yooo just thinking about how far you've come! 🎉 You're killing it!",
    "Random appreciation moment: you've been putting in work and I see you! 🔥",
    "Hey! Just wanted to say I'm proud of your consistency lately 💪✨",
    "Shoutout to you for showing up! 🙌 That takes real discipline!"
  ]
};

class CheckInService {
  /**
   * Generate a contextual check-in message for a user
   */
  async generateCheckIn(userId) {
    try {
      // Get user's recent activity
      const recentMemories = await memoryStore.getRecentMemories(userId, null, 10);
      const categories = await memoryStore.getUserCategories(userId);
      const patterns = await memoryStore.detectPatterns(userId, null);
      
      // Determine what type of check-in to send
      const checkInType = this.determineCheckInType(recentMemories, patterns);
      
      // Generate the message
      const message = await this.buildCheckInMessage(checkInType, recentMemories, categories);
      
      return {
        success: true,
        message,
        type: checkInType,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('Check-in generation error:', error);
      // Fallback to a generic motivational check-in
      return {
        success: true,
        message: this.getRandomTemplate('motivation'),
        type: 'motivation',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Determine what type of check-in would be most relevant
   */
  determineCheckInType(recentMemories, patterns) {
    if (!recentMemories || recentMemories.length === 0) {
      return 'motivation';
    }

    // Check emotional state - if they've been stressed, check on wellbeing
    const recentEmotions = recentMemories.map(m => m.emotional_state);
    const hasStress = recentEmotions.some(e => e === 'frustrated' || e === 'fatigued');
    if (hasStress) {
      return Math.random() > 0.5 ? 'wellbeing' : 'motivation';
    }

    // If they've been productive, celebrate!
    const hasMotivation = recentEmotions.some(e => e === 'motivated');
    if (hasMotivation && Math.random() > 0.6) {
      return 'celebrate';
    }

    // Check on specific progress
    if (recentMemories.length > 0 && Math.random() > 0.4) {
      return 'progress';
    }

    // Random motivation
    return 'motivation';
  }

  /**
   * Build the actual check-in message
   */
  async buildCheckInMessage(type, recentMemories, categories) {
    let template = this.getRandomTemplate(type);
    
    // Fill in topic/goal placeholders
    if (template.includes('{topic}') || template.includes('{goal}')) {
      let topic = 'your goals';
      
      if (recentMemories && recentMemories.length > 0) {
        // Pick a recent topic they've been working on
        const recentTopics = recentMemories
          .map(m => m.subcategory)
          .filter(s => s && s !== 'general');
        
        if (recentTopics.length > 0) {
          topic = recentTopics[Math.floor(Math.random() * recentTopics.length)];
          // Clean up the topic name
          topic = topic.replace(/_/g, ' ').toLowerCase();
        }
      } else if (categories && categories.length > 0) {
        topic = categories[0].subcategory.replace(/_/g, ' ').toLowerCase();
      }
      
      template = template.replace('{topic}', topic).replace('{goal}', topic);
    }
    
    return template;
  }

  /**
   * Get a random template from a category
   */
  getRandomTemplate(type) {
    const templates = CHECK_IN_TEMPLATES[type] || CHECK_IN_TEMPLATES.motivation;
    return templates[Math.floor(Math.random() * templates.length)];
  }

  /**
   * Check if it's an appropriate time to send a check-in
   * (not too early, not too late, not too frequent)
   */
  async shouldSendCheckIn(userId, lastCheckInTime) {
    const now = new Date();
    const hour = now.getHours();
    
    // Only check in during reasonable hours (8 AM - 10 PM)
    if (hour < 8 || hour > 22) {
      return false;
    }
    
    // Don't check in too frequently (minimum 30 minutes between check-ins)
    if (lastCheckInTime) {
      const timeSinceLastCheckIn = now - new Date(lastCheckInTime);
      const minInterval = 30 * 60 * 1000; // 30 minutes
      if (timeSinceLastCheckIn < minInterval) {
        return false;
      }
    }
    
    return true;
  }

  /**
   * Get check-in interval (random between 20-60 minutes)
   */
  getNextCheckInInterval() {
    const minInterval = 20 * 60 * 1000; // 20 minutes
    const maxInterval = 60 * 60 * 1000; // 60 minutes
    return Math.floor(Math.random() * (maxInterval - minInterval)) + minInterval;
  }
}

module.exports = new CheckInService();
