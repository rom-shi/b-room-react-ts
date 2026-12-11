import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { configureStore } from '@reduxjs/toolkit';
import { HelmetProvider } from 'react-helmet-async';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import * as usersApi from '../../api/services/users';
import { UserModel } from '../../models/user';
import userReducer from '../../store/reducers/user';
import Profile from './Profile';

const mockUser: UserModel = {
  cartBooks: [],
  email: 'roman@example.com',
  favoriteBooks: [],
  myComments: [],
  name: 'Roman',
  photo: null,
  ratedBooks: [],
  userId: 1,
};

function renderProfile(currentUser: UserModel = mockUser) {
  const store = configureStore({
    reducer: { userSlice: userReducer },
    preloadedState: {
      userSlice: {
        openedFilter: '',
        status: 'success',
        user: currentUser,
      },
    },
  });

  return render(
    <Provider store={store}>
      <HelmetProvider>
        <MemoryRouter>
          <Profile />
        </MemoryRouter>
      </HelmetProvider>
    </Provider>,
  );
}

describe('Profile validation', () => {
  beforeEach(() => {
    window.scrollTo = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('requires email and validates email format like Signup', async () => {
    const updateSpy = vi.spyOn(usersApi, 'updateUser');
    const user = userEvent.setup();

    renderProfile();
    await user.click(screen.getAllByRole('button', { name: 'Change information' })[0]);

    const emailInput = screen.getByPlaceholderText('Enter your email');
    await user.clear(emailInput);
    await user.click(screen.getByRole('button', { name: 'Confirm' }));

    expect(await screen.findByText('Need email')).toBeInTheDocument();
    expect(updateSpy).not.toHaveBeenCalled();

    await user.type(emailInput, 'not-an-email');
    expect(await screen.findByText('Wrong email')).toBeInTheDocument();
    expect(updateSpy).not.toHaveBeenCalled();
  });

  it('submits name and email when password fields are left empty', async () => {
    const updateSpy = vi.spyOn(usersApi, 'updateUser').mockResolvedValue({
      data: { user: { ...mockUser, name: 'Roman Updated' } },
    } as Awaited<ReturnType<typeof usersApi.updateUser>>);
    const user = userEvent.setup();

    renderProfile();
    await user.click(screen.getAllByRole('button', { name: 'Change information' })[0]);

    const nameInput = screen.getByPlaceholderText('Enter your name');
    await user.clear(nameInput);
    await user.type(nameInput, 'Roman Updated');
    await user.click(screen.getByRole('button', { name: 'Confirm' }));

    expect(await screen.findByText('Profile updated successfully')).toBeInTheDocument();
    expect(updateSpy).toHaveBeenCalledWith({
      name: 'Roman Updated',
      email: 'roman@example.com',
    });
  });

  it('validates new password strength, old password, and password replay', async () => {
    const updateSpy = vi.spyOn(usersApi, 'updateUser').mockResolvedValue({
      data: { user: mockUser },
    } as Awaited<ReturnType<typeof usersApi.updateUser>>);
    const user = userEvent.setup();

    renderProfile();
    await user.click(screen.getAllByRole('button', { name: 'Change information' })[0]);

    const oldPasswordInput = screen.getByPlaceholderText('************');
    const newPasswordInput = screen.getByPlaceholderText('New password');
    const replayInput = screen.getByPlaceholderText('Password replay');

    await user.type(newPasswordInput, 'weakpass');
    await user.type(replayInput, 'mismatch');
    await user.click(screen.getByRole('button', { name: 'Confirm' }));

    expect(await screen.findByText('Need password')).toBeInTheDocument();
    expect(
      await screen.findByText(
        'Password must contain at least 1 lowercase letter, 1 uppercase letter, 1 digit, and 1 special character',
      ),
    ).toBeInTheDocument();
    expect(await screen.findByText('Passwords must match')).toBeInTheDocument();
    expect(updateSpy).not.toHaveBeenCalled();

    await user.type(oldPasswordInput, 'OldPass1!');
    await user.clear(newPasswordInput);
    await user.type(newPasswordInput, 'Strong1!');
    await user.clear(replayInput);
    await user.type(replayInput, 'Strong1!');
    await user.click(screen.getByRole('button', { name: 'Confirm' }));

    expect(
      await screen.findByText('Profile and password updated successfully'),
    ).toBeInTheDocument();
    expect(updateSpy).toHaveBeenCalledWith({
      name: 'Roman',
      email: 'roman@example.com',
      password: 'OldPass1!',
      newPassword: 'Strong1!',
    });
  });
});
