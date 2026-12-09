import { UserModel } from '../../models/user';
import userReducer, {
  addFavoriteBook,
  logoutUser,
  putRateBook,
  putUser,
  removeFavoriteBook,
} from './user';

const user: UserModel = {
  cartBooks: [],
  email: 'roman@example.com',
  favoriteBooks: ['book-1'],
  myComments: [],
  name: 'Roman',
  photo: null,
  ratedBooks: [],
  userId: 1,
};

describe('user reducer', () => {
  it('stores the signed-in user', () => {
    const state = userReducer(undefined, putUser(user));

    expect(state.user).toEqual(user);
    expect(state.status).toBe('init');
  });

  it('adds a book to favorites', () => {
    const signedIn = userReducer(undefined, putUser(user));
    const state = userReducer(signedIn, addFavoriteBook({ id: 'book-2' }));

    expect(state.user?.favoriteBooks).toEqual(['book-1', 'book-2']);
  });

  it('removes a book from favorites', () => {
    const signedIn = userReducer(undefined, putUser(user));
    const state = userReducer(signedIn, removeFavoriteBook({ id: 'book-1' }));

    expect(state.user?.favoriteBooks).toEqual([]);
  });

  it('does not change favorites when nobody is signed in', () => {
    const state = userReducer(undefined, addFavoriteBook({ id: 'book-2' }));

    expect(state.user).toBeNull();
  });

  it('remembers a rated book', () => {
    const signedIn = userReducer(undefined, putUser(user));
    const state = userReducer(signedIn, putRateBook('book-9'));

    expect(state.user?.ratedBooks).toEqual(['book-9']);
  });

  it('clears the user on logout', () => {
    const signedIn = userReducer(undefined, putUser(user));
    const state = userReducer(signedIn, logoutUser());

    expect(state.user).toBeNull();
  });
});
