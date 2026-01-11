/**
 * Central Memory System
 * ONE brain serving MULTIPLE companions
 * 
 * Memory Types:
 * 1. FACT - What the user did or said
 * 2. PROGRESS - How far they've gone, where they stop
 * 3. PATTERN - Repetition, burnout signals, avoidance
 * 4. EMOTIONAL - Stress, confidence, pressure, motivation
 * 
 * Memory stores MEANING, not raw logs.
 */

const { getDatabase, pool } = require('../db/init');

const DOMAINS = {
  LIFE_STUDY: 'life_study',
  SOCIAL_MEDIA: 'social_media',
  GYM: 'gym',
  SUCCESS: 'success'
};

const MEMORY_TYPES = {
  FACT: 'fact',
  PROGRESS: 'progress',
  PATTERN: 'pattern',
  EMOTIONAL: 'emotional'
};

class CentralMemory {
  /**
   * Store a memory with meaning extraction
   */
  async storeMemory(userId, domain, memoryType, data) {
    const { content, meaning, category, emotionalState, energyLevel, intensity, metadata } = data;
    
    try {
      const result = await pool.query(
        `INSERT INTO domain_memories 
         (user_id, domain, memory_type, category, content, meaning, emotional_state, energy_level, intensity, metadata)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING id`,
        [userId, domain, memoryType, category, content, meaning, emotionalState, energyLevel, intensity, JSON.stringify(metadata || {})]
      );
      return result.rows[0].id;
    } catch (error) {
      console.error('Central Memory store error:', error);
      // Fallback to legacy table if new one doesn't exist yet
      return null;
    }
  }

  /**
   * Get memories across all domains or filtered by domain
   */
  async getMemories(userId, options = {}) {
    const { domain, memoryType, category, limit = 20 } = options;
    
    let query = 'SELECT * FROM domain_memories WHERE user_id = $1';
    const params = [userId];
    let paramIndex = 2;
    
    if (domain) {
      query += ` AND domain = $${paramIndex++}`;
      params.push(domain);
    }
    if (memoryType) {
      query += ` AND memory_type = $${paramIndex++}`;
      params.push(memoryType);
    }
    if (category) {
      query += ` AND category = $${paramIndex++}`;
      params.push(category);
    }
    
    query += ' ORDER BY timestamp DESC LIMIT $' + paramIndex;
    params.push(limit);
    
    try {
      const result = await pool.query(query, params);
      return result.rows;
    } catch (error) {
      console.error('Central Memory get error:', error);
      return [];
    }
  }

  /**
   * Store a fact memory (what the user did or said)
   */
  async storeFact(userId, domain, content, meaning, metadata = {}) {
    return this.storeMemory(userId, domain, MEMORY_TYPES.FACT, {
      content,
      meaning,
      metadata
    });
  }

  /**
   * Store progress memory (how far they've gone)
   */
  async storeProgress(userId, domain, content, progressData) {
    return this.storeMemory(userId, domain, MEMORY_TYPES.PROGRESS, {
      content,
      meaning: `Progress: ${progressData.description || content}`,
      metadata: {
        previousLevel: progressData.previousLevel,
        currentLevel: progressData.currentLevel,
        stoppingPoint: progressData.stoppingPoint,
        blockers: progressData.blockers
      }
    });
  }

  /**
   * Store pattern memory (repetition, burnout, avoidance)
   */
  async storePattern(userId, domain, patternType, patternData) {
    return this.storeMemory(userId, domain, MEMORY_TYPES.PATTERN, {
      content: `Pattern detected: ${patternType}`,
      meaning: patternData.meaning || patternType,
      category: patternType,
      metadata: {
        occurrences: patternData.occurrences,
        frequency: patternData.frequency,
        severity: patternData.severity,
        isBurnout: patternData.isBurnout,
        isAvoidance: patternData.isAvoidance,
        triggers: patternData.triggers
      }
    });
  }

  /**
   * Store emotional memory
   */
  async storeEmotional(userId, domain, emotionalData) {
    return this.storeMemory(userId, domain, MEMORY_TYPES.EMOTIONAL, {
      content: emotionalData.content || emotionalData.state,
      meaning: emotionalData.meaning,
      emotionalState: emotionalData.state,
      energyLevel: emotionalData.energyLevel,
      intensity: emotionalData.intensity,
      metadata: {
        triggers: emotionalData.triggers,
        duration: emotionalData.duration,
        context: emotionalData.context
      }
    });
  }

