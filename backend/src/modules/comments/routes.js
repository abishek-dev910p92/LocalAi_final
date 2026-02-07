import express from 'express';
import { body, validationResult } from 'express-validator';
import { pool } from '../../config/db.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { uuid } from '../../utils/uuid.js';

const router = express.Router({ mergeParams: true });

router.get('/', async (req, res) => {
  const { id: incidentId } = req.params;
  const page = Number.parseInt(req.query.page || '1', 10);
  const limit = Number.parseInt(req.query.limit || '10', 10);
  const safePage = Number.isNaN(page) || page < 1 ? 1 : page;
  const safeLimit = Number.isNaN(limit) || limit < 1 || limit > 100 ? 10 : limit;
  const offset = (safePage - 1) * safeLimit;
  try {
    const [items] = await pool.query(
      'SELECT c.id, c.text, c.created_at, c.user_id, u.name as author_name FROM comments c LEFT JOIN users u ON c.user_id = u.id WHERE c.incident_id = ? ORDER BY c.created_at DESC LIMIT ? OFFSET ?',
      [incidentId, safeLimit, offset]
    );
    const [countRows] = await pool.query(
      'SELECT COUNT(*) as count FROM comments WHERE incident_id = ?',
      [incidentId]
    );
    const total = countRows[0]?.count || 0;
    return res.json({
      items,
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit)
    });
  } catch (err) {
    console.error('Error fetching comments', {
      incidentId,
      error: err?.message || err
    });
    return res.status(500).json({ message: 'Failed to fetch comments' });
  }
});

router.post(
  '/',
  authenticate,
  body('text').isLength({ min: 1, max: 500 }),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const { id: incidentId } = req.params;
    const id = uuid();
    const rawText = req.body.text;
    const text = String(rawText || '').trim();
    if (!text) {
      return res.status(400).json({ message: 'Comment text is required' });
    }
    try {
      const [incident] = await pool.query('SELECT id FROM incidents WHERE id = ?', [incidentId]);
      if (!incident.length) return res.status(404).json({ message: 'Incident not found' });
      await pool.query(
        'INSERT INTO comments (id, incident_id, user_id, text, created_at) VALUES (?, ?, ?, ?, NOW())',
        [id, incidentId, req.user.sub, text]
      );
      const [rows] = await pool.query(
        'SELECT c.id, c.text, c.created_at, c.user_id, u.name as author_name FROM comments c LEFT JOIN users u ON c.user_id = u.id WHERE c.id = ?',
        [id]
      );
      return res.status(201).json(rows[0]);
    } catch (err) {
      console.error('Error adding comment', {
        incidentId,
        userId: req.user?.sub,
        error: err?.message || err
      });
      return res.status(500).json({ message: 'Failed to add comment' });
    }
  }
);

router.put(
  '/:commentId',
  authenticate,
  body('text').isLength({ min: 1, max: 500 }),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const { id: incidentId, commentId } = req.params;
    const rawText = req.body.text;
    const text = String(rawText || '').trim();
    if (!text) {
      return res.status(400).json({ message: 'Comment text is required' });
    }
    try {
      const [rows] = await pool.query(
        'SELECT id, user_id FROM comments WHERE id = ? AND incident_id = ?',
        [commentId, incidentId]
      );
      if (!rows.length) return res.status(404).json({ message: 'Comment not found' });
      if (rows[0].user_id !== req.user.sub) {
        return res.status(403).json({ message: 'Forbidden' });
      }
      await pool.query('UPDATE comments SET text = ? WHERE id = ?', [text, commentId]);
      const [updated] = await pool.query(
        'SELECT c.id, c.text, c.created_at, c.user_id, u.name as author_name FROM comments c LEFT JOIN users u ON c.user_id = u.id WHERE c.id = ?',
        [commentId]
      );
      return res.json(updated[0]);
    } catch (err) {
      console.error('Error updating comment', {
        incidentId,
        commentId,
        userId: req.user?.sub,
        error: err?.message || err
      });
      return res.status(500).json({ message: 'Failed to update comment' });
    }
  }
);

router.delete('/:commentId', authenticate, async (req, res) => {
  const { id: incidentId, commentId } = req.params;
  try {
    const [rows] = await pool.query(
      'SELECT id, user_id FROM comments WHERE id = ? AND incident_id = ?',
      [commentId, incidentId]
    );
    if (!rows.length) return res.status(404).json({ message: 'Comment not found' });
    if (rows[0].user_id !== req.user.sub) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    await pool.query('DELETE FROM comments WHERE id = ?', [commentId]);
    return res.json({ success: true });
  } catch (err) {
    console.error('Error deleting comment', {
      incidentId,
      commentId,
      userId: req.user?.sub,
      error: err?.message || err
    });
    return res.status(500).json({ message: 'Failed to delete comment' });
  }
});

export default router;
