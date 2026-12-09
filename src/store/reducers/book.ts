import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { BookModel } from '../../models/book';
import { GenreModel } from '../../models/genre';
import { IRequestState } from '../../models/request';
import {
  getBookByIdApi,
  getCatalogBooksApi,
  getRecommendationsApi,
} from '../../api/services/books';
import { getGenresApi } from '../../api/services/genres';
import { getFavoriteBooksApi } from '../../api/services/users';
import { logoutUser, putUserFavoriteBooks } from './user';

export type AsyncSliceStatus = 'init' | 'loading' | 'error' | 'success';

interface IBooksState {
  cartBooks: BookModel[]
  cartBooksStatus: AsyncSliceStatus
  catalogBooks: BookModel[]
  catalogStatus: AsyncSliceStatus
  currentPage: number
  favoriteBooks: BookModel[]
  favoriteStatus: AsyncSliceStatus
  genres: GenreModel[]
  genresStatus: AsyncSliceStatus
  maxPrice: number
  minPrice: number
  oneBook: BookModel | null
  oneBookStatus: AsyncSliceStatus
  recomendationBook: BookModel[]
  status: AsyncSliceStatus
  totalBooks: number
}

const initialState: IBooksState = {
  cartBooks: [],
  cartBooksStatus: 'init',
  catalogBooks: [],
  catalogStatus: 'init',
  currentPage: 0,
  favoriteBooks: [],
  favoriteStatus: 'init',
  genres: [],
  genresStatus: 'init',
  maxPrice: 0,
  minPrice: 0,
  oneBook: null,
  oneBookStatus: 'init',
  recomendationBook: [],
  status: 'init',
  totalBooks: 0,
};

