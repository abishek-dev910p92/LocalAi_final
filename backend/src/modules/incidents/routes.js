import express from 'express';
import { body, query, validationResult } from 'express-validator';
import { pool } from '../../config/db.js';
import { uuid } from '../../utils/uuid.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { config } from '../../config/env.js';
import path from 'path';
import fs from 'fs';

const router = express.Router();

const LOCATION_PREFIX = 'location__';
const CATEGORY_PREFIX = 'category__';
const LOCATION_TABLE = 'locations';
const CATEGORY_TABLE = 'categories';

let cachedReferenceColumns = null;

function isSafeIdentifier(value) {
  return typeof value === 'string' && /^[A-Za-z0-9_]+$/.test(value);
}

async function getReferenceColumns() {
  if (cachedReferenceColumns) return cachedReferenceColumns;
  const schema = config?.db?.database;
  if (!schema) {
    cachedReferenceColumns = {
      schema: null,
      location: { table: LOCATION_TABLE, ok: false, columns: [] },
      category: { table: CATEGORY_TABLE, ok: false, columns: [] }
    };
    return cachedReferenceColumns;
  }

  const baseSql =
    'SELECT COLUMN_NAME as name FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? ORDER BY ORDINAL_POSITION ASC';

  const out = {
    schema,
    location: { table: LOCATION_TABLE, ok: false, columns: [] },
    category: { table: CATEGORY_TABLE, ok: false, columns: [] }
  };

  try {
    const [rows] = await pool.query(baseSql, [schema, LOCATION_TABLE]);
    out.location.columns = (rows || [])
      .map((r) => r?.name)
      .filter((n) => isSafeIdentifier(n));
    out.location.ok = out.location.columns.length > 0;
  } catch {
    out.location.ok = false;
    out.location.columns = [];
  }

  try {
    const [rows] = await pool.query(baseSql, [schema, CATEGORY_TABLE]);
    out.category.columns = (rows || [])
      .map((r) => r?.name)
      .filter((n) => isSafeIdentifier(n));
    out.category.ok = out.category.columns.length > 0;
  } catch {
    out.category.ok = false;
    out.category.columns = [];
  }

  cachedReferenceColumns = out;
  return cachedReferenceColumns;
}

function buildPrefixedSelect(alias, columns, prefix) {
  const safeCols = (columns || []).filter((c) => isSafeIdentifier(c));
  return safeCols.map((c) => `${alias}.\`${c}\` AS \`${prefix}${c}\``).join(', ');
}

function isAllNullish(obj) {
  if (!obj) return true;
  const values = Object.values(obj);
  if (!values.length) return true;
  return values.every((v) => v === null || v === undefined);
}

export function enrichIncidentRow(row) {
  if (!row) return row;
  const incidentRow = {};
  const location = {};
  const category = {};

  for (const [key, value] of Object.entries(row)) {
    if (key.startsWith(LOCATION_PREFIX)) {
      location[key.slice(LOCATION_PREFIX.length)] = value;
    } else if (key.startsWith(CATEGORY_PREFIX)) {
      category[key.slice(CATEGORY_PREFIX.length)] = value;
    } else {
      incidentRow[key] = value;
    }
  }

  const incident = serializeIncident(incidentRow);
  const resolvedLocation = isAllNullish(location) ? null : location;
  const resolvedCategory = isAllNullish(category) ? null : category;

  const resolutionErrors = [];
  if (incident?.location_id && !resolvedLocation) {
    resolutionErrors.push({
      type: 'location',
      id: incident.location_id,
      message: 'Location not found'
    });
  }
  if (incident?.category_id && !resolvedCategory) {
    resolutionErrors.push({
      type: 'category',
      id: incident.category_id,
      message: 'Category not found'
    });
  }

  const out = {
    ...incident,
    location: resolvedLocation,
    category: resolvedCategory
  };

  if (resolutionErrors.length) out.resolution_errors = resolutionErrors;
  return out;
}

