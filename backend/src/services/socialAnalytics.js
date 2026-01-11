/**
 * Social Media Analytics Service
 * Tracks and analyzes content performance metrics
 * 
 * Metrics tracked per platform:
 * - Views
 * - Subscribers/followers gained
 * - Conversion rate (subs ÷ views)
 * - Posting frequency
 * - Format repetition
 * - Growth velocity
 */

const { pool } = require('../db/init');

class SocialAnalytics {
  /**
   * Log content performance metrics
   */
  async logMetrics(userId, data) {
    const {
      platform,
      contentId,
      contentType,
      views,
      subscribersGained,
      engagementRate,
      formatType,
      notes,
      postedAt
    } = data;

    const conversionRate = views > 0 ? subscribersGained / views : 0;

    try {
      const result = await pool.query(`
        INSERT INTO social_metrics 
        (user_id, platform, content_id, content_type, views, subscribers_gained, 
         conversion_rate, engagement_rate, format_type, notes, posted_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        RETURNING *
      `, [
        userId, platform, contentId, contentType, views, subscribersGained,
        conversionRate, engagementRate, formatType, notes, postedAt || new Date()
      ]);

      return result.rows[0];
    } catch (error) {
      console.error('Log metrics error:', error);
      throw error;
    }
  }

  /**
   * Parse natural language metric input
   * Examples:
   * - "I posted a reel, 12k views, 80 subs"
   * - "YouTube video got 50k views but only 100 new subscribers"
   */
  parseMetricsFromText(text) {
    const result = {
      platform: null,
      contentType: null,
      views: null,
      subscribersGained: null
    };

    // Platform detection
    const platforms = {
      youtube: /youtube|yt/i,
      tiktok: /tiktok|tt/i,
      instagram: /instagram|ig|insta|reel/i,
      twitter: /twitter|x\.com|tweet/i
    };

    for (const [platform, regex] of Object.entries(platforms)) {
      if (regex.test(text)) {
        result.platform = platform;
        break;
      }
    }

    // Content type detection
    const contentTypes = {
      reel: /reel/i,
      short: /short/i,
      video: /video/i,
      post: /post/i,
      tweet: /tweet/i,
      story: /story|stories/i
    };

    for (const [type, regex] of Object.entries(contentTypes)) {
      if (regex.test(text)) {
        result.contentType = type;
        break;
      }
    }

    // Default platform based on content type
    if (!result.platform && result.contentType === 'reel') {
      result.platform = 'instagram';
    } else if (!result.platform && result.contentType === 'short') {
      result.platform = 'youtube';
    }

    // Views parsing (handles k, m, K, M abbreviations)
    const viewsMatch = text.match(/(\d+(?:\.\d+)?)\s*([km]?)\s*views?/i);
    if (viewsMatch) {
      let views = parseFloat(viewsMatch[1]);
      const multiplier = viewsMatch[2].toLowerCase();
      if (multiplier === 'k') views *= 1000;
      if (multiplier === 'm') views *= 1000000;
      result.views = Math.round(views);
    }

    // Subscribers parsing
    const subsMatch = text.match(/(\d+(?:\.\d+)?)\s*([km]?)?\s*(?:subs?|subscribers?|followers?|new\s+(?:subs?|followers?))/i);
    if (subsMatch) {
      let subs = parseFloat(subsMatch[1]);
      const multiplier = (subsMatch[2] || '').toLowerCase();
      if (multiplier === 'k') subs *= 1000;
      if (multiplier === 'm') subs *= 1000000;
      result.subscribersGained = Math.round(subs);
    }

    return result;
  }

  /**
   * Analyze content performance and provide insights
   */
  async analyzePerformance(userId, platform = null) {
    try {
      let query = `
        SELECT 
          platform,
          content_type,
          AVG(views) as avg_views,
          AVG(subscribers_gained) as avg_subs,
          AVG(conversion_rate) as avg_conversion,
          COUNT(*) as total_posts,
          SUM(views) as total_views,
          SUM(subscribers_gained) as total_subs
        FROM social_metrics
        WHERE user_id = $1
      `;
      const params = [userId];

      if (platform) {
        query += ' AND platform = $2';
        params.push(platform);
      }

      query += ' GROUP BY platform, content_type ORDER BY total_views DESC';

      const result = await pool.query(query, params);
      return result.rows;
    } catch (error) {
      console.error('Analyze performance error:', error);
      return [];
    }
  }

