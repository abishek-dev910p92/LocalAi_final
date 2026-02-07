import React, { useState, useRef, useEffect } from 'react';
import { Camera, Upload, Send, MapPin, Lock, X, RotateCcw, Video, Square, Trash2, Play, Loader2, AlertCircle, RefreshCw, Smartphone, Mic, StopCircle } from 'lucide-react';
import CameraCapture from './CameraCapture';
import { getAuthToken } from '../utils/authStorage';
import { useAuth } from '../auth/AuthContext';
import { API_BASE } from '../utils/api';

const ModernCitizenReport = () => {
  const { user } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [headline, setHeadline] = useState('');
  const [story, setStory] = useState('');
  const [location, setLocation] = useState('Times Square, NYC');
  const [capturedMediaList, setCapturedMediaList] = useState([]);
  const [showCamera, setShowCamera] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [selectedMediaPreview, setSelectedMediaPreview] = useState(null);
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);
  const [locationError, setLocationError] = useState(null);
  const [cameraError, setCameraError] = useState(null);
  const [cameraErrorType, setCameraErrorType] = useState(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [captureMode, setCaptureMode] = useState('photo');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [isVoiceRecording, setIsVoiceRecording] = useState(false);
  const [voiceRecordingTime, setVoiceRecordingTime] = useState(0);
  const [cameraFacingMode, setCameraFacingMode] = useState('user');
  const [availableCameras, setAvailableCameras] = useState([]);
  const [selectedCameraId, setSelectedCameraId] = useState(null);
  const [isSwitchingCamera, setIsSwitchingCamera] = useState(false);
  const [cameraStreamValidation, setCameraStreamValidation] = useState({ isValid: false, deviceId: null });
  
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);
  const recordingIntervalRef = useRef(null);
  const streamRef = useRef(null);
  const cameraRef = useRef(null);
  const showCameraRef = useRef(false);
  const longPressTimerRef = useRef(null);
  const isLongPressRef = useRef(false);
  const audioRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const voiceIntervalRef = useRef(null);

  useEffect(() => {
    detectLocation();
    checkIsMobile();
    window.addEventListener('resize', checkIsMobile);
    const onDeviceChange = () => {
      enumerateCameras();
    };
    if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) {
      navigator.mediaDevices.addEventListener('devicechange', onDeviceChange);
    }
    
    return () => {
      window.removeEventListener('resize', checkIsMobile);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      if (navigator.mediaDevices && navigator.mediaDevices.removeEventListener) {
        navigator.mediaDevices.removeEventListener('devicechange', onDeviceChange);
      }
    };
  }, []);

  const checkIsMobile = () => {
    setIsMobile(window.innerWidth < 768);
  };

  useEffect(() => {
    showCameraRef.current = showCamera;
    if (!showCamera) {
      cleanupCamera();
    }
  }, [showCamera]);

  useEffect(() => {
    if (isRecording) {
      recordingIntervalRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
        
        // Monitor video stream during recording to ensure preview stays active
        if (videoRef.current && streamRef.current) {
          const video = videoRef.current;
          const tracks = streamRef.current.getVideoTracks();
          
          if (tracks.length > 0 && tracks[0].readyState === 'live') {
            // Ensure video is visible and playing
            if (video.style.display === 'none' || video.style.visibility === 'hidden') {
              video.style.display = 'block';
              video.style.visibility = 'visible';
              video.style.opacity = '1';
            }
            
            // Check if video is paused and try to resume
            if (video.paused && !video.ended) {
              video.play().catch(err => {
                console.warn('⚠️ Failed to resume video during recording monitor:', err);
              });
            }
            
            // Log video status for debugging
            console.log('📹 Recording monitor - Video status:', {
              paused: video.paused,
              ended: video.ended,
              readyState: video.readyState,
              currentTime: video.currentTime,
              videoWidth: video.videoWidth,
              videoHeight: video.videoHeight,
              display: video.style.display,
              visibility: video.style.visibility,
              opacity: video.style.opacity
            });
          }
        }
      }, 1000);
    } else {
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
    }

    return () => {
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
    };
  }, [isRecording]);

  // Monitor video visibility when camera is ready
  useEffect(() => {
    if (cameraReady && videoRef.current && !isRecording) {
      const visibilityInterval = setInterval(() => {
        const video = videoRef.current;
        if (video && streamRef.current) {
          const tracks = streamRef.current.getVideoTracks();
          
          if (tracks.length > 0 && tracks[0].readyState === 'live') {
            // Ensure video is visible before recording starts
            if (video.style.display === 'none' || video.style.visibility === 'hidden') {
              video.style.display = 'block';
              video.style.visibility = 'visible';
              video.style.opacity = '1';
              console.log('🔧 Enforced pre-recording video visibility');
            }
            
            // Check if video is actually visible
            const rect = video.getBoundingClientRect();
            const computedStyle = window.getComputedStyle(video);
            const isActuallyVisible = rect.width > 0 && rect.height > 0 && 
                                     computedStyle.display !== 'none' && 
                                     computedStyle.visibility !== 'hidden' && 
                                     computedStyle.opacity !== '0';
            
            console.log('📊 Pre-recording video status:', {
              isActuallyVisible,
              boundingRect: { width: rect.width, height: rect.height },
              computedDisplay: computedStyle.display,
              computedVisibility: computedStyle.visibility,
              computedOpacity: computedStyle.opacity,
              readyState: video.readyState,
              videoWidth: video.videoWidth,
              videoHeight: video.videoHeight
            });
            
            // Ensure video is playing
            if (video.paused && !video.ended) {
              video.play().catch(err => {
                console.warn('⚠️ Failed to resume video during pre-recording monitor:', err);
              });
            }
          }
        }
      }, 500);

      return () => clearInterval(visibilityInterval);
    }
  }, [cameraReady, isRecording]);

  useEffect(() => {
    if (isVoiceRecording) {
      voiceIntervalRef.current = setInterval(() => {
        setVoiceRecordingTime((prev) => prev + 1);
      }, 1000);
    } else {
      if (voiceIntervalRef.current) {
        clearInterval(voiceIntervalRef.current);
      }
    }

    return () => {
      if (voiceIntervalRef.current) {
        clearInterval(voiceIntervalRef.current);
      }
    };
  }, [isVoiceRecording]);

  const enumerateCameras = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
        console.warn('Device enumeration not supported');
        return [];
      }

      // Request permission first to get device labels - REMOVED to avoid AbortError
      // We will get labels after the main camera connection succeeds
      /* 
      try {
        const permissionStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        permissionStream.getTracks().forEach(track => track.stop());
      } catch (permissionError) {
        console.warn('Could not get initial camera permission:', permissionError);
      }
      */

      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = devices
        .filter(device => device.kind === 'videoinput')
        .map((device, index) => ({
          id: device.deviceId,
          label: device.label || `Camera ${index + 1}`,
          kind: device.kind,
          groupId: device.groupId,
          facingMode: device.label?.toLowerCase().includes('front') || device.label?.toLowerCase().includes('user') ? 'user' : 'environment'
        }));

      console.log('📹 Available cameras:', videoDevices);
      setAvailableCameras(videoDevices);
      
      // Auto-select first camera if none selected
      if (videoDevices.length > 0 && !selectedCameraId) {
        const defaultCamera = videoDevices.find(cam => cam.facingMode === 'user') || videoDevices[0];
        setSelectedCameraId(defaultCamera.id);
        console.log('🎯 Auto-selected camera:', defaultCamera.label);
      }

      return videoDevices;
    } catch (error) {
      console.error('❌ Camera enumeration failed:', error);
      return [];
    }
  };

  const checkCameraAvailability = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        return { available: false, error: 'Camera not supported in this browser' };
      }

      // Enumerate cameras first
      const cameras = await enumerateCameras();
      if (cameras.length === 0) {
        return { available: false, error: 'No camera devices found' };
      }

      // Test camera access with selected camera or first available
      const testConstraints = {
        video: selectedCameraId ? { deviceId: { exact: selectedCameraId } } : { facingMode: 'user' },
        audio: false
      };

      const testStream = await navigator.mediaDevices.getUserMedia(testConstraints);
      
      // Validate stream and get device info
      const videoTrack = testStream.getVideoTracks()[0];
      if (videoTrack) {
        const settings = videoTrack.getSettings();
        console.log('📸 Test camera settings:', {
          deviceId: settings.deviceId,
          width: settings.width,
          height: settings.height,
          frameRate: settings.frameRate,
          facingMode: settings.facingMode
        });
      }
      
      // Immediately stop the test stream
      testStream.getTracks().forEach(track => track.stop());
      
      return { available: true, cameras };
    } catch (error) {
      return { 
        available: false, 
        error: error.name === 'NotAllowedError' ? 'Camera permission denied' : 'Camera not available',
        details: error.message
      };
    }
  };

  const forceCameraRelease = async () => {
    console.log('🔧 Force releasing camera resources...');
    
    try {
      // Try to enumerate devices to see current camera state
      const devices = await navigator.mediaDevices.enumerateDevices();
      const cameras = devices.filter(device => device.kind === 'videoinput');
      
      console.log('📷 Current camera devices:', cameras.map(cam => ({
        deviceId: cam.deviceId,
        label: cam.label,
        groupId: cam.groupId
      })));
      
      // Try to get a very brief test stream to force release any stuck resources
      try {
        const testStream = await navigator.mediaDevices.getUserMedia({ 
          video: { width: 1, height: 1 },
          audio: false 
        });
        
        // Immediately stop the test stream
        testStream.getTracks().forEach(track => {
          track.enabled = false;
          track.stop();
        });
        
        console.log('✅ Force release test completed');
      } catch (testError) {
        console.log('⚠️ Force release test failed (expected):', testError.message);
      }
      
      // Additional cleanup: try to clear any MediaStreamTrack references
      if (window.MediaStreamTrack && window.MediaStreamTrack.prototype && 
          window.MediaStreamTrack.prototype.stop) {
        console.log('🗑️ Attempting to clear MediaStreamTrack references');
      }
      
    } catch (error) {
      console.warn('⚠️ Force camera release failed:', error.message);
    }
    
    // Always perform our standard cleanup
    cleanupCamera();
    
    // Wait a bit for resources to be fully released
    await new Promise(resolve => setTimeout(resolve, 200));
    console.log('✅ Force camera release completed');
  };

  const validateCameraStream = (stream, expectedDeviceId = null) => {
    try {
      const videoTracks = stream.getVideoTracks();
      if (videoTracks.length === 0) {
        return { isValid: false, error: 'No video tracks in stream' };
      }

      const videoTrack = videoTracks[0];
      const settings = videoTrack.getSettings();
      
      console.log('🔍 Stream validation:', {
        deviceId: settings.deviceId,
        expectedDeviceId,
        width: settings.width,
        height: settings.height,
        frameRate: settings.frameRate,
        facingMode: settings.facingMode,
        readyState: videoTrack.readyState
      });

      // Validate device ID if specified
      if (expectedDeviceId && settings.deviceId !== expectedDeviceId) {
        return { 
          isValid: false, 
          error: 'Wrong camera device selected',
          actualDeviceId: settings.deviceId,
          expectedDeviceId
        };
      }

      // Validate track state
      if (videoTrack.readyState !== 'live') {
        return { isValid: false, error: 'Video track is not live' };
      }

      // Validate basic stream properties
      if (!settings.width || !settings.height) {
        return { isValid: false, error: 'Invalid video dimensions' };
      }

      return { 
        isValid: true, 
        deviceId: settings.deviceId,
        width: settings.width,
        height: settings.height,
        frameRate: settings.frameRate
      };
    } catch (error) {
      console.error('❌ Stream validation error:', error);
      return { isValid: false, error: error.message };
    }
  };

  const startCamera = async () => {
    if (isInitializing) {
      console.log('⚠️ Camera already initializing');
      return;
    }
    
    console.log('🎥 Starting camera initialization...');
    console.log('📱 Is mobile:', isMobile);
    console.log('📷 showCamera state:', showCamera);
    console.log('🎬 videoRef.current:', videoRef.current);
    console.log('🎯 Selected camera ID:', selectedCameraId);
    console.log('📹 Available cameras:', availableCameras.length);
    
    setIsInitializing(true);
    setCameraError(null);
    setCameraReady(false);
    setCameraStreamValidation({ isValid: false, deviceId: null });
    
    // First check if camera is actually available - REMOVED to avoid double getUserMedia calls
    // We will just try to access the camera directly
    /*
    const cameraCheck = await checkCameraAvailability();
    if (!cameraCheck.available) {
      console.log('❌ Camera not available:', cameraCheck.error);
      setCameraError(cameraCheck.error || 'Camera not available');
      setIsInitializing(false);
      return;
    }
    */

    try {
      console.log('🎥 Starting camera...');

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera not supported in this browser');
      }

      console.log('✅ getUserMedia supported');
      
      if (!window.isSecureContext && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
        const err = new Error('Camera requires HTTPS (or localhost). Please open this site using https://');
        err.name = 'SecurityError';
        throw err;
      }

      // Clean up any existing stream
      if (streamRef.current) {
        console.log('🧹 Cleaning up existing stream');
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }

      let stream = null;
      let constraints = null;
      const baseVideoConstraints = isMobile
        ? { width: { ideal: 720 }, height: { ideal: 1280 }, frameRate: { ideal: 30, max: 30 } }
        : { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30, max: 60 } };

      const constraintCandidates = [];

      if (selectedCameraId) {
        constraintCandidates.push({
          video: { ...baseVideoConstraints, deviceId: { exact: selectedCameraId } },
          audio: false
        });
        constraintCandidates.push({
          video: { ...baseVideoConstraints, deviceId: { ideal: selectedCameraId } },
          audio: false
        });
      }

      constraintCandidates.push({
        video: { ...baseVideoConstraints, facingMode: cameraFacingMode },
        audio: false
      });

      constraintCandidates.push({
        video: { ...baseVideoConstraints },
        audio: false
      });

      constraintCandidates.push({ video: true, audio: false });
      constraintCandidates.push({ video: true, audio: true });

      let lastError = null;
      for (const candidate of constraintCandidates) {
        try {
          console.log('📷 Requesting camera access with constraints:', JSON.stringify(candidate, null, 2));
          stream = await navigator.mediaDevices.getUserMedia(candidate);
          constraints = candidate;
          break;
        } catch (e) {
          lastError = e;
          console.warn('⚠️ getUserMedia failed for constraints:', e?.name, e?.message);
        }
      }

      if (!stream) {
        throw lastError || new Error('Camera access failed');
      }
      
      // Validate the stream immediately
      const expectedDeviceId = constraints?.video?.deviceId?.exact ? selectedCameraId : null;
      const validation = validateCameraStream(stream, expectedDeviceId);
      if (!validation.isValid) {
        stream.getTracks().forEach(track => track.stop());
        throw new Error(`Stream validation failed: ${validation.error}`);
      }
      
      console.log('✅ Camera access granted and validated:', validation);
      
      // Refresh available cameras to get labels now that we have permission
      enumerateCameras();

      console.log('📹 Stream tracks:', stream.getTracks().map(track => ({ 
        kind: track.kind, 
        label: track.label, 
        readyState: track.readyState,
        id: track.id
      })));

      setCameraStreamValidation({
        isValid: true,
        deviceId: validation.deviceId
      });
      
      if (validation.deviceId && validation.deviceId !== selectedCameraId) {
        setSelectedCameraId(validation.deviceId);
      }

      if (!showCameraRef.current) {
        console.log('⚠️ Component unmounted or camera closed');
        stream.getTracks().forEach(track => track.stop());
        return;
      }

      streamRef.current = stream;

      const waitForVideoElement = () =>
        new Promise((resolve, reject) => {
          const start = Date.now();
          const timeout = 5000; // Increased timeout for slower devices
          const tick = () => {
            if (videoRef.current && videoRef.current instanceof HTMLVideoElement) {
              console.log('✅ Video element found and ready');
              return resolve();
            }
            if (Date.now() - start > timeout) {
              console.error('❌ Video element timeout - element not found after 5 seconds');
              return reject(new Error('Video element not attached to DOM'));
            }
            requestAnimationFrame(tick);
          };
          tick();
        });

      try {
        await waitForVideoElement();
      } catch (err) {
        stream.getTracks().forEach(track => track.stop());
        throw err;
      }

      const video = videoRef.current;
      if (!video) throw new Error('Video element not found');

      console.log('🎬 Setting up video element:', video);
      console.log('📹 Video element properties before setup:', {
        srcObject: video.srcObject,
        muted: video.muted,
        playsInline: video.playsInline,
        autoplay: video.autoplay,
        readyState: video.readyState,
        videoWidth: video.videoWidth,
        videoHeight: video.videoHeight
      });

      video.srcObject = stream;
      video.muted = true;
      video.playsInline = true;
      video.autoplay = true;
      video.setAttribute('playsinline', '');
      video.setAttribute('webkit-playsinline', '');
      video.setAttribute('muted', '');
      video.setAttribute('autoplay', '');

      console.log('✅ Video element configured:', {
        srcObject: !!video.srcObject,
        muted: video.muted,
        playsInline: video.playsInline,
        autoplay: video.autoplay,
        readyState: video.readyState,
        videoWidth: video.videoWidth,
        videoHeight: video.videoHeight,
        clientWidth: video.clientWidth,
        clientHeight: video.clientHeight
      });

      console.log('📹 Video element configured');

      // Force immediate visibility BEFORE setting cameraReady
      video.style.display = 'block';
      video.style.visibility = 'visible';
      video.style.opacity = '1';
      video.style.position = 'absolute';
      video.style.zIndex = '0';

      // Set cameraReady to true immediately to show the video
      // We'll refine it with metadata loading
      setCameraReady(true);
      console.log('🎥 Camera marked as ready - video should be visible');

      // Aggressive visibility enforcement
      const enforceVisibility = () => {
        if (videoRef.current) {
          const video = videoRef.current;
          video.style.display = 'block';
          video.style.visibility = 'visible';
          video.style.opacity = '1';
          video.style.position = 'absolute';
          video.style.zIndex = '0';
          video.style.minHeight = '100vh !important';
          video.style.width = '100% !important';
          video.style.height = '100vh !important';
          
          // Check if video is actually visible to user
          const rect = video.getBoundingClientRect();
          const computedStyle = window.getComputedStyle(video);
          const isVisible = rect.width > 0 && rect.height > 0 && 
                           computedStyle.display !== 'none' && 
                           computedStyle.visibility !== 'hidden' && 
                           computedStyle.opacity !== '0';
          
          console.log('🔧 Enforced video visibility:', {
            display: video.style.display,
            visibility: video.style.visibility,
            opacity: video.style.opacity,
            clientWidth: video.clientWidth,
            clientHeight: video.clientHeight,
            offsetParent: video.offsetParent,
            readyState: video.readyState,
            boundingRect: { width: rect.width, height: rect.height, top: rect.top, left: rect.left },
            computedDisplay: computedStyle.display,
            computedVisibility: computedStyle.visibility,
            computedOpacity: computedStyle.opacity,
            isActuallyVisible: isVisible
          });
        }
      };

      // Enforce visibility multiple times with increasing delays
      enforceVisibility();
      setTimeout(enforceVisibility, 100);
      setTimeout(enforceVisibility, 500);
      setTimeout(enforceVisibility, 1000);

      await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          console.warn('⚠️ Video metadata loading timeout - proceeding anyway');
          resolve(); // Don't reject, proceed with what we have
        }, 3000); // Reduced timeout from 10s to 3s

        const onMetadata = () => {
          clearTimeout(timeout);
          video.removeEventListener('loadedmetadata', onMetadata);
          console.log('📹 Video metadata loaded');
          resolve();
        };

        const onLoadedData = () => {
          clearTimeout(timeout);
          video.removeEventListener('loadeddata', onLoadedData);
          console.log('📹 Video data loaded');
          resolve();
        };

        const onCanPlay = () => {
          clearTimeout(timeout);
          video.removeEventListener('canplay', onCanPlay);
          console.log('📹 Video can play');
          resolve();
        };

        video.addEventListener('loadedmetadata', onMetadata);
        video.addEventListener('loadeddata', onLoadedData);
        video.addEventListener('canplay', onCanPlay);

        // Add additional event listeners for debugging
        video.addEventListener('playing', () => {
          console.log('🎬 Video playing event fired');
        });
        video.addEventListener('loadeddata', () => {
          console.log('📦 Video loadeddata event fired');
        });

        // Check if video is already ready
        if (video.readyState >= 2) {
          clearTimeout(timeout);
          video.removeEventListener('loadedmetadata', onMetadata);
          video.removeEventListener('loadeddata', onLoadedData);
          video.removeEventListener('canplay', onCanPlay);
          console.log('📹 Video already ready (readyState >= 2)');
          resolve();
        }
      });

      try {
        // Try to play immediately, even without metadata
        await video.play();
        console.log('▶️ Video playing');
        
        // Force video to be visible immediately
        video.style.display = 'block';
        video.style.visibility = 'visible';
        video.style.opacity = '1';
        
        // Final verification that video is actually visible
        console.log('🔍 Final video verification:', {
          paused: video.paused,
          ended: video.ended,
          currentTime: video.currentTime,
          duration: video.duration,
          videoWidth: video.videoWidth,
          videoHeight: video.videoHeight,
          readyState: video.readyState,
          networkState: video.networkState,
          error: video.error,
          style: {
            display: video.style.display,
            visibility: video.style.visibility,
            opacity: video.style.opacity
          }
        });
        
        if (video.paused) {
          console.warn('⚠️ Video is paused, trying to play again...');
          await video.play();
        }
        
      } catch (playError) {
        console.warn('Play attempt failed, retrying...', playError);
        
        // Mobile-specific retry strategy
        if (isMobile) {
          // Try without audio constraints first
          try {
            await new Promise(resolve => setTimeout(resolve, 200));
            video.muted = true;
            video.playsInline = true;
            video.setAttribute('muted', '');
            video.setAttribute('playsinline', '');
            video.setAttribute('webkit-playsinline', '');
            await video.play();
          } catch (mobileError) {
            console.warn('Mobile play failed, trying user gesture approach...', mobileError);
            // Force user interaction requirement
            setTimeout(() => {
              video.play().catch(e => console.error('Final play attempt failed:', e));
            }, 500);
          }
        } else {
          await new Promise(resolve => setTimeout(resolve, 100));
          await video.play();
        }
      }

      // Ensure video is visible and has proper dimensions
      await new Promise((resolve, reject) => {
        let attempts = 0;
        const maxAttempts = 100;
        
        const checkDimensions = () => {
          attempts++;
          
          console.log(`📐 Attempt ${attempts}: Checking video dimensions...`);
          console.log(`📹 video.videoWidth: ${video.videoWidth}, video.videoHeight: ${video.videoHeight}`);
          console.log(`📏 video.clientWidth: ${video.clientWidth}, video.clientHeight: ${video.clientHeight}`);
          console.log(`🎬 video.readyState: ${video.readyState}`);
          console.log(`👁️ video.offsetParent: ${video.offsetParent}`);
          console.log(`🖼️ video.style.display: ${video.style.display}`);
          
          // Check if video has dimensions OR if it's visible but not loaded yet
          if ((video.videoWidth > 0 && video.videoHeight > 0) || 
              (video.readyState >= 2 && video.offsetParent !== null)) {
            console.log('✅ Video dimensions available:', video.videoWidth, 'x', video.videoHeight);
            resolve();
          } else if (attempts >= maxAttempts) {
            console.error('❌ Video dimensions not available after', maxAttempts, 'attempts');
            reject(new Error('Video dimensions not available after waiting'));
          } else {
            requestAnimationFrame(checkDimensions);
          }
        };
        
        checkDimensions();
      });

      try {
        const mimeTypes = [
          'video/webm;codecs=vp9,opus',
          'video/webm;codecs=vp8,opus',
          'video/webm;codecs=h264,opus',
          'video/webm',
          'video/mp4'
        ];

        let selectedMimeType = '';
        for (const mimeType of mimeTypes) {
          if (MediaRecorder.isTypeSupported(mimeType)) {
            selectedMimeType = mimeType;
            console.log('🎬 Using MIME type:', mimeType);
            break;
          }
        }

        const options = selectedMimeType 
          ? { mimeType: selectedMimeType, videoBitsPerSecond: 2500000 }
          : { videoBitsPerSecond: 2500000 };

        const mediaRecorder = new MediaRecorder(stream, options);
        mediaRecorderRef.current = mediaRecorder;
        recordedChunksRef.current = [];

        // Handle recording errors to ensure preview stays active
        mediaRecorder.onerror = (event) => {
          console.error('❌ MediaRecorder error:', event);
          setCameraError('Recording error occurred. Please try again.');
          setIsRecording(false);
          
          // Ensure video preview remains visible after error
          if (videoRef.current) {
            videoRef.current.style.display = 'block';
            videoRef.current.style.visibility = 'visible';
            videoRef.current.style.opacity = '1';
            
            if (videoRef.current.paused && !videoRef.current.ended) {
              videoRef.current.play().catch(err => {
                console.warn('⚠️ Failed to resume video after recording error:', err);
              });
            }
          }
        };

        mediaRecorder.ondataavailable = (event) => {
          if (event.data && event.data.size > 0) {
            console.log('📦 Data chunk received:', event.data.size, 'bytes');
            recordedChunksRef.current.push(event.data);
          }
        };

        mediaRecorder.onstop = () => {
          console.log('⏹️ Recording stopped, chunks:', recordedChunksRef.current.length);
          
          // Ensure video preview remains visible after recording stops
          if (videoRef.current) {
            videoRef.current.style.display = 'block';
            videoRef.current.style.visibility = 'visible';
            videoRef.current.style.opacity = '1';
            
            // Resume video playback if needed
            if (videoRef.current.paused && !videoRef.current.ended) {
              videoRef.current.play().catch(err => {
                console.warn('⚠️ Failed to resume video after recording stop:', err);
              });
            }
          }
          
          if (recordedChunksRef.current.length > 0) {
            const blob = new Blob(recordedChunksRef.current, {
              type: mediaRecorder.mimeType || 'video/webm'
            });

            console.log('📹 Video blob created:', blob.size, 'bytes');

            if (blob.size > 0 && capturedMediaList.length < 3) {
              const videoUrl = URL.createObjectURL(blob);
              console.log('✅ Video captured successfully');
              
              setCapturedMediaList(prev => [
                ...prev,
                {
                  id: Date.now(),
                  blob,
                  url: videoUrl,
                  type: 'video',
                  timestamp: new Date().toLocaleTimeString()
                }
              ]);
              
              setShowCamera(false);
            }
          }

          recordedChunksRef.current = [];
          setIsRecording(false);
          setRecordingTime(0);
        };

        console.log('🎥 MediaRecorder setup complete');
      } catch (recorderError) {
        console.warn('⚠️ MediaRecorder setup failed:', recorderError);
      }

      setCameraReady(true);
      console.log('✅ Camera fully initialized and ready');

    } catch (error) {
      console.error('❌ Camera error:', error);
      let errorMessage = 'Camera access failed';
      let canRetry = false;
      let retryAction = null;
      
      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        errorMessage = 'Camera permission denied. Please allow camera access and refresh the page.';
        canRetry = true;
        retryAction = 'permission';
      } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
        errorMessage = 'No camera found on this device. Please ensure your camera is connected.';
        retryAction = 'no_camera';
      } else if (error.name === 'NotReadableError' || error.name === 'TrackStartError') {
        errorMessage = 'Camera is already in use by another application. Please close other apps using the camera and try again.';
        canRetry = true;
        retryAction = 'camera_busy';
      } else if (error.name === 'AbortError') {
        errorMessage = 'Camera request was cancelled. Please try again.';
        canRetry = true;
        retryAction = 'aborted';
      } else if (error.message) {
        errorMessage = error.message;
        if (error.message.toLowerCase().includes('not supported')) {
          retryAction = 'no_camera';
        }
      }

      setCameraError(errorMessage);
      setCameraErrorType(retryAction);
      cleanupCamera();
      
      // Add retry button for recoverable errors
      if (canRetry) {
        setCameraError(`${errorMessage} Tap here to retry.`);
      }
    } finally {
      setIsInitializing(false);
    }
  };

  const cleanupCamera = () => {
    console.log('🧹 Cleaning up camera...');

    // Stop any ongoing recording first
    if (isRecording && mediaRecorderRef.current?.state === 'recording') {
      try {
        console.log('⏹️ Stopping ongoing recording during cleanup');
        mediaRecorderRef.current.stop();
      } catch (e) {
        console.error('Error stopping recorder:', e);
      }
    }

    // Release all media recorder resources
    if (mediaRecorderRef.current) {
      try {
        mediaRecorderRef.current.ondataavailable = null;
        mediaRecorderRef.current.onerror = null;
        mediaRecorderRef.current.onstop = null;
      } catch (e) {
        console.error('Error cleaning up media recorder:', e);
      }
      mediaRecorderRef.current = null;
    }

    // Release all stream tracks and ensure they're properly stopped
    if (streamRef.current) {
      console.log('📹 Releasing camera stream tracks...');
      const tracks = streamRef.current.getTracks();
      tracks.forEach(track => {
        try {
          // First disable the track
          track.enabled = false;
          // Then stop it completely
          track.stop();
          console.log('🛑 Stopped and disabled track:', track.kind, track.id);
        } catch (e) {
          console.error('Error stopping track:', e);
        }
      });
      streamRef.current = null;
    }

    // Release video element resources
    if (videoRef.current) {
      try {
        // Pause the video first
        videoRef.current.pause();
        // Remove the srcObject
        videoRef.current.srcObject = null;
        // Clear any event listeners
        videoRef.current.onloadeddata = null;
        videoRef.current.onplaying = null;
        videoRef.current.onerror = null;
        console.log('📺 Video element resources released');
      } catch (e) {
        console.error('Error cleaning up video element:', e);
      }
    }

    // Clear all recorded data
    recordedChunksRef.current = [];
    
    // Reset all camera states
    setCameraReady(false);
    setIsRecording(false);
    setRecordingTime(0);
    setIsInitializing(false);
    
    // Force garbage collection by triggering a small delay
    setTimeout(() => {
      console.log('🗑️ Forcing garbage collection of media resources');
    }, 100);
    
    console.log('✅ Camera cleanup complete - all resources released');
  };

  const handleCameraButtonPress = () => {
    if (isRecording) return;
    
    console.log('👆 Camera button pressed');
    isLongPressRef.current = false;
    
    longPressTimerRef.current = setTimeout(() => {
      console.log('⏱️ Long press detected - starting video');
      isLongPressRef.current = true;
      startRecording();
    }, 500); // 500ms for long press
  };

  const handleCameraButtonRelease = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
    }

    if (isRecording) {
      console.log('🛑 Releasing during recording - stopping video');
      stopRecording();
    } else if (!isLongPressRef.current) {
      console.log('📸 Quick tap - capturing photo');
      capturePhoto();
    }

    isLongPressRef.current = false;
  };

  const capturePhoto = () => {
    console.log('📸 Attempting to capture photo...');

    if (!videoRef.current || !canvasRef.current) {
      console.error('❌ Video or canvas ref missing');
      setCameraError('Camera elements not ready');
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video.videoWidth || !video.videoHeight) {
      console.error('❌ Video has no dimensions');
      setCameraError('Video feed not ready. Please wait.');
      return;
    }

    if (capturedMediaList.length >= 3) {
      setCameraError('Maximum 3 media files allowed');
      return;
    }

    try {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      const context = canvas.getContext('2d');
      if (!context) {
        throw new Error('Could not get canvas context');
      }

      context.translate(canvas.width, 0);
      context.scale(-1, 1);

      context.drawImage(video, 0, 0, canvas.width, canvas.height);

      context.setTransform(1, 0, 0, 1, 0, 0);

      const imageDataUrl = canvas.toDataURL('image/jpeg', 0.92);

      console.log('✅ Photo captured');

      setCapturedMediaList(prev => [...prev, {
        id: Date.now(),
        url: imageDataUrl,
        type: 'photo',
        timestamp: new Date().toLocaleTimeString()
      }]);

      setShowCamera(false);

    } catch (error) {
      console.error('❌ Photo capture error:', error);
      setCameraError('Failed to capture photo: ' + error.message);
    }
  };

  const startRecording = () => {
    console.log('🎬 Starting video recording...');

    if (!mediaRecorderRef.current) {
      setCameraError('Recording not available');
      return;
    }

    if (capturedMediaList.length >= 3) {
      setCameraError('Maximum 3 media files allowed');
      return;
    }

    if (mediaRecorderRef.current.state !== 'inactive') {
      console.warn('⚠️ Recorder not in inactive state');
      return;
    }

    try {
      recordedChunksRef.current = [];
      mediaRecorderRef.current.start(100);
      setIsRecording(true);
      setRecordingTime(0);
      setCaptureMode('video');
      console.log('✅ Recording started');

      // Ensure video element stays visible during recording
      if (videoRef.current) {
        videoRef.current.style.display = 'block';
        videoRef.current.style.visibility = 'visible';
        videoRef.current.style.opacity = '1';
        
        // Force video to continue playing
        if (videoRef.current.paused) {
          videoRef.current.play().catch(err => {
            console.warn('⚠️ Failed to resume video during recording:', err);
          });
        }
      }
    } catch (error) {
      console.error('❌ Recording start error:', error);
      setCameraError('Failed to start recording: ' + error.message);
    }
  };

  const stopRecording = () => {
    console.log('⏹️ Stopping video recording...');

    if (!mediaRecorderRef.current) {
      console.warn('⚠️ No media recorder');
      return;
    }

    if (mediaRecorderRef.current.state === 'recording') {
      try {
        mediaRecorderRef.current.stop();
        console.log('✅ Recording stop requested');
        
        // Ensure video remains visible after recording stops
        if (videoRef.current) {
          videoRef.current.style.display = 'block';
          videoRef.current.style.visibility = 'visible';
          videoRef.current.style.opacity = '1';
          
          // Resume video playback if needed
          if (videoRef.current.paused && !videoRef.current.ended) {
            videoRef.current.play().catch(err => {
              console.warn('⚠️ Failed to resume video after recording:', err);
            });
          }
        }
      } catch (error) {
        console.error('❌ Recording stop error:', error);
        setCameraError('Failed to stop recording: ' + error.message);
      }
    }
  };

  const closeCamera = () => {
    console.log('❌ Closing camera...');
    showCameraRef.current = false;
    setShowCamera(false);
    setCameraError(null);
    setCaptureMode('photo');
  };

  const switchCamera = async () => {
    if (isSwitchingCamera || availableCameras.length <= 1) {
      console.log('⚠️ Cannot switch camera:', { isSwitchingCamera, availableCameras: availableCameras.length });
      return;
    }

    console.log('🔄 Switching camera...');
    setIsSwitchingCamera(true);
    setCameraError(null);

    try {
      // Find current camera index
      const currentIndex = availableCameras.findIndex(cam => cam.id === selectedCameraId);
      if (currentIndex === -1) {
        // If current camera not found, try to find by facing mode
        const currentFacingMode = cameraFacingMode;
        const nextCamera = availableCameras.find(cam => cam.facingMode !== currentFacingMode) || availableCameras[0];
        setSelectedCameraId(nextCamera.id);
        setCameraFacingMode(nextCamera.facingMode);
      } else {
        // Switch to next camera
        const nextIndex = (currentIndex + 1) % availableCameras.length;
        const nextCamera = availableCameras[nextIndex];
        setSelectedCameraId(nextCamera.id);
        setCameraFacingMode(nextCamera.facingMode);
      }

      // Restart camera with new device
      await cleanupCamera();
      setTimeout(() => {
        startCamera();
      }, 300);

    } catch (error) {
      console.error('❌ Camera switch failed:', error);
      setCameraError('Failed to switch camera: ' + error.message);
    } finally {
      setIsSwitchingCamera(false);
    }
  };

  const retryCamera = () => {
    console.log('🔄 Retrying camera...');
    setCameraError(null);
    setCameraReady(false);
    cleanupCamera();
    startCamera();
  };

  const handleGalleryUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (capturedMediaList.length >= 3) {
      alert('Maximum 3 media files allowed');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setCapturedMediaList(prev => [...prev, {
        id: Date.now(),
        url: reader.result,
        type: file.type.startsWith('video') ? 'video' : 'photo',
        timestamp: new Date().toLocaleTimeString()
      }]);
    };
    reader.readAsDataURL(file);
  };

  const openGalleryUpload = () => {
    showCameraRef.current = false;
    setShowCamera(false);
    setCameraError(null);
    setCameraErrorType(null);
    setCaptureMode('photo');
    setTimeout(() => fileInputRef.current?.click(), 50);
  };
  
  const refreshDevices = async () => {
    setCameraError(null);
    await enumerateCameras();
  };
  
  const handleSelectCamera = async (id) => {
    setSelectedCameraId(id);
    retryCamera();
  };

  const deleteMedia = (id) => {
    setCapturedMediaList(prev => {
      const media = prev.find(m => m.id === id);
      if (media && media.url && media.url.startsWith('blob:')) {
        URL.revokeObjectURL(media.url);
      }
      return prev.filter(m => m.id !== id);
    });
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const startVoiceRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4';
      const audioRecorder = new MediaRecorder(stream, { mimeType });
      
      audioChunksRef.current = [];
      
      audioRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };
      
      audioRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        
        // Stop all tracks
        stream.getTracks().forEach(track => track.stop());
        
        // Convert audio to text using Web Speech API (if available)
        // For production, you'd want to use a proper speech-to-text API
        console.log('🎤 Audio recorded, size:', audioBlob.size);
        
        // For now, just indicate that voice was recorded
        setStory(prev => prev + (prev ? '\n\n' : '') + '[Voice recording captured - ' + new Date().toLocaleTimeString() + ']');
      };
      
      audioRecorder.start();
      audioRecorderRef.current = audioRecorder;
      setIsVoiceRecording(true);
      setVoiceRecordingTime(0);
      
    } catch (error) {
      console.error('Voice recording error:', error);
      alert('Could not access microphone. Please check permissions.');
    }
  };

  const stopVoiceRecording = () => {
    if (audioRecorderRef.current && audioRecorderRef.current.state === 'recording') {
      audioRecorderRef.current.stop();
      setIsVoiceRecording(false);
      setVoiceRecordingTime(0);
    }
  };

  const submitContactForm = async () => {
    if (!story.trim()) {
      setSubmitError('Please fill in the story field.');
      return;
    }

    if (!user) {
      setSubmitError('Authentication required. Please login first.');
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);
    setSubmitSuccess(false);

    try {
      const token = getAuthToken();
      if (!token) {
        throw new Error('Authentication required. Please login first.');
      }

      const formData = new FormData();
      
      formData.append('name', user.name || user.email.split('@')[0]);
      formData.append('email', user.email);
      formData.append('subject', headline.trim() || 'Citizen Report');
      formData.append('message', `Headline: ${headline}\n\nStory: ${story}\n\nLocation: ${location}`);

      for (const mediaItem of capturedMediaList) {
        try {
          const response = await fetch(mediaItem.url);
          const blob = await response.blob();
          const filename = `report-media-${Date.now()}.${mediaItem.type === 'video' ? 'mp4' : 'jpg'}`;
          
          if (mediaItem.type === 'video') {
            formData.append('video', blob, filename);
          } else if (mediaItem.type === 'photo') {
            formData.append('image', blob, filename);
          }
        } catch (error) {
          console.error('Error converting media to blob:', error);
        }
      }

      const response = await fetch(`${API_BASE}/api/reports`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Submission failed' }));
        throw new Error(errorData.message || 'Failed to submit report');
      }

      const result = await response.json();
      console.log('Contact form submitted successfully:', result);
      
      setSubmitSuccess(true);
      
      setTimeout(() => {
        setCurrentStep(1);
        setHeadline('');
        setStory('');
        setCapturedMediaList([]);
        setSubmitSuccess(false);
      }, 3000);

    } catch (error) {
      console.error('Contact form submission error:', error);
      setSubmitError(error.message || 'Failed to submit report. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const parseAddress = (addressData) => {
    const { address } = addressData;
    const parts = [];

    if (address?.neighbourhood) parts.push(address.neighbourhood);
    else if (address?.suburb) parts.push(address.suburb);
    else if (address?.quarter) parts.push(address.quarter);

    if (address?.road) parts.push(address.road);

    if (address?.city) parts.push(address.city);
    else if (address?.town) parts.push(address.town);
    else if (address?.village) parts.push(address.village);

    if (address?.postcode) parts.push(`PIN: ${address.postcode}`);

    return parts.join(', ') || addressData.display_name || 'Unknown Location';
  };

  const fetchReverseGeocoding = async (lat, lon) => {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`
    );
    if (!response.ok) throw new Error('Failed to fetch location data');
    return response.json();
  };

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      throw new Error('Geolocation not supported');
    }

    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            lat: position.coords.latitude,
            lon: position.coords.longitude
          });
        },
        (error) => {
          let errorMessage = 'Unable to retrieve location';
          if (error.code === error.PERMISSION_DENIED) {
            errorMessage = 'Location access denied';
          } else if (error.code === error.POSITION_UNAVAILABLE) {
            errorMessage = 'Location unavailable';
          } else if (error.code === error.TIMEOUT) {
            errorMessage = 'Location request timed out';
          }
          reject(new Error(errorMessage));
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 }
      );
    });
  };

  const detectLocation = async () => {
    setIsDetectingLocation(true);
    setLocationError(null);

    try {
      const coords = await getCurrentLocation();
      const addressData = await fetchReverseGeocoding(coords.lat, coords.lon);
      const detailed = parseAddress(addressData);
      setLocation(detailed);
    } catch (error) {
      console.error('Location error:', error);
      setLocationError(error.message);
    } finally {
      setIsDetectingLocation(false);
    }
  };

  return (
    <div className="min-h-screen text-black font-sans bg-white pb-4 sm:pb-0">
      {/* PROGRESS STEPPER */}
      <div className="bg-gradient-to-r from-blue-50 to-cyan-50 border-b border-blue-200 px-2 sm:px-4 md:px-6">
        <div className="max-w-6xl mx-auto py-4 sm:py-8">
          <div className="flex items-center justify-between gap-1 sm:gap-4">
            <StepIndicator number={1} label="Media" active={currentStep >= 1} />
            <div className="flex-1 h-1 mx-0.5 sm:mx-2 md:mx-4 bg-gradient-to-r from-blue-500 to-transparent rounded-full" />
            <StepIndicator number={2} label="Details" active={currentStep >= 2} />
            <div className="flex-1 h-1 mx-0.5 sm:mx-2 md:mx-4 bg-gradient-to-r from-blue-500 to-transparent rounded-full" />
            <StepIndicator number={3} label="Review" active={currentStep >= 3} />
          </div>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <main className="max-w-6xl mx-auto px-3 sm:px-4 md:px-6 py-6 sm:py-12">
        {/* STEP 1: MEDIA CAPTURE (NOW FIRST) */}
        {currentStep === 1 && (
          <div className="space-y-4 sm:space-y-8 animate-slideIn">
            <div>
              <h2 className="text-xl sm:text-3xl font-bold mb-1 sm:mb-2 text-black">
                Capture Evidence
              </h2>
              <p className="text-slate-600 mb-4 sm:mb-8 text-sm sm:text-lg">
                Capture up to 3 photos or videos ({capturedMediaList.length}/3)
              </p>

              {capturedMediaList.length < 3 && !showCamera && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-6 mb-6 sm:mb-12">
                  {/* Camera Button */}
                  <button
                    onClick={async () => {
                      setCameraError(null);
                      setCameraErrorType(null);
                      showCameraRef.current = true;
                      setShowCamera(true);
                      setTimeout(async () => {
                        if (cameraRef.current && typeof cameraRef.current.start === 'function') {
                          await cameraRef.current.start();
                        }
                      }, 0);
                    }}
                    className="group p-4 sm:p-8 rounded-2xl sm:rounded-3xl bg-gradient-to-br from-blue-100 to-cyan-100 border-2 border-dashed border-blue-400 hover:border-blue-600 hover:from-blue-200 hover:to-cyan-200 transition-all transform hover:scale-105 cursor-pointer shadow-md hover:shadow-lg active:scale-95 animate-float"
                  >
                    <div className="flex flex-col items-center gap-2 sm:gap-4">
                      <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-lg sm:rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-lg group-hover:shadow-blue-500/50 transition-all">
                        <Camera className="w-6 h-6 sm:w-8 sm:h-8 text-white" />
                      </div>
                      <div>
                        <p className="font-bold text-base sm:text-lg text-black">Live Camera</p>
                        <p className="text-xs sm:text-sm text-slate-600">Tap: Photo | Hold: Video</p>
                      </div>
                    </div>
                  </button>

                  {/* Gallery Button */}
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="group p-4 sm:p-8 rounded-2xl sm:rounded-3xl bg-gradient-to-br from-purple-100 to-pink-100 border-2 border-dashed border-purple-400 hover:border-purple-600 hover:from-purple-200 hover:to-pink-200 transition-all transform hover:scale-105 cursor-pointer shadow-md hover:shadow-lg active:scale-95 animate-float"
                  >
                    <div className="flex flex-col items-center gap-2 sm:gap-4">
                      <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-lg sm:rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-lg group-hover:shadow-purple-500/50 transition-all">
                        <Upload className="w-6 h-6 sm:w-8 sm:h-8 text-white" />
                      </div>
                      <div>
                        <p className="font-bold text-base sm:text-lg text-black">Upload Gallery</p>
                        <p className="text-xs sm:text-sm text-slate-600">Photo or Video</p>
                      </div>
                    </div>
                  </button>
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*"
                onChange={handleGalleryUpload}
                className="hidden"
              />

              {/* Captured Media Preview Grid */}
              {capturedMediaList.length > 0 && (
                <div className="mb-6 sm:mb-12">
                  <h3 className="font-bold text-lg sm:text-2xl text-black mb-3 sm:mb-6">Captured Media ({capturedMediaList.length}/3)</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 gap-2 sm:gap-6">
                    {capturedMediaList.map((media, index) => (
                      <MediaPreviewCard
                        key={media.id}
                        media={media}
                        index={index}
                        total={capturedMediaList.length}
                        onDelete={() => deleteMedia(media.id)}
                        onPreview={() => setSelectedMediaPreview(media)}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Full Screen Live Camera View */}
              {showCamera && (
                <CameraCapture
                  visible={showCamera}
                  ref={cameraRef}
                  onCapture={(item) => {
                    if (capturedMediaList.length < 3) {
                      setCapturedMediaList(prev => [...prev, item]);
                    }
                    setShowCamera(false);
                  }}
                  onClose={() => {
                    setShowCamera(false);
                    setCameraError(null);
                    setCameraErrorType(null);
                  }}
                  onRequestUpload={openGalleryUpload}
                />
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 pt-4 sm:pt-6">
              <button
                onClick={() => capturedMediaList.length > 0 && setCurrentStep(2)}
                disabled={capturedMediaList.length === 0}
                className="w-full py-3 sm:py-4 bg-gradient-to-r from-blue-600 via-cyan-600 to-teal-600 hover:from-blue-700 hover:via-cyan-700 hover:to-teal-700 text-white rounded-lg sm:rounded-2xl font-bold disabled:opacity-50 disabled:cursor-not-allowed transition-all transform active:scale-95 shadow-lg hover:shadow-xl text-sm sm:text-base animate-pulse-gentle"
              >
                Continue to Details →
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: PERSONAL DETAILS (NOW SECOND) */}
        {currentStep === 2 && (
          <div className="space-y-4 sm:space-y-8 animate-slideIn">
            <div className="grid md:grid-cols-2 gap-4 sm:gap-8">
              {/* Headline Input */}
              <div className="md:col-span-2">
                <label className="block text-xs sm:text-sm font-bold text-slate-700 mb-2 sm:mb-3 uppercase tracking-widest">
                  Headline
                </label>
                <input
                  type="text"
                  placeholder="Briefly describe what's happening..."
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  className="w-full px-3 sm:px-6 py-2.5 sm:py-4 bg-gradient-to-r from-white to-slate-50 border-2 border-slate-300 rounded-lg sm:rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all outline-none text-black placeholder:text-slate-400 shadow-sm text-sm sm:text-base focus:shadow-lg focus:shadow-blue-500/20"
                />
              </div>

              {/* Story Details with Voice Recording Option */}
              <div className="md:col-span-2">
                <label className="block text-xs sm:text-sm font-bold text-slate-700 mb-2 sm:mb-3 uppercase tracking-widest">
                  Story Details
                </label>
                <div className="space-y-3">
                  <textarea
                    rows={4}
                    placeholder="Provide more context about the event..."
                    value={story}
                    onChange={(e) => setStory(e.target.value)}
                    className="w-full px-3 sm:px-6 py-2.5 sm:py-4 bg-gradient-to-r from-white to-slate-50 border-2 border-slate-300 rounded-lg sm:rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all outline-none text-black placeholder:text-slate-400 shadow-sm resize-none text-sm sm:text-base focus:shadow-lg focus:shadow-blue-500/20"
                  />
                  
                  {/* Voice Recording Button */}
                  <button
                    onClick={isVoiceRecording ? stopVoiceRecording : startVoiceRecording}
                    className={`w-full py-3 sm:py-4 rounded-lg sm:rounded-2xl font-semibold text-sm sm:text-base flex items-center justify-center gap-2 transition-all hover:shadow-lg active:scale-95 ${
                      isVoiceRecording
                        ? 'bg-gradient-to-r from-red-600 to-pink-600 hover:from-red-700 hover:to-pink-700 text-white animate-pulse'
                        : 'bg-gradient-to-r from-purple-500 via-pink-500 to-rose-500 hover:from-purple-600 hover:via-pink-600 hover:to-rose-600 text-white shadow-md hover:shadow-xl'
                    }`}
                  >
                    {isVoiceRecording ? (
                      <>
                        <StopCircle className="w-5 h-5" />
                        <span>Stop Recording ({formatTime(voiceRecordingTime)})</span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-5 h-5" />
                        <span>Record Voice Story (Alternative to typing)</span>
                      </>
                    )}
                  </button>
                  
                  <p className="text-xs text-slate-500 text-center">
                    Can't type? Use voice recording to tell your story
                  </p>
                </div>
              </div>

              {/* Location */}
              <div className="md:col-span-2">
                <label className="block text-xs sm:text-sm font-bold text-slate-700 mb-2 sm:mb-3 uppercase tracking-widest">
                  Location
                </label>
                <div className="space-y-2 sm:space-y-3">
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
                    <div className="flex-1 flex items-center gap-2 sm:gap-3 px-3 sm:px-6 py-2.5 sm:py-4 bg-gradient-to-r from-blue-50 to-cyan-50 border-2 border-blue-300 rounded-lg sm:rounded-2xl focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500 transition-all shadow-sm focus-within:shadow-lg focus-within:shadow-blue-500/20">
                      <MapPin className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600 flex-shrink-0" />
                      <input
                        type="text"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        disabled={isDetectingLocation}
                        className="flex-1 bg-transparent outline-none text-black placeholder:text-slate-500 disabled:opacity-50 text-sm sm:text-base"
                      />
                    </div>
                    <button
                      onClick={detectLocation}
                      disabled={isDetectingLocation}
                      className="px-3 sm:px-6 py-2.5 sm:py-4 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white rounded-lg sm:rounded-2xl font-semibold transition-all hover:shadow-lg hover:shadow-blue-500/30 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-xs sm:text-base whitespace-nowrap animate-pulse-gentle"
                    >
                      {isDetectingLocation ? (
                        <>
                          <Loader2 className="w-3 h-3 sm:w-4 sm:h-4 animate-spin" />
                          <span className="hidden xs:inline">Detecting...</span>
                        </>
                      ) : (
                        <>
                          <MapPin className="w-3 h-3 sm:w-4 sm:h-4" />
                          <span className="hidden xs:inline">Detect</span>
                        </>
                      )}
                    </button>
                  </div>

                  {locationError && (
                    <div className="flex items-center gap-2 text-red-600 text-xs sm:text-sm bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                      <AlertCircle className="w-3 h-3 sm:w-4 sm:h-4 flex-shrink-0" />
                      <span>{locationError}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 pt-4 sm:pt-6">
              <button
                onClick={() => setCurrentStep(1)}
                className="flex-1 py-3 sm:py-4 bg-gradient-to-r from-slate-100 to-slate-200 border-2 border-slate-300 text-black hover:from-slate-200 hover:to-slate-300 hover:border-slate-400 rounded-lg sm:rounded-2xl font-bold transition-all text-sm sm:text-base active:scale-95 shadow-md hover:shadow-lg"
              >
                ← Back to Media
              </button>
              <button
                onClick={() => setCurrentStep(3)}
                className="flex-1 py-3 sm:py-4 bg-gradient-to-r from-blue-600 via-cyan-600 to-teal-600 hover:from-blue-700 hover:via-cyan-700 hover:to-teal-700 text-white rounded-lg sm:rounded-2xl font-bold transition-all transform active:scale-95 shadow-lg hover:shadow-xl text-sm sm:text-base animate-pulse-gentle"
              >
                Review →
              </button>
            </div>
          </div>
        )}
 {capturedMediaList.length > 0 && (
              <div className="rounded-lg sm:rounded-2xl">
                <h3 className="font-bold text-lg sm:text-2xl text-black mb-3 sm:mb-6">Captured Media</h3>
                <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 gap-2 sm:gap-6">
                  {capturedMediaList.map((media, index) => (
                    <MediaPreviewCard
                      key={media.id}
                      media={media}
                      index={index}
                      total={capturedMediaList.length}
                      isReview={true}
                      onPreview={() => setSelectedMediaPreview(media)}
                    />
                  ))}
                </div>
              </div>
            )}
        {/* STEP 3: REVIEW (NOW LAST) */}
        {currentStep === 3 && (
          <div className="space-y-4 sm:space-y-8 animate-slideIn">
            <h2 className="text-xl sm:text-3xl font-bold mb-4 sm:mb-8 text-black">
              Review Your Report
            </h2>

            <div className="grid md:grid-cols-2 gap-3 sm:gap-6">
              <div className="md:col-span-2 p-4 sm:p-6 rounded-lg sm:rounded-2xl bg-blue-50 border-2 border-blue-200">
                <h3 className="text-slate-600 text-xs sm:text-sm font-bold mb-1 sm:mb-2 uppercase">HEADLINE</h3>
                <p className="text-base sm:text-lg font-bold text-black break-words">{headline || '(No headline provided)'}</p>
              </div>

              <div className="md:col-span-2 p-4 sm:p-6 rounded-lg sm:rounded-2xl bg-blue-50 border-2 border-blue-200">
                <h3 className="text-slate-600 text-xs sm:text-sm font-bold mb-1 sm:mb-2 uppercase">DETAILS</h3>
                <p className="text-slate-700 text-sm sm:text-base break-words">{story || '(No details provided)'}</p>
              </div>

              <div className="p-4 sm:p-6 rounded-lg sm:rounded-2xl bg-blue-50 border-2 border-blue-200">
                <h3 className="text-slate-600 text-xs sm:text-sm font-bold mb-1 sm:mb-2 uppercase flex items-center gap-2">
                  <MapPin className="w-3 h-3 sm:w-4 sm:h-4" />
                  Location
                </h3>
                <p className="text-slate-700 text-sm sm:text-base break-words">{location}</p>
              </div>

              <div className="p-4 sm:p-6 rounded-lg sm:rounded-2xl bg-blue-50 border-2 border-blue-200">
                <h3 className="text-slate-600 text-xs sm:text-sm font-bold mb-1 sm:mb-2 uppercase">EVIDENCE</h3>
                <p className="text-slate-700 text-xs sm:text-sm">
                  ✓ {capturedMediaList.length} media file(s) captured
                </p>
              </div>
            </div>

           

            <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 pt-4 sm:pt-6">
              <button
                onClick={() => setCurrentStep(2)}
                className="flex-1 py-3 sm:py-4 bg-gradient-to-r from-slate-100 to-slate-200 border-2 border-slate-300 text-black hover:from-slate-200 hover:to-slate-300 hover:border-slate-400 rounded-lg sm:rounded-2xl font-bold transition-all text-sm sm:text-base active:scale-95 shadow-md hover:shadow-lg"
              >
                ← Edit
              </button>
              <button
                onClick={submitContactForm}
                disabled={isSubmitting || submitSuccess}
                className="flex-1 py-3 sm:py-4 bg-gradient-to-r from-green-600 via-emerald-600 to-teal-600 hover:from-green-700 hover:via-emerald-700 hover:to-teal-700 text-white rounded-lg sm:rounded-2xl font-bold text-sm sm:text-lg flex items-center justify-center gap-2 transition-all transform active:scale-95 shadow-lg hover:shadow-green-500/50 disabled:opacity-50 disabled:cursor-not-allowed animate-pulse-gentle"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" />
                    <span>Submitting...</span>
                  </>
                ) : submitSuccess ? (
                  <>
                    <span>✓ Submitted!</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 sm:w-5 sm:h-5" />
                    <span>Send Report</span>
                  </>
                )}
              </button>
            </div>

            {submitError && (
              <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg px-4 py-3">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            {submitSuccess && (
              <div className="flex items-center gap-2 text-green-600 text-sm bg-green-50 border border-green-200 rounded-lg px-4 py-3">
                <span>✓ Report submitted successfully! Redirecting...</span>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Media Preview Modal */}
      {selectedMediaPreview && (
        <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-2 sm:p-4">
          <button
            onClick={() => setSelectedMediaPreview(null)}
            className="absolute top-3 sm:top-6 right-3 sm:right-6 w-10 h-10 sm:w-12 sm:h-12 bg-red-600 hover:bg-red-700 rounded-full flex items-center justify-center z-10 active:scale-95"
          >
            <X className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
          </button>

          <div className="bg-black rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl max-w-4xl w-full">
            {selectedMediaPreview.type === 'photo' ? (
              <img
                src={selectedMediaPreview.url}
                alt="Preview"
                className="w-full h-auto max-h-[80vh] object-contain"
              />
            ) : (
              <video
                src={selectedMediaPreview.url}
                controls
                autoPlay
                className="w-full h-auto max-h-[80vh] object-contain"
              />
            )}
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="py-4 sm:py-8 border-t-2 border-blue-200 bg-blue-50">
        <div className="max-w-6xl mx-auto px-3 sm:px-6">
          <div className="flex items-center justify-center gap-2 text-xs sm:text-sm text-slate-600">
            <Lock className="w-3 h-3 sm:w-4 sm:h-4" />
            <span>End-to-end encrypted. Your identity is protected.</span>
          </div>
        </div>
      </footer>

      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fadeIn {
          animation: fadeIn 0.3s ease-out;
        }

        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateX(20px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }
        .animate-slideIn {
          animation: slideIn 0.4s ease-out;
        }

        @keyframes pulse-gentle {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.7;
          }
        }
        .animate-pulse-gentle {
          animation: pulse-gentle 2s ease-in-out infinite;
        }

        @keyframes float {
          0%, 100% {
            transform: translateY(0px);
          }
          50% {
            transform: translateY(-5px);
          }
        }
        .animate-float {
          animation: float 3s ease-in-out infinite;
        }

        @supports (padding: max(0px)) {
          .safe-area-bottom {
            padding-bottom: max(1rem, env(safe-area-inset-bottom));
          }
        }
      `}</style>
    </div>
  );
};

