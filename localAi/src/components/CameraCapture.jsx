import React, { useEffect, useRef, useState, forwardRef, useImperativeHandle } from 'react';
import { AlertCircle, RefreshCw, Upload, X, RotateCcw, Loader2, ZoomIn, ZoomOut, Sun, Droplets, Sparkles } from 'lucide-react';

const CameraCapture = forwardRef(function CameraCapture({
  visible,
  maxCount = 3,
  onCapture,
  onClose,
  onRequestUpload
}, ref) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);
  const streamRef = useRef(null);
  const recordingIntervalRef = useRef(null);
  const longPressTimerRef = useRef(null);
  const isLongPressRef = useRef(false);

  const [isInitializing, setIsInitializing] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [cameraErrorType, setCameraErrorType] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [availableCameras, setAvailableCameras] = useState([]);
  const [selectedCameraId, setSelectedCameraId] = useState(null);
  const [isSwitchingCamera, setIsSwitchingCamera] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [facingMode, setFacingMode] = useState('environment'); // 'user' or 'environment' - default to back camera
  
  // Camera controls
  const [zoom, setZoom] = useState(1);
  const [maxZoom, setMaxZoom] = useState(3);
  const [minZoom, setMinZoom] = useState(1);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [activeFilter, setActiveFilter] = useState('none');
  const [showControls, setShowControls] = useState(false);
  const [supportsZoom, setSupportsZoom] = useState(false);

  const filters = {
    none: '',
    grayscale: 'grayscale(100%)',
    sepia: 'sepia(100%)',
    vintage: 'sepia(50%) contrast(110%) brightness(110%)',
    cool: 'saturate(120%) hue-rotate(180deg) brightness(105%)',
    warm: 'saturate(120%) hue-rotate(-20deg) brightness(105%)',
    dramatic: 'contrast(150%) brightness(90%) saturate(80%)',
    vibrant: 'saturate(150%) contrast(110%)',
    noir: 'grayscale(100%) contrast(120%) brightness(95%)'
  };

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    onResize();
    window.addEventListener('resize', onResize);
    const onDeviceChange = () => enumerateCameras();
    if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) {
      navigator.mediaDevices.addEventListener('devicechange', onDeviceChange);
    }
    return () => {
      window.removeEventListener('resize', onResize);
      if (navigator.mediaDevices && navigator.mediaDevices.removeEventListener) {
        navigator.mediaDevices.removeEventListener('devicechange', onDeviceChange);
      }
      cleanup();
    };
  }, []);

  useEffect(() => {
    if (isRecording) {
      recordingIntervalRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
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

  // Apply zoom to video track
  useEffect(() => {
    if (streamRef.current && cameraReady && supportsZoom) {
      const videoTrack = streamRef.current.getVideoTracks()[0];
      if (videoTrack) {
        const capabilities = videoTrack.getCapabilities();
        if (capabilities.zoom) {
          const clampedZoom = Math.min(Math.max(zoom, capabilities.zoom.min), capabilities.zoom.max);
          const constraints = {
            advanced: [{ zoom: clampedZoom }]
          };
          videoTrack.applyConstraints(constraints).catch((err) => {
            console.log('Zoom constraint failed:', err);
          });
        }
      }
    }
  }, [zoom, cameraReady, supportsZoom]);

  useImperativeHandle(ref, () => ({
    async start() {
      await startCamera();
    },
    async close() {
      onClose?.();
      cleanup();
    }
  }));

  const enumerateCameras = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
        return [];
      }
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = devices
        .filter(device => device.kind === 'videoinput')
        .map((device, index) => ({
          id: device.deviceId,
          label: device.label || `Camera ${index + 1}`,
          kind: device.kind,
          groupId: device.groupId
        }));
      setAvailableCameras(videoDevices);
      if (videoDevices.length > 0 && !selectedCameraId) {
        setSelectedCameraId(videoDevices[0].id);
      }
      return videoDevices;
    } catch {
      return [];
    }
  };

  const validateCameraStream = (stream, expectedDeviceId = null) => {
    try {
      const videoTracks = stream.getVideoTracks();
      if (videoTracks.length === 0) {
        return { isValid: false, error: 'No video tracks in stream' };
      }
      const videoTrack = videoTracks[0];
      const settings = videoTrack.getSettings();
      if (expectedDeviceId && settings.deviceId !== expectedDeviceId) {
        return { isValid: false, error: 'Wrong camera device selected' };
      }
      if (videoTrack.readyState !== 'live') {
        return { isValid: false, error: 'Video track is not live' };
      }
      if (!settings.width || !settings.height) {
        return { isValid: false, error: 'Invalid video dimensions' };
      }
      return { isValid: true, deviceId: settings.deviceId };
    } catch (error) {
      return { isValid: false, error: error.message };
    }
  };

  const startCamera = async () => {
    if (isInitializing) return;
    setIsInitializing(true);
    setCameraError(null);
    setCameraReady(false);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera not supported in this browser');
      }
      if (!window.isSecureContext && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
        const err = new Error('Camera requires HTTPS (or localhost). Please open this site using https://');
        err.name = 'SecurityError';
        throw err;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }
      let stream = null;
      const baseVideoConstraints = {
        width: { ideal: isMobile ? 720 : 1280 },
        height: { ideal: isMobile ? 1280 : 720 },
        frameRate: { ideal: 30, max: isMobile ? 30 : 60 },
        facingMode: facingMode
      };
      const audioConstraints = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
      const candidates = [];
      if (selectedCameraId) {
        candidates.push({ video: { ...baseVideoConstraints, deviceId: { exact: selectedCameraId } }, audio: audioConstraints });
        candidates.push({ video: { ...baseVideoConstraints, deviceId: { ideal: selectedCameraId } }, audio: audioConstraints });
      }
      candidates.push({ video: { ...baseVideoConstraints }, audio: audioConstraints });
      candidates.push({ video: { facingMode: facingMode }, audio: audioConstraints });
      candidates.push({ video: true, audio: audioConstraints });
      let lastError = null;
      for (const c of candidates) {
        try {
          stream = await navigator.mediaDevices.getUserMedia(c);
          break;
        } catch (e) {
          lastError = e;
        }
      }
      if (!stream) {
        throw lastError || new Error('Camera access failed');
      }
      const validation = validateCameraStream(stream);
      if (!validation.isValid) {
        stream.getTracks().forEach(track => track.stop());
        throw new Error(`Stream validation failed: ${validation.error}`);
      }
      streamRef.current = stream;
      const video = videoRef.current;
      video.srcObject = stream;
      video.muted = true;
      video.playsInline = true;
      video.autoplay = true;
      
      // Get zoom capabilities and set proper ranges
      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        const capabilities = videoTrack.getCapabilities();
        if (capabilities.zoom) {
          setSupportsZoom(true);
          setMinZoom(capabilities.zoom.min || 1);
          setMaxZoom(capabilities.zoom.max || 3);
          setZoom(capabilities.zoom.min || 1);
        } else {
          setSupportsZoom(false);
          setMinZoom(1);
          setMaxZoom(1);
          setZoom(1);
        }
      }
      
      setCameraReady(true);
      await video.play().catch(() => {});
      const mimeTypes = ['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm;codecs=h264,opus','video/webm','video/mp4'];
      let selectedMimeType = '';
      for (const m of mimeTypes) {
        if (window.MediaRecorder && MediaRecorder.isTypeSupported(m)) { selectedMimeType = m; break; }
      }
      const options = selectedMimeType
        ? { mimeType: selectedMimeType, videoBitsPerSecond: 2500000, audioBitsPerSecond: 128000 }
        : { videoBitsPerSecond: 2500000, audioBitsPerSecond: 128000 };
      const mediaRecorder = new MediaRecorder(stream, options);
      mediaRecorderRef.current = mediaRecorder;
      recordedChunksRef.current = [];
      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };
      mediaRecorder.onstop = () => {
        if (recordedChunksRef.current.length > 0) {
          const blob = new Blob(recordedChunksRef.current, { type: mediaRecorder.mimeType || 'video/webm' });
          if (blob.size > 0) {
            const url = URL.createObjectURL(blob);
            onCapture?.({
              id: Date.now(),
              blob,
              url,
              type: 'video',
              timestamp: new Date().toLocaleTimeString()
            });
            recordedChunksRef.current = [];
            setIsRecording(false);
            setRecordingTime(0);
            onClose?.();
          }
        }
      };
    } catch (error) {
      let errorMessage = 'Camera access failed';
      let canRetry = false;
      let retryAction = null;
      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        errorMessage = 'Camera/Microphone permission denied. Please allow access and refresh the page.';
        canRetry = true;
        retryAction = 'permission';
      } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
        errorMessage = 'No camera found on this device. Please ensure your camera is connected.';
        retryAction = 'no_camera';
      } else if (error.name === 'NotReadableError' || error.name === 'TrackStartError') {
        errorMessage = 'Camera is already in use by another application. Please close other apps using the camera and try again.';
        canRetry = true;
        retryAction = 'camera_busy';
      } else if (error.name === 'SecurityError') {
        errorMessage = error.message;
      } else if (error.message) {
        errorMessage = error.message;
        if (error.message.toLowerCase().includes('not supported')) {
          retryAction = 'no_camera';
        }
      }
      setCameraError(errorMessage);
      setCameraErrorType(retryAction);
      cleanup();
      if (canRetry) {
        setCameraError(`${errorMessage} Tap here to retry.`);
      }
    } finally {
      setIsInitializing(false);
    }
  };

  const cleanup = () => {
    if (isRecording && mediaRecorderRef.current?.state === 'recording') {
      try { mediaRecorderRef.current.stop(); } catch {}
    }
    if (mediaRecorderRef.current) {
      try {
        mediaRecorderRef.current.ondataavailable = null;
        mediaRecorderRef.current.onerror = null;
        mediaRecorderRef.current.onstop = null;
      } catch {}
      mediaRecorderRef.current = null;
    }
    if (streamRef.current) {
      const tracks = streamRef.current.getTracks();
      tracks.forEach(track => {
        try { track.enabled = false; track.stop(); } catch {}
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      try {
        videoRef.current.pause();
        videoRef.current.srcObject = null;
        videoRef.current.onloadeddata = null;
        videoRef.current.onplaying = null;
        videoRef.current.onerror = null;
      } catch {}
    }
    recordedChunksRef.current = [];
    setCameraReady(false);
    setIsRecording(false);
    setRecordingTime(0);
    setIsInitializing(false);
  };

  const handleCameraButtonPress = () => {
    if (isRecording) return;
    isLongPressRef.current = false;
    longPressTimerRef.current = setTimeout(() => {
      isLongPressRef.current = true;
      startRecording();
    }, 500);
  };

  const handleCameraButtonRelease = () => {
    if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
    if (isRecording) {
      stopRecording();
    } else if (!isLongPressRef.current) {
      capturePhoto();
    }
    isLongPressRef.current = false;
  };

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) {
      setCameraError('Camera elements not ready');
      return;
    }
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video.videoWidth || !video.videoHeight) {
      setCameraError('Video feed not ready. Please wait.');
      return;
    }
    const ctx = canvas.getContext('2d');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    // Apply filters to canvas
    ctx.filter = getComputedFilterString();
    
    // Mirror for front camera
    if (facingMode === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.filter = 'none';
    
    const url = canvas.toDataURL('image/jpeg', 0.92);
    onCapture?.({
      id: Date.now(),
      url,
      type: 'photo',
      timestamp: new Date().toLocaleTimeString()
    });
    onClose?.();
  };

  const startRecording = () => {
    if (!mediaRecorderRef.current) {
      setCameraError('Recording not available');
      return;
    }
    mediaRecorderRef.current.start(100);
    setIsRecording(true);
    setRecordingTime(0);
  };

  const stopRecording = () => {
    if (!mediaRecorderRef.current) return;
    try { mediaRecorderRef.current.stop(); } catch {}
  };

  const retryCamera = () => {
    setCameraError(null);
    setCameraReady(false);
    cleanup();
    startCamera();
  };

  const switchCamera = async () => {
    if (isSwitchingCamera || availableCameras.length <= 1) return;
    setIsSwitchingCamera(true);
    setCameraError(null);
    try {
      const currentIndex = availableCameras.findIndex(cam => cam.id === selectedCameraId);
      if (currentIndex === -1) {
        const nextCamera = availableCameras[0];
        setSelectedCameraId(nextCamera.id);
      } else {
        const nextIndex = (currentIndex + 1) % availableCameras.length;
        const nextCamera = availableCameras[nextIndex];
        setSelectedCameraId(nextCamera.id);
      }
      cleanup();
      setTimeout(() => { startCamera(); }, 200);
    } catch (error) {
      setCameraError('Failed to switch camera: ' + error.message);
    } finally {
      setIsSwitchingCamera(false);
    }
  };

  const toggleFacingMode = async () => {
    if (isSwitchingCamera) return;
    
    const newMode = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(newMode);
    setIsSwitchingCamera(true);
    setCameraError(null);
    
    // Reset zoom when switching cameras
    setZoom(1);
    
    cleanup();
    
    // Give time for cleanup before starting new camera
    setTimeout(async () => { 
      try {
        await startCamera();
      } catch (error) {
        console.error('Error switching camera:', error);
      } finally {
        setIsSwitchingCamera(false);
      }
    }, 300);
  };

  const getComputedFilterString = () => {
    const adjustments = `brightness(${brightness / 100}) contrast(${contrast / 100}) saturate(${saturation / 100})`;
    if (activeFilter !== 'none' && filters[activeFilter]) {
      return `${adjustments} ${filters[activeFilter]}`;
    }
    return adjustments;
  };

  const resetControls = () => {
    setZoom(1);
    setBrightness(100);
    setContrast(100);
    setSaturation(100);
    setActiveFilter('none');
  };

  if (!visible) return null;

  return (
    <div className="fixed inset-0 bg-black z-50 flex flex-col h-screen">
      <div className="relative flex-1 w-full h-full overflow-hidden">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover absolute inset-0 z-0"
          style={{ 
            transform: facingMode === 'user' ? 'scaleX(-1)' : 'scaleX(1)',
            backgroundColor: 'black',
            filter: getComputedFilterString()
          }}
        />
      </div>
      <canvas ref={canvasRef} className="hidden" />
      
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
        {cameraError ? (
          <div className="pointer-events-auto flex flex-col items-center justify-center gap-3 sm:gap-4 text-center px-4 max-w-sm bg-black/80 rounded-3xl p-6 sm:p-8 backdrop-blur">
            <AlertCircle className="w-12 h-12 sm:w-16 sm:h-16 text-red-500" />
            <div>
              <p className="text-white text-lg sm:text-xl font-bold mb-2">Camera Error</p>
              <p className="text-white/80 text-sm sm:text-base">{cameraError}</p>
            </div>
            <div className="flex flex-col gap-2 w-full mt-2">
              {cameraErrorType !== 'no_camera' && (
                <button onClick={retryCamera} className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold flex items-center justify-center gap-2 transition-all active:scale-95">
                  <RefreshCw className="w-4 h-4" />
                  Try Again
                </button>
              )}
              {cameraErrorType === 'no_camera' && onRequestUpload && (
                <button onClick={onRequestUpload} className="px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold flex items-center justify-center gap-2 transition-all active:scale-95">
                  <Upload className="w-4 h-4" />
                  Upload Instead
                </button>
              )}
              <button onClick={enumerateCameras} className="px-6 py-3 bg-slate-700 hover:bg-slate-800 text-white rounded-lg font-semibold transition-all active:scale-95">
                Refresh Devices
              </button>
              {availableCameras.length > 0 && (
                <div className="w-full">
                  <select
                    value={selectedCameraId || ''}
                    onChange={(e) => setSelectedCameraId(e.target.value)}
                    className="w-full px-4 py-2 rounded-lg bg-black/60 text-white border border-white/20"
                  >
                    <option value="" disabled>Select Camera</option>
                    {availableCameras.map(cam => (
                      <option key={cam.id} value={cam.id}>{cam.label}</option>
                    ))}
                  </select>
                </div>
              )}
              <button onClick={onClose} className="px-6 py-3 bg-gray-600 hover:bg-gray-700 text-white rounded-lg font-semibold transition-all active:scale-95">
                Close
              </button>
            </div>
          </div>
        ) : !cameraReady ? (
          <div className="pointer-events-auto absolute top-3 sm:top-6 left-3 sm:left-6 flex items-center gap-2 bg-black/80 px-3 sm:px-4 py-2 rounded-full backdrop-blur">
            <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
            <p className="text-white text-sm">Starting camera...</p>
          </div>
        ) : (
          <>
            {/* Top Controls */}
            <div className="absolute top-0 left-0 right-0 p-3 sm:p-6 flex items-start justify-between pointer-events-auto z-20">
              <div className="flex gap-2">
                {/* Toggle Front/Back Camera - More Prominent */}
                <button 
                  onClick={toggleFacingMode} 
                  disabled={isSwitchingCamera}
                  className="h-10 sm:h-12 px-4 bg-blue-600 hover:bg-blue-700 rounded-full flex items-center justify-center gap-2 shadow-lg transition-all active:scale-95 backdrop-blur disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSwitchingCamera ? (
                    <Loader2 className="w-5 h-5 sm:w-6 sm:h-6 text-white animate-spin" />
                  ) : (
                    <>
                      <RotateCcw className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                      <span className="text-white font-semibold text-sm">
                        {facingMode === 'user' ? 'Back' : 'Front'}
                      </span>
                    </>
                  )}
                </button>
                
                {/* Controls Toggle */}
                <button 
                  onClick={() => setShowControls(!showControls)}
                  className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center shadow-lg transition-all active:scale-95 backdrop-blur ${
                    showControls ? 'bg-purple-600' : 'bg-black/60 hover:bg-black/80'
                  }`}
                >
                  <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                </button>
              </div>

              <button 
                onClick={onClose} 
                className="w-10 h-10 sm:w-12 sm:h-12 bg-red-600/90 hover:bg-red-700 rounded-full flex items-center justify-center shadow-lg transition-all active:scale-95"
              >
                <X className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
              </button>
            </div>

            {/* Recording Indicator */}
            {isRecording && (
              <div className="absolute top-20 left-1/2 transform -translate-x-1/2 bg-red-600 px-4 py-2 rounded-full flex items-center gap-2 pointer-events-auto">
                <div className="w-3 h-3 bg-white rounded-full animate-pulse" />
                <span className="text-white font-bold">{Math.floor(recordingTime / 60)}:{(recordingTime % 60).toString().padStart(2, '0')}</span>
              </div>
            )}

            {/* Side Controls Panel */}
            {showControls && !isRecording && (
              <div className="absolute right-3 sm:right-6 top-20 bottom-32 flex flex-col justify-center gap-6 pointer-events-auto">
                {/* Zoom Control */}
                {supportsZoom ? (
                  <div className="bg-black/80 rounded-2xl p-4 backdrop-blur">
                    <div className="flex flex-col items-center gap-3">
                      <ZoomIn className="w-5 h-5 text-white" />
                      <input
                        type="range"
                        min={minZoom}
                        max={maxZoom}
                        step="0.1"
                        value={zoom}
                        onChange={(e) => setZoom(parseFloat(e.target.value))}
                        className="w-24 h-2 bg-white/20 rounded-lg appearance-none cursor-pointer slider-vertical"
                        style={{ writingMode: 'bt-lr', WebkitAppearance: 'slider-vertical' }}
                      />
                      <ZoomOut className="w-5 h-5 text-white" />
                      <span className="text-white text-xs font-bold">{zoom.toFixed(1)}x</span>
                    </div>
                  </div>
                ) : (
                  <div className="bg-black/80 rounded-2xl p-3 backdrop-blur">
                    <div className="flex flex-col items-center gap-2">
                      <ZoomIn className="w-5 h-5 text-white/50" />
                      <span className="text-white/50 text-xs text-center">Not supported</span>
                    </div>
                  </div>
                )}

                {/* Brightness Control */}
                <div className="bg-black/80 rounded-2xl p-4 backdrop-blur">
                  <div className="flex flex-col items-center gap-3">
                    <Sun className="w-5 h-5 text-yellow-400" />
                    <input
                      type="range"
                      min="50"
                      max="200"
                      step="5"
                      value={brightness}
                      onChange={(e) => setBrightness(parseInt(e.target.value))}
                      className="w-24 h-2 bg-white/20 rounded-lg appearance-none cursor-pointer slider-vertical"
                      style={{ writingMode: 'bt-lr', WebkitAppearance: 'slider-vertical' }}
                    />
                    <span className="text-white text-xs font-bold">{brightness}%</span>
                  </div>
                </div>

                {/* Reset Button */}
                <button
                  onClick={resetControls}
                  className="bg-black/80 hover:bg-black rounded-full p-3 backdrop-blur transition-all active:scale-95"
                  title="Reset controls"
                >
                  <RefreshCw className="w-5 h-5 text-white" />
                </button>
              </div>
            )}

            {/* Filter Bar */}
            {showControls && !isRecording && (
              <div className="absolute bottom-32 sm:bottom-40 left-0 right-0 px-3 pointer-events-auto">
                <div className="max-w-2xl mx-auto">
                  <div className="bg-black/80 rounded-2xl p-3 backdrop-blur overflow-x-auto">
                    <div className="flex gap-2 min-w-max">
                      {Object.keys(filters).map((filterName) => (
                        <button
                          key={filterName}
                          onClick={() => setActiveFilter(filterName)}
                          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all active:scale-95 whitespace-nowrap ${
                            activeFilter === filterName
                              ? 'bg-blue-600 text-white'
                              : 'bg-white/10 text-white hover:bg-white/20'
                          }`}
                        >
                          {filterName.charAt(0).toUpperCase() + filterName.slice(1)}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Bottom Camera Controls */}
      {!cameraError && cameraReady && (
        <div className="bg-black/90 border-t-2 border-slate-700 px-3 sm:px-6 py-4 sm:py-8">
          <div className="max-w-2xl mx-auto space-y-3 sm:space-y-6">
            <div className="flex justify-center">
              <button
                onMouseDown={handleCameraButtonPress}
                onMouseUp={handleCameraButtonRelease}
                onMouseLeave={handleCameraButtonRelease}
                onTouchStart={handleCameraButtonPress}
                onTouchEnd={handleCameraButtonRelease}
                className={`w-20 h-20 sm:w-28 sm:h-28 rounded-full flex items-center justify-center shadow-2xl transition-all transform active:scale-90 pointer-events-auto ${
                  isRecording ? 'bg-red-600 animate-pulse' : 'bg-gradient-to-br from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700'
                }`}
              >
                {isRecording && (
                  <div className="w-8 h-8 sm:w-12 sm:h-12 bg-white rounded-sm" />
                )}
              </button>
            </div>
            <div className="flex items-center justify-center gap-3 text-white text-xs sm:text-sm">
              <p>Tap: Photo</p>
              <span className="opacity-50">•</span>
              <p>Hold: Video</p>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        input[type="range"]::-webkit-slider-thumb {
          appearance: none;
          width: 16px;
          height: 16px;
          border-radius: 50%;
          background: #3b82f6;
          cursor: pointer;
        }
        input[type="range"]::-moz-range-thumb {
          width: 16px;
          height: 16px;
          border-radius: 50%;
          background: #3b82f6;
          cursor: pointer;
          border: none;
        }
      `}</style>
    </div>
  );
});

export default CameraCapture;
