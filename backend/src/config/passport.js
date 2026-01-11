/**
 * Passport OAuth Configuration
 * Sets up GitHub, Discord, and Google authentication strategies
 */

const passport = require('passport');
const GitHubStrategy = require('passport-github2').Strategy;
const DiscordStrategy = require('passport-discord').Strategy;
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const { authDb } = require('../db/auth');

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3001';

function configurePassport() {
  // GitHub Strategy
  if (process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET) {
    passport.use(new GitHubStrategy({
      clientID: process.env.GITHUB_CLIENT_ID,
      clientSecret: process.env.GITHUB_CLIENT_SECRET,
      callbackURL: `${BACKEND_URL}/api/auth/github/callback`,
      scope: ['user:email']
    }, async (accessToken, refreshToken, profile, done) => {
      try {
        const { user } = await authDb.findOrCreateOAuthUser('github', profile);
        done(null, user);
      } catch (error) {
        done(error, null);
      }
    }));
    console.log('✅ GitHub OAuth configured');
  } else {
    console.log('⚠️ GitHub OAuth not configured (missing GITHUB_CLIENT_ID/SECRET)');
  }

  // Discord Strategy
  if (process.env.DISCORD_CLIENT_ID && process.env.DISCORD_CLIENT_SECRET) {
    passport.use(new DiscordStrategy({
      clientID: process.env.DISCORD_CLIENT_ID,
      clientSecret: process.env.DISCORD_CLIENT_SECRET,
      callbackURL: `${BACKEND_URL}/api/auth/discord/callback`,
      scope: ['identify', 'email']
    }, async (accessToken, refreshToken, profile, done) => {
      try {
        // Normalize Discord profile
        const normalizedProfile = {
          id: profile.id,
          displayName: profile.username,
          username: profile.username,
          email: profile.email,
          emails: profile.email ? [{ value: profile.email }] : [],
          photos: profile.avatar 
            ? [{ value: `https://cdn.discordapp.com/avatars/${profile.id}/${profile.avatar}.png` }]
            : []
        };
        const { user } = await authDb.findOrCreateOAuthUser('discord', normalizedProfile);
        done(null, user);
      } catch (error) {
        done(error, null);
      }
    }));
    console.log('✅ Discord OAuth configured');
  } else {
    console.log('⚠️ Discord OAuth not configured (missing DISCORD_CLIENT_ID/SECRET)');
  }

  // Google Strategy
  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    passport.use(new GoogleStrategy({
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: `${BACKEND_URL}/api/auth/google/callback`
    }, async (accessToken, refreshToken, profile, done) => {
      try {
        const { user } = await authDb.findOrCreateOAuthUser('google', profile);
        done(null, user);
      } catch (error) {
        done(error, null);
      }
    }));
    console.log('✅ Google OAuth configured');
  } else {
    console.log('⚠️ Google OAuth not configured (missing GOOGLE_CLIENT_ID/SECRET)');
  }

  // Serialize user for session (not used with JWT, but required by passport)
  passport.serializeUser((user, done) => {
    done(null, user.id);
  });

  passport.deserializeUser(async (id, done) => {
    try {
      const user = await authDb.findUserById(id);
      done(null, user);
    } catch (error) {
      done(error, null);
    }
  });
}

module.exports = { configurePassport };
