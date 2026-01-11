/**
 * Proactive Messaging Service
 * Context-aware, purposeful check-ins
 * 
 * Triggers:
 * - Burnout risk
 * - Growth failure (social media)
 * - Strategic drift
 * - Pattern changes
 * - Absence and return
 * 
 * Rules:
 * - Rare (not spammy)
 * - Context-aware
 * - Purposeful
 * - No random reminders
 * - Silence is allowed
 */

const { centralMemory, DOMAINS } = require('./centralMemory');
const { pool } = require('../db/init');

class ProactiveMessaging {
  /**
   * Check all conditions for proactive messaging
   */
  async checkAllTriggers(userId, domain) {
    const checks = await Promise.all([
      this.checkBurnoutRisk(userId, domain),
      this.checkPatternChange(userId, domain),
      this.checkAbsence(userId, domain),
      this.checkGrowthFailure(userId, domain),
      this.checkStrategicDrift(userId)
    ]);

    // Return first triggered condition (in priority order)
    const burnout = checks[0];
    const patternChange = checks[1];
    const absence = checks[2];
    const growthFailure = checks[3];
    const drift = checks[4];

    if (burnout.triggered) return { shouldTrigger: true, reason: 'burnout_risk', data: burnout };
    if (drift.triggered) return { shouldTrigger: true, reason: 'strategic_drift', data: drift };
    if (growthFailure.triggered) return { shouldTrigger: true, reason: 'growth_failure', data: growthFailure };
    if (patternChange.triggered) return { shouldTrigger: true, reason: 'pattern_change', data: patternChange };
    if (absence.triggered) return { shouldTrigger: true, reason: 'absence_return', data: absence };

    return { shouldTrigger: false };
  }

  /**
   * Check for burnout risk signals
   */
  async checkBurnoutRisk(userId, domain) {
    try {
      const burnout = await centralMemory.detectBurnout(userId, domain);
      return {
        triggered: burnout.hasBurnoutSignals && burnout.severity >= 0.3,
        severity: burnout.severity,
        domains: burnout.domains,
        details: burnout.details
      };
    } catch (error) {
      console.error('Burnout check error:', error);
      return { triggered: false };
    }
  }

  /**
   * Check for significant pattern changes
   */
  async checkPatternChange(userId, domain) {
    try {
      // Compare recent activity with historical patterns
      const recentMemories = await centralMemory.getMemories(userId, {
        domain,
        limit: 10
      });

      if (recentMemories.length < 3) {
        return { triggered: false };
      }

      // Look for emotional state changes
      const recentStates = recentMemories
        .filter(m => m.emotional_state)
        .map(m => m.emotional_state);

      const negativeStates = ['stressed', 'exhausted', 'frustrated', 'overwhelmed'];
      const recentNegative = recentStates.filter(s => negativeStates.includes(s)).length;
      
      // If more than 60% of recent entries are negative, trigger
      if (recentStates.length >= 3 && recentNegative / recentStates.length >= 0.6) {
        return {
          triggered: true,
          type: 'emotional_shift',
          description: 'Recent emotional pattern shows increased stress'
        };
      }

      return { triggered: false };
    } catch (error) {
      console.error('Pattern change check error:', error);
      return { triggered: false };
    }
  }

  /**
   * Check for absence and return
   */
  async checkAbsence(userId, domain) {
    try {
      const recentConversations = await centralMemory.getDomainConversations(userId, domain, 1);
      
      if (recentConversations.length === 0) {
        // First time user in this domain - not absence
        return { triggered: false };
      }

      const lastConvo = recentConversations[0];
      const daysSince = (Date.now() - new Date(lastConvo.timestamp).getTime()) / (1000 * 60 * 60 * 24);

      // Trigger if gone for more than 7 days
      if (daysSince >= 7) {
        return {
          triggered: true,
          daysSince: Math.floor(daysSince)
        };
      }

      return { triggered: false };
    } catch (error) {
      console.error('Absence check error:', error);
      return { triggered: false };
    }
  }

