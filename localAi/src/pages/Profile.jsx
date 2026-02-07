import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  User, 
  Mail, 
  Phone, 
  MapPin, 
  Calendar, 
  Shield, 
  Settings, 
  Edit3, 
  Save, 
  X,
  Camera,
  Bell,
  Lock,
  Eye,
  EyeOff,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';

const Profile = () => {
  const { user, isAuthenticated, status } = useAuth();
  const [isEditing, setIsEditing] = useState(false);

  // Show loading state while checking authentication
  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-100" data-testid="profile-loading">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white/80 backdrop-blur-lg rounded-xl p-6 border border-blue-200 shadow-lg max-w-4xl mx-auto" data-testid="profile-card">
            {/* Header Skeleton */}
            <div className="flex items-center justify-between mb-8">
              <div>
                <div className="h-8 bg-gray-200 rounded animate-pulse w-48 mb-2"></div>
                <div className="h-4 bg-gray-200 rounded animate-pulse w-64"></div>
              </div>
              <div className="h-10 bg-gray-200 rounded-lg animate-pulse w-24"></div>
            </div>
            
            {/* Profile Info Skeleton */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-6">
                {/* Personal Info Skeleton */}
                <div className="bg-white rounded-xl p-6 border border-gray-200">
                  <div className="h-6 bg-gray-200 rounded animate-pulse w-32 mb-4"></div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <div className="h-4 bg-gray-200 rounded animate-pulse w-16 mb-1"></div>
                      <div className="h-10 bg-gray-200 rounded-lg animate-pulse w-full"></div>
                    </div>
                    <div>
                      <div className="h-4 bg-gray-200 rounded animate-pulse w-16 mb-1"></div>
                      <div className="h-10 bg-gray-200 rounded-lg animate-pulse w-full"></div>
                    </div>
                    <div>
                      <div className="h-4 bg-gray-200 rounded animate-pulse w-20 mb-1"></div>
                      <div className="h-10 bg-gray-200 rounded-lg animate-pulse w-full"></div>
                    </div>
                    <div>
                      <div className="h-4 bg-gray-200 rounded animate-pulse w-16 mb-1"></div>
                      <div className="h-10 bg-gray-200 rounded-lg animate-pulse w-full"></div>
                    </div>
                  </div>
                </div>
                
                {/* Account Settings Skeleton */}
                <div className="bg-white rounded-xl p-6 border border-gray-200">
                  <div className="h-6 bg-gray-200 rounded animate-pulse w-32 mb-4"></div>
                  <div className="space-y-4">
                    <div>
                      <div className="h-4 bg-gray-200 rounded animate-pulse w-24 mb-1"></div>
                      <div className="h-10 bg-gray-200 rounded-lg animate-pulse w-full"></div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <div className="h-4 bg-gray-200 rounded animate-pulse w-16 mb-1"></div>
                        <div className="h-10 bg-gray-200 rounded-lg animate-pulse w-full"></div>
                      </div>
                      <div>
                        <div className="h-4 bg-gray-200 rounded animate-pulse w-16 mb-1"></div>
                        <div className="h-10 bg-gray-200 rounded-lg animate-pulse w-full"></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Sidebar Skeleton */}
              <div className="space-y-6">
                {/* Avatar Skeleton */}
                <div className="bg-white rounded-xl p-6 border border-gray-200">
                  <div className="flex flex-col items-center">
                    <div className="w-24 h-24 bg-gray-200 rounded-full animate-pulse mb-4"></div>
                    <div className="h-6 bg-gray-200 rounded animate-pulse w-32 mb-2"></div>
                    <div className="h-4 bg-gray-200 rounded animate-pulse w-24"></div>
                  </div>
                </div>
                
                {/* Stats Skeleton */}
                <div className="bg-white rounded-xl p-6 border border-gray-200">
                  <div className="h-6 bg-gray-200 rounded animate-pulse w-24 mb-4"></div>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <div className="h-4 bg-gray-200 rounded animate-pulse w-20"></div>
                      <div className="h-6 bg-gray-200 rounded animate-pulse w-8"></div>
                    </div>
                    <div className="flex justify-between items-center">
                      <div className="h-4 bg-gray-200 rounded animate-pulse w-24"></div>
                      <div className="h-6 bg-gray-200 rounded animate-pulse w-8"></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Security check - redirect if not authenticated
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-100 flex items-center justify-center">
        <div className="text-center">
          <Lock className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Access Denied</h2>
          <p className="text-gray-600 mb-4">Please login to access your profile.</p>
          <Link 
            to="/login" 
            className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-red-600 to-red-500 hover:from-red-700 hover:to-red-600 text-white font-bold rounded-lg transition-all shadow-md hover:shadow-lg"
          >
            <User size={18} />
            Login
          </Link>
        </div>
      </div>
    );
  }
  const [userData, setUserData] = useState({
    firstName: user?.name?.split(' ')[0] || 'John',
    lastName: user?.name?.split(' ')[1] || 'Doe',
    email: user?.email || 'john.doe@email.com',
    phone: user?.phone || '+1 (555) 123-4567',
    address: user?.location || '123 Safety Street, Emergency City, EC 12345',
    role: user?.role || 'Emergency Responder',
    department: 'Fire & Rescue',
    badgeNumber: user?.id?.slice(-6) || 'ER-2024-001',
    joinDate: user?.createdAt ? new Date(user.createdAt).toISOString().split('T')[0] : '2024-01-15',
    lastLogin: user?.lastLogin || '2024-01-02 14:30',
    status: 'Active',
    notifications: {
      email: true,
      sms: true,
      push: false
    },
    privacy: {
      profileVisible: true,
      contactVisible: false,
      activityVisible: true
    }
  });

  // Update user data when auth user changes
  useEffect(() => {
    if (user) {
      setUserData(prev => ({
        ...prev,
        firstName: user.name?.split(' ')[0] || 'John',
        lastName: user.name?.split(' ')[1] || 'Doe',
        email: user.email || '',
        phone: user.phone || '',
        address: user.location || '',
        role: user.role || 'User',
        badgeNumber: user.id?.slice(-6) || 'USER-001'
      }));
    }
  }, [user]);

  const [tempData, setTempData] = useState(userData);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setTempData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleNotificationChange = (type) => {
    setTempData(prev => ({
      ...prev,
      notifications: {
        ...prev.notifications,
        [type]: !prev.notifications[type]
      }
    }));
  };

  const handlePrivacyChange = (setting) => {
    setTempData(prev => ({
      ...prev,
      privacy: {
        ...prev.privacy,
        [setting]: !prev.privacy[setting]
      }
    }));
  };

  const handleSave = () => {
    setUserData(tempData);
    setIsEditing(false);
  };

  const handleCancel = () => {
    setTempData(userData);
    setIsEditing(false);
  };

  const stats = [
    { label: 'Reports Filed', value: '24', icon: Shield },
    { label: 'Incidents Responded', value: '18', icon: AlertCircle },
    { label: 'Training Hours', value: '156', icon: Calendar },
    { label: 'Account Status', value: 'Active', icon: CheckCircle }
  ];

  const recentActivity = [
    { type: 'report', title: 'Fire Incident Report', date: '2024-01-02 10:30', status: 'Submitted' },
    { type: 'training', title: 'Emergency Response Training', date: '2024-01-01 14:00', status: 'Completed' },
    { type: 'incident', title: 'Medical Emergency Response', date: '2023-12-31 16:45', status: 'Resolved' }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-100">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-lg border-b border-blue-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-blue-900">Profile Settings</h1>
              <p className="text-blue-600">Manage your account and preferences</p>
            </div>
            <div className="flex items-center gap-3">
              {!isEditing ? (
                <button
                  onClick={() => setIsEditing(true)}
                  className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white px-4 py-2 rounded-xl transition-all duration-200 shadow-lg shadow-blue-500/30"
                >
                  <Edit3 size={16} />
                  Edit Profile
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleSave}
                    className="flex items-center gap-2 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white px-4 py-2 rounded-xl transition-all duration-200 shadow-lg shadow-green-500/30"
                  >
                    <Save size={16} />
                    Save
                  </button>
                  <button
                    onClick={handleCancel}
                    className="flex items-center gap-2 bg-gradient-to-r from-slate-600 to-slate-700 hover:from-slate-700 hover:to-slate-800 text-white px-4 py-2 rounded-xl transition-all duration-200 shadow-lg shadow-slate-500/30"
                  >
                    <X size={16} />
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
         

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Profile Information */}
          <div className="lg:col-span-2 space-y-6">
            {/* Personal Information */}
            <div className="bg-white/80 backdrop-blur-lg rounded-xl p-6 border border-blue-200 shadow-lg">
              <h2 className="text-lg font-semibold text-blue-900 mb-4 flex items-center gap-2">
                <User size={20} />
                Personal Information
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-blue-700 mb-1">First Name</label>
                  <input
                    type="text"
                    name="firstName"
                    value={tempData.firstName}
                    onChange={handleInputChange}
                    disabled={!isEditing}
                    className="w-full px-3 py-2 border border-blue-200 rounded-lg bg-blue-50/50 text-blue-900 disabled:bg-blue-100 disabled:cursor-not-allowed focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-blue-700 mb-1">Last Name</label>
                  <input
                    type="text"
                    name="lastName"
                    value={tempData.lastName}
                    onChange={handleInputChange}
                    disabled={!isEditing}
                    className="w-full px-3 py-2 border border-blue-200 rounded-lg bg-blue-50/50 text-blue-900 disabled:bg-blue-100 disabled:cursor-not-allowed focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-blue-700 mb-1">Email</label>
                  <input
                    type="email"
                    name="email"
                    value={tempData.email}
                    onChange={handleInputChange}
                    disabled={!isEditing}
                    className="w-full px-3 py-2 border border-blue-200 rounded-lg bg-blue-50/50 text-blue-900 disabled:bg-blue-100 disabled:cursor-not-allowed focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-blue-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    name="phone"
                    value={tempData.phone}
                    onChange={handleInputChange}
                    disabled={!isEditing}
                    className="w-full px-3 py-2 border border-blue-200 rounded-lg bg-blue-50/50 text-blue-900 disabled:bg-blue-100 disabled:cursor-not-allowed focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
              <div className="mt-4">
                <label className="block text-sm font-medium text-blue-700 mb-1">Address</label>
                <input
                  type="text"
                  name="address"
                  value={tempData.address}
                  onChange={handleInputChange}
                  disabled={!isEditing}
                  className="w-full px-3 py-2 border border-blue-200 rounded-lg bg-blue-50/50 text-blue-900 disabled:bg-blue-100 disabled:cursor-not-allowed focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Professional Information */}
            {/* <div className="bg-white/80 backdrop-blur-lg rounded-xl p-6 border border-blue-200 shadow-lg">
              <h2 className="text-lg font-semibold text-blue-900 mb-4 flex items-center gap-2">
                <Shield size={20} />
                Professional Information
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-blue-700 mb-1">Role</label>
                  <input
                    type="text"
                    value={tempData.role}
                    disabled
                    className="w-full px-3 py-2 border border-blue-200 rounded-lg bg-blue-100 text-blue-900 cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-blue-700 mb-1">Department</label>
                  <input
                    type="text"
                    value={tempData.department}
                    disabled
                    className="w-full px-3 py-2 border border-blue-200 rounded-lg bg-blue-100 text-blue-900 cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-blue-700 mb-1">Badge Number</label>
                  <input
                    type="text"
                    value={tempData.badgeNumber}
                    disabled
                    className="w-full px-3 py-2 border border-blue-200 rounded-lg bg-blue-100 text-blue-900 cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-blue-700 mb-1">Join Date</label>
                  <input
                    type="text"
                    value={new Date(tempData.joinDate).toLocaleDateString()}
                    disabled
                    className="w-full px-3 py-2 border border-blue-200 rounded-lg bg-blue-100 text-blue-900 cursor-not-allowed"
                  />
                </div>
              </div>
            </div> */}

            {/* Recent Activity */}
            {/* <div className="bg-white/80 backdrop-blur-lg rounded-xl p-6 border border-blue-200 shadow-lg">
              <h2 className="text-lg font-semibold text-blue-900 mb-4">Recent Activity</h2>
              <div className="space-y-3">
                {recentActivity.map((activity, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                    <div>
                      <p className="font-medium text-blue-900">{activity.title}</p>
                      <p className="text-sm text-blue-600">{activity.date}</p>
                    </div>
                    <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                      {activity.status}
                    </span>
                  </div>
                ))}
              </div>
            </div> */}
          </div>

          {/* Settings Sidebar */}
          <div className="space-y-6">
            {/* Profile Picture */}
            <div className="bg-white/80 backdrop-blur-lg rounded-xl p-6 border border-blue-200 shadow-lg">
              <div className="text-center">
                <div className="relative inline-block">
                  <div className="w-24 h-24 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white text-2xl font-bold">
                    {userData.firstName[0]}{userData.lastName[0]}
                  </div>
                  {isEditing && (
                    <button className="absolute bottom-0 right-0 w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white hover:bg-blue-700 transition-colors">
                      <Camera size={16} />
                    </button>
                  )}
                </div>
                <h3 className="mt-3 font-semibold text-blue-900">
                  {userData.firstName} {userData.lastName}
                </h3>
                <p className="text-sm text-blue-600">{userData.role}</p>
                <p className="text-xs text-blue-500 mt-1">Last login: {userData.lastLogin}</p>
              </div>
            </div>

            {/* Notification Settings */}
            {/* <div className="bg-white/80 backdrop-blur-lg rounded-xl p-6 border border-blue-200 shadow-lg">
              <h3 className="text-lg font-semibold text-blue-900 mb-4 flex items-center gap-2">
                <Bell size={20} />
                Notifications
              </h3>
              <div className="space-y-3">
                <label className="flex items-center justify-between">
                  <span className="text-sm text-blue-700">Email notifications</span>
                  <input
                    type="checkbox"
                    checked={tempData.notifications.email}
                    onChange={() => handleNotificationChange('email')}
                    disabled={!isEditing}
                    className="w-4 h-4 text-blue-600 bg-blue-50 border-blue-200 rounded focus:ring-blue-500"
                  />
                </label>
                <label className="flex items-center justify-between">
                  <span className="text-sm text-blue-700">SMS alerts</span>
                  <input
                    type="checkbox"
                    checked={tempData.notifications.sms}
                    onChange={() => handleNotificationChange('sms')}
                    disabled={!isEditing}
                    className="w-4 h-4 text-blue-600 bg-blue-50 border-blue-200 rounded focus:ring-blue-500"
                  />
                </label>
                <label className="flex items-center justify-between">
                  <span className="text-sm text-blue-700">Push notifications</span>
                  <input
                    type="checkbox"
                    checked={tempData.notifications.push}
                    onChange={() => handleNotificationChange('push')}
                    disabled={!isEditing}
                    className="w-4 h-4 text-blue-600 bg-blue-50 border-blue-200 rounded focus:ring-blue-500"
                  />
                </label>
              </div>
            </div> */}

            {/* Privacy Settings */}
            {/* <div className="bg-white/80 backdrop-blur-lg rounded-xl p-6 border border-blue-200 shadow-lg">
              <h3 className="text-lg font-semibold text-blue-900 mb-4 flex items-center gap-2">
                <Lock size={20} />
                Privacy
              </h3>
              <div className="space-y-3">
                <label className="flex items-center justify-between">
                  <span className="text-sm text-blue-700">Profile visible</span>
                  <input
                    type="checkbox"
                    checked={tempData.privacy.profileVisible}
                    onChange={() => handlePrivacyChange('profileVisible')}
                    disabled={!isEditing}
                    className="w-4 h-4 text-blue-600 bg-blue-50 border-blue-200 rounded focus:ring-blue-500"
                  />
                </label>
                <label className="flex items-center justify-between">
                  <span className="text-sm text-blue-700">Contact info visible</span>
                  <input
                    type="checkbox"
                    checked={tempData.privacy.contactVisible}
                    onChange={() => handlePrivacyChange('contactVisible')}
                    disabled={!isEditing}
                    className="w-4 h-4 text-blue-600 bg-blue-50 border-blue-200 rounded focus:ring-blue-500"
                  />
                </label>
                <label className="flex items-center justify-between">
                  <span className="text-sm text-blue-700">Activity visible</span>
                  <input
                    type="checkbox"
                    checked={tempData.privacy.activityVisible}
                    onChange={() => handlePrivacyChange('activityVisible')}
                    disabled={!isEditing}
                    className="w-4 h-4 text-blue-600 bg-blue-50 border-blue-200 rounded focus:ring-blue-500"
                  />
                </label>
              </div>
            </div> */}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;