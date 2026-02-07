import { pool } from '../config/db.js';

export async function storeOTP(phone, otp, expiryMinutes = 5) {
  try {
    const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000);
    
    // Create table if it doesn't exist
    await pool.query(`
      CREATE TABLE IF NOT EXISTS otps (
        id INT AUTO_INCREMENT PRIMARY KEY,
        phone VARCHAR(20) NOT NULL,
        otp VARCHAR(10) NOT NULL,
        expires_at DATETIME NOT NULL,
        used BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_phone (phone),
        INDEX idx_expires (expires_at)
      )
    `);
    
    // Store the OTP
    await pool.query(
      'INSERT INTO otps (phone, otp, expires_at) VALUES (?, ?, ?)',
      [phone, otp, expiresAt]
    );
    
    return { success: true };
  } catch (error) {
    console.error('Error storing OTP:', error);
    throw new Error('Failed to store OTP');
  }
}

export async function validateOTP(phone, otp) {
  try {
    // Clean up expired OTPs first
    await pool.query('DELETE FROM otps WHERE expires_at < NOW()');
    
    // Find the most recent valid OTP for this phone number
    const [rows] = await pool.query(
      'SELECT * FROM otps WHERE phone = ? AND used = FALSE AND expires_at > NOW() ORDER BY created_at DESC LIMIT 1',
      [phone]
    );
    
    if (rows.length === 0) {
      return { valid: false, message: 'No valid OTP found' };
    }
    
    const storedOtp = rows[0];
    
    // Check if OTP matches
    if (storedOtp.otp !== otp) {
      return { valid: false, message: 'Invalid OTP' };
    }
    
    // Mark OTP as used
    await pool.query('UPDATE otps SET used = TRUE WHERE id = ?', [storedOtp.id]);
    
    return { valid: true, message: 'OTP verified successfully' };
  } catch (error) {
    console.error('Error validating OTP:', error);
    return { valid: false, message: 'Failed to validate OTP' };
  }
}