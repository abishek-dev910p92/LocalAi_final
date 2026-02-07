import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { pool } from '../../config/db.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { uuid } from '../../utils/uuid.js';

const router = express.Router({ mergeParams: true });

const uploadDir = path.resolve(process.cwd(), 'backend', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }
});

router.get('/', async (req, res) => {
  const { id: incidentId } = req.params;
  try {
    const [rows] = await pool.query('SELECT id FROM incidents WHERE id = ?', [incidentId]);
    if (!rows.length) return res.status(404).json({ message: 'Incident not found' });
    const [items] = await pool.query(
      'SELECT id, type, path, created_at FROM media WHERE incident_id = ? ORDER BY created_at DESC',
      [incidentId]
    );
    return res.json({ items });
  } catch {
    return res.status(500).json({ message: 'Failed to fetch media' });
  }
});

router.post('/', upload.array('media', 6), async (req, res) => {
  const { id: incidentId } = req.params;
  try {
    const [rows] = await pool.query('SELECT id FROM incidents WHERE id = ?', [incidentId]);
    if (!rows.length) return res.status(404).json({ message: 'Incident not found' });
    const results = [];
    for (const file of req.files || []) {
      const id = uuid();
      const type = (file.mimetype || '').split('/')[0]; // image, video, audio
      const relPath = path.relative(path.resolve(process.cwd(), 'backend'), path.join(uploadDir, file.filename));
      await pool.query(
        'INSERT INTO media (id, incident_id, type, path, created_at) VALUES (?, ?, ?, ?, NOW())',
        [id, incidentId, type, relPath]
      );
      results.push({ id, type, path: relPath });
    }
    return res.status(201).json({ uploaded: results });
  } catch {
    return res.status(500).json({ message: 'Failed to upload media' });
  }
});

export default router;
