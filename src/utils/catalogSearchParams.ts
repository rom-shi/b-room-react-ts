import { IRequestState } from '../models/request';

export type SortField = IRequestState['selectedSort'];
export type SortOrder = IRequestState['selectedOrder'];

const VALID_SORTS: SortField[] = ['price', 'title', 'author', 'rating', 'date'];

export const DEFAULT_REQUEST_STATE: IRequestState = {
  currentPage: 0,
  noLimit: false,
  pageSize: 4,
  selectedGenres: [],
  selectedMaxPrice: 0,
  selectedMinPrice: 0,
  selectedOrder: 'DESC',
  selectedQuery: '',
  selectedSort: 'rating',
};

export const isCatalogRoute = (pathname: string): boolean => {
  return pathname === '/' || pathname === '/catalog';
};

export const parseCatalogSearchParams = (search: string): IRequestState => {
  const params = new URLSearchParams(search);

  const rawGenres = params.get('genres') ?? params.get('genre') ?? '';
  const selectedGenres = Array.from(
    new Set(
      rawGenres
        .split(',')
        .map((id) => id.trim())
        .filter(Boolean),
    ),
  );

  const minRaw = Number(params.get('minPrice'));
  const maxRaw = Number(params.get('maxPrice'));
  const selectedMinPrice =
    Number.isFinite(minRaw) && minRaw > 0 ? Math.floor(minRaw) : 0;
  const selectedMaxPrice =
    Number.isFinite(maxRaw) && maxRaw > 0 ? Math.ceil(maxRaw) : 0;

  const rawSort = params.get('sort') as SortField | null;
  const selectedSort: SortField =
    rawSort && VALID_SORTS.includes(rawSort) ? rawSort : DEFAULT_REQUEST_STATE.selectedSort;

  const rawOrder = params.get('order')?.toUpperCase();
  const selectedOrder: SortOrder =
    rawOrder === 'ASC' || rawOrder === 'DESC' ? rawOrder : DEFAULT_REQUEST_STATE.selectedOrder;

  const selectedQuery = (
    params.get('search') ??
    params.get('query') ??
    params.get('q') ??
    ''
  ).trim();

  const rawPageSize = Number(params.get('pageSize'));
  const pageSize =
    Number.isFinite(rawPageSize) && rawPageSize >= 1 && rawPageSize <= 100
      ? Math.floor(rawPageSize)
      : DEFAULT_REQUEST_STATE.pageSize;

  const noLimitParam = params.get('noLimit');
  const noLimit = noLimitParam === 'true' || noLimitParam === '1';

  const rawPage = Number(params.get('page'));
  const currentPage =
    !noLimit && Number.isFinite(rawPage) && rawPage >= 1
      ? Math.floor(rawPage) - 1
      : 0;

  return {
    currentPage,
    noLimit,
    pageSize,
    selectedGenres,
    selectedMinPrice,
    selectedMaxPrice,
    selectedOrder,
    selectedQuery,
    selectedSort,
  };
};

export const buildCatalogSearchString = (
  state: IRequestState,
  bounds?: { minPrice?: number; maxPrice?: number },
): string => {
  const params = new URLSearchParams();

  if (state.selectedGenres.length > 0) {
    params.set('genres', state.selectedGenres.join(','));
  }

  const boundMin = bounds?.minPrice ?? 0;
  const boundMax = bounds?.maxPrice ?? 0;
  const hasCustomMin =
    state.selectedMinPrice > 0 && !(boundMin > 0 && state.selectedMinPrice <= boundMin);
  const hasCustomMax =
    state.selectedMaxPrice > 0 && !(boundMax > 0 && state.selectedMaxPrice >= boundMax);

  if (hasCustomMin || hasCustomMax) {
    if (state.selectedMinPrice > 0) {
      params.set('minPrice', String(state.selectedMinPrice));
    }
    if (state.selectedMaxPrice > 0) {
      params.set('maxPrice', String(state.selectedMaxPrice));
    }
  }

  if (state.selectedSort !== DEFAULT_REQUEST_STATE.selectedSort) {
    params.set('sort', state.selectedSort);
  }

  if (state.selectedOrder !== DEFAULT_REQUEST_STATE.selectedOrder) {
    params.set('order', state.selectedOrder);
  }

  const trimmedQuery = state.selectedQuery.trim();
  if (trimmedQuery.length > 0) {
    params.set('search', trimmedQuery);
  }

  if (state.pageSize !== DEFAULT_REQUEST_STATE.pageSize) {
    params.set('pageSize', String(state.pageSize));
  }

  if (state.noLimit) {
    params.set('noLimit', 'true');
  } else if (state.currentPage > 0) {
    params.set('page', String(state.currentPage + 1));
  }

  const serialized = params.toString();
  return serialized ? `?${serialized}` : '';
};

export const areRequestStatesEqual = (a: IRequestState, b: IRequestState): boolean => {
  if (
    a.currentPage !== b.currentPage ||
    a.noLimit !== b.noLimit ||
    a.pageSize !== b.pageSize ||
    a.selectedMinPrice !== b.selectedMinPrice ||
    a.selectedMaxPrice !== b.selectedMaxPrice ||
    a.selectedOrder !== b.selectedOrder ||
    a.selectedQuery.trim() !== b.selectedQuery.trim() ||
    a.selectedSort !== b.selectedSort ||
    a.selectedGenres.length !== b.selectedGenres.length
  ) {
    return false;
  }

  for (let i = 0; i < a.selectedGenres.length; i += 1) {
    if (a.selectedGenres[i] !== b.selectedGenres[i]) {
      return false;
    }
  }

  return true;
};

/** Same filters/search/sort; page number may differ (pagination-only navigation). */
export const areRequestStatesEqualExceptPage = (a: IRequestState, b: IRequestState): boolean => {
  return areRequestStatesEqual({ ...a, currentPage: 0 }, { ...b, currentPage: 0 });
};
