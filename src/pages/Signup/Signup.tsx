import React, { useState } from 'react';
import { AxiosError } from 'axios';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import styled from 'styled-components';
import * as yup from 'yup';
import { yupResolver } from '@hookform/resolvers/yup';
import { useAppDispatch } from '../../store/hooks';
import { isNetworkOrGatewayError } from '../../utils/networkStatus';
import { putUser } from '../../store/reducers/user';
import { hydrateOrMergeCartThunk } from '../../store/reducers/cart';
import { registerUser } from '../../api/services/users';
import UInput from '../../components/UI/Input/UInput';
import UButton from '../../components/UI/Button/UButton';
import scrollToTop from '../../components/ScrollToTop/ScrollToTop';
import { SignupModel } from '../../models/signUpForm';
import mainPicture from '../../assets/reg-chel.webp';
import mailIco from '../../assets/mail-ico.svg';
import hideIco from '../../assets/hide-ico.svg';

const constans = {
  mailIco,
  hideIco,
  placeholderEmail: 'Email',
  placeholderPassword: 'Password',
  placeholderPasswordReplay: 'Password replay',
  labelEmail: 'Enter your email',
  labelPassword: 'Enter your password',
  labelReplay: 'Repeat your password without errors',
};

const regexPassword =
  /^(?=.*[0-9])(?=.*[a-z])(?=.*[A-Z])(?=.*[*!@#$%^&*(){}:;<>,.?~_=|+\-[\]/\\]).{6,64}$/;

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

const signupSchema = yup.object().shape({
  email: yup
    .string()
    .trim()
    .email(warningEmail.email)
    .max(100, warningEmail.max)
    .required(warningEmail.required),
  password: yup
    .string()
    .min(6, warningPassword.min)
    .matches(regexPassword, warningPassword.matches)
    .required(warningPassword.required),
  replay: yup
    .string()
    .oneOf([yup.ref('password')], 'Passwords must match')
    .required('Passwords must match'),
});

const Signup: React.FC = () => {
  scrollToTop();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string>('');

  const {
    handleSubmit,
    register,
    formState: { errors },
  } = useForm<SignupModel>({
    resolver: yupResolver(signupSchema),
    defaultValues: {
      email: '',
      password: '',
      replay: '',
    },
  });

  const onSubmit = async (data: SignupModel) => {
    setServerError('');
    try {
      if (data.password !== data.replay) return;

      const response = await registerUser(data);

      dispatch(putUser(response.data.user));
      await dispatch(hydrateOrMergeCartThunk());
      navigate('/');
    } catch (error) {
      console.error('Error >> ', error);

      if (error instanceof AxiosError) {
        if (isNetworkOrGatewayError(error)) {
          setServerError('No connection');
          return;
        }
        const errData = error.response?.data as { message?: string } | undefined;
        setServerError(errData?.message || 'Registration failed');
        return;
      }
      setServerError('Unexpected error during sign up');
    }
  };

  return (
    <Body>
      <Helmet>
        <title>Signup</title>
        <meta name={'description'} content={'Зарегистрируйтесь на сайте для больших возможностей'} />
      </Helmet>

      <form className={'signup-form'} onSubmit={handleSubmit(onSubmit)}>
        <h2 className={'signup-form__title'}>Sign Up</h2>

        <UInput
          error={errors.email}
          icon={constans.mailIco}
          label={constans.labelEmail}
          placeholder={constans.placeholderEmail}
          register={register}
          regtxt={'email'}
          autoComplete={'email'}
        />

        <UInput
          error={errors.password}
          icon={constans.hideIco}
          label={constans.labelPassword}
          placeholder={constans.placeholderPassword}
          register={register}
          regtxt={'password'}
          type={'password'}
          autoComplete={'new-password'}
        />

        <UInput
          error={errors.replay}
          icon={constans.hideIco}
          label={constans.labelReplay}
          placeholder={constans.placeholderPasswordReplay}
          register={register}
          regtxt={'replay'}
          type={'password'}
          autoComplete={'new-password'}
        />

        {serverError && <p className={'signup-form__error'}>{serverError}</p>}

        <UButton text={'Sign Up'} view={'primary'} />
      </form>

      <img className={'signup-form__picture'} src={mainPicture} alt={'Signup picture'} />
    </Body>
  );
};

export default Signup;

const Body = styled.main`
  display: flex;
  justify-content: space-between;
  margin: 90px auto 80px;
  padding: 0 calc((1.3% - 9px) * 8);
  max-width: var(--width_content);
  min-height: calc(100vh - 568px);

  @media screen and (max-width: 1024px) {
    min-height: auto;
    padding: 0 16px;
  }

  @media screen and (max-width: 560px) {
    flex-direction: column;
    margin: 32px auto;
  }

  .signup-form {
    font-weight: 700;
    font-size: 40px;
    line-height: 60px;
    color: var(--dark);
    max-width: 413px;
    width: 100%;

    @media screen and (max-width: 560px) {
      margin: auto;
    }

    &__title {
      font-weight: 700;
      font-size: 40px;
      line-height: 60px;
      color: var(--dark);
      margin: 0;
      margin-bottom: 60px;

      @media screen and (max-width: 560px) {
        margin: 0 0 32px 0;
        font-size: 32px;
      }
    }

    &__error {
      margin: 0 0 20px 0;
      font-weight: 500;
      font-size: 14px;
      line-height: 22px;
      color: #c30052;
    }

    &__picture {
      display: flex;
      max-width: 612px;
      max-height: 522px;
      height: 45.7%;
      min-width: 390px;
      padding-left: 20px;

      @media screen and (max-width: 700px) {
        min-width: auto;
        width: 250px;
      }

      @media screen and (max-width: 560px) {
        margin: 32px auto 0;
      }
    }
  }
`;
