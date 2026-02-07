import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Menu, X, Radio, MapPin, Clock, LogIn, LogOut, User, ChevronRight, Zap, Bell, Settings, Home, Info, Send, LayoutGrid, LogInIcon, ChevronDown, Mail } from 'lucide-react';
import Logo from '../assets/images/logo.gif';
import { useAuth } from '../auth/AuthContext';

const CNNCategoryNav = () => {
  const [showSearch, setShowSearch] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [authError, setAuthError] = useState(null);
  const searchId = 'site-header-search';
  const navigate = useNavigate();
  const { status, isAuthenticated, user, logout } = useAuth();

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const categories = [
    { name: 'Home', href: '/', icon: Home },
    { name: 'About', href: '/about', icon: Info },
    { name: 'Report', href: '/report', icon: Send },
  ];

  const authCategories = [
    ...(isAuthenticated ? [{ name: 'Dashboard', href: '/reports', icon: LayoutGrid }] : []),
    ...(isAuthenticated ? [{ name: 'Profile', href: '/profile', icon: User }] : []),
  ];

  const formatTime = (date) => {
    return date.toLocaleTimeString('en-IN', { 
      hour: '2-digit', 
      minute: '2-digit',
      second: '2-digit',
      hour12: true 
    });
  };

  const formatDate = (date) => {
    return date.toLocaleDateString('en-IN', { 
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  const handleLogout = async () => {
    try {
      await logout();
      setShowProfileMenu(false);
      setAuthError(null);
      navigate('/');
    } catch (error) {
      console.error('Logout failed:', error);
      setAuthError('Failed to logout. Please try again.');
      setTimeout(() => setAuthError(null), 5000);
    }
  };

  const closeMenus = () => {
    setShowProfileMenu(false);
    setShowSearch(false);
  };

  return (
    <nav
      className="bg-white w-full z-50"
      aria-label="Main site header"
    >
      {/* Top Bar - Date & Time */}
      
      {/* Error Display */}
      {authError && (
        <div className="bg-red-50 border-l-4 border-red-400 p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <X className="h-5 w-5 text-red-400" />
            </div>
            <div className="ml-3">
              <p className="text-sm text-red-700">{authError}</p>
            </div>
            <div className="ml-auto pl-3">
              <div className="-mx-1.5 -my-1.5">
                <button
                  onClick={() => setAuthError(null)}
                  className="inline-flex rounded-md bg-red-50 p-1.5 text-red-500 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-600 focus:ring-offset-2 focus:ring-offset-red-50"
                >
                  <span className="sr-only">Dismiss</span>
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

     

      {/* Main Header */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="w-full px-3 sm:px-4 md:px-6 lg:px-8">
          {/* Mobile Header */}
          <div className="md:hidden">
            <div className="flex items-center justify-between gap-3 py-3">
              {/* Left: Logo + Branding */}
              <Link
                to="/"
                className="flex items-center gap-2 flex-shrink-0 focus:outline-none rounded-lg transition-all duration-200 hover:scale-105 active:scale-95"
              >
                <div className="relative">
                  <img
                    src={Logo}
                    alt="LocalAI TV"
                    className="h-8 sm:h-9 w-auto"
                    loading="eager"
                  />
                </div>
                <div className="flex flex-col gap-0.5">
                  {/* <span className="text-sm font-bold text-gray-900 leading-tight">
                    LocalAI TV
                  </span> */}
                  <span className="text-[12px] sm:text-[8px] bg-gradient-to-r from-blue-900 to-red-500 bg-clip-text text-transparent font-bold tracking-tight">
                    AI News Network
                  </span>
                </div>
              </Link>

              {/* Right: Action Buttons */}
              <div className="flex items-center gap-2">
                {/* Search Button */}
                <button
                  type="button"
                  onClick={() => {
                    setShowSearch((prev) => !prev);
                    setShowProfileMenu(false);
                  }}
                  className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-white border-2 border-gray-300 text-gray-600 hover:border-red-600 hover:text-red-600 hover:bg-red-50 transition-all duration-200 active:scale-95 flex-shrink-0 font-bold"
                  aria-label={showSearch ? 'Close search' : 'Open search'}
                >
                  {showSearch ? <X size={20} /> : <Search size={20} />}
                </button>

                {/* Profile/Menu Button */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setShowProfileMenu((prev) => !prev);
                      setShowSearch(false);
                    }}
                    className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-gradient-to-br from-red-600 to-red-500 text-white hover:from-red-700 hover:to-red-600 transition-all duration-200 active:scale-95 flex-shrink-0 font-bold shadow-md"
                    aria-label="Profile menu"
                    title={isAuthenticated ? `Profile: ${user?.name || user?.email || 'User'}` : 'Login'}
                  >
                    {isAuthenticated ? (
                      <span className="text-sm">{user?.name?.charAt(0) || user?.email?.charAt(0) || 'U'}</span>
                    ) : (
                      <User size={20} />
                    )}
                  </button>

                  {/* Profile/Menu Dropdown */}
                  {showProfileMenu && (
                    <div className="absolute right-0 top-full mt-2 w-72 bg-white rounded-xl shadow-xl border border-gray-200 overflow-hidden animate-slideDown z-50">
                      {/* User Info Section */}
                      {status === 'loading' ? (
                        <div className="bg-gradient-to-r from-gray-100 to-gray-50 p-4 border-b border-gray-200" data-testid="mobile-user-loading">
                          <div className="flex items-center gap-3">
                            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-gray-200 animate-pulse flex-shrink-0"></div>
                            <div className="flex-1 min-w-0">
                              <div className="h-4 bg-gray-200 rounded animate-pulse w-24 mb-2"></div>
                              <div className="h-3 bg-gray-200 rounded animate-pulse w-32"></div>
                            </div>
                          </div>
                        </div>
                      ) : isAuthenticated ? (
                        <div className="bg-gradient-to-r from-red-600 to-red-500 text-white p-4">
                          <div className="flex items-center gap-3">
                            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-white text-red-600 font-bold text-lg flex-shrink-0">
                              {user?.name?.charAt(0) || user?.email?.charAt(0) || 'U'}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-bold truncate">{user?.name || 'User'}</p>
                              <p className="text-xs text-red-100 truncate">{user?.email}</p>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="bg-gradient-to-r from-gray-100 to-gray-50 p-4 border-b border-gray-200">
                          <p className="text-sm font-bold text-gray-900">Welcome!</p>
                          <p className="text-xs text-gray-600 mt-1">Sign in to access your profile and more features</p>
                        </div>
                      )}

                      {/* Menu Items */}
                      <div className="py-2 border-b border-gray-200">
                        {/* Home */}
                        <Link
                          to="/"
                          className="flex items-center gap-3 px-4 py-3 text-sm text-gray-800 hover:bg-gray-50 transition-colors"
                          onClick={() => closeMenus()}
                        >
                          <Home size={18} className="text-red-600" />
                          <span className="font-semibold">Home</span>
                        </Link>

                        {/* About */}
                        <Link
                          to="/about"
                          className="flex items-center gap-3 px-4 py-3 text-sm text-gray-800 hover:bg-gray-50 transition-colors"
                          onClick={() => closeMenus()}
                        >
                          <Info size={18} className="text-red-600" />
                          <span className="font-semibold">About</span>
                        </Link>

                        {/* Report */}
                        <Link
                          to="/report"
                          className="flex items-center gap-3 px-4 py-3 text-sm text-gray-800 hover:bg-gray-50 transition-colors border-b border-gray-200"
                          onClick={() => closeMenus()}
                        >
                          <Send size={18} className="text-red-600" />
                          <span className="font-semibold">Report</span>
                        </Link>
                      </div>

                      {/* Authenticated Menu Items */}
                      {isAuthenticated && (
                        <div className="py-2 border-b border-gray-200">
                          <Link
                            to="/reports"
                            className="flex items-center gap-3 px-4 py-3 text-sm text-gray-800 hover:bg-gray-50 transition-colors"
                            onClick={() => closeMenus()}
                          >
                            <LayoutGrid size={18} className="text-red-600" />
                            <span className="font-semibold">Dashboard</span>
                          </Link>

                          <Link
                            to="/profile"
                            className="flex items-center gap-3 px-4 py-3 text-sm text-gray-800 hover:bg-gray-50 transition-colors border-b border-gray-200"
                            onClick={() => closeMenus()}
                          >
                            <User size={18} className="text-red-600" />
                            <span className="font-semibold">My Profile</span>
                          </Link>
                        </div>
                      )}

                      {/* Settings & Contact */}
                      <div className="py-2 border-b border-gray-200">
                        <Link
                          to="/contact"
                          className="flex items-center gap-3 px-4 py-3 text-sm text-gray-800 hover:bg-gray-50 transition-colors"
                          onClick={() => closeMenus()}
                        >
                          <Mail size={18} className="text-red-600" />
                          <span className="font-semibold">Contact Us</span>
                        </Link>
                      </div>

                      {/* Auth Actions */}
                      <div className="p-3 space-y-2">
                        {status === 'loading' ? (
                          <div className="space-y-2" data-testid="mobile-auth-loading">
                            <div className="w-full h-10 bg-gray-200 rounded-lg animate-pulse"></div>
                            <div className="w-full h-10 bg-gray-200 rounded-lg animate-pulse"></div>
                          </div>
                        ) : isAuthenticated ? (
                          <button
                            onClick={() => {
                              handleLogout();
                              closeMenus();
                            }}
                            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-red-600 to-red-500 hover:from-red-700 hover:to-red-600 text-white font-bold text-sm rounded-lg transition-all shadow-md hover:shadow-lg active:scale-95"
                          >
                            <LogOut size={18} />
                            <span>Logout</span>
                          </button>
                        ) : (
                          <>
                            <Link
                              to="/login"
                              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-red-600 to-red-500 hover:from-red-700 hover:to-red-600 text-white font-bold text-sm rounded-lg transition-all shadow-md hover:shadow-lg active:scale-95"
                              onClick={() => closeMenus()}
                            >
                              <LogIn size={18} />
                              <span>Login</span>
                            </Link>
                            <Link
                              to="/signup"
                              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-white border-2 border-red-600 text-red-600 hover:bg-red-50 font-bold text-sm rounded-lg transition-all active:scale-95"
                              onClick={() => closeMenus()}
                            >
                              <User size={18} />
                              <span>Sign Up</span>
                            </Link>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Desktop Header */}
          <div className="hidden md:flex items-center justify-between gap-4 py-4">
            {/* Left: Logo & Branding */}
            <Link
              to="/"
              className="flex items-center gap-4 flex-shrink-0 focus:outline-none rounded-lg transition-all duration-200 hover:scale-105 active:scale-95"
            >
              <div className="relative">
                <img
                  src={Logo}
                  alt="LocalAI TV"
                  className="h-11 lg:h-13 w-auto"
                  loading="eager"
                />
              </div>
              <div className="flex flex-col gap-1 border-l-3 border-red-600 pl-4">
                <div className="flex items-baseline gap-2">
                    {/* <span className="text-2xl lg:text-3xl font-bold text-gray-900 tracking-tight">
                      LocalAI TV
                    </span> */}
                   
                </div>
                <span className="text-[12px] sm:text-[8px] bg-gradient-to-r from-blue-900 to-red-500 bg-clip-text text-transparent font-bold tracking-tight" style={{fontSize: '25px'}}>
                  AI News Network
                </span>
              </div>
            </Link>

            {/* Center: Navigation */}
            {/* <div className="hidden lg:flex items-center gap-1">
              {categories.map((category) => {
                const IconComponent = category.icon;
                return (
                  <Link
                    key={category.name}
                    to={category.href}
                    className="group relative px-5 py-4 text-sm font-bold text-gray-700 hover:text-red-600 transition-all duration-200 flex items-center gap-2"
                    title={category.name}
                  >
                    <IconComponent size={18} className="flex-shrink-0" />
                    <span>{category.name}</span>
                    <span className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-red-600 to-red-500 scale-x-0 group-hover:scale-x-100 transition-transform origin-center duration-300 rounded-t-full" />
                  </Link>
                );
              })}
            </div> */}

            {/* Right: User & Actions */}
            <div className="flex items-center gap-3">
              {/* Search */}
              <button
                type="button"
                onClick={() => {
                  setShowSearch((prev) => !prev);
                  setShowProfileMenu(false);
                }}
                className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-white border-2 border-gray-300 text-gray-600 hover:border-red-600 hover:text-red-600 hover:bg-red-50 transition-all duration-200 shadow-sm hover:shadow-md"
                title="Search"
              >
                {showSearch ? <X size={22} /> : <Search size={22} />}
              </button>

              {/* User Profile / Auth - Desktop */}
              {status === 'loading' ? (
                <div className="hidden sm:flex items-center gap-3 px-4 py-3 bg-white border border-gray-200 rounded-lg shadow-sm" data-testid="desktop-user-loading">
                  <div className="flex items-center justify-center w-9 h-9 rounded-full bg-gray-200 animate-pulse flex-shrink-0"></div>
                  <div className="flex flex-col gap-0.5 min-w-0 hidden lg:block">
                    <div className="h-3 bg-gray-200 rounded animate-pulse w-16 mb-1"></div>
                    <div className="h-4 bg-gray-200 rounded animate-pulse w-24"></div>
                  </div>
                </div>
              ) : isAuthenticated ? (
                <div className="hidden sm:flex items-center gap-3 px-4 py-3 bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-all">
                  <div className="flex items-center justify-center w-9 h-9 rounded-full bg-gradient-to-br from-red-600 to-red-500 text-white font-bold text-sm flex-shrink-0">
                    {user?.name?.charAt(0) || user?.email?.charAt(0) || 'U'}
                  </div>
                  <div className="flex flex-col gap-0.5 min-w-0 hidden lg:block">
                    <span className="text-xs text-gray-500 font-medium">Welcome </span>
                    <span className="text-sm font-semibold text-gray-900 truncate max-w-[140px]">
                      {user?.name || user?.email}
                    </span>
                  </div>
                </div>
              ) : null}

              {status === 'loading' ? (
                <div className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-gray-200 animate-pulse w-24 h-10" data-testid="auth-button-loading"></div>
              ) : isAuthenticated ? (
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-gradient-to-r from-red-600 to-red-500 hover:from-red-700 hover:to-red-600 text-white text-sm font-bold shadow-md hover:shadow-lg transition-all duration-200 active:scale-95 border border-red-700"
                  title="Logout from account"
                >
                  <LogOut size={18} className="flex-shrink-0" />
                  <span>Logout</span>
                </button>
              ) : (
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-gradient-to-r from-red-600 to-red-500 hover:from-red-700 hover:to-red-600 text-white text-sm font-bold shadow-md hover:shadow-lg transition-all duration-200 active:scale-95 border border-red-700"
                  title="Login to your account"
                >
                  <LogIn size={18} className="flex-shrink-0" />
                  <span>Login</span>
                </Link>
              )}

              {/* Language Selector */}
              {/* <button
                type="button"
                className="hidden lg:inline-flex items-center gap-2 px-5 py-3 rounded-lg border-2 border-gray-300 bg-white hover:border-red-600 hover:bg-red-50 text-gray-700 hover:text-red-600 text-sm font-bold transition-all duration-200 shadow-sm hover:shadow-md"
                title="Change language"
              >
                <span className="text-lg">🇹🇪</span>
                <span>తెలుగు</span>
              </button> */}

              {/* Contact Button */}
              <Link
                to="/contact"
                className="inline-flex items-center justify-center px-6 py-3 rounded-lg bg-gradient-to-r from-red-600 to-red-500 hover:from-red-700 hover:to-red-600 text-white text-sm font-bold shadow-lg hover:shadow-xl transition-all duration-200 active:scale-95 border border-red-700 whitespace-nowrap"
                title="Contact us"
              >
                Contact
              </Link>
            </div>
          </div>
        </div>
      </div>
 {/* Breaking News Ticker */}
      <div className="bg-gradient-to-r from-red-600 via-red-500 to-red-600 overflow-hidden shadow-md" style={{ backgroundColor: '#a21c21' }}>
        <div className="w-full px-3 sm:px-4 md:px-6 lg:px-8">
          <div className="flex items-center gap-3 py-3 sm:py-3.5">
            <div className="flex items-center gap-1.5 flex-shrink-0">
              <div className="relative">
                <Radio size={16} className="text-white fill-white animate-pulse sm:w-5 sm:h-5" />
                <span className="absolute inset-0">
                  <Radio size={16} className="text-white/40 animate-ping sm:w-5 sm:h-5" />
                </span>
              </div>
              <span className="text-xs sm:text-sm font-bold text-white tracking-widest uppercase flex items-center gap-1.5">
                <Zap size={14} className="flex-shrink-0" />
                Breaking
              </span>
            </div>
            <div className="h-5 w-px bg-white/40 hidden sm:block" />
            <div className="flex-1 overflow-hidden">
              <div className="animate-scroll whitespace-nowrap">
                <span className="text-xs sm:text-sm font-bold text-white inline-block">
                  🔴 Major news update: AI technology revolutionizes local news coverage across regions • 📋 Government announces important policy changes today • ⚽ Sports: Championship qualifiers begin tomorrow with intense competition • 🌧️ Weather: Heavy rainfall expected across regions this weekend • 🤝 Community: Volunteer drive supports disaster relief efforts •
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* Navigation Categories - Desktop Only Below Header */}
      <div className="hidden md:block bg-white border-t border-gray-200">
        <div className="w-full px-6 lg:px-8">
          <div className="flex items-center gap-0">
            {categories.map((category) => {
              const IconComponent = category.icon;
              return (
                <Link
                  key={category.name}
                  to={category.href}
                  className="group relative px-6 py-4 text-sm font-bold text-gray-700 hover:text-red-600 transition-all duration-200 flex items-center gap-2"
                  title={category.name}
                >
                  <IconComponent size={18} className="flex-shrink-0" />
                  <span>{category.name}</span>
                  <span className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-red-600 to-red-500 scale-x-0 group-hover:scale-x-100 transition-transform origin-center duration-300 rounded-t-full" />
                </Link>
              );
            })}
            {authCategories.map((category) => {
              const IconComponent = category.icon;
              return (
                <Link
                  key={category.name}
                  to={category.href}
                  className="group relative px-6 py-4 text-sm font-bold text-gray-700 hover:text-red-600 transition-all duration-200 flex items-center gap-2"
                  title={category.name}
                >
                  <IconComponent size={18} className="flex-shrink-0" />
                  <span>{category.name}</span>
                  <span className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-red-600 to-red-500 scale-x-0 group-hover:scale-x-100 transition-transform origin-center duration-300 rounded-t-full" />
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* Search Bar - Desktop Only */}
      {showSearch && (
        <div
          id={searchId}
          className={`${!isMobile ? 'block' : 'hidden md:block'} border-t border-gray-200 bg-white p-4 lg:p-6 animate-slideDown shadow-lg`}
          role="search"
          aria-label="Site search"
        >
          <div className="max-w-7xl mx-auto flex items-center gap-4">
            <Search size={22} className="text-red-600 flex-shrink-0" />
            <input
              id="header-search"
              type="search"
              placeholder="Search news, topics, incidents, locations..."
              className="flex-1 bg-white border-2 border-gray-300 focus:border-red-600 rounded-lg px-4 py-3 text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none transition-all shadow-sm"
              autoFocus
            />
            <button
              onClick={() => setShowSearch(false)}
              className="inline-flex items-center justify-center px-4 py-3 text-gray-600 hover:text-red-600 transition-colors"
              title="Close search"
            >
              <X size={22} />
            </button>
          </div>
        </div>
      )}

      {/* Mobile Search Bar */}
      {showSearch && isMobile && (
        <div
          id={searchId}
          className="md:hidden border-t border-gray-200 bg-white p-3 animate-slideDown"
          role="search"
          aria-label="Site search"
        >
          <div className="flex items-center gap-3 bg-gradient-to-r from-gray-50 to-white border-2 border-gray-300 rounded-lg px-4 py-3 focus-within:border-red-600 focus-within:ring-2 focus-within:ring-red-200 transition-all">
            <Search size={18} className="text-red-600 flex-shrink-0" />
            <input
              type="search"
              placeholder="Search news, topics..."
              className="flex-1 bg-transparent outline-none text-sm text-gray-900 placeholder:text-gray-500"
              autoFocus
            />
          </div>
        </div>
      )}

      {/* Overlay */}
      {(showSearch || showProfileMenu) && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => closeMenus()}
          aria-hidden="true"
        />
      )}

      <style>{`
        @keyframes scroll {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .animate-scroll {
          display: inline-block;
          animation: scroll 35s linear infinite;
        }
        .animate-scroll:hover {
          animation-play-state: paused;
        }
        @keyframes slideDown {
          from { opacity: 0; max-height: 0; }
          to { opacity: 1; max-height: 600px; }
        }
        .animate-slideDown {
          animation: slideDown 0.3s ease-out;
        }
      `}</style>
    </nav>
  );
};

export default CNNCategoryNav;