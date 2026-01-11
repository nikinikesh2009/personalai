/**
 * Authentication Database Schema & Operations
 * Handles users, teams, and OAuth connections
 */

const { pool } = require('./init');
const bcrypt = require('bcryptjs');

// Initialize auth tables
async function initAuthTables() {
  // Users table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      email VARCHAR(255) UNIQUE,
      password_hash VARCHAR(255),
      display_name VARCHAR(100) NOT NULL,
      avatar_url TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW(),
      last_login TIMESTAMPTZ,
      is_active BOOLEAN DEFAULT true
    )
  `);

  // OAuth connections table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS oauth_connections (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      provider VARCHAR(50) NOT NULL,
      provider_user_id VARCHAR(255) NOT NULL,
      provider_username VARCHAR(255),
      provider_email VARCHAR(255),
      access_token TEXT,
      refresh_token TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(provider, provider_user_id)
    )
  `);

  // Teams table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS teams (
      id SERIAL PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      slug VARCHAR(100) UNIQUE NOT NULL,
      description TEXT,
      avatar_url TEXT,
      owner_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW(),
      is_active BOOLEAN DEFAULT true
    )
  `);

  // Team members table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS team_members (
      id SERIAL PRIMARY KEY,
      team_id INTEGER REFERENCES teams(id) ON DELETE CASCADE,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      role VARCHAR(50) DEFAULT 'member',
      joined_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(team_id, user_id)
    )
  `);

  // Active sessions/accounts table (for account switching)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS user_sessions (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      session_token VARCHAR(255) UNIQUE NOT NULL,
      active_account_type VARCHAR(20) DEFAULT 'personal',
      active_team_id INTEGER REFERENCES teams(id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      expires_at TIMESTAMPTZ NOT NULL
    )
  `);

  // Create indexes
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_oauth_user ON oauth_connections(user_id)`);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_team_members_user ON team_members(user_id)`);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_team_members_team ON team_members(team_id)`);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_sessions_token ON user_sessions(session_token)`);

  console.log('✅ Auth tables initialized');
}

// User operations
const authDb = {
  // Create user with email/password
  async createUser(email, password, displayName) {
    const passwordHash = await bcrypt.hash(password, 12);
    const result = await pool.query(
      `INSERT INTO users (email, password_hash, display_name)
       VALUES ($1, $2, $3)
       RETURNING id, email, display_name, avatar_url, created_at`,
      [email.toLowerCase(), passwordHash, displayName]
    );
    return result.rows[0];
  },

  // Find user by email
  async findUserByEmail(email) {
    const result = await pool.query(
      `SELECT * FROM users WHERE email = $1 AND is_active = true`,
      [email.toLowerCase()]
    );
    return result.rows[0];
  },

  // Find user by ID
  async findUserById(id) {
    const result = await pool.query(
      `SELECT id, email, display_name, avatar_url, created_at, last_login 
       FROM users WHERE id = $1 AND is_active = true`,
      [id]
    );
    return result.rows[0];
  },

  // Verify password
  async verifyPassword(user, password) {
    if (!user.password_hash) return false;
    return bcrypt.compare(password, user.password_hash);
  },

  // Update last login
  async updateLastLogin(userId) {
    await pool.query(
      `UPDATE users SET last_login = NOW() WHERE id = $1`,
      [userId]
    );
  },

  // OAuth: Find or create user
  async findOrCreateOAuthUser(provider, profile) {
    // Check if OAuth connection exists
    const existing = await pool.query(
      `SELECT u.* FROM users u
       JOIN oauth_connections oc ON u.id = oc.user_id
       WHERE oc.provider = $1 AND oc.provider_user_id = $2`,
      [provider, profile.id]
    );

    if (existing.rows[0]) {
      await this.updateLastLogin(existing.rows[0].id);
      return { user: existing.rows[0], isNew: false };
    }

    // Check if user with same email exists
    const email = profile.emails?.[0]?.value || profile.email;
    if (email) {
      const emailUser = await this.findUserByEmail(email);
      if (emailUser) {
        // Link OAuth to existing user
        await this.linkOAuthAccount(emailUser.id, provider, profile);
        await this.updateLastLogin(emailUser.id);
        return { user: emailUser, isNew: false };
      }
    }

    // Create new user
    const displayName = profile.displayName || profile.username || profile.login || 'User';
    const avatarUrl = profile.photos?.[0]?.value || profile.avatar || profile.avatar_url;

    const result = await pool.query(
      `INSERT INTO users (email, display_name, avatar_url)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [email, displayName, avatarUrl]
    );

    const newUser = result.rows[0];
    await this.linkOAuthAccount(newUser.id, provider, profile);

    return { user: newUser, isNew: true };
  },

  // Link OAuth account to user
  async linkOAuthAccount(userId, provider, profile) {
    const email = profile.emails?.[0]?.value || profile.email;
    const username = profile.username || profile.login || profile.displayName;

    await pool.query(
      `INSERT INTO oauth_connections (user_id, provider, provider_user_id, provider_username, provider_email)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (provider, provider_user_id) 
       DO UPDATE SET provider_username = $4, provider_email = $5`,
      [userId, provider, profile.id, username, email]
    );
  },

  // Get user's OAuth connections
  async getUserOAuthConnections(userId) {
    const result = await pool.query(
      `SELECT provider, provider_username, created_at 
       FROM oauth_connections WHERE user_id = $1`,
      [userId]
    );
    return result.rows;
  },

  // Team operations
  async createTeam(name, ownerId, description = null) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    
    const result = await pool.query(
      `INSERT INTO teams (name, slug, description, owner_id)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [name, slug + '-' + Date.now(), description, ownerId]
    );

    const team = result.rows[0];

    // Add owner as admin member
    await pool.query(
      `INSERT INTO team_members (team_id, user_id, role)
       VALUES ($1, $2, 'admin')`,
      [team.id, ownerId]
    );

    return team;
  },

  // Get user's teams
  async getUserTeams(userId) {
    const result = await pool.query(
      `SELECT t.*, tm.role, tm.joined_at,
              (SELECT COUNT(*) FROM team_members WHERE team_id = t.id) as member_count
       FROM teams t
       JOIN team_members tm ON t.id = tm.team_id
       WHERE tm.user_id = $1 AND t.is_active = true
       ORDER BY tm.joined_at DESC`,
      [userId]
    );
    return result.rows;
  },

  // Get team by ID
  async getTeamById(teamId) {
    const result = await pool.query(
      `SELECT * FROM teams WHERE id = $1 AND is_active = true`,
      [teamId]
    );
    return result.rows[0];
  },

  // Get team members
  async getTeamMembers(teamId) {
    const result = await pool.query(
      `SELECT u.id, u.email, u.display_name, u.avatar_url, tm.role, tm.joined_at
       FROM users u
       JOIN team_members tm ON u.id = tm.user_id
       WHERE tm.team_id = $1 AND u.is_active = true
       ORDER BY tm.role DESC, tm.joined_at ASC`,
      [teamId]
    );
    return result.rows;
  },

  // Add team member
  async addTeamMember(teamId, userId, role = 'member') {
    await pool.query(
      `INSERT INTO team_members (team_id, user_id, role)
       VALUES ($1, $2, $3)
       ON CONFLICT (team_id, user_id) DO NOTHING`,
      [teamId, userId, role]
    );
  },

  // Remove team member
  async removeTeamMember(teamId, userId) {
    await pool.query(
      `DELETE FROM team_members WHERE team_id = $1 AND user_id = $2`,
      [teamId, userId]
    );
  },

  // Check if user is team member
  async isTeamMember(teamId, userId) {
    const result = await pool.query(
      `SELECT role FROM team_members WHERE team_id = $1 AND user_id = $2`,
      [teamId, userId]
    );
    return result.rows[0];
  },

  // Update user profile
  async updateUserProfile(userId, updates) {
    const { displayName, avatarUrl } = updates;
    const result = await pool.query(
      `UPDATE users 
       SET display_name = COALESCE($2, display_name),
           avatar_url = COALESCE($3, avatar_url),
           updated_at = NOW()
       WHERE id = $1
       RETURNING id, email, display_name, avatar_url`,
      [userId, displayName, avatarUrl]
    );
    return result.rows[0];
  }
};

module.exports = { initAuthTables, authDb };
