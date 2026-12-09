import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { CoverType } from '../../models/book';
import {
  clearGuestCart,
  getCartApi,
  mergeCartApi,
  previewGuestCartApi,
  readGuestCart,
  removeCartItemApi,
  upsertCartItemApi,
  writeGuestCart,
} from '../../api/services/cart';
import { deleteCartBooks, putCartBooks, setCartBooksStatus } from './book';
import { logoutUser, putUserCartBooks } from './user';

export type CartItem = {
  cartId: string
  hardCoverCount: number
  paperCoverCount: number
  hardVariantId?: string
  paperVariantId?: string
}

interface ICartState {
  cartItems: CartItem[]
}

const initialState: ICartState = {
  cartItems: [],
};

type CartCoverPayload = {
  id: string
  view: CoverType
  variantId?: string
};

const cart = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    setCartItems(state, action: PayloadAction<CartItem[]>) {
      state.cartItems = action.payload;
    },
    clearCart(state) {
      state.cartItems = [];
    },
    putCart(state, action: PayloadAction<CartCoverPayload>) {
      const existing = state.cartItems.find((item) => item.cartId === action.payload.id);
      if (existing) {
        if (action.payload.view === 'hard') {
          existing.hardCoverCount += 1;
          if (action.payload.variantId) {
            existing.hardVariantId = action.payload.variantId;
          }
          return;
        }
        if (action.payload.view === 'paper') {
          existing.paperCoverCount += 1;
          if (action.payload.variantId) {
            existing.paperVariantId = action.payload.variantId;
          }
          return;
        }
      }

      const newItem: CartItem = {
        cartId: action.payload.id,
        hardCoverCount: action.payload.view === 'hard' ? 1 : 0,
        paperCoverCount: action.payload.view === 'paper' ? 1 : 0,
      };
      if (action.payload.variantId) {
        if (action.payload.view === 'hard') {
          newItem.hardVariantId = action.payload.variantId;
        } else {
          newItem.paperVariantId = action.payload.variantId;
        }
      }

      state.cartItems = [...state.cartItems, newItem];
    },
    increaseCart(state, action: PayloadAction<CartCoverPayload>) {
      if (action.payload.view === 'hard') {
        return {
          ...state,
          cartItems: state.cartItems.map((book) => {
            if (book.cartId !== action.payload.id) return book;
            const updated: CartItem = { ...book, hardCoverCount: book.hardCoverCount + 1 };
            if (action.payload.variantId) {
              updated.hardVariantId = action.payload.variantId;
            }
            return updated;
          }),
        };
      }

      if (action.payload.view === 'paper') {
        return {
          ...state,
          cartItems: state.cartItems.map((book) => {
            if (book.cartId !== action.payload.id) return book;
            const updated: CartItem = { ...book, paperCoverCount: book.paperCoverCount + 1 };
            if (action.payload.variantId) {
              updated.paperVariantId = action.payload.variantId;
            }
            return updated;
          }),
        };
      }
    },
    decreaseCart(state, action: PayloadAction<CartCoverPayload>) {
      if (action.payload.view === 'hard') {
        return {
          ...state,
          cartItems: state.cartItems.map((book) => {
            return (book.cartId === action.payload.id && (
              (book.hardCoverCount > 0 && book.paperCoverCount > 0) ||
              (book.hardCoverCount > 1 && book.paperCoverCount === 0)
            )
              ? { ...book, hardCoverCount: book.hardCoverCount - 1 }
              : book
            );
          }),
        };
      }
      if (action.payload.view === 'paper') {
        return {
          ...state,
          cartItems: state.cartItems.map((book) => {
            return (book.cartId === action.payload.id && (
              (book.paperCoverCount > 0 && book.hardCoverCount > 0) ||
              (book.paperCoverCount > 1 && book.hardCoverCount === 0)
            )
              ? { ...book, paperCoverCount: book.paperCoverCount - 1 }
              : book
            );
          }),
        };
      }
    },
    deleteCart(state, action: PayloadAction<CartCoverPayload>) {
      const target = state.cartItems.find((item) => item.cartId === action.payload.id);
      if (!target) return;

      if (action.payload.view === 'hard') {
        target.hardCoverCount = 0;
      } else {
        target.paperCoverCount = 0;
      }

      if (target.hardCoverCount <= 0 && target.paperCoverCount <= 0) {
        state.cartItems = state.cartItems.filter((item) => item.cartId !== action.payload.id);
      }
    },
    removeBookFromCartState(state, action: PayloadAction<string>) {
      state.cartItems = state.cartItems.filter((item) => item.cartId !== action.payload);
    },
  },
  extraReducers: (builder) => builder.addCase(logoutUser, (state) => {
    state.cartItems = [];
  }),
});

