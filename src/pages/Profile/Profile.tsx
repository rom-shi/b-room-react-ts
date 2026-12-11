import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { AxiosError } from 'axios';
import { useForm } from 'react-hook-form';
import { Helmet } from 'react-helmet-async';
import * as yup from 'yup';
import { yupResolver } from '@hookform/resolvers/yup';
import { logoutUser, putUser } from '../../store/reducers/user';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import {
  deletePhotoUser,
  deleteUserAccount,
  logoutUserApi,
  photoUser,
  updateUser,
} from '../../api/services/users';
import ProfilePhoto from './Components/ProfilePhoto';
import UProfileInput from '../../components/UI/ProfileInput/UProfileInput';
import UButton from '../../components/UI/Button/UButton';
import scrollToTop from '../../components/ScrollToTop/ScrollToTop';
import userIco from '../../assets/user-ico.svg';
import mailIco from '../../assets/mail-ico.svg';
import hideIco from '../../assets/hide-ico.svg';

export interface IProfileValues {
  email: string
  name: string
  newPassword: string
  newPasswordReplay: string
  password: string
}

const regexPassword =
  /^(?=.*[0-9])(?=.*[a-z])(?=.*[A-Z])(?=.*[*!@#$%^&*(){}:;<>,.?~_=|+\-[\]/\\]).{6,64}$/;

const warningName = {
  max: 'Name is too long (max 60 characters)',
};

const warningEmail = {
  email: 'Wrong email',
  max: 'Email too long, get another',
  required: 'Need email',
};

const warningPassword = {
  matches:
    'Password must contain at least 1 lowercase letter, 1 uppercase letter, 1 digit, and 1 special character',
  min: 'Password should be min 6 characters',
  required: 'Need password',
};

const hasPasswordInput = (values?: Partial<IProfileValues>): boolean => Boolean(
  values && (
    (values.password ?? '') !== '' ||
    (values.newPassword ?? '') !== '' ||
    (values.newPasswordReplay ?? '') !== ''
  ),
);

export const profileSchema: yup.ObjectSchema<IProfileValues> = yup.object({
  name: yup.string().trim().max(60, warningName.max).default(''),
  email: yup
    .string()
    .trim()
    .email(warningEmail.email)
    .max(100, warningEmail.max)
    .required(warningEmail.required),
  password: yup
    .string()
    .default('')
    .test('current-password-required', warningPassword.required, function validateCurrentPassword(value) {
      if (!hasPasswordInput(this.parent as IProfileValues)) {
        return true;
      }
      return Boolean(value && value.length > 0);
    }),
  newPassword: yup
    .string()
    .default('')
    .test('new-password-validation', function validateNewPassword(value) {
      if (!hasPasswordInput(this.parent as IProfileValues)) {
        return true;
      }

      const pwd = value ?? '';
      if (!pwd) {
        return this.createError({ message: warningPassword.required });
      }
      if (pwd.length < 6) {
        return this.createError({ message: warningPassword.min });
      }
      if (!regexPassword.test(pwd)) {
        return this.createError({ message: warningPassword.matches });
      }
      return true;
    }),
  newPasswordReplay: yup
    .string()
    .default('')
    .test('replay-password-validation', 'Passwords must match', function validateReplayPassword(value) {
      const parent = this.parent as IProfileValues;
      if (!hasPasswordInput(parent)) {
        return true;
      }
      return Boolean(value && value === parent.newPassword);
    }),
});

const Profile: React.FC = () => {
  scrollToTop();

  const user = useAppSelector((state) => state.userSlice.user);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const [updatable, setUpdatable] = useState(false);
  const [userPhoto, setUserPhoto] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState<string>('');
  const [feedbackSuccess, setFeedbackSuccess] = useState<string>('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showNew2Password, setShowNew2Password] = useState(false);

  const {
    handleSubmit,
    register,
    reset,
    setValue,
    formState: { errors },
  } = useForm<IProfileValues>({
    resolver: yupResolver(profileSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      newPassword: '',
      newPasswordReplay: '',
    },
  });

  useEffect(() => {
    if (user) {
      setValue('name', user.name || '');
      setValue('email', user.email || '');
      setUserPhoto(user.photo || null);
    }
  }, [user, setValue]);

  const clearPasswordFields = () => {
    setValue('password', '');
    setValue('newPassword', '');
    setValue('newPasswordReplay', '');
  };

  const onSubmit = async (data: IProfileValues) => {
    setFeedbackError('');
    setFeedbackSuccess('');

    try {
      const wantsPasswordChange = hasPasswordInput(data);

      if (!wantsPasswordChange) {
        const response = await updateUser({
          name: data.name,
          email: data.email,
        });
        dispatch(putUser(response.data.user));
        setUpdatable(false);
        setFeedbackSuccess('Profile updated successfully');
        return;
      }

      const response = await updateUser({
        name: data.name,
        email: data.email,
        password: data.password,
        newPassword: data.newPassword,
      });

      dispatch(putUser(response.data.user));
      clearPasswordFields();
      setUpdatable(false);
      setFeedbackSuccess('Profile and password updated successfully');
    } catch (error) {
      console.error('Error >> ', error);

      if (error instanceof AxiosError) {
        const errData = error.response?.data as { message?: string } | undefined;
        setFeedbackError(errData?.message || 'Failed to update profile');
        return;
      }
      setFeedbackError('Unexpected error while saving profile');
    }
  };

  const handleAvatar: React.ChangeEventHandler<HTMLInputElement> = async (event) => {
    setFeedbackError('');
    setFeedbackSuccess('');

    try {
      const uploadFile = event.target?.files?.[0];
      if (!uploadFile) {
        return;
      }

      const toDataURL = (file: File) => new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const dataUrl = await toDataURL(uploadFile);
      const response = await photoUser({ file: dataUrl });

      setUserPhoto(response.data.user.photo);
      dispatch(putUser(response.data.user));
      setFeedbackSuccess('Photo updated');
    } catch (error) {
      console.error('Error >> ', error);

      if (error instanceof AxiosError) {
        const errData = error.response?.data as { message?: string } | undefined;
        setFeedbackError(errData?.message || 'Failed to upload photo');
      }
    } finally {
      event.target.value = '';
    }
  };

  const handleRemoveAvatar = async () => {
    setFeedbackError('');
    setFeedbackSuccess('');

    try {
      const response = await deletePhotoUser();

      setUserPhoto(null);
      dispatch(putUser(response.data.user));
      setFeedbackSuccess('Photo removed');
    } catch (error) {
      console.error('Error >> ', error);

      if (error instanceof AxiosError) {
        const errData = error.response?.data as { message?: string } | undefined;
        setFeedbackError(errData?.message || 'Failed to remove photo');
      }
    }
  };

  const handleLogout = async () => {
    try {
      await logoutUserApi();
    } catch (error) {
      console.error('Error >> ', error);
    }
    localStorage.removeItem('token');
    dispatch(logoutUser());
    navigate('/');
  };

  const handleDeleteAccount = async () => {
    setFeedbackError('');
    try {
      await deleteUserAccount();
      localStorage.removeItem('token');
      dispatch(logoutUser());
      navigate('/');
    } catch (error) {
      console.error('Error >> ', error);

      if (error instanceof AxiosError) {
        const errData = error.response?.data as { message?: string } | undefined;
        setFeedbackError(errData?.message || 'Failed to delete account');
      }
    }
  };

  const toggleEditMode = () => {
    setFeedbackError('');
    setFeedbackSuccess('');
    reset({
      name: user?.name || '',
      email: user?.email || '',
      password: '',
      newPassword: '',
      newPasswordReplay: '',
    });
    setUpdatable((state) => !state);
  };

  const getFormHeader = () => (
    <div className={'form__header'}>
      <h3 className={'form__header__title'}>Personal information</h3>

      <button
        type={'button'}
        className={'form__header__button'}
        onClick={toggleEditMode}
      >
        {updatable ? 'Cancel' : 'Change information'}
      </button>
    </div>
  );

  const handleShowOldPassword = () => {
    setShowOldPassword((state) => !state);
  };

  const handleShowNewPassword = () => {
    setShowNewPassword((state) => !state);
  };

  const handleShowNew2Password = () => {
    setShowNew2Password((state) => !state);
  };

  return (
    <Body>
      <Helmet>
        <title>Profile</title>
        <meta name={'description'} content={'Ваш профиль'} />
      </Helmet>

      <div className={'form__photo__pc'}>
        <ProfilePhoto
          updatable={updatable}
          photo={userPhoto}
          updateFunc={handleAvatar}
          onRemovePhoto={handleRemoveAvatar}
        />
      </div>

      <form className={'form'} onSubmit={handleSubmit(onSubmit)}>
        <div className={'form__photo__mobile'}>
          <ProfilePhoto
            updatable={updatable}
            photo={userPhoto}
            updateFunc={handleAvatar}
            onRemovePhoto={handleRemoveAvatar}
          />

          {getFormHeader()}
        </div>

        <div className={'form__photo__pc'}>{getFormHeader()}</div>

        <UProfileInput
          disabled={!updatable}
          error={errors.name}
          icon={userIco}
          placeholder={'Enter your name'}
          register={register}
          registerName={'name'}
          topLabel={'Your name'}
        />

        <UProfileInput
          disabled={!updatable}
          error={errors.email}
          icon={mailIco}
          placeholder={'Enter your email'}
          register={register}
          registerName={'email'}
          topLabel={'Your email'}
        />

        <div className={'form__header'}>
          <h3 className={'form__header__title'}>Password information</h3>
        </div>

        <UProfileInput
          disabled={!updatable}
          error={errors.password}
          icon={hideIco}
          onClick={handleShowOldPassword}
          placeholder={'************'}
          register={register}
          registerName={'password'}
          topLabel={'Old password'}
          type={showOldPassword ? 'text' : 'password'}
        />

        {updatable && (
          <>
            <UProfileInput
              bottomLabel={'Enter your password'}
              disabled={!updatable}
              error={errors.newPassword}
              icon={hideIco}
              onClick={handleShowNewPassword}
              placeholder={'New password'}
              register={register}
              registerName={'newPassword'}
              type={showNewPassword ? 'text' : 'password'}
            />

            <UProfileInput
              bottomLabel={'Repeat your password without errors'}
              disabled={!updatable}
              error={errors.newPasswordReplay}
              icon={hideIco}
              onClick={handleShowNew2Password}
              placeholder={'Password replay'}
              register={register}
              registerName={'newPasswordReplay'}
              type={showNew2Password ? 'text' : 'password'}
            />

            <UButton text={'Confirm'} view={'primary'} width={'short'} mtop={'40px'} />
          </>
        )}

        {feedbackError && <p className={'form__message form__message--error'}>{feedbackError}</p>}

        {feedbackSuccess && (
          <p className={'form__message form__message--success'}>{feedbackSuccess}</p>
        )}

        <div className={'form__actions'}>
          {!confirmDelete && <button type={'button'} className={'form__logout-btn'} onClick={handleLogout}>
            Log out
          </button>}

          {!confirmDelete ? (
            <button
              type={'button'}
              className={'form__delete-btn'}
              onClick={() => setConfirmDelete(true)}
            >
              Delete account
            </button>
          ) : (
            <div className={'form__delete-confirm'}>
              <span className={'form__delete-label'}>Delete account permanently?</span>
              <button
                type={'button'}
                className={'form__delete-btn form__delete-btn--danger'}
                onClick={handleDeleteAccount}
              >
                Yes, delete
              </button>
              <button
                type={'button'}
                className={'form__logout-btn'}
                onClick={() => setConfirmDelete(false)}
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </form>
    </Body>
  );
};

export default Profile;

const Body = styled.main`
  display: flex;
  margin: 0 auto;
  max-width: var(--width_content);
  min-height: calc(100vh - 628px);
  padding: 60px calc((1.3% - 9px) * 8) 110px;

  @media screen and (max-width: 960px) {
    padding: 32px 16px;
  }

  .form__photo__pc {
    @media screen and (max-width: 520px) {
      display: none;
    }
  }

  .form__photo__mobile {
    &:first-child {
      display: none;

      @media screen and (max-width: 520px) {
        display: flex;
        margin-bottom: 24px;
      }
    }
  }

  .form {
    display: flex;
    flex-direction: column;
    width: 522px;
    padding-left: 110px;

    @media screen and (max-width: 1100px) {
      padding-left: 50px;
    }

    @media screen and (max-width: 960px) {
      padding-left: 20px;
    }

    @media screen and (max-width: 520px) {
      padding-left: 0;
      width: 100%;
    }

    &__header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 20px;
      line-height: 30px;
      color: var(--dark);
      margin-bottom: 30px;

      @media screen and (max-width: 700px) {
        flex-direction: column;
        align-items: flex-start;
      }

      @media screen and (max-width: 520px) {
        margin-left: 24px;
      }

      &__title {
        font-weight: 500;
        font-size: 20px;
        line-height: 30px;
        margin: 0;
      }

      &__button {
        font-weight: 500;
        font-size: 14px;
        text-decoration-line: underline;
        color: var(--dark_green);
        border: none;
        background-color: transparent;
        padding: 0;
        cursor: pointer;
      }
    }

    &__message {
      margin: 20px 0 0;
      font-weight: 500;
      font-size: 14px;
      line-height: 22px;

      &--error {
        color: #c30052;
      }

      &--success {
        color: var(--dark_green);
      }
    }

    &__actions {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 16px;
      margin-top: 48px;
      padding-top: 24px;
      border-top: 1px solid var(--light_grey);
    }

    &__logout-btn {
      border: 2px solid var(--dark_blue);
      background: transparent;
      color: var(--dark_blue);
      border-radius: 16px;
      padding: 10px 24px;
      font-weight: 500;
      font-size: 14px;
      cursor: pointer;
    }

    &__delete-btn {
      border: 2px solid #c30052;
      background: transparent;
      color: #c30052;
      border-radius: 16px;
      padding: 10px 24px;
      font-weight: 500;
      font-size: 14px;
      cursor: pointer;

      &--danger {
        background: #c30052;
        color: white;
      }
    }

    &__delete-confirm {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
      margin-left: auto;
    }

    &__delete-label {
      font-weight: 500;
      font-size: 14px;
      color: #c30052;
    }
  }
`;
