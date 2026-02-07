import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  MapPin,
  Megaphone,
  Monitor,
  ChevronDown,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import Logo from '../assets/images/logo.png';
import clsx from 'clsx';

const HomeTVHeader = () => {
  const [selectedLocation, setSelectedLocation] = useState('Kadapa');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [fullAddress, setFullAddress] = useState('');
  const [conciseAddress, setConciseAddress] = useState('');
  const [cachedLocation, setCachedLocation] = useState(null);
  const [isAutoDetecting, setIsAutoDetecting] = useState(false);

  // Parse address from Nominatim API response
  const parseAddress = (addressData) => {
    const { address } = addressData;
    
    // Create concise address (city/town or postal code)
    let concise = '';
    if (address?.city) {
      concise = address.city;
    } else if (address?.town) {
      concise = address.town;
    } else if (address?.village) {
      concise = address.village;
    } else if (address?.postcode) {
      concise = address.postcode;
    } else if (address?.suburb) {
      concise = address.suburb;
    } else {
      concise = 'Unknown Location';
    }

    // Create full address
    const addressParts = [];
    if (address?.road) addressParts.push(address.road);
    if (address?.neighbourhood) addressParts.push(address.neighbourhood);
    if (address?.suburb) addressParts.push(address.suburb);
    if (address?.city) addressParts.push(address.city);
    if (address?.town) addressParts.push(address.town);
    if (address?.village) addressParts.push(address.village);
    if (address?.state) addressParts.push(address.state);
    if (address?.postcode) addressParts.push(address.postcode);
    if (address?.country) addressParts.push(address.country);

    const full = addressParts.join(', ') || addressData.display_name || 'Location unavailable';

    return { concise, full };
  };

  // Fetch reverse geocoding data
  const fetchReverseGeocoding = async (lat, lon) => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`
      );
      
      if (!response.ok) {
        throw new Error('Failed to fetch location data');
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Reverse geocoding error:', error);
      throw error;
    }
  };

  // Get user's current location
  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      throw new Error('Geolocation is not supported by this browser');
    }

    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            lat: position.coords.latitude,
            lon: position.coords.longitude,
            accuracy: position.coords.accuracy
          });
        },
        (error) => {
          let errorMessage = 'Unable to retrieve your location';
          
          switch (error.code) {
            case error.PERMISSION_DENIED:
              errorMessage = 'Location access denied by user';
              break;
            case error.POSITION_UNAVAILABLE:
              errorMessage = 'Location information unavailable';
              break;
            case error.TIMEOUT:
              errorMessage = 'Location request timed out';
              break;
          }
          
          reject(new Error(errorMessage));
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 300000 // 5 minutes
        }
      );
    });
  };

  // Auto-detect location on component mount
  useEffect(() => {
    const autoDetectLocation = async () => {
      // Skip if already cached or manually selected
      if (cachedLocation || selectedLocation !== 'Kadapa') return;

      setIsAutoDetecting(true);
      setError(null);

      try {
        const location = await getCurrentLocation();
        const addressData = await fetchReverseGeocoding(location.lat, location.lon);
        const { concise, full } = parseAddress(addressData);

        setCachedLocation({
          coords: location,
          addressData,
          concise,
          full
        });

        setSelectedLocation(concise);
        setConciseAddress(concise);
        setFullAddress(full);
      } catch (error) {
        console.error('Auto-detection error:', error);
        setError(error.message);
        // Fallback to default location
        setSelectedLocation('Kadapa');
      } finally {
        setIsAutoDetecting(false);
      }
    };

    autoDetectLocation();
  }, []);

  // Handle dropdown toggle
  const handleDropdownToggle = async () => {
    const newState = !isDropdownOpen;
    setIsDropdownOpen(newState);

    // If opening dropdown and no cached data, fetch it
    if (newState && !cachedLocation && !isAutoDetecting) {
      setIsLoading(true);
      setError(null);

      try {
        const location = await getCurrentLocation();
        const addressData = await fetchReverseGeocoding(location.lat, location.lon);
        const { concise, full } = parseAddress(addressData);

        setCachedLocation({
          coords: location,
          addressData,
          concise,
          full
        });

        setSelectedLocation(concise);
        setConciseAddress(concise);
        setFullAddress(full);
      } catch (error) {
        console.error('Dropdown fetch error:', error);
        setError(error.message);
      } finally {
        setIsLoading(false);
      }
    }
  };

  // Handle manual location selection
  const handleLocationSelect = (location) => {
    setSelectedLocation(location);
    setIsDropdownOpen(false);
    // Clear cached auto-detected location when user manually selects
    if (location !== conciseAddress) {
      setCachedLocation(null);
      setConciseAddress('');
      setFullAddress('');
    }
  };

  // Handle keyboard navigation
  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      setIsDropdownOpen(false);
    }
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (isDropdownOpen && !event.target.closest('.location-selector-container')) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isDropdownOpen]);
  return (
    <header className="mb-4 sm:mb-6 lg:mb-8" aria-label="LocalAI TV header">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Enhanced Location Selector */}
            <div className="relative location-selector-container">
              <button
                type="button"
                onClick={handleDropdownToggle}
                className={clsx(
                  'inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs sm:text-sm font-medium text-gray-900 shadow-sm hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2',
                  isDropdownOpen && 'ring-2 ring-primary-500',
                  isAutoDetecting && 'opacity-75 cursor-not-allowed'
                )}
                aria-label="Select location"
                aria-expanded={isDropdownOpen}
                aria-haspopup="listbox"
                disabled={isAutoDetecting}
              >
                <MapPin className="w-3 h-3 text-primary-600" />
                <span className="truncate max-w-[80px] sm:max-w-[120px]">
                  {isAutoDetecting ? 'Detecting...' : selectedLocation}
                </span>
                <ChevronDown className="w-3 h-3 text-gray-500 transition-transform" />
              </button>

              {/* Dropdown Menu */}
              {isDropdownOpen && (
                <div className="absolute top-full left-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
                  <div className="p-4">
                    {isLoading && (
                      <div className="flex items-center gap-3 p-3 text-gray-600">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span className="text-sm">Getting location details...</span>
                      </div>
                    )}

                    {error && (
                      <div className="flex items-start gap-3 p-3 bg-red-50 rounded-lg">
                        <AlertCircle className="w-4 h-4 text-red-500 mt-0.5" />
                        <div>
                          <p className="text-sm font-medium text-red-800">Location Error</p>
                          <p className="text-xs text-red-600">{error}</p>
                        </div>
                      </div>
                    )}

                    {!isLoading && !error && cachedLocation && (
                      <div className="space-y-3">
                        <div className="flex items-start gap-3">
                          <MapPin className="w-4 h-4 text-primary-600 mt-0.5" />
                          <div>
                            <p className="text-sm font-medium text-gray-900">Current Location</p>
                            <p className="text-xs text-gray-600 mt-1">{fullAddress}</p>
                          </div>
                        </div>
                        <div className="border-t border-gray-100 pt-3">
                          {/* <p className="text-xs text-gray-500">
                            Coordinates: {cachedLocation.coords.lat.toFixed(4)}, {cachedLocation.coords.lon.toFixed(4)}
                            {cachedLocation.coords.accuracy && (
                              <span className="ml-2">±{Math.round(cachedLocation.coords.accuracy)}m</span>
                            )}
                          </p> */}
                          <p className="text-xs text-red-600">News updates are customized based on where you are.</p>
                        </div>
                      </div>
                    )}

                    {!isLoading && !error && !cachedLocation && (
                      <div className="space-y-3">
                        <p className="text-sm text-gray-600 mb-3">Select a location:</p>
                        {['Kadapa', 'Hyderabad', 'Rayachoti', 'Jammalamadugu', 'Pulivendula', 'Badvel'].map((location) => (
                          <button
                            key={location}
                            type="button"
                            onClick={() => handleLocationSelect(location)}
                            className={clsx(
                              'w-full text-left px-3 py-2 rounded-lg text-sm transition-colors',
                              selectedLocation === location
                                ? 'bg-primary-100 text-primary-800 font-medium'
                                : 'text-gray-700 hover:bg-gray-100'
                            )}
                            role="option"
                            aria-selected={selectedLocation === location}
                          >
                            {location}
                          </button>
                        ))}
                      </div>
                    )}

                    {error && (
                      <div className="border-t border-gray-100 pt-3 mt-3">
                        <p className="text-sm text-gray-600 mb-3">Or select manually:</p>
                        {['Kadapa', 'Hyderabad', 'Rayachoti', 'Jammalamadugu', 'Pulivendula', 'Badvel'].map((location) => (
                          <button
                            key={location}
                            type="button"
                            onClick={() => handleLocationSelect(location)}
                            className={clsx(
                              'w-full text-left px-3 py-2 rounded-lg text-sm transition-colors',
                              selectedLocation === location
                                ? 'bg-primary-100 text-primary-800 font-medium'
                                : 'text-gray-700 hover:bg-gray-100'
                            )}
                            role="option"
                            aria-selected={selectedLocation === location}
                          >
                            {location}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-full bg-red-600 px-3 sm:px-4 py-1.5 text-xs sm:text-sm font-semibold text-white shadow hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2"
            >
              <span
                className="h-2 w-2 rounded-full bg-white animate-pulse"
                aria-hidden="true"
              />
              <span>Live</span>
            </button>
           
          </div>
        </div>
      </div>
    </header>
  );
};

export default HomeTVHeader;