const isAuthenticatedSession = (): boolean => Boolean(localStorage.getItem('token'));

type RootCartStateSlice = {
  cartSlice: ICartState
};

export const hydrateOrMergeCartThunk = createAsyncThunk<void, void, { state: RootCartStateSlice }>(
  'cart/hydrateOrMerge',
  async (_, { dispatch, getState }) => {
    const storedGuest = readGuestCart();
    const inMemoryItems = getState().cartSlice.cartItems;

    if (!isAuthenticatedSession()) {
      const guestItems = inMemoryItems.length > 0 ? inMemoryItems : storedGuest;
      if (guestItems.length > 0 && inMemoryItems.length === 0) {
        dispatch(cart.actions.setCartItems(guestItems));
      }
      if (guestItems.length > 0) {
        try {
          const response = await previewGuestCartApi(guestItems);
          dispatch(cart.actions.setCartItems(response.items));
          dispatch(putCartBooks(response.books));
          dispatch(setCartBooksStatus('success'));
        } catch (error) {
          console.error('Error previewing guest cart >> ', error);
        }
      }
      return;
    }

    try {
      const response =
        storedGuest.length > 0
          ? await mergeCartApi(storedGuest)
          : await getCartApi();
      clearGuestCart();
      dispatch(cart.actions.setCartItems(response.items));
      dispatch(putCartBooks(response.books));
      dispatch(setCartBooksStatus('success'));
      dispatch(putUserCartBooks(response.variantIds));
    } catch (error) {
      console.error('Error syncing cart >> ', error);
    }
  },
);

export const loadCartThunk = createAsyncThunk<void, void, { state: RootCartStateSlice }>(
  'cart/load',
  async (_, { dispatch, getState }) => {
    dispatch(setCartBooksStatus('loading'));

    if (!isAuthenticatedSession()) {
      const inMemoryItems = getState().cartSlice.cartItems;
      const storedGuest = readGuestCart();
      const guestItems = inMemoryItems.length > 0 ? inMemoryItems : storedGuest;

      if (guestItems.length === 0) {
        dispatch(putCartBooks([]));
        dispatch(setCartBooksStatus('success'));
        return;
      }

      try {
        const response = await previewGuestCartApi(guestItems);
        dispatch(cart.actions.setCartItems(response.items));
        dispatch(putCartBooks(response.books));
        dispatch(setCartBooksStatus('success'));
      } catch (error) {
        dispatch(setCartBooksStatus('error'));
        console.error('Error loading guest cart >> ', error);
      }
      return;
    }

    try {
      const response = await getCartApi();
      dispatch(cart.actions.setCartItems(response.items));
      dispatch(putCartBooks(response.books));
      dispatch(putUserCartBooks(response.variantIds));
      dispatch(setCartBooksStatus('success'));
    } catch (error) {
      dispatch(setCartBooksStatus('error'));
      console.error('Error loading cart >> ', error);
    }
  },
);

export const syncAddToCart = createAsyncThunk<
  void,
  { bookId: string; view: CoverType; variantId?: string },
  { state: RootCartStateSlice }
>('cart/syncAdd', async ({ bookId, view, variantId }, { dispatch, getState }) => {
  const snapshot = getState().cartSlice.cartItems;
  dispatch(cart.actions.putCart({ id: bookId, view, variantId }));

  if (!isAuthenticatedSession()) {
    writeGuestCart(getState().cartSlice.cartItems);
    return;
  }

  try {
    const response = await upsertCartItemApi({
      variantId,
      bookId,
      coverType: view,
      delta: 1,
    });
    dispatch(cart.actions.setCartItems(response.items));
    dispatch(putCartBooks(response.books));
    dispatch(putUserCartBooks(response.variantIds));
  } catch (error) {
    dispatch(cart.actions.setCartItems(snapshot));
    console.error('Error adding cart item >> ', error);
  }
});

export const syncIncreaseCart = createAsyncThunk<
  void,
  { bookId: string; view: CoverType; variantId?: string },
  { state: RootCartStateSlice }
