import express from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { body, validationResult } from 'express-validator';
import { pool } from '../../config/db.js';
import { config } from '../../config/env.js';
import { uuid } from '../../utils/uuid.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { sendOTP, generateOTP } from '../../utils/otpService.js';
import { storeOTP, validateOTP } from '../../utils/otpDatabase.js';

const router = express.Router();

router.post(
  '/register',
  body('email')
    .optional({ checkFalsy: true })
    .isEmail().withMessage('Enter a valid email'),
  body('password')
    .optional({ checkFalsy: true })
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('name')
    .optional({ checkFalsy: true })
    .isLength({ min: 2 }).withMessage('Name must be at least 2 characters'),
  body('phone')
    .optional({ checkFalsy: true })
    .matches(/^[6-9]\d{9}$/).withMessage('Enter a valid 10-digit Indian phone number'),
  body('location')
    .notEmpty().withMessage('Location is required')
    .isString().trim().withMessage('Location must be a valid string'),
  body('kyc_video')
    .optional({ checkFalsy: true })
    .isString().withMessage('KYC video must be a valid string'),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    
    const { email, password, name, phone, location, kyc_video } = req.body;
    const id = uuid();
    
    try {
      console.log('Register request body:', {
        email: email || null,
        name: name || null,
        phone: phone || null,
        location,
        kyc_video: kyc_video ? 'provided' : null
      });
      // Check if email exists (only if email is provided)
      if (email) {
        const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
        if (existing.length) return res.status(409).json({ message: 'Email already registered' });
      }
      
      // Check if phone exists (only if phone is provided)
      if (phone) {
        const [existingPhone] = await pool.query('SELECT id FROM users WHERE phone = ?', [phone]);
        if (existingPhone.length) return res.status(409).json({ message: 'Phone number already registered' });
      }
      
      const [cols] = await pool.query(
        'SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = "users"',
        [config.db.database]
      );
      
      const columnNames = cols.map((c) => c.COLUMN_NAME);
      const pwdCol = columnNames.includes('password_hash') ? 'password_hash' : (columnNames.includes('password') ? 'password' : 'password_hash');
      const hasEmail = columnNames.includes('email');
      const hasRole = columnNames.includes('role');
      const hasPhone = columnNames.includes('phone');
      const hasLocation = columnNames.includes('location');
      const hasKycVideo = columnNames.includes('kyc_video');
      
      let effectiveEmail = email || null;
      if (!effectiveEmail && hasEmail) {
        effectiveEmail = phone ? `${phone}@user.local` : `user_${id}@user.local`;
      }
      
      const insertCols = ['id'];
      const placeholders = ['?'];
      const params = [id];
      
      // Add email if column exists
      if (hasEmail && effectiveEmail) {
        insertCols.push('email');
        placeholders.push('?');
        params.push(effectiveEmail);
      }
      
      // Add password if provided
      if (password) {
        const password_hash = await bcrypt.hash(password, 10);
        insertCols.push(pwdCol);
        placeholders.push('?');
        params.push(password_hash);
      }
      
      // Add name if provided
      if (name) {
        insertCols.push('name');
        placeholders.push('?');
        params.push(name);
      }
      
      // Add phone if provided and column exists
      if (hasPhone && phone) {
        insertCols.push('phone');
        placeholders.push('?');
        params.push(phone);
      }
      
      // Add location (required) - only if column exists
      if (hasLocation) {
        insertCols.push('location');
        placeholders.push('?');
        params.push(location);
      }
      
      // Add kyc_video if provided and column exists
      if (hasKycVideo && kyc_video) {
        insertCols.push('kyc_video');
        placeholders.push('?');
        params.push(kyc_video);
      }
      
      // Add role if column exists
      if (hasRole) {
        insertCols.push('role');
        placeholders.push('?');
        params.push('user');
      }
      
      const sql = `INSERT INTO users (${insertCols.join(', ')}) VALUES (${placeholders.join(', ')})`;
      await pool.query(sql, params);
      
      const token = jwt.sign(
        { sub: id, email: effectiveEmail || null, role: 'user' }, 
        config.jwtSecret, 
        { expiresIn: '7d' }
      );
      
      return res.json({ 
        token, 
        user: { 
          id, 
          email: effectiveEmail || null, 
          name: name || null, 
          phone: phone || null,
          location: location,
          kyc_video: kyc_video || null,
          role: 'user' 
        } 
      });
    } catch (err) {
      console.error('Registration error:', err);
      if (err?.code === 'ER_DUP_ENTRY') {
        const sqlMessage = String(err.sqlMessage || '');
        const message = sqlMessage.toLowerCase().includes('phone')
          ? 'Phone number already registered'
          : 'Email already registered';
        return res.status(409).json({ message });
      }
      const message = err?.message || 'Registration failed';
      return res.status(500).json({ message });
    }
  }
);

