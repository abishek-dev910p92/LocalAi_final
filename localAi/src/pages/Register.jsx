import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, ArrowRight, CheckCircle, Phone, Check, Key } from 'lucide-react';
import SmartLocationSelector from '../components/SmartLocationSelector';
import FaceVideoRecorder from '../components/FaceVideoRecorder';
import KycVideoUploader from '../components/KycVideoUploader';
import Logo from '../assets/images/logo.png';
import { API_BASE } from '../utils/api.js';

const Register = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    location: '',
    rememberMe: false
  });
  const [otp, setOtp] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [isOtpModalOpen, setIsOtpModalOpen] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [generatedOtp, setGeneratedOtp] = useState(null);
  const [isVideoRecording, setIsVideoRecording] = useState(false);
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isCheckingPhone, setIsCheckingPhone] = useState(false);
  const [phoneCheckError, setPhoneCheckError] = useState('');

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    let processedValue = type === 'checkbox' ? checked : value;
    
    if (name === 'phone') {
      const digits = value.replace(/\D/g, '').slice(0, 10);
      processedValue = digits;
      // Clear phone check error when user starts typing
      if (phoneCheckError) {
        setPhoneCheckError('');
      }
    }
    
    setFormData((prev) => ({ ...prev, [name]: processedValue }));
    
    if (fieldErrors[name]) {
      setFieldErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  /**
   * Test function to verify phone validation with different scenarios
   * This function helps test the phone validation implementation
   * 
   * @async
   * @function testPhoneValidation
   * @param {string} testPhone - Phone number to test
   * @returns {Promise<void>}
   */
  const testPhoneValidation = async (testPhone) => {
    console.log('=== TESTING PHONE VALIDATION ===');
    console.log('Test phone:', testPhone);
    
    try {
      const result = await validatePhoneAvailability(testPhone);
      console.log('Validation result:', result);
      
      if (result.isAvailable) {
        console.log('✅ Phone is available for registration');
      } else {
        console.log('❌ Phone is already registered:', result.message);
      }
      
      if (result.error) {
        console.log('⚠️  Error details:', result.error);
      }
      
    } catch (error) {
      console.error('❌ Validation failed:', error);
    }
    
    console.log('=== TEST COMPLETED ===');
  };

  // Expose test function to window for manual testing
  useEffect(() => {
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      window.testPhoneValidation = testPhoneValidation;
      console.log('🧪 Phone validation test function available. Use testPhoneValidation("7032327702") in console.');
    }
  }, []);

  /**
   * Handles phone number blur event for real-time validation
   * Validates phone format and checks availability when user leaves the phone field
   * 
   * @async
   * @function handlePhoneBlur
   */
  const handlePhoneBlur = async () => {
    const phone = formData.phone.trim();
    
    // Only validate if phone is complete (10 digits)
    if (phone && phone.length === 10 && /^[6-9]\d{9}$/.test(phone)) {
      console.log('Phone field lost focus, checking availability...');
      
      // Quick format validation without backend call
      const phoneValidation = await validatePhoneAvailability(phone);
      
      if (!phoneValidation.isAvailable) {
        setPhoneCheckError(phoneValidation.message);
      } else {
        setPhoneCheckError(''); // Clear any previous errors
      }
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

  const validateFormFields = () => {
    const nextFieldErrors = {};
    const name = formData.name.trim();
    const phone = formData.phone.trim();
    const location = formData.location.trim();

    if (!name) nextFieldErrors.name = 'Name is required';
    else if (name.length < 2) nextFieldErrors.name = 'Name must be at least 2 characters';
    
    if (!phone) nextFieldErrors.phone = 'Phone number is required';
    else if (!/^[6-9]\d{9}$/.test(phone)) nextFieldErrors.phone = 'Enter a valid 10-digit Indian phone number (starting with 6-9)';
    
    if (!location) nextFieldErrors.location = 'Location is required';

    return nextFieldErrors;
  };

  /**
   * Validates if a phone number is available for registration by checking against the backend.
   * Provides immediate feedback to users if the phone is already registered.
   * 
   * @async
   * @function validatePhoneAvailability
   * @param {string} phoneNumber - The phone number to validate (10 digits, Indian format)
   * @returns {Promise<{isAvailable: boolean, message: string, error?: string}>} 
   *          Returns an object with availability status and user-friendly message
   *          - isAvailable: true if phone can be used for registration
   *          - message: User-friendly status message
   *          - error: Error details if validation failed (optional)
   * 
   * @example
   * const result = await validatePhoneAvailability('7032327702');
   * if (result.isAvailable) {
   *   // Proceed with OTP sending
   * } else {
   *   // Show result.message to user
   * }
   */
  const validatePhoneAvailability = async (phoneNumber) => {
    // Validate phone format first
    if (!phoneNumber || !/^[6-9]\d{9}$/.test(phoneNumber)) {
      return {
        isAvailable: false,
        message: 'Please enter a valid 10-digit Indian phone number'
      };
    }

    setIsCheckingPhone(true);
    setPhoneCheckError('');
    setError(null); // Clear any previous errors

    try {
      console.log('Checking phone availability:', phoneNumber);
      
      const response = await fetch(`${API_BASE}/api/auth/check-phone`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({ phone: phoneNumber.trim() }),
        credentials: 'include'
      });

      let responseData = null;
      try {
        responseData = await response.json();
        console.log('Phone check response:', responseData);
      } catch (parseErr) {
        console.error('Failed to parse phone check response:', parseErr);
        const responseText = await response.text();
        console.log('Phone check raw response:', responseText);
        
        return {
          isAvailable: false,
          message: 'Unable to validate phone number. Please try again.',
          error: 'Invalid server response format'
        };
      }

      // Handle different response formats from backend
      const phoneExists = response.ok && responseData && responseData.registered === true;

      if (phoneExists) {
        return {
          isAvailable: false,
          message: 'This phone number is already registered. Please sign in to your existing account or use a different number.'
        };
      }

      // Phone is available
      return {
        isAvailable: true,
        message: 'Phone number is available for registration'
      };

    } catch (networkError) {
      console.error('Phone validation network error:', networkError);
      return {
        isAvailable: false,
        message: 'Network error while checking phone number. Please check your connection and try again.',
        error: networkError.message
      };
    } finally {
      setIsCheckingPhone(false);
    }
  };

  const sendOTP = async () => {
    const validationErrors = validateFormFields();
    
    if (Object.keys(validationErrors).length) {
      setFieldErrors(validationErrors);
      return false;
    }

    setIsLoading(true);
    setError(null);
    setSuccess(null);
    setPhoneCheckError(''); // Clear previous phone check errors

    try {
      // Step 1: Validate phone availability with pre-validation
      console.log('Starting phone pre-validation...');
      const phoneValidation = await validatePhoneAvailability(formData.phone.trim());
      
      if (!phoneValidation.isAvailable) {
        // Phone number is already registered - show inline error
        setPhoneCheckError(phoneValidation.message);
        setIsLoading(false);
        return false;
      }

      console.log('Phone validation passed, proceeding with OTP...');

      // Step 2: Generate OTP (4-digit)
      const generatedOtpCode = String(Math.floor(1000 + Math.random() * 9000));
      console.log('Generated OTP:', generatedOtpCode);
      setGeneratedOtp(generatedOtpCode);

      // Step 3: Use 2factor API to send OTP
      const TWO_FACTOR_API_KEY = '137744c7-fb83-11f0-a6b2-0200cd936042';
      const url = `https://2factor.in/API/V1/${TWO_FACTOR_API_KEY}/SMS/${formData.phone.trim()}/${generatedOtpCode}`;
      
      console.log('Sending OTP to:', formData.phone.trim());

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
        setIsOtpModalOpen(true);
        setSuccess('OTP sent successfully to your phone');
        setOtp('');
        setIsLoading(false);
        return true;
      } else if (response.ok) {
        // If response is 200 OK, treat as success even if parsing failed
        setIsOtpSent(true);
        setIsOtpModalOpen(true);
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const validationErrors = validateFormFields();
    if (Object.keys(validationErrors).length) {
      setFieldErrors(validationErrors);
      return;
    }

    if (!isOtpSent) {
      await sendOTP();
      return;
    }
  };

   const handleOtpVerify = async () => {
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

    // OTP verified successfully, now show video recording
    setIsOtpModalOpen(false);
    setIsVideoRecording(true);
    setIsVerifyingOtp(false);
    setSuccess('OTP verified! Now recording a short video for face verification...');
  };

  const handleVideoRecorded = async (videoBlob) => {
    setIsVideoRecording(false);
    
    // Now proceed with registration including video
    await completeRegistration(videoBlob);
  };

  const uploadKycVideo = async (videoBlob) => {
    setIsUploadingVideo(true);
    setUploadProgress(0);
    setError(null);

    try {
      const videoFormData = new FormData();
      videoFormData.append('video', videoBlob, 'kyc-video.webm');
      videoFormData.append('purpose', 'registration');

      console.log('=== UPLOADING KYC VIDEO ===');
      console.log('Video size:', videoBlob.size, 'bytes');
      console.log('Video type:', videoBlob.type);
      console.log('Upload URL:', `${API_BASE}/api/kyc/upload-video`);

      // Create XMLHttpRequest for progress tracking
      return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        
        // Add timeout for better error handling
        xhr.timeout = 30000; // 30 seconds timeout
        
        // Progress tracking
        xhr.upload.addEventListener('progress', (event) => {
          if (event.lengthComputable) {
            const progress = Math.round((event.loaded / event.total) * 100);
            setUploadProgress(progress);
            console.log(`Upload progress: ${progress}%`);
          }
        });

        // Handle successful upload
        xhr.addEventListener('load', () => {
          console.log('Upload completed with status:', xhr.status);
          console.log('Response:', xhr.responseText);
          
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              const response = JSON.parse(xhr.responseText);
              console.log('Upload response:', response);
              
              if (response.success) {
                console.log('=== KYC VIDEO UPLOADED SUCCESSFULLY ===');
                console.log('Video path:', response.data.path);
                resolve(response.data.path);
              } else {
                reject(new Error(response.message || 'Video upload was not successful'));
              }
            } catch (parseError) {
              console.error('Failed to parse response:', parseError);
              reject(new Error('Invalid server response'));
            }
          } else {
            try {
              const errorResponse = JSON.parse(xhr.responseText);
              reject(new Error(errorResponse.message || `Upload failed with status ${xhr.status}`));
            } catch {
              reject(new Error(`Upload failed with status ${xhr.status}`));
            }
          }
        });

        // Handle network errors
        xhr.addEventListener('error', (event) => {
          console.error('=== NETWORK ERROR DURING UPLOAD ===');
          console.error('Event:', event);
          console.error('XHR status:', xhr.status);
          console.error('XHR readyState:', xhr.readyState);
          console.error('XHR responseText:', xhr.responseText);
          console.error('XHR responseURL:', xhr.responseURL);
          console.error('Network error details:', {
            status: xhr.status,
            statusText: xhr.statusText,
            responseType: xhr.responseType,
            response: xhr.response,
            responseText: xhr.responseText
          });
          reject(new Error('Network error during upload. Please check your connection and try again.'));
        });

        // Handle timeout
        xhr.addEventListener('timeout', () => {
          console.error('Upload timeout after 30 seconds');
          reject(new Error('Upload timeout. Please try again with a smaller file or check your connection.'));
        });

        // Handle abort
        xhr.addEventListener('abort', () => {
          console.error('Upload was aborted');
          reject(new Error('Upload was cancelled'));
        });

        // Configure and send request
        console.log('Opening connection to:', `${API_BASE}/api/kyc/upload-video`);
        xhr.open('POST', `${API_BASE}/api/kyc/upload-video`);
        xhr.withCredentials = true;
        
        // Add additional headers for better debugging
        xhr.setRequestHeader('Accept', 'application/json');
        
        console.log('Sending request...');
        console.log('FormData contents:');
        for (let [key, value] of videoFormData.entries()) {
          console.log(`${key}:`, value);
        }
        
        xhr.send(videoFormData);
        console.log('Request sent');
      });

    } catch (error) {
      console.error('KYC Video Upload Error:', error);
      throw error;
    } finally {
      setIsUploadingVideo(false);
      setUploadProgress(0);
    }
  };

  const completeRegistration = async (videoBlob) => {
    setIsLoading(true);
    setError(null);

    try {
      // Test backend connection first
      console.log('=== TESTING BACKEND CONNECTION ===');
      try {
        const testResponse = await fetch(`${API_BASE}/api/kyc/upload-video`, {
          method: 'GET',
          headers: {
            'Accept': 'application/json',
          },
          credentials: 'include'
        });
        console.log('Backend connection test result:', testResponse.status);
        if (!testResponse.ok) {
          console.warn('Backend test failed, but continuing with upload...');
        }
      } catch (connectionError) {
        console.error('Backend connection test failed:', connectionError);
        console.error('Connection error details:', connectionError.message);
      }

      let kycVideoPath = null;

      // Step 1: Upload KYC video if provided
      if (videoBlob) {
        try {
          kycVideoPath = await uploadKycVideo(videoBlob);
        } catch (uploadError) {
          console.error('=== VIDEO UPLOAD FAILED ===');
          console.error('Upload error details:', uploadError);
          console.error('Error message:', uploadError.message);
          console.error('Error stack:', uploadError.stack);
          
          let errorMessage = 'Video upload failed';
          if (uploadError.message.includes('Network error')) {
            errorMessage = 'Network error during upload. Please check your internet connection and try again.';
          } else if (uploadError.message.includes('timeout')) {
            errorMessage = 'Upload timeout. The file might be too large or your connection too slow.';
          } else if (uploadError.message.includes('status 404')) {
            errorMessage = 'Upload service not found. Please try again later.';
          } else if (uploadError.message.includes('status 413')) {
            errorMessage = 'File too large. Please select a smaller video file.';
          } else if (uploadError.message.includes('status 500')) {
            errorMessage = 'Server error during upload. Please try again later.';
          } else {
            errorMessage = uploadError.message;
          }
          
          setError(`Video upload failed: ${errorMessage}. Please try recording again.`);
          setIsVerifyingOtp(false);
          return;
        }
      }

      // Step 2: Submit registration with video path
      const registrationData = {
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        location: formData.location.trim(),
        kyc_video: kycVideoPath || ''
      };

      console.log('=== SUBMITTING REGISTRATION ===');
      console.log('Registration data:', registrationData);

      const registerResponse = await fetch(`${API_BASE}/api/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(registrationData),
        credentials: 'include'
      });

      const registerData = await registerResponse.json();
      console.log('Register response:', registerData);

      if (!registerResponse.ok) {
        setError(registerData.message || `Registration failed (Status: ${registerResponse.status})`);
        setIsVerifyingOtp(false);
        return;
      }

      // Success
      console.log('=== REGISTRATION SUCCESS ===');
      console.log('User Data:', registerData?.user);
      console.log('Token:', registerData?.token ? 'Received' : 'Not received');

      if (registerData?.token) {
        localStorage.setItem('authToken', registerData.token);
        console.log('Auth token stored');
      }

      setSuccess('Account created successfully! Redirecting...');
      setIsVideoRecording(false);

      // Reset form
      setFormData({
        name: '',
        phone: '',
        location: '',
        rememberMe: false
      });
      setOtp('');
      setIsOtpSent(false);
      setGeneratedOtp(null);

      setTimeout(() => {
        navigate('/', { replace: true });
      }, 2000);
    } catch (err) {
      console.error('=== REGISTRATION EXCEPTION ===');
      console.error('Error Name:', err.name);
      console.error('Error Message:', err.message);
      console.error('Error Stack:', err.stack);
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setIsLoading(false);
      setIsUploadingVideo(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col lg:flex-row">
      {/* Left Side - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex-col justify-between p-12 relative overflow-hidden">
        <div className="absolute inset-0 opacity-5">
          <div className="absolute top-0 left-0 w-96 h-96 bg-white rounded-full mix-blend-multiply filter blur-3xl"></div>
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-white rounded-full mix-blend-multiply filter blur-3xl"></div>
        </div>

        <div className="relative z-10">
          <div className="mb-16 bg-white rounded p-4 inline-block">
            <Link to="/" className="block">
            <img src={Logo} alt="LocalAI Logo" style={{ width: '140px', height: 'auto' }} />
            </Link>
          </div>

          <div>
            <h1 className="text-5xl font-bold text-white mb-4 leading-tight">
              Join Our<br />Community
            </h1>
            <p className="text-xl text-gray-300 leading-relaxed">
              Become a citizen journalist and help uncover truth. Report incidents, share stories, and make a difference.
            </p>
          </div>
        </div>

        <div className="relative z-10 space-y-4">
          <div className="flex items-start gap-3">
            <CheckCircle size={20} className="text-white flex-shrink-0 mt-1" />
            <div>
              <p className="text-white font-semibold">Free to Join</p>
              <p className="text-gray-400 text-sm">No hidden fees or premium requirements</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <CheckCircle size={20} className="text-white flex-shrink-0 mt-1" />
            <div>
              <p className="text-white font-semibold">Verified Network</p>
              <p className="text-gray-400 text-sm">Connect with trusted journalists worldwide</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <CheckCircle size={20} className="text-white flex-shrink-0 mt-1" />
            <div>
              <p className="text-white font-semibold">Complete Privacy</p>
              <p className="text-gray-400 text-sm">End-to-end encryption for all reports</p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col justify-center px-6 sm:px-8 lg:px-12 py-8 sm:py-12">
        <div className="w-full max-w-sm mx-auto lg:mx-0">
          <div className="lg:hidden mb-8 flex items-center justify-center">
            <Link to="/" className="block">
            <img src={Logo} alt="LocalAI Logo" style={{ width: '140px', height: 'auto' }} />
            </Link>
          </div>

          <div className="mb-8 lg:mb-10">
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-2">
              Create Account
            </h2>
            <p className="text-slate-600">
              Join thousands of citizen journalists reporting breaking news.
            </p>
          </div>

          {error && (
            <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded mb-6">
              <p className="text-sm text-red-700 font-medium mb-2">{error}</p>
              {error.includes('already registered') && (
                <p className="text-sm text-red-600">
                  <Link to="/login" className="text-red-700 hover:text-red-900 font-medium underline">
                    Click here to sign in to your existing account
                  </Link>
                </p>
              )}
            </div>
          )}

          {success && (
            <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded mb-6">
              <p className="text-sm text-green-700 font-medium flex items-center gap-2">
                <Check size={16} />
                {success}
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Name Field */}
            <div>
              <label htmlFor="name" className="block text-sm font-semibold text-slate-900 mb-3">
                Full Name
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <User size={18} className="text-slate-400 group-focus-within:text-slate-900 transition-colors" />
                </div>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  disabled={isOtpSent}
                  className={`w-full pl-12 pr-4 py-3 border-2 rounded-lg bg-white text-slate-900 placeholder-slate-400 transition-all duration-200 focus:outline-none ${
                    fieldErrors.name 
                      ? 'border-red-300 focus:border-red-500 focus:ring-2 focus:ring-red-200' 
                      : 'border-slate-200 focus:border-slate-900 focus:ring-2 focus:ring-slate-100'
                  } ${isOtpSent ? 'opacity-50 cursor-not-allowed' : ''}`}
                  placeholder="John Doe"
                  aria-invalid={!!fieldErrors.name}
                  aria-describedby={fieldErrors.name ? 'name-error' : undefined}
                />
              </div>
              {fieldErrors.name && (
                <p id="name-error" role="alert" className="text-sm text-red-600 mt-2 flex items-center gap-1">
                  <span className="text-red-500">●</span> {fieldErrors.name}
                </p>
              )}
            </div>

            {/* Phone Number Field */}
            <div>
              <label htmlFor="phone" className="block text-sm font-semibold text-slate-900 mb-3">
                Phone Number
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Phone size={18} className="text-slate-400 group-focus-within:text-slate-900 transition-colors" />
                </div>
                <input
                  type="tel"
                  id="phone"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  onBlur={handlePhoneBlur}
                  disabled={isOtpSent}
                  maxLength="10"
                  inputMode="numeric"
                  className={`w-full pl-12 pr-4 py-3 border-2 rounded-lg bg-white text-slate-900 placeholder-slate-400 transition-all duration-200 focus:outline-none ${
                    fieldErrors.phone || phoneCheckError
                      ? 'border-red-300 focus:border-red-500 focus:ring-2 focus:ring-red-200' 
                      : 'border-slate-200 focus:border-slate-900 focus:ring-2 focus:ring-slate-100'
                  } ${isOtpSent ? 'opacity-50 cursor-not-allowed' : ''}`}
                  placeholder="9874563210"
                  aria-invalid={!!fieldErrors.phone || !!phoneCheckError}
                  aria-describedby={fieldErrors.phone ? 'phone-error' : phoneCheckError ? 'phone-check-error' : undefined}
                />
                {isCheckingPhone && (
                  <div className="absolute inset-y-0 right-0 pr-4 flex items-center">
                    <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                  </div>
                )}
              </div>
              {fieldErrors.phone && (
                <p id="phone-error" role="alert" className="text-sm text-red-600 mt-2 flex items-center gap-1">
                  <span className="text-red-500">●</span> {fieldErrors.phone}
                </p>
              )}
              {phoneCheckError && !fieldErrors.phone && (
                <p id="phone-check-error" role="alert" className="text-sm text-red-600 mt-2 flex items-center gap-1">
                  <span className="text-red-500">●</span> {phoneCheckError}
                </p>
              )}
              {!fieldErrors.phone && !phoneCheckError && formData.phone.length === 10 && (
                <p className="text-sm text-green-600 mt-2 flex items-center gap-1">
                  <Check size={16} className="text-green-500" />
                  Phone number is valid
                </p>
              )}
            </div>

            {/* Location Field */}
            <div>
              <label htmlFor="location" className="block text-sm font-semibold text-slate-900 mb-3">
                Location <span className="text-red-500">*</span>
              </label>
              <SmartLocationSelector
                value={formData.location}
                onLocationChange={(location) => {
                  if (!isOtpSent) {
                    setFormData(prev => ({ ...prev, location }));
                    if (fieldErrors.location) {
                      setFieldErrors(prev => ({ ...prev, location: '' }));
                    }
                  }
                }}
                disabled={isOtpSent}
              />
              {formData.location && (
                <p className="text-xs text-slate-500 mt-2">
                  Selected location: <span className="font-semibold text-slate-700">{formData.location}</span>
                </p>
              )}
              {fieldErrors.location && (
                <p id="location-error" role="alert" className="text-sm text-red-600 mt-2 flex items-center gap-1">
                  <span className="text-red-500">●</span> {fieldErrors.location}
                </p>
              )}
            </div>

            {/* Remember Me Checkbox */}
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

            <button
              type="submit"
              disabled={isLoading || isUploadingVideo || isCheckingPhone || (formData.phone.length === 10 && phoneCheckError)}
              className="w-full bg-slate-900 hover:bg-slate-800 disabled:bg-slate-600 text-white font-semibold py-3 px-4 rounded-lg transition-all duration-200 flex items-center justify-center gap-2 hover:shadow-lg hover:shadow-slate-900/10 mt-8 disabled:cursor-not-allowed"
            >
              {isLoading || isUploadingVideo || isCheckingPhone ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>
                    {isCheckingPhone ? 'Checking Phone...' : 
                     isUploadingVideo ? 'Uploading Video...' : 
                     'Sending OTP...'}
                  </span>
                </>
              ) : (
                <>
                  <span>{isOtpSent ? 'OTP Sent' : 'Send OTP'}</span>
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          {/* Video Recording Modal */}
          {isVideoRecording && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
              <KycVideoUploader
                onVideoSelected={handleVideoRecorded}
                onCancel={() => {
                  setIsVideoRecording(false);
                  setIsOtpModalOpen(true);
                }}
              />
            </div>
          )}

          {/* Video Upload Progress Modal */}
          {isUploadingVideo && (
            <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/70">
              <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-8 mx-4">
                <div className="text-center">
                  <div className="w-16 h-16 mx-auto mb-4 bg-blue-100 rounded-full flex items-center justify-center">
                    <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-2">Uploading KYC Video</h3>
                  <p className="text-slate-600 mb-6">Please wait while we upload your verification video...</p>
                  
                  <div className="w-full bg-gray-200 rounded-full h-3 mb-2">
                    <div 
                      className="bg-blue-500 h-3 rounded-full transition-all duration-300 ease-out"
                      style={{ width: `${uploadProgress}%` }}
                    ></div>
                  </div>
                  <p className="text-sm text-slate-500">{uploadProgress}% complete</p>
                  
                  {uploadProgress === 0 && (
                    <p className="text-xs text-slate-400 mt-2">Initializing upload...</p>
                  )}
                  {uploadProgress > 0 && uploadProgress < 100 && (
                    <p className="text-xs text-slate-400 mt-2">Uploading... Do not close this window</p>
                  )}
                  {uploadProgress === 100 && (
                    <p className="text-xs text-green-600 mt-2">Processing video...</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* OTP Modal */}
          {isOtpModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
              <div className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6 mx-4">
                <h3 className="text-lg font-semibold text-slate-900 mb-2">Verify OTP</h3>
                <p className="text-sm text-slate-600 mb-4">
                  Enter the 4-digit code sent to {formData.phone}
                </p>

                {error && (
                  <div className="bg-red-50 border-l-4 border-red-500 p-3 rounded mb-4">
                    <p className="text-sm text-red-700">{error}</p>
                  </div>
                )}

                <div className="mb-6">
                  <label htmlFor="otp" className="block text-sm font-semibold text-slate-900 mb-3">
                    OTP
                  </label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <Key size={18} className="text-slate-400 group-focus-within:text-slate-900 transition-colors" />
                    </div>
                    <input
                      type="text"
                      id="otp"
                      value={otp}
                      onChange={handleOtpChange}
                      maxLength="4"
                      inputMode="numeric"
                      className={`w-full pl-12 pr-4 py-3 border-2 rounded-lg bg-white text-slate-900 placeholder-slate-400 transition-all duration-200 focus:outline-none text-center text-2xl tracking-widest font-semibold ${
                        fieldErrors.otp 
                          ? 'border-red-300 focus:border-red-500 focus:ring-2 focus:ring-red-200' 
                          : 'border-slate-200 focus:border-slate-900 focus:ring-2 focus:ring-slate-100'
                      }`}
                      placeholder="0000"
                      aria-invalid={!!fieldErrors.otp}
                      aria-describedby={fieldErrors.otp ? 'otp-error' : undefined}
                      disabled={isVerifyingOtp}
                      autoFocus
                    />
                  </div>
                  {fieldErrors.otp && (
                    <p id="otp-error" role="alert" className="text-sm text-red-600 mt-2 flex items-center gap-1">
                      <span className="text-red-500">●</span> {fieldErrors.otp}
                    </p>
                  )}
                </div>

                {/* Debug info - TESTING MODE */}
                {/* {generatedOtp && (
                  <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded">
                    <p className="text-sm text-yellow-800 font-semibold">Debug: OTP = {generatedOtp}</p>
                    <p className="text-xs text-yellow-700 mt-1">Testing Mode - API Disabled</p>
                  </div>
                )} */}

                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 disabled:opacity-50 disabled:cursor-not-allowed"
                    onClick={() => {
                      setIsOtpModalOpen(false);
                      setIsOtpSent(false);
                      setOtp('');
                      setError(null);
                      setFieldErrors({});
                    }}
                    disabled={isVerifyingOtp}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="px-6 py-2 text-sm font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:bg-slate-600 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                    onClick={handleOtpVerify}
                    disabled={isVerifyingOtp || !otp}
                  >
                    {isVerifyingOtp ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        <span>Verifying...</span>
                      </>
                    ) : (
                      <>
                        <Check size={16} />
                        <span>Verify & Register</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Divider */}
          <div className="mt-8 mb-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-slate-500 font-medium">Already a member?</span>
              </div>
            </div>
          </div>

          {/* Sign In Link */}
          <div className="text-center">
            <p className="text-slate-600 mb-4">
              Sign in to your existing account
            </p>
            <Link
              to="/login"
              className="inline-block w-full py-3 px-4 border-2 border-slate-900 text-slate-900 font-semibold rounded-lg hover:bg-slate-50 transition-all duration-200 text-center"
            >
              Sign In Instead
            </Link>
          </div>

          {/* Security Notice */}
          <div className="mt-8 text-center pt-6 border-t border-slate-200">
            <p className="text-xs text-slate-500 flex items-center justify-center gap-2">
              <span>🔒</span>
              <span>Your data is encrypted and secure</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;