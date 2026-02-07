import express from 'express';
import { body, validationResult } from 'express-validator';
import { v4 as uuid } from 'uuid';
import winston from 'winston';
import { pool } from '../../config/db.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import multer from 'multer';
import fs from 'fs';
import path from 'path';

const router = express.Router();

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'contact-errors.log', level: 'error' }),
    new winston.transports.Console(),
  ],
});

// Validation for text fields
const validateContact = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ min: 1, max: 100 })
    .withMessage('Name must be between 1 and 100 characters'),
  body('email')
    .trim()
    .isEmail()
    .withMessage('Valid email is required')
    .isLength({ max: 255 })
    .withMessage('Email must not exceed 255 characters'),
  body('subject')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 200 })
    .withMessage('Subject must not exceed 200 characters'),
  body('message')
    .trim()
    .notEmpty()
    .withMessage('Message is required')
    .isLength({ min: 1, max: 5000 })
    .withMessage('Message must be between 1 and 5000 characters'),
  // Allow either file upload or text path for video/image/audio fields
  body('video_path').optional({ checkFalsy: true }).trim().isLength({ max: 500 }).withMessage('Video path must not exceed 500 characters'),
  body('image_path').optional({ checkFalsy: true }).trim().isLength({ max: 500 }).withMessage('Image path must not exceed 500 characters'),
  body('audio_path').optional({ checkFalsy: true }).trim().isLength({ max: 500 }).withMessage('Audio path must not exceed 500 characters'),
];

// Ensure upload directories exist: create uploads (and subfolders) only if uploads does NOT exist.
// If uploads already exists, do nothing.
const UPLOAD_BASE = path.join(process.cwd(), 'uploads');
const VIDEO_DIR = path.join(UPLOAD_BASE, 'videos');
const IMAGE_DIR = path.join(UPLOAD_BASE, 'images');
const AUDIO_DIR = path.join(UPLOAD_BASE, 'audios');

try {
  if (!fs.existsSync(UPLOAD_BASE)) {
    // Create uploads and subdirectories only when uploads doesn't exist
    fs.mkdirSync(VIDEO_DIR, { recursive: true });
    fs.mkdirSync(IMAGE_DIR, { recursive: true });
    fs.mkdirSync(AUDIO_DIR, { recursive: true });
    logger.info('Created upload directories', { base: UPLOAD_BASE });
  } else {
    logger.info('Uploads directory already exists; skipping creation', { base: UPLOAD_BASE });
  }
} catch (err) {
  logger.error('Failed to create upload directory', { error: err.message });
}

// Multer storage: store by fieldname into appropriate subfolder and give files unique names
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (file.fieldname === 'video') cb(null, VIDEO_DIR);
    else if (file.fieldname === 'image') cb(null, IMAGE_DIR);
    else if (file.fieldname === 'audio') cb(null, AUDIO_DIR);
    else cb(null, UPLOAD_BASE);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '';
    const name = `${uuid()}${ext}`;
    cb(null, name);
  },
});

// File size limits and acceptable mimetypes per field
const limits = {
  fileSize: 50 * 1024 * 1024, // 50 MB per file (global; you can customize later)
};

const fileFilter = (req, file, cb) => {
  const mimetype = file.mimetype || '';
  if (file.fieldname === 'video') {
    // Accept common video mime types
    if (mimetype.startsWith('video/') || ['application/octet-stream'].includes(mimetype)) return cb(null, true);
    return cb(new Error('Invalid video file type'), false);
  } else if (file.fieldname === 'image') {
    if (mimetype.startsWith('image/')) return cb(null, true);
    return cb(new Error('Invalid image file type'), false);
  } else if (file.fieldname === 'audio') {
    if (mimetype.startsWith('audio/')) return cb(null, true);
    return cb(new Error('Invalid audio file type'), false);
  }
  // default reject unknown fields
  cb(new Error('Unexpected file field'), false);
};

const upload = multer({ storage, limits, fileFilter });

/*
  Expected multipart form-data fields for files:
    - video  (single)
    - image  (single)
    - audio  (single)

  The existing body fields remain:
    - name, email, subject, message
  The route accepts either:
    - file upload in the appropriate file field OR
    - a pre-existing path in body.video_path / body.image_path / body.audio_path
*/

