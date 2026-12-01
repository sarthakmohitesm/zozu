import { Product } from '../types';

// Base URL configured via Frontend/.env (NEXT_PUBLIC_API_BASE_URL=/api)
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || '/api';

export interface AdminProduct {
  _id: string;
  productId: string;
  name: string;
  brand: string;
  category: string;
  price: number;
  originalPrice?: number;
  discount?: string;
  rating: number;
  reviewsCount: string;
  image: string;
  badge?: string;
  tagline?: string;
  inStock: boolean;
}

export interface AdminOrder {
  _id: string;
  orderId: string;
  customer: {
    fullName: string;
    phone: string;
    address: string;
    city: string;
    pinCode: string;
  };
  items: {
    productId?: string;
    name: string;
    brand?: string;
    price: number;
    quantity: number;
    image?: string;
  }[];
  subtotal: number;
  shippingFee: number;
  totalAmount: number;
  paymentMethod: string;
  status: 'Payment Pending' | 'Pending' | 'Processing' | 'Dispatched' | 'Delivered' | 'Cancelled';
  trackingId?: string;
  courierName?: string;
  createdAt: string;
}

export interface WishlistItem {
  _id?: string;
  productId: string;
  name?: string;
  brand?: string;
  price?: number;
  image?: string;
}

export interface CreateOrderPayload {
  customer: {
    fullName: string;
    phone: string;
    address: string;
    city: string;
    pinCode: string;
  };
  items: {
    productId: string;
    name: string;
    brand: string;
    price: number;
    quantity: number;
    image: string;
  }[];
  subtotal: number;
  shippingFee: number;
  totalAmount: number;
  paymentMethod: string;
}

export interface ProductPayload {
  name: string;
  brand: string;
  category: string;
  price: number;
  originalPrice?: number;
  discount?: string;
  rating: number;
  reviewsCount: string;
  image: string;
  badge?: string;
  tagline?: string;
  inStock: boolean;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function getAdminToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('admin_token');
}

async function apiRequest<T>(
  endpoint: string,
  options: RequestInit & { requireAuth?: boolean } = {}
): Promise<T> {
  const { requireAuth = false, headers: customHeaders, ...restOptions } = options;
  const headers = new Headers(customHeaders);

  if (!(restOptions.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (requireAuth) {
    const token = getAdminToken();
    if (!token) {
      throw new ApiError('Unauthorized: No admin token', 401);
    }
    headers.set('Authorization', `Bearer ${token}`);
  }

  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const res = await fetch(`${API_BASE_URL}${normalizedEndpoint}`, {
    ...restOptions,
    headers,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new ApiError(data.error || `Request failed (${res.status})`, res.status);
  }

  return data as T;
}

// ==================== PUBLIC STOREFRONT API ====================

export const storefrontApi = {
  getProducts: () => apiRequest<Product[]>('/products'),

  getWishlist: () => apiRequest<WishlistItem[]>('/wishlist'),

  toggleWishlist: (payload: {
    productId: string;
    name?: string;
    brand?: string;
    price?: number;
    image?: string;
  }) =>
    apiRequest<{ action: 'added' | 'removed'; productId: string; items: WishlistItem[] }>(
      '/wishlist/toggle',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  createOrder: (payload: CreateOrderPayload) =>
    apiRequest<{ success: boolean; orderId: string; message: string }>('/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

// ==================== ADMIN API ====================

export const adminApi = {
  login: (credentials: { username: string; password: string }) =>
    apiRequest<{ token: string; message: string }>('/admin/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    }),

  getProducts: () => apiRequest<AdminProduct[]>('/admin/products', { requireAuth: true }),

  createProduct: (payload: ProductPayload) =>
    apiRequest<AdminProduct>('/admin/products', {
      method: 'POST',
      requireAuth: true,
      body: JSON.stringify(payload),
    }),

  updateProduct: (id: string, payload: ProductPayload) =>
    apiRequest<AdminProduct>(`/admin/products/${id}`, {
      method: 'PUT',
      requireAuth: true,
      body: JSON.stringify(payload),
    }),

  deleteProduct: (id: string) =>
    apiRequest<{ message: string }>(`/admin/products/${id}`, {
      method: 'DELETE',
      requireAuth: true,
    }),

  uploadImage: (file: File) => {
    const formData = new FormData();
    formData.append('image', file);
    return apiRequest<{ imageUrl: string; filename: string; message: string }>('/admin/upload', {
      method: 'POST',
      requireAuth: true,
      body: formData,
    });
  },

  getOrders: () => apiRequest<AdminOrder[]>('/admin/orders', { requireAuth: true }),

  updateOrderStatus: (id: string, status: string) =>
    apiRequest<AdminOrder>(`/admin/orders/${id}/status`, {
      method: 'PUT',
      requireAuth: true,
      body: JSON.stringify({ status }),
    }),

  dispatchOrder: (id: string, payload: { trackingId: string; courierName: string }) =>
    apiRequest<AdminOrder>(`/admin/orders/${id}/dispatch`, {
      method: 'PUT',
      requireAuth: true,
      body: JSON.stringify(payload),
    }),

  deleteOrder: (id: string) =>
    apiRequest<{ message: string }>(`/admin/orders/${id}`, {
      method: 'DELETE',
      requireAuth: true,
    }),
};
