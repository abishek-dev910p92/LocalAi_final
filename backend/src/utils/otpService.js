import { config } from '../config/env.js';

let twoFactor;
if (config.twoFactorApiKey) {
  try {
    twoFactor = require('2factor');
  } catch (error) {
    console.warn('2factor package not available, SMS functionality disabled');
  }
}

export async function sendOTP(phone, otp) {
  if (!twoFactor || !config.twoFactorApiKey) {
    console.log('2Factor API not configured, skipping SMS');
    return { success: true, message: 'SMS skipped (no API key)' };
  }

  try {
    const client = new twoFactor(config.twoFactorApiKey);
    
    // Use AUTOGEN endpoint for automatic OTP generation and sending
    const result = await client.sendOTP(phone, {
      otp: otp,
      sender: 'TFCTOR'
    });
    
    console.log('2Factor API response:', result);
    return { success: true, message: 'OTP sent successfully' };
  } catch (error) {
    console.error('2Factor API error:', error);
    throw new Error('Failed to send OTP via SMS');
  }
}

export function generateOTP() {
  // Generate a 6-digit OTP by default (can be changed to any length)
  return Math.floor(100000 + Math.random() * 900000).toString();
}