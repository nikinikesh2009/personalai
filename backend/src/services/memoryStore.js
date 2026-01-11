/**
 * Memory Store
 * Handles all memory operations - storing, retrieving, and analyzing user memories
 */

const { getDatabase } = require('../db/init');

class MemoryStore {
  getDb() {
    return getDatabase();
  }

  /**
   * Store a new memory entry
   */
  async storeMemory(userId, memoryData) {
    const db = this.getDb();
    return await db.memories.add({
      user_id: userId,
      category: memoryData.category,
      subcategory: memoryData.subcategory,
      content_summary: memoryData.contentSummary,
      confidence_level: memoryData.confidenceLevel || 'medium',
      emotional_state: memoryData.emotionalState || 'neutral',
      memory_type: memoryData.memoryType || 'fact',
      depth_level: memoryData.depthLevel || 'basic',
      raw_input: memoryData.rawInput
    });
  }

  /**
   * Get recent memories for a user in a specific category
   */
  async getRecentMemories(userId, category = null, limit = 10) {
    const db = this.getDb();
    const filter = { user_id: userId };
    if (category) filter.category = category;
    const memories = await db.memories.query(filter);
    return memories.slice(0, limit);
  }

  /**
   * Get memories for a specific subcategory (topic)
   */
  async getTopicMemories(userId, subcategory, limit = 20) {
    const db = this.getDb();
    const memories = await db.memories.query({ user_id: userId, subcategory });
    return memories.slice(0, limit);
  }

  /**
   * Get all categories the user has interacted with
   */
  async getUserCategories(userId) {
    const db = this.getDb();
    const memories = await db.memories.query({ user_id: userId });
    
    const categoryMap = {};
    for (const memory of memories) {
      const key = `${memory.category}:${memory.subcategory}`;
      if (!categoryMap[key]) {
        categoryMap[key] = {
          category: memory.category,
          subcategory: memory.subcategory,
          count: 0
        };
      }
      categoryMap[key].count++;
    }
    
    return Object.values(categoryMap).sort((a, b) => b.count - a.count);
  }

  /**
   * Detect patterns in user behavior
   */
  async detectPatterns(userId, category) {
    const db = this.getDb();
    const memories = await db.memories.query({ user_id: userId, category });

    // Calculate emotional state distribution
    const emotionalCounts = {};
    const confidenceCounts = {};
    const depthCounts = {};

    for (const memory of memories) {
      emotionalCounts[memory.emotional_state] = (emotionalCounts[memory.emotional_state] || 0) + 1;
      confidenceCounts[memory.confidence_level] = (confidenceCounts[memory.confidence_level] || 0) + 1;
      depthCounts[memory.depth_level] = (depthCounts[memory.depth_level] || 0) + 1;
    }

    const emotionalDistribution = Object.entries(emotionalCounts)
      .map(([state, count]) => ({ emotional_state: state, count }))
      .sort((a, b) => b.count - a.count);

    const confidenceDistribution = Object.entries(confidenceCounts)
      .map(([level, count]) => ({ confidence_level: level, count }))
      .sort((a, b) => b.count - a.count);

    const depthDistribution = Object.entries(depthCounts)
      .map(([level, count]) => ({ depth_level: level, count }))
      .sort((a, b) => b.count - a.count);

    // Activity frequency (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const activityByDate = {};
    for (const memory of memories) {
      const timestamp = memory.timestamp instanceof Date ? memory.timestamp : new Date(memory.timestamp);
      const date = timestamp.toISOString().split('T')[0];
      if (new Date(date) >= thirtyDaysAgo) {
        activityByDate[date] = (activityByDate[date] || 0) + 1;
      }
    }
    
    const activityFrequency = Object.entries(activityByDate)
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => b.date.localeCompare(a.date));

    return {
      emotionalDistribution,
      confidenceDistribution,
      depthDistribution,
      activityFrequency,
      totalEntries: memories.length
    };
  }

  /**
   * Get fatigue signals
   */
  async getFatigueSignals(userId) {
    const db = this.getDb();
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const allMemories = await db.memories.query({ user_id: userId });
    return allMemories
      .filter(m => {
        const timestamp = m.timestamp instanceof Date ? m.timestamp : new Date(m.timestamp);
        return (m.emotional_state === 'fatigued' || m.emotional_state === 'frustrated') &&
          timestamp >= sevenDaysAgo;
      })
      .slice(0, 5);
  }

  /**
   * Store pattern data
   */
  async storePattern(userId, patternType, patternData, category = null) {
    const db = this.getDb();
    await db.patterns.upsert(userId, patternType, patternData, category);
  }

  /**
   * Get stored patterns
   */
  async getPatterns(userId, category = null) {
    const db = this.getDb();
    return await db.patterns.query(userId, category);
  }

  /**
   * Store conversation message
   */
  async storeConversation(userId, role, content) {
    const db = this.getDb();
    await db.conversations.add(userId, role, content);
  }

  /**
   * Get recent conversation history
   */
  async getConversationHistory(userId, limit = 10) {
    const db = this.getDb();
    return await db.conversations.getRecent(userId, limit);
  }

  /**
   * Get memory summary for AI context
   */
  async getMemorySummary(userId, category) {
    const recentMemories = await this.getRecentMemories(userId, category, 5);
    const patterns = await this.detectPatterns(userId, category);
    const fatigueSignals = await this.getFatigueSignals(userId);

    return {
      recentMemories,
      patterns,
      hasFatigueSignals: fatigueSignals.length > 0,
      fatigueSignals
    };
  }
}

module.exports = new MemoryStore();