  /**
   * Check for growth failure (specific to social media domain)
   */
  async checkGrowthFailure(userId, domain) {
    if (domain !== DOMAINS.SOCIAL_MEDIA) {
      return { triggered: false };
    }

    try {
      // Check social metrics for declining trends
      const result = await pool.query(`
        SELECT 
          AVG(conversion_rate) as avg_conversion,
          AVG(views) as avg_views,
          COUNT(*) as total_posts
        FROM social_metrics
        WHERE user_id = $1
          AND tracked_at > NOW() - INTERVAL '14 days'
      `, [userId]);

      if (result.rows.length === 0 || !result.rows[0].total_posts) {
        return { triggered: false };
      }

      const metrics = result.rows[0];
      
      // Low conversion rate trigger
      if (metrics.avg_conversion && metrics.avg_conversion < 0.005 && metrics.total_posts >= 3) {
        return {
          triggered: true,
          type: 'low_conversion',
          conversion: metrics.avg_conversion,
          posts: metrics.total_posts
        };
      }

      return { triggered: false };
    } catch (error) {
      console.error('Growth failure check error:', error);
      return { triggered: false };
    }
  }

  /**
   * Check for strategic drift (cross-domain awareness)
   */
  async checkStrategicDrift(userId) {
    try {
      // Get success logs to detect drift patterns
      const result = await pool.query(`
        SELECT 
          log_type,
          COUNT(*) as occurrences,
          MAX(logged_at) as last_occurred
        FROM success_logs
        WHERE user_id = $1
          AND logged_at > NOW() - INTERVAL '30 days'
          AND (is_tool_hopping = true OR is_avoidance = true OR log_type = 'restart')
        GROUP BY log_type
      `, [userId]);

      if (result.rows.length === 0) {
        return { triggered: false };
      }

      // Count restart patterns and tool hopping
      const restarts = result.rows.find(r => r.log_type === 'restart');
      const toolHopping = result.rows.find(r => r.log_type === 'tool_hop');

      if (restarts && restarts.occurrences >= 3) {
        return {
          triggered: true,
          type: 'restart_pattern',
          occurrences: restarts.occurrences
        };
      }

      if (toolHopping && toolHopping.occurrences >= 2) {
        return {
          triggered: true,
          type: 'tool_hopping',
          occurrences: toolHopping.occurrences
        };
      }

      return { triggered: false };
    } catch (error) {
      console.error('Strategic drift check error:', error);
      return { triggered: false };
    }
  }

