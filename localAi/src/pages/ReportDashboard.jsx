import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Filter, 
  Calendar, 
  MapPin, 
  AlertTriangle, 
  Clock, 
  CheckCircle, 
  XCircle,
  Eye,
  Download,
  Share2,
  FileText,
  Users,
  TrendingUp,
  Activity,
  User,
  Heart,
  MessageCircle,
  Bookmark,
  MoreVertical,
  Trash2,
  Edit,
  Image,
  Video,
  Link,
  BarChart3,
  PieChart,
  LineChart,
  ArrowUp,
  TrendingUpIcon
} from 'lucide-react';

const ReportDashboard = () => {
  const [posts, setPosts] = useState([]);
  const [filteredPosts, setFilteredPosts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateRange, setDateRange] = useState('all');
  const [viewType, setViewType] = useState('grid'); // grid or list
  const [currentUser] = useState({ id: 1, name: 'Admin', avatar: '👨‍💼' });

  useEffect(() => {
    // Sample news posts data with tracking metrics
    const samplePosts = [
      {
        id: 1,
        title: 'Major Fire Incident at Downtown Warehouse',
        content: 'Large warehouse fire with potential chemical hazards. Multiple fire departments are responding to the scene.',
        category: 'Emergency',
        author: 'Emergency Alert System',
        avatar: '🚨',
        date: new Date(Date.now() - 1000 * 60 * 5),
        status: 'active',
        priority: 'high',
        location: 'Downtown District, Block 5',
        likes: 245,
        comments: 32,
        shares: 18,
        views: 1250,
        media: [],
        engagement: 295,
        reach: 5000
      },
      {
        id: 2,
        title: 'Traffic Alert: Multi-Vehicle Accident',
        content: 'Multiple vehicle collision reported on Highway 95 at Mile Marker 42. Traffic is heavily congested.',
        category: 'Traffic',
        author: 'Traffic Control Center',
        avatar: '🚗',
        date: new Date(Date.now() - 1000 * 60 * 15),
        status: 'active',
        priority: 'medium',
        location: 'Highway 95, Mile Marker 42',
        likes: 156,
        comments: 24,
        shares: 12,
        views: 890,
        media: [],
        engagement: 192,
        reach: 3200
      },
      {
        id: 3,
        title: 'Flash Flood Warning - Riverside District',
        content: 'Heavy rainfall has caused rising water levels. Evacuation orders are in effect for low-lying areas.',
        category: 'Natural Disaster',
        author: 'Emergency Management',
        avatar: '⛈️',
        date: new Date(Date.now() - 1000 * 60 * 45),
        status: 'active',
        priority: 'critical',
        location: 'Riverside District',
        likes: 189,
        comments: 45,
        shares: 28,
        views: 2100,
        media: [],
        engagement: 262,
        reach: 7500
      },
      {
        id: 4,
        title: 'Gas Leak Incident - Area Evacuated',
        content: 'Natural gas leak detected in the Maple Street residential area. The affected area has been evacuated.',
        category: 'Hazmat',
        author: 'Public Safety',
        avatar: '⚠️',
        date: new Date(Date.now() - 1000 * 60 * 120),
        status: 'resolved',
        priority: 'high',
        location: 'Maple Street',
        likes: 98,
        comments: 15,
        shares: 8,
        views: 450,
        media: [],
        engagement: 121,
        reach: 1800
      },
      {
        id: 5,
        title: 'Community Service: Volunteer Opportunity',
        content: 'Local organizations are seeking volunteers to assist with disaster relief efforts.',
        category: 'Community',
        author: 'Community Services',
        avatar: '🤝',
        date: new Date(Date.now() - 1000 * 60 * 300),
        status: 'active',
        priority: 'low',
        location: 'Community Center',
        likes: 67,
        comments: 22,
        shares: 45,
        views: 320,
        media: [],
        engagement: 134,
        reach: 2100
      },
      {
        id: 6,
        title: 'Water Supply Disruption Notice',
        content: 'Scheduled maintenance will cause water supply disruption in North District from 8 PM to 6 AM.',
        category: 'News',
        author: 'Public Utilities',
        avatar: '💧',
        date: new Date(Date.now() - 1000 * 60 * 600),
        status: 'resolved',
        priority: 'medium',
        location: 'North District',
        likes: 45,
        comments: 12,
        shares: 5,
        views: 280,
        media: [],
        engagement: 62,
        reach: 900
      }
    ];
    
    setPosts(samplePosts);
    setFilteredPosts(samplePosts);
  }, []);

  useEffect(() => {
    let filtered = posts;

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(post => 
        post.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        post.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
        post.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
        post.author.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Category filter
    if (categoryFilter !== 'all') {
      filtered = filtered.filter(post => post.category === categoryFilter);
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(post => post.status === statusFilter);
    }

    // Date range filter
    if (dateRange !== 'all') {
      const now = new Date();
      let filterDate = new Date();
      
      switch (dateRange) {
        case 'today':
          filterDate.setDate(now.getDate() - 1);
          break;
        case 'week':
          filterDate.setDate(now.getDate() - 7);
          break;
        case 'month':
          filterDate.setMonth(now.getMonth() - 1);
          break;
        default:
          break;
      }
      
      filtered = filtered.filter(post => post.date >= filterDate);
    }

    setFilteredPosts(filtered);
  }, [searchTerm, categoryFilter, statusFilter, dateRange, posts]);

  // Calculate statistics
  const stats = {
    totalPosts: posts.length,
    activePosts: posts.filter(p => p.status === 'active').length,
    totalViews: posts.reduce((sum, p) => sum + p.views, 0),
    totalEngagement: posts.reduce((sum, p) => sum + p.engagement, 0),
    avgEngagement: Math.round(posts.reduce((sum, p) => sum + p.engagement, 0) / posts.length),
    topCategory: getTotalByCategory(),
  };

  function getTotalByCategory() {
    const categories = {};
    posts.forEach(post => {
      categories[post.category] = (categories[post.category] || 0) + 1;
    });
    return Object.entries(categories).sort((a, b) => b[1] - a[1])[0];
  }

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'critical': return 'bg-red-600 text-white';
      case 'high': return 'bg-orange-500 text-white';
      case 'medium': return 'bg-yellow-500 text-white';
      case 'low': return 'bg-green-500 text-white';
      default: return 'bg-blue-500 text-white';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800 border border-green-300';
      case 'resolved': return 'bg-gray-100 text-gray-800 border border-gray-300';
      case 'pending': return 'bg-yellow-100 text-yellow-800 border border-yellow-300';
      default: return 'bg-blue-100 text-blue-800 border border-blue-300';
    }
  };

  const getCategoryColor = (category) => {
    const colors = {
      'Emergency': 'bg-red-100 text-red-800',
      'Traffic': 'bg-yellow-100 text-yellow-800',
      'Natural Disaster': 'bg-purple-100 text-purple-800',
      'Hazmat': 'bg-orange-100 text-orange-800',
      'Community': 'bg-green-100 text-green-800',
      'News': 'bg-blue-100 text-blue-800'
    };
    return colors[category] || 'bg-gray-100 text-gray-800';
  };

  const formatDate = (date) => {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const StatCard = ({ icon: Icon, label, value, trend }) => (
    <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-md hover:shadow-lg transition-shadow">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-gray-600 text-sm font-medium mb-1">{label}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
        </div>
        <div className="p-3 bg-blue-100 rounded-lg">
          <Icon size={24} className="text-blue-600" />
        </div>
      </div>
      {trend && (
        <div className="flex items-center gap-1 mt-3 text-green-600 text-sm font-semibold">
          <ArrowUp size={16} />
          {trend}% increase
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Posts Dashboard</h1>
              <p className="text-gray-600 mt-1">Track and manage all posted content</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setViewType(viewType === 'grid' ? 'list' : 'grid')}
                className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <BarChart3 size={20} />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
  
        {/* Posts Grid/List View */}
        {viewType === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            {filteredPosts.map((post) => (
              <div key={post.id} className="bg-white rounded-xl border border-gray-200 shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden">
                {/* Post Card Header */}
                <div className="p-4 border-b border-gray-100">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-lg">
                        {post.avatar}
                      </div>
                      <div className="flex-1">
                        <h4 className="font-semibold text-gray-900 text-sm">{post.author}</h4>
                        <p className="text-xs text-gray-500">{formatDate(post.date)}</p>
                      </div>
                    </div>
                    <button className="p-1 text-gray-400 hover:text-gray-600">
                      <MoreVertical size={16} />
                    </button>
                  </div>

                  {/* Title */}
                  <h3 className="text-sm font-bold text-gray-900 mb-2 line-clamp-2">{post.title}</h3>

                  {/* Content Preview */}
                  <p className="text-xs text-gray-600 line-clamp-2 mb-3">{post.content}</p>

                  {/* Badges */}
                  <div className="flex flex-wrap gap-1 mb-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getCategoryColor(post.category)}`}>
                      {post.category}
                    </span>
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getPriorityColor(post.priority)}`}>
                      {post.priority}
                    </span>
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusColor(post.status)}`}>
                      {post.status}
                    </span>
                  </div>

                  {/* Location */}
                  {post.location && (
                    <div className="flex items-center gap-1 text-xs text-gray-600">
                      <MapPin size={12} />
                      {post.location}
                    </div>
                  )}
                </div>

                {/* Post Metrics */}
                <div className="px-4 py-3 bg-gray-50 border-b border-gray-100">
                  <div className="grid grid-cols-2 gap-2 text-center text-xs">
                    <div>
                      <p className="text-gray-600">Views</p>
                      <p className="font-bold text-gray-900">{post.views}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Engagement</p>
                      <p className="font-bold text-gray-900">{post.engagement}</p>
                    </div>
                  </div>
                </div>

                {/* Engagement Stats */}
                <div className="px-4 py-3 flex items-center justify-between text-xs text-gray-600">
                  <div className="flex items-center gap-1">
                    <Heart size={14} className="text-red-500" />
                    {post.likes}
                  </div>
                  <div className="flex items-center gap-1">
                    <MessageCircle size={14} className="text-blue-500" />
                    {post.comments}
                  </div>
                  <div className="flex items-center gap-1">
                    <Share2 size={14} className="text-green-500" />
                    {post.shares}
                  </div>
                  <div className="flex items-center gap-1">
                    <Eye size={14} className="text-gray-500" />
                    {post.reach}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="px-4 py-3 border-t border-gray-100 flex gap-2">
                  <button className="flex-1 flex items-center justify-center gap-1 py-2 text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors">
                    <Eye size={14} />
                    View
                  </button>
                  <button className="flex-1 flex items-center justify-center gap-1 py-2 text-xs font-semibold text-orange-600 bg-orange-50 hover:bg-orange-100 rounded-lg transition-colors">
                    <Edit size={14} />
                    Edit
                  </button>
                  <button className="flex-1 flex items-center justify-center gap-1 py-2 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors">
                    <Trash2 size={14} />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          // List View
          <div className="bg-white rounded-xl border border-gray-200 shadow-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900">Title</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900">Author</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900">Category</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900">Status</th>
                    <th className="px-6 py-3 text-center text-xs font-semibold text-gray-900">Views</th>
                    <th className="px-6 py-3 text-center text-xs font-semibold text-gray-900">Engagement</th>
                    <th className="px-6 py-3 text-center text-xs font-semibold text-gray-900">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredPosts.map((post) => (
                    <tr key={post.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 text-sm font-semibold text-gray-900">{post.title.substring(0, 30)}...</td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center text-xs">
                            {post.avatar}
                          </div>
                          {post.author}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getCategoryColor(post.category)}`}>
                          {post.category}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusColor(post.status)}`}>
                          {post.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm font-semibold text-gray-900 text-center">{post.views}</td>
                      <td className="px-6 py-4 text-sm font-semibold text-gray-900 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <Heart size={14} className="text-red-500" />
                          {post.likes}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button className="p-1 text-blue-600 hover:bg-blue-50 rounded" title="View">
                            <Eye size={16} />
                          </button>
                          <button className="p-1 text-orange-600 hover:bg-orange-50 rounded" title="Edit">
                            <Edit size={16} />
                          </button>
                          <button className="p-1 text-red-600 hover:bg-red-50 rounded" title="Delete">
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* No Posts Message */}
        {filteredPosts.length === 0 && (
          <div className="text-center py-16">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <FileText size={40} className="text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No posts found</h3>
            <p className="text-gray-600">Try adjusting your filters or search terms</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReportDashboard;