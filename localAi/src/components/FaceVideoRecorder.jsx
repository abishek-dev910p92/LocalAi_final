import React, { useState, useRef, useEffect } from 'react';
import { Camera, CameraOff, Video, Square, CheckCircle, XCircle, RotateCcw } from 'lucide-react';

const FaceVideoRecorder = ({ onVideoRecorded, onCancel }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isPreview, setIsPreview] = useState(false);
  const [recordedBlob, setRecordedBlob] = useState(null);
  const [recordingTime, setRecordingTime] = useState(0);
  const [error, setError] = useState(null);
  const [stream, setStream] = useState(null);

  const videoRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);

  const MAX_RECORDING_TIME = 10000; // 10 seconds
  const MIN_RECORDING_TIME = 3000; // 3 seconds

  useEffect(() => {
    // Start camera automatically when component mounts
    startCamera();
    
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  // Monitor video visibility and ensure it's playing
  useEffect(() => {
    if (stream && videoRef.current && !isPreview) {
      const enforceVisibility = () => {
        const video = videoRef.current;
        if (video && stream) {
          const tracks = stream.getVideoTracks();
          if (tracks.length > 0 && tracks[0].readyState === 'live') {
            // Ensure video is playing
            if (video.paused && !video.ended && video.srcObject) {
              video.play().catch(err => {
                console.error('FaceVideoRecorder auto-play error:', err);
              });
            }
          }
        }
      };

      enforceVisibility();
      const visibilityInterval = setInterval(enforceVisibility, 200);
      return () => clearInterval(visibilityInterval);
    }
  }, [stream, isPreview]);

  const startCamera = async () => {
    try {
      setError(null);
      console.log('📹 FaceVideoRecorder: Starting camera...');
      
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user'
        },
        audio: false
      });

      console.log('📹 FaceVideoRecorder: Camera stream obtained');
      
      // Validate stream
      const videoTracks = mediaStream.getVideoTracks();
      if (videoTracks.length === 0) {
        throw new Error('No video tracks found in camera stream');
      }

      const videoTrack = videoTracks[0];
      console.log('📹 FaceVideoRecorder: Video track readyState:', videoTrack.readyState);

      setStream(mediaStream);

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;

        // Add event listeners to ensure video plays
        const onLoadedMetadata = () => {
          console.log('📹 FaceVideoRecorder: Video metadata loaded');
          console.log('📹 FaceVideoRecorder: Video dimensions:', videoRef.current.videoWidth, 'x', videoRef.current.videoHeight);
          videoRef.current.play().catch(err => {
            console.error('FaceVideoRecorder play error:', err);
          });
        };

        const onPlaying = () => {
          console.log('📹 FaceVideoRecorder: Video is playing');
        };

        const onError = (e) => {
          console.error('📹 FaceVideoRecorder: Video error:', e);
          setError('Video playback error. Please try again.');
        };

        videoRef.current.addEventListener('loadedmetadata', onLoadedMetadata);
        videoRef.current.addEventListener('playing', onPlaying);
        videoRef.current.addEventListener('error', onError);
      }
    } catch (err) {
      console.error('📹 FaceVideoRecorder: Camera access error:', err);
      setError(`Unable to access camera: ${err.message}. Please ensure camera permissions are granted.`);
    }
  };

  const startRecording = () => {
    if (!stream) return;

    setError(null);
    chunksRef.current = [];
    setRecordingTime(0);

    try {
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'video/webm;codecs=vp8'
      });

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        setRecordedBlob(blob);
        setIsPreview(true);
        
        // Set the recorded video as source for preview
        if (videoRef.current) {
          const url = URL.createObjectURL(blob);
          videoRef.current.srcObject = null; // Clear the stream
          videoRef.current.src = url; // Set the recorded video
          videoRef.current.controls = true; // Show controls for preview
          videoRef.current.muted = false; // Unmute for preview
          videoRef.current.load();
          videoRef.current.play().catch(err => {
            console.error('Preview play error:', err);
          });
        }
      };

      mediaRecorder.start();
      mediaRecorderRef.current = mediaRecorder;
      setIsRecording(true);

      // Start timer
      timerRef.current = setInterval(() => {
        setRecordingTime(prev => {
          const newTime = prev + 100;
          if (newTime >= MAX_RECORDING_TIME) {
            stopRecording();
          }
          return newTime;
        });
      }, 100);
    } catch (err) {
      setError('Unable to start recording. Please try again.');
      console.error('Recording start error:', err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  };

  const retakeVideo = () => {
    setIsPreview(false);
    setRecordedBlob(null);
    setRecordingTime(0);
    chunksRef.current = [];

    // Restart camera
    if (videoRef.current && stream) {
      videoRef.current.controls = false; // Remove controls
      videoRef.current.muted = true; // Mute for live preview
      videoRef.current.src = ''; // Clear the blob URL
      videoRef.current.srcObject = stream; // Restore the live stream
      videoRef.current.play().catch(err => {
        console.error('Retake play error:', err);
      });
    }
  };

  const confirmVideo = () => {
    if (recordedBlob && recordingTime >= MIN_RECORDING_TIME) {
      onVideoRecorded(recordedBlob);
    } else {
      setError(`Video must be at least ${MIN_RECORDING_TIME / 1000} seconds long.`);
    }
  };

  const formatTime = (milliseconds) => {
    const seconds = Math.floor(milliseconds / 1000);
    const ms = Math.floor((milliseconds % 1000) / 100);
    return `${seconds}.${ms}s`;
  };

  const recordingProgress = (recordingTime / MAX_RECORDING_TIME) * 100;

  // Show loading state while camera is initializing
  if (!stream && !error) {
    return (
      <div className="w-full max-w-md mx-auto p-6 bg-white rounded-lg shadow-lg">
        <div className="text-center mb-6">
          <Camera className="w-16 h-16 mx-auto mb-4 text-blue-500 animate-pulse" />
          <h2 className="text-2xl font-bold mb-2">Face Video Verification</h2>
          <p className="text-gray-600">
            Initializing camera...
          </p>
        </div>
      </div>
    );
  }

  // Show error state
  if (error && !stream) {
    return (
      <div className="w-full max-w-md mx-auto p-6 bg-white rounded-lg shadow-lg">
        <div className="text-center mb-6">
          <XCircle className="w-16 h-16 mx-auto mb-4 text-red-500" />
          <h2 className="text-2xl font-bold mb-2">Camera Access Required</h2>
          <p className="text-gray-600 mb-4">
            {error}
          </p>
          <button
            onClick={startCamera}
            className="w-full bg-blue-500 hover:bg-blue-600 text-white font-semibold py-3 px-6 rounded-lg flex items-center justify-center gap-2 transition-colors"
          >
            <Camera className="w-5 h-5" />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto p-6 bg-white rounded-lg shadow-lg">
      <div className="text-center mb-4">
        <h2 className="text-2xl font-bold mb-2">Face Video Verification</h2>
     <p className="text-sm text-gray-600">
  {isPreview 
    ? "Review your recorded video" 
    : <>Keep your face visible for 3–10 seconds and read aloud the displayed line: <strong>"I am the responsible person for uploading this news in LocalAi TV."</strong></>
  }
</p>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
          <XCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      <div className="relative bg-gray-900 rounded-lg overflow-hidden mb-4" style={{ aspectRatio: '4/3' }}>
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={!isPreview}
          className="absolute inset-0 w-full h-full object-cover"
          style={{ transform: 'scaleX(-1)' }}
        />

        {isRecording && (
          <div className="absolute top-4 left-4 flex items-center gap-2 bg-red-500 text-white px-3 py-1 rounded-full">
            <div className="w-3 h-3 bg-white rounded-full animate-pulse" />
            <span className="text-sm font-semibold">REC</span>
          </div>
        )}

        {isRecording && (
          <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-50 p-2">
            <div className="text-white text-center text-sm font-mono mb-1">
              {formatTime(recordingTime)} / {formatTime(MAX_RECORDING_TIME)}
            </div>
            <div className="w-full bg-gray-700 h-1 rounded-full overflow-hidden">
              <div 
                className="bg-red-500 h-full transition-all duration-100"
                style={{ width: `${recordingProgress}%` }}
              />
            </div>
          </div>
        )}
      </div>

      <div className="flex gap-3">
        {!isPreview ? (
          <>
            <button
              onClick={onCancel}
              className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold py-3 px-4 rounded-lg transition-colors"
            >
              Cancel
            </button>
            {isRecording ? (
              <button
                onClick={stopRecording}
                className="flex-1 bg-red-500 hover:bg-red-600 text-white font-semibold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
              >
                <Square className="w-5 h-5" />
                Stop
              </button>
            ) : (
              <button
                onClick={startRecording}
                className="flex-1 bg-red-500 hover:bg-blue-600 text-white font-semibold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
              >
                <Video className="w-5 h-5" />
                Start Recording
              </button>
            )}
          </>
        ) : (
          <>
            <button
              onClick={retakeVideo}
              className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              <RotateCcw className="w-5 h-5" />
              Retake
            </button>
            <button
              onClick={confirmVideo}
              className="flex-1 bg-green-500 hover:bg-green-600 text-white font-semibold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              <CheckCircle className="w-5 h-5" />
              Confirm
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default FaceVideoRecorder;