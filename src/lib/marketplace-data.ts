export type ProductColor = {
  name: string;
  hex: string;
  image: string;
};

export type MarketplaceProduct = {
  id: string;
  sellerId?: string;
  sellerName: string;
  sellerAvatar: string;
  title: string;
  slug: string;
  category: string;
  description: string;
  price: number;
  compareAtPrice?: number;
  currency: 'RWF' | 'USD';
  rating: number;
  reviews: number;
  stock: number;
  badge?: string;
  images: string[];
  colors: ProductColor[];
  sizes?: string[];
  tags: string[];
  deliveryNote: string;
  createdAt: string;
};

export const MARKETPLACE_CATEGORIES = [
  'All',
  'Artwork',
  'Fashion',
  'Music',
  'Prints',
  'Digital Assets',
  'Home Decor',
  'Services',
];

export const DUMMY_PRODUCTS: MarketplaceProduct[] = [
  {
    id: 'mk-001',
    sellerName: 'Kigali Makers Guild',
    sellerAvatar: '/images/auth/122879.jpg.jpeg',
    title: 'Imigongo Inspired Wall Art',
    slug: 'imigongo-inspired-wall-art',
    category: 'Artwork',
    description:
      'Hand-finished contemporary wall piece inspired by traditional Rwandan geometry. Perfect for studios, lounges, galleries and creative spaces.',
    price: 85000,
    compareAtPrice: 105000,
    currency: 'RWF',
    rating: 4.8,
    reviews: 42,
    stock: 12,
    badge: 'Featured',
    images: ['/images/art-image-1.png', '/images/art-image-2.png', '/images/art-image-3.png'],
    colors: [
      { name: 'Terracotta', hex: '#D8603A', image: '/images/art-image-1.png' },
      { name: 'Charcoal', hex: '#111827', image: '/images/art-image-2.png' },
      { name: 'Cream', hex: '#FFF0E3', image: '/images/art-image-3.png' },
    ],
    tags: ['Handmade', 'Limited', 'Decor'],
    deliveryNote: 'Delivery in Kigali within 24–48 hours.',
    createdAt: '2026-04-10',
  },
  {
    id: 'mk-002',
    sellerName: 'Murika Studio',
    sellerAvatar: '/images/for_creatives.jpeg',
    title: 'Creator Hoodie — Murika Drop',
    slug: 'creator-hoodie-murika-drop',
    category: 'Fashion',
    description:
      'Premium heavyweight hoodie for creatives. Soft inner fleece, embroidered mark and a relaxed unisex fit.',
    price: 48000,
    currency: 'RWF',
    rating: 4.7,
    reviews: 28,
    stock: 30,
    badge: 'New',
    images: ['/images/for_creatives.jpeg', '/images/landing1.png', '/images/hero-image.png'],
    colors: [
      { name: 'Black', hex: '#020617', image: '/images/for_creatives.jpeg' },
      { name: 'Purple', hex: '#7C3AED', image: '/images/landing1.png' },
      { name: 'Red', hex: '#D81440', image: '/images/hero-image.png' },
    ],
    sizes: ['S', 'M', 'L', 'XL'],
    tags: ['Apparel', 'Unisex', 'Drop'],
    deliveryNote: 'Ships countrywide in 2–3 business days.',
    createdAt: '2026-04-12',
  },
  {
    id: 'mk-003',
    sellerName: 'Aline Nshimiyimana',
    sellerAvatar: '/images/events-knowledgehub.jpeg',
    title: 'Brand Launch Social Kit',
    slug: 'brand-launch-social-kit',
    category: 'Digital Assets',
    description:
      'Editable Canva/Figma style social media launch kit with announcement posts, countdown assets, story templates and cover layouts.',
    price: 35000,
    currency: 'RWF',
    rating: 4.9,
    reviews: 64,
    stock: 99,
    badge: 'Digital',
    images: ['/images/events-knowledgehub.jpeg', '/images/landing2.png', '/images/general/portfolio.jpeg'],
    colors: [
      { name: 'Sunset', hex: '#F75574', image: '/images/events-knowledgehub.jpeg' },
      { name: 'Lime', hex: '#A3E635', image: '/images/landing2.png' },
      { name: 'Blue', hex: '#2563EB', image: '/images/general/portfolio.jpeg' },
    ],
    tags: ['Template', 'Download', 'Launch'],
    deliveryNote: 'Instant download after payment confirmation.',
    createdAt: '2026-04-14',
  },
  {
    id: 'mk-004',
    sellerName: 'Lens Collective',
    sellerAvatar: '/images/for_clients.jpeg',
    title: 'Product Photography Mini Session',
    slug: 'product-photography-mini-session',
    category: 'Services',
    description:
      'A focused product photography session for founders and creators. Includes 12 edited images and styling support.',
    price: 120000,
    currency: 'RWF',
    rating: 4.6,
    reviews: 19,
    stock: 5,
    badge: 'Service',
    images: ['/images/for_clients.jpeg', '/images/auth/2148171587.jpg.jpeg', '/images/general/portfolio.jpeg'],
    colors: [
      { name: 'Studio', hex: '#FFFFFF', image: '/images/for_clients.jpeg' },
      { name: 'Warm', hex: '#F59E0B', image: '/images/auth/2148171587.jpg.jpeg' },
      { name: 'Moody', hex: '#111827', image: '/images/general/portfolio.jpeg' },
    ],
    tags: ['Photography', 'Booking', 'Founder'],
    deliveryNote: 'Booking confirmation within 24 hours.',
    createdAt: '2026-04-16',
  },
  {
    id: 'mk-005',
    sellerName: 'Future Makers Hub',
    sellerAvatar: '/images/profile_background.png',
    title: 'Afro-Futurist Poster Pack',
    slug: 'afro-futurist-poster-pack',
    category: 'Prints',
    description:
      'A set of high-resolution posters for creative rooms, events and campaigns. Includes print-ready and web formats.',
    price: 26000,
    currency: 'RWF',
    rating: 4.8,
    reviews: 33,
    stock: 80,
    badge: 'Popular',
    images: ['/images/profile_background.png', '/images/landing1.png', '/images/art-image-2.png'],
    colors: [
      { name: 'Violet', hex: '#8B5CF6', image: '/images/profile_background.png' },
      { name: 'Gold', hex: '#F5D34E', image: '/images/landing1.png' },
      { name: 'Cyan', hex: '#22D3EE', image: '/images/art-image-2.png' },
    ],
    tags: ['Poster', 'Print-ready', 'Bundle'],
    deliveryNote: 'Digital files delivered instantly.',
    createdAt: '2026-04-18',
  },
  {
    id: 'mk-006',
    sellerName: 'Pixel Craft Team',
    sellerAvatar: '/images/art-image-3.png',
    title: 'Motion Intro Template',
    slug: 'motion-intro-template',
    category: 'Digital Assets',
    description:
      'A polished intro/outro motion template for YouTube, reels, podcasts and livestreams. Easy to edit and brand.',
    price: 42000,
    currency: 'RWF',
    rating: 4.5,
    reviews: 16,
    stock: 40,
    images: ['/images/art-image-3.png', '/images/hero-image.png', '/images/landing2.png'],
    colors: [
      { name: 'Red', hex: '#F71849', image: '/images/art-image-3.png' },
      { name: 'Indigo', hex: '#4F46E5', image: '/images/hero-image.png' },
      { name: 'Green', hex: '#7DC520', image: '/images/landing2.png' },
    ],
    tags: ['Motion', 'Template', 'Video'],
    deliveryNote: 'Download link shared after checkout.',
    createdAt: '2026-04-19',
  },
];

const STORAGE_PRODUCTS_KEY = 'murika_marketplace_products';

export function formatMoney(amount: number, currency: string = 'RWF') {
  return new Intl.NumberFormat('en-RW', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function slugifyProductTitle(title: string) {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function getStoredProducts(): MarketplaceProduct[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_PRODUCTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveStoredProducts(products: MarketplaceProduct[]) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_PRODUCTS_KEY, JSON.stringify(products));
  window.dispatchEvent(new Event('murika-products-updated'));
}

export function getAllMarketplaceProducts() {
  // , ...DUMMY_PRODUCTS
  return [...getStoredProducts()];
}

export function getProductByIdOrSlug(idOrSlug: string) {
  return getAllMarketplaceProducts().find((product) => product.id === idOrSlug || product.slug === idOrSlug);
}
