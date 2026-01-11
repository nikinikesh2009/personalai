/**
 * Domain Companions Routes
 * Separate chat routes for each domain companion
 */

const express = require('express');
const router = express.Router();
const { domainCompanions, DOMAINS } = require('../services/domainCompanions');
const { centralMemory } = require('../services/centralMemory');
const { taskSystem } = require('../services/taskSystem');
const { proactiveMessaging } = require('../services/proactiveMessaging');
const { socialAnalytics } = require('../services/socialAnalytics');
const { fitnessTracking } = require('../services/fitnessTracking');
const { authenticateToken } = require('./auth');

// Domain validation middleware
const validateDomain = (req, res, next) => {
  const { domain } = req.params;
  const validDomains = Object.values(DOMAINS);
  
  if (!validDomains.includes(domain)) {
    return res.status(400).json({
      error: 'Invalid domain',
      validDomains
    });
  }
  
  req.domain = domain;
  next();
};

/**
 * POST /api/companions/:domain/chat
 * Main chat endpoint for each domain companion
 */
router.post('/:domain/chat', authenticateToken, validateDomain, async (req, res) => {
  try {
    const { message } = req.body;
    const userId = req.user.userId;
    const domain = req.domain;

    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      return res.status(400).json({
        error: 'Message is required',
        response: null
      });
    }

    // Check if message contains a task intent
    let taskCreated = null;
    if (taskSystem.detectTaskIntent(message)) {
      try {
        taskCreated = await taskSystem.createTask(userId, message, domain);
      } catch (e) {
        console.error('Task creation error:', e);
      }
    }

    // Domain-specific parsing and logging
    let additionalContext = null;

    // Social Media domain: parse and log metrics
    if (domain === DOMAINS.SOCIAL_MEDIA) {
      const parsedMetrics = socialAnalytics.parseMetricsFromText(message);
      if (parsedMetrics.views || parsedMetrics.subscribersGained) {
        try {
          await socialAnalytics.logMetrics(userId, {
            platform: parsedMetrics.platform || 'unknown',
            contentType: parsedMetrics.contentType,
            views: parsedMetrics.views || 0,
            subscribersGained: parsedMetrics.subscribersGained || 0
          });
          additionalContext = {
            type: 'metrics_logged',
            data: parsedMetrics
          };
        } catch (e) {
          console.error('Metrics logging error:', e);
        }
      }
    }

    // Gym domain: parse and log workouts
    if (domain === DOMAINS.GYM) {
      const parsedWorkout = fitnessTracking.parseWorkoutFromText(message);
      if (parsedWorkout.muscleGroups.length > 0) {
        try {
          // Check for overtraining first
          const overtraining = await fitnessTracking.checkOvertraining(userId, parsedWorkout.muscleGroups);
          
          await fitnessTracking.logWorkout(userId, {
            muscleGroups: parsedWorkout.muscleGroups,
            intensity: parsedWorkout.intensity,
            durationMinutes: parsedWorkout.durationMinutes
          });
          
          additionalContext = {
            type: 'workout_logged',
            data: parsedWorkout,
            warnings: overtraining.warnings
          };
        } catch (e) {
          console.error('Workout logging error:', e);
        }
      }
    }

    // Generate companion response
    const result = await domainCompanions.generateResponse(userId, domain, message.trim());

    res.json({
      success: true,
      response: result.response,
      domain: result.domain,
      companion: result.config,
      taskCreated,
      additionalContext,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Companion chat error:', error);
    res.status(500).json({
      error: 'Failed to process message',
      response: "I'm having trouble right now. Try again in a moment."
    });
  }
});

/**
 * GET /api/companions/:domain/history
 * Get conversation history for a specific domain
 */
router.get('/:domain/history', authenticateToken, validateDomain, async (req, res) => {
  try {
    const userId = req.user.userId;
    const domain = req.domain;
    const { limit = 20 } = req.query;

    const history = await centralMemory.getDomainConversations(userId, domain, parseInt(limit));
    
    // Format history to match frontend expectations
    const formattedHistory = [];
    for (let i = 0; i < history.length; i += 2) {
      const userMsg = history[i];
      const assistantMsg = history[i + 1];
      if (userMsg && assistantMsg) {
        formattedHistory.push({
          timestamp: userMsg.timestamp,
          message: userMsg.content,
          response: assistantMsg.content
        });
      }
    }

    res.json({
      success: true,
      domain,
      history: formattedHistory,
      count: formattedHistory.length
    });

  } catch (error) {
    console.error('History error:', error);
    res.status(500).json({
      error: 'Failed to fetch history',
      history: []
    });
  }
});

/**
 * GET /api/companions/:domain/context
 * Get memory context for a domain
 */
router.get('/:domain/context', authenticateToken, validateDomain, async (req, res) => {
  try {
    const userId = req.user.userId;
    const domain = req.domain;

    const memorySummary = await centralMemory.getMemorySummary(userId, domain);
    const config = domainCompanions.getDomainConfig(domain);

    res.json({
      success: true,
      domain,
      companion: config,
      context: memorySummary
    });

  } catch (error) {
    console.error('Context error:', error);
    res.status(500).json({
      error: 'Failed to fetch context',
      context: null
    });
  }
});

/**
 * GET /api/companions/:domain/checkin
 * Get proactive check-in if conditions are met
 */
router.get('/:domain/checkin', authenticateToken, validateDomain, async (req, res) => {
  try {
    const userId = req.user.userId;
    const domain = req.domain;

    // Use the proactive messaging service for intelligent check-ins
    const triggers = await proactiveMessaging.checkAllTriggers(userId);
    const domainTriggers = triggers.filter(t => t.domain === domain || t.domain === 'global');
    
    if (domainTriggers.length > 0 && await proactiveMessaging.shouldSendCheckIn(userId, domain)) {
      // Get the highest priority trigger
      const priorityOrder = ['burnout_risk', 'strategic_drift', 'growth_failure', 'absence_return', 'pattern_change'];
      const sortedTriggers = domainTriggers.sort((a, b) => 
        priorityOrder.indexOf(a.type) - priorityOrder.indexOf(b.type)
      );
      const topTrigger = sortedTriggers[0];

      const message = await proactiveMessaging.generateMessage(
        userId, 
        domain, 
        topTrigger.type,
        topTrigger.context
      );
      
      const config = domainCompanions.getDomainConfig(domain);
      
      res.json({
        success: true,
        hasCheckIn: true,
        checkIn: {
          message,
          reason: topTrigger.type,
          context: topTrigger.context,
          companion: config
        }
      });
    } else {
      res.json({
        success: true,
        hasCheckIn: false
      });
    }

  } catch (error) {
    console.error('Check-in error:', error);
    res.status(500).json({
      error: 'Failed to check for proactive message',
      hasCheckIn: false
    });
  }
});

/**
 * GET /api/companions
 * List all available companions
 */
router.get('/', authenticateToken, async (req, res) => {
  try {
    const companions = Object.values(DOMAINS).map(domain => ({
      domain,
      ...domainCompanions.getDomainConfig(domain)
    }));

    res.json({
      success: true,
      companions
    });

  } catch (error) {
    console.error('List companions error:', error);
    res.status(500).json({
      error: 'Failed to list companions',
      companions: []
    });
  }
});

/**
 * GET /api/companions/cross-domain
 * Get cross-domain context (used by Success companion)
 */
router.get('/cross-domain', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const context = await centralMemory.getCrossDomainContext(userId);

    res.json({
      success: true,
      context
    });

  } catch (error) {
    console.error('Cross-domain error:', error);
    res.status(500).json({
      error: 'Failed to fetch cross-domain context',
      context: null
    });
  }
});

