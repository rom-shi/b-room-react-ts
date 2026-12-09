import api from '../index';
import { CommentModel } from '../../models/comment';

export const getBookCommentsApi = async (bookId: string): Promise<CommentModel[]> => {
  const { data } = await api.get<CommentModel[]>(`/books/${bookId}/comments`);
  return data;
};

export const postBookCommentApi = async (
  bookId: string,
  text: string,
): Promise<CommentModel> => {
  const { data } = await api.post<CommentModel>(`/books/${bookId}/comments`, { text });
  return data;
};

export const updateBookCommentApi = async (
  bookId: string,
  commentId: string,
  text: string,
): Promise<CommentModel> => {
  const { data } = await api.patch<CommentModel>(
    `/books/${bookId}/comments/${commentId}`,
    { text },
  );
  return data;
};

export const deleteBookCommentApi = async (
  bookId: string,
  commentId: string,
): Promise<{ commentId: string; message: string }> => {
  const { data } = await api.delete<{ commentId: string; message: string }>(
    `/books/${bookId}/comments/${commentId}`,
  );
  return data;
};
