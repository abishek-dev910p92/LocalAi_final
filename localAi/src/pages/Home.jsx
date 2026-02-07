import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ApiError, API_BASE, apiGet } from '../utils/api';
import {
  AlertTriangle,
  PhoneCall,
  Megaphone,
  MapPin,
  MoreHorizontal,
  Eye,
  Share2,
  ArrowRight,
  CheckCircle,
  Map,
  RefreshCw,
  Clock,
  TrendingUp,
  Users,
  Activity,
  Monitor,
  Filter,
  Search,
  Heart,
  MessageCircle,
  Phone,
  Bookmark,
} from 'lucide-react';
import CNNBreakingNews from '../components/CNNBreakingNews';
import CNNCategoryNav from '../components/CNNCategoryNav';
import CNNNewsCard from '../components/CNNNewsCard';
import CNNTrendingSidebar from '../components/CNNTrendingSidebar';
import VegetablePriceDisplay from '../components/VegetablePriceDisplay';
import HomeTVHeader from '../components/HomeTVHeader';

const InstaPostGrid = ({ posts }) => {
  if (!posts.length) return null;
  return (
    <></>
    // <section
    //   className="bg-white rounded-2xl border border-gray-200 shadow-sm p-3 sm:p-4 lg:p-5 dark:bg-slate-950 dark:border-slate-700"
    //   aria-label="Incident posts"
    // >
    //   <div className="mb-3 sm:mb-4 flex items-center justify-between">
    //     <h2 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-slate-50">
    //       Latest posts
    //     </h2>
    //     <span className="text-xs sm:text-sm text-gray-500 dark:text-slate-400">
    //       Grid view
    //     </span>
    //   </div>
    //   <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
    //     {posts.map(post => (
    //       <InstaPostCard key={post.id} post={post} />
    //     ))}
    //   </div>
    // </section>
  );
};

// Infinite Scrolling Posts Component
const InfinitePosts = () => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const hasLoadedInitial = useRef(false);
  
  // Sample post data
  const generatePost = (id) => {
    const types = ['image', 'video'];
    const locations = ['Downtown', 'West Side', 'North District', 'East End', 'City Center'];
    const descriptions = [
      'Emergency response team on scene. Situation under control.',
      'Traffic incident causing delays. Use alternate routes.',
      'Weather conditions deteriorating. Stay indoors.',
      'Community safety alert. Be aware of surroundings.',
      'Utility work in progress. Temporary disruptions expected.'
    ];
    
    const type = types[Math.floor(Math.random() * types.length)];
    const location = locations[Math.floor(Math.random() * locations.length)];
    const description = descriptions[Math.floor(Math.random() * descriptions.length)];
    
    return {
      id,
      type: 'info',
      title: `Update #${id}`,
      location: location,
      description: description + ' ' + 'Additional details available as situation develops. Emergency services are monitoring the area closely.',
      time: `${Math.floor(Math.random() * 60) + 1} min ago`,
      views: Math.floor(Math.random() * 1000) + 100,
      media: {
        type: type,
        url: type === 'image' 
          ? `https://images.unsplash.com/photo-15${Math.floor(Math.random() * 9) + 1}0${Math.floor(Math.random() * 9) + 1}0${Math.floor(Math.random() * 9) + 1}0${Math.floor(Math.random() * 9) + 1}0?w=800&h=400&fit=crop`
          : 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4',
        description: `Scene from ${location.toLowerCase()}`
      }
    };
  };
  
  const loadMorePosts = useCallback(() => {
    if (loading || !hasMore) return;
    
    setLoading(true);
    setTimeout(() => {
      const newPosts = [];
      for (let i = 0; i < 3; i++) {
        newPosts.push(generatePost(posts.length + i + 1));
      }
      setPosts([...posts, ...newPosts]);
      setLoading(false);
      
      // Stop loading more after 20 posts for demo
      if (posts.length + newPosts.length >= 20) {
        setHasMore(false);
      }
    }, 1000);
  }, [loading, hasMore, posts]);
  
  // Initial load - use useEffect with proper dependency handling
  useEffect(() => {
    if (!hasLoadedInitial.current) {
      hasLoadedInitial.current = true;
      // Use setTimeout to avoid synchronous setState in effect
      setTimeout(() => {
        loadMorePosts();
      }, 0);
    }
  }, [loadMorePosts]);
  
  // Scroll handler - separate effect
  useEffect(() => {
    const handleScroll = () => {
      if (window.innerHeight + document.documentElement.scrollTop >= document.documentElement.offsetHeight - 1000) {
        loadMorePosts();
      }
    };
    
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [loadMorePosts]);
  //fetching the posts from the backend
  return (
    <div className="space-y-3">
      {posts.map((post) => (
        <AlertCard key={post.id} alert={post} />
      ))}
      
      {loading && (
        <div className="flex justify-center py-4">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-500"></div>
        </div>
      )}
      
      {!hasMore && (
        <div className="text-center py-4 text-gray-500 text-sm font-medium">
          You've reached the end of the LocalAI feed
        </div>
      )}
    </div>
  );
};

