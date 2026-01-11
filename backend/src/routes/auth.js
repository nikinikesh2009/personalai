/**
 * Authentication Routes
 * Handles login, register, OAuth, and session management
 */

const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const passport = require('passport');
const { authDb } = require('../db/auth');

const JWT_SECRET = process.env.JWT_SECRET || 'lumana-secret-key-change-in-production';
const JWT_EXPIRES = '7d';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

// Generate JWT token
function generateToken(user, activeContext = null) {
  return jwt.sign(
    { 
      userId: user.id, 
      email: user.email,
      displayName: user.display_name,
      activeContext: activeContext || { type: 'personal', teamId: null }
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES }
  );
}

// Auth middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = decoded;
    next();
  });
}

// ============ Local Auth Routes ============

/**
 * POST /api/auth/register
 * Register new user with email/password
 */
router.post('/register', async (req, res) => {
  try {
    const { email, password, displayName } = req.body;

    if (!email || !password || !displayName) {
      return res.status(400).json({ error: 'Email, password, and display name are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    // Check if user exists
    const existing = await authDb.findUserByEmail(email);
    if (existing) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const user = await authDb.createUser(email, password, displayName);
    const token = generateToken(user);

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.display_name,
        avatarUrl: user.avatar_url
      }
    });

  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

/**
 * POST /api/auth/login
 * Login with email/password
 */
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await authDb.findUserByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const valid = await authDb.verifyPassword(user, password);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    await authDb.updateLastLogin(user.id);
    const token = generateToken(user);

    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.display_name,
        avatarUrl: user.avatar_url
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

/**
 * GET /api/auth/me
 * Get current user info
 */
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const user = await authDb.findUserById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const teams = await authDb.getUserTeams(user.id);
    const oauthConnections = await authDb.getUserOAuthConnections(user.id);

    res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.display_name,
        avatarUrl: user.avatar_url,
        createdAt: user.created_at,
        lastLogin: user.last_login
      },
      teams: teams.map(t => ({
        id: t.id,
        name: t.name,
        slug: t.slug,
        role: t.role,
        memberCount: parseInt(t.member_count),
        avatarUrl: t.avatar_url
      })),
      oauthConnections: oauthConnections.map(c => ({
        provider: c.provider,
        username: c.provider_username,
        connectedAt: c.created_at
      })),
      activeContext: req.user.activeContext
    });

  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to get user info' });
  }
});

/**
 * POST /api/auth/switch-context
 * Switch between personal and team accounts
 */
router.post('/switch-context', authenticateToken, async (req, res) => {
  try {
    const { type, teamId } = req.body;

    if (type === 'team' && teamId) {
      // Verify user is member of team
      const membership = await authDb.isTeamMember(teamId, req.user.userId);
      if (!membership) {
        return res.status(403).json({ error: 'Not a member of this team' });
      }
    }

    const user = await authDb.findUserById(req.user.userId);
    const newToken = generateToken(user, { type, teamId: teamId || null });

    res.json({
      success: true,
      token: newToken,
      activeContext: { type, teamId }
    });

  } catch (error) {
    console.error('Switch context error:', error);
    res.status(500).json({ error: 'Failed to switch context' });
  }
});

// ============ OAuth Routes ============

// Helper to check if OAuth strategy is configured
function isOAuthConfigured(provider) {
  switch (provider) {
    case 'github':
      return !!(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET);
    case 'discord':
      return !!(process.env.DISCORD_CLIENT_ID && process.env.DISCORD_CLIENT_SECRET);
    case 'google':
      return !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
    default:
      return false;
  }
}

// Middleware to check OAuth availability
function requireOAuth(provider) {
  return (req, res, next) => {
    if (!isOAuthConfigured(provider)) {
      console.warn(`${provider} OAuth not configured - missing environment variables`);
      return res.redirect(`${FRONTEND_URL}/login?error=${provider}_not_configured&message=${encodeURIComponent(`${provider.charAt(0).toUpperCase() + provider.slice(1)} OAuth is not configured on this server`)}`);
    }
    next();
  };
}

// GitHub OAuth
router.get('/github', requireOAuth('github'), passport.authenticate('github', { 
  scope: ['user:email'],
  session: false 
}));

router.get('/github/callback', requireOAuth('github'), (req, res, next) => {
  passport.authenticate('github', { session: false }, (err, user, info) => {
    if (err) {
      console.error('GitHub OAuth error:', err);
      return res.redirect(`${FRONTEND_URL}/login?error=github_failed&message=${encodeURIComponent(err.message || 'OAuth error')}`);
    }
    if (!user) {
      console.error('GitHub OAuth: No user returned', info);
      return res.redirect(`${FRONTEND_URL}/login?error=github_failed`);
    }
    const token = generateToken(user);
    res.redirect(`${FRONTEND_URL}/auth/callback?token=${token}`);
  })(req, res, next);
});

// Discord OAuth
router.get('/discord', requireOAuth('discord'), passport.authenticate('discord', { 
  scope: ['identify', 'email'],
  session: false 
}));