async function validateCategoryAndLocationIds({
  categoryId,
  locationId,
  validateCategory = true,
  validateLocation = true,
  locationHint = 'body',
  categoryHint = 'body'
}) {
  const meta = await getReferenceColumns();
  const errs = [];
  if (!meta.location.ok || !meta.category.ok) return errs;

  const safeCategoryId = validateCategory ? categoryId : null;
  const safeLocationId = validateLocation ? locationId : null;

  const [rows] = await pool.query(
    `SELECT
      (SELECT COUNT(*) FROM \`${CATEGORY_TABLE}\` WHERE id = ?) AS category_count,
      (SELECT COUNT(*) FROM \`${LOCATION_TABLE}\` WHERE id = ?) AS location_count`,
    [safeCategoryId, safeLocationId]
  );

  const categoryCount = Number(rows?.[0]?.category_count || 0);
  const locationCount = Number(rows?.[0]?.location_count || 0);

  if (validateCategory && categoryCount < 1) {
    errs.push({ type: 'field', msg: 'Category not found', path: 'category_id', location: categoryHint });
  }
  if (validateLocation && locationCount < 1) {
    errs.push({ type: 'field', msg: 'Location not found', path: 'location_id', location: locationHint });
  }

  return errs;
}

async function fetchIncidentWithReferencesById(id) {
  const meta = await getReferenceColumns();
  const selectParts = [];
  if (meta.location.ok && meta.location.columns.length) {
    selectParts.push(buildPrefixedSelect('l', meta.location.columns, LOCATION_PREFIX));
  }
  if (meta.category.ok && meta.category.columns.length) {
    selectParts.push(buildPrefixedSelect('c', meta.category.columns, CATEGORY_PREFIX));
  }
  const extraSelect = selectParts.length ? `, ${selectParts.join(', ')}` : '';

  const locationJoin = meta.location.ok ? `LEFT JOIN \`${LOCATION_TABLE}\` l ON i.location_id = l.id` : '';
  const categoryJoin = meta.category.ok ? `LEFT JOIN \`${CATEGORY_TABLE}\` c ON i.category_id = c.id` : '';

  const [rows] = await pool.query(
    `SELECT i.*, u.name as author_name, u.email as author_email${extraSelect}
     FROM incidents i
     LEFT JOIN users u ON i.user_id = u.id
     ${locationJoin}
     ${categoryJoin}
     WHERE i.id = ?
     LIMIT 1`,
    [id]
  );

  if (!rows?.length) return null;
  return enrichIncidentRow(rows[0]);
}

function sanitizeFilePathValue(value) {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const lowered = trimmed.toLowerCase();
  if (lowered === 'null' || lowered === 'undefined') return null;
  if (trimmed.length > 1024) return null;
  if (trimmed.includes('\0')) return null;
  return trimmed;
}

export function serializeIncident(row) {
  if (!row) return row;
  const obj = { ...row };
  if (obj.audio_path !== undefined && obj.audio_path !== null) {
    obj.audio_path = String(obj.audio_path);
  }
  if (obj.cover_image_path !== undefined && obj.cover_image_path !== null) {
    obj.cover_image_path = String(obj.cover_image_path);
  }
  if (obj.video_path !== undefined && obj.video_path !== null) {
    obj.video_path = String(obj.video_path);
  }
  if (obj.incedent_file !== undefined && obj.incedent_file !== null) {
    obj.incedent_file = String(obj.incedent_file);
  }
  return obj;
}

