import React, { useState, useRef } from 'react';
import { Upload, Video, Camera, X, CheckCircle, AlertCircle } from 'lucide-react';
import FaceVideoRecorder from './FaceVideoRecorder';

const KycVideoUploader = ({ onVideoSelected, onCancel }) => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [selectedFileUrl, setSelectedFileUrl] = useState(null);
  const [error, setError] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [mode, setMode] = useState('select'); // 'select', 'record'
  const fileInputRef = useRef(null);

  const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
  const ALLOWED_TYPES = ['video/webm', 'video/mp4', 'video/avi', 'video/mov', 'video/quicktime'];

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // Validate file type
    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Invalid video format. Please select a WebM, MP4, AVI, or MOV file.');
      return;
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      setError('File too large. Maximum size is 50MB.');
      return;
    }

    // Validate video duration (basic check)
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      window.URL.revokeObjectURL(video.src);
      
      if (video.duration < 3) {
        setError('Video too short. Minimum duration is 3 seconds.');
        return;
      }
      
      if (video.duration > 60) {
        setError('Video too long. Maximum duration is 60 seconds.');
        return;
      }

      setSelectedFile(file);
      setSelectedFileUrl(video.src);
      setError(null);
    };
    
    video.onerror = () => {
      setError('Unable to validate video file. Please try another file.');
    };
    
    video.src = URL.createObjectURL(file);
  };

  const handleConfirmSelection = () => {
    if (selectedFile) {
      onVideoSelected(selectedFile);
    }
  };

  const handleRecordVideo = () => {
    setMode('record');
    setIsRecording(true);
  };

  const handleVideoRecorded = (videoBlob) => {
    setSelectedFile(videoBlob);
    setSelectedFileUrl(URL.createObjectURL(videoBlob));
    setIsRecording(false);
    setMode('select');
  };

  const handleCancelRecording = () => {
    setIsRecording(false);
    setMode('select');
  };

  const resetSelection = () => {
    setSelectedFile(null);
    setSelectedFileUrl(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg p-6 mx-4">
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-xl font-bold text-slate-900">Upload KYC Video</h3>
        <button
          onClick={onCancel}
          className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
        >
          <X size={20} />
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700">
          <AlertCircle size={16} />
          <span className="text-sm">{error}</span>
        </div>
      )}

      {mode === 'select' && !selectedFile && (
        <div className="space-y-4">
          <div className="text-center mb-6">
            <p className="text-slate-600 mb-4">Choose how to provide your KYC video:</p>
            <div className="text-sm text-slate-500 bg-blue-50 p-3 rounded-lg">
              <p>Requirements:</p>
              <ul className="text-left mt-1 space-y-1">
                <li>• Video duration: 3-60 seconds</li>
                <li>• Clear face visibility</li>
                <li>• Good lighting conditions</li>
               
              </ul>
            </div>
          </div>

          {/* <button
            onClick={() => fileInputRef.current?.click()}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 px-4 rounded-lg transition-colors flex items-center justify-center gap-3"
          >
            <Upload size={20} />
            Select Video File
          </button> */}

          <button
            onClick={handleRecordVideo}
            className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-4 px-4 rounded-lg transition-colors flex items-center justify-center gap-3"
          >
            <Camera size={20} />
            Record Video Now
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="video/*"
            onChange={handleFileSelect}
            className="hidden"
          />
        </div>
      )}

      {selectedFile && (
        <div className="space-y-4">
          <div className="text-center mb-4">
            <div className="w-16 h-16 mx-auto mb-3 bg-green-100 rounded-full flex items-center justify-center">
              <CheckCircle className="text-green-600" size={24} />
            </div>
            <h4 className="font-semibold text-slate-900">Video Selected</h4>
            <p className="text-sm text-slate-600">{selectedFile.name}</p>
            <p className="text-xs text-slate-500">
              Size: {(selectedFile.size / (1024 * 1024)).toFixed(1)} MB
            </p>
          </div>

          {selectedFileUrl && (
            <div className="bg-slate-100 rounded-lg p-4">
              <video
                src={selectedFileUrl}
                controls
                className="w-full max-h-48 rounded"
                muted
              />
            </div>
          )}

          <div className="flex gap-3">
            <button
              onClick={resetSelection}
              className="flex-1 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold py-3 px-4 rounded-lg transition-colors"
            >
              Choose Different
            </button>
            <button
              onClick={handleConfirmSelection}
              className="flex-1 bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              <CheckCircle size={16} />
              Use This Video
            </button>
          </div>
        </div>
      )}

      {mode === 'record' && isRecording && (
        <div className="space-y-4">
          <FaceVideoRecorder
            onVideoRecorded={(videoBlob) => {
              setSelectedFile(videoBlob);
              setSelectedFileUrl(URL.createObjectURL(videoBlob));
              setIsRecording(false);
              setMode('select');
            }}
            onCancel={() => {
              setIsRecording(false);
              setMode('select');
            }}
          />
        </div>
      )}
    </div>
  );
};

export default KycVideoUploader;