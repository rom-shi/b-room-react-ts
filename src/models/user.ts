export type UserModel = {
  cartBooks: string[]
  email: string
  favoriteBooks: string[]
  myComments: number[]
  name: string
  photo: string | null
  ratedBooks: string[]
  role?: 'user' | 'admin'
  userRatings?: Record<string, number>
  userId: number
};
