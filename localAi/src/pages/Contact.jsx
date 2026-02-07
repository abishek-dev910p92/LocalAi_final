import React, { useState, useEffect } from 'react';
import { Phone, Mail, MapPin, Clock, Send, User, MessageSquare, Image, Video, CheckCircle, AlertCircle } from 'lucide-react';
import { apiPost, ApiError } from '../utils/api.js';

const Contact = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
    location: ''
  });
  const [images, setImages] = useState([]);
  const [videos, setVideos] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState(null);
  const [errors, setErrors] = useState({});

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    // Clear error for this field when user starts typing
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
    // Real-time validation after user stops typing for 500ms
    clearTimeout(window.validationTimeout);
    window.validationTimeout = setTimeout(() => {
      validateField(name, value);
    }, 500);
  };

  const handleImageUpload = (e) => {
    const files = Array.from(e.target.files);
    setImages(files);
  };

  const handleVideoUpload = (e) => {
    const files = Array.from(e.target.files);
    setVideos(files);
  };

  // Real-time validation function
  const validateField = (name, value) => {
    const newErrors = { ...errors };
    
    switch (name) {
      case 'name':
        if (!value.trim()) {
          newErrors.name = 'Name is required';
        } else if (value.length < 2) {
          newErrors.name = 'Name must be at least 2 characters';
        } else if (value.length > 100) {
          newErrors.name = 'Name must not exceed 100 characters';
        } else if (!/^[a-zA-Z\s\-'.]+$/.test(value)) {
          newErrors.name = 'Name can only contain letters, spaces, hyphens, apostrophes, and periods';
        } else {
          delete newErrors.name;
        }
        break;
        
      case 'email':
        if (!value.trim()) {
          newErrors.email = 'Email is required';
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
          newErrors.email = 'Please enter a valid email address';
        } else if (value.length > 150) {
          newErrors.email = 'Email must not exceed 150 characters';
        } else {
          delete newErrors.email;
        }
        break;
        
      case 'subject':
        if (!value.trim()) {
          newErrors.subject = 'Subject is required';
        } else if (value.length > 200) {
          newErrors.subject = 'Subject must not exceed 200 characters';
        } else {
          delete newErrors.subject;
        }
        break;
        
      case 'message':
        if (!value.trim()) {
          newErrors.message = 'Message is required';
        } else if (value.length > 5000) {
          newErrors.message = 'Message must not exceed 5000 characters';
        } else {
          delete newErrors.message;
        }
        break;
        
      default:
        break;
    }
    
    setErrors(newErrors);
  };

  // Validate all fields
  const validateForm = () => {
    const newErrors = {};
    
    // Validate name
    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    } else if (formData.name.length < 2) {
      newErrors.name = 'Name must be at least 2 characters';
    } else if (formData.name.length > 100) {
      newErrors.name = 'Name must not exceed 100 characters';
    } else if (!/^[a-zA-Z\s\-'.]+$/.test(formData.name)) {
      newErrors.name = 'Name can only contain letters, spaces, hyphens, apostrophes, and periods';
    }
    
    // Validate email
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    } else if (formData.email.length > 150) {
      newErrors.email = 'Email must not exceed 150 characters';
    }
    
    // Validate subject
    if (!formData.subject.trim()) {
      newErrors.subject = 'Subject is required';
    } else if (formData.subject.length < 5) {
      newErrors.subject = 'Subject must be at least 5 characters';
    } else if (formData.subject.length > 200) {
      newErrors.subject = 'Subject must not exceed 200 characters';
    }
    
    // Validate message
    if (!formData.message.trim()) {
      newErrors.message = 'Message is required';
    } else if (formData.message.length < 10) {
      newErrors.message = 'Message must be at least 10 characters';
    } else if (formData.message.length > 5000) {
      newErrors.message = 'Message must not exceed 5000 characters';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    setSubmitStatus(null);
    
    // Validate form before submission
    if (!validateForm()) {
      setSubmitStatus({
        type: 'error',
        message: 'Please correct the errors in the form before submitting.'
      });
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      // Submit to backend API
      console.log('Submitting contact form to:', '/api/contacts');
      console.log('Form data:', formData);
      
      const response = await apiPost('/api/contacts', {
        name: formData.name.trim(),
        email: formData.email.trim(),
        subject: formData.subject.trim(),
        message: formData.message.trim()
      });
      
      // Success response
      setSubmitStatus({
        type: 'success',
        message: response.message || 'Thank you for your message! We will get back to you soon.'
      });
      
      // Clear form
      setFormData({ name: '', email: '', subject: '', message: '', location: '' });
      setImages([]);
      setVideos([]);
      setErrors({});
      
    } catch (error) {
      console.error('Contact form submission error:', error);
      console.error('Error name:', error.name);
      console.error('Error message:', error.message);
      console.error('Error status:', error.status);
      console.error('Error data:', error.data);
      
      if (error instanceof ApiError) {
        // Handle API errors
        if (error.status === 400 && error.data?.errors) {
          // Validation errors
          const fieldErrors = {};
          error.data.errors.forEach(err => {
            fieldErrors[err.field] = err.message;
          });
          setErrors(fieldErrors);
          setSubmitStatus({
            type: 'error',
            message: 'Please correct the validation errors above.'
          });
        } else if (error.status === 429) {
          // Rate limiting
          setSubmitStatus({
            type: 'error',
            message: error.message || 'Too many submissions. Please try again later.'
          });
        } else {
          // Other API errors
          setSubmitStatus({
            type: 'error',
            message: error.message || 'Failed to submit the form. Please try again.'
          });
        }
      } else if (error.name === 'AbortError' || error.message?.includes('timeout')) {
        // Network timeout
        setSubmitStatus({
          type: 'error',
          message: 'Request timed out. Please check your connection and try again.'
        });
      } else {
        // Network or other errors
        setSubmitStatus({
          type: 'error',
          message: 'Network error. Please check your connection and try again.'
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 relative overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse" style={{animationDelay: '1s'}}></div>
      </div>

      <div className="relative max-w-7xl mx-auto px-4 py-16">
        {/* Header */}
        <div className="text-center mb-16">
          <h1 className="text-5xl md:text-6xl font-bold text-white mb-4 tracking-tight">
            Let's Connect
          </h1>
          <p className="text-xl text-blue-200 max-w-2xl mx-auto">
            We're here 24/7 to help and answer any questions you might have
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Contact Info Cards */}
          <div className="space-y-6">
            {/* Emergency Card */}
            {/* <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-2xl p-6 shadow-2xl transform hover:scale-105 transition-all duration-300">
              <h2>LOcal</h2>
              
            </div> */}

            {/* Contact Methods */}
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20 shadow-xl">
              <div className="space-y-4">
                <div className="flex items-start gap-4 group cursor-pointer">
                  <div className="bg-blue-500/20 p-3 rounded-xl group-hover:bg-blue-500/30 transition-colors">
                    <Mail className="text-blue-300" size={20} />
                  </div>
                  <div>
                    <p className="text-sm text-blue-200 mb-1">Email Us</p>
                    <p className="text-white font-semibold">info@localaitv.com</p>
                  </div>
                </div>

                <div className="flex items-start gap-4 group cursor-pointer">
                  <div className="bg-purple-500/20 p-3 rounded-xl group-hover:bg-purple-500/30 transition-colors">
                    <MapPin className="text-purple-300" size={20} />
                  </div>
                  <div>
                    <p className="text-sm text-blue-200 mb-1">Headquarters</p>
                    <p className="text-white font-semibold">4th Floor Plot no. 47,48,49 Street no. 1, Street Number 2, Patrika Nagar, Madhapur, Telangana 500081</p>
                  </div>
                </div>

                <div className="flex items-start gap-4 group cursor-pointer">
                  <div className="bg-green-500/20 p-3 rounded-xl group-hover:bg-green-500/30 transition-colors">
                    <Clock className="text-green-300" size={20} />
                  </div>
                  <div>
                    <p className="text-sm text-blue-200 mb-1">Available</p>
                    <p className="text-white font-semibold">24/7 Response</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Form Section */}
          <div className="lg:col-span-2">
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8 border border-white/20 shadow-2xl">
              <div className="flex items-center gap-3 mb-6">
                <MessageSquare className="text-blue-300" size={28} />
                <h2 className="text-2xl font-bold text-white">Send a Message</h2>
              </div>

              <div className="space-y-6">
                {/* Name & Email Row */}
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <label className="flex items-center gap-2 text-blue-200 mb-2 text-sm font-medium">
                      <User size={16} />
                      Your Name
                    </label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      onBlur={(e) => validateField('name', e.target.value)}
                      className={`w-full bg-white/5 border rounded-xl px-4 py-3 text-white placeholder-blue-300/50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all ${
                        errors.name ? 'border-red-500' : 'border-white/20'
                      }`}
                      placeholder="John Doe"
                    />
                    {errors.name && (
                      <p className="text-red-400 text-sm mt-1">{errors.name}</p>
                    )}
                  </div>

                  <div>
                    <label className="flex items-center gap-2 text-blue-200 mb-2 text-sm font-medium">
                      <Mail size={16} />
                      Email Address
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      onBlur={(e) => validateField('email', e.target.value)}
                      className={`w-full bg-white/5 border rounded-xl px-4 py-3 text-white placeholder-blue-300/50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all ${
                        errors.email ? 'border-red-500' : 'border-white/20'
                      }`}
                      placeholder="john@example.com"
                    />
                    {errors.email && (
                      <p className="text-red-400 text-sm mt-1">{errors.email}</p>
                    )}
                  </div>
                </div>

                {/* Subject */}
                <div>
                  <label className="flex items-center gap-2 text-blue-200 mb-2 text-sm font-medium">
                    <MessageSquare size={16} />
                    Subject
                  </label>
                  <input
                    type="text"
                    name="subject"
                    value={formData.subject}
                    onChange={handleInputChange}
                    onBlur={(e) => validateField('subject', e.target.value)}
                    className={`w-full bg-white/5 border rounded-xl px-4 py-3 text-white placeholder-blue-300/50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all ${
                      errors.subject ? 'border-red-500' : 'border-white/20'
                    }`}
                    placeholder="How can we help you?"
                  />
                  {errors.subject && (
                    <p className="text-red-400 text-sm mt-1">{errors.subject}</p>
                  )}
                </div>

                {/* Message */}
                <div>
                  <label className="flex items-center gap-2 text-blue-200 mb-2 text-sm font-medium">
                    <MessageSquare size={16} />
                    Message
                  </label>
                  <textarea
                    name="message"
                    value={formData.message}
                    onChange={handleInputChange}
                    onBlur={(e) => validateField('message', e.target.value)}
                    rows="5"
                    className={`w-full bg-white/5 border rounded-xl px-4 py-3 text-white placeholder-blue-300/50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none ${
                      errors.message ? 'border-red-500' : 'border-white/20'
                    }`}
                    placeholder="Tell us more about your inquiry..."
                  ></textarea>
                  {errors.message && (
                    <p className="text-red-400 text-sm mt-1">{errors.message}</p>
                  )}
                </div>

                {/* File Uploads */}
                <div className="grid md:grid-cols-2 gap-6">
                  {/* Images */}
                  {/* <div>
                    <label className="flex items-center gap-2 text-blue-200 mb-2 text-sm font-medium">
                      <Image size={16} />
                      Upload Images
                    </label>
                    <div className="relative">
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleImageUpload}
                        className="w-full bg-white/5 border border-white/20 border-dashed rounded-xl px-4 py-8 text-white file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-blue-500 file:text-white file:cursor-pointer hover:file:bg-blue-600 cursor-pointer"
                      />
                    </div>
                    {images.length > 0 && (
                      <div className="flex gap-2 mt-3 flex-wrap">
                        {images.map((img, i) => (
                          <div key={i} className="relative group">
                            <img
                              src={URL.createObjectURL(img)}
                              alt="preview"
                              className="w-20 h-20 object-cover rounded-lg border-2 border-white/20"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div> */}

                  {/* Videos */}
                  {/* <div>
                    <label className="flex items-center gap-2 text-blue-200 mb-2 text-sm font-medium">
                      <Video size={16} />
                      Upload Videos
                    </label>
                    <div className="relative">
                      <input
                        type="file"
                        accept="video/*"
                        multiple
                        onChange={handleVideoUpload}
                        className="w-full bg-white/5 border border-white/20 border-dashed rounded-xl px-4 py-8 text-white file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-purple-500 file:text-white file:cursor-pointer hover:file:bg-purple-600 cursor-pointer"
                      />
                    </div>
                    {videos.length > 0 && (
                      <div className="mt-3 space-y-2">
                        {videos.map((vid, i) => (
                          <video
                            key={i}
                            src={URL.createObjectURL(vid)}
                            controls
                            className="w-full h-32 rounded-lg border-2 border-white/20 object-cover"
                          />
                        ))}
                      </div>
                    )}
                  </div> */}
                </div>

                {/* Status Message */}
                {submitStatus && (
                  <div className={`p-4 rounded-xl flex items-center gap-3 ${
                    submitStatus.type === 'success' 
                      ? 'bg-green-500/20 border border-green-500/50' 
                      : 'bg-red-500/20 border border-red-500/50'
                  }`}>
                    {submitStatus.type === 'success' ? (
                      <CheckCircle className="text-green-400" size={20} />
                    ) : (
                      <AlertCircle className="text-red-400" size={20} />
                    )}
                    <p className={submitStatus.type === 'success' ? 'text-green-200' : 'text-red-200'}>
                      {submitStatus.message}
                    </p>
                  </div>
                )}

                {/* Submit Button */}
                <button
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="w-full bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 disabled:from-blue-400 disabled:to-purple-400 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-3 shadow-lg transform hover:scale-[1.02] transition-all duration-300 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send size={20} />
                      Send Message
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Contact;