  /**
   * Diagnose content issues based on metrics
   */
  diagnoseIssues(metrics) {
    const issues = [];

    // High views, low conversion → Content problem
    if (metrics.views >= 10000 && metrics.conversionRate < 0.005) {
      issues.push({
        type: 'conversion',
        severity: 'high',
        diagnosis: 'High views but low conversion - your content attracts attention but doesn\'t make people want more',
        suggestion: 'Profile disconnect or content doesn\'t promise ongoing value'
      });
    }

    // Low views consistently → Hook/distribution problem
    if (metrics.views < 1000) {
      issues.push({
        type: 'distribution',
        severity: 'medium',
        diagnosis: 'Low view count - either the hook isn\'t working or distribution is the problem',
        suggestion: 'Test different hooks in the first 3 seconds. Check posting times.'
      });
    }

    // Very low conversion → Profile issue
    if (metrics.conversionRate < 0.001 && metrics.views > 5000) {
      issues.push({
        type: 'profile',
        severity: 'high',
        diagnosis: 'Extremely low conversion suggests profile-content mismatch',
        suggestion: 'Your profile bio or content style doesn\'t match what viewers expect'
      });
    }

    return issues;
  }

  /**
   * Get growth velocity (rate of subscriber growth)
   */
  async getGrowthVelocity(userId, platform, days = 30) {
    try {
      const result = await pool.query(`
        SELECT 
          DATE_TRUNC('week', tracked_at) as week,
          SUM(subscribers_gained) as weekly_subs,
          SUM(views) as weekly_views,
          COUNT(*) as posts
        FROM social_metrics
        WHERE user_id = $1 
          AND platform = $2
          AND tracked_at > NOW() - INTERVAL '${days} days'
        GROUP BY DATE_TRUNC('week', tracked_at)
        ORDER BY week DESC
      `, [userId, platform]);

      if (result.rows.length < 2) {
        return { velocity: 0, trend: 'insufficient_data' };
      }

      const current = result.rows[0];
      const previous = result.rows[1];

      const velocity = current.weekly_subs - previous.weekly_subs;
      const trend = velocity > 0 ? 'growing' : velocity < 0 ? 'declining' : 'flat';

      return {
        velocity,
        trend,
        currentWeek: current,
        previousWeek: previous
      };
    } catch (error) {
      console.error('Growth velocity error:', error);
      return { velocity: 0, trend: 'error' };
    }
  }

  /**
   * Get content format effectiveness
   */
  async getFormatEffectiveness(userId, platform) {
    try {
      const result = await pool.query(`
        SELECT 
          content_type,
          format_type,
          COUNT(*) as times_used,
          AVG(conversion_rate) as avg_conversion,
          AVG(views) as avg_views
        FROM social_metrics
        WHERE user_id = $1 AND platform = $2
        GROUP BY content_type, format_type
        ORDER BY avg_conversion DESC
      `, [userId, platform]);

      return result.rows.map(row => ({
        ...row,
        effectiveness: row.avg_conversion > 0.01 ? 'high' :
                       row.avg_conversion > 0.005 ? 'medium' : 'low'
      }));
    } catch (error) {
      console.error('Format effectiveness error:', error);
      return [];
    }
  }

  /**
   * Generate content ideas based on performance data
   */
  async generateIdeas(userId, platform, count = 3) {
    const performance = await this.analyzePerformance(userId, platform);
    const velocity = await this.getGrowthVelocity(userId, platform);

    // This would ideally be AI-powered, but here's a structured approach
    const ideas = [];

    // Find best performing format
    if (performance.length > 0) {
      const bestFormat = performance.reduce((a, b) => 
        a.avg_conversion > b.avg_conversion ? a : b
      );

      ideas.push({
        hook: `Double down on ${bestFormat.content_type} format`,
        concept: `Your ${bestFormat.content_type} content converts at ${(bestFormat.avg_conversion * 100).toFixed(2)}%`,
        risk: 'low',
        reasoning: 'Based on your best performing format'
      });
    }

    // Velocity-based suggestion
    if (velocity.trend === 'declining') {
      ideas.push({
        hook: 'Try a completely new format',
        concept: 'Your growth is slowing - time to experiment',
        risk: 'medium',
        reasoning: 'When current approach plateaus, innovation is needed'
      });
    }

    // Fill remaining with templates
    while (ideas.length < count) {
      ideas.push({
        hook: 'Experiment with trending format',
        concept: 'Adapt current trends to your niche',
        risk: 'medium',
        reasoning: 'Trend-jacking can boost discovery'
      });
    }

    return ideas.slice(0, count);
  }
}

module.exports = {
  socialAnalytics: new SocialAnalytics()
};
