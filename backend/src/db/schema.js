/**
 * Multi-Companion AI Operating System - Database Schema
 * Central memory system supporting 4 domain companions
 */

const DOMAIN_SCHEMA = `
-- =============================================
-- DOMAIN COMPANIONS SCHEMA
-- =============================================

-- Enhanced memories table with domain support
CREATE TABLE IF NOT EXISTS domain_memories (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR(100) NOT NULL,
  domain VARCHAR(50) NOT NULL, -- 'life_study', 'social_media', 'gym', 'success'
  memory_type VARCHAR(50) NOT NULL, -- 'fact', 'progress', 'pattern', 'emotional'
  category VARCHAR(100),
  content TEXT NOT NULL,
  meaning TEXT, -- Stores MEANING, not raw logs
  confidence FLOAT DEFAULT 0.5,
  emotional_state VARCHAR(50),
  energy_level VARCHAR(20), -- 'low', 'medium', 'high'
  intensity VARCHAR(20), -- 'light', 'medium', 'heavy'
  metadata JSONB DEFAULT '{}',
  timestamp TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ -- Some memories fade
);

-- Task system with unique states
CREATE TABLE IF NOT EXISTS tasks (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR(100) NOT NULL,
  domain VARCHAR(50), -- Optional domain association
  title VARCHAR(500) NOT NULL,
  description TEXT,
  status VARCHAR(30) DEFAULT 'not_started', -- 'not_started', 'touched', 'in_progress', 'almost_there', 'parked', 'done'
  momentum FLOAT DEFAULT 0, -- 0-100, increases with small efforts
  understanding FLOAT DEFAULT 0, -- For study tasks
  effort_history JSONB DEFAULT '[]', -- Track effort over time
  created_from TEXT, -- Natural language that created this
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- Social media metrics tracking
CREATE TABLE IF NOT EXISTS social_metrics (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR(100) NOT NULL,
  platform VARCHAR(50) NOT NULL, -- 'youtube', 'tiktok', 'instagram', 'twitter'
  content_id VARCHAR(200),
  content_type VARCHAR(50), -- 'reel', 'video', 'post', 'short'
  views INTEGER DEFAULT 0,
  subscribers_gained INTEGER DEFAULT 0,
  conversion_rate FLOAT, -- subs/views
  engagement_rate FLOAT,
  hook_quality VARCHAR(20), -- AI assessment
  format_type VARCHAR(50),
  notes TEXT,
  posted_at TIMESTAMPTZ,
  tracked_at TIMESTAMPTZ DEFAULT NOW()
);

-- Gym/Body tracking
CREATE TABLE IF NOT EXISTS fitness_logs (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR(100) NOT NULL,
  log_type VARCHAR(50) NOT NULL, -- 'workout', 'meal', 'fasting', 'recovery', 'energy'
  muscle_groups VARCHAR(200)[], -- Array of muscle groups
  intensity VARCHAR(20),
  duration_minutes INTEGER,
  calories_approximate INTEGER,
  fasting_start TIMESTAMPTZ,
  fasting_end TIMESTAMPTZ,
  energy_level VARCHAR(20),
  notes TEXT,
  metadata JSONB DEFAULT '{}',
  logged_at TIMESTAMPTZ DEFAULT NOW()
);

-- Success/Strategy tracking
CREATE TABLE IF NOT EXISTS success_logs (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR(100) NOT NULL,
  log_type VARCHAR(50) NOT NULL, -- 'effort', 'outcome', 'decision', 'restart', 'stagnation'
  area VARCHAR(100), -- What area this relates to
  effort_level VARCHAR(20),
  outcome_level VARCHAR(20),
  alignment_score FLOAT, -- How aligned with goals
  is_tool_hopping BOOLEAN DEFAULT FALSE,
  is_avoidance BOOLEAN DEFAULT FALSE,
  notes TEXT,
  metadata JSONB DEFAULT '{}',
  logged_at TIMESTAMPTZ DEFAULT NOW()
);

-- Proactive check-in rules
CREATE TABLE IF NOT EXISTS checkin_triggers (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR(100) NOT NULL,
  domain VARCHAR(50) NOT NULL,
  trigger_type VARCHAR(50) NOT NULL, -- 'burnout', 'pattern_change', 'absence', 'growth_failure', 'drift'
  trigger_data JSONB DEFAULT '{}',
  last_fired TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT TRUE
);

-- Domain-specific conversation history (separate from general)
CREATE TABLE IF NOT EXISTS domain_conversations (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR(100) NOT NULL,
  domain VARCHAR(50) NOT NULL,
  role VARCHAR(20) NOT NULL,
  content TEXT NOT NULL,
  metadata JSONB DEFAULT '{}',
  timestamp TIMESTAMPTZ DEFAULT NOW()
);

-- User goals and definitions of success
CREATE TABLE IF NOT EXISTS user_goals (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR(100) NOT NULL,
  domain VARCHAR(50),
  goal_type VARCHAR(50), -- 'primary', 'secondary', 'milestone'
  title VARCHAR(500) NOT NULL,
  description TEXT,
  success_definition TEXT, -- How they define success
  current_alignment FLOAT DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- User notification preferences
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
);

-- User notifications queue
CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR(100) NOT NULL,
  type VARCHAR(50) NOT NULL, -- 'message', 'reminder', 'insight', 'task', 'streak', 'update', 'system'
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
);

CREATE INDEX IF NOT EXISTS idx_notification_settings_user ON notification_settings(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON notifications(user_id, is_read) WHERE is_read = FALSE;

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_domain_memories_user ON domain_memories(user_id);
CREATE INDEX IF NOT EXISTS idx_domain_memories_domain ON domain_memories(user_id, domain);
CREATE INDEX IF NOT EXISTS idx_domain_memories_type ON domain_memories(user_id, memory_type);
CREATE INDEX IF NOT EXISTS idx_tasks_user ON tasks(user_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(user_id, status);
CREATE INDEX IF NOT EXISTS idx_social_metrics_user ON social_metrics(user_id);
CREATE INDEX IF NOT EXISTS idx_fitness_logs_user ON fitness_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_success_logs_user ON success_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_domain_conversations_user ON domain_conversations(user_id, domain);
CREATE INDEX IF NOT EXISTS idx_user_goals_user ON user_goals(user_id);
`;

module.exports = { DOMAIN_SCHEMA };
