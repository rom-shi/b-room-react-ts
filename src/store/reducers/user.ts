import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { UserModel } from '../../models/user';
import { getUser } from '../../api/services/users';

interface IUserState {
  error?: string
  openedFilter: string
  status: 'init' | 'loading' | 'error' | 'success'
  user: UserModel | null
}

const initialState: IUserState = {
  openedFilter: '',
  status: 'init',
  user: null,
};

const user = createSlice({
  name: 'user',
  initialState,
  reducers: {
    putUser(state, action: PayloadAction<UserModel>) {
      state.user = action.payload;
    },
    putRateBook(state, action: PayloadAction<string>) {
      if (state.user) state.user.ratedBooks = [...state.user.ratedBooks, action.payload];
    },
    logoutUser(state) {
      state.user = null;
    },
    addFavoriteBook(state, action: PayloadAction<{ id: string }>) {
      if (state.user === null) return;
      state.user.favoriteBooks = [...state.user.favoriteBooks, action.payload.id];
    },
    removeFavoriteBook(state, action: PayloadAction<{ id: string }>) {
      if (state.user === null) return;
      state.user.favoriteBooks = state.user.favoriteBooks.filter((id) => id !== action.payload.id);
    },
    purgeDeletedBookFromUser(
      state,
      action: PayloadAction<{ bookId: string; variantIds?: string[] }>,
    ) {
      if (state.user === null) return;
      const { bookId, variantIds = [] } = action.payload;
      state.user.favoriteBooks = state.user.favoriteBooks.filter((id) => id !== bookId);
      state.user.ratedBooks = state.user.ratedBooks.filter((id) => id !== bookId);
      if (state.user.userRatings && bookId in state.user.userRatings) {
        delete state.user.userRatings[bookId];
      }
      if (variantIds.length > 0) {
        const variantSet = new Set(variantIds);
        state.user.cartBooks = state.user.cartBooks.filter((id) => !variantSet.has(id));
      }
    },
    setOpenedFilter(state, action: PayloadAction<string>) {
      state.openedFilter = action.payload;
    },
    putUserCartBooks(state, action: PayloadAction<string[]>) {
      if (state.user) {
        state.user.cartBooks = action.payload;
      }
    },
    putUserFavoriteBooks(state, action: PayloadAction<string[]>) {
      if (state.user) {
        state.user.favoriteBooks = action.payload;
      }
    },
  },
  extraReducers: (builder) => builder
    .addCase(loadUserThunk.pending, (state) => {
      state.status = 'loading';
    })
    .addCase(loadUserThunk.fulfilled, (state, action) => {
      state.status = 'success';
      state.user = action.payload;
    })
    .addCase(loadUserThunk.rejected, (state) => {
      state.status = 'error';
      state.user = null;
    }),
});

export const loadUserThunk = createAsyncThunk('user/get', async () => {
  const response = await getUser();
  return response.data;
});

export const {
  addFavoriteBook,
  logoutUser,
  purgeDeletedBookFromUser,
  putRateBook,
  putUser,
  putUserCartBooks,
  putUserFavoriteBooks,
  removeFavoriteBook,
  setOpenedFilter,
} = user.actions;

export default user.reducer;