// ==========================================
// SOCIAL MEDIA DOMAIN ENDPOINTS
// ==========================================

/**
 * GET /api/companions/social_media/analytics
 * Get social media performance analytics
 */
router.get('/social_media/analytics', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { days = 30 } = req.query;

    const analysis = await socialAnalytics.analyzePerformance(userId, parseInt(days));
    const issues = await socialAnalytics.diagnoseIssues(userId);
    const velocity = await socialAnalytics.getGrowthVelocity(userId);

    res.json({
      success: true,
      analytics: {
        performance: analysis,
        issues,
        velocity,
        period: `${days} days`
      }
    });

  } catch (error) {
    console.error('Social analytics error:', error);
    res.status(500).json({
      error: 'Failed to fetch analytics',
      analytics: null
    });
  }
});

/**
 * POST /api/companions/social_media/metrics
 * Log social media metrics
 */
router.post('/social_media/metrics', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { platform, contentType, views, subscribersGained, hooks, format } = req.body;

    await socialAnalytics.logMetrics(userId, {
      platform,
      contentType,
      views: views || 0,
      subscribersGained: subscribersGained || 0,
      hooks,
      format
    });

    res.json({
      success: true,
      message: 'Metrics logged successfully'
    });

  } catch (error) {
    console.error('Log metrics error:', error);
    res.status(500).json({
      error: 'Failed to log metrics'
    });
  }
});

