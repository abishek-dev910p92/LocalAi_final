import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock, ArrowRight, CheckCircle } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { API_BASE } from '../utils/api.js';
import Logo from '../assets/images/logo.png';

const Login = () => {
  const auth = useAuth();
  const [formData, setFormData] = useState({
    phone: '',
    rememberMe: false
  });
  const [otp, setOtp] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();
  const [fieldErrors, setFieldErrors] = useState({});
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [generatedOtp, setGeneratedOtp] = useState(null);

  useEffect(() => {
    if (auth.status === 'authenticated' && auth.user) {
      const from = location.state?.from;
      navigate(typeof from === 'string' && from.startsWith('/') ? from : '/', { replace: true });
    }
  }, [auth.status, auth.user, location.state, navigate]);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    let processedValue = type === 'checkbox' ? checked : value;
    
    if (name === 'phone') {
      const digits = value.replace(/\D/g, '').slice(0, 10);
      processedValue = digits;
    }
    
    setFormData(prev => ({
      ...prev,
      [name]: processedValue
    }));
    // Clear field error when user starts typing
    if (fieldErrors[name]) {
      setFieldErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const sendOTP = async () => {
    setError(null);
    setSuccess(null);
    
    // Validate phone number
    const phone = formData.phone.trim();
    if (!phone) {
      setFieldErrors(prev => ({ ...prev, phone: 'Phone number is required' }));
      return false;
    }
    if (!/^[6-9]\d{9}$/.test(phone)) {
      setFieldErrors(prev => ({ ...prev, phone: 'Enter a valid 10-digit Indian phone number (starting with 6-9)' }));
      return false;
    }

    setIsLoading(true);

    try {
      // First check if phone is registered
      const checkResponse = await fetch('http://localhost:5000/api/auth/check-phone', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({ phone })
      });

      const checkData = await checkResponse.json();
      
      if (!checkResponse.ok) {
        setError(checkData?.message || 'Failed to check phone number');
        setIsLoading(false);
        return false;
      }

      if (!checkData.registered) {
        setError('Phone number not registered. Please create an account first.');
        setIsLoading(false);
        return false;
      }

      // Generate OTP (4-digit)
      const generatedOtpCode = String(Math.floor(1000 + Math.random() * 9000));
      //console.log('Generated OTP:', generatedOtpCode);
      setGeneratedOtp(generatedOtpCode);

      // Use 2factor API to send OTP
      const TWO_FACTOR_API_KEY = '137744c7-fb83-11f0-a6b2-0200cd936042';
      const url = `https://2factor.in/API/V1/${TWO_FACTOR_API_KEY}/SMS/${phone}/${generatedOtpCode}`;
      
      console.log('Sending OTP to:', phone);

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Accept': 'application/json'
        }
      });

      console.log('Response status:', response.status);

      // Parse response
      const responseText = await response.text();
      console.log('Raw response:', responseText);

      let data = null;
      if (responseText) {
        try {
          data = JSON.parse(responseText);
          console.log('Parsed response:', data);
        } catch (parseErr) {
          console.error('Failed to parse response:', parseErr);
          // If we can't parse JSON but status is 200, assume success
          if (response.status === 200) {
            data = { Status: 'Success', Details: 'OTP Sent' };
          }
        }
      }

      // Check success condition
      if (response.ok && data && data.Status === 'Success') {
        setIsOtpSent(true);
        setSuccess('OTP sent successfully to your phone');
        setOtp('');
        setIsLoading(false);
        return true;
      } else if (response.ok) {
        // If response is 200 OK, treat as success even if parsing failed
        setIsOtpSent(true);
        setSuccess('OTP sent successfully to your phone');
        setOtp('');
        setIsLoading(false);
        return true;
      } else {
        const errorMsg = data?.Details || `Failed to send OTP (Status: ${response.status})`;
        setError(errorMsg);
        setIsLoading(false);
        return false;
      }

    } catch (err) {
      console.error('Send OTP Error:', err);
      setError(err.message || 'Failed to send OTP. Please try again.');
      setIsLoading(false);
      return false;
    }
  };

  const handleOtpChange = (e) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 4);
    setOtp(value);
    if (fieldErrors.otp) {
      setFieldErrors(prev => ({
        ...prev,
        otp: ''
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!isOtpSent) {
      // First step: Send OTP
      await sendOTP();
      return;
    }
    
    // Second step: Verify OTP and login
    setIsVerifyingOtp(true);
    setError(null);
    setFieldErrors(prev => ({ ...prev, otp: '' }));

    const otpValue = otp.trim();
    if (!otpValue) {
      setFieldErrors(prev => ({ ...prev, otp: 'OTP is required' }));
      setIsVerifyingOtp(false);
      return;
    }

    // Check if entered OTP matches generated OTP
    if (otpValue !== generatedOtp) {
      setFieldErrors(prev => ({ ...prev, otp: 'Invalid OTP. Please try again.' }));
      setIsVerifyingOtp(false);
      return;
    }

    try {
      // First check if phone is registered
      console.log('=== CHECKING PHONE REGISTRATION ===');
      const checkResponse = await fetch(`${API_BASE}/api/auth/check-phone`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({ phone: formData.phone.trim() }),
        credentials: 'include'
      });

      const checkData = await checkResponse.json();
      console.log('Phone check response:', checkData);

      if (!checkResponse.ok) {
        setError(checkData?.message || 'Failed to check phone registration');
        setIsVerifyingOtp(false);
        return;
      }

      if (!checkData.registered) {
        setError('Phone number not registered. Please create an account first.');
        setIsOtpSent(false);
        setIsVerifyingOtp(false);
        return;
      }

      // Phone is registered, now authenticate using phone-only endpoint
       // Since OTP was already validated locally, we don't need backend OTP validation
       console.log('=== AUTHENTICATING USER ===');
       console.log('Phone:', formData.phone.trim());
 
       const authPayload = {
         phone: formData.phone.trim()
       };
 
       const loginResponse = await fetch(`${API_BASE}/api/auth/auth-by-phone`, {
         method: 'POST',
         headers: {
           'Content-Type': 'application/json',
           'Accept': 'application/json'
         },
         body: JSON.stringify(authPayload),
         credentials: 'include'
       });

      const responseText = await loginResponse.text();
      console.log('Raw response:', responseText);

      let loginData = null;
      if (responseText.trim()) {
        loginData = JSON.parse(responseText);
        console.log('Login response:', loginData);
      }

      if (!loginResponse.ok) {
        setError(loginData?.message || `Login failed (Status: ${loginResponse.status})`);
        setIsVerifyingOtp(false);
        return;
      }

      // Success
      console.log('=== LOGIN SUCCESS ===');
      console.log('User Data:', loginData?.user);
      console.log('Token:', loginData?.token ? 'Received' : 'Not received');

      // Use AuthContext to store user data and token
      if (loginData?.token && loginData?.user) {
        // Store authentication data manually since we already verified OTP
        const storage = formData.rememberMe ? localStorage : sessionStorage;
        storage.setItem('localai_token', loginData.token);
        storage.setItem('localai_user', JSON.stringify(loginData.user));
        
        // Force refresh auth context
        auth.refresh();
        console.log('User authenticated via AuthContext');
      } else {
        console.error('Login response missing token or user data:', loginData);
        setError('Login failed: Invalid response from server');
        setIsVerifyingOtp(false);
        return;
      }

      setSuccess('Login successful! Redirecting...');

      // Reset form
      setFormData({
        phone: '',
        rememberMe: false
      });
      setOtp('');
      setIsOtpSent(false);
      setGeneratedOtp(null);

      setTimeout(() => {
        navigate('/', { replace: true });
      }, 2000);
    } catch (err) {
      console.error('=== LOGIN EXCEPTION ===');
      console.error('Error Name:', err.name);
      console.error('Error Message:', err.message);
      console.error('Error Stack:', err.stack);
      setError(err.message || 'Login failed. Please try again.');
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col lg:flex-row">
      {/* Left Side - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex-col justify-between p-12 relative overflow-hidden">
        {/* Decorative elements */}
        <div className="absolute inset-0 opacity-5">
          <div className="absolute top-0 left-0 w-96 h-96 bg-white rounded-full mix-blend-multiply filter blur-3xl"></div>
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-white rounded-full mix-blend-multiply filter blur-3xl"></div>
        </div>

        <div className="relative z-10">
          {/* Logo */}
          <div className="mb-16 bg-white rounded p-4 inline-block">
            <Link to="/" className="block">
            <img src={Logo} alt="LocalAI Logo" style={{ width: '180px', height: 'auto' }} />
            </Link>
          </div>

          {/* Heading */}
          <div>
            <h1 className="text-5xl font-bold text-white mb-4 leading-tight">
              Local News,<br />Global Impact
            </h1>
            <p className="text-xl text-gray-300 leading-relaxed">
              Report, verify, and share breaking news stories with our trusted community of journalists and citizens.
            </p>
          </div>
        </div>

        {/* Features List */}
        <div className="relative z-10 space-y-4">
          <div className="flex items-start gap-3">
            <CheckCircle size={20} className="text-white flex-shrink-0 mt-1" />
            <div>
              <p className="text-white font-semibold">Secure & Encrypted</p>
              <p className="text-gray-400 text-sm">Your data and identity are protected</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <CheckCircle size={20} className="text-white flex-shrink-0 mt-1" />
            <div>
              <p className="text-white font-semibold">Real-time Updates</p>
              <p className="text-gray-400 text-sm">Stay informed with breaking news alerts</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <CheckCircle size={20} className="text-white flex-shrink-0 mt-1" />
            <div>
              <p className="text-white font-semibold">Community Driven</p>
              <p className="text-gray-400 text-sm">Join thousands of active reporters</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="flex-1 flex flex-col justify-center px-6 sm:px-8 lg:px-12 py-8 sm:py-12">
        <div className="w-full max-w-sm mx-auto lg:mx-0">
          {/* Mobile Logo */}
          <div className="lg:hidden mb-8 flex items-center justify-center ">
            <Link to="/" className="block">
            <img src={Logo} alt="LocalAI Logo" style={{ width: '140px', height: 'auto' }} />
            </Link>
          </div>

          {/* Form Header */}
          <div className="mb-8 lg:mb-10">
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-2">
              Sign In
            </h2>
            <p className="text-slate-600">
              Welcome back. Sign in to your account to continue.
            </p>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Phone Number Field */}
            <div>
              <label htmlFor="phone" className="block text-sm font-semibold text-slate-900 mb-3">
                Phone Number
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Mail size={18} className="text-slate-400 group-focus-within:text-slate-900 transition-colors" />
                </div>
                <input
                  type="tel"
                  id="phone"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  className={`w-full pl-12 pr-4 py-3 border-2 rounded-lg bg-white text-slate-900 placeholder-slate-400 transition-all duration-200 focus:outline-none ${
                    fieldErrors.phone 
                      ? 'border-red-300 focus:border-red-500 focus:ring-2 focus:ring-red-200' 
                      : 'border-slate-200 focus:border-slate-900 focus:ring-2 focus:ring-slate-100'
                  }`}
                  placeholder="9876543210"
                  disabled={isOtpSent}
                  required
                />
              </div>
              {fieldErrors.phone && (
                <p className="text-sm text-red-600 mt-2 flex items-center gap-1">
                  <span className="text-red-500">●</span> {fieldErrors.phone}
                </p>
              )}
            </div>

            {/* OTP Field */}
            {isOtpSent && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label htmlFor="otp" className="text-sm font-semibold text-slate-900">
                    Enter OTP
                  </label>
                  <button
                    type="button"
                    onClick={sendOTP}
                    className="text-xs text-slate-600 hover:text-slate-900 transition-colors font-medium"
                    disabled={isLoading}
                  >
                    Resend OTP
                  </button>
                </div>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Lock size={18} className="text-slate-400 group-focus-within:text-slate-900 transition-colors" />
                  </div>
                  <input
                    type="tel"
                    id="otp"
                    name="otp"
                    value={otp}
                    onChange={handleOtpChange}
                    className={`w-full pl-12 pr-4 py-3 border-2 rounded-lg bg-white text-slate-900 placeholder-slate-400 transition-all duration-200 focus:outline-none ${
                      fieldErrors.otp 
                        ? 'border-red-300 focus:border-red-500 focus:ring-2 focus:ring-red-200' 
                        : 'border-slate-200 focus:border-slate-900 focus:ring-2 focus:ring-slate-100'
                    }`}
                    placeholder="Enter 4-digit OTP"
                    maxLength="4"
                    required
                  />
                </div>
                {fieldErrors.otp && (
                  <p className="text-sm text-red-600 mt-2 flex items-center gap-1">
                    <span className="text-red-500">●</span> {fieldErrors.otp}
                  </p>
                )}
              </div>
            )}

            {/* Remember Me */}
            {!isOtpSent && (
              <label className="flex items-center gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  name="rememberMe"
                  checked={formData.rememberMe}
                  onChange={handleInputChange}
                  className="w-5 h-5 border-2 border-slate-300 rounded-lg bg-white cursor-pointer accent-slate-900 transition-colors"
                />
                <span className="text-sm text-slate-600 group-hover:text-slate-900 transition-colors font-medium">
                  Remember me for 30 days
                </span>
              </label>
            )}

            {/* Success Message */}
            {success && (
              <div role="alert" className="bg-green-50 border-l-4 border-green-500 p-4 rounded">
                <p className="text-sm text-green-700">{success}</p>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div role="alert" className="bg-red-50 border-l-4 border-red-500 p-4 rounded">
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading || isVerifyingOtp}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-3 px-4 rounded-lg transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-lg hover:shadow-slate-900/10 mt-8"
            >
              {isLoading || isVerifyingOtp ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>{isOtpSent ? 'Verifying OTP...' : 'Sending OTP...'}</span>
                </>
              ) : (
                <>
                  <span>{isOtpSent ? 'Verify OTP & Login' : 'Send OTP'}</span>
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="mt-8 mb-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-slate-500 font-medium">New here?</span>
              </div>
            </div>
          </div>

          {/* Sign Up Link */}
          <div className="text-center">
            <p className="text-slate-600 mb-4">
              Create an account to get started
            </p>
            <Link
              to="/register"
              className="inline-block w-full py-3 px-4 border-2 border-slate-900 text-slate-900 font-semibold rounded-lg hover:bg-slate-50 transition-all duration-200 text-center"
            >
              Create Account
            </Link>
          </div>

          {/* Security Notice */}
          <div className="mt-8 text-center pt-6 border-t border-slate-200">
            <p className="text-xs text-slate-500 flex items-center justify-center gap-2">
              <span>🔒</span>
              <span>Your connection is secure and encrypted</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
