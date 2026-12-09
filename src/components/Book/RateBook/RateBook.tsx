import React, { useState } from 'react';
import styled from 'styled-components';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { putOneBook } from '../../../store/reducers/book';
import { putUser } from '../../../store/reducers/user';
import { rateBookApi, removeBookRatingApi } from '../../../api/services/books';
import arrow from '../../../assets/icons/Gray-Back Arrow.svg';
import StarCounter from '../StarCounter/StarCounter';

interface ICounter {
  bookId: string
  rating: number
}

const RateBook: React.FC<ICounter> = ({ bookId, rating }) => {
  const dispatch = useAppDispatch();
  const [isUpdating, setIsUpdating] = useState(false);

  const user = useAppSelector((state) => state.userSlice.user);
  const myScore = user?.userRatings?.[bookId];
  const hasRated = typeof myScore === 'number' && myScore > 0;

  const handleRate = async (star: number, id: string) => {
    if (!user || isUpdating) return;
    if (hasRated && myScore === star) return;

    try {
      setIsUpdating(true);
      const { data } = await rateBookApi(id, star);
      dispatch(putOneBook(data.book));
      dispatch(putUser(data.user));
    } catch (error) {
      console.error('Error rating book >> ', error);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleRemoveRating = async () => {
    if (!user || !hasRated || isUpdating) return;

    try {
      setIsUpdating(true);
      const { data } = await removeBookRatingApi(bookId);
      dispatch(putOneBook(data.book));
      dispatch(putUser(data.user));
    } catch (error) {
      console.error('Error removing book rating >> ', error);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <Body>
      <div className={'rate-stars'}>
        <StarCounter rating={rating} onClick={handleRate} bookId={bookId} />
      </div>

      {user && !hasRated && (
        <div className={'ratebook-label'}>
          <img className={'left-arrow'} src={arrow} alt={'arrow'} />
          Rate this book!
        </div>
      )}

      {user && hasRated && (
        <div className={'ratebook-label ratebook-label--rated'}>
          <span>{`Your rating: ${myScore} ★ `}</span>
          <button
            type={'button'}
            className={'ratebook-reset'}
            onClick={handleRemoveRating}
            title={'Удалить мою оценку'}
          >
            Reset
          </button>
        </div>
      )}
    </Body>
  );
};

export default RateBook;

const Body = styled.div`
  display: flex;
  align-items: center;
  margin: 20px 0;
  gap: 16px;
  flex-wrap: wrap;

  @media screen and (max-width: 960px) {
    margin: 12px 0;
  }

  @media screen and (max-width: 740px) {
    flex-direction: column;
    align-items: self-start;
    gap: 8px;
  }

  .rate-stars {
    display: flex;
    height: 26px;
    justify-content: space-between;
    align-items: center;
    width: 100%;
    max-width: 300px;
  }
  
  .left-arrow {
    margin-right: 15px;

    @media screen and (max-width: 740px) {
      display: none;
    }
  }

  .ratebook-label {
    display: flex;
    align-items: center;
    gap: 12px;
    font-weight: 500;
    font-size: 15px;
    color: #8d8f9d;

    @media screen and (max-width: 740px) {
      margin-top: 8px;
    }
  }

  .ratebook-reset {
    background: none;
    border: none;
    padding: 0;
    font-size: 14px;
    font-weight: 500;
    color: var(--dark_green);
    text-decoration: underline;
    cursor: pointer;
  }
`;
