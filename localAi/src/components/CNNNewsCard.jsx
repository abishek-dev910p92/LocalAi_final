import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, MapPin, Play, TrendingUp } from 'lucide-react';

const toSlug = (text) =>
  String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const toCategorySlug = (name) => {
  const map = {
    'Local News': 'local-news',
    'Breaking News': 'breaking-news',
    'Business': 'business',
    'Traffic': 'traffic',
    'Community': 'community',
    'Weather': 'weather',
    'Vegetables': 'vegetables'
  };
  return map[name] || toSlug(name);
};

const getDescriptionPreview = (text, maxWords) => {
  const raw = String(text || '').trim();
  if (!raw) return '';
  if (!maxWords || maxWords <= 0) return raw;
  const words = raw.split(/\s+/);
  if (words.length <= maxWords) return raw;
  return `${words.slice(0, maxWords).join(' ')} ...`;
};

const CNNNewsCard = ({ article, featured = false, preloadPriority = false }) => {
  const incidentId = article?.incidentId || (article?.postType === 'incident' ? article?.id : null);
  const to = incidentId
    ? `/incidents/${encodeURIComponent(String(incidentId))}`
    : `/${toCategorySlug(article.category || 'news')}/${toSlug(article.title)}`;

  const cardRef = useRef(null);
  const videoRef = useRef(null);
  const [isVisible, setIsVisible] = useState(false);
  const [pageLoaded, setPageLoaded] = useState(
    typeof document !== 'undefined' ? document.readyState === 'complete' : false
  );
  const [isHovering, setIsHovering] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [hasError, setHasError] = useState(false);

  const isYoutube = useMemo(() => {
    if (!article.video_path) return false;
    const value = String(article.video_path);
    if (!value) return false;
    return /youtube\.com\/watch\?v=|youtu\.be\//i.test(value);
  }, [article.video_path]);

  const youtubeEmbedSrc = useMemo(() => {
    if (!isYoutube) return null;
    const raw = String(article.video_path || '');
    let videoId = null;
    const vMatch = raw.match(/[?&]v=([^&]+)/);
    if (vMatch && vMatch[1]) {
      videoId = vMatch[1];
    }
    if (!videoId) {
      const shortMatch = raw.match(/youtu\.be\/([^?&]+)/);
      if (shortMatch && shortMatch[1]) {
        videoId = shortMatch[1];
      }
    }
    if (!videoId) return null;
    return `https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1&controls=0&rel=0&modestbranding=1`;
  }, [article.video_path, isYoutube]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleLoad = () => setPageLoaded(true);
    if (document.readyState === 'complete') {
      handleLoad();
      return;
    }
    window.addEventListener('load', handleLoad);
    return () => window.removeEventListener('load', handleLoad);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const node = cardRef.current;
    if (!node || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          setIsVisible(entry.intersectionRatio >= 1);
        });
      },
      { threshold: 1 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (article.video_path && !isYoutube && pageLoaded && isVisible && isHovering && !hasError) {
      const playPromise = video.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            setIsPlaying(true);
          })
          .catch(() => {});
      }
    } else if (!isYoutube && !video.paused) {
      video.pause();
    }
  }, [article.video_path, isYoutube, pageLoaded, isVisible, isHovering, hasError]);

  return (
    <Link
      to={to}
      ref={cardRef}
      className={`bg-white hover:shadow-lg transition-all duration-300 cursor-pointer group ${
        featured ? 'lg:col-span-2 lg:row-span-2' : ''
      }`}
      aria-label={`Open post: ${article.title}`}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
    >
      <div className="relative overflow-hidden">
        {article.video_path && !isYoutube ? (
          <video
            ref={videoRef}
            src={article.video_path}
            poster={article.image}
            className={`w-full object-cover group-hover:scale-105 transition-transform duration-300 ${
              featured ? 'h-48 sm:h-64' : 'h-40 sm:h-48'
            }`}
            muted
            loop
            playsInline
            controls
            preload={preloadPriority ? 'metadata' : 'none'}
            aria-label={article.title}
            onError={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setHasError(true);
              setIsBuffering(false);
            }}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              const video = videoRef.current;
              if (!video || hasError) return;
              if (video.paused) {
                const playPromise = video.play();
                if (playPromise && typeof playPromise.then === 'function') {
                  playPromise
                    .then(() => {
                      setIsPlaying(true);
                    })
                    .catch(() => {});
                }
              } else {
                video.pause();
                setIsPlaying(false);
              }
            }}
            onTouchStart={(e) => {
              e.preventDefault();
              e.stopPropagation();
              const video = videoRef.current;
              if (!video || hasError) return;
              if (video.paused) {
                const playPromise = video.play();
                if (playPromise && typeof playPromise.then === 'function') {
                  playPromise
                    .then(() => {
                      setIsPlaying(true);
                    })
                    .catch(() => {});
                }
              } else {
                video.pause();
                setIsPlaying(false);
              }
            }}
            onWaiting={() => {
              if (!hasError) {
                setIsBuffering(true);
              }
            }}
            onCanPlay={() => {
              setIsBuffering(false);
            }}
            onPlaying={() => {
              setIsBuffering(false);
              setIsPlaying(true);
            }}
            onPause={() => {
              setIsPlaying(false);
            }}
          />
        ) : isYoutube && youtubeEmbedSrc ? (
          isPlaying ? (
            <div className={`relative w-full ${featured ? 'h-48 sm:h-64' : 'h-40 sm:h-48'}`}>
              <iframe
                src={youtubeEmbedSrc}
                title={article.title || 'Video'}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>
            ) : (
              <button
                type="button"
                className="relative w-full"
                onClick={() => setIsPlaying(true)}
                onTouchStart={(e) => {
                  e.preventDefault();
                  setIsPlaying(true);
                }}
              >
                <img
                  src={
                    article.image ||
                    'https://images.unsplash.com/photo-1611273426858-450d8e0c77bf?w=400&h=250&fit=crop'
                  }
                  alt={article.title}
                  className={`w-full object-cover group-hover:scale-105 transition-transform duration-300 ${
                    featured ? 'h-48 sm:h-64' : 'h-40 sm:h-48'
                  }`}
                  loading="lazy"
                onError={(e) => {
                  try {
                    console.warn('Image load failed for article', article?.id, e?.currentTarget?.src);
                  } catch (err) {
                    console.error('Image error logging failed', err);
                  }
                  e.currentTarget.src =
                    'https://images.unsplash.com/photo-1611273426858-450d8e0c77bf?w=400&h=250&fit=crop';
                }}
                />
                <div className="absolute inset-0 flex items-center justify-center bg-black/25">
                  <div className="w-12 h-12 bg-white/90 rounded-full flex items-center justify-center">
                    <Play size={20} className="text-gray-900 ml-1" />
                  </div>
                </div>
              </button>
            )
          ) : (
            <img
              src={
                article.image ||
                'https://images.unsplash.com/photo-1611273426858-450d8e0c77bf?w=400&h=250&fit=crop'
              }
              alt={article.title}
              className={`w-full object-cover group-hover:scale-105 transition-transform duration-300 ${
                featured ? 'h-48 sm:h-64' : 'h-40 sm:h-48'
              }`}
              loading="lazy"
              onError={(e) => {
                try {
                  console.warn('Image load failed for article', article?.id, e?.currentTarget?.src);
                } catch (err) {
                  console.error('Image error logging failed', err);
                }
                e.currentTarget.src =
                  'https://images.unsplash.com/photo-1611273426858-450d8e0c77bf?w=400&h=250&fit=crop';
              }}
            />
          )}
        {isBuffering && !hasError && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/30">
            <div className="h-6 w-6 border-b-2 border-white rounded-full animate-spin" />
          </div>
        )}
        {article.video_path && !isPlaying && !hasError && !isBuffering && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/20">
            <div className="w-12 h-12 bg-white/80 rounded-full flex items-center justify-center">
              <Play size={20} className="text-gray-900 ml-1" />
            </div>
          </div>
        )}
        {article.video && !article.video_path && (
          <div className="absolute inset-0 bg-black bg-opacity-40 flex items-center justify-center">
            <div className="w-12 h-12 bg-red-600 rounded-full flex items-center justify-center">
              <Play size={20} className="text-white ml-1" />
            </div>
          </div>
        )}
        {featured && (
          <div className="absolute top-2 left-2 bg-red-600 text-white px-2 py-1 text-xs font-bold uppercase">
            Featured
          </div>
        )}
      </div>
      
      {/* Content */}
      <div className="p-3 sm:p-4">
        {/* Category and Time */}
        <div className="flex items-center justify-between mb-1 sm:mb-2">
          <span className="text-red-600 text-xs font-bold uppercase tracking-wide">
            {article.category || 'Breaking News'}
          </span>
          <div className="flex items-center gap-1 text-gray-500 text-xs">
            <Clock size={12} />
            <span>{article.time || '2 hours ago'}</span>
          </div>
        </div>
        
        {/* Title */}
        <h3 className={`font-bold text-gray-900 group-hover:text-red-600 transition-colors leading-tight ${
          featured ? 'text-lg sm:text-xl mb-2 sm:mb-3' : 'text-base sm:text-lg mb-1 sm:mb-2'
        }`}>
          {article.title}
        </h3>
        
        {/* Description */}
        <p className={`text-gray-600 mb-2 sm:mb-3 ${
          featured ? 'text-sm sm:text-base' : 'text-xs sm:text-sm'
        }`}>
          {getDescriptionPreview(
            article.description ||
              'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
            featured ? 60 : 35
          )}
        </p>
        
        {/* Location and Source */}
        <div className="flex items-center justify-between flex-wrap gap-1">
          <div className="flex items-center gap-1 text-gray-500 text-xs">
            <MapPin size={12} />
            <span className="truncate">{article.location || 'Washington, DC'}</span>
          </div>
          <span className="text-gray-500 text-xs font-medium">
            {article.source || 'CNN Staff'}
          </span>
        </div>
        
        {/* Trending indicator */}
        {article.trending && (
          <div className="mt-1 sm:mt-2 flex items-center gap-1 text-red-600 text-xs">
            <TrendingUp size={12} />
            <span className="font-bold">Trending Now</span>
          </div>
        )}
      </div>
    </Link>
  );
};

export default CNNNewsCard;
