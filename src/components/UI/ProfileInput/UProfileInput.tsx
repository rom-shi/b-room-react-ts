import React from 'react';
import { FieldError, UseFormRegister } from 'react-hook-form';
import styled from 'styled-components';
import { IProfileValues } from '../../../pages/Profile/Profile';

interface IInput {
  bottomLabel?: string
  disabled: boolean
  error?: FieldError
  icon: string
  onClick?: () => void
  placeholder: string
  register: UseFormRegister<IProfileValues>
  registerName: 'name' | 'email' | 'password' | 'newPassword' | 'newPasswordReplay'
  topLabel?: string
  type?: string
}

const UProfileInput: React.FC<IInput> = ({
  icon,
  topLabel,
  bottomLabel,
  error,
  type,
  placeholder,
  disabled,
  register,
  registerName,
  onClick,
}) => {
  const helperMessage = error?.message || bottomLabel;

  return (
    <Body
      $bottomLabel={helperMessage}
      $error={Boolean(error)}
      $clickable={Boolean(onClick)}
    >
      <div className={'uinput__wrapper'}>
        <img className={'uinput__icon'} src={icon} alt='icon' onClick={onClick} />

        <div className={'uinput__wparrer2'}>
          {topLabel && <label className={'uinput__top-label'}>{topLabel}</label>}

          <input
            className={'uinput__input'}
            disabled={disabled}
            placeholder={placeholder}
            type={type}
            {...register(registerName)}
          />
        </div>
      </div>

      <span className={'uinput__bottom-label'}>{helperMessage}</span>
    </Body>
  );
};

export default UProfileInput;

interface IStyledProps {
  $bottomLabel?: string
  $error: boolean
  $clickable: boolean
}

const Body = styled.div<IStyledProps>`
  display: flex;
  flex-direction: column;
  margin-bottom: ${({ $bottomLabel }) => ($bottomLabel ? '0px' : '32px')};
  border-radius: 16px;

  @media screen and (max-width: 520px) {
    display: flex;
    margin-bottom: ${({ $bottomLabel }) => ($bottomLabel ? '0px' : '24px')};
  }

  .uinput__wrapper {
    display: flex;
    background: var(--light);
    border: ${({ $error }) => ($error ? '2px solid #c30052' : '2px solid transparent')};
    border-radius: 16px;
  }

  .uinput__icon {
    width: 24px;
    height: 24px;
    margin: 20px 16px 20px 24px;
    cursor: ${({ $clickable }) => ($clickable ? 'pointer' : 'auto')};
  }

  .uinput__wparrer2 {
    display: flex;
    flex-direction: column;
    justify-content: center;
    width: 100%;

    .uinput__top-label {
      display: flex;
      align-items: center;
      letter-spacing: 0.75px;
      color: var(--dark_blue);
      margin-top: 6px;
      font-weight: 500;
      font-size: 14px;
      line-height: 24px;
    }
    
    .uinput__input {
      display: flex;
      background: var(--light);
      width: 90%;
      border: none;
      outline: none;
      font-size: 16px;
      line-height: 28px;
      letter-spacing: 0.75px;
      color: var(--dark_blue);
    }
  }

  .uinput__bottom-label {
    display: ${({ $bottomLabel }) => ($bottomLabel ? 'flex' : 'none')};
    align-items: center;
    letter-spacing: 0.75px;
    color: ${({ $error }) => ($error ? '#c30052' : 'var(--dark_blue)')};
    margin: 9px 0;
    font-weight: 500;
    font-size: 14px;
    line-height: 24px;
  }
`;