  /**
   * Generate contextual check-in message based on trigger
   */
  generateMessage(domain, reason, data = {}) {
    const messages = {
      burnout_risk: {
        [DOMAINS.LIFE_STUDY]: [
          "I've noticed you've been pushing hard lately. How are you really feeling?",
          "Hey. You seem stretched thin. Want to talk about it?",
          "Some signals are telling me you might need a break. What's your energy like?"
        ],
        [DOMAINS.SOCIAL_MEDIA]: [
          `Your activity dropped off. Taking a strategic break, or burned out?`,
          "Haven't seen you in a bit. Burnout or intentional pause?",
          "Your posting pattern changed. Let's check if you're okay before strategizing."
        ],
        [DOMAINS.GYM]: [
          "I'm seeing overtraining signals. When did you last take a real rest day?",
          "Your body needs recovery time. How are you feeling physically?",
          "Training hard is good, but not at the cost of injury. Let's talk recovery."
        ],
        [DOMAINS.SUCCESS]: [
          "You've been running at max capacity. That's not sustainable. What's draining you most?",
          "I'm seeing signs of exhaustion across your activities. Time to reassess priorities?",
          "Sometimes the strategic move is to stop and rest. How are you holding up?"
        ]
      },
      strategic_drift: {
        [DOMAINS.SUCCESS]: [
          "I've noticed you keep starting new things without finishing the previous ones. What's the pattern here?",
          "There's been a lot of tool-switching lately. Are you avoiding the hard work?",
          "Your focus has been scattered. Let's get clear on what actually matters right now."
        ]
      },
      growth_failure: {
        [DOMAINS.SOCIAL_MEDIA]: [
          "Your recent content is underperforming. Views are there but conversion is low. Ready to diagnose?",
          "The numbers aren't lying - something in the strategy needs to change. Want to break it down?",
          "I've been watching your metrics. There's a pattern we should address."
        ]
      },
      pattern_change: {
        [DOMAINS.LIFE_STUDY]: [
          "I've noticed a shift in how you're approaching things lately. Everything okay?",
          "Your recent messages feel different. Want to talk about what's changed?",
          "Something seems off from your usual patterns. What's going on?"
        ],
        [DOMAINS.GYM]: [
          "Your training pattern has shifted. Intentional change or something else?",
          "I'm noticing you've been skipping certain things. Any reason?"
        ],
        [DOMAINS.SUCCESS]: [
          "Your behavior patterns have shifted. Worth examining why.",
          "There's been a notable change in how you're operating. Strategic shift or drifting?"
        ]
      },
      absence_return: {
        [DOMAINS.LIFE_STUDY]: [
          "Hey, it's been a while. No judgment - life happens. What brought you back?",
          "Welcome back. I've been here whenever you're ready. How are things?",
          "Missed you. Take your time settling back in. What's on your mind?"
        ],
        [DOMAINS.SOCIAL_MEDIA]: [
          `It's been ${data.daysSince || 'a while'} days. Ready to get back to growing?`,
          "You've been offline. Fresh start or picking up where we left off?",
          "The algorithm doesn't forget absences. Ready to rebuild momentum?"
        ],
        [DOMAINS.GYM]: [
          "Welcome back. Bodies are resilient. Let's ease back in properly.",
          "It's been a minute. No shame - let's assess where you're at now.",
          "Back at it? Perfect timing. How are you feeling physically?"
        ],
        [DOMAINS.SUCCESS]: [
          "You've been quiet. That's okay. When you're ready, let's realign.",
          "Absence can mean reflection or avoidance. Which was it for you?",
          "Welcome back. Let's not pretend the gap didn't happen. What's the situation?"
        ]
      }
    };

    const domainMessages = messages[reason]?.[domain] || messages[reason]?.[DOMAINS.LIFE_STUDY];
    if (!domainMessages) {
      return "Hey, just checking in. How are things going?";
    }

    // Pick a random message from the options
    return domainMessages[Math.floor(Math.random() * domainMessages.length)];
  }

  /**
   * Log a triggered check-in to prevent spam
   */
  async logCheckIn(userId, domain, reason) {
    try {
      await pool.query(`
        INSERT INTO checkin_triggers (user_id, domain, trigger_type, last_fired)
        VALUES ($1, $2, $3, NOW())
        ON CONFLICT (user_id, domain, trigger_type) 
        DO UPDATE SET last_fired = NOW()
      `, [userId, domain, reason]);
    } catch (error) {
      console.error('Log check-in error:', error);
    }
  }

  /**
   * Check if we should send a check-in (rate limiting)
   */
  async shouldSendCheckIn(userId, domain) {
    try {
      const result = await pool.query(`
        SELECT last_fired FROM checkin_triggers
        WHERE user_id = $1 AND domain = $2
        ORDER BY last_fired DESC
        LIMIT 1
      `, [userId, domain]);

      if (result.rows.length === 0) {
        return true; // No previous check-ins
      }

      const lastFired = new Date(result.rows[0].last_fired);
      const hoursSince = (Date.now() - lastFired.getTime()) / (1000 * 60 * 60);

      // Minimum 24 hours between check-ins per domain
      return hoursSince >= 24;
    } catch (error) {
      console.error('Should send check-in error:', error);
      return false;
    }
  }
}

module.exports = {
  proactiveMessaging: new ProactiveMessaging()
};
