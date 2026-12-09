import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { IRequestState } from '../../models/request';
import {
  DEFAULT_REQUEST_STATE,
  isCatalogRoute,
  parseCatalogSearchParams,
} from '../../utils/catalogSearchParams';

const getInitialRequestState = (): IRequestState => {
  if (typeof window !== 'undefined' && isCatalogRoute(window.location.pathname)) {
    return parseCatalogSearchParams(window.location.search);
  }
  return DEFAULT_REQUEST_STATE;
};

const initialState: IRequestState = getInitialRequestState();

const request = createSlice({
  name: 'request',
  initialState,
  reducers: {
    hydrateRequestFromUrl(_state, action: PayloadAction<IRequestState>) {
      return action.payload;
    },
    reqGenres(state, action: PayloadAction<{ genresId: string[] }>) {
      state.selectedGenres = action.payload.genresId;
    },
    reqPrice(state, action: PayloadAction<{ minVal: number, maxVal: number }>) {
      state.selectedMinPrice = action.payload.minVal;
      state.selectedMaxPrice = action.payload.maxVal;
    },
    reqSort(state, action: PayloadAction<'price' | 'title' | 'author' | 'rating' | 'date'>) {
      state.selectedSort = action.payload;
    },
    reqOrder(state) {
      switch (state.selectedOrder) {
      case 'ASC':
        state.selectedOrder = 'DESC';
        break;
      case 'DESC':
        state.selectedOrder = 'ASC';
        break;
      default:
        state.selectedOrder = 'DESC';
      }
    },
    reqQuery(state, action: PayloadAction<{ query: string }>) {
      state.selectedQuery = action.payload.query;
    },
    reqPagination(state, action: PayloadAction<number>) {
      state.currentPage = action.payload;
    },
    reqPagesize(state, action: PayloadAction<number>) {
      state.pageSize = action.payload;
    },
    reqNoLimit(state) {
      state.noLimit = !state.noLimit;
    },
    resetFilters() {
      return DEFAULT_REQUEST_STATE;
    },
  },
});

export const {
  hydrateRequestFromUrl,
  reqGenres,
  reqNoLimit,
  reqOrder,
  reqPagesize,
  reqPagination,
  reqPrice,
  reqQuery,
  reqSort,
  resetFilters,
} = request.actions;

export default request.reducer;