router.post(
  '/login',
  body('email').isEmail().withMessage('Enter a valid email'),
  body('password').isString().withMessage('Password is required'),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    
    const { email, password } = req.body;
    
    try {
      const [cols] = await pool.query(
        'SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = "users"',
        [config.db.database]
      );
      
      const columnNames = cols.map((c) => c.COLUMN_NAME);
      const pwdCol = columnNames.includes('password_hash') ? 'password_hash' : (columnNames.includes('password') ? 'password' : 'password_hash');
      const hasKycVideo = columnNames.includes('kyc_video');
      
      const selectFields = ['id', 'email', 'name', 'phone', 'location', 'role'];
      if (hasKycVideo) selectFields.push('kyc_video');
      selectFields.push(`${pwdCol} AS pwd`);
      
      const [rows] = await pool.query(`SELECT ${selectFields.join(', ')} FROM users WHERE email = ?`, [email]);
      
      if (!rows.length) return res.status(401).json({ message: 'Invalid credentials' });
      
      const user = rows[0];
      const ok = await bcrypt.compare(password, user.pwd);
      if (!ok) return res.status(401).json({ message: 'Invalid credentials' });
      
      const token = jwt.sign(
        { sub: user.id, email: user.email, role: user.role || 'user' }, 
        config.jwtSecret, 
        { expiresIn: '7d' }
      );
      
      return res.json({ 
        token, 
        user: { 
          id: user.id, 
          email: user.email, 
          name: user.name || null, 
          phone: user.phone || null,
          location: user.location || null,
          kyc_video: user.kyc_video || null,
          role: user.role || 'user' 
        } 
      });
    } catch (err) {
      console.error('Login error:', err);
      const message = err?.message || 'Login failed';
      return res.status(500).json({ message });
    }
  }
);

router.get('/me', authenticate, async (req, res) => {
  try {
    const userId = req.user?.sub;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });
    
    const [cols] = await pool.query(
      'SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = "users"',
      [config.db.database]
    );
    
    const columnNames = cols.map((c) => c.COLUMN_NAME);
    const hasKycVideo = columnNames.includes('kyc_video');
    
    const selectFields = ['id', 'email', 'name', 'phone', 'location', 'role'];
    if (hasKycVideo) selectFields.push('kyc_video');
    
    const [rows] = await pool.query(`SELECT ${selectFields.join(', ')} FROM users WHERE id = ?`, [userId]);
    if (!rows.length) return res.status(404).json({ message: 'User not found' });
    
    const user = rows[0];
    return res.json({ 
      user: { 
        id: user.id, 
        email: user.email || null, 
        name: user.name || null, 
        phone: user.phone || null,
        location: user.location || null,
        kyc_video: user.kyc_video || null,
        role: user.role || 'user' 
      } 
    });
  } catch (err) {
    console.error('Get me error:', err);
    const message = err?.message || 'Failed to load session';
    return res.status(500).json({ message });
  }
});