// Smart Minimal Alert Card Component (Preserved from original)
const AlertCard = ({ alert }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [liked, setLiked] = useState(false);
  const [likes, setLikes] = useState(alert.views || 0);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const videoRef = useRef(null);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  


  const getIconColor = (type) => {
    switch (type) {
      case 'emergency': return 'text-red-600';
      case 'warning': return 'text-orange-600';
      case 'info': return 'text-blue-600';
      default: return 'text-gray-600';
    }
  };

  const handleLike = () => {
    setLiked(!liked);
    setLikes(liked ? likes - 1 : likes + 1);
  };

  const handleAddComment = () => {
    if (newComment.trim()) {
      setComments([...comments, {
        id: Date.now(),
        text: newComment,
        time: 'just now',
        author: 'You'
      }]);
      setNewComment('');
    }
  };

  // Video autoplay functionality
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            video.play().then(() => setIsVideoPlaying(true)).catch(() => {});
          } else {
            video.pause();
            setIsVideoPlaying(false);
          }
        });
      },
      { threshold: 0.7 }
    );

    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  const isLongContent = alert.description.length > 120;

  return (
    <div className="card mb-4 hover:shadow-lg transition-all duration-300 overflow-hidden">
      {/* Header - Modern LocalAI Style */}
      <div className="flex items-center justify-between p-4 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-primary-600 rounded-full flex items-center justify-center">
            <AlertTriangle size={16} className="text-white" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 text-sm">{alert.title}</h3>
            <p className="text-xs text-gray-500 flex items-center gap-1">
              <MapPin size={10} />
              {alert.location}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getIconColor(alert.type)} bg-primary-50`}>
            {alert.type.toUpperCase()}
          </span>
          <button className="text-gray-400 hover:text-gray-600 transition-colors">
            <MoreHorizontal size={16} />
          </button>
        </div>
      </div>
      
      {/* Content */}
      <div className="px-4 py-3">
        <p className={`text-sm text-gray-800 leading-normal ${!isExpanded && isLongContent ? 'line-clamp-3' : ''}`}>
          {alert.description}
        </p>
        {isLongContent && (
          <button 
            onClick={() => setIsExpanded(!isExpanded)}
            className="btn btn-link btn-sm mt-2"
          >
            {isExpanded ? 'Show less' : 'Read more'}
          </button>
        )}
      </div>
      
      {/* Media Content - Instagram style */}
      {alert.media && (
        <div className="relative">
          {alert.media.type === 'image' ? (
            <img src={alert.media.url} alt={alert.title} className="w-full max-h-[500px] object-cover" />
          ) : (
            <div className="relative bg-black">
              <video 
                ref={videoRef}
                src={alert.media.url} 
                className="w-full max-h-[500px] object-cover"
                muted
                loop
                playsInline
                onPlay={() => setIsVideoPlaying(true)}
                onPause={() => setIsVideoPlaying(false)}
              />
              {!isVideoPlaying && (
                <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-30">
                  <div className="w-12 h-12 bg-white bg-opacity-80 rounded-full flex items-center justify-center">
                    <Play size={20} className="text-gray-800 ml-1" />
                  </div>
                </div>
              )}
            </div>
          )}
          {alert.media.description && (
            <div className="px-4 py-2">
              <p className="text-sm text-gray-700 font-medium">{alert.media.description}</p>
            </div>
          )}
        </div>
      )}
      
      {/* Action Buttons - Instagram style */}
      <div className="px-4 py-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-4">
            <button 
              onClick={handleLike}
              className="btn btn-ghost btn-sm"
            >
              <Heart size={24} className={liked ? 'fill-red-500 text-red-500' : 'text-gray-700'} />
            </button>
            <button 
              onClick={() => setShowComments(!showComments)}
              className="btn btn-ghost btn-sm"
            >
              <MessageCircle size={24} className="text-gray-700" />
            </button>
            <button className="btn btn-ghost btn-sm">
              <Share2 size={24} className="text-gray-700" />
            </button>
          </div>
          <div className="flex items-center gap-4 text-xs text-gray-500">
            <span className="flex items-center gap-1">
              <Clock size={12} />
              {alert.time}
            </span>
          </div>
        </div>
        <div className="text-sm font-semibold text-gray-900 mb-1">
          {likes} likes
        </div>
      </div>
      
      {/* Comments Section - Instagram style */}
      {showComments && (
        <div className="px-4 pb-4">
          <div className="space-y-2 mb-3">
            {comments.map(comment => (
              <div key={comment.id} className="text-sm">
                <span className="font-semibold text-gray-900 mr-2">{comment.author}</span>
                <span className="text-gray-800">{comment.text}</span>
                <div className="text-xs text-gray-500 mt-1">{comment.time}</div>
              </div>
            ))}
          </div>
          <div className="flex gap-2 items-center">
            <input
              type="text"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Add a comment..."
              className="form-input flex-1 text-sm px-3 py-2 border-0 focus:outline-none focus:ring-0 bg-transparent placeholder-gray-500 text-gray-800"
              onKeyPress={(e) => e.key === 'Enter' && handleAddComment()}
            />
            <button
              onClick={handleAddComment}
              className="btn btn-primary btn-sm"
            >
              Post
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// Sample news data for CNN-style layout
// const sampleNews = [
//   {
//     id: 1,
//     title: "Severe Thunderstorm Warning Issued for Multiple States",
//     description: "Emergency officials are urging residents to take immediate shelter as a powerful storm system moves through the region, bringing damaging winds and potential flooding.",
//     category: "Weather",
//     time: "15 min ago",
//     location: "Washington, DC",
//     source: "CNN Weather",
//     trending: true,
//     video: false
//   },
//   {
//     id: 2,
//     title: "Emergency Response Teams Deployed to Disaster Zone",
//     description: "Multiple agencies are coordinating relief efforts as communities work to recover from the devastating impact of natural disasters.",
//     category: "Breaking News",
//     time: "30 min ago",
//     location: "New York, NY",
//     source: "CNN Staff",
//     trending: true,
//     video: true
//   },
//   {
//     id: 3,
//     title: "Power Outages Affect Thousands Across Region",
//     description: "Utility companies are working around the clock to restore service as severe weather continues to impact electrical infrastructure.",
//     category: "Business",
//     time: "1 hour ago",
//     location: "Atlanta, GA",
//     source: "CNN Business",
//     trending: false,
//     video: false
//   },
//   {
//     id: 4,
//     title: "Traffic Chaos as Major Highway Closed",
//     description: "Transportation officials have closed portions of Interstate 95 due to severe flooding, causing significant delays for commuters.",
//     category: "Traffic",
//     time: "2 hours ago",
//     location: "Miami, FL",
//     source: "CNN Traffic",
//     trending: false,
//     video: false
//   },
//   {
//     id: 5,
//     title: "Community Shelters Open for Displaced Residents",
//     description: "Local organizations are providing emergency shelter and supplies to families affected by the recent storms.",
//     category: "Community",
//     time: "3 hours ago",
//     location: "Houston, TX",
//     source: "CNN Community",
//     trending: false,
//     video: false
//   }
// ];

const YOUTUBE_ALLOWED_HOSTS = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'];

function extractYouTubeVideoId(rawUrl) {
  if (!rawUrl) return null;
  const trimmed = String(rawUrl).trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  let url;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase();
  if (!YOUTUBE_ALLOWED_HOSTS.includes(host) && !host.endsWith('.youtube.com')) {
    return null;
  }
  if (host === 'youtu.be') {
    const id = url.pathname.replace(/^\/+/, '');
    return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
  }
  if (url.pathname.startsWith('/watch') || url.pathname === '/') {
    const id = url.searchParams.get('v') || '';
    return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
  }
  if (url.pathname.startsWith('/embed/') || url.pathname.startsWith('/live/')) {
    const parts = url.pathname.split('/');
    const last = parts[parts.length - 1] || '';
    return /^[a-zA-Z0-9_-]{11}$/.test(last) ? last : null;
  }
  return null;
}

const YouTubeEmbed = ({ url, autoPlay = true, title = 'YouTube video' }) => {
  const [loadStatus, setLoadStatus] = useState('idle');
  const [loadError, setLoadError] = useState('');

  const normalizedUrl = typeof url === 'string' ? url.trim() : '';
  const hasUrl = Boolean(normalizedUrl);
  const videoId = extractYouTubeVideoId(normalizedUrl);

  if (!hasUrl) {
    return (
      <div className="relative w-full overflow-hidden rounded-2xl bg-black aspect-video flex items-center justify-center">
        <p className="text-xs sm:text-sm text-gray-200">No live video configured.</p>
      </div>
    );
  }

  if (!videoId) {
    return (
      <div className="relative w-full overflow-hidden rounded-2xl bg-black aspect-video flex items-center justify-center">
        <p className="text-xs sm:text-sm text-red-200">Invalid YouTube URL.</p>
      </div>
    );
  }

  const params = new URLSearchParams({
    autoplay: autoPlay ? '1' : '0',
    mute: autoPlay ? '1' : '0',
    controls: '1',
    rel: '0',
    playsinline: '1',
    modestbranding: '1'
  });

  const embedSrc = `https://www.youtube.com/embed/${videoId}?${params.toString()}`;

  const showSpinner = loadStatus === 'idle';

  return (
    <div className="relative w-full overflow-hidden rounded-2xl bg-black aspect-video">
      {showSpinner && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="h-8 w-8 rounded-full border-2 border-white/40 border-t-transparent animate-spin" />
        </div>
      )}
      <iframe
        src={embedSrc}
        title={title}
        className="absolute inset-0 h-full w-full border-0"
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        loading="lazy"
        onLoad={() => {
          setLoadStatus('ready');
          setLoadError('');
        }}
        onError={() => {
          setLoadStatus('error');
          setLoadError('Video playback is unavailable right now.');
        }}
      />
      {loadStatus === 'error' && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/70">
          <p className="text-xs sm:text-sm text-red-200">
            {loadError || 'Video playback is unavailable right now.'}
          </p>
        </div>
      )}
      {autoPlay && (
        <div className="absolute bottom-2 left-2 rounded bg-black/60 px-2 py-1">
          <span className="text-[10px] sm:text-xs text-gray-100">
            Autoplay is muted. Tap to enable sound in player controls.
          </span>
        </div>
      )}
    </div>
  );
};

