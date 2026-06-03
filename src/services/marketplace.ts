// src/services/marketplace.ts

import axios from 'axios';
import { getAuthToken } from '@/services/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

export const marketplaceApi = axios.create({
  baseURL: `${API_BASE_URL}/v1/market-ecommerce`,
});

marketplaceApi.interceptors.request.use(config => {
  const token = getAuthToken?.();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

function unwrap<T>(response: any): T {
  return response.data?.data ?? response.data;
}

export type MarketplaceCategory = {
  id: string;
  name: string;
  description?: string;
  isActive?: boolean;
};

export type MarketplaceSize = {
  id: string;
  name: string;
};

export type MarketplaceGalleryItem = {
  imageUrl: string;
  imageId?: string;
};

export type MarketplaceVariant = {
  id?: string;
  sizeId?: string;
  colorId?: string;
  price?: number | string;
  variant_quantity?: number;
  quantity?: number;
  imageUrl?: string;
  imageId?: string;
  size?: MarketplaceSize | string;
  color?: MarketplaceColor | string;
  colorName?: string;
  colorHex?: string;
};

export type MarketplaceProduct = {
  id: string;
  slug?: string;
  title: string;
  description?: string;
  price?: number | string;
  quantity?: number;
  featuredImageUrl?: string;
  featuredImageId?: string;
  gallery?: MarketplaceGalleryItem[];
  variants?: MarketplaceVariant[];
  tags?: string[];
  categories?: MarketplaceCategory[];
  categoryIds?: string[];
  material?: string;
  deliveryInfo?: string;
  dimension?: string;
  creativeProfileId?: string;
  userProfile?: {
    id?: string;
    username?: string;
    official_name?: string;
    stage_name?: string;
    first_name?: string;
    last_name?: string;
    profileImageUrl?: string | null;
    profileImageFileId?: string | null;
    profile_image_url?: string | null;
    profile_image_file_id?: string | null;
    avatar_url?: string | null;
    bannerImageUrl?: string | null;
    bannerImageFileId?: string | null;
    banner_image_url?: string | null;
    banner_image_file_id?: string | null;
    userType?: string;
    isVerified?: boolean;
    professionalTitles?: Array<{
      id: string;
      titleName: string;
    }>;
  };
  sellerId?: string;
  sellerAvatar?: string;
  category?: string;
  stock?: number;
  currency?: string;
  images?: string[];
  colors?: Array<{
    name: string;
    hex: string;
    image?: string;
  }>;
  liked?: boolean;
  isLiked?: boolean;
  is_liked?: boolean;
  likedByMe?: boolean;
  likes_count?: number;
  likesCount?: number;
  inWishlist?: boolean;
  isInWishlist?: boolean;
  is_wishlisted?: boolean;
  wishlistedByMe?: boolean;
  isActive?: boolean;
  createdAt?: string;
};

export type CreateMarketplaceProductVariantPayload = {
  sizeId?: string;
  colorId?: string;
  price?: number;
  variant_quantity?: number;
  imageUrl?: string;
  imageId?: string;
};

export type CreateMarketplaceProductPayload = {
  title: string;
  description: string;
  quantity: number;
  price: number;
  featuredImageUrl?: string;
  featuredImageId?: string;
  gallery?: MarketplaceGalleryItem[];
  categoryIds: string[];
  creativeProfileId: string;
  variants?: CreateMarketplaceProductVariantPayload[];
  tags?: string[];
  material?: string;
  deliveryInfo?: string;
  dimension?: string;
  currency?: string;
};

export type UpdateMarketplaceProductPayload = Partial<CreateMarketplaceProductPayload> & {
  isActive?: boolean;
};

export type MarketplaceProductsResponse = {
  data: MarketplaceProduct[];
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
  hasNextPage?: boolean;
  hasPrevPage?: boolean;
};

export type MarketplaceProductLikeResponse = {
  message?: string;
  liked?: boolean;
  likes_count?: number;
};

export type MarketplaceProductWishlistResponse = {
  message?: string;
  added?: boolean;
  removed?: boolean;
  inWishlist?: boolean;
};

export type MarketplaceCartItem = {
  id: string;
  cartId?: string;
  productId: string;
  product?: MarketplaceProduct;
  quantity: number;
  sizeId?: string;
  colorId?: string;
  unitPrice?: number;
  subtotal?: number;
  variantId?: string;
};

export type MarketplaceCart = {
  id?: string;
  userId?: string;
  items: MarketplaceCartItem[];
  totalAmount?: number;
};

export type ListProductsParams = {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  creativeProfileId?: string;
  minPrice?: number | string;
  maxPrice?: number | string;
  sortBy?: 'newest' | 'oldest' | 'bestSellers' | string;
};

export type ListOrdersParams = {
  page?: number;
  limit?: number;
};

export type MarketplacePaymentStatus = 'PENDING' | 'SUCCESS' | 'FAILED' | 'REFUNDED' | string;

export type MarketplacePayment = {
  id: string;
  referenceType?: 'LIVE' | 'VOD' | 'PRODUCT' | 'GIFT' | string;
  referenceId?: string;
  userId?: string;
  amount?: number | string;
  currency?: string;
  status?: MarketplacePaymentStatus;
  provider?: string;
  providerPaymentId?: string;
  providerRaw?: any;
  idempotencyKey?: string;
  phone?: string;
  paymentCode?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type CreateMarketplacePaymentPayload = {
  referenceType: 'PRODUCT';
  referenceId: string;
  amount: number;
  phone: string;
  provider?: 'MTN-MOMO' | string;
  description?: string;
  email?: string;
  name?: string;
  language?: 'EN' | 'FR' | 'RW' | string;
};

export function formatMarketplaceMoney(
  value?: number | string | null,
  currency = 'RWF'
) {
  const amount = Number(value || 0);
  const normalizedCurrency = currency || 'RWF';

  return `${new Intl.NumberFormat('en-RW', {
    maximumFractionDigits: 0,
  }).format(amount)} ${normalizedCurrency}`;
}

export function getProductCoverImage(product?: MarketplaceProduct) {
  if (product?.featuredImageId) {
    return `${API_BASE_URL}/v1/files/stream/id/${product.featuredImageId}`;
  }

  if (product?.featuredImageUrl) {
    return product.featuredImageUrl;
  }

  if (product?.gallery?.[0]?.imageId) {
    return `${API_BASE_URL}/v1/files/stream/id/${product.gallery[0].imageId}`;
  }

  return product?.gallery?.[0]?.imageUrl || '/images/art-image-1.png';
}

export function getProductGalleryImages(product?: MarketplaceProduct) {
  const featured = product?.featuredImageId
    ? `${API_BASE_URL}/v1/files/stream/id/${product.featuredImageId}`
    : product?.featuredImageUrl;

  const gallery = (product?.gallery || [])
    .map(item => item.imageId ? `${API_BASE_URL}/v1/files/stream/id/${item.imageId}` : item.imageUrl)
    .filter(Boolean);

  const variantImages = (product?.variants || [])
    .map(item => item.imageId ? `${API_BASE_URL}/v1/files/stream/id/${item.imageId}` : item.imageUrl)
    .filter(Boolean) as string[];

  const unique = Array.from(new Set([featured, ...gallery, ...variantImages].filter(Boolean)));

  return unique.length ? unique : ['/images/art-image-1.png'];
}

export function getProductStock(product?: MarketplaceProduct) {
  if (!product) return 0;

  if (typeof product.quantity === 'number') {
    return product.quantity;
  }

  return (product.variants || []).reduce(
    (sum, variant) => sum + Number(variant.variant_quantity ?? variant.quantity ?? 0),
    0
  );
}

export function productPrice(product?: MarketplaceProduct) {
  return Number(product?.price || product?.variants?.[0]?.price || 0);
}

export function getVariantSizeName(variant?: MarketplaceVariant) {
  if (!variant) return '';

  if (typeof variant.size === 'string') return variant.size;

  return variant.size?.name || variant.sizeId || '';
}

export function getVariantColorName(variant?: MarketplaceVariant) {
  if (!variant) return '';

  if (typeof variant.color === 'string') return variant.color;

  return variant.color?.name || variant.colorName || variant.colorId || '';
}

export function getVariantColorHex(variant?: MarketplaceVariant) {
  if (!variant) return '#f71849';

  if (typeof variant.color !== 'string' && variant.color?.hexCode) {
    return variant.color.hexCode;
  }

  return variant.colorHex || '#f71849';
}

function normalizeProductsResponse(response: any): MarketplaceProductsResponse {
  const raw = response.data;

  if (Array.isArray(raw?.data)) {
    return {
      data: raw.data,
      page: raw.page || 1,
      limit: raw.limit || raw.data.length,
      total: raw.total ?? raw.data.length,
      totalPages: raw.totalPages || 1,
      hasNextPage: Boolean(raw.hasNextPage),
      hasPrevPage: Boolean(raw.hasPrevPage),
    };
  }

  if (Array.isArray(raw)) {
    return {
      data: raw,
      page: 1,
      limit: raw.length,
      total: raw.length,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false,
    };
  }

  return {
    data: [],
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  };
}

export async function getMarketplaceCategories() {
  const response = await marketplaceApi.get('/categories');
  return unwrap<MarketplaceCategory[]>(response);
}

export async function getMarketplaceProducts(params?: ListProductsParams) {
  const response = await marketplaceApi.get('/products', { params });
  return normalizeProductsResponse(response);
}

export async function getMarketplaceProduct(productId: string) {
  const response = await marketplaceApi.get(`/products/${productId}`);
  return unwrap<MarketplaceProduct>(response);
}

export async function getMarketplaceCart() {
  const response = await marketplaceApi.get('/cart');

  const cart = unwrap<MarketplaceCart>(response);

  return {
    ...cart,
    items: cart?.items || [],
    totalAmount: Number(cart?.totalAmount || 0),
  };
}

export async function addMarketplaceCartItems(
  items: Array<{
    productId: string;
    quantity: number;
    variantId?: string;
    sizeId?: string;
    colorId?: string;
    selectedSize?: string;
    selectedColor?: string;
  }>
) {
  const response = await marketplaceApi.post('/cart/items', {
    items: items.map(item => ({
      productId: item.productId,
      quantity: item.quantity,
      sizeId: item.sizeId,
      colorId: item.colorId,
    })),
  });
  return unwrap<MarketplaceCart>(response);
}

export async function updateMarketplaceCartItem(itemId: string, quantity: number) {
  const response = await marketplaceApi.put(`/cart/items/${itemId}`, {
    quantity,
  });

  return unwrap<MarketplaceCart>(response);
}

export async function removeMarketplaceCartItem(itemId: string) {
  const response = await marketplaceApi.delete(`/cart/items/${itemId}`);
  return unwrap(response);
}

export async function clearMarketplaceCart() {
  const response = await marketplaceApi.delete('/cart/clear');
  return unwrap(response);
}

export async function getMarketplaceOrders(params?: ListOrdersParams) {
  const response = await marketplaceApi.get('/orders', { params });
  return normalizeOrdersResponse(response);
}

export async function getMyMarketplaceProducts() {
  const response = await marketplaceApi.get('/products/my');
  return unwrap<MarketplaceProduct[]>(response);
}

export async function createMarketplaceProduct(payload: CreateMarketplaceProductPayload) {
  const response = await marketplaceApi.post('/products', payload);
  return unwrap<MarketplaceProduct>(response);
}

export async function updateMarketplaceProduct(
  productId: string,
  payload: UpdateMarketplaceProductPayload
) {
  const response = await marketplaceApi.put(`/products/${productId}`, payload);
  return unwrap<MarketplaceProduct>(response);
}

export async function deleteMarketplaceProduct(productId: string) {
  const response = await marketplaceApi.delete(`/products/${productId}`);
  return unwrap(response);
}

export async function toggleMarketplaceProductLike(productId: string) {
  const response = await marketplaceApi.post(`/products/${productId}/like/toggle`);
  return unwrap<MarketplaceProductLikeResponse>(response);
}

export async function toggleMarketplaceProductWishlist(productId: string) {
  const response = await marketplaceApi.post(`/products/${productId}/wishlist/toggle`);
  return unwrap<MarketplaceProductWishlistResponse>(response);
}

export async function getMyMarketplaceWishlist(params?: ListOrdersParams) {
  const response = await marketplaceApi.get('/products/wishlist/my', { params });
  return normalizeProductsResponse(response);
}

export type MarketplaceColor = {
  id: string;
  name: string;
  hexCode?: string;
};

export async function getMarketplaceSizes(search?: string) {
  const response = await marketplaceApi.get('/sizes/all', {
    params: search ? { search } : undefined,
  });

  return unwrap<MarketplaceSize[]>(response);
}

export async function getMarketplaceColors(search?: string) {
  const response = await marketplaceApi.get('/colors/all', {
    params: search ? { search } : undefined,
  });

  return unwrap<MarketplaceColor[]>(response);
}

// Add these to src/services/marketplace.ts

export type MarketplaceOrderStatus =
  | 'pending'
  | 'paid'
  | 'fulfilled'
  | 'cancelled'
  | 'failed'
  | 'processing'
  | string;

export type MarketplaceShippingAddress = {
  country?: string;
  city?: string;
  district?: string;
  street?: string;
  phone?: string;
};

export type MarketplaceOrdersResponse = {
  data: MarketplaceOrder[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
};

function normalizeOrdersResponse(response: any): MarketplaceOrdersResponse {
  const raw = response?.data ?? response;
  const data = Array.isArray(raw?.data) ? raw.data : Array.isArray(raw) ? raw : [];

  const paginationSource =
    raw && !Array.isArray(raw)
      ? raw
      : data.find(
          (item: MarketplaceOrder) =>
            item.page ||
            item.limit ||
            item.total ||
            item.totalPages ||
            typeof item.hasNextPage !== 'undefined'
        );

  return {
    data,
    page: Number(paginationSource?.page || 1),
    limit: Number(paginationSource?.limit || data.length || 20),
    total: Number(paginationSource?.total ?? data.length),
    totalPages: Number(paginationSource?.totalPages || 1),
    hasNextPage: Boolean(paginationSource?.hasNextPage),
    hasPrevPage: Boolean(paginationSource?.hasPrevPage),
  };
}

function unwrapMarketplaceResponse<T>(response: any): T {
  return response?.data?.data ?? response?.data ?? response;
}

export async function getMarketplaceOrderById(orderId: string) {
  const response = await marketplaceApi.get(`/orders/${orderId}`);
  return unwrapMarketplaceResponse<MarketplaceOrder>(response);
}

export async function updateMarketplaceOrderStatus(
  orderId: string,
  status: MarketplaceOrderStatus
) {
  const response = await marketplaceApi.patch(`/orders/${orderId}/status`, {
    status,
  });

  return unwrapMarketplaceResponse<{
    id: string;
    status: MarketplaceOrderStatus;
  }>(response);
}

export async function reconcileMarketplacePayment(orderId: string) {
  const response = await marketplaceApi.post(`/payments/reconcile/${orderId}`);

  return unwrapMarketplaceResponse<any>(response);
}

export type MarketplaceCheckoutPayload = {
  shippingAddress: {
    country: string;
    city: string;
    district: string;
    street: string;
    phone: string;
  };
  notes?: string;
  phone: string;
  provider: 'IREMBO' | 'MTN_RWANDA' | 'AIRTEL_RWANDA';
};

export async function checkoutMarketplaceCart(payload: MarketplaceCheckoutPayload) {
  const response = await marketplaceApi.post('/cart/checkout', payload);
  return unwrap<MarketplaceOrder>(response);
}

export async function createMarketplacePayment(payload: CreateMarketplacePaymentPayload) {
  const response = await marketplaceApi.post('/payments/create', payload, {
    baseURL: `${API_BASE_URL}/v1`,
  });

  return unwrap<MarketplacePayment>(response);
}

export async function pollMarketplacePayment(paymentId: string) {
  const response = await marketplaceApi.get(`/payments/poll/${paymentId}`, {
    baseURL: `${API_BASE_URL}/v1`,
  });

  return unwrap<MarketplacePayment>(response);
}

export type MarketplaceOrderUserProfile = {
  id?: string;
  user_id?: string;
  first_name?: string;
  last_name?: string;
  avatar_url?: string;
  headline?: string;
};

export type MarketplaceOrderShippingAddress = {
  country?: string;
  city?: string;
  district?: string;
  street?: string;
  phone?: string;
};

export type MarketplaceOrderProductGalleryItem = {
  imageUrl?: string;
  imageId?: string;
};

export type MarketplaceOrderProductVariant = {
  id?: string;
  sizeId?: string;
  colorId?: string;
  price?: number;
  variant_quantity?: number;
  quantity?: number;
  imageUrl?: string;
  imageId?: string;
  size?: {
    id?: string;
    name?: string;
  };
  color?: {
    id?: string;
    name?: string;
  };
};

export type MarketplaceOrderProduct = {
  id?: string;
  title?: string;
  description?: string;
  price?: number;
  gallery?: MarketplaceOrderProductGalleryItem[];
  variants?: MarketplaceOrderProductVariant[];
  material?: string;
  deliveryInfo?: string;
  creativeProfileId?: string;
};

export type MarketplaceOrderItem = {
  id: string;
  orderId?: string;
  productId?: string;
  product?: MarketplaceOrderProduct;
  quantity: number;
  sizeId?: string;
  colorId?: string;
  unitPrice?: number;
  subtotal?: number;
};

export type MarketplaceOrder = {
  id: string;
  userId?: string;
  userProfile?: MarketplaceOrderUserProfile;
  status?: string;
  totalAmount?: number;
  shippingAddress?: MarketplaceOrderShippingAddress;
  notes?: string;
  items?: MarketplaceOrderItem[];
  createdAt?: string;
  updatedAt?: string;

  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
  hasNextPage?: boolean;
  hasPrevPage?: boolean;
};

export type MarketplaceMyOrdersResponse = {
  data: MarketplaceOrder[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
};

function normalizeMyOrdersResponse(response: any): MarketplaceMyOrdersResponse {
  const raw = response?.data ?? response;

  const orders = Array.isArray(raw?.data) ? raw.data : Array.isArray(raw) ? raw : [];

  const paginationSource =
    !Array.isArray(raw) && raw
      ? raw
      : orders.find(
          (order: MarketplaceOrder) =>
            order.page ||
            order.limit ||
            order.total ||
            order.totalPages ||
            typeof order.hasNextPage !== 'undefined' ||
            typeof order.hasPrevPage !== 'undefined'
        );

  return {
    data: orders,
    page: Number(paginationSource?.page || 1),
    limit: Number(paginationSource?.limit || 20),
    total: Number(paginationSource?.total ?? orders.length),
    totalPages: Number(paginationSource?.totalPages || 1),
    hasNextPage: Boolean(paginationSource?.hasNextPage),
    hasPrevPage: Boolean(paginationSource?.hasPrevPage),
  };
}

export async function getMyMarketplaceOrders(params?: { page?: number; limit?: number }) {
  const response = await marketplaceApi.get('/orders/my', {
    params: {
      page: params?.page || 1,
      limit: params?.limit || 20,
    },
  });

  return normalizeMyOrdersResponse(response);
}
