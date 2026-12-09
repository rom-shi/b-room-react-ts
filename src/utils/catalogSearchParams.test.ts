import {
  areRequestStatesEqual,
  buildCatalogSearchString,
  DEFAULT_REQUEST_STATE,
  parseCatalogSearchParams,
} from './catalogSearchParams';

describe('catalogSearchParams', () => {
  it('returns clean empty string for default state', () => {
    expect(buildCatalogSearchString(DEFAULT_REQUEST_STATE, { minPrice: 1, maxPrice: 75 })).toBe('');
  });

  it('serializes and parses all active catalog filters round-trip', () => {
    const state = {
      ...DEFAULT_REQUEST_STATE,
      currentPage: 2,
      pageSize: 12,
      selectedGenres: ['genre-a', 'genre-b'],
      selectedMinPrice: 10,
      selectedMaxPrice: 45,
      selectedSort: 'price' as const,
      selectedOrder: 'ASC' as const,
      selectedQuery: 'tolkien',
    };

    const search = buildCatalogSearchString(state, { minPrice: 1, maxPrice: 75 });
    expect(search).toBe(
      '?genres=genre-a%2Cgenre-b&minPrice=10&maxPrice=45&sort=price&order=ASC&search=tolkien&pageSize=12&page=3',
    );

    const parsed = parseCatalogSearchParams(search);
    expect(areRequestStatesEqual(parsed, state)).toBe(true);
  });

  it('omits price params when slider matches full catalog bounds', () => {
    const fullRange = {
      ...DEFAULT_REQUEST_STATE,
      selectedMinPrice: 1,
      selectedMaxPrice: 75,
    };

    expect(buildCatalogSearchString(fullRange, { minPrice: 1, maxPrice: 75 })).toBe('');
  });

  it('keeps both minPrice and maxPrice when one bound is customized', () => {
    const partialRange = {
      ...DEFAULT_REQUEST_STATE,
      selectedMinPrice: 20,
      selectedMaxPrice: 75,
    };

    expect(buildCatalogSearchString(partialRange, { minPrice: 1, maxPrice: 75 })).toBe(
      '?minPrice=20&maxPrice=75',
    );
  });

  it('handles invalid query values safely by falling back to defaults', () => {
    const parsed = parseCatalogSearchParams('?sort=unknown&order=invalid&page=-3&pageSize=999');

    expect(parsed).toEqual(DEFAULT_REQUEST_STATE);
  });
});
