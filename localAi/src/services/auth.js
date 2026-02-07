import { apiGet, apiPost } from '../utils/api';

export function login({ email, password }) {
  return apiPost('/api/auth/login', { email, password });
}

export function register({ email, password, name }) {
  return apiPost('/api/auth/register', { email, password, name });
}

export function loginWithOtp({ name, phone, location, otp }) {
  return apiPost('/api/auth/login-otp', { name, phone, location, otp });
}

export function sendOtp(phone) {
  return apiPost('/api/auth/send-otp', { phone });
}

export function registerWithOtp({ name, phone, location, otp }) {
  return apiPost('/api/auth/login-otp', { name, phone, location, otp });
}

export function getSession() {
  return apiGet('/api/auth/me');
}

export function logout() {
  return apiPost('/api/auth/logout', {});
}

