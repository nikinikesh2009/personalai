/**
 * Pinned Notes API Routes
 * CRUD operations for sticky notes / pinned notes feature
 */

const express = require('express');
const router = express.Router();
const { pool } = require('../db/init');
const { requireAuth } = require('../db/auth');

// Apply auth middleware to all routes
router.use(requireAuth);

/**
 * GET /api/notes
 * Get all pinned notes for the user
 */
router.get('/', async (req, res) => {
  try {
    const userId = req.user.id;
    
    const result = await pool.query(
      `SELECT * FROM pinned_notes 
       WHERE user_id = $1 
       ORDER BY is_pinned DESC, updated_at DESC`,
      [userId]
    );
    
    res.json({
      success: true,
      notes: result.rows.map(formatNote)
    });
  } catch (error) {
    console.error('Error getting notes:', error);
    res.status(500).json({ success: false, error: 'Failed to get notes' });
  }
});

/**
 * GET /api/notes/pinned
 * Get only pinned notes
 */
router.get('/pinned', async (req, res) => {
  try {
    const userId = req.user.id;
    
    const result = await pool.query(
      `SELECT * FROM pinned_notes 
       WHERE user_id = $1 AND is_pinned = true
       ORDER BY updated_at DESC`,
      [userId]
    );
    
    res.json({
      success: true,
      notes: result.rows.map(formatNote)
    });
  } catch (error) {
    console.error('Error getting pinned notes:', error);
    res.status(500).json({ success: false, error: 'Failed to get pinned notes' });
  }
});

/**
 * POST /api/notes
 * Create a new note
 */
router.post('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const { title, content, color, isPinned } = req.body;
    
    if (!content && !title) {
      return res.status(400).json({ success: false, error: 'Content or title required' });
    }
    
    const result = await pool.query(
      `INSERT INTO pinned_notes (user_id, title, content, color, is_pinned)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [userId, title || '', content || '', color || '#FFE066', isPinned || false]
    );
    
    res.json({
      success: true,
      note: formatNote(result.rows[0])
    });
  } catch (error) {
    console.error('Error creating note:', error);
    res.status(500).json({ success: false, error: 'Failed to create note' });
  }
});

/**
 * PUT /api/notes/:id
 * Update an existing note
 */
router.put('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    const noteId = parseInt(req.params.id);
    const { title, content, color, isPinned } = req.body;
    
    const result = await pool.query(
      `UPDATE pinned_notes 
       SET title = COALESCE($1, title),
           content = COALESCE($2, content),
           color = COALESCE($3, color),
           is_pinned = COALESCE($4, is_pinned),
           updated_at = NOW()
       WHERE id = $5 AND user_id = $6
       RETURNING *`,
      [title, content, color, isPinned, noteId, userId]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Note not found' });
    }
    
    res.json({
      success: true,
      note: formatNote(result.rows[0])
    });
  } catch (error) {
    console.error('Error updating note:', error);
    res.status(500).json({ success: false, error: 'Failed to update note' });
  }
});

/**
 * PUT /api/notes/:id/pin
 * Toggle pin status
 */
router.put('/:id/pin', async (req, res) => {
  try {
    const userId = req.user.id;
    const noteId = parseInt(req.params.id);
    
    const result = await pool.query(
      `UPDATE pinned_notes 
       SET is_pinned = NOT is_pinned, updated_at = NOW()
       WHERE id = $1 AND user_id = $2
       RETURNING *`,
      [noteId, userId]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Note not found' });
    }
    
    res.json({
      success: true,
      note: formatNote(result.rows[0])
    });
  } catch (error) {
    console.error('Error toggling pin:', error);
    res.status(500).json({ success: false, error: 'Failed to toggle pin' });
  }
});

/**
 * DELETE /api/notes/:id
 * Delete a note
 */
router.delete('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    const noteId = parseInt(req.params.id);
    
    await pool.query(
      'DELETE FROM pinned_notes WHERE id = $1 AND user_id = $2',
      [noteId, userId]
    );
    
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting note:', error);
    res.status(500).json({ success: false, error: 'Failed to delete note' });
  }
});

/**
 * Format note for API response
 */
function formatNote(row) {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    color: row.color,
    isPinned: row.is_pinned,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

module.exports = router;