/**
 * GET /api/companions/social_media/ideas
 * Get content ideas based on past performance
 */
router.get('/social_media/ideas', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const ideas = await socialAnalytics.generateIdeas(userId);

    res.json({
      success: true,
      ideas
    });

  } catch (error) {
    console.error('Ideas generation error:', error);
    res.status(500).json({
      error: 'Failed to generate ideas',
      ideas: []
    });
  }
});

// ==========================================
// GYM DOMAIN ENDPOINTS
// ==========================================

/**
 * GET /api/companions/gym/status
 * Get fitness status and recommendations
 */
router.get('/gym/status', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;

    const recentWorkouts = await fitnessTracking.getRecentWorkouts(userId, 7);
    const imbalances = await fitnessTracking.detectImbalances(userId);
    const suggestion = await fitnessTracking.suggestNextWorkout(userId);

    res.json({
      success: true,
      status: {
        recentWorkouts: recentWorkouts.length,
        imbalances,
        suggestion,
        lastWorkout: recentWorkouts[0] || null
      }
    });

  } catch (error) {
    console.error('Gym status error:', error);
    res.status(500).json({
      error: 'Failed to fetch gym status',
      status: null
    });
  }
});

/**
 * POST /api/companions/gym/workout
 * Log a workout
 */
router.post('/gym/workout', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { muscleGroups, intensity, durationMinutes, notes } = req.body;

    // Check for overtraining
    const overtraining = await fitnessTracking.checkOvertraining(userId, muscleGroups);

    await fitnessTracking.logWorkout(userId, {
      muscleGroups,
      intensity: intensity || 'medium',
      durationMinutes: durationMinutes || 60,
      notes
    });

    res.json({
      success: true,
      message: 'Workout logged',
      warnings: overtraining.warnings
    });

  } catch (error) {
    console.error('Log workout error:', error);
    res.status(500).json({
      error: 'Failed to log workout'
    });
  }
});

/**
 * POST /api/companions/gym/meal
 * Log a meal or fasting window
 */
router.post('/gym/meal', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { type, description, protein, calories, fastingHours } = req.body;

    await fitnessTracking.logMeal(userId, {
      type: type || 'meal',
      description,
      protein,
      calories,
      fastingHours
    });

    res.json({
      success: true,
      message: type === 'fasting' ? 'Fasting window logged' : 'Meal logged'
    });

  } catch (error) {
    console.error('Log meal error:', error);
    res.status(500).json({
      error: 'Failed to log meal'
    });
  }
});

/**
 * GET /api/companions/gym/overtraining
 * Check overtraining risk for specific muscle groups
 */
router.get('/gym/overtraining', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { muscles } = req.query;

    const muscleGroups = muscles ? muscles.split(',') : [];
    const result = await fitnessTracking.checkOvertraining(userId, muscleGroups);

    res.json({
      success: true,
      ...result
    });

  } catch (error) {
    console.error('Overtraining check error:', error);
    res.status(500).json({
      error: 'Failed to check overtraining',
      isOvertraining: false
    });
  }
});

module.exports = router;
