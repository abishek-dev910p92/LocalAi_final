// IMPORTANT: Do not add comments unless asked
import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';

const NotFound = () => {
  useEffect(() => {
    document.title = 'Page Not Found | LocalAI';
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <div className="max-w-7xl mx-auto px-2 sm:px-4 py-12">
        <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-10 text-center shadow-sm">
          <div className="text-6xl font-bold text-blue-600">404</div>
          <h1 className="mt-2 text-xl sm:text-2xl font-bold text-gray-900">Page Not Found</h1>
          <p className="mt-2 text-sm sm:text-base text-gray-600">
            The page you’re looking for doesn’t exist or may have been moved.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Link to="/" className="btn btn-primary">Go Home</Link>
            <Link to="/local-news" className="btn btn-outline">Browse Local News</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotFound;

