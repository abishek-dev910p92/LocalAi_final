import React, { useCallback, useEffect, useState } from 'react';
import { TrendingUp, TrendingDown, AlertCircle, ExternalLink, RefreshCw } from 'lucide-react';

const sampleVegetableData = [
  {
    id: 1,
    name: 'Tomatoes',
    price: 29.99,
    unit: 'lb',
    trend: 'up',
    trendPercentage: 5.2,
    category: 'Common'
  },
  {
    id: 2,
    name: 'Carrots',
    price: 100.89,
    unit: 'lb',
    trend: 'down',
    trendPercentage: 3.1,
    category: 'Root'
  },
  {
    id: 3,
    name: 'Onions',
    price: 51.49,
    unit: 'lb',
    trend: 'up',
    trendPercentage: 2.8,
    category: 'Common'
  },
  {
    id: 4,
    name: 'Bell Peppers',
    price: 30.99,
    unit: 'lb',
    trend: 'up',
    trendPercentage: 7.5,
    category: 'Peppers'
  },
  {
    id: 5,
    name: 'Lettuce',
    price: 2.29,
    unit: 'head',
    trend: 'down',
    trendPercentage: 4.3,
    category: 'Leafy'
  },
  {
    id: 6,
    name: 'Potatoes',
    price: 0.99,
    unit: 'lb',
    trend: 'stable',
    trendPercentage: 0,
    category: 'Root'
  },
  {
    id: 7,
    name: 'Spinach',
    price: 3.49,
    unit: 'lb',
    trend: 'up',
    trendPercentage: 6.1,
    category: 'Leafy'
  }
];

const VegetablePriceDisplay = ({ maxWidth = '30%', className = '' }) => {
  const [vegetablePrices, setVegetablePrices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  // Simulate API call to fetch vegetable prices
  const fetchVegetablePrices = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 800));
      
      // In a real app, you would fetch from your backend API
      // const response = await fetch('/api/vegetable-prices');
      // const data = await response.json();
      
      // For demo purposes, using sample data with slight price variations
      const updatedPrices = sampleVegetableData.map(veg => ({
        ...veg,
        price: veg.price + (Math.random() - 0.5) * 0.2, // Add small price variation
        trend: Math.random() > 0.6 ? (Math.random() > 0.5 ? 'up' : 'down') : 'stable',
        trendPercentage: Math.random() * 10
      }));
      
      setVegetablePrices(updatedPrices);
      setLastUpdated(new Date());
    } catch (err) {
      setError('Failed to load vegetable prices. Please try again.');
      console.error('Error fetching vegetable prices:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchVegetablePrices();
    
    // Set up auto-refresh every 5 minutes
    const interval = setInterval(fetchVegetablePrices, 5 * 60 * 1000);
    
    return () => clearInterval(interval);
  }, [fetchVegetablePrices]);

  const handleRefresh = () => {
    fetchVegetablePrices();
  };

  const handleViewAll = () => {
    // Navigate to full price page
    // In a real app, you would use your routing library
    window.location.href = '/vegetable-prices';
  };

  const formatPrice = (price) => {
    return `${price.toFixed(2)}`;
  };

  const formatTrendPercentage = (percentage) => {
    return `${percentage.toFixed(1)}%`;
  };

  const getTrendIcon = (trend) => {
    switch (trend) {
      case 'up':
        return <TrendingUp className="w-4 h-4 text-green-600" />;
      case 'down':
        return <TrendingDown className="w-4 h-4 text-red-600" />;
      default:
        return <div className="w-4 h-4 text-gray-400">-</div>;
    }
  };

  const getTrendColor = (trend) => {
    switch (trend) {
      case 'up':
        return 'text-green-600';
      case 'down':
        return 'text-red-600';
      default:
        return 'text-gray-500';
    }
  };

  if (loading && vegetablePrices.length === 0) {
    return (
      <div 
        className={`bg-white border border-gray-200 p-3 sm:p-4 ${className}`}
        style={{ maxWidth }}
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-bold text-gray-900">Vegetable Prices</h3>
          <div className="w-4 h-4 border-2 border-gray-300 border-t-red-600 rounded-full animate-spin"></div>
        </div>
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="flex items-center justify-between p-2 bg-gray-50 rounded animate-pulse">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-gray-200 rounded"></div>
                <div>
                  <div className="w-20 h-3 bg-gray-200 rounded mb-1"></div>
                  <div className="w-12 h-2 bg-gray-200 rounded"></div>
                </div>
              </div>
              <div className="w-12 h-4 bg-gray-200 rounded"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div 
        className={`bg-white border border-gray-200 p-3 sm:p-4 ${className}`}
        style={{ maxWidth }}
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-bold text-gray-900">Vegetable Prices</h3>
          <button 
            onClick={handleRefresh}
            className="p-1 text-gray-500 hover:text-gray-700 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
        <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded">
          <AlertCircle className="w-5 h-5 text-red-600" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div 
      className={`bg-white border border-gray-200 p-3 sm:p-4 ${className}`}
      style={{ maxWidth }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-lg font-bold text-gray-900">Vegetable Prices</h3>
        <div className="flex items-center gap-2">
          {lastUpdated && (
            <span className="text-xs text-gray-500">
              Updated {lastUpdated.toLocaleTimeString()}
            </span>
          )}
          <button 
            onClick={handleRefresh}
            className="p-1 text-gray-500 hover:text-gray-700 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Price List */}
      <div className="max-h-64 overflow-y-auto space-y-2 mb-4">
        {vegetablePrices.slice(0, 7).map((vegetable) => (
          <div 
            key={vegetable.id} 
            className="flex items-center justify-between p-2 hover:bg-gray-50 rounded transition-colors cursor-pointer group"
          >
            <div className="flex items-center gap-3">
              {/* Vegetable Icon/Indicator */}
              <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                <div className="w-3 h-3 bg-green-600 rounded-full"></div>
              </div>
              
              {/* Vegetable Info */}
              <div className="min-w-0 flex-1">
                <h4 className="text-sm font-semibold text-gray-900 truncate">
                  {vegetable.name}
                </h4>
                <p className="text-xs text-gray-500">
                  per {vegetable.unit}
                </p>
              </div>
            </div>

            {/* Price and Trend */}
            <div className="flex items-center gap-2 text-right">
              <div>
                <p className="text-sm font-bold text-gray-900">
                  {formatPrice(vegetable.price)}
                </p>
                {vegetable.trend !== 'stable' && (
                  <p className={`text-xs font-medium ${getTrendColor(vegetable.trend)}`}>
                    {formatTrendPercentage(vegetable.trendPercentage)}
                  </p>
                )}
              </div>
              {getTrendIcon(vegetable.trend)}
            </div>
          </div>
        ))}
      </div>

      {/* View All Button */}
      <button 
        onClick={handleViewAll}
        className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-red-600 text-white text-sm font-semibold rounded hover:bg-red-700 transition-colors"
      >
        View All Prices
        <ExternalLink className="w-4 h-4" />
      </button>
    </div>
  );
};

export default VegetablePriceDisplay;
