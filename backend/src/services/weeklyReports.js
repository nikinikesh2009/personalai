/**
 * Weekly Reports Service
 * AI-generated summaries of user progress and activities
 */

const { pool } = require('../db/init');
const memoryStore = require('./memoryStore');
const OpenAI = require('openai');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

class WeeklyReports {
  /**
   * Generate a weekly report for a user
   */
  async generateWeeklyReport(userId) {
    try {
      // Get data from the past week
      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

      const [memories, widgets, tasks, conversations] = await Promise.all([
        this.getWeeklyMemories(userId, oneWeekAgo),
        this.getWidgetStats(userId, oneWeekAgo),
        this.getTaskStats(userId, oneWeekAgo),
        this.getConversationStats(userId, oneWeekAgo)
      ]);

      // Calculate stats
      const stats = {
        totalInteractions: conversations.count,
        memoriesCreated: memories.length,
        tasksCompleted: tasks.completed,
        tasksCreated: tasks.created,
        streaksActive: widgets.streaks,
        habitsCompleted: widgets.habitCompletions,
        studyMinutes: widgets.studyMinutes,
        topCategories: this.getTopCategories(memories),
        moodTrend: this.analyzeMoodTrend(memories),
        productivityScore: this.calculateProductivityScore(tasks, widgets)
      };

      // Generate AI summary
      const aiSummary = await this.generateAISummary(stats, memories);

      // Store the report
      const report = await this.saveReport(userId, stats, aiSummary);

      return report;
    } catch (error) {
      console.error('Error generating weekly report:', error);
      throw error;
    }
  }

  /**
   * Get memories from the past week
   */
  async getWeeklyMemories(userId, since) {
    try {
      const result = await pool.query(
        `SELECT * FROM memories 
         WHERE user_id = $1 AND timestamp >= $2
         ORDER BY timestamp DESC`,
        [userId, since]
      );
      return result.rows;
    } catch (error) {
      console.error('Error getting weekly memories:', error);
      return [];
    }
  }

  /**
   * Get widget statistics
   */
  async getWidgetStats(userId, since) {
    try {
      const result = await pool.query(
        'SELECT * FROM widgets WHERE user_id = $1',
        [userId]
      );

      let streaks = 0;
      let habitCompletions = 0;
      let studyMinutes = 0;

      for (const widget of result.rows) {
        const data = typeof widget.data === 'string' ? JSON.parse(widget.data) : widget.data;
        
        if (widget.widget_type === 'habit_tracker') {
          streaks += data.currentStreak || 0;
          const recentCompletions = (data.completedDates || [])
            .filter(d => new Date(d) >= since).length;
          habitCompletions += recentCompletions;
        }
        
        if (widget.widget_type === 'study_timer') {
          studyMinutes += Math.round((data.totalSeconds || 0) / 60);
        }
      }

      return { streaks, habitCompletions, studyMinutes };
    } catch (error) {
      console.error('Error getting widget stats:', error);
      return { streaks: 0, habitCompletions: 0, studyMinutes: 0 };
    }
  }

  /**
   * Get task statistics
   */
  async getTaskStats(userId, since) {
    try {
      const result = await pool.query(
        `SELECT status, created_at FROM tasks 
         WHERE user_id = $1 AND created_at >= $2`,
        [userId, since]
      );

      const completed = result.rows.filter(t => t.status === 'done').length;
      const created = result.rows.length;

      return { completed, created };
    } catch (error) {
      console.error('Error getting task stats:', error);
      return { completed: 0, created: 0 };
    }
  }

  /**
   * Get conversation statistics
   */
  async getConversationStats(userId, since) {
    try {
      const result = await pool.query(
        `SELECT COUNT(*) as count FROM conversations 
         WHERE user_id = $1 AND timestamp >= $2`,
        [userId, since]
      );
      return { count: parseInt(result.rows[0].count) || 0 };
    } catch (error) {
      console.error('Error getting conversation stats:', error);
      return { count: 0 };
    }
  }

