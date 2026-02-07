import React, { useState } from 'react';
import { AlertTriangle, TrendingUp, Clock } from 'lucide-react';

const CNNBreakingNews = () => {
  const [breakingNews] = useState([
    {
      id: 1,
      title: "BREAKING: Severe thunderstorm warning issued for downtown area",
      time: "2 min ago",
      priority: "high"
    },
    {
      id: 2,
      title: "BREAKING: Multi-vehicle accident on Highway 101 causing major delays",
      time: "15 min ago",
      priority: "high"
    },
    {
      id: 3,
      title: "UPDATE: Power restoration underway in West Side neighborhood",
      time: "1 hour ago",
      priority: "medium"
    }
  ]);

  return (
    <div className="bg-red-600 text-white py-2 px-2 sm:px-4 shadow-lg">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
            <AlertTriangle className="animate-pulse w-[14px] h-[14px] sm:w-4 sm:h-4" />
            <span className="font-bold text-xs sm:text-sm uppercase tracking-wide hidden sm:inline">Breaking News</span>
            <span className="font-bold text-xs uppercase tracking-wide sm:hidden">Breaking</span>
          </div>
          <div className="flex-1 overflow-hidden min-w-0">
            <div className="animate-pulse">
              <span className="text-xs sm:text-sm font-medium truncate block">{breakingNews[0].title}</span>
            </div>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0">
            <Clock className="w-[10px] h-[10px] sm:w-3 sm:h-3" />
            <span className="text-xs">{breakingNews[0].time}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CNNBreakingNews;
