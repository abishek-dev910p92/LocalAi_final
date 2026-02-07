// IMPORTANT: Do not add comments unless asked
import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { MapPin, Clock, Share2, MessageCircle, Heart } from 'lucide-react';
import { getPostBySlug, getRelatedPosts, getCategoryBySlug } from '../data/posts';
import { ApiError, API_BASE, apiDelete, apiGet, apiPost, apiPut } from '../utils/api';
import { AuthContext } from '../auth/AuthContext';

// Parse address function for location display
const parseAddress = (addressData) => {
  if (!addressData) return 'Unknown Location';
  
  const { address } = addressData;
  const parts = [];

  if (address?.neighbourhood) parts.push(address.neighbourhood);
  else if (address?.suburb) parts.push(address.suburb);
  else if (address?.quarter) parts.push(address.quarter);

  if (address?.road) parts.push(address.road);

  if (address?.city) parts.push(address.city);
  else if (address?.town) parts.push(address.town);
  else if (address?.village) parts.push(address.village);

  if (address?.postcode) parts.push(`PIN: ${address.postcode}`);

  return parts.join(', ') || addressData.display_name || 'Unknown Location';
};

const incidentCache = new Map();

const IncidentVideoPlayer = ({ src, title, captionsSrc, poster }) => {
  const videoRef = useRef(null);
  const [pageLoaded, setPageLoaded] = useState(
    typeof document !== 'undefined' ? document.readyState === 'complete' : false
  );
  const [isReady, setIsReady] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasError, setHasError] = useState(false);

  const isYoutube = useMemo(() => {
    if (!src) return false;
    const value = String(src);
    if (!value) return false;
    return /youtube\.com\/watch\?v=|youtu\.be\//i.test(value);
  }, [src]);

  const youtubeEmbedSrc = useMemo(() => {
    if (!isYoutube) return null;
    const raw = String(src || '');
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
  }, [src, isYoutube]);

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
    if (isYoutube) return;
    const video = videoRef.current;
    if (!video || !pageLoaded || hasError || !src) return;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          setIsPlaying(true);
        })
        .catch(() => {});
    }
  }, [pageLoaded, hasError, src, isYoutube]);

  const togglePlay = () => {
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
  };

  const handleKeyDown = (e) => {
    if (e.key === ' ' || e.key === 'Spacebar' || e.key === 'Enter') {
      e.preventDefault();
      togglePlay();
    }
  };

  return (
    <div
      className="relative w-full rounded border border-gray-200 bg-black overflow-hidden"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label={title || 'Incident video'}
    >
      {!hasError ? (
        isYoutube && youtubeEmbedSrc ? (
          isPlaying ? (
            <div className="relative w-full" style={{ paddingTop: '56.25%' }}>
              <iframe
                src={youtubeEmbedSrc}
                title={title || 'Incident video'}
                className="absolute inset-0 w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                sandbox="allow-scripts allow-same-origin allow-presentation"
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
              {poster ? (
                <img
                  src={poster}
                  alt={title || ''}
                  className="w-full h-48 sm:h-56 lg:h-64 object-cover"
                />
              ) : (
                <div className="w-full h-48 sm:h-56 lg:h-64 bg-black" />
              )}
              <div className="absolute inset-0 flex items-center justify-center bg-black/25">
                <div className="w-12 h-12 bg-white/90 rounded-full flex items-center justify-center">
                  <span className="text-xs font-semibold text-gray-900">Play</span>
                </div>
              </div>
            </button>
          )
        ) : (
          <>
            <video
              ref={videoRef}
              src={src}
              className="w-full h-48 sm:h-56 lg:h-64 object-cover"
              controls
              playsInline
              muted
              preload="metadata"
              poster={poster || undefined}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                togglePlay();
              }}
              onTouchStart={(e) => {
                e.preventDefault();
                e.stopPropagation();
                togglePlay();
              }}
              onWaiting={() => setIsBuffering(true)}
              onPlaying={() => {
                setIsReady(true);
                setIsBuffering(false);
                setIsPlaying(true);
              }}
              onCanPlay={() => {
                setIsReady(true);
                setIsBuffering(false);
              }}
              onLoadedData={() => {
                setIsReady(true);
              }}
              onPause={() => setIsPlaying(false)}
              onError={() => {
                setHasError(true);
                setIsBuffering(false);
              }}
            >
              {captionsSrc ? (
                <track
                  kind="captions"
                  src={captionsSrc}
                  srcLang="en"
                  label="English captions"
                  default
                />
              ) : null}
            </video>
            {(!isReady || isBuffering) && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                <div className="h-6 w-6 border-b-2 border-white rounded-full animate-spin" />
              </div>
            )}
            {!isPlaying && !hasError && isReady && !isBuffering && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                <div className="w-12 h-12 bg-white/80 rounded-full flex items-center justify-center">
                  <span className="text-xs font-semibold text-gray-900">Play</span>
                </div>
              </div>
            )}
          </>
        )
      ) : (
        <div className="flex items-center justify-center p-4">
          <span className="text-xs text-gray-300">Video failed to load</span>
        </div>
      )}
    </div>
  );
};