  /**
   * Detect burnout signals across domains
   */
  async detectBurnout(userId, domain = null) {
    let query = `
      SELECT domain, COUNT(*) as count, 
             array_agg(content ORDER BY timestamp DESC) as recent_content
      FROM domain_memories 
      WHERE user_id = $1 
        AND memory_type = 'emotional'
        AND (emotional_state IN ('stressed', 'exhausted', 'overwhelmed', 'frustrated', 'fatigued'))
        AND timestamp > NOW() - INTERVAL '7 days'
    `;
    const params = [userId];
    
    if (domain) {
      query += ' AND domain = $2';
      params.push(domain);
    }
    
    query += ' GROUP BY domain';
    
    try {
      const result = await pool.query(query, params);
      const signals = result.rows.filter(r => r.count >= 3);
      return {
        hasBurnoutSignals: signals.length > 0,
        domains: signals.map(s => s.domain),
        severity: signals.length > 0 ? Math.min(signals[0].count / 10, 1) : 0,
        details: signals
      };
    } catch (error) {
      console.error('Burnout detection error:', error);
      return { hasBurnoutSignals: false, domains: [], severity: 0 };
    }
  }

  /**
   * Detect avoidance patterns
   */
  async detectAvoidance(userId, domain = null) {
    try {
      const result = await pool.query(`
        SELECT category, COUNT(*) as times_stopped,
               AVG(EXTRACT(EPOCH FROM (timestamp - LAG(timestamp) OVER (ORDER BY timestamp)))) as avg_gap_seconds
        FROM domain_memories
        WHERE user_id = $1 
          AND memory_type = 'progress'
          AND metadata->>'stoppingPoint' IS NOT NULL
          ${domain ? 'AND domain = $2' : ''}
        GROUP BY category
        HAVING COUNT(*) >= 2
      `, domain ? [userId, domain] : [userId]);
      
      return result.rows.map(r => ({
        category: r.category,
        timesStopped: parseInt(r.times_stopped),
        isAvoidance: parseInt(r.times_stopped) >= 3
      }));
    } catch (error) {
      console.error('Avoidance detection error:', error);
      return [];
    }
  }

  /**
   * Get cross-domain context for the Success Companion
   */
  async getCrossDomainContext(userId) {
    try {
      const results = await Promise.all([
        this.getMemories(userId, { domain: DOMAINS.LIFE_STUDY, limit: 5 }),
        this.getMemories(userId, { domain: DOMAINS.SOCIAL_MEDIA, limit: 5 }),
        this.getMemories(userId, { domain: DOMAINS.GYM, limit: 5 }),
        this.detectBurnout(userId),
        this.detectAvoidance(userId)
      ]);
      
      return {
        lifeStudy: results[0],
        socialMedia: results[1],
        gym: results[2],
        burnoutSignals: results[3],
        avoidancePatterns: results[4]
      };
    } catch (error) {
      console.error('Cross-domain context error:', error);
      return {};
    }
  }

  /**
   * Store domain-specific conversation
   */
  async storeDomainConversation(userId, domain, role, content, metadata = {}) {
    try {
      await pool.query(
        `INSERT INTO domain_conversations (user_id, domain, role, content, metadata)
         VALUES ($1, $2, $3, $4, $5)`,
        [userId, domain, role, content, JSON.stringify(metadata)]
      );
    } catch (error) {
      console.error('Domain conversation store error:', error);
      // Fallback to legacy conversations table
      const db = getDatabase();
      await db.conversations.add(userId, role, content);
    }
  }

  /**
   * Get domain conversation history
   */
  async getDomainConversations(userId, domain, limit = 10) {
    try {
      const result = await pool.query(
        `SELECT * FROM domain_conversations 
         WHERE user_id = $1 AND domain = $2 
         ORDER BY timestamp DESC LIMIT $3`,
        [userId, domain, limit]
      );
      return result.rows.reverse();
    } catch (error) {
      console.error('Domain conversation get error:', error);
      return [];
    }
  }

  /**
   * Get memory summary for AI context building
   */
  async getMemorySummary(userId, domain) {
    const [facts, progress, patterns, emotional] = await Promise.all([
      this.getMemories(userId, { domain, memoryType: MEMORY_TYPES.FACT, limit: 5 }),
      this.getMemories(userId, { domain, memoryType: MEMORY_TYPES.PROGRESS, limit: 3 }),
      this.getMemories(userId, { domain, memoryType: MEMORY_TYPES.PATTERN, limit: 3 }),
      this.getMemories(userId, { domain, memoryType: MEMORY_TYPES.EMOTIONAL, limit: 3 })
    ]);

    const burnoutSignals = await this.detectBurnout(userId, domain);

    return {
      recentFacts: facts.map(f => f.meaning || f.content),
      progressPoints: progress.map(p => p.meaning),
      patterns: patterns.map(p => p.meaning),
      emotionalState: emotional[0]?.emotional_state || 'neutral',
      energyLevel: emotional[0]?.energy_level || 'medium',
      hasBurnoutRisk: burnoutSignals.hasBurnoutSignals,
      burnoutSeverity: burnoutSignals.severity
    };
  }
}

module.exports = {
  centralMemory: new CentralMemory(),
  DOMAINS,
  MEMORY_TYPES
};
