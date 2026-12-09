import api from '../index';
import { BookModel, CoverType } from '../../models/book';
import { CartItem } from '../../store/reducers/cart';

export interface CartApiResponse {
  books: BookModel[]
  items: CartItem[]
  variantIds: string[]
}

const GUEST_CART_STORAGE_KEY = 'guest_cart';

export const readGuestCart = (): CartItem[] => {
  try {
    const raw = localStorage.getItem(GUEST_CART_STORAGE_KEY);

    if (!raw) return [];

    const parsed = JSON.parse(raw);

    if (!Array.isArray(parsed)) return [];

    return parsed.filter(
      (item): item is CartItem =>
        Boolean(item?.cartId) &&
        ((Number(item?.hardCoverCount) || 0) > 0 || (Number(item?.paperCoverCount) || 0) > 0),
    );
  } catch (error) {
    console.error('Error >> ', error);
    return [];
  }
};

export const writeGuestCart = (items: CartItem[]): void => {
  try {
    if (!items || items.length === 0) {
      localStorage.removeItem(GUEST_CART_STORAGE_KEY);
      return;
    }

    localStorage.setItem(GUEST_CART_STORAGE_KEY, JSON.stringify(items));
  } catch (error) {
    console.error('Error >> ', error);
  }
};

export const clearGuestCart = (): void => {
  try {
    localStorage.removeItem(GUEST_CART_STORAGE_KEY);
  } catch (error) {
    console.error('Error >> ', error);
  }
};

export const getCartApi = async (): Promise<CartApiResponse> => {
  const { data } = await api.get<CartApiResponse>('/cart');
  return data;
};

export const upsertCartItemApi = async (payload: {
  variantId?: string
  bookId?: string
  coverType?: CoverType
  quantity?: number
  delta?: number
}): Promise<CartApiResponse> => {
  const { data } = await api.put<CartApiResponse>('/cart/item', payload);
  return data;
};

export const removeCartItemApi = async (payload: {
  variantId?: string
  bookId?: string
  coverType?: CoverType
}): Promise<CartApiResponse> => {
  if (payload.variantId) {
    const { data } = await api.delete<CartApiResponse>(`/cart/item/${payload.variantId}`);
    return data;
  }

  const { data } = await api.delete<CartApiResponse>('/cart/item', {
    params: {
      bookId: payload.bookId,
      coverType: payload.coverType,
    },
  });
  return data;
};

export const mergeCartApi = async (items: CartItem[]): Promise<CartApiResponse> => {
  const { data } = await api.post<CartApiResponse>('/cart/merge', { items });
  return data;
};

export const previewGuestCartApi = async (items: CartItem[]): Promise<CartApiResponse> => {
  const { data } = await api.post<CartApiResponse>('/cart/guest', { items });
  return data;
};