>('cart/syncIncrease', async ({ bookId, view, variantId }, { dispatch, getState }) => {
  const snapshot = getState().cartSlice.cartItems;
  const existingBefore = snapshot.find((i) => i.cartId === bookId);
  if (!existingBefore) {
    await dispatch(syncAddToCart({ bookId, view, variantId }));
    return;
  }

  dispatch(cart.actions.increaseCart({ id: bookId, view, variantId }));

  const updated = getState().cartSlice.cartItems.find((i) => i.cartId === bookId);
  if (!updated) return;

  if (!isAuthenticatedSession()) {
    writeGuestCart(getState().cartSlice.cartItems);
    return;
  }

  const resolvedVariantId =
    variantId ?? (view === 'hard' ? updated.hardVariantId : updated.paperVariantId);
  const nextQty = view === 'hard' ? updated.hardCoverCount : updated.paperCoverCount;

  try {
    const response = await upsertCartItemApi({
      variantId: resolvedVariantId,
      bookId,
      coverType: view,
      quantity: nextQty,
    });
    dispatch(cart.actions.setCartItems(response.items));
    dispatch(putCartBooks(response.books));
    dispatch(putUserCartBooks(response.variantIds));
  } catch (error) {
    dispatch(cart.actions.setCartItems(snapshot));
    console.error('Error increasing cart item >> ', error);
  }
});

export const syncDecreaseCart = createAsyncThunk<
  void,
  { bookId: string; view: CoverType; variantId?: string },
  { state: RootCartStateSlice }
>('cart/syncDecrease', async ({ bookId, view, variantId }, { dispatch, getState }) => {
  const before = getState().cartSlice.cartItems.find((i) => i.cartId === bookId);
  if (!before) return;
  const prevQty = view === 'hard' ? before.hardCoverCount : before.paperCoverCount;

  dispatch(cart.actions.decreaseCart({ id: bookId, view, variantId }));

  const after = getState().cartSlice.cartItems.find((i) => i.cartId === bookId);
  const nextQty = after ? (view === 'hard' ? after.hardCoverCount : after.paperCoverCount) : 0;
  if (nextQty === prevQty) return;

  if (!isAuthenticatedSession()) {
    writeGuestCart(getState().cartSlice.cartItems);
    return;
  }

  const resolvedVariantId =
    variantId ?? (view === 'hard' ? before.hardVariantId : before.paperVariantId);

  try {
    const response =
      nextQty <= 0
        ? await removeCartItemApi({ variantId: resolvedVariantId, bookId, coverType: view })
        : await upsertCartItemApi({
          variantId: resolvedVariantId,
          bookId,
          coverType: view,
          quantity: nextQty,
        });
    dispatch(cart.actions.setCartItems(response.items));
    dispatch(putCartBooks(response.books));
    dispatch(putUserCartBooks(response.variantIds));
  } catch (error) {
    console.error('Error decreasing cart item >> ', error);
  }
});

export const syncDeleteCartCover = createAsyncThunk<
  void,
  { bookId: string; view: CoverType; variantId?: string },
  { state: RootCartStateSlice }
>('cart/syncDeleteCover', async ({ bookId, view, variantId }, { dispatch, getState }) => {
  const before = getState().cartSlice.cartItems.find((i) => i.cartId === bookId);
  const resolvedVariantId =
    variantId ?? (view === 'hard' ? before?.hardVariantId : before?.paperVariantId);

  dispatch(cart.actions.deleteCart({ id: bookId, view, variantId }));

  const stillInCart = getState().cartSlice.cartItems.some((i) => i.cartId === bookId);
  if (!stillInCart) {
    dispatch(deleteCartBooks(bookId));
  }

  if (!isAuthenticatedSession()) {
    writeGuestCart(getState().cartSlice.cartItems);
    return;
  }

  try {
    const response = await removeCartItemApi({
      variantId: resolvedVariantId,
      bookId,
      coverType: view,
    });
    dispatch(cart.actions.setCartItems(response.items));
    dispatch(putCartBooks(response.books));
    dispatch(putUserCartBooks(response.variantIds));
  } catch (error) {
    console.error('Error deleting cart cover >> ', error);
  }
});

export const {
  clearCart,
  decreaseCart,
  deleteCart,
  increaseCart,
  putCart,
  removeBookFromCartState,
  setCartItems,
} = cart.actions;

export default cart.reducer;
