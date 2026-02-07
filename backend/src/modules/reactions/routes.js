import express from 'express';
import { body, validationResult } from 'express-validator';
import { pool } from '../../config/db.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { uuid } from '../../utils/uuid.js';

const router = express.Router({ mergeParams: true });

router.get('/', authenticate, async (req, res) => {
  const { id: incidentId } = req.params;
  const type = (req.query.type || 'like').toString();
  try {
    const [countRows] = await pool.query(
      'SELECT COUNT(*) as count FROM reactions WHERE incident_id = ? AND type = ?',
      [incidentId, type]
    );
    const total = countRows[0]?.count || 0;
    const [userRows] = await pool.query(
      'SELECT id FROM reactions WHERE incident_id = ? AND type = ? AND user_id = ? LIMIT 1',
      [incidentId, type, req.user.sub]
    );
    return res.json({
      type,
      count: total,
      userHasReacted: !!userRows.length
    });
  } catch {
    return res.status(500).json({ message: 'Failed to fetch reactions' });
  }
});

router.post(
  '/',
  authenticate,
  body('type').isIn(['like', 'report']),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const { id: incidentId } = req.params;
    const type = req.body.type;
    try {
      const [incident] = await pool.query('SELECT id FROM incidents WHERE id = ?', [incidentId]);
      if (!incident.length) return res.status(404).json({ message: 'Incident not found' });
      if (type === 'like') {
        const [existing] = await pool.query(
          'SELECT id FROM reactions WHERE incident_id = ? AND type = ? AND user_id = ? LIMIT 1',
          [incidentId, type, req.user.sub]
        );
        if (existing.length) {
          await pool.query('DELETE FROM reactions WHERE id = ?', [existing[0].id]);
        } else {
          const id = uuid();
          await pool.query(
            'INSERT INTO reactions (id, incident_id, user_id, type, created_at) VALUES (?, ?, ?, ?, NOW())',
            [id, incidentId, req.user.sub, type]
          );
        }
        const [countRows] = await pool.query(
          'SELECT COUNT(*) as count FROM reactions WHERE incident_id = ? AND type = ?',
          [incidentId, type]
        );
        const total = countRows[0]?.count || 0;
        const [userRows] = await pool.query(
          'SELECT id FROM reactions WHERE incident_id = ? AND type = ? AND user_id = ? LIMIT 1',
          [incidentId, type, req.user.sub]
        );
        return res.json({
          type,
          count: total,
          userHasReacted: !!userRows.length
        });
      }
      const id = uuid();
      await pool.query(
        'INSERT INTO reactions (id, incident_id, user_id, type, created_at) VALUES (?, ?, ?, ?, NOW())',
        [id, incidentId, req.user.sub, type]
      );
      return res.status(201).json({ id, incident_id: incidentId, user_id: req.user.sub, type });
    } catch {
      return res.status(500).json({ message: 'Failed to add reaction' });
    }
  }
);

export default router;