// Send OTP endpoint
router.post(
  '/send-otp',
  body('phone')
    .notEmpty().withMessage('Phone number is required')
    .matches(/^[6-9]\d{9}$/).withMessage('Enter a valid 10-digit Indian phone number'),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    
    const { phone } = req.body;
    
    try {
      const otp = generateOTP();
      await storeOTP(phone, otp, 5);
      
      if (config.twoFactorApiKey) {
        try {
          await sendOTP(phone, otp);
        } catch (smsError) {
          console.error('Failed to send SMS via 2Factor API:', smsError);
        }
      }
      
      return res.json({ 
        success: true, 
        message: 'OTP sent successfully',
        debugOtp: config.twoFactorApiKey ? undefined : otp 
      });
    } catch (err) {
      console.error('Send OTP Error:', err);
      return res.status(500).json({ message: 'Failed to send OTP' });
    }
  }
);

// OTP-based registration/login
router.post(
  '/login-otp',
  body('name')
    .optional({ checkFalsy: true })
    .isLength({ min: 2 }).withMessage('Name must be at least 2 characters'),
  body('phone')
    .optional({ checkFalsy: true })
    .matches(/^[6-9]\d{9}$/).withMessage('Enter a valid 10-digit Indian phone number'),
  body('location')
    .notEmpty().withMessage('Location is required')
    .isString().trim().withMessage('Location must be a valid string'),
  body('otp')
    .notEmpty().withMessage('OTP is required')
    .isString().withMessage('OTP must be a string'),
  body('kyc_video')
    .optional({ checkFalsy: true })
    .isString().withMessage('KYC video must be a valid string'),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    
    const { name, phone, location, otp, kyc_video } = req.body;
    
    try {
      // Verify OTP first
      const otpResult = await validateOTP(phone, otp);
      if (!otpResult.valid) {
        return res.status(400).json({ message: otpResult.message });
      }
      
      // Check column availability
      const [cols] = await pool.query(
        'SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = "users"',
        [config.db.database]
      );
      
      const columnNames = cols.map((c) => c.COLUMN_NAME);
      const hasKycVideo = columnNames.includes('kyc_video');
      
      const selectFields = ['id', 'email', 'name', 'phone', 'location', 'role'];
      if (hasKycVideo) selectFields.push('kyc_video');
      
      // Check if user exists with this phone number
      const [existing] = await pool.query(`SELECT ${selectFields.join(', ')} FROM users WHERE phone = ?`, [phone]);
      
      let user;
      if (existing.length) {
        // Existing user - update name, location, and kyc_video if provided
        user = existing[0];
        const updates = [];
        const updateParams = [];
        
        if (name && name !== user.name) {
          updates.push('name = ?');
          updateParams.push(name);
        }
        
        if (location && location !== user.location) {
          updates.push('location = ?');
          updateParams.push(location);
        }
        
        if (hasKycVideo && kyc_video && kyc_video !== user.kyc_video) {
          updates.push('kyc_video = ?');
          updateParams.push(kyc_video);
        }
        
        if (updates.length > 0) {
          updateParams.push(user.id);
          await pool.query(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, updateParams);
          
          // Fetch updated user data
          const [updatedRows] = await pool.query(`SELECT ${selectFields.join(', ')} FROM users WHERE id = ?`, [user.id]);
          user = updatedRows[0];
        }
      } else {
        // New user - create account
        const id = uuid();
        const email = phone ? `${phone}@user.local` : `user_${uuid()}@user.local`;
        
        const insertCols = ['id', 'email', 'name', 'phone', 'location', 'role', 'created_at'];
        const placeholders = ['?', '?', '?', '?', '?', '?', 'NOW()'];
        const params = [id, email, name || null, phone || null, location, 'user'];
        
        if (hasKycVideo && kyc_video) {
          insertCols.splice(-1, 0, 'kyc_video');
          placeholders.splice(-1, 0, '?');
          params.splice(-1, 0, kyc_video);
        }
        
        await pool.query(
          `INSERT INTO users (${insertCols.join(', ')}) VALUES (${placeholders.join(', ')})`,
          params
        );
        
        user = { 
          id, 
          email, 
          name: name || null, 
          phone: phone || null, 
          location, 
          kyc_video: kyc_video || null,
          role: 'user' 
        };
      }
      
      const token = jwt.sign(
        { sub: user.id, email: user.email, role: user.role || 'user' }, 
        config.jwtSecret, 
        { expiresIn: '7d' }
      );
      
      return res.json({ 
        token, 
        user: { 
          id: user.id, 
          email: user.email,
          name: user.name || name || null,
          phone: user.phone || phone || null,
          location: user.location || location,
          kyc_video: user.kyc_video || kyc_video || null,
          role: user.role || 'user'
        } 
      });
    } catch (err) {
      console.error('Login OTP error:', err);
      const message = err?.message || 'Login failed';
      return res.status(500).json({ message });
    }
  }
);