// Use upload.fields to accept any combination of the three files
router.post('/', authenticate, upload.fields([
  { name: 'video', maxCount: 1 },
  { name: 'image', maxCount: 1 },
  { name: 'audio', maxCount: 1 },
]), validateContact, async (req, res) => {
  // multer errors are surfaced via next by default; handle some simple cases here
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    logger.error('Contact form validation failed', { errors: errors.array() });
    return res.status(400).json({ errors: errors.array() });
  }

  const { name, email, subject, message } = req.body;

  // Determine paths: prefer uploaded files; otherwise use provided path (if any)
  let video_path = null;
  let image_path = null;
  let audio_path = null;

  if (req.files) {
    if (req.files.video && req.files.video[0]) {
      // store relative path from project root so it can be served via /uploads
      video_path = path.join('uploads', 'videos', req.files.video[0].filename).replace(/\\/g, '/');
    }
    if (req.files.image && req.files.image[0]) {
      image_path = path.join('uploads', 'images', req.files.image[0].filename).replace(/\\/g, '/');
    }
    if (req.files.audio && req.files.audio[0]) {
      audio_path = path.join('uploads', 'audios', req.files.audio[0].filename).replace(/\\/g, '/');
    }
  }

  // If no file uploaded but a path string was provided in body, use it
  if (!video_path && req.body.video_path) video_path = req.body.video_path;
  if (!image_path && req.body.image_path) image_path = req.body.image_path;
  if (!audio_path && req.body.audio_path) audio_path = req.body.audio_path;

  const id = uuid();
  const ip_address = req.ip || (req.connection && req.connection.remoteAddress) || null;
  const user_agent = req.get('User-Agent') || null;

  try {
    const sql = 'INSERT INTO reports (id, name, email, subject, message, video_path, image_path, audio_path, ip_address, user_agent, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())';
    const params = [
      id,
      name,
      email,
      subject || null,
      message,
      video_path || null,
      image_path || null,
      audio_path || null,
      ip_address,
      user_agent,
      'new',
    ];

    await pool.query(sql, params);

    logger.info('Contact form submitted successfully', { id, email, video_path, image_path, audio_path });

    return res.status(201).json({
      id,
      name,
      email,
      subject,
      message,
      video_path: video_path || null,
      image_path: image_path || null,
      audio_path: audio_path || null,
      status: 'new',
      created_at: new Date().toISOString(),
    });
  } catch (err) {
    logger.error('Failed to save contact form', { error: err.message, email });
    return res.status(500).json({ message: 'Failed to submit contact form' });
  }
});

// GET endpoint to retrieve reports
router.get('/', authenticate, async (req, res) => {
  try {
    const { page = 1, limit = 50, status, search } = req.query;
    const offset = (page - 1) * limit;
    
    let sql = 'SELECT id, name, email, subject, message, video_path, image_path, audio_path, status, created_at FROM reports';
    let countSql = 'SELECT COUNT(*) as total FROM reports';
    let params = [];
    let countParams = [];
    
    const conditions = [];
    
    if (status) {
      conditions.push('status = ?');
      params.push(status);
      countParams.push(status);
    }
    
    if (search) {
      conditions.push('(name LIKE ? OR email LIKE ? OR subject LIKE ? OR message LIKE ?)');
      const searchParam = `%${search}%`;
      params.push(searchParam, searchParam, searchParam, searchParam);
      countParams.push(searchParam, searchParam, searchParam, searchParam);
    }
    
    if (conditions.length > 0) {
      const whereClause = ' WHERE ' + conditions.join(' AND ');
      sql += whereClause;
      countSql += whereClause;
    }
    
    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));
    
    const [reports] = await pool.query(sql, params);
    const [countResult] = await pool.query(countSql, countParams);
    const total = countResult[0].total;
    
    logger.info('Reports retrieved successfully', { 
      count: reports.length, 
      page: parseInt(page), 
      total,
      user: req.user?.id 
    });
    
    return res.status(200).json({
      reports,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    logger.error('Failed to retrieve reports', { error: err.message });
    return res.status(500).json({ message: 'Failed to retrieve reports' });
  }
});

export default router;