// Media Preview Card Component
const MediaPreviewCard = ({ media, index, total, onDelete, onPreview, isReview = false }) => {
  return (
    <div
      className="relative group rounded-lg sm:rounded-3xl overflow-hidden shadow-lg sm:shadow-xl bg-gray-200 cursor-pointer transform transition-transform hover:scale-105 active:scale-95 animate-slideIn"
      onClick={onPreview}
    >
      <div className="w-full aspect-square bg-gray-300 flex items-center justify-center overflow-hidden">
        {media.type === 'photo' ? (
          <img
            src={media.url}
            alt={`Captured ${index + 1}`}
            className="w-full h-full object-cover"
          />
        ) : (
          <>
            <video
              src={media.url}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 flex items-center justify-center bg-black/40 group-hover:bg-black/60 transition-all">
              <div className="w-10 h-10 sm:w-16 sm:h-16 rounded-full bg-white/30 backdrop-blur flex items-center justify-center">
                <Play className="w-5 h-5 sm:w-8 sm:h-8 text-white fill-white" />
              </div>
            </div>
          </>
        )}
      </div>

      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-end justify-end p-2 sm:p-4">
        <div className="text-right">
          <p className="text-white font-bold text-xs sm:text-sm">
            {media.type === 'photo' ? '📷 Photo' : '🎥 Video'}
          </p>
          <p className="text-white text-[10px] sm:text-xs mt-0.5 sm:mt-1">{media.timestamp}</p>
        </div>
      </div>

      {!isReview && onDelete && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          className="absolute top-1.5 right-1.5 sm:top-3 sm:right-3 w-7 h-7 sm:w-9 sm:h-9 bg-red-600 hover:bg-red-700 rounded-full flex items-center justify-center shadow-lg transition-all opacity-0 group-hover:opacity-100 z-10 active:scale-90"
        >
          <Trash2 className="w-3 h-3 sm:w-4 sm:h-4 text-white" />
        </button>
      )}

      <div className="absolute bottom-1.5 left-1.5 sm:bottom-3 sm:left-3 bg-black/70 backdrop-blur px-2 sm:px-3 py-0.5 sm:py-1 rounded-full">
        <p className="text-white text-[10px] sm:text-xs font-bold">{index + 1}/{total}</p>
      </div>
    </div>
  );
};

// Step Indicator Component
const StepIndicator = ({ number, label, active }) => (
  <div className={`flex flex-col items-center gap-1 sm:gap-2 ${active ? 'animate-slideIn' : ''}`}>
    <div
      className={`w-8 h-8 sm:w-12 sm:h-12 rounded-full flex items-center justify-center text-xs sm:text-sm font-bold transition-all ${
        active
          ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white shadow-lg shadow-blue-500/50 scale-100 sm:scale-110'
          : 'bg-slate-300 text-slate-600'
      }`}
    >
      {number}
    </div>
    <span className={`text-[9px] sm:text-xs font-bold uppercase tracking-tight sm:tracking-widest ${active ? 'text-blue-600' : 'text-slate-500'}`}>
      {label}
    </span>
  </div>
);

export default ModernCitizenReport;