// Verify OTP endpoint
router.post(
  '/verify-otp',
  body('phone')
    .notEmpty().withMessage('Phone number is required')
    .matches(/^[6-9]\d{9}$/).withMessage('Enter a valid 10-digit Indian phone number'),
  body('otp')
    .notEmpty().withMessage('OTP is required')
    .isString().withMessage('OTP must be a string'),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    
    const { phone, otp } = req.body;
    
    try {
      const result = await validateOTP(phone, otp);
      
      if (!result.valid) {
        return res.status(400).json({ message: result.message });
      }
      
      return res.json({ success: true, message: result.message });
    } catch (err) {
      console.error('Verify OTP Error:', err);
      return res.status(500).json({ message: 'Failed to verify OTP' });
    }
  }
);

// Check if phone number is registered
router.post(
  '/check-phone',
  body('phone')
    .notEmpty().withMessage('Phone number is required')
    .matches(/^[6-9]\d{9}$/).withMessage('Enter a valid 10-digit Indian phone number'),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    
    const { phone } = req.body;
    
    try {
      const [cols] = await pool.query(
        'SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = "users"',
        [config.db.database]
      );
      
      const columnNames = cols.map((c) => c.COLUMN_NAME);
      const hasKycVideo = columnNames.includes('kyc_video');
      
      const selectFields = ['id', 'name', 'phone', 'location'];
      if (hasKycVideo) selectFields.push('kyc_video');
      
      const [existing] = await pool.query(`SELECT ${selectFields.join(', ')} FROM users WHERE phone = ?`, [phone]);
      
      if (existing.length) {
        const userData = {
          id: existing[0].id,
          name: existing[0].name,
          phone: existing[0].phone,
          location: existing[0].location
        };
        
        if (hasKycVideo) {
          userData.kyc_video = existing[0].kyc_video || null;
        }
        
        return res.json({ 
          registered: true, 
          user: userData
        });
      } else {
        return res.json({ 
          registered: false, 
          message: 'Phone number not registered. Please create an account first.' 
        });
      }
    } catch (err) {
      console.error('Check phone error:', err);
      return res.status(500).json({ message: 'Failed to check phone number' });
    }
  }
);