const PostDetail = () => {
  const { category, slug, id } = useParams();
  const navigate = useNavigate();
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [commentError, setCommentError] = useState(null);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsPage, setCommentsPage] = useState(1);
  const [commentsTotalPages, setCommentsTotalPages] = useState(1);
  const [commentsExpanded, setCommentsExpanded] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingCommentText, setEditingCommentText] = useState('');
  const [shareStatus, setShareStatus] = useState(null);
  const [likeCount, setLikeCount] = useState(0);
  const [userHasLiked, setUserHasLiked] = useState(false);
  const [likeLoading, setLikeLoading] = useState(false);
  const [likeError, setLikeError] = useState(null);

  const auth = useContext(AuthContext);
  const isAuthenticated = !!auth?.isAuthenticated;
  const currentUserId = auth?.user?.id || null;
  const likeSyncTimeoutRef = useRef(null);

  const isBackendIncident = category === 'incidents' || !!id;
  const post = useMemo(() => (isBackendIncident ? null : getPostBySlug(category, slug)), [category, slug, isBackendIncident]);
  const categoryData = useMemo(() => (isBackendIncident ? { name: 'Incident' } : getCategoryBySlug(category)), [category, isBackendIncident]);
  const [incident, setIncident] = useState(null);
  const [incidentMedia, setIncidentMedia] = useState([]);
  const [incidentLoading, setIncidentLoading] = useState(false);
  const [incidentError, setIncidentError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [heroShowVideo, setHeroShowVideo] = useState(false);

  const targetIncidentId = useMemo(() => {
    const v = id || slug;
    return v ? String(v) : null;
  }, [id, slug]);

  const resolveMediaUrl = useMemo(() => {
    return (raw) => {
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
      return `${API_BASE}/${normalized}`;
    };
  }, []);

  const loadIncidentComments = useCallback(
    async (pageToLoad = 1) => {
      if (!isBackendIncident || !targetIncidentId) return;
      setCommentsLoading(true);
      setCommentError(null);
      const limit = 10;
      try {
        const data = await apiGet(
          `/api/incidents/${encodeURIComponent(targetIncidentId)}/comments?page=${encodeURIComponent(
            pageToLoad
          )}&limit=${encodeURIComponent(limit)}`
        );
        const items = Array.isArray(data) ? data : data.items;
        setComments(Array.isArray(items) ? items : []);
        if (typeof data.page === 'number') {
          setCommentsPage(data.page);
        } else {
          setCommentsPage(pageToLoad);
        }
        if (typeof data.totalPages === 'number' && data.totalPages > 0) {
          setCommentsTotalPages(data.totalPages);
        } else {
          setCommentsTotalPages(1);
        }
      } catch (err) {
        setComments([]);
        const message =
          err instanceof ApiError
            ? err.message
            : err?.message
            ? String(err.message)
            : 'Failed to load comments';
        setCommentError(message);
      } finally {
        setCommentsLoading(false);
      }
    },
    [isBackendIncident, targetIncidentId]
  );

  const syncIncidentLikes = useCallback(async () => {
    if (!isBackendIncident || !targetIncidentId || !isAuthenticated) return;
    setLikeLoading(true);
    setLikeError(null);
    try {
      const data = await apiGet(
        `/api/incidents/${encodeURIComponent(targetIncidentId)}/reactions?type=like`
      );
      if (typeof data.count === 'number') {
        setLikeCount(data.count);
      }
      if (typeof data.userHasReacted === 'boolean') {
        setUserHasLiked(data.userHasReacted);
      }
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : err?.message
          ? String(err.message)
          : 'Failed to load likes';
      setLikeError(message);
    } finally {
      setLikeLoading(false);
    }
  }, [isBackendIncident, targetIncidentId, isAuthenticated]);

  useEffect(() => {
    if (!post) {
      if (!isBackendIncident) {
        navigate('/404', { replace: true });
        return;
      }
    }
    const titleText = isBackendIncident ? (incident?.title || 'Incident') : post.title;
    const desc = isBackendIncident ? (incident?.description || 'LocalAI Incident') : (post.excerpt || post.content?.[0] || 'LocalAI Post');
    document.title = `${titleText} | LocalAI`;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute('content', desc);
    } else {
      const m = document.createElement('meta');
      m.setAttribute('name', 'description');
      m.setAttribute('content', desc);
      document.head.appendChild(m);
    }
    const ogTitle = document.querySelector('meta[property="og:title"]') || document.createElement('meta');
    ogTitle.setAttribute('property', 'og:title');
    ogTitle.setAttribute('content', titleText);
    document.head.appendChild(ogTitle);
    const ogDesc = document.querySelector('meta[property="og:description"]') || document.createElement('meta');
    ogDesc.setAttribute('property', 'og:description');
    ogDesc.setAttribute('content', desc);
    document.head.appendChild(ogDesc);
    const ogImage = document.querySelector('meta[property="og:image"]') || document.createElement('meta');
    ogImage.setAttribute('property', 'og:image');
    ogImage.setAttribute('content', isBackendIncident ? (resolveMediaUrl(incident?.cover_image_path) || '') : post.featuredImage);
    document.head.appendChild(ogImage);
    const ogUrl = document.querySelector('meta[property="og:url"]') || document.createElement('meta');
    ogUrl.setAttribute('property', 'og:url');
    ogUrl.setAttribute('content', window.location.href);
    document.head.appendChild(ogUrl);
  }, [post, incident, isBackendIncident, navigate, resolveMediaUrl]);

  useEffect(() => {
    if (isBackendIncident) {
      if (!targetIncidentId) return;
      let cancelled = false;
      setIncidentLoading(true);
      setIncidentError(null);
      const cached = reloadKey === 0 ? incidentCache.get(targetIncidentId) : null;
      if (cached) {
        setIncident(cached.incident);
        setIncidentMedia(cached.media);
        setIncidentLoading(false);
        setIncidentError(null);
        return () => {
          cancelled = true;
        };
      }
      Promise.all([
        apiGet(`/api/incidents/${encodeURIComponent(targetIncidentId)}`),
        apiGet(`/api/incidents/${encodeURIComponent(targetIncidentId)}/media`).catch(() => ({ items: [] }))
      ])
        .then(([incidentData, mediaData]) => {
          if (cancelled) return;
          const items = Array.isArray(mediaData) ? mediaData : mediaData?.items;
          const normalizedMedia = Array.isArray(items) ? items : [];
          setIncident(incidentData);
          setIncidentMedia(normalizedMedia);
          incidentCache.set(targetIncidentId, { incident: incidentData, media: normalizedMedia });
        })
        .catch((err) => {
          if (cancelled) return;
          const message =
            err instanceof ApiError
              ? err.message
              : (err?.message ? String(err.message) : 'Failed to load this post');
          setIncidentError(message);
        })
        .finally(() => {
          if (cancelled) return;
          setIncidentLoading(false);
        });
      return () => {
        cancelled = true;
      };
    }
  }, [isBackendIncident, targetIncidentId, reloadKey]);

  useEffect(() => {
    if (isBackendIncident) {
      if (!targetIncidentId) return;
      loadIncidentComments(1);
      syncIncidentLikes();
    } else {
      const key = `comments:${category}:${slug}`;
      const saved = localStorage.getItem(key);
      setComments(saved ? JSON.parse(saved) : []);
      setCommentsPage(1);
      setCommentsTotalPages(1);
    }
  }, [isBackendIncident, category, slug, targetIncidentId, loadIncidentComments, syncIncidentLikes]);

  const handleAddComment = () => {
    const maxLength = 500;
    const text = newComment.trim();
    if (!text) return;
    if (text.length > maxLength) {
      setCommentError(`Comments cannot exceed ${maxLength} characters`);
      return;
    }
    setCommentError(null);
    if (isBackendIncident) {
      if (!targetIncidentId) return;
      const localId = `local-${Date.now()}`;
      const optimistic = {
        id: localId,
        text,
        created_at: new Date().toISOString(),
        author_name: auth?.user?.name || 'You',
        user_id: currentUserId,
        optimistic: true
      };
      setComments((prev) => [optimistic, ...prev]);
      setNewComment('');
      apiPost(`/api/incidents/${encodeURIComponent(targetIncidentId)}/comments`, { text })
        .then((row) => {
          setComments((prev) =>
            prev.map((c) => (c.id === localId ? row : c))
          );
          setCommentError(null);
        })
        .catch((err) => {
          setComments((prev) => prev.filter((c) => c.id !== localId));
          const message =
            err instanceof ApiError
              ? err.message
              : err?.message
              ? String(err.message)
              : 'Failed to post comment';
          setCommentError(message);
        });
    } else {
      const next = [
        ...comments,
        {
          id: Date.now(),
          text,
          createdAt: new Date().toISOString()
        }
      ];
      setComments(next);
      setNewComment('');
      const key = `comments:${category}:${slug}`;
      localStorage.setItem(key, JSON.stringify(next));
    }
  };

  const beginEditComment = (comment) => {
    setEditingCommentId(comment.id);
    setEditingCommentText(comment.text || '');
    setCommentError(null);
  };

  const cancelEditComment = () => {
    setEditingCommentId(null);
    setEditingCommentText('');
  };

  const saveEditComment = () => {
    if (!editingCommentId) return;
    const text = editingCommentText.trim();
    const maxLength = 500;
    if (!text) return;
    if (text.length > maxLength) {
      setCommentError(`Comments cannot exceed ${maxLength} characters`);
      return;
    }
    if (!isBackendIncident || !targetIncidentId) return;
    const idToUpdate = editingCommentId;
    setCommentError(null);
    const previous = comments;
    setComments((prev) =>
      prev.map((c) => (c.id === idToUpdate ? { ...c, text } : c))
    );
    apiPut(
      `/api/incidents/${encodeURIComponent(
        targetIncidentId
      )}/comments/${encodeURIComponent(idToUpdate)}`,
      { text }
    )
      .then((row) => {
        setComments((prev) =>
          prev.map((c) => (c.id === idToUpdate ? row : c))
        );
        setEditingCommentId(null);
        setEditingCommentText('');
      })
      .catch((err) => {
        setComments(previous);
        const message =
          err instanceof ApiError
            ? err.message
            : err?.message
            ? String(err.message)
            : 'Failed to update comment';
        setCommentError(message);
      });
  };

  const deleteComment = (commentId) => {
    if (!isBackendIncident || !targetIncidentId) return;
    const previous = comments;
    setComments((prev) => prev.filter((c) => c.id !== commentId));
    apiDelete(
      `/api/incidents/${encodeURIComponent(
        targetIncidentId
      )}/comments/${encodeURIComponent(commentId)}`
    ).catch((err) => {
      setComments(previous);
      const message =
        err instanceof ApiError
          ? err.message
          : err?.message
          ? String(err.message)
          : 'Failed to delete comment';
      setCommentError(message);
    });
  };

  const handleToggleLike = () => {
    if (!isBackendIncident || !targetIncidentId || !isAuthenticated || likeLoading) return;
    const nextLiked = !userHasLiked;
    const nextCount = likeCount + (nextLiked ? 1 : -1);
    setUserHasLiked(nextLiked);
    setLikeCount(nextCount < 0 ? 0 : nextCount);
    setLikeError(null);
    setLikeLoading(true);
    if (likeSyncTimeoutRef.current) {
      clearTimeout(likeSyncTimeoutRef.current);
    }
    likeSyncTimeoutRef.current = setTimeout(() => {
      apiPost(
        `/api/incidents/${encodeURIComponent(targetIncidentId)}/reactions`,
        { type: 'like' }
      )
        .then((data) => {
          if (typeof data.count === 'number') {
            setLikeCount(data.count);
          }
          if (typeof data.userHasReacted === 'boolean') {
            setUserHasLiked(data.userHasReacted);
          }
          setLikeError(null);
        })
        .catch((err) => {
          const message =
            err instanceof ApiError
              ? err.message
              : err?.message
              ? String(err.message)
              : 'Failed to update like';
          setLikeError(message);
        })
        .finally(() => {
          setLikeLoading(false);
        });
    }, 250);
  };

  const handleShare = async () => {
    const shareData = {
      title: (post?.title || incident?.title) || 'LocalAI',
      text: (post?.excerpt || incident?.description) || 'Check out this post on LocalAI',
      url: window.location.href
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
        setShareStatus('Shared successfully');
      } else {
        const twitter = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareData.text)}&url=${encodeURIComponent(shareData.url)}`;
        window.open(twitter, '_blank', 'noopener,noreferrer');
        setShareStatus('Opened share dialog');
      }
    } catch {
      setShareStatus('Share canceled');
    } finally {
      setTimeout(() => setShareStatus(null), 2000);
    }
  };

  if (!isBackendIncident && (!post || !categoryData)) return null;

  const related = isBackendIncident ? [] : getRelatedPosts(post.categorySlug, post.id, 3);
  const incidentCover = isBackendIncident ? resolveMediaUrl(incident?.cover_image_path) : null;
  const incidentAudio = isBackendIncident ? resolveMediaUrl(incident?.audio_path) : null;
  const incidentVideo = isBackendIncident ? resolveMediaUrl(incident?.video_path) : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <div className="max-w-7xl mx-auto px-2 sm:px-4 py-4 sm:py-6">
        <nav className="mb-4 sm:mb-6" aria-label="Breadcrumb">
          <ol className="flex items-center text-xs sm:text-sm text-gray-600 gap-1 sm:gap-2">
            <li>
              <Link to="/" className="hover:text-blue-600">Home</Link>
            </li>
            <li className="text-gray-400">/</li>
            {!isBackendIncident ? (
              <li>
                <Link to={`/${post.categorySlug}`} className="hover:text-blue-600">{categoryData.name}</Link>
              </li>
            ) : (
              <li className="font-medium text-gray-900">Incident</li>
            )}
            <li className="text-gray-400">/</li>
            <li className="font-medium text-gray-900 truncate max-w-[50vw]">{isBackendIncident ? (incident?.title || 'Incident') : post.title}</li>
          </ol>
        </nav>

        {isBackendIncident && incidentLoading && !incident && (
          <div className="bg-white rounded-lg border border-gray-200 p-4 sm:p-6 shadow-sm mb-4 sm:mb-6">
            <div className="flex items-center gap-3">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600" aria-hidden="true"></div>
              <div role="status" className="text-sm text-gray-700">Loading post…</div>
            </div>
          </div>
        )}

        {isBackendIncident && incidentError && (
          <div className="bg-white rounded-lg border border-gray-200 p-4 sm:p-6 shadow-sm mb-4 sm:mb-6">
            <div role="alert" className="text-sm text-red-700">{incidentError}</div>
            <div className="mt-4 flex items-center gap-3">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setReloadKey((k) => k + 1)}
              >
                Retry
              </button>
              <Link to="/" className="btn btn-outline btn-sm">
                Back to Home
              </Link>
            </div>
          </div>
        )}

        {(!isBackendIncident || incident) && (
          <>
            <header className="bg-white rounded-lg border border-gray-200 p-4 sm:p-6 shadow-sm mb-4 sm:mb-6">
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900">{isBackendIncident ? incident?.title : post.title}</h1>
              <div className="mt-2 flex items-center flex-wrap gap-3 text-gray-600 text-xs sm:text-sm">
                <div className="flex items-center gap-1">
                  <Clock size={14} />
                  <span>
                    {isBackendIncident
                      ? (incident?.created_at ? new Date(incident.created_at).toLocaleString() : '—')
                      : new Date(post.publishedAt).toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <MapPin size={14} />
                  <span className="truncate">{isBackendIncident ? (incident?.location_id || '—') : post.location}</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="font-medium">{isBackendIncident ? (incident?.author_name || 'LocalAI') : post.author?.name}</span>
                </div>
                {isBackendIncident && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleToggleLike}
                      className="btn btn-ghost btn-sm flex items-center gap-1"
                      aria-pressed={userHasLiked}
                      aria-label={userHasLiked ? 'Unlike incident' : 'Like incident'}
                      disabled={!isAuthenticated || likeLoading}
                    >
                      <Heart
                        size={16}
                        className={
                          userHasLiked
                            ? 'text-red-500 fill-red-500 transition-transform duration-150'
                            : 'text-gray-500 transition-transform duration-150'
                        }
                      />
                      <span className="text-xs">
                        {likeLoading ? 'Updating…' : `${likeCount} ${likeCount === 1 ? 'like' : 'likes'}`}
                      </span>
                    </button>
                    {likeError && (
                      <span className="text-[11px] text-red-600" role="alert">
                        {likeError}
                      </span>
                    )}
                  </div>
                )}
                <button 
                  onClick={handleShare} 
                  className="btn btn-outline btn-sm flex items-center gap-1"
                  aria-label="Share post"
                >
                  <Share2 size={14} />
                  Share
                </button>
                {shareStatus && <span className="text-green-600 text-xs">{shareStatus}</span>}
              </div>
            </header>

            <article className="bg-white rounded-lg border border-gray-200 overflow-hidden shadow-sm">
              {isBackendIncident && incidentVideo ? (
                <div className="relative w-full">
                  {!heroShowVideo ? (
                    <button
                      type="button"
                      className="relative w-full"
                      onClick={() => setHeroShowVideo(true)}
                      onTouchStart={(e) => {
                        e.preventDefault();
                        setHeroShowVideo(true);
                      }}
                    >
                      <img
                        src={
                          incidentCover ||
                          'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&h=630&fit=crop'
                        }
                        alt={incident?.title || ''}
                        className="w-full h-56 sm:h-72 lg:h-96 object-cover"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/25">
                        <div className="w-16 h-16 sm:w-20 sm:h-20 bg-white/90 rounded-full flex items-center justify-center">
                          <span className="text-sm font-semibold text-gray-900">Play</span>
                        </div>
                      </div>
                    </button>
                  ) : (
                    <IncidentVideoPlayer
                      src={incidentVideo}
                      title={incident?.title || ''}
                      captionsSrc={null}
                      poster={
                        incidentCover ||
                        'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&h=630&fit=crop'
                      }
                    />
                  )}
                </div>
              ) : (
                <img
                  src={
                    isBackendIncident
                      ? incidentCover ||
                        'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&h=630&fit=crop'
                      : post.featuredImage
                  }
                  alt={isBackendIncident ? incident?.title || '' : post.title}
                  className="w-full h-56 sm:h-72 lg:h-96 object-cover"
                  loading="lazy"
                />
              )}
              <div className="p-4 sm:p-6">
                {isBackendIncident ? (
                  <>
                    <div className="text-gray-800 text-sm sm:text-base leading-relaxed mb-4">
                      {incident?.description?.split('\n\n').map((paragraph, idx) => (
                        <p key={idx} className="mb-4 last:mb-0">
                          {paragraph.split('\n').map((line, lineIdx) => (
                            <span key={lineIdx}>
                              {line}
                              {lineIdx < paragraph.split('\n').length - 1 && <br />}
                            </span>
                          ))}
                        </p>
                      )) || <p>Incident description not available</p>}
                    </div>
                    {incidentAudio && (
                      <div className="mt-4">
                        <audio controls src={incidentAudio} className="w-full" />
                      </div>
                    )}
                    {incidentMedia.length > 0 && (
                      <div className="mt-6">
                        <h2 className="text-sm sm:text-base font-bold text-gray-900 mb-3">Media</h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                          {incidentMedia.map((m) => {
                            const url = resolveMediaUrl(m.path);
                            if (!url) return null;
                            if (m.type === 'video') {
                              return (
                                <IncidentVideoPlayer
                                  key={m.id}
                                  src={url}
                                  title={incident?.title || 'Incident media'}
                                  captionsSrc={m.captions || null}
                                />
                              );
                            }
                            if (m.type === 'audio') {
                              return (
                                <audio key={m.id} controls src={url} className="w-full" />
                              );
                            }
                            return (
                              <img
                                key={m.id}
                                src={url}
                                alt={incident?.title || 'Incident media'}
                                className="w-full h-48 object-cover rounded border border-gray-200"
                                loading="lazy"
                              />
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  post.content?.map((para, idx) => (
                    <p key={idx} className="text-gray-800 text-sm sm:text-base leading-7 mb-3">{para}</p>
                  ))
                )}
              </div>
            </article>
          </>
        )}

        {!isBackendIncident && (
        <section className="mt-6 sm:mt-8">
          <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-3">Related Posts</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {related.map((rp) => (
              <Link
                key={rp.id}
                to={`/${rp.categorySlug}/${rp.slug}`}
                className="bg-white rounded-lg border border-gray-200 overflow-hidden hover:shadow-md transition-shadow"
                aria-label={`Open related post: ${rp.title}`}
              >
                <img 
                  src={rp.featuredImage} 
                  alt={rp.title} 
                  className="w-full h-36 sm:h-40 object-cover"
                  loading="lazy"
                />
                <div className="p-3 sm:p-4">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-blue-600 text-xs font-bold uppercase tracking-wide">{rp.categoryName}</span>
                    <span className="text-gray-500 text-xs">{new Date(rp.publishedAt).toLocaleDateString()}</span>
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-gray-900 line-clamp-2">{rp.title}</h3>
                </div>
              </Link>
            ))}
          </div>
        </section>
        )}

        {(!isBackendIncident || incident) && (
          <>
            <section className="mt-6 sm:mt-8">
              <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-3 flex items-center gap-2">
                <MessageCircle size={18} />
                <span>
                  Comments
                  {comments.length > 0 ? ` (${comments.length})` : ''}
                </span>
              </h2>
              <div className="bg-white rounded-lg border border-gray-200 p-4 sm:p-6">
                {isBackendIncident && (
                  <button
                    type="button"
                    className="text-xs sm:text-sm text-blue-600 hover:text-blue-700 font-medium mb-3"
                    onClick={() => setCommentsExpanded((v) => !v)}
                    aria-expanded={commentsExpanded}
                  >
                    {commentsExpanded ? 'Hide comments' : 'Show comments'}
                  </button>
                )}
                {commentError && (
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <div className="text-xs text-red-600" role="alert">
                      {commentError}
                    </div>
                    {isBackendIncident && (
                      <button
                        type="button"
                        className="btn btn-outline btn-xs"
                        onClick={() => loadIncidentComments(commentsPage)}
                        disabled={commentsLoading}
                      >
                        Retry
                      </button>
                    )}
                  </div>
                )}
                {(!isBackendIncident || commentsExpanded) && (
                  <>
                    {commentsLoading ? (
                      <div className="flex items-center gap-2 text-xs text-gray-600">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600" aria-hidden="true" />
                        <span>Loading comments…</span>
                      </div>
                    ) : comments.length === 0 ? (
                      <p className="text-gray-600 text-sm">No comments yet. Be the first to comment.</p>
                    ) : (
                      <>
                        <ul className="space-y-3">
                          {comments.map((c) => {
                            const isOwn = isBackendIncident && currentUserId && c.user_id === currentUserId;
                            const isEditing = editingCommentId === c.id;
                            return (
                              <li key={c.id} className="border-b border-gray-100 pb-2">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-0.5">
                                      {c.author_name && (
                                        <span className="text-xs font-semibold text-gray-900">
                                          {c.author_name}
                                        </span>
                                      )}
                                      <span className="text-[10px] text-gray-500">
                                        {new Date(c.created_at || c.createdAt).toLocaleString()}
                                      </span>
                                    </div>
                                    {isEditing ? (
                                      <textarea
                                        className="mt-1 w-full text-sm border border-gray-200 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-500"
                                        rows={2}
                                        value={editingCommentText}
                                        onChange={(e) => setEditingCommentText(e.target.value)}
                                      />
                                    ) : (
                                      <p className="text-sm text-gray-800">{c.text}</p>
                                    )}
                                  </div>
                                  {isOwn && (
                                    <div className="flex flex-col items-end gap-1">
                                      {isEditing ? (
                                        <>
                                          <button
                                            type="button"
                                            className="text-xs text-blue-600 hover:text-blue-700"
                                            onClick={saveEditComment}
                                          >
                                            Save
                                          </button>
                                          <button
                                            type="button"
                                            className="text-[11px] text-gray-500 hover:text-gray-700"
                                            onClick={cancelEditComment}
                                          >
                                            Cancel
                                          </button>
                                        </>
                                      ) : (
                                        <>
                                          <button
                                            type="button"
                                            className="text-xs text-blue-600 hover:text-blue-700"
                                            onClick={() => beginEditComment(c)}
                                          >
                                            Edit
                                          </button>
                                          <button
                                            type="button"
                                            className="text-[11px] text-red-600 hover:text-red-700"
                                            onClick={() => deleteComment(c.id)}
                                          >
                                            Delete
                                          </button>
                                        </>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                        {isBackendIncident && commentsTotalPages > 1 && (
                          <div className="mt-3 flex items-center justify-between text-xs text-gray-600">
                            <button
                              type="button"
                              className="btn btn-outline btn-xs"
                              disabled={commentsPage <= 1 || commentsLoading}
                              onClick={() => loadIncidentComments(commentsPage - 1)}
                            >
                              Previous
                            </button>
                            <span>
                              Page {commentsPage} of {commentsTotalPages}
                            </span>
                            <button
                              type="button"
                              className="btn btn-outline btn-xs"
                              disabled={commentsPage >= commentsTotalPages || commentsLoading}
                              onClick={() => loadIncidentComments(commentsPage + 1)}
                            >
                              Next
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </>
                )}
                <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
                  <input
                    type="text"
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Add a comment..."
                    className="form-input flex-1 text-sm px-3 py-2"
                    onKeyDown={(e) => e.key === 'Enter' && handleAddComment()}
                    aria-label="Comment input"
                  />
                  <div className="flex items-center justify-between gap-2 sm:justify-end">
                    <span className="text-[11px] text-gray-500">
                      {newComment.length}/500
                    </span>
                    <button
                      type="button"
                      onClick={handleAddComment}
                      className="btn btn-primary btn-sm"
                      disabled={!newComment.trim()}
                    >
                      Post
                    </button>
                  </div>
                </div>
              </div>
            </section>

            <div className="mt-6">
              {!isBackendIncident ? (
                <Link to={`/${post.categorySlug}`} className="btn btn-outline btn-sm">
                  Back to {categoryData.name}
                </Link>
              ) : (
                <Link to="/" className="btn btn-outline btn-sm">
                  Back to Home
                </Link>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default PostDetail;
