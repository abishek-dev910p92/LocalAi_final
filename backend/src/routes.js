import express from 'express';
import authRoutes from './modules/auth/routes.js';
import incidentRoutes from './modules/incidents/routes.js';
import mediaRoutes from './modules/media/routes.js';
import commentRoutes from './modules/comments/routes.js';
import reactionRoutes from './modules/reactions/routes.js';
import reportsRoutes from './modules/report/routes.js';
import contactRoutes from './modules/contact/routes.js';
import kycRoutes from './modules/kyc/routes.js';

const router = express.Router();

router.use('/api/auth', authRoutes);
router.use('/api/incidents', incidentRoutes);
router.use('/api/incidents/:id/media', (req, res, next) => next(), mediaRoutes);
router.use('/api/incidents/:id/comments', (req, res, next) => next(), commentRoutes);
router.use('/api/incidents/:id/reactions', (req, res, next) => next(), reactionRoutes);
router.use('/api/reports', reportsRoutes);
router.use('/api/contacts', contactRoutes);
router.use('/api/kyc', kycRoutes);

export default router;