// Simple login with phone and OTP (for existing users only)
router.post(
  '/login-phone-otp',
  body('phone')
    .notEmpty().withMessage('Phone number is required')
    .matches(/^[6-9]\d{9}$/).withMessage('Enter a valid 10-digit Indian phone number'),
  body('otp')
    .notEmpty().withMessage('OTP is required')
    .isString().withMessage('OTP must be a string'),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    
    const { phone, otp } = req.body;
    
    try {
      // Verify OTP first
      const otpResult = await validateOTP(phone, otp);
      if (!otpResult.valid) {
        return res.status(400).json({ message: otpResult.message });
      }
      
      // Check column availability
      const [cols] = await pool.query(
        'SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = "users"',
        [config.db.database]
      );
      
      const columnNames = cols.map((c) => c.COLUMN_NAME);
      const hasKycVideo = columnNames.includes('kyc_video');
      
      const selectFields = ['id', 'email', 'name', 'phone', 'location', 'role'];
      if (hasKycVideo) selectFields.push('kyc_video');
      
      // Check if user exists with this phone number
      const [existing] = await pool.query(`SELECT ${selectFields.join(', ')} FROM users WHERE phone = ?`, [phone]);
      
      if (!existing.length) {
        return res.status(404).json({ message: 'Phone number not registered. Please create an account first.' });
      }
      
      const user = existing[0];
      
      const token = jwt.sign(
        { sub: user.id, email: user.email, role: user.role || 'user' }, 
        config.jwtSecret, 
        { expiresIn: '7d' }
      );
      
      return res.json({ 
        token, 
        user: { 
          id: user.id, 
          email: user.email,
          name: user.name,
          phone: user.phone,
          location: user.location,
          kyc_video: user.kyc_video || null,
          role: user.role || 'user'
        } 
      });
    } catch (err) {
      console.error('Login phone OTP error:', err);
      const message = err?.message || 'Login failed';
      return res.status(500).json({ message });
    }
  }
);

// Simple authentication by phone only (for frontend-validated OTP flows)
router.post(
  '/auth-by-phone',
  body('phone')
    .notEmpty().withMessage('Phone number is required')
    .matches(/^[6-9]\d{9}$/).withMessage('Enter a valid 10-digit Indian phone number'),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    
    const { phone } = req.body;
    
    try {
      // Check column availability
      const [cols] = await pool.query(
        'SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = "users"',
        [config.db.database]
      );
      
      const columnNames = cols.map((c) => c.COLUMN_NAME);
      const hasKycVideo = columnNames.includes('kyc_video');
      
      const selectFields = ['id', 'email', 'name', 'phone', 'location', 'role'];
      if (hasKycVideo) selectFields.push('kyc_video');
      
      // Check if user exists with this phone number
      const [existing] = await pool.query(`SELECT ${selectFields.join(', ')} FROM users WHERE phone = ?`, [phone]);
      
      if (!existing.length) {
        return res.status(404).json({ message: 'Phone number not registered. Please create an account first.' });
      }
      
      const user = existing[0];
      
      const token = jwt.sign(
        { sub: user.id, email: user.email, role: user.role || 'user' }, 
        config.jwtSecret, 
        { expiresIn: '7d' }
      );
      
      return res.json({ 
        token, 
        user: { 
          id: user.id, 
          email: user.email,
          name: user.name,
          phone: user.phone,
          location: user.location,
          kyc_video: user.kyc_video || null,
          role: user.role || 'user'
        } 
      });
    } catch (err) {
      console.error('Auth by phone error:', err);
      const message = err?.message || 'Authentication failed';
      return res.status(500).json({ message });
    }
  }
);

// Update KYC video for authenticated user
router.put(
  '/update-kyc-video',
  authenticate,
  body('kyc_video')
    .notEmpty().withMessage('KYC video is required')
    .isString().withMessage('KYC video must be a valid string'),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    
    const userId = req.user?.sub;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });
    
    const { kyc_video } = req.body;
    
    try {
      // Check if kyc_video column exists
      const [cols] = await pool.query(
        'SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = "users"',
        [config.db.database]
      );
      
      const columnNames = cols.map((c) => c.COLUMN_NAME);
      const hasKycVideo = columnNames.includes('kyc_video');
      
      if (!hasKycVideo) {
        return res.status(400).json({ message: 'KYC video field not available in database' });
      }
      
      await pool.query('UPDATE users SET kyc_video = ? WHERE id = ?', [kyc_video, userId]);
      
      return res.json({ 
        success: true, 
        message: 'KYC video updated successfully',
        kyc_video 
      });
    } catch (err) {
      console.error('Update KYC video error:', err);
      return res.status(500).json({ message: 'Failed to update KYC video' });
    }
  }
);

router.post('/logout', (req, res) => {
  return res.json({ success: true });
});

export default router;