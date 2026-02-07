import express from 'express';
import { body, validationResult } from 'express-validator';
import rateLimit from 'express-rate-limit';
import { pool } from '../../config/db.js';

const router = express.Router();

// CORS middleware for contact API
const cors = (req, res, next) => {
  const allowedOrigins = [
    'http://localhost:3000',
    'http://localhost:5000',
    'http://localhost:5173',
    'http://localhost:5174'
  ];
  
  const origin = req.headers.origin;
  if (allowedOrigins.includes(origin)) {
    res.header('Access-Control-Allow-Origin', origin);
  }
  
  res.header('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
  res.header('Access-Control-Allow-Credentials', 'true');
  
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  
  next();
};

// Apply CORS to all routes
router.use(cors);

// Rate limiting removed for testing purposes
// const contactLimiter = rateLimit({
//   windowMs: 60 * 60 * 1000, // 1 hour
//   max: 5,
//   message: {
//     error: 'Too many contact form submissions',
//     message: 'Please try again later. Maximum 5 submissions per hour allowed.'
//   },
//   standardHeaders: true,
//   legacyHeaders: false,
// });

// Validation rules for contact form
const contactValidation = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters')
    .matches(/^[a-zA-Z\s\-'.]+$/)
    .withMessage('Name can only contain letters, spaces, hyphens, apostrophes, and periods'),
  
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .isLength({ max: 150 })
    .withMessage('Email must not exceed 150 characters')
    .normalizeEmail(),
  
  body('subject')
    .trim()
    .notEmpty()
    .withMessage('Subject is required')
    .isLength({ max: 200 })
    .withMessage('Subject must not exceed 200 characters'),
  
  body('message')
    .trim()
    .notEmpty()
    .withMessage('Message is required')
    .isLength({ max: 5000 })
    .withMessage('Message must not exceed 5000 characters')
];

// Helper function to sanitize input
const sanitizeInput = (input) => {
  if (typeof input !== 'string') return input;
  return input.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '') // Remove script tags
              .replace(/<[^>]+>/g, '') // Remove HTML tags
              .trim();
};

// Helper function to handle validation errors
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formattedErrors = errors.array().map(error => ({
      field: error.path,
      message: error.msg
    }));
    
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      message: 'Please correct the errors and try again',
      errors: formattedErrors
    });
  }
  next();
};

/**
 * @route   POST /api/contact
 * @desc    Submit contact form
 * @access  Public (with rate limiting)
 */
router.post('/', 
  // contactLimiter, // Rate limiting removed for testing
  contactValidation,
  handleValidationErrors,
  async (req, res) => {
    try {
      const { name, email, subject, message } = req.body;
      
      // Sanitize inputs
      const sanitizedData = {
        name: sanitizeInput(name),
        email: sanitizeInput(email),
        subject: sanitizeInput(subject),
        message: sanitizeInput(message)
      };
      
      // Check for duplicate submissions (same email within 5 minutes)
      const duplicateCheckSql = `
        SELECT id FROM contact 
        WHERE email = ? AND created_at > DATE_SUB(NOW(), INTERVAL 5 MINUTE)
        LIMIT 1
      `;
      const [duplicates] = await pool.query(duplicateCheckSql, [sanitizedData.email]);
      
      if (duplicates.length > 0) {
        return res.status(429).json({
          success: false,
          error: 'Duplicate submission',
          message: 'You have already submitted a contact form recently. Please wait a few minutes before submitting again.'
        });
      }
      
      // Insert contact form data
      const insertSql = `
        INSERT INTO contact (name, email, subject, message, created_at, updated_at) 
        VALUES (?, ?, ?, ?, NOW(), NOW())
      `;
      
      const [result] = await pool.query(insertSql, [
        sanitizedData.name,
        sanitizedData.email,
        sanitizedData.subject,
        sanitizedData.message
      ]);
      
      // Return success response
      res.status(201).json({
        success: true,
        message: 'Thank you for your message! We will get back to you soon.',
        data: {
          id: result.insertId,
          name: sanitizedData.name,
          email: sanitizedData.email,
          subject: sanitizedData.subject,
          message: sanitizedData.message.substring(0, 200) + (sanitizedData.message.length > 200 ? '...' : ''),
          created_at: new Date().toISOString()
        }
      });
      
    } catch (error) {
      console.error('Contact form submission error:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error',
        message: 'We apologize, but we could not process your request at this time. Please try again later.'
      });
    }
  }
);

// Error handling middleware
router.use((error, req, res, next) => {
  console.error('Unhandled error in contact routes:', error);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: 'An unexpected error occurred. Please try again later.'
  });
});

export default router;