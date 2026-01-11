/**
 * PostgreSQL Database (Neon)
 * Cloud-hosted persistent storage
 * 
 * Multi-Companion AI OS Database Layer
 */

const { Pool } = require('pg');
const { DOMAIN_SCHEMA } = require('./schema');

// Use environment variable for database connection (required in production)
const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error('❌ DATABASE_URL environment variable is required');
  process.exit(1);
}

const pool = new Pool({
  connectionString: DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

// Database interface with same API as JSON version
const db = {
  memories: {
    add: async (memory) => {
      const result = await pool.query(
        `INSERT INTO memories (user_id, category, subcategory, content_summary, confidence_level, emotional_state, memory_type, depth_level, raw_input, timestamp)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
         RETURNING id`,
        [memory.user_id, memory.category, memory.subcategory, memory.content_summary, memory.confidence_level, memory.emotional_state, memory.memory_type, memory.depth_level, memory.raw_input]
      );
      return result.rows[0].id;
    },
    query: async (filter) => {
      let query = 'SELECT * FROM memories WHERE 1=1';
      const params = [];
      let paramIndex = 1;

      if (filter.user_id) {
        query += ` AND user_id = $${paramIndex++}`;
        params.push(filter.user_id);
      }
      if (filter.category) {
        query += ` AND category = $${paramIndex++}`;
        params.push(filter.category);
      }
      if (filter.subcategory) {
        query += ` AND subcategory = $${paramIndex++}`;
        params.push(filter.subcategory);
      }
      query += ' ORDER BY timestamp DESC';

      const result = await pool.query(query, params);
      return result.rows;
    }
  },
  patterns: {
    upsert: async (userId, patternType, patternData, category) => {
      await pool.query(
        `INSERT INTO patterns (user_id, pattern_type, pattern_data, category, last_updated)
         VALUES ($1, $2, $3, $4, NOW())
         ON CONFLICT (user_id, pattern_type, category) 
         DO UPDATE SET pattern_data = $3, last_updated = NOW()`,
        [userId, patternType, JSON.stringify(patternData), category || 'general']
      );
    },
    query: async (userId, category = null) => {
      let query = 'SELECT * FROM patterns WHERE user_id = $1';
      const params = [userId];

      if (category) {
        query += ' AND (category = $2 OR category = \'general\')';
        params.push(category);
      }

      const result = await pool.query(query, params);
      return result.rows.map(row => ({
        ...row,
        pattern_data: typeof row.pattern_data === 'string' ? JSON.parse(row.pattern_data) : row.pattern_data
      }));
    }
  },
  conversations: {
    add: async (userId, role, content) => {
      const result = await pool.query(
        `INSERT INTO conversations (user_id, role, content, timestamp)
         VALUES ($1, $2, $3, NOW())
         RETURNING id`,
        [userId, role, content]
      );
      return result.rows[0].id;
    },
    getRecent: async (userId, limit = 10) => {
      const result = await pool.query(
        `SELECT * FROM conversations 
         WHERE user_id = $1 
         ORDER BY timestamp DESC 
         LIMIT $2`,
        [userId, limit]
      );
      return result.rows.reverse();
    }
  },
  widgets: {
    create: async (userId, widgetType, title, config = {}, data = {}) => {
      const result = await pool.query(
        `INSERT INTO widgets (user_id, widget_type, title, config, data, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
         RETURNING *`,
        [userId, widgetType, title, JSON.stringify(config), JSON.stringify(data)]
      );
      return result.rows[0];
    },
    getAll: async (userId) => {
      const result = await pool.query(
        `SELECT * FROM widgets WHERE user_id = $1 AND is_active = true ORDER BY created_at DESC`,
        [userId]
      );
      return result.rows.map(row => ({
        ...row,
        config: typeof row.config === 'string' ? JSON.parse(row.config) : row.config,
        data: typeof row.data === 'string' ? JSON.parse(row.data) : row.data
      }));
    },
    getById: async (widgetId, userId) => {
      const result = await pool.query(
        `SELECT * FROM widgets WHERE id = $1 AND user_id = $2`,
        [widgetId, userId]
      );
      if (result.rows.length === 0) return null;
      const row = result.rows[0];
      return {
        ...row,
        config: typeof row.config === 'string' ? JSON.parse(row.config) : row.config,
        data: typeof row.data === 'string' ? JSON.parse(row.data) : row.data
      };
    },
    update: async (widgetId, userId, updates) => {
      const { title, config, data, is_active, pinned } = updates;
      const result = await pool.query(
        `UPDATE widgets 
         SET title = COALESCE($3, title),
             config = COALESCE($4, config),
             data = COALESCE($5, data),
             is_active = COALESCE($6, is_active),
             pinned = COALESCE($7, pinned),
             updated_at = NOW()
         WHERE id = $1 AND user_id = $2
         RETURNING *`,
        [widgetId, userId, title, config ? JSON.stringify(config) : null, data ? JSON.stringify(data) : null, is_active, pinned]
      );
      if (result.rows.length === 0) return null;
      const row = result.rows[0];
      return {
        ...row,
        config: typeof row.config === 'string' ? JSON.parse(row.config) : row.config,
        data: typeof row.data === 'string' ? JSON.parse(row.data) : row.data
      };
    },
    delete: async (widgetId, userId) => {
      const result = await pool.query(
        `UPDATE widgets SET is_active = false, updated_at = NOW() WHERE id = $1 AND user_id = $2 RETURNING id`,
        [widgetId, userId]
      );
      return result.rows.length > 0;
    },
    getPinned: async (userId) => {
      const result = await pool.query(
        `SELECT * FROM widgets WHERE user_id = $1 AND is_active = true AND pinned = true ORDER BY updated_at DESC`,
        [userId]
      );
      return result.rows.map(row => ({
        ...row,
        config: typeof row.config === 'string' ? JSON.parse(row.config) : row.config,
        data: typeof row.data === 'string' ? JSON.parse(row.data) : row.data
      }));
    },
    togglePin: async (widgetId, userId, pinned) => {
      const result = await pool.query(
        `UPDATE widgets SET pinned = $3, updated_at = NOW() WHERE id = $1 AND user_id = $2 RETURNING *`,
        [widgetId, userId, pinned]
      );
      if (result.rows.length === 0) return null;
      const row = result.rows[0];
      return {
        ...row,
        config: typeof row.config === 'string' ? JSON.parse(row.config) : row.config,
        data: typeof row.data === 'string' ? JSON.parse(row.data) : row.data
      };
    }
  }
};

async function initDatabase() {
  try {
    // Create tables if they don't exist
    await pool.query(`
      CREATE TABLE IF NOT EXISTS memories (
        id SERIAL PRIMARY KEY,
        user_id VARCHAR(100) NOT NULL,
        category VARCHAR(50),
        subcategory VARCHAR(100),
        content_summary TEXT,
        confidence_level VARCHAR(20) DEFAULT 'medium',
        emotional_state VARCHAR(50) DEFAULT 'neutral',
        memory_type VARCHAR(50) DEFAULT 'fact',
        depth_level VARCHAR(20) DEFAULT 'basic',
        raw_input TEXT,
        timestamp TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS patterns (
        id SERIAL PRIMARY KEY,
        user_id VARCHAR(100) NOT NULL,
        pattern_type VARCHAR(50) NOT NULL,
        pattern_data JSONB,
        category VARCHAR(50) DEFAULT 'general',
        last_updated TIMESTAMPTZ DEFAULT NOW(),
        UNIQUE(user_id, pattern_type, category)
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS conversations (
        id SERIAL PRIMARY KEY,
        user_id VARCHAR(100) NOT NULL,
        role VARCHAR(20) NOT NULL,
        content TEXT,
        timestamp TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    // Widgets table for user-created tools (countdowns, trackers, etc.)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS widgets (
        id SERIAL PRIMARY KEY,
        user_id VARCHAR(100) NOT NULL,
        widget_type VARCHAR(50) NOT NULL,
        title VARCHAR(200) NOT NULL,
        config JSONB DEFAULT '{}',
        data JSONB DEFAULT '{}',
        is_active BOOLEAN DEFAULT true,
        pinned BOOLEAN DEFAULT false,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    // Add pinned column if it doesn't exist (for existing databases)
    await pool.query(`
      DO $$ 
      BEGIN 
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'widgets' AND column_name = 'pinned') THEN
          ALTER TABLE widgets ADD COLUMN pinned BOOLEAN DEFAULT false;
        END IF;
      END $$;
    `);

    // Create indexes for better performance
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_memories_user ON memories(user_id)`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_memories_category ON memories(user_id, category)`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_conversations_user ON conversations(user_id)`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_widgets_user ON widgets(user_id)`);

    // Initialize Multi-Companion AI OS tables
    await initDomainTables();

    console.log('✅ Database connected (Neon PostgreSQL)');
  } catch (error) {
    console.error('❌ Database initialization failed:', error.message);
    throw error;
  }
}

/**
 * Initialize domain companion tables
 */
async function initDomainTables() {
  try {
    // Domain memories table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS domain_memories (
        id SERIAL PRIMARY KEY,
        user_id VARCHAR(100) NOT NULL,
        domain VARCHAR(50) NOT NULL,
        memory_type VARCHAR(50) NOT NULL,
        category VARCHAR(100),
        content TEXT NOT NULL,
        meaning TEXT,
        confidence FLOAT DEFAULT 0.5,
        emotional_state VARCHAR(50),
        energy_level VARCHAR(20),
        intensity VARCHAR(20),
        metadata JSONB DEFAULT '{}',
        timestamp TIMESTAMPTZ DEFAULT NOW(),
        expires_at TIMESTAMPTZ
      )
    `);

    // Tasks table with unique states
    await pool.query(`
      CREATE TABLE IF NOT EXISTS tasks (
        id SERIAL PRIMARY KEY,
        user_id VARCHAR(100) NOT NULL,
        domain VARCHAR(50),
        title VARCHAR(500) NOT NULL,
        description TEXT,
        status VARCHAR(30) DEFAULT 'not_started',
        momentum FLOAT DEFAULT 0,
        understanding FLOAT DEFAULT 0,
        effort_history JSONB DEFAULT '[]',
        created_from TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW(),
        completed_at TIMESTAMPTZ
      )
    `);

    // Social media metrics
    await pool.query(`
      CREATE TABLE IF NOT EXISTS social_metrics (
        id SERIAL PRIMARY KEY,
        user_id VARCHAR(100) NOT NULL,
        platform VARCHAR(50) NOT NULL,
        content_id VARCHAR(200),
        content_type VARCHAR(50),
        views INTEGER DEFAULT 0,
        subscribers_gained INTEGER DEFAULT 0,
        conversion_rate FLOAT,
        engagement_rate FLOAT,
        hook_quality VARCHAR(20),
        format_type VARCHAR(50),
        notes TEXT,
        posted_at TIMESTAMPTZ,
        tracked_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    // Fitness logs
    await pool.query(`
      CREATE TABLE IF NOT EXISTS fitness_logs (
        id SERIAL PRIMARY KEY,
        user_id VARCHAR(100) NOT NULL,
        log_type VARCHAR(50) NOT NULL,
        muscle_groups TEXT[],
        intensity VARCHAR(20),
        duration_minutes INTEGER,
        calories_approximate INTEGER,
        fasting_start TIMESTAMPTZ,
        fasting_end TIMESTAMPTZ,
        energy_level VARCHAR(20),
        notes TEXT,
        metadata JSONB DEFAULT '{}',
        logged_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    // Success/Strategy logs
    await pool.query(`
      CREATE TABLE IF NOT EXISTS success_logs (
        id SERIAL PRIMARY KEY,
        user_id VARCHAR(100) NOT NULL,
        log_type VARCHAR(50) NOT NULL,
        area VARCHAR(100),
        effort_level VARCHAR(20),
        outcome_level VARCHAR(20),
        alignment_score FLOAT,
        is_tool_hopping BOOLEAN DEFAULT FALSE,
        is_avoidance BOOLEAN DEFAULT FALSE,
        notes TEXT,
        metadata JSONB DEFAULT '{}',
        logged_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    // Domain conversations
    await pool.query(`
      CREATE TABLE IF NOT EXISTS domain_conversations (
        id SERIAL PRIMARY KEY,
        user_id VARCHAR(100) NOT NULL,
        domain VARCHAR(50) NOT NULL,
        role VARCHAR(20) NOT NULL,
        content TEXT NOT NULL,
        metadata JSONB DEFAULT '{}',
        timestamp TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    // User goals
    await pool.query(`
      CREATE TABLE IF NOT EXISTS user_goals (
        id SERIAL PRIMARY KEY,
        user_id VARCHAR(100) NOT NULL,
        domain VARCHAR(50),
        goal_type VARCHAR(50),
        title VARCHAR(500) NOT NULL,
        description TEXT,
        success_definition TEXT,
        current_alignment FLOAT DEFAULT 0,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    // Notification settings
    await pool.query(`
      CREATE TABLE IF NOT EXISTS notification_settings (
        id SERIAL PRIMARY KEY,
        user_id VARCHAR(100) UNIQUE NOT NULL,
        push_enabled BOOLEAN DEFAULT TRUE,
        email_enabled BOOLEAN DEFAULT TRUE,
        sound_enabled BOOLEAN DEFAULT TRUE,
        messages_enabled BOOLEAN DEFAULT TRUE,
        reminders_enabled BOOLEAN DEFAULT TRUE,
        insights_enabled BOOLEAN DEFAULT TRUE,
        tasks_enabled BOOLEAN DEFAULT TRUE,
        streaks_enabled BOOLEAN DEFAULT TRUE,
        updates_enabled BOOLEAN DEFAULT FALSE,
        marketing_enabled BOOLEAN DEFAULT FALSE,
        quiet_hours_enabled BOOLEAN DEFAULT FALSE,
        quiet_hours_start TIME DEFAULT '22:00',
        quiet_hours_end TIME DEFAULT '08:00',
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    // Notifications queue
    await pool.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id SERIAL PRIMARY KEY,
        user_id VARCHAR(100) NOT NULL,
        type VARCHAR(50) NOT NULL,
        title VARCHAR(255) NOT NULL,
        body TEXT,
        icon VARCHAR(50),
        action_url VARCHAR(500),
        is_read BOOLEAN DEFAULT FALSE,
        is_dismissed BOOLEAN DEFAULT FALSE,
        metadata JSONB DEFAULT '{}',
        created_at TIMESTAMPTZ DEFAULT NOW(),
        read_at TIMESTAMPTZ,
        expires_at TIMESTAMPTZ
      )
    `);

    // Checkin triggers for rate limiting
    await pool.query(`
      CREATE TABLE IF NOT EXISTS checkin_triggers (
        id SERIAL PRIMARY KEY,
        user_id VARCHAR(100) NOT NULL,
        domain VARCHAR(50) NOT NULL,
        trigger_type VARCHAR(50) NOT NULL,
        trigger_data JSONB DEFAULT '{}',
        last_fired TIMESTAMPTZ,
        is_active BOOLEAN DEFAULT TRUE,
        UNIQUE(user_id, domain, trigger_type)
      )
    `);

    // Recurring reminders table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS recurring_reminders (
        id SERIAL PRIMARY KEY,
        user_id VARCHAR(100) NOT NULL,
        message TEXT NOT NULL,
        time VARCHAR(10) NOT NULL,
        next_trigger TIMESTAMPTZ NOT NULL,
        last_triggered TIMESTAMPTZ,
        recurrence_type VARCHAR(20) NOT NULL,
        recurrence_config JSONB DEFAULT '{}',
        enabled BOOLEAN DEFAULT TRUE,
        original_message TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    // Weekly reports table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS weekly_reports (
        id SERIAL PRIMARY KEY,
        user_id VARCHAR(100) NOT NULL,
        stats JSONB NOT NULL,
        summary TEXT NOT NULL,
        week_start DATE NOT NULL,
        week_end DATE NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    // Pinned notes table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS pinned_notes (
        id SERIAL PRIMARY KEY,
        user_id VARCHAR(100) NOT NULL,
        content TEXT NOT NULL,
        color VARCHAR(20) DEFAULT 'yellow',
        position_x INTEGER DEFAULT 0,
        position_y INTEGER DEFAULT 0,
        width INTEGER DEFAULT 200,
        height INTEGER DEFAULT 150,
        is_pinned BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    // Push subscriptions for notifications
    await pool.query(`
      CREATE TABLE IF NOT EXISTS push_subscriptions (
        id SERIAL PRIMARY KEY,
        user_id VARCHAR(100) NOT NULL,
        endpoint TEXT NOT NULL,
        keys JSONB NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        UNIQUE(user_id, endpoint)
      )
    `);

    // Create indexes for domain tables
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_domain_memories_user ON domain_memories(user_id)`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_domain_memories_domain ON domain_memories(user_id, domain)`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_tasks_user ON tasks(user_id)`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_domain_conversations_user ON domain_conversations(user_id, domain)`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_notification_settings_user ON notification_settings(user_id)`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id)`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_notifications_unread ON notifications(user_id, is_read)`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_recurring_reminders_user ON recurring_reminders(user_id)`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_recurring_reminders_next ON recurring_reminders(next_trigger)`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_weekly_reports_user ON weekly_reports(user_id)`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_pinned_notes_user ON pinned_notes(user_id)`);

    console.log('✅ Domain companion tables initialized');
  } catch (error) {
    console.error('⚠️ Domain tables init error (may already exist):', error.message);
  }
}

function getDatabase() {
  return db;
}

module.exports = { initDatabase, getDatabase, pool };