router.get('/discord/callback', requireOAuth('discord'), (req, res, next) => {
  passport.authenticate('discord', { session: false }, (err, user, info) => {
    if (err) {
      console.error('Discord OAuth error:', err);
      return res.redirect(`${FRONTEND_URL}/login?error=discord_failed&message=${encodeURIComponent(err.message || 'OAuth error')}`);
    }
    if (!user) {
      console.error('Discord OAuth: No user returned', info);
      return res.redirect(`${FRONTEND_URL}/login?error=discord_failed`);
    }
    const token = generateToken(user);
    res.redirect(`${FRONTEND_URL}/auth/callback?token=${token}`);
  })(req, res, next);
});

// Google OAuth
router.get('/google', requireOAuth('google'), passport.authenticate('google', { 
  scope: ['profile', 'email'],
  session: false 
}));

router.get('/google/callback', requireOAuth('google'), (req, res, next) => {
  passport.authenticate('google', { session: false }, (err, user, info) => {
    if (err) {
      console.error('Google OAuth error:', err);
      return res.redirect(`${FRONTEND_URL}/login?error=google_failed&message=${encodeURIComponent(err.message || 'OAuth error')}`);
    }
    if (!user) {
      console.error('Google OAuth: No user returned', info);
      return res.redirect(`${FRONTEND_URL}/login?error=google_failed`);
    }
    const token = generateToken(user);
    res.redirect(`${FRONTEND_URL}/auth/callback?token=${token}`);
  })(req, res, next);
});

// ============ Team Routes ============

/**
 * POST /api/auth/teams
 * Create a new team
 */
router.post('/teams', authenticateToken, async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name || name.length < 2) {
      return res.status(400).json({ error: 'Team name must be at least 2 characters' });
    }

    const team = await authDb.createTeam(name, req.user.userId, description);

    res.status(201).json({
      success: true,
      team: {
        id: team.id,
        name: team.name,
        slug: team.slug,
        description: team.description,
        role: 'admin'
      }
    });

  } catch (error) {
    console.error('Create team error:', error);
    res.status(500).json({ error: 'Failed to create team' });
  }
});

/**
 * GET /api/auth/teams/:teamId
 * Get team details with members
 */
router.get('/teams/:teamId', authenticateToken, async (req, res) => {
  try {
    const { teamId } = req.params;

    // Check membership
    const membership = await authDb.isTeamMember(teamId, req.user.userId);
    if (!membership) {
      return res.status(403).json({ error: 'Not a member of this team' });
    }

    const team = await authDb.getTeamById(teamId);
    const members = await authDb.getTeamMembers(teamId);

    res.json({
      success: true,
      team: {
        id: team.id,
        name: team.name,
        slug: team.slug,
        description: team.description,
        avatarUrl: team.avatar_url,
        createdAt: team.created_at,
        yourRole: membership.role
      },
      members: members.map(m => ({
        id: m.id,
        displayName: m.display_name,
        email: m.email,
        avatarUrl: m.avatar_url,
        role: m.role,
        joinedAt: m.joined_at
      }))
    });

  } catch (error) {
    console.error('Get team error:', error);
    res.status(500).json({ error: 'Failed to get team' });
  }
});

/**
 * POST /api/auth/teams/:teamId/invite
 * Invite user to team by email
 */
router.post('/teams/:teamId/invite', authenticateToken, async (req, res) => {
  try {
    const { teamId } = req.params;
    const { email, role = 'member' } = req.body;

    // Check if requester is admin
    const membership = await authDb.isTeamMember(teamId, req.user.userId);
    if (!membership || membership.role !== 'admin') {
      return res.status(403).json({ error: 'Only admins can invite members' });
    }

    // Find user by email
    const invitee = await authDb.findUserByEmail(email);
    if (!invitee) {
      return res.status(404).json({ error: 'User not found with that email' });
    }

    // Add to team
    await authDb.addTeamMember(teamId, invitee.id, role);

    res.json({
      success: true,
      message: `${invitee.display_name} added to team`
    });

  } catch (error) {
    console.error('Invite error:', error);
    res.status(500).json({ error: 'Failed to invite user' });
  }
});

/**
 * DELETE /api/auth/teams/:teamId/members/:userId
 * Remove member from team
 */
router.delete('/teams/:teamId/members/:userId', authenticateToken, async (req, res) => {
  try {
    const { teamId, userId } = req.params;

    // Check if requester is admin or removing self
    const membership = await authDb.isTeamMember(teamId, req.user.userId);
    const isSelf = parseInt(userId) === req.user.userId;
    
    if (!membership || (membership.role !== 'admin' && !isSelf)) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    await authDb.removeTeamMember(teamId, parseInt(userId));

    res.json({ success: true, message: 'Member removed' });

  } catch (error) {
    console.error('Remove member error:', error);
    res.status(500).json({ error: 'Failed to remove member' });
  }
});

/**
 * PUT /api/auth/profile
 * Update user profile
 */
router.put('/profile', authenticateToken, async (req, res) => {
  try {
    const { displayName, avatarUrl } = req.body;

    const updated = await authDb.updateUserProfile(req.user.userId, {
      displayName,
      avatarUrl
    });

    res.json({
      success: true,
      user: {
        id: updated.id,
        email: updated.email,
        displayName: updated.display_name,
        avatarUrl: updated.avatar_url
      }
    });

  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

module.exports = { router, authenticateToken };
