import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Info, Send, User, LogIn, LogOut, LayoutGrid, Bell, Settings, ChevronUp } from 'lucide-react';
import clsx from 'clsx';
import { useAuth } from '../auth/AuthContext';

const BottomNavigation = () => {
  const location = useLocation();
  const { isAuthenticated, user, logout } = useAuth();
  const [isVisible, setIsVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);
  const [touchStart, setTouchStart] = useState(null);
  const [activeItem, setActiveItem] = useState(location.pathname);
  const [showScrollTop, setShowScrollTop] = useState(false);

  // Update active item when location changes
  useEffect(() => {
    setActiveItem(location.pathname);
  }, [location.pathname]);

  // Handle scroll behavior
  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      
      // Show scroll to top button
      setShowScrollTop(currentScrollY > 300);
      
      if (currentScrollY > lastScrollY && currentScrollY > 100) {
        setIsVisible(false);
      } else {
        setIsVisible(true);
      }
      
      setLastScrollY(currentScrollY);
    };

    let timeoutId;
    const debouncedHandleScroll = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(handleScroll, 10);
    };

    window.addEventListener('scroll', debouncedHandleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', debouncedHandleScroll);
      clearTimeout(timeoutId);
    };
  }, [lastScrollY]);

  // Touch handling for better mobile experience
  const handleTouchStart = (e) => {
    setTouchStart({
      x: e.touches[0].clientX,
      y: e.touches[0].clientY
    });
  };

  const handleTouchEnd = (e) => {
    if (!touchStart) return;
    
    const deltaX = e.changedTouches[0].clientX - touchStart.x;
    const deltaY = e.changedTouches[0].clientY - touchStart.y;
    
    if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 50) {
      // Swipe handling
    }
    
    setTouchStart(null);
  };

  // Scroll to top
  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
    if (window.navigator.vibrate) {
      window.navigator.vibrate(30);
    }
  };

  // Navigation items
  const navigationItems = [
    {
      name: 'Home',
      href: '/',
      icon: Home,
      label: 'Home',
      protected: false,
      color: 'blue'
    },
    {
      name: 'About',
      href: '/about',
      icon: Info,
      label: 'About Us',
      protected: false,
      color: 'purple'
    },
    {
      name: 'Report',
      href: '/report',
      icon: Send,
      label: 'Submit Report',
      protected: false,
      color: 'red'
    },
    ...(isAuthenticated ? [
      {
        name: 'Dashboard',
        href: '/reports',
        icon: LayoutGrid,
        label: 'Dashboard',
        protected: true,
        color: 'green'
      },
      {
        name: 'Profile',
        href: '/profile',
        icon: User,
        label: 'My Profile',
        protected: true,
        color: 'indigo'
      }
    ] : [
      {
        name: 'Login',
        href: '/login',
        icon: LogIn,
        label: 'Sign In',
        protected: false,
        color: 'red'
      }
    ])
  ];

  const handleItemClick = (href) => {
    setActiveItem(href);
    if (window.navigator.vibrate) {
      window.navigator.vibrate([30, 20, 30]);
    }
  };

  // Fixed isActive function - exact match instead of startsWith
  const isActive = (href) => {
    // For home route, exact match only
    if (href === '/') {
      return activeItem === '/';
    }
    
    // For other routes, check if it's an exact match or if path starts with href followed by /
    // This prevents /report from matching /reports
    return activeItem === href || 
           (activeItem.startsWith(href + '/') && 
            activeItem !== href + '/' && 
            activeItem !== href);
  };

  const getColorClasses = (color, active) => {
    const colors = {
      blue: {
        bg: 'bg-blue-50',
        text: 'text-blue-600',
        light: 'text-blue-400',
        dark: 'text-blue-700',
        ring: 'ring-blue-500',
        gradient: 'from-blue-500 to-blue-600'
      },
      red: {
        bg: 'bg-red-50',
        text: 'text-red-600',
        light: 'text-red-400',
        dark: 'text-red-700',
        ring: 'ring-red-500',
        gradient: 'from-red-500 to-red-600'
      },
      green: {
        bg: 'bg-green-50',
        text: 'text-green-600',
        light: 'text-green-400',
        dark: 'text-green-700',
        ring: 'ring-green-500',
        gradient: 'from-green-500 to-green-600'
      },
      purple: {
        bg: 'bg-purple-50',
        text: 'text-purple-600',
        light: 'text-purple-400',
        dark: 'text-purple-700',
        ring: 'ring-purple-500',
        gradient: 'from-purple-500 to-purple-600'
      },
      indigo: {
        bg: 'bg-indigo-50',
        text: 'text-indigo-600',
        light: 'text-indigo-400',
        dark: 'text-indigo-700',
        ring: 'ring-indigo-500',
        gradient: 'from-indigo-500 to-indigo-600'
      }
    };
    return colors[color] || colors.blue;
  };

  return (
    <>
      {/* Bottom Navigation Bar */}
      <nav
        className={clsx(
          'fixed bottom-0 left-0 right-0 z-40 sm:hidden',
          'transition-all duration-300 ease-out',
          'touch-manipulation select-none',
          'bg-gradient-to-t from-white via-white to-white/95 backdrop-blur-xl',
          'border-t-2 border-gray-100 shadow-2xl',
          { 'translate-y-0': isVisible, 'translate-y-full': !isVisible }
        )}
        role="navigation"
        aria-label="Main navigation"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Top divider with gradient */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-gray-200 to-transparent" />

        {/* Navigation Items */}
        <div className="flex items-center justify-around h-20 px-1">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            const colors = getColorClasses(item.color, active);
            
            return (
              <Link
                key={item.href}
                to={item.href}
                className={clsx(
                  'flex flex-col items-center justify-center',
                  'w-full h-full px-2 py-2 relative',
                  'rounded-2xl transition-all duration-200',
                  'focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
                  'active:scale-95 transform',
                  active ? `${colors.bg} ${colors.text} shadow-lg` : 'text-gray-500 hover:text-gray-700 active:bg-gray-100'
                )}
                onClick={() => handleItemClick(item.href)}
                aria-label={item.label}
                aria-current={active ? 'page' : undefined}
                title={item.label}
              >
                {/* Background glow effect on active */}
                {active && (
                  <div className={clsx(
                    'absolute inset-0 rounded-2xl opacity-10 blur-md',
                    colors.bg,
                    'pointer-events-none'
                  )} />
                )}

                {/* Icon with animation */}
                <div className="relative z-10 transition-all duration-200">
                  <Icon 
                    size={24}
                    className={clsx(
                      'transition-all duration-300',
                      active ? 'drop-shadow-lg scale-110' : 'group-hover:scale-105'
                    )}
                    strokeWidth={active ? 2.5 : 2}
                    fill={active ? 'currentColor' : 'none'}
                  />
                  
                  {/* Active indicator dot */}
                  {active && (
                    <div className={clsx(
                      'absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full animate-pulse',
                      `bg-gradient-to-r ${colors.gradient}`
                    )} />
                  )}
                </div>

                {/* Label */}
                <span className={clsx(
                  'text-[10px] mt-1 font-semibold transition-all duration-200 text-center leading-tight',
                  'relative z-10',
                  active ? `${colors.text}` : 'text-gray-600 group-hover:text-gray-800'
                )}>
                  {item.name}
                </span>

                {/* Active underline indicator */}
                {active && (
                  <div className={clsx(
                    'absolute bottom-0 left-2 right-2 h-1 rounded-full',
                    `bg-gradient-to-r ${colors.gradient}`,
                    'animate-expandWidth'
                  )} />
                )}
              </Link>
            );
          })}
        </div>

        {/* Safe area padding for notch/dynamic island */}
        <div className="h-safe-area-bottom bg-gradient-to-b from-transparent to-white/50" />
      </nav>

      {/* Scroll to Top Button */}
      {showScrollTop && (
        <button
          onClick={scrollToTop}
          className={clsx(
            'fixed bottom-24 right-4 z-40 sm:hidden',
            'w-12 h-12 rounded-full',
            'bg-gradient-to-br from-red-600 to-red-500',
            'text-white shadow-xl hover:shadow-2xl',
            'flex items-center justify-center',
            'transition-all duration-300 ease-out',
            'hover:scale-110 active:scale-95',
            'border border-red-400',
            'animate-slideUp'
          )}
          aria-label="Scroll to top"
          title="Back to top"
        >
          <ChevronUp size={20} strokeWidth={3} />
        </button>
      )}

      {/* Placeholder for fixed navigation (prevents content cutoff) */}
      <div className="h-20 sm:hidden" />

      <style>{`
        @keyframes expandWidth {
          from {
            opacity: 0;
            transform: scaleX(0);
          }
          to {
            opacity: 1;
            transform: scaleX(1);
          }
        }

        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .animate-expandWidth {
          animation: expandWidth 0.3s ease-out;
          transform-origin: center;
        }

        .animate-slideUp {
          animation: slideUp 0.3s ease-out;
        }

        @supports (padding: max(0px)) {
          .h-safe-area-bottom {
            padding-bottom: max(0px, env(safe-area-inset-bottom));
          }
        }

        /* Ensure smooth scrolling */
        html {
          scroll-behavior: smooth;
        }

        /* Better touch experience */
        @media (hover: none) and (pointer: coarse) {
          button, a {
            -webkit-tap-highlight-color: transparent;
          }
        }
      `}</style>
    </>
  );
};

export default BottomNavigation;