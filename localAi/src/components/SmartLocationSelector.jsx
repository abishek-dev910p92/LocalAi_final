import React, { useState, useEffect, useRef } from 'react';
import { MapPin, ChevronDown, Loader2, AlertCircle, RefreshCw } from 'lucide-react';

const SmartLocationSelector = ({ onLocationChange, className = "" }) => {
  const [selectedLocation, setSelectedLocation] = useState('Select Location');
  const [detectedLocation, setDetectedLocation] = useState(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [fullAddress, setFullAddress] = useState(null);
  const [error, setError] = useState(null);
  const [cache, setCache] = useState({});
  const dropdownRef = useRef(null);
  const selectorRef = useRef(null);

  // Hardcoded fallback locations
  const fallbackLocations = [
    'Kadapa', 'Hyderabad', 'Rayachoti', 'Jammalamadugu', 'Pulivendula', 'Badvel'
  ];

  // Parse address from Nominatim API response
  const parseAddress = (data) => {
    if (!data || !data.address) return null;
    
    const { address } = data;
    const concise = address.city || 
                   address.town || 
                   address.village || 
                   address.postcode || 
                   'Unknown Location';
    
    const full = [
      address.road,
      address.neighbourhood,
      address.suburb,
      address.city || address.town || address.village,
      address.state,
      address.postcode,
      address.country
    ].filter(Boolean).join(', ');
    
    return {
      concise,
      full,
      raw: data
    };
  };

  // Fetch location data from Nominatim API
  const fetchLocationData = async (lat, lon) => {
    const cacheKey = `${lat.toFixed(6)},${lon.toFixed(6)}`;
    
    // Check cache first
    if (cache[cacheKey]) {
      return cache[cacheKey];
    }
    
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&addressdetails=1`
      );
      
      if (!response.ok) {
        throw new Error('Failed to fetch location data');
      }
      
      const data = await response.json();
      const parsed = parseAddress(data);
      
      // Cache the result
      setCache(prev => ({ ...prev, [cacheKey]: parsed }));
      
      return parsed;
    } catch (error) {
      console.error('Error fetching location data:', error);
      throw error;
    }
  };

  // Detect user's location
  const detectLocation = async () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by this browser.');
      return;
    }
    
    setIsDetecting(true);
    setError(null);
    
    try {
      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 300000 // 5 minutes
        });
      });
      
      const { latitude, longitude } = position.coords;
      const locationData = await fetchLocationData(latitude, longitude);
      
      if (locationData) {
        setDetectedLocation(locationData.concise);
        setFullAddress(locationData.full);
        setSelectedLocation(locationData.concise);
        onLocationChange?.(locationData.concise);
      }
    } catch (error) {
      let errorMessage = 'Unable to detect your location.';
      
      switch (error.code) {
        case error.PERMISSION_DENIED:
          errorMessage = 'Location access denied. Please enable location services.';
          break;
        case error.POSITION_UNAVAILABLE:
          errorMessage = 'Location information is unavailable.';
          break;
        case error.TIMEOUT:
          errorMessage = 'Location request timed out.';
          break;
        default:
          errorMessage = 'An unknown error occurred while detecting location.';
      }
      
      setError(errorMessage);
      console.error('Geolocation error:', error);
    } finally {
      setIsDetecting(false);
    }
  };

  // Handle location selection
  const handleLocationSelect = (location) => {
    setSelectedLocation(location);
    setIsDropdownOpen(false);
    onLocationChange?.(location);
    setError(null);
  };

  // Toggle dropdown and fetch full address if needed
  const toggleDropdown = async () => {
    setIsDropdownOpen(!isDropdownOpen);
    
    // If opening dropdown and we have detected location but no full address
    if (!isDropdownOpen && detectedLocation && !fullAddress && !isDetecting) {
      // Try to get full address from cache or detect again
      if (navigator.geolocation && !error) {
        await detectLocation();
      }
    }
  };

  // Handle click outside dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target) &&
          selectorRef.current && !selectorRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Handle keyboard navigation
  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      setIsDropdownOpen(false);
    }
  };

  // Auto-detect location on component mount (with user consent prompt)
  useEffect(() => {
    // Only auto-detect if no location is set and user hasn't interacted yet
    if (selectedLocation === 'Kadapa' && !detectedLocation && !error) {
      // Delay to allow page to load fully
      const timer = setTimeout(() => {
        detectLocation();
      }, 2000);
      
      return () => clearTimeout(timer);
    }
  }, []);

  return (
    <div className={`relative ${className}`} ref={selectorRef}>
      <div className="relative">
        <button
          type="button"
          onClick={toggleDropdown}
          onKeyDown={handleKeyDown}
          className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs sm:text-sm font-medium text-gray-900 shadow-sm hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 transition-all duration-200 w-full"
          aria-label={`Current location: ${selectedLocation}. Click to change location or view full address details`}
          aria-expanded={isDropdownOpen}
          aria-haspopup="listbox"
          disabled={isDetecting}
        >
          <MapPin className="w-4 h-4 text-primary-600 flex-shrink-0" />
          <span className="truncate flex-1 text-left">
            {isDetecting ? (
              <span className="flex items-center gap-2">
                <Loader2 className="w-3 h-3 animate-spin" />
                Detecting...
              </span>
            ) : (
              selectedLocation
            )}
          </span>
          <ChevronDown 
            className={`w-4 h-4 text-gray-400 transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`} 
          />
        </button>

        {/* Error indicator */}
        {error && (
          <button
            type="button"
            onClick={detectLocation}
            className="absolute -right-8 top-1/2 -translate-y-1/2 p-1 text-red-500 hover:text-red-700"
            title="Retry location detection"
          >
            <AlertCircle className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Dropdown */}
      {isDropdownOpen && (
        <div
          ref={dropdownRef}
          className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-200 rounded-xl shadow-lg z-50 max-h-80 overflow-y-auto animate-slideDown"
          role="listbox"
          aria-label="Location options"
        >
          {/* Detected location section */}
          {detectedLocation && (
            <div className="p-3 border-b border-gray-100">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Detected Location
                </span>
                <button
                  type="button"
                  onClick={detectLocation}
                  className="p-1 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100"
                  title="Refresh location"
                >
                  <RefreshCw className="w-3 h-3" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => handleLocationSelect(detectedLocation)}
                className={`w-full text-left px-3 py-2 rounded-lg transition-colors ${
                  selectedLocation === detectedLocation
                    ? 'bg-primary-50 text-primary-700 border border-primary-200'
                    : 'hover:bg-gray-50 text-gray-900'
                }`}
              >
                <div className="font-medium">{detectedLocation}</div>
                {fullAddress && (
                  <div className="text-xs text-gray-500 mt-1 truncate">
                    {fullAddress}
                  </div>
                )}
              </button>
            </div>
          )}

          {/* Fallback locations */}
          <div className="p-3">
            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
              Popular Locations
            </div>
            <div className="space-y-1">
              {fallbackLocations.map((location) => (
                <button
                  key={location}
                  type="button"
                  onClick={() => handleLocationSelect(location)}
                  className={`w-full text-left px-3 py-2 rounded-lg transition-colors ${
                    selectedLocation === location && selectedLocation !== detectedLocation
                      ? 'bg-primary-50 text-primary-700 border border-primary-200'
                      : 'hover:bg-gray-50 text-gray-900'
                  }`}
                >
                  {location}
                </button>
              ))}
            </div>
          </div>

          {/* Error message */}
          {error && (
            <div className="p-3 border-t border-gray-100 bg-red-50">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
                <div className="text-xs text-red-700">{error}</div>
              </div>
            </div>
          )}
        </div>
      )}

      <style jsx>{`
        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .animate-slideDown {
          animation: slideDown 0.2s ease-out;
        }
      `}</style>
    </div>
  );
};

export default SmartLocationSelector;