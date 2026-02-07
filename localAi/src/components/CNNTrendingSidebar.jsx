import React from 'react';
import { Link } from 'react-router-dom';
import { TrendingUp, Clock, Eye } from 'lucide-react';

const CNNTrendingSidebar = () => {
  const trendingStories = [
    {
      id: 1,
      title: "Severe weather alert issued for multiple states",
      views: "125K",
      time: "5 min ago",
      trending: true
    },
    {
      id: 2,
      title: "Emergency response teams deployed to disaster zone",
      views: "89K", 
      time: "15 min ago",
      trending: true
    },
    {
      id: 3,
      title: "Power outages affect thousands across region",
      views: "67K",
      time: "30 min ago",
      trending: false
    },
    {
      id: 4,
      title: "Traffic chaos as major highway closed",
      views: "45K",
      time: "1 hour ago",
      trending: false
    },
    {
      id: 5,
      title: "Community shelters open for displaced residents",
      views: "34K",
      time: "2 hours ago",
      trending: false
    }
  ];

  const popularTopics = [
    "#EmergencyAlert", "#WeatherWarning", "#TrafficUpdate", "#PowerOutage", "#CommunitySafety"
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Trending Stories */}
       

      {/* Popular Topics */}
      <div className="bg-white border border-gray-200 p-3 sm:p-4">
        <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-3 sm:mb-4">Popular Topics</h3>
        <div className="flex flex-wrap gap-1 sm:gap-2">
          {popularTopics.map((topic, index) => (
            <span 
              key={index}
              className="text-xs bg-gray-100 hover:bg-red-600 hover:text-white text-gray-700 px-2 sm:px-3 py-1 rounded-full cursor-pointer transition-colors"
            >
              {topic}
            </span>
          ))}
        </div>
      </div>

      {/* Quick Links */}
      <div className="bg-gradient-to-br from-gray-900 via-gray-800 to-black text-white p-4 sm:p-6 rounded-xl border border-gray-700 shadow-lg">
  <h3 className="text-lg sm:text-xl font-bold mb-3 flex items-center gap-2">
    📺 Advertise on LocalAI TV
  </h3>

  <p className="text-xs sm:text-sm text-gray-300 mb-4">
    Promote your local business to thousands of viewers through AI-powered local news and alerts.
  </p>

  <div className="space-y-2 text-xs sm:text-sm mb-4">
    <div className="flex items-center gap-2 text-gray-200">
      <span className="text-green-400">✔</span> Hyper-local audience targeting
    </div>
    <div className="flex items-center gap-2 text-gray-200">
      <span className="text-green-400">✔</span> TV, mobile & smart display reach
    </div>
    <div className="flex items-center gap-2 text-gray-200">
      <span className="text-green-400">✔</span> Affordable ad packages
    </div>
  </div>

  <div className="flex flex-col sm:flex-row gap-2">
    <Link to="/contact" className="bg-red-600 hover:bg-red-700 transition-colors text-white text-xs sm:text-sm font-semibold px-4 py-2 rounded-md">
      Showcase Your Ad
    </Link>
    <Link to="/contact" className="bg-gray-700 hover:bg-gray-600 transition-colors text-white text-xs sm:text-sm font-medium px-4 py-2 rounded-md">
      Become a Sponsor
    </Link>
  </div>
</div>

    </div>
  );
};

export default CNNTrendingSidebar;
