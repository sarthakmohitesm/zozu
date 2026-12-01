'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  storefrontApi,
  adminApi,
  ProductPayload,
  CreateOrderPayload,
  WishlistItem,
} from '../lib/api';
import { POPULAR_PRODUCTS } from '../data/products';

export const QUERY_KEYS = {
  products: ['products'] as const,
  wishlist: ['wishlist'] as const,
  adminProducts: ['admin', 'products'] as const,
  adminOrders: ['admin', 'orders'] as const,
};

// ==================== STOREFRONT HOOKS ====================

export function useProductsQuery() {
  return useQuery({
    queryKey: QUERY_KEYS.products,
    queryFn: storefrontApi.getProducts,
    placeholderData: POPULAR_PRODUCTS,
    staleTime: 2 * 60 * 1000, // 2 minutes fresh cache for instant storefront rendering
  });
}

export function useWishlistQuery() {
  return useQuery({
    queryKey: QUERY_KEYS.wishlist,
    queryFn: storefrontApi.getWishlist,
    staleTime: 2 * 60 * 1000,
  });
}

export function useToggleWishlistMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: storefrontApi.toggleWishlist,
    onMutate: async (variables) => {
      await queryClient.cancelQueries({ queryKey: QUERY_KEYS.wishlist });
      const previous = queryClient.getQueryData<WishlistItem[]>(QUERY_KEYS.wishlist);

      queryClient.setQueryData<WishlistItem[]>(QUERY_KEYS.wishlist, (old = []) => {
        const exists = old.some((item) => item.productId === variables.productId);
        if (exists) {
          return old.filter((item) => item.productId !== variables.productId);
        }
        return [
          ...old,
          {
            productId: variables.productId,
            name: variables.name,
            brand: variables.brand,
            price: variables.price,
            image: variables.image,
          },
        ];
      });

      return { previous };
    },
    onSuccess: (data) => {
      if (data.items) {
        queryClient.setQueryData(QUERY_KEYS.wishlist, data.items);
      }
    },
    onError: (_err, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(QUERY_KEYS.wishlist, context.previous);
      }
    },
  });
}

export function useCreateOrderMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateOrderPayload) => storefrontApi.createOrder(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminOrders });
    },
  });
}

// ==================== ADMIN HOOKS ====================

export function useAdminLoginMutation() {
  return useMutation({
    mutationFn: adminApi.login,
  });
}

export function useAdminProductsQuery(enabled = true) {
  return useQuery({
    queryKey: QUERY_KEYS.adminProducts,
    queryFn: adminApi.getProducts,
    enabled,
    staleTime: 60 * 1000,
  });
}

export function useAdminOrdersQuery(enabled = true) {
  return useQuery({
    queryKey: QUERY_KEYS.adminOrders,
    queryFn: adminApi.getOrders,
    enabled,
    staleTime: 30 * 1000,
  });
}

export function useCreateProductMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: ProductPayload) => adminApi.createProduct(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminProducts });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.products });
    },
  });
}

export function useUpdateProductMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ProductPayload }) =>
      adminApi.updateProduct(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminProducts });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.products });
    },
  });
}

export function useDeleteProductMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => adminApi.deleteProduct(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminProducts });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.products });
    },
  });
}

export function useUploadImageMutation() {
  return useMutation({
    mutationFn: (file: File) => adminApi.uploadImage(file),
  });
}

export function useUpdateOrderStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      adminApi.updateOrderStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminOrders });
    },
  });
}

export function useDispatchOrderMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      trackingId,
      courierName,
    }: {
      id: string;
      trackingId: string;
      courierName: string;
    }) => adminApi.dispatchOrder(id, { trackingId, courierName }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminOrders });
    },
  });
}

export function useDeleteOrderMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => adminApi.deleteOrder(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminOrders });
    },
  });
}