const LiveVideoStream = () => {
  const videoId = 'CS0zceljQxA'; 
  return (
    <YouTubeEmbed url={videoId} autoPlay title="LocalAI live news stream" />
  );
};

const cleanPath = (value) => {
  if (!value) return null;
  const cleaned = String(value)
    .trim()
    .replace(/^`+|`+$/g, '')
    .replace(/^"+|"+$/g, '')
    .replace(/^'+|'+$/g, '')
    .trim();
  return cleaned.replace(/^HTTPS:\/\//, 'https://').replace(/^HTTP:\/\//, 'http://');
};

const resolveMediaUrl = (raw) => {
  if (!raw) return null;
  const cleaned = String(raw)
    .trim()
    .replace(/^`+|`+$/g, '')
    .replace(/^"+|"+$/g, '')
    .replace(/^'+|'+$/g, '')
    .trim();
  if (!cleaned) return null;
  const normalized = cleaned
    .replace(/^HTTPS:\/\//, 'https://')
    .replace(/^HTTP:\/\//, 'http://')
    .replace(/\\/g, '/')
    .replace(/^\/+/, '');
  if (normalized.startsWith('http://') || normalized.startsWith('https://')) return normalized;
  if (normalized.startsWith('uploads/')) return `${API_BASE}/${normalized}`;
  return null;
};

const Home = () => {
  const [localNews, setLocalNews] = useState([]);
  const [selectedNewsTab, setSelectedNewsTab] = useState('district');

  useEffect(() => {
    let cancelled = false;
    async function fetchLocalNews() {
      try {
        const data = await apiGet('/api/incidents');
        const items = Array.isArray(data?.items)
          ? data.items
          : Array.isArray(data)
          ? data
          : Array.isArray(data?.data)
          ? data.data
          : [];
        const mapped = items.map((item) => {
          const coverImage = cleanPath(item.cover_image_path);
          const videoPath = cleanPath(item.video_path);
          const resolvedImage = resolveMediaUrl(coverImage);
          const resolvedVideo = resolveMediaUrl(videoPath);
          const proxyImage = coverImage
            ? `/api/incidents/${encodeURIComponent(String(item.id))}/image`
            : null;
          const categoryName =
            (item.category && item.category.name) ||
            (item.category_id === 1 ? 'Community' : 'Local');
          const locationText = item.location
            ? [item.location.city, item.location.area].filter(Boolean).join(', ')
            : item.location_id
            ? `Location ${item.location_id}`
            : '';

          return {
            id: item.id,
            incidentId: item.id,
            postType: 'incident',
            title: item.title,
            description: item.description,
            category: categoryName,
            time: item.created_at ? new Date(item.created_at).toLocaleString() : '',
            createdAtMs: item.created_at ? new Date(item.created_at).getTime() : 0,
            location: locationText,
            author: item.author_name || null,
            author_email: item.author_email || null,
            source: 'LocalAI',
            trending: false,
            status: item.status || null,
            is_live: Boolean(item.is_live),
            updated_at: item.updated_at || null,
            video: Boolean(videoPath),
            image:
              resolvedImage ||
              proxyImage ||
              'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&h=250&fit=crop',
            video_path: resolvedVideo || videoPath || null,
            incedent_file: cleanPath(item.incedent_file),
          };
        });
        if (!cancelled) {
          setLocalNews(mapped);
        }
      } catch (error) {
        if (!cancelled) {
          if (!(error instanceof ApiError)) {
            console.error('Error fetching local news:', error);
          }
          setLocalNews([]);
        }
      }
    }
    fetchLocalNews();
    return () => {
      cancelled = true;
    };
  }, []);


 


  const bulletinSchedule = [
    { id: '10am', time: '10:00 AM Bulletin', duration: '15 min' },
    { id: '11am', time: '11:00 AM Bulletin', duration: '15 min' },
    { id: '12pm', time: '12:00 PM Bulletin', duration: '15 min' }
  ];

  const tabs = [
    { id: 'district', label: 'Local News' },
    { id: 'local', label: 'District News' },
    { id: 'state', label: 'State News' },
    { id: 'national', label: 'National News' }
  ];

  const sortedNews = [...localNews].sort(
    (a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)
  );
  const headlineItems = sortedNews.slice(0, 5);
  const filteredNews = sortedNews;
  const hourlyBulletinItems = filteredNews;
  const additionalNews = filteredNews.slice(4);
  const instaPosts = filteredNews.slice(0, 9).map((article, index) => {
    const media = [];
    if (article.image) {
      media.push({
        type: 'image',
        src: article.image,
        alt: article.title,
      });
    }
    if (article.video_path) {
      media.push({
        type: 'video',
        src: article.video_path,
        alt: article.title,
      });
    }
    if (!media.length) {
      media.push({
        type: 'image',
        src:
          'https://images.unsplash.com/photo-1611273426858-450d8e0c77bf?w=500&h=500&fit=crop',
        alt: article.title,
      });
    }
    return {
      id: `${article.id}-insta-${index}`,
      username: article.author || 'Citizen Reporter',
      isVerified: article.source === 'LocalAI',
      timestamp: article.time || 'Just now',
      description: article.description,
      media,
      initialLikes: article.views || 0,
      commentCount: article.commentCount || 0,
    };
  });

  return (
    <>
      
      <main className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
        <div className="max-w-7xl mx-auto px-2 sm:px-4 py-4 sm:py-6">
          <HomeTVHeader />

          <section
            className="grid grid-cols-1 lg:grid-cols-[minmax(0,2.4fr)_minmax(0,1.6fr)] gap-4 sm:gap-6 mb-4 sm:mb-6 lg:mb-8"
            aria-label="Live TV and breaking news"
          >
            <div className="order-1">
              <LiveVideoStream />
              <p className="mt-1 text-xs sm:text-sm text-gray-700">
                Now streaming: Local news bulletin
              </p>
            </div>
            <aside
              className="order-2 bg-white rounded-2xl border border-gray-200 shadow-sm flex flex-col"
              aria-label="Breaking news headlines"
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 text-white rounded-t-2xl" style={{ backgroundColor: '#0d467b' }}>
                <div className="flex items-center gap-2">
                  <span className="inline-block h-2 w-2 rounded-full bg-red-500" aria-hidden="true" />
                  <h2 className="text-sm sm:text-base font-semibold uppercase tracking-wide">
                    Breaking news headlines
                  </h2>
                </div>
                <TrendingUp className="w-4 h-4 text-primary-300" aria-hidden="true" />
              </div>
              <div className="flex-1 overflow-hidden">
                <ul
                  className="max-h-64 sm:max-h-80 overflow-y-auto divide-y divide-gray-100"
                  aria-live="polite"
                >
                  {headlineItems.length === 0 ? (
                    <li className="px-4 py-4 text-sm text-gray-500">
                      Breaking news headlines will appear here as incidents are reported.
                    </li>
                  ) : (
                    headlineItems.map((item) => (
                      <li
                        key={item.id}
                        className="px-4 py-3 hover:bg-gray-50 focus-within:bg-gray-50"
                      >
                        <button
                          type="button"
                          className="block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 rounded-md"
                        >
                          <p className="text-sm font-semibold text-gray-900 line-clamp-2">
                            {item.title}
                          </p>
                          <p className="mt-1 text-xs text-gray-600 line-clamp-2">
                            {item.description}
                          </p>
                          <div className="mt-1 flex items-center justify-between text-[11px] text-gray-500">
                            <span>{item.time}</span>
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              <span className="truncate max-w-[120px] sm:max-w-[160px]">
                                {item.location || 'Local area'}
                              </span>
                            </span>
                          </div>
                        </button>
                      </li>
                    ))
                  )}
                </ul>
              </div>
            </aside>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 sm:gap-6">
            <section className="lg:col-span-3 space-y-4 sm:space-y-6 lg:space-y-8">
              <section
                className="bg-white rounded-2xl border border-gray-200 shadow-sm p-3 sm:p-4 lg:p-5"
                aria-label="15 minute news bulletins"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3 sm:mb-4">
                  <p className="text-xs sm:text-sm font-semibold uppercase tracking-wide text-secondary-700">
                    Live Stream
                  </p>
                  <p className="text-xs sm:text-sm font-semibold uppercase tracking-wide text-secondary-700">
                    15 min news bulletins
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {bulletinSchedule.map((slot) => (
                    <div
                      key={slot.id}
                      className="rounded-lg border border-gray-200 bg-secondary-50 px-3 py-3 text-center shadow-sm"
                    >
                      <div className="text-xs font-semibold uppercase tracking-wide text-secondary-600">
                        {slot.time}
                      </div>
                      <div className="mt-1 text-xs text-gray-600">{slot.duration}</div>
                    </div>
                  ))}
                </div>
              </section>

              <nav aria-label="News category tabs">
                <div className="flex flex-wrap border-b border-gray-200">
                  {tabs.map((tab) => {
                    const isActive = selectedNewsTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setSelectedNewsTab(tab.id)}
                        className={`px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium tracking-wide uppercase border-b-2 -mb-px ${
                          isActive
                            ? 'border-primary-500 text-primary-700 bg-white'
                            : 'border-transparent text-secondary-600 hover:text-secondary-800 hover:bg-secondary-50'
                        } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </nav>

              <section
                className="bg-white rounded-2xl border border-gray-200 shadow-sm p-3 sm:p-4 lg:p-5"
                aria-label="Hourly bulletin cards"
              >
                <div className="p-4 bg-gray-50 rounded-xl">
                  <div className="flex items-center justify-between gap-4 mb-3 sm:mb-4">
                    <div>
                      <h2 className="text-lg sm:text-xl font-bold text-gray-900">
                        Hourly bulletin
                      </h2>
                      <p className="text-xs sm:text-sm text-gray-600">
                        Latest clips from citizen reporters and the LocalAI newsroom.
                      </p>
                    </div>
                    <span className="inline-flex items-center rounded-full bg-green-50 px-3 py-1 text-[11px] sm:text-xs font-medium text-green-800">
                      Citizen reporter credit
                    </span>
                  </div>
                  <div className="overflow-x-auto scrollbar-hide">
                    <div className="flex gap-3 sm:gap-4 min-w-max">
                      {hourlyBulletinItems.map((article, index) => (
                        <div key={article.id} className="flex-shrink-0 w-64 sm:w-72">
                          <CNNNewsCard
                            article={article}
                            preloadPriority={index < 2}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </section>

              {filteredNews.length > 0 && (
                <section
                  className="bg-white rounded-2xl border border-gray-200 shadow-sm p-3 sm:p-4 lg:p-5"
                  aria-label="Top stories feed"
                >
                  <div className="flex items-center justify-between mb-3 sm:mb-4">
                    <h2 className="text-lg sm:text-xl font-bold text-gray-900">
                      Top local stories
                    </h2>
                    <span className="text-xs sm:text-sm text-gray-500">
                      {filteredNews.length} updates
                    </span>
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1.3fr)] gap-4 sm:gap-6">
                    {filteredNews[0] && (
                      <Link
                        to={`/incidents/${encodeURIComponent(
                          String(filteredNews[0].incidentId || filteredNews[0].id)
                        )}`}
                        className="group rounded-2xl border border-gray-200 overflow-hidden bg-white hover:shadow-lg transition-shadow"
                        aria-label={filteredNews[0].title}
                      >
                        <div className="relative w-full overflow-hidden aspect-[16/9]">
                          <img
                            src={
                              filteredNews[0].image ||
                              'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&h=450&fit=crop'
                            }
                            alt={filteredNews[0].title}
                            className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                            loading="lazy"
                          />
                        </div>
                        <div className="p-3 sm:p-4">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs font-semibold uppercase tracking-wide text-red-600">
                              {filteredNews[0].category || 'Local News'}
                            </span>
                            <span className="text-[11px] text-gray-500 flex items-center gap-1">
                              <Clock size={12} />
                              {filteredNews[0].time || ''}
                            </span>
                          </div>
                          <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-1 sm:mb-2 line-clamp-2">
                            {filteredNews[0].title}
                          </h3>
                          <p className="text-xs sm:text-sm text-gray-600 line-clamp-3">
                            {filteredNews[0].description}
                          </p>
                          <div className="mt-2 flex items-center gap-2 text-[11px] text-gray-500">
                            <span className="flex items-center gap-1">
                              <MapPin size={12} />
                              <span className="truncate max-w-[160px] sm:max-w-[220px]">
                                {filteredNews[0].location || 'Local area'}
                              </span>
                            </span>
                            {filteredNews[0].author && (
                              <span className="truncate max-w-[120px] sm:max-w-[160px]">
                                {filteredNews[0].author}
                              </span>
                            )}
                          </div>
                        </div>
                      </Link>
                    )}
                    <div className="space-y-3 sm:space-y-4">
                      {filteredNews.slice(1, 7).map((article) => (
                        <Link
                          key={article.id}
                          to={`/incidents/${encodeURIComponent(
                            String(article.incidentId || article.id)
                          )}`}
                          className="group flex gap-3 sm:gap-4 rounded-xl border border-gray-200 bg-white overflow-hidden hover:shadow-md transition-shadow"
                          aria-label={article.title}
                        >
                          <div className="relative flex-shrink-0 w-28 h-20 sm:w-32 sm:h-24 overflow-hidden">
                            <img
                              src={
                                article.image ||
                                'https://images.unsplash.com/photo-1611273426858-450d8e0c77bf?w=400&h=250&fit=crop'
                              }
                              alt={article.title}
                              className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                              loading="lazy"
                            />
                          </div>
                          <div className="flex-1 py-2 pr-3 sm:py-2.5 sm:pr-4">
                            <div className="flex items-center justify-between mb-0.5">
                              <span className="text-[10px] font-semibold uppercase tracking-wide text-red-600">
                                {article.category || 'Local News'}
                              </span>
                              <span className="text-[10px] text-gray-500">
                                {article.time || ''}
                              </span>
                            </div>
                            <h3 className="text-sm font-semibold text-gray-900 mb-0.5 line-clamp-2">
                              {article.title}
                            </h3>
                            <p className="text-[11px] text-gray-600 line-clamp-2">
                              {article.description}
                            </p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                </section>
              )}

              {instaPosts.length > 0 && <InstaPostGrid posts={instaPosts} />}

              {additionalNews.length > 0 && (
                <section
                  className="bg-white rounded-2xl border border-gray-200 shadow-sm p-3 sm:p-4 lg:p-5"
                  aria-label="More local news"
                >
                  <div className="flex items-center justify-between mb-3 sm:mb-4">
                    <h2 className="text-lg sm:text-xl font-bold text-gray-900 flex items-center gap-2">
                      <MapPin className="w-5 h-5 text-secondary-500" />
                      Local news
                    </h2>
                    <span className="text-xs sm:text-sm text-gray-500">
                      {filteredNews.length} stories
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                    {additionalNews.map((article, index) => (
                      <CNNNewsCard
                        key={article.id}
                        article={article}
                        preloadPriority={index < 3 && hourlyBulletinItems.length === 0}
                      />
                    ))}
                  </div>
                </section>
              )}

              <section
                className="bg-white rounded-2xl border border-gray-200 shadow-sm p-3 sm:p-4 lg:p-5"
                aria-label="Community and classified ads"
              >
                <div className="grid gap-3 sm:grid-cols-3">
                  <button
                    type="button"
                    className="inline-flex items-center justify-center rounded-lg border border-gray-200 bg-secondary-50 px-3 py-3 text-center text-xs sm:text-sm font-semibold text-secondary-800 hover:bg-secondary-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
                  >
                    Birthdays / Events / Wishes
                  </button>
                  <button
                    type="button"
                    className="inline-flex items-center justify-center rounded-lg border border-gray-200 bg-secondary-50 px-3 py-3 text-center text-xs sm:text-sm font-semibold text-secondary-800 hover:bg-secondary-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
                  >
                    Classifieds & Jobs
                  </button>
                  <button
                    type="button"
                    className="inline-flex items-center justify-center rounded-lg border border-gray-200 bg-secondary-50 px-3 py-3 text-center text-xs sm:text-sm font-semibold text-secondary-800 hover:bg-secondary-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
                  >
                    Local Announcements
                  </button>
                </div>
                <div className="mt-4 rounded-lg bg-yellow-100 px-3 py-3 text-center text-xs sm:text-sm font-semibold text-yellow-900">
                  Community & classified ads section (₹50–₹100 ads)
                </div>
              </section>
            </section>

            <aside className="lg:col-span-1 space-y-4" aria-label="Trending and utilities">
              <CNNTrendingSidebar />
              <VegetablePriceDisplay maxWidth="100%" className="mt-4" />
            </aside>
          </div>
        </div>
      </main>
    </>
  );
};

export default Home;
