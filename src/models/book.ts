export type CoverType = 'hard' | 'paper';

export type BookVariantModel = {
  variantId: string
  bookId: string
  sku: string
  coverType: CoverType
  price: number
  available: boolean
  stockCount: number
};

export type BookModel = {
  author: string
  available: boolean
  bestsaller: boolean
  bookId: string
  date: string
  description: string
  genre: string[]
  hardcover: boolean
  hardPrice: number
  news: boolean
  paperback: boolean
  paperPrice: number
  photo: string
  rating: number
  ratingCount: number
  title: string
  variants?: BookVariantModel[]
};

export const getBookVariant = (
  book: BookModel | null | undefined,
  coverType: CoverType,
): BookVariantModel | undefined => {
  return book?.variants?.find((variant) => variant.coverType === coverType);
};
