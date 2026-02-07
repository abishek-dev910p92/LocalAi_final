import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { pool } from '../../config/db.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { uuid } from '../../utils/uuid.js';
import { body, validationResult } from 'express-validator';

const router = express.Router({ mergeParams: true });

// Ensure kyc_videos directory exists
const kycVideosDir = path.resolve(process.cwd(), 'uploads', 'kyc_videos');
if (!fs.existsSync(kycVideosDir)) {
  fs.mkdirSync(kycVideosDir, { recursive: true });
}

// Configure multer for KYC video uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, kycVideosDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.webm';
    const uniqueId = uuid();
    const timestamp = Date.now();
    cb(null, `${uniqueId}_${timestamp}${ext}`);
  }
});

// File filter for video validation
const fileFilter = (req, file, cb) => {
  const allowedMimes = [
    'video/webm',
    'video/mp4',
    'video/avi',
    'video/mov',
    'video/quicktime',
    'video/x-msvideo'
  ];
  
  const allowedExtensions = ['.webm', '.mp4', '.avi', '.mov', '.qt', '.wmv'];
  const ext = path.extname(file.originalname).toLowerCase();
  
  if (allowedMimes.includes(file.mimetype) && allowedExtensions.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only video files (webm, mp4, avi, mov) are allowed.'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { 
    fileSize: 50 * 1024 * 1024, // 50MB max file size
    files: 1 // Only one file per upload
  }
});

/**
 * @route   POST /api/kyc/upload-video
 * @desc    Upload KYC video file
 * @access  Public (can be used during registration)
 */
router.post('/upload-video',
  upload.single('video'),
  [
    body('userId')
      .optional()
      .isString()
      .withMessage('User ID must be a valid string'),
    body('purpose')
      .optional()
      .isIn(['registration', 'verification', 'update'])
      .withMessage('Purpose must be registration, verification, or update')
  ],
  async (req, res) => {
    console.log('=== KYC VIDEO UPLOAD REQUEST RECEIVED ===');
    console.log('Request method:', req.method);
    console.log('Request URL:', req.url);
    console.log('Request headers:', req.headers);
    console.log('Request body keys:', Object.keys(req.body));
    console.log('Files received:', req.files ? req.files.length : 0);
    console.log('Single file received:', req.file ? 'Yes' : 'No');
    
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        console.log('Validation errors:', errors.array());
        return res.status(400).json({ 
          error: 'Validation failed', 
          details: errors.array() 
        });
      }

      if (!req.file) {
        console.log('No file received in request');
        return res.status(400).json({ 
          error: 'No video file provided',
          message: 'Please select or record a video file to upload'
        });
      }

      const { userId, purpose = 'registration' } = req.body;
      const videoFile = req.file;

      console.log('File details:', {
        fieldname: videoFile.fieldname,
        originalname: videoFile.originalname,
        mimetype: videoFile.mimetype,
        size: videoFile.size,
        destination: videoFile.destination,
        filename: videoFile.filename,
        path: videoFile.path
      });

      // Validate file size (additional check)
      if (videoFile.size > 50 * 1024 * 1024) {
        console.log('File too large:', videoFile.size, 'bytes');
        // Delete the uploaded file
        fs.unlinkSync(videoFile.path);
        return res.status(400).json({ 
          error: 'File too large',
          message: 'Video file must be less than 50MB'
        });
      }

      // Generate relative path for database storage
      const relativePath = path.relative(
        path.resolve(process.cwd()), 
        videoFile.path
      );

      console.log('Generated relative path:', relativePath);
      console.log('Upload directory:', kycVideosDir);
      console.log('File system check - directory exists:', fs.existsSync(kycVideosDir));
      console.log('File system check - file exists:', fs.existsSync(videoFile.path));

      console.log('KYC Video Upload:', {
        filename: videoFile.filename,
        originalName: videoFile.originalname,
        size: videoFile.size,
        mimetype: videoFile.mimetype,
        path: relativePath,
        userId: userId || 'anonymous',
        purpose
      });

      // If userId is provided, update the user's kyc_video field
      if (userId) {
        const [userCheck] = await pool.query('SELECT id FROM users WHERE id = ?', [userId]);
        if (userCheck.length === 0) {
          // Delete the uploaded file if user doesn't exist
          fs.unlinkSync(videoFile.path);
          return res.status(404).json({ 
            error: 'User not found',
            message: 'The specified user ID does not exist'
          });
        }

        // Update user's kyc_video field
        await pool.query('UPDATE users SET kyc_video = ? WHERE id = ?', [relativePath, userId]);
      }

      // Return success response with file information
      return res.status(201).json({
        success: true,
        message: 'KYC video uploaded successfully',
        data: {
          filename: videoFile.filename,
          originalName: videoFile.originalname,
          size: videoFile.size,
          mimetype: videoFile.mimetype,
          path: relativePath,
          url: `/uploads/kyc_videos/${videoFile.filename}`,
          uploadTime: new Date().toISOString()
        }
      });

    } catch (error) {
      console.error('=== KYC VIDEO UPLOAD ERROR ===');
      console.error('Error name:', error.name);
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
      console.error('Request file info:', req.file);
      
      // Clean up uploaded file if it exists
      if (req.file && req.file.path) {
        try {
          console.log('Attempting to clean up uploaded file:', req.file.path);
          fs.unlinkSync(req.file.path);
          console.log('File cleanup successful');
        } catch (unlinkError) {
          console.error('Failed to delete uploaded file:', unlinkError);
        }
      }

      if (error.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ 
          error: 'File too large',
          message: 'Video file must be less than 50MB'
        });
      }

      if (error.message && error.message.includes('Invalid file type')) {
        return res.status(400).json({ 
          error: 'Invalid file type',
          message: error.message
        });
      }

      return res.status(500).json({ 
        error: 'Upload failed',
        message: 'Failed to upload KYC video. Please try again.'
      });
    }
  }
);