router.post(
  '/',
  authenticate,
  body('title').isLength({ min: 3 }),
  body('description').isLength({ min: 3 }),
  body('category_id').isString(),
  body('location_id').isString(),
   body('audio_path').optional({ nullable: true }).isString(),
   body('cover_image_path').optional({ nullable: true }).isString(),
  body('video_path').optional({ nullable: true }).isString(),
   body('incedent_file').optional({ nullable: true }).isString(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const id = uuid();
    const {
      title,
      description,
      category_id,
      location_id,
      audio_path,
      cover_image_path,
      video_path,
      incedent_file
    } = req.body;
    const audioPathValue = sanitizeFilePathValue(audio_path);
    const coverImagePathValue = sanitizeFilePathValue(cover_image_path);
    const videoPathValue = sanitizeFilePathValue(video_path);
    const incidentFileValue = sanitizeFilePathValue(incedent_file);
    try {
      const refErrors = await validateCategoryAndLocationIds({
        categoryId: category_id,
        locationId: location_id,
        validateCategory: true,
        validateLocation: true,
        categoryHint: 'body',
        locationHint: 'body'
      });
      if (refErrors.length) return res.status(400).json({ errors: refErrors });

      await pool.query(
        'INSERT INTO incidents (id, user_id, category_id, location_id, title, description, audio_path, cover_image_path, video_path, incedent_file, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())',
        [
          id,
          req.user.sub,
          category_id,
          location_id,
          title,
          description,
          audioPathValue,
          coverImagePathValue,
          videoPathValue,
          incidentFileValue
        ]
      );
      const incident = await fetchIncidentWithReferencesById(id);
      req.app.get('io')?.emit('incident_created', incident);
      return res.status(201).json(incident);
    } catch {
      return res.status(500).json({ message: 'Failed to create incident' });
    }
  }
);

router.get(
  '/',
  query('category_id').optional().isString(),
  query('location_id').optional().isString(),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  async (req, res) => {
    const { category_id, location_id } = req.query;
    const page = parseInt(req.query.page || '1', 10);
    const limit = parseInt(req.query.limit || '10', 10);
    const offset = (page - 1) * limit;
    const where = [];
    const params = [];
    if (category_id) {
      where.push('i.category_id = ?');
      params.push(category_id);
    }
    if (location_id) {
      where.push('i.location_id = ?');
      params.push(location_id);
    }
    const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';
    try {
      const meta = await getReferenceColumns();
      const selectParts = [];
      if (meta.location.ok && meta.location.columns.length) {
        selectParts.push(buildPrefixedSelect('l', meta.location.columns, LOCATION_PREFIX));
      }
      if (meta.category.ok && meta.category.columns.length) {
        selectParts.push(buildPrefixedSelect('c', meta.category.columns, CATEGORY_PREFIX));
      }
      const extraSelect = selectParts.length ? `, ${selectParts.join(', ')}` : '';

      const locationJoin = meta.location.ok ? `LEFT JOIN \`${LOCATION_TABLE}\` l ON i.location_id = l.id` : '';
      const categoryJoin = meta.category.ok ? `LEFT JOIN \`${CATEGORY_TABLE}\` c ON i.category_id = c.id` : '';

      const [items] = await pool.query(
        `SELECT i.*, u.name as author_name, u.email as author_email${extraSelect}
         FROM incidents i
         LEFT JOIN users u ON i.user_id = u.id
         ${locationJoin}
         ${categoryJoin}
         ${whereClause}
         ORDER BY i.created_at DESC
         LIMIT ? OFFSET ?`,
        [...params, limit, offset]
      );
      const [countRows] = await pool.query(
        `SELECT COUNT(*) as count FROM incidents i ${whereClause}`,
        params
      );
      const total = countRows[0].count;
      const serializedItems = items.map((row) => enrichIncidentRow(row));
      return res.json({
        items: serializedItems,
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      });
    } catch {
      return res.status(500).json({ message: 'Failed to fetch incidents' });
    }
  }
);

router.get('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const incident = await fetchIncidentWithReferencesById(id);
    if (!incident) return res.status(404).json({ message: 'Incident not found' });
    return res.json(incident);
  } catch {
    return res.status(500).json({ message: 'Failed to fetch incident' });
  }
});

