import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import styled from 'styled-components';
import api from '../../api';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import {
  getCatalogBooksThunk,
  getFavoriteBooksThunk,
  getOneBookThunk,
  loadGenreThunk,
} from '../../store/reducers/book';
import { hydrateOrMergeCartThunk, loadCartThunk } from '../../store/reducers/cart';
import { loadUserThunk } from '../../store/reducers/user';
import {
  dismissNetworkError,
  getNetworkStatus,
  NetworkStatusSnapshot,
  reportNetworkError,
  subscribeNetworkStatus,
} from '../../utils/networkStatus';

const NetworkErrorChip: React.FC = () => {
  const dispatch = useAppDispatch();
  const location = useLocation();
  const requestState = useAppSelector((state) => state.requestSlice);

  const [snapshot, setSnapshot] = useState<NetworkStatusSnapshot>(() => getNetworkStatus());
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeNetworkStatus(setSnapshot);

    const handleOffline = () => {
      reportNetworkError('Отсутствует подключение к интернету.');
    };

    window.addEventListener('offline', handleOffline);
    return () => {
      unsubscribe();
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleRetry = async () => {
    if (retrying) return;
    setRetrying(true);

    try {
      await api.get('/health');

      const token = localStorage.getItem('token');
      if (token) {
        dispatch(loadUserThunk());
      }
      dispatch(loadGenreThunk());
      dispatch(hydrateOrMergeCartThunk());

      if (location.pathname === '/' || location.pathname === '/catalog') {
        dispatch(getCatalogBooksThunk(requestState));
      } else if (location.pathname.startsWith('/catalog/')) {
        const bookId = location.pathname.replace('/catalog/', '');
        if (bookId) {
          dispatch(getOneBookThunk(bookId));
        }
      } else if (location.pathname === '/cart') {
        dispatch(loadCartThunk());
      } else if (location.pathname === '/favorite' && token) {
        dispatch(getFavoriteBooksThunk());
      }
    } catch (error) {
      console.error('Error >> ', error);
    } finally {
      setRetrying(false);
    }
  };

  return (
    <ChipWrapper data-visible={snapshot.visible} role={'status'} aria-live={'polite'}>
      <ChipSurface>
        <StatusDot aria-hidden={'true'} />

        <Message>{snapshot.message}</Message>

        <RetryButton type={'button'} onClick={handleRetry} disabled={retrying}>
          {retrying ? 'Сheck ...' : 'Retry'}
        </RetryButton>

        <CloseButton
          type={'button'}
          onClick={dismissNetworkError}
          aria-label={'Закрыть уведомление'}
          title={'Закрыть'}
        >
          ×
        </CloseButton>
      </ChipSurface>
    </ChipWrapper>
  );
};

export default NetworkErrorChip;

const ChipWrapper = styled.div`
  position: fixed;
  top: 16px;
  left: 50%;
  z-index: 1200;
  max-width: calc(100vw - 24px);
  transform: translate(-50%, -140%);
  opacity: 0;
  pointer-events: none;
  transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease;

  &[data-visible='true'] {
    transform: translate(-50%, 0);
    opacity: 1;
    pointer-events: auto;
  }
`;

const ChipSurface = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px 10px 16px;
  border-radius: 999px;
  background-color: var(--dark);
  color: var(--white);
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow: 0 10px 28px rgba(13, 24, 33, 0.24);

  @media screen and (max-width: 640px) {
    border-radius: 16px;
    padding: 10px 12px;
    gap: 8px;
  }
`;

const StatusDot = styled.span`
  width: 8px;
  height: 8px;
  min-width: 8px;
  border-radius: 50%;
  background-color: #ef5350;
`;

const Message = styled.span`
  font-size: 13px;
  font-weight: 500;
  line-height: 18px;
  letter-spacing: 0.01em;
`;

const RetryButton = styled.button`
  border: none;
  border-radius: 999px;
  padding: 5px 12px;
  font-size: 12px;
  font-weight: 600;
  line-height: 16px;
  background-color: var(--dark_blue);
  color: var(--white);
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 0.15s ease, opacity 0.15s ease;

  &:hover:not(:disabled) {
    background-color: #466085;
  }

  &:disabled {
    opacity: 0.65;
    cursor: default;
  }
`;

const CloseButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: rgba(255, 255, 255, 0.72);
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
  transition: color 0.15s ease, background-color 0.15s ease;

  &:hover {
    color: var(--white);
    background-color: rgba(255, 255, 255, 0.12);
  }
`;