/**
 * @route   GET /api/kyc/upload-status/:userId
 * @desc    Check KYC video upload status for a user
 * @access  Public
 */
router.get('/upload-status/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    
    if (!userId) {
      return res.status(400).json({ 
        error: 'User ID required',
        message: 'Please provide a user ID'
      });
    }

    const [users] = await pool.query('SELECT kyc_video FROM users WHERE id = ?', [userId]);
    
    if (users.length === 0) {
      return res.status(404).json({ 
        error: 'User not found',
        message: 'The specified user does not exist'
      });
    }

    const hasKycVideo = !!users[0].kyc_video;
    
    return res.json({
      success: true,
      data: {
        userId,
        hasKycVideo,
        kycVideoPath: users[0].kyc_video || null,
        kycVideoUrl: hasKycVideo ? `/${users[0].kyc_video.replace(/\\/g, '/')}` : null
      }
    });

  } catch (error) {
    console.error('KYC Upload Status Error:', error);
    return res.status(500).json({ 
      error: 'Status check failed',
      message: 'Failed to check upload status'
    });
  }
});

/**
 * @route   DELETE /api/kyc/video/:userId
 * @desc    Delete KYC video for a user
 * @access  Private (requires authentication)
 */
router.delete('/video/:userId',
  authenticate,
  async (req, res) => {
    try {
      const { userId } = req.params;
      const requestingUserId = req.user.id;

      // Check if user is deleting their own video or has admin rights
      if (requestingUserId !== userId && req.user.role !== 'admin') {
        return res.status(403).json({ 
          error: 'Unauthorized',
          message: 'You can only delete your own KYC video'
        });
      }

      const [users] = await pool.query('SELECT kyc_video FROM users WHERE id = ?', [userId]);
      
      if (users.length === 0) {
        return res.status(404).json({ 
          error: 'User not found',
          message: 'The specified user does not exist'
        });
      }

      const kycVideoPath = users[0].kyc_video;
      
      if (!kycVideoPath) {
        return res.status(404).json({ 
          error: 'No KYC video found',
          message: 'This user does not have a KYC video uploaded'
        });
      }

      // Delete the physical file
      const fullPath = path.resolve(process.cwd(), kycVideoPath);
      if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
      }

      // Update database
      await pool.query('UPDATE users SET kyc_video = NULL WHERE id = ?', [userId]);

      return res.json({
        success: true,
        message: 'KYC video deleted successfully'
      });

    } catch (error) {
      console.error('KYC Video Delete Error:', error);
      return res.status(500).json({ 
        error: 'Delete failed',
        message: 'Failed to delete KYC video'
      });
    }
  }
);

export default router;