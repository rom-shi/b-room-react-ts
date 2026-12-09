import { AxiosResponse } from 'axios';
import api from '../index';
import { BookModel } from '../../models/book';
import { UserModel } from '../../models/user';
import { IRequestState } from '../../models/request';

export interface ICatalogBooksResponse {
  books: BookModel[]
  minPrice: number
  maxPrice: number
  totalBooks: number
}

export interface IRateBookResponse {
  book: BookModel
  user: UserModel
}

export const getCatalogBooksApi = async (
  request: IRequestState,
): Promise<ICatalogBooksResponse> => {
  const { data } = await api.get<ICatalogBooksResponse>('/books', {
    params: {
      page: request.currentPage,
      pageSize: request.pageSize,
      genres: request.selectedGenres.join(','),
      minPrice: request.selectedMinPrice,
      maxPrice: request.selectedMaxPrice,
      sort: request.selectedSort,
      order: request.selectedOrder,
      search: request.selectedQuery,
    },
  });
  return data;
};

export const getBookByIdApi = async (
  id: string | undefined,
): Promise<BookModel> => {
  if (!id) {
    throw new Error('Book ID is required');
  }
  const { data } = await api.get<BookModel>(`/books/${id}`);
  return data;
};

export const getRecommendationsApi = async (
  excludeId?: string,
  limit = 4,
): Promise<BookModel[]> => {
  const { data } = await api.get<BookModel[]>('/books/recommendations', {
    params: {
      excludeId,
      limit,
    },
  });
  return data;
};

export const rateBookApi = (
  bookId: string,
  rate: number,
): Promise<AxiosResponse<IRateBookResponse>> => {
  return api.post<IRateBookResponse>(`/books/${bookId}/rate`, { rate });
};

export const removeBookRatingApi = (
  bookId: string,
): Promise<AxiosResponse<IRateBookResponse>> => {
  return api.delete<IRateBookResponse>(`/books/${bookId}/rate`);
};

export interface ICreateBookPayload {
  title: string
  author: string
  description?: string
  photo?: string
  hardcover: boolean
  paperback: boolean
  hardPrice: number
  paperPrice: number
  hardStockCount?: number
  paperStockCount?: number
  available?: boolean
  news?: boolean
  bestsaller?: boolean
  date?: string
  genre?: string[]
}

export const createBookApi = async (
  payload: ICreateBookPayload,
): Promise<BookModel> => {
  const { data } = await api.post<{ book: BookModel }>('/books/upload', payload);
  return data.book;
};

export const deleteBookApi = async (
  bookId: string,
): Promise<{ bookId: string; message: string }> => {
  const { data } = await api.delete<{ bookId: string; message: string }>(`/books/${bookId}`);
  return data;
};