router.put(
  '/:id',
  body('title').optional().isLength({ min: 3 }),
  body('description').optional().isLength({ min: 3 }),
  body('category_id').optional().isString(),
  body('location_id').optional().isString(),
  body('audio_path').optional({ nullable: true }).isString(),
  body('cover_image_path').optional({ nullable: true }).isString(),
  body('video_path').optional({ nullable: true }).isString(),
  body('incedent_file').optional({ nullable: true }).isString(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const { id } = req.params;
    try {
      const [rows] = await pool.query('SELECT user_id, category_id, location_id FROM incidents WHERE id = ?', [id]);
      if (!rows.length) return res.status(404).json({ message: 'Incident not found' });

      if (req.body.category_id !== undefined || req.body.location_id !== undefined) {
        const refErrors = await validateCategoryAndLocationIds({
          categoryId: req.body.category_id,
          locationId: req.body.location_id,
          validateCategory: req.body.category_id !== undefined,
          validateLocation: req.body.location_id !== undefined,
          categoryHint: 'body',
          locationHint: 'body'
        });
        if (refErrors.length) return res.status(400).json({ errors: refErrors });
      }

      const fields = [];
      const params = [];
      ['title', 'description', 'category_id', 'location_id'].forEach((k) => {
        if (req.body[k] !== undefined) {
          fields.push(`${k} = ?`);
          params.push(req.body[k]);
        }
      });
      if (req.body.audio_path !== undefined) {
        fields.push('audio_path = ?');
        params.push(sanitizeFilePathValue(req.body.audio_path));
      }
      if (req.body.cover_image_path !== undefined) {
        fields.push('cover_image_path = ?');
        params.push(sanitizeFilePathValue(req.body.cover_image_path));
      }
      if (req.body.video_path !== undefined) {
        fields.push('video_path = ?');
        params.push(sanitizeFilePathValue(req.body.video_path));
      }
      if (req.body.incedent_file !== undefined) {
        fields.push('incedent_file = ?');
        params.push(sanitizeFilePathValue(req.body.incedent_file));
      }
      if (!fields.length) return res.status(400).json({ message: 'No fields to update' });
      params.push(id);
      await pool.query(`UPDATE incidents SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ?`, params);
      const incident = await fetchIncidentWithReferencesById(id);
      return res.json(incident);
    } catch {
      return res.status(500).json({ message: 'Failed to update incident' });
    }
});

router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const [rows] = await pool.query('SELECT id FROM incidents WHERE id = ?', [id]);
    if (!rows.length) return res.status(404).json({ message: 'Incident not found' });
    await pool.query('DELETE FROM incidents WHERE id = ?', [id]);
    return res.json({ success: true });
  } catch {
    return res.status(500).json({ message: 'Failed to delete incident' });
  }
});

router.get('/:id/image', async (req, res) => {
  const { id } = req.params;
  try {
    const [rows] = await pool.query(
      'SELECT cover_image_path FROM incidents WHERE id = ?',
      [id]
    );
    if (!rows.length) return res.status(404).json({ message: 'Incident not found' });
    const raw = rows[0]?.cover_image_path;
    if (!raw || typeof raw !== 'string' || !raw.trim()) {
      return res.status(404).json({ message: 'Cover image not set' });
    }
    const cleaned = String(raw).trim().replace(/^\s+|\s+$/g, '');
    const normalized = cleaned
      .replace(/^HTTPS:\/\//, 'https://')
      .replace(/^HTTP:\/\//, 'http://')
      .replace(/\\/g, '/');
    if (normalized.startsWith('http://') || normalized.startsWith('https://')) {
      res.setHeader('Cache-Control', 'public, max-age=60');
      return res.redirect(normalized);
    }
    const uploadsDir = path.resolve(process.cwd(), 'backend', 'uploads');
    const rel = normalized.replace(/^\/+/, '');
    const abs = path.resolve(process.cwd(), 'backend', rel);
    const isUnderUploads = abs.startsWith(uploadsDir + path.sep) || abs === uploadsDir;
    if (!isUnderUploads) {
      return res.status(400).json({ message: 'Invalid image path' });
    }
    if (!fs.existsSync(abs)) {
      return res.status(404).json({ message: 'Cover image not found' });
    }
    res.setHeader('Cache-Control', 'public, max-age=300');
    return res.sendFile(abs);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to retrieve cover image' });
  }
});

export default router;