  /**
   * Get top categories from memories
   */
  getTopCategories(memories) {
    const categories = {};
    memories.forEach(m => {
      if (m.category) {
        categories[m.category] = (categories[m.category] || 0) + 1;
      }
    });

    return Object.entries(categories)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({ name, count }));
  }

  /**
   * Analyze mood trend from memories
   */
  analyzeMoodTrend(memories) {
    const moodScores = {
      happy: 5, excited: 5, motivated: 4, calm: 4, focused: 4,
      neutral: 3, tired: 2, stressed: 2, anxious: 2, frustrated: 1, sad: 1
    };

    const moods = memories
      .filter(m => m.emotional_state && moodScores[m.emotional_state])
      .map(m => moodScores[m.emotional_state]);

    if (moods.length === 0) return { average: null, trend: 'unknown' };

    const average = moods.reduce((a, b) => a + b, 0) / moods.length;
    
    // Compare first half to second half
    const mid = Math.floor(moods.length / 2);
    const firstHalf = moods.slice(0, mid);
    const secondHalf = moods.slice(mid);
    
    const firstAvg = firstHalf.length > 0 ? firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length : 0;
    const secondAvg = secondHalf.length > 0 ? secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length : 0;

    let trend = 'stable';
    if (secondAvg > firstAvg + 0.5) trend = 'improving';
    else if (secondAvg < firstAvg - 0.5) trend = 'declining';

    return { average: Math.round(average * 10) / 10, trend };
  }

  /**
   * Calculate productivity score
   */
  calculateProductivityScore(tasks, widgets) {
    let score = 50; // Base score

    // Task completion rate
    if (tasks.created > 0) {
      const completionRate = tasks.completed / tasks.created;
      score += completionRate * 20;
    }

    // Habit consistency
    if (widgets.habitCompletions > 0) {
      score += Math.min(widgets.habitCompletions * 2, 15);
    }

    // Study time bonus
    if (widgets.studyMinutes > 0) {
      score += Math.min(widgets.studyMinutes / 60, 10);
    }

    // Streak bonus
    if (widgets.streaks > 0) {
      score += Math.min(widgets.streaks, 5);
    }

    return Math.round(Math.min(score, 100));
  }

  /**
   * Generate AI summary of the week
   */
  async generateAISummary(stats, memories) {
    if (!process.env.OPENAI_API_KEY) {
      return this.generateFallbackSummary(stats);
    }

    try {
      const recentMemoriesText = memories
        .slice(0, 20)
        .map(m => `- ${m.raw_input || m.content}`)
        .join('\n');

      const prompt = `Generate a friendly, encouraging weekly summary for a personal assistant user. Be concise (2-3 paragraphs max) and use emojis sparingly.

Stats this week:
- ${stats.totalInteractions} conversations
- ${stats.tasksCreated} tasks created, ${stats.tasksCompleted} completed
- ${stats.habitsCompleted} habit completions
- ${stats.studyMinutes} minutes of study time
- Productivity score: ${stats.productivityScore}/100
- Mood trend: ${stats.moodTrend.trend}
- Top focus areas: ${stats.topCategories.map(c => c.name).join(', ') || 'General'}

Recent activities:
${recentMemoriesText || 'No specific activities logged'}

Write a warm, personalized summary that:
1. Highlights their achievements
2. Notes any patterns or trends
3. Offers one specific, actionable suggestion for next week
4. Ends on an encouraging note`;

      const response = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 300,
        temperature: 0.7
      });

      return response.choices[0].message.content;
    } catch (error) {
      console.error('Error generating AI summary:', error);
      return this.generateFallbackSummary(stats);
    }
  }

  /**
   * Generate fallback summary without AI
   */
  generateFallbackSummary(stats) {
    const parts = [];

    parts.push(`📊 **Your Week in Review**\n`);

    if (stats.totalInteractions > 0) {
      parts.push(`You had ${stats.totalInteractions} conversations with me this week!`);
    }

    if (stats.tasksCompleted > 0) {
      parts.push(`You completed ${stats.tasksCompleted} out of ${stats.tasksCreated} tasks. `);
      const rate = Math.round((stats.tasksCompleted / stats.tasksCreated) * 100);
      if (rate >= 80) parts.push(`Amazing ${rate}% completion rate! 🎉`);
      else if (rate >= 50) parts.push(`Good progress at ${rate}%! 💪`);
      else parts.push(`Keep pushing! Every task completed is progress.`);
    }

    if (stats.habitsCompleted > 0) {
      parts.push(`\n\n🔥 You logged ${stats.habitsCompleted} habit completions.`);
    }

    if (stats.studyMinutes > 0) {
      parts.push(` You studied for ${Math.round(stats.studyMinutes / 60)} hours.`);
    }

    parts.push(`\n\n**Productivity Score: ${stats.productivityScore}/100**`);

    if (stats.moodTrend.trend === 'improving') {
      parts.push(`\n\n😊 Your mood has been trending upward! Keep doing what you're doing.`);
    } else if (stats.moodTrend.trend === 'declining') {
      parts.push(`\n\n💙 Remember to take care of yourself. I'm here if you need to talk.`);
    }

    parts.push(`\n\nKeep up the great work! See you next week! ✨`);

    return parts.join('');
  }

  /**
   * Save report to database
   */
  async saveReport(userId, stats, summary) {
    try {
      const result = await pool.query(
        `INSERT INTO weekly_reports (user_id, stats, summary, week_start, week_end)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [
          userId,
          JSON.stringify(stats),
          summary,
          new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          new Date()
        ]
      );

      return this.formatReport(result.rows[0]);
    } catch (error) {
      console.error('Error saving report:', error);
      return { stats, summary };
    }
  }

  /**
   * Get past reports for a user
   */
  async getReports(userId, limit = 10) {
    try {
      const result = await pool.query(
        `SELECT * FROM weekly_reports 
         WHERE user_id = $1 
         ORDER BY week_end DESC 
         LIMIT $2`,
        [userId, limit]
      );
      return result.rows.map(r => this.formatReport(r));
    } catch (error) {
      console.error('Error getting reports:', error);
      return [];
    }
  }

  /**
   * Format report for API response
   */
  formatReport(row) {
    return {
      id: row.id,
      stats: typeof row.stats === 'string' ? JSON.parse(row.stats) : row.stats,
      summary: row.summary,
      weekStart: row.week_start,
      weekEnd: row.week_end,
      createdAt: row.created_at
    };
  }
}

module.exports = new WeeklyReports();
