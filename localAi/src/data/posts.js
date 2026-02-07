// IMPORTANT: Do not add comments unless asked
export const categories = [
  { slug: 'local-news', name: 'Local News', description: 'Latest local updates and community reports' },
  { slug: 'weather', name: 'Weather', description: 'Forecasts and weather alerts' },
  { slug: 'business', name: 'Business', description: 'Regional business and infrastructure updates' },
  { slug: 'traffic', name: 'Traffic', description: 'Road conditions and transit alerts' },
  { slug: 'community', name: 'Community', description: 'Community services and events' },
  { slug: 'breaking-news', name: 'Breaking News', description: 'Critical incidents and live coverage' },
  { slug: 'vegetables', name: 'Vegetables', description: 'Market prices and produce trends' }
];

const slugify = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const toISO = (offsetHours = 0) => {
  const d = new Date();
  d.setHours(d.getHours() - offsetHours);
  return d.toISOString();
};

export const posts = [
  {
    id: 1,
    title: 'Severe Storms Sweep Across the Region',
    slug: slugify('Severe Storms Sweep Across the Region'),
    categorySlug: 'weather',
    categoryName: 'Weather',
    author: { name: 'LocalAI Weather Desk' },
    publishedAt: toISO(4),
    location: 'Chicago, IL',
    source: 'LocalAI Weather',
    featuredImage: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&h=630&fit=crop',
    excerpt: 'Heavy rainfall and strong winds have impacted travel and utilities in multiple districts.',
    content: [
      'Heavy rainfall and strong winds are sweeping across the region, causing disruptions to travel and utilities.',
      'Emergency services advise caution and recommend staying indoors where possible.',
      'Residents should monitor local advisories for updates on flash flood warnings and road closures.'
    ],
    trending: true
  },
  {
    id: 2,
    title: 'Emergency Response Teams Deployed to Disaster Zone',
    slug: slugify('Emergency Response Teams Deployed to Disaster Zone'),
    categorySlug: 'breaking-news',
    categoryName: 'Breaking News',
    author: { name: 'LocalAI Staff' },
    publishedAt: toISO(0.5),
    location: 'New York, NY',
    source: 'LocalAI',
    featuredImage: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=1200&h=630&fit=crop',
    excerpt: 'Multiple agencies are coordinating relief efforts in response to the ongoing incident.',
    content: [
      'Emergency response teams have been deployed to the affected area as relief efforts intensify.',
      'Coordination between local, state, and federal agencies is ongoing to ensure safety and recovery.',
      'Donation centers and shelters are being set up to assist displaced residents.'
    ],
    trending: true,
    video: true
  },
  {
    id: 3,
    title: 'Power Outages Affect Thousands Across Region',
    slug: slugify('Power Outages Affect Thousands Across Region'),
    categorySlug: 'business',
    categoryName: 'Business',
    author: { name: 'LocalAI Business Desk' },
    publishedAt: toISO(1),
    location: 'Atlanta, GA',
    source: 'LocalAI Business',
    featuredImage: 'https://images.unsplash.com/photo-1559027615-cd4628902d4a?w=1200&h=630&fit=crop',
    excerpt: 'Utility companies are working around the clock to restore service as severe weather impacts infrastructure.',
    content: [
      'Utility companies are reporting widespread outages following severe weather.',
      'Crews are being dispatched to restore power, prioritizing hospitals and critical facilities.',
      'Residents should prepare for extended outages and conserve battery power on devices.'
    ]
  },
  {
    id: 4,
    title: 'Traffic Chaos as Major Highway Closed',
    slug: slugify('Traffic Chaos as Major Highway Closed'),
    categorySlug: 'traffic',
    categoryName: 'Traffic',
    author: { name: 'LocalAI Traffic Bureau' },
    publishedAt: toISO(2),
    location: 'Miami, FL',
    source: 'LocalAI Traffic',
    featuredImage: 'https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=1200&h=630&fit=crop',
    excerpt: 'Flooding has forced closures on key routes, causing significant delays across the city.',
    content: [
      'Transportation officials have closed portions of Interstate 95 due to flooding.',
      'Alternate routes are being recommended to reduce congestion.',
      'Public transit is operating with delays; riders should check schedules before departure.'
    ]
  },
  {
    id: 5,
    title: 'Community Shelters Open for Displaced Residents',
    slug: slugify('Community Shelters Open for Displaced Residents'),
    categorySlug: 'community',
    categoryName: 'Community',
    author: { name: 'LocalAI Community Desk' },
    publishedAt: toISO(3),
    location: 'Houston, TX',
    source: 'LocalAI Community',
    featuredImage: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1f?w=1200&h=630&fit=crop',
    excerpt: 'Local organizations are providing emergency shelter and supplies to families affected by storms.',
    content: [
      'Community centers have opened shelters and are distributing essential supplies.',
      'Volunteers are encouraged to register through official channels to avoid overcrowding.',
      'Families can access support services including medical checks and counseling.'
    ]
  },
  {
    id: 6,
    title: 'Weather Alert: Flash Flood Warning Extended',
    slug: slugify('Weather Alert: Flash Flood Warning Extended'),
    categorySlug: 'weather',
    categoryName: 'Weather',
    author: { name: 'LocalAI Weather Desk' },
    publishedAt: toISO(4),
    location: 'Dallas, TX',
    source: 'LocalAI Weather',
    featuredImage: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&h=630&fit=crop',
    excerpt: 'The National Weather Service has extended flash flood warnings for several counties.',
    content: [
      'Flash flood warnings have been extended through the evening.',
      'Residents should avoid driving through flood-prone areas and stay updated via official channels.',
      'Emergency kits and evacuation plans should be prepared in case of rapid water rise.'
    ]
  },
  {
    id: 7,
    title: 'Tomato Prices Surge in Local Markets',
    slug: slugify('Tomato Prices Surge in Local Markets'),
    categorySlug: 'vegetables',
    categoryName: 'Vegetables',
    author: { name: 'LocalAI Market Watch' },
    publishedAt: toISO(6),
    location: 'Sacramento, CA',
    source: 'LocalAI Markets',
    featuredImage: 'https://images.unsplash.com/photo-1543352635-3f17ad3a2405?w=1200&h=630&fit=crop',
    excerpt: 'Tomato prices have surged due to supply constraints and increased demand.',
    content: [
      'Market stalls are reporting higher prices for tomatoes across districts.',
      'Supply chain disruptions and seasonal shifts are contributing factors.',
      'Buyers are advised to compare prices across vendors and consider alternatives.'
    ],
    priceTrend: 'up'
  },
  {
    id: 8,
    title: 'Seasonal Trends: Carrot Prices Drop',
    slug: slugify('Seasonal Trends: Carrot Prices Drop'),
    categorySlug: 'vegetables',
    categoryName: 'Vegetables',
    author: { name: 'LocalAI Market Watch' },
    publishedAt: toISO(8),
    location: 'Raleigh, NC',
    source: 'LocalAI Markets',
    featuredImage: 'https://images.unsplash.com/photo-1506806732259-39c2d0268443?w=1200&h=630&fit=crop',
    excerpt: 'Carrot prices decreased with seasonal harvest peaks improving availability.',
    content: [
      'Carrot prices are dipping as harvest volumes increase.',
      'Vendors expect stable prices for the next two weeks.',
      'Consumers should look for bulk purchase discounts in local markets.'
    ],
    priceTrend: 'down'
  }
];

export const getAllPosts = () => posts;

export const getCategoryBySlug = (slug) =>
  categories.find((c) => c.slug === slug) || null;

export const getPostsByCategory = (slug) =>
  posts.filter((p) => p.categorySlug === slug);

export const getPostBySlug = (categorySlug, postSlug) =>
  posts.find((p) => p.categorySlug === categorySlug && p.slug === postSlug) || null;

export const getRelatedPosts = (categorySlug, postId, limit = 3) =>
  posts
    .filter((p) => p.categorySlug === categorySlug && p.id !== postId)
    .slice(0, limit);

export const paginatePosts = (list, page = 1, perPage = 6) => {
  const total = list.length;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const start = (currentPage - 1) * perPage;
  const end = start + perPage;
  return {
    items: list.slice(start, end),
    page: currentPage,
    total,
    totalPages
  };
};

