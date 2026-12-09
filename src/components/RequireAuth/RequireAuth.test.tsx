import { render, screen } from '@testing-library/react';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { UserModel } from '../../models/user';
import userReducer from '../../store/reducers/user';
import { RequireAuth } from './RequireAuth';

const user: UserModel = {
  cartBooks: [],
  email: 'roman@example.com',
  favoriteBooks: [],
  myComments: [],
  name: 'Roman',
  photo: null,
  ratedBooks: [],
  userId: 1,
};

function renderProfileRoute(currentUser: UserModel | null) {
  const store = configureStore({
    reducer: { userSlice: userReducer },
    preloadedState: {
      userSlice: {
        openedFilter: '',
        status: 'init',
        user: currentUser,
      },
    },
  });

  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/profile']}>
        <Routes>
          <Route path="/login" element={<h1>Login</h1>} />
          <Route element={<RequireAuth />}>
            <Route path="/profile" element={<h1>Profile</h1>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </Provider>,
  );
}

describe('RequireAuth', () => {
  it('sends a guest to the login page', async () => {
    renderProfileRoute(null);

    expect(await screen.findByRole('heading', { name: 'Login' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Profile' })).not.toBeInTheDocument();
  });

  it('renders the protected page for a signed-in user', () => {
    renderProfileRoute(user);

    expect(screen.getByRole('heading', { name: 'Profile' })).toBeInTheDocument();
  });
});