const book = createSlice({
  name: 'book',
  initialState,
  reducers: {
    putCatalogBooks(state, action: PayloadAction<BookModel[]>) {
      state.catalogBooks = action.payload;
    },
    putCartBooks(state, action: PayloadAction<BookModel[]>) {
      state.cartBooks = action.payload;
    },
    setCartBooksStatus(state, action: PayloadAction<AsyncSliceStatus>) {
      state.cartBooksStatus = action.payload;
      state.status = action.payload;
    },
    deleteCartBooks(state, action: PayloadAction<string>) {
      const index = state.cartBooks.findIndex((item) => item.bookId === action.payload);
      if (index !== -1) {
        state.cartBooks.splice(index, 1);
      }
    },
    putFavoriteBooks(state, action: PayloadAction<BookModel[]>) {
      state.favoriteBooks = action.payload;
    },
    putOneBook(state, action: PayloadAction<BookModel>) {
      state.oneBook = action.payload;
    },
    putGenres(state, action: PayloadAction<GenreModel[]>) {
      state.genres = action.payload;
    },
    putRating(state, action: PayloadAction<{id: string, rate: number}>) {
      if (!state.oneBook) return;
      const current = state.oneBook;

      const newRating = (current.rating * current.ratingCount + action.payload.rate) /
        (current.ratingCount + 1);
      current.rating = newRating;
      current.ratingCount += 1;
    },
    removeBookEverywhere(state, action: PayloadAction<string>) {
      const targetId = action.payload;
      const wasInCatalog = state.catalogBooks.some((item) => item.bookId === targetId);
      state.catalogBooks = state.catalogBooks.filter((item) => item.bookId !== targetId);
      state.favoriteBooks = state.favoriteBooks.filter((item) => item.bookId !== targetId);
      state.cartBooks = state.cartBooks.filter((item) => item.bookId !== targetId);
      state.recomendationBook = state.recomendationBook.filter((item) => item.bookId !== targetId);
      if (state.oneBook?.bookId === targetId) {
        state.oneBook = null;
      }
      if (wasInCatalog && state.totalBooks > 0) {
        state.totalBooks -= 1;
      }
    },
  },
  extraReducers: (builder) => builder
    .addCase(getCatalogBooksThunk.pending, (state) => {
      state.catalogStatus = 'loading';
      state.status = 'loading';
    })
    .addCase(getCatalogBooksThunk.fulfilled, (state, action) => {
      state.catalogStatus = 'success';
      state.status = 'success';
      state.catalogBooks = action.payload.books;
      state.minPrice = action.payload.minPrice;
      state.maxPrice = action.payload.maxPrice;
      state.totalBooks = action.payload.totalBooks;
    })
    .addCase(getCatalogBooksThunk.rejected, (state) => {
      state.catalogStatus = 'error';
      state.status = 'error';
    })

    .addCase(logoutUser, (state) => {
      state.cartBooks = [];
      state.cartBooksStatus = 'init';
      state.favoriteBooks = [];
      state.favoriteStatus = 'init';
    })

    .addCase(getFavoriteBooksThunk.pending, (state) => {
      state.favoriteStatus = 'loading';
      state.status = 'loading';
    })
    .addCase(getFavoriteBooksThunk.fulfilled, (state, action) => {
      state.favoriteStatus = 'success';
      state.status = 'success';
      state.favoriteBooks = action.payload;
    })
    .addCase(getFavoriteBooksThunk.rejected, (state) => {
      state.favoriteStatus = 'error';
      state.status = 'error';
    })

    .addCase(getOneBookThunk.pending, (state) => {
      state.oneBookStatus = 'loading';
      state.status = 'loading';
    })
    .addCase(getOneBookThunk.fulfilled, (state, action) => {
      state.oneBookStatus = 'success';
      state.status = 'success';
      state.oneBook = action.payload;
    })
    .addCase(getOneBookThunk.rejected, (state) => {
      state.oneBookStatus = 'error';
      state.status = 'error';
    })

    .addCase(getAdditionalBookThunk.pending, (state) => {
      state.catalogStatus = 'loading';
      state.status = 'loading';
    })
    .addCase(getAdditionalBookThunk.fulfilled, (state, action) => {
      state.catalogStatus = 'success';
      state.status = 'success';
      const existingIds = new Set(state.catalogBooks.map((item) => item.bookId));
      const newItems = action.payload.books.filter((item) => !existingIds.has(item.bookId));
      state.catalogBooks = [...state.catalogBooks, ...newItems];
      state.minPrice = action.payload.minPrice;
      state.maxPrice = action.payload.maxPrice;
      state.totalBooks = action.payload.totalBooks;
    })
    .addCase(getAdditionalBookThunk.rejected, (state) => {
      state.catalogStatus = 'error';
      state.status = 'error';
    })

    .addCase(getRecomendationBookThunk.fulfilled, (state, action) => {
      state.recomendationBook = action.payload;
    })

    .addCase(loadGenreThunk.pending, (state) => {
      state.genresStatus = 'loading';
    })
    .addCase(loadGenreThunk.fulfilled, (state, action) => {
      state.genresStatus = 'success';
      state.genres = action.payload;
    })
    .addCase(loadGenreThunk.rejected, (state) => {
      state.genresStatus = 'error';
    }),
});

export const getCatalogBooksThunk = createAsyncThunk('books/getAll', (state: IRequestState) => {
  return getCatalogBooksApi(state);
});

export const getFavoriteBooksThunk = createAsyncThunk(
  'books/getFavorite',
  async (_, { dispatch }) => {
    const books = await getFavoriteBooksApi();
    dispatch(putUserFavoriteBooks(books.map((item) => item.bookId)));
    return books;
  },
);

export const getOneBookThunk = createAsyncThunk('books/getOne', (id: string | undefined) => {
  return getBookByIdApi(id);
});

export const getAdditionalBookThunk = createAsyncThunk('books/getAdditionalBook', (state: IRequestState) => {
  return getCatalogBooksApi(state);
});

export const getRecomendationBookThunk = createAsyncThunk('books/getRecomendationBook', (id: string | undefined) => {
  return getRecommendationsApi(id);
});

export const loadGenreThunk = createAsyncThunk('genres/getAll', () => {
  return getGenresApi();
});

export const {
  deleteCartBooks,
  putCartBooks,
  putCatalogBooks,
  putFavoriteBooks,
  putGenres,
  putOneBook,
  putRating,
  removeBookEverywhere,
  setCartBooksStatus,
} = book.actions;

export default book.reducer;
