export type CommentModel = {
  author: string | undefined
  bookId: string
  commentId: string
  userId?: number | null
  edited?: boolean
  photo: string | null | undefined
  text: string
  timer: string
};
