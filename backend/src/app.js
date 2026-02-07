import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import path from 'path';
import fs from 'fs';
import routes from './routes.js';
import { errorHandler } from './middlewares/error.middleware.js';
import { ping } from './config/db.js';
import { config } from './config/env.js';

const app = express();
app.set('trust proxy', 1);

/* =========================
   UPLOADS PATH
   ========================= */
const uploadsDir = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

/* =========================
   CORS CONFIGURATION
   ========================= */
const corsOptions = {
  origin: process.env.NODE_ENV === 'production' 
    ? process.env.ALLOWED_ORIGINS?.split(',') || 'http://localhost:5173'
    : ['http://localhost:5173', 'http://localhost:5000'],
  credentials: true,
  optionsSuccessStatus: 200,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

app.use(cors(corsOptions));

/* =========================
   SECURITY HEADERS
   ========================= */
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Frame-Options', 'DENY');

  if (process.env.NODE_ENV === 'production') {
    res.setHeader(
      'Strict-Transport-Security',
      'max-age=15552000; includeSubDomains'
    );
  }
  next();
});

/* =========================
   HTTPS ENFORCEMENT
   ========================= */
app.use((req, res, next) => {
  if (process.env.NODE_ENV !== 'production' || !config.requireHttps) {
    return next();
  }

  const forwarded = req.headers['x-forwarded-proto'];
  const proto = Array.isArray(forwarded) ? forwarded[0] : forwarded;

  if (req.secure || proto === 'https') return next();

  return res.status(400).json({ message: 'HTTPS required' });
});

/* =========================
   MIDDLEWARES
   ========================= */
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

/* =========================
   STATIC UPLOADS
   ========================= */
app.use('/uploads', express.static(uploadsDir));

/* =========================
   API ROUTES
   ========================= */
app.use(routes);

/* =========================
   FRONTEND DIST (optional)
   ========================= */
const frontendDistDir = path.resolve(process.cwd(), 'localAi', 'dist');
if (fs.existsSync(frontendDistDir)) {
  app.use(express.static(frontendDistDir, { maxAge: '1d' }));

  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    return res.sendFile(path.join(frontendDistDir, 'index.html'));
  });
}

/* =========================
   404 + ERROR HANDLER
   ========================= */
app.use((req, res) => {
  res.status(404).json({ message: 'Not Found' });
});

app.use(errorHandler);

/* =========================
   DB PING
   ========================= */
ping().catch(() => {
  // visible in logs
});

export default app;