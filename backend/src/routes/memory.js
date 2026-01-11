const express = require('express');
const router = express.Router();
const memoryStore = require('../services/memoryStore');
const { authenticateToken } = require('./auth');

/**
 * GET /api/memory/categories
 * Get all categories user has interacted with
 */
router.get('/categories', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const categories = await memoryStore.getUserCategories(userId);
    
    res.json({
      success: true,
      categories
    });

  } catch (error) {
    console.error('Categories error:', error);
    res.status(500).json({
      error: 'Failed to fetch categories',
      categories: []
    });
  }
});

/**
 * GET /api/memory/recent
 * Get recent memories
 */
router.get('/recent', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { category, limit = 10 } = req.query;
    const memories = await memoryStore.getRecentMemories(userId, category, parseInt(limit));
    
    res.json({
      success: true,
      memories
    });

  } catch (error) {
    console.error('Recent memories error:', error);
    res.status(500).json({
      error: 'Failed to fetch memories',
      memories: []
    });
  }
});

/**
 * GET /api/memory/patterns
 * Get detected patterns for a category
 */
router.get('/patterns', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { category } = req.query;
    
    if (!category) {
      return res.status(400).json({
        error: 'Category is required'
      });
    }
    
    const patterns = await memoryStore.detectPatterns(userId, category);
    
    res.json({
      success: true,
      patterns
    });

  } catch (error) {
    console.error('Patterns error:', error);
    res.status(500).json({
      error: 'Failed to fetch patterns',
      patterns: null
    });
  }
});

/**
 * GET /api/memory/summary
 * Get full memory summary for a category
 */
router.get('/summary', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { category } = req.query;
    
    if (!category) {
      return res.status(400).json({
        error: 'Category is required'
      });
    }
    
    const summary = await memoryStore.getMemorySummary(userId, category);
    
    res.json({
      success: true,
      summary
    });

  } catch (error) {
    console.error('Summary error:', error);
    res.status(500).json({
      error: 'Failed to fetch summary',
      summary: null
    });
  }
});

module.exports = router;
