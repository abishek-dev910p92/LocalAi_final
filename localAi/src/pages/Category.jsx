// IMPORTANT: Do not add comments unless asked
import React, { useMemo, useEffect } from 'react';
import { Link, useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { MapPin, Clock, TrendingUp } from 'lucide-react';
import { 
  getCategoryBySlug, 
  getPostsByCategory, 
  paginatePosts 
} from '../data/posts';
import CNNTrendingSidebar from '../components/CNNTrendingSidebar';
import VegetablePriceDisplay from '../components/VegetablePriceDisplay';

const Category = () => {
  const { category } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const categoryData = useMemo(() => getCategoryBySlug(category), [category]);

  const pageParam = parseInt(searchParams.get('page') || '1', 10);
  const posts = useMemo(() => getPostsByCategory(category), [category]);
  const pagination = useMemo(() => paginatePosts(posts, pageParam, 6), [posts, pageParam]);

  useEffect(() => {
    const title = categoryData ? `${categoryData.name} | LocalAI` : 'Category | LocalAI';
    document.title = title;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute('content', categoryData ? categoryData.description : 'LocalAI category page');
    } else {
      const m = document.createElement('meta');
      m.setAttribute('name', 'description');
      m.setAttribute('content', categoryData ? categoryData.description : 'LocalAI category page');
      document.head.appendChild(m);
    }
  }, [categoryData]);

  if (!categoryData) {
    navigate('/404', { replace: true });
    return null;
  }

  const handlePageChange = (nextPage) => {
    setSearchParams({ page: String(nextPage) });
  };

  const Sidebar = category === 'vegetables' ? (
    <VegetablePriceDisplay maxWidth="100%" className="mt-4" />
  ) : (
    <CNNTrendingSidebar />
  );

  const categoryTitle = categoryData.name;
  const categoryDescription = categoryData.description;

  const featured = posts.find((p) => p.trending) || posts[0];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <div className="max-w-7xl mx-auto px-2 sm:px-4 py-4 sm:py-6">
        <nav className="mb-4 sm:mb-6" aria-label="Breadcrumb">
          <ol className="flex items-center text-xs sm:text-sm text-gray-600 gap-1 sm:gap-2">
            <li>
              <Link to="/" className="hover:text-blue-600">Home</Link>
            </li>
            <li className="text-gray-400">/</li>
            <li className="font-medium text-gray-900">{categoryTitle}</li>
          </ol>
        </nav>

        <header className="bg-white rounded-lg border border-gray-200 p-4 sm:p-6 shadow-sm mb-4 sm:mb-6">
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">{categoryTitle}</h1>
          <p className="text-sm sm:text-base text-gray-600 mt-1">{categoryDescription}</p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 sm:gap-6">
          <div className="lg:col-span-3 order-1">
            <section className="mb-4 sm:mb-6">
              <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-3">Featured</h2>
              {featured && (
                <Link 
                  to={`/${featured.categorySlug}/${featured.slug}`} 
                  className="block bg-white rounded-lg border border-gray-200 overflow-hidden hover:shadow-lg transition-all"
                  aria-label={`View featured post: ${featured.title}`}
                >
                  <div className="relative">
                    <img 
                      src={featured.featuredImage} 
                      alt={featured.title} 
                      className="w-full h-48 sm:h-64 object-cover"
                      loading="lazy"
                    />
                    {featured.trending && (
                      <div className="absolute top-2 left-2 bg-red-600 text-white px-2 py-1 text-xs font-bold uppercase flex items-center gap-1">
                        <TrendingUp size={12} />
                        Trending
                      </div>
                    )}
                  </div>
                  <div className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-blue-600 text-xs font-bold uppercase tracking-wide">
                        {featured.categoryName}
                      </span>
                      <div className="flex items-center gap-1 text-gray-500 text-xs">
                        <Clock size={12} />
                        <span>{new Date(featured.publishedAt).toLocaleString()}</span>
                      </div>
                    </div>
                    <h3 className="text-lg sm:text-xl font-bold text-gray-900 mb-1">{featured.title}</h3>
                    <p className="text-gray-600 text-sm">{featured.excerpt}</p>
                    <div className="flex items-center gap-1 text-gray-500 text-xs mt-2">
                      <MapPin size={12} />
                      <span className="truncate">{featured.location}</span>
                    </div>
                  </div>
                </Link>
              )}
            </section>

            <section>
              <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-3">All {categoryTitle}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                {pagination.items.map((p) => (
                  <Link
                    key={p.id}
                    to={`/${p.categorySlug}/${p.slug}`}
                    className="bg-white rounded-lg border border-gray-200 overflow-hidden hover:shadow-md transition-shadow"
                    aria-label={`Open post: ${p.title}`}
                  >
                    <img 
                      src={p.featuredImage} 
                      alt={p.title} 
                      className="w-full h-40 sm:h-48 object-cover"
                      loading="lazy"
                    />
                    <div className="p-3 sm:p-4">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-blue-600 text-xs font-bold uppercase tracking-wide">{p.categoryName}</span>
                        <span className="text-gray-500 text-xs">{new Date(p.publishedAt).toLocaleDateString()}</span>
                      </div>
                      <h3 className="text-sm sm:text-base font-bold text-gray-900">{p.title}</h3>
                      <p className="text-gray-600 text-xs sm:text-sm mt-1 line-clamp-2">{p.excerpt}</p>
                    </div>
                  </Link>
                ))}
              </div>

              <div className="flex items-center justify-between mt-4">
                <button
                  onClick={() => handlePageChange(Math.max(1, pagination.page - 1))}
                  disabled={pagination.page <= 1}
                  className="btn btn-outline btn-sm disabled:opacity-50"
                  aria-label="Previous page"
                >
                  Previous
                </button>
                <div className="text-xs text-gray-600">
                  Page {pagination.page} of {pagination.totalPages}
                </div>
                <button
                  onClick={() => handlePageChange(Math.min(pagination.totalPages, pagination.page + 1))}
                  disabled={pagination.page >= pagination.totalPages}
                  className="btn btn-outline btn-sm disabled:opacity-50"
                  aria-label="Next page"
                >
                  Next
                </button>
              </div>
            </section>
          </div>

          <aside className="lg:col-span-1 order-2">
            {Sidebar}
          </aside>
        </div>
      </div>
    </div>
  );
};

export default Category;
