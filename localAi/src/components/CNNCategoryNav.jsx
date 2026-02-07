import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Menu, X } from 'lucide-react';

const CNNCategoryNav = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showSearch, setShowSearch] = useState(false);

  const categories = [
    { name: 'World', href: '/world' },
    { name: 'Breaking News', href: '/breaking-news' },
    { name: 'Health', href: '/health' },
    { name: 'Entertainment', href: '/entertainment' },
    { name: 'Tech', href: '/tech' },
  ];

  return (
    <nav className="bg-black w-full z-50">
      {/* MAIN NAV BAR */}
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo & Desktop Nav */}
          <div className="flex items-center gap-8">
            {/* LOGO - Visible on Desktop & Mobile */}
            <Link to="/" className="flex items-center">
              <div className="bg-red-600 text-white px-2 py-1 font-black text-2xl tracking-tighter">
                LOCAL<span className="text-black bg-white ml-1 px-1">AI</span>
              </div>
            </Link>

            {/* Desktop Links */}
            <div className="hidden lg:flex items-center gap-1">
              {categories.map((category) => (
                <Link
                  key={category.name}
                  to={category.href}
                  className="px-3 py-2 text-sm font-bold text-gray-300 hover:text-white transition-colors"
                >
                  {category.name}
                </Link>
              ))}
            </div>
          </div>

          {/* Right Side: Search & Menu */}
          <div className="flex items-center gap-4">
            {/* Expandable Search */}
            <div className={`flex items-center bg-zinc-900 rounded-full transition-all duration-300 ${showSearch ? 'w-40 sm:w-64 px-3' : 'w-10'}`}>
              <button 
                onClick={() => setShowSearch(!showSearch)}
                className="p-2 text-gray-300 hover:text-white"
              >
                <Search size={18} />
              </button>
              {showSearch && (
                <input 
                  autoFocus
                  type="text" 
                  placeholder="Search..." 
                  className="bg-transparent border-none text-white text-sm focus:ring-0 w-full p-0 ml-2"
                />
              )}
            </div>

            {/* Mobile Menu Toggle */}
            <button 
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="lg:hidden text-white p-2 hover:bg-zinc-800 rounded-md"
            >
              {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </div>

      {/* SCROLLING TICKER - Bottom of Nav */}
      <div className="bg-red-600 border-y border-red-700 h-8 flex items-center overflow-hidden">
        <div className="flex items-center w-full">
          {/* Static Label */}
          <div className="bg-black text-white text-[10px] font-black px-4 h-8 flex items-center z-10 shadow-[5px_0_15px_rgba(0,0,0,0.3)]">
            BREAKING
          </div>
          
          {/* Moving Text */}
          <div className="flex whitespace-nowrap animate-marquee items-center text-white text-xs font-bold uppercase tracking-wide">
            <span className="mx-8">• Major infrastructure bill passes city council</span>
            <span className="mx-8">• LocalAI Newsroom: Live coverage of the downtown festival begins at 5PM</span>
            <span className="mx-8">• New citizen report: Water main break on 4th street causing delays</span>
            {/* Duplicated for smooth loop */}
            <span className="mx-8">• Major infrastructure bill passes city council</span>
            <span className="mx-8">• LocalAI Newsroom: Live coverage of the downtown festival begins at 5PM</span>
          </div>
        </div>
      </div>

      {/* MOBILE MENU DROPDOWN */}
      {isMenuOpen && (
        <div className="lg:hidden bg-zinc-900 border-b border-zinc-800 absolute w-full left-0 z-40 shadow-2xl">
          <div className="flex flex-col py-2">
            {categories.map((category) => (
              <Link
                key={category.name}
                to={category.href}
                className="px-6 py-4 text-white font-bold border-b border-zinc-800 active:bg-red-600"
                onClick={() => setIsMenuOpen(false)}
              >
                {category.name}
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Marquee Animation CSS */}
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes marquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .animate-marquee {
          display: flex;
          animation: marquee 30s linear infinite;
        }
        .animate-marquee:hover {
          animation-play-state: paused;
        }
      `}} />
    </nav>
  );
};

export default CNNCategoryNav;