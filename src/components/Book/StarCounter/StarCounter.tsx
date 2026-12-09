import React, { useState } from 'react';
import styled from 'styled-components';
import { useAppSelector } from '../../../store/hooks';
import starFilled from '../../../assets/star-filled.svg';
import star from '../../../assets/star.svg';

interface ICounter {
  bookId?: string
  onClick?: (stars: number, bookId: string) => void
  rating: number
};

const StarCounter: React.FC<ICounter> = ({ rating, onClick, bookId }) => {
  const user = useAppSelector((state) => state.userSlice.user);
  const [hoveredStar, setHoveredStar] = useState<number | null>(null);

  const isInteractive = Boolean(onClick && bookId && user);
  const effectiveRating = isInteractive && hoveredStar !== null ? hoveredStar : rating;

  const rating_5 = effectiveRating > 4.5;
  const rating_4 = (effectiveRating > 3.5 && effectiveRating <= 4.5) || rating_5;
  const rating_3 = (effectiveRating > 2.5 && effectiveRating <= 3.5) || rating_4;
  const rating_2 = (effectiveRating > 1.5 && effectiveRating <= 2.5) || rating_3;
  const rating_1 = (effectiveRating > 0.5 && effectiveRating <= 1.5) || rating_2;

  const starsFilled = [rating_1, rating_2, rating_3, rating_4, rating_5];

  return (
    <Body interactive={isInteractive}>
      <div
        className={'rating-stars'}
        onMouseLeave={() => {
          if (isInteractive) setHoveredStar(null);
        }}
      >
        {[1, 2, 3, 4, 5].map((value, idx) => (
          <div
            key={value}
            className={starsFilled[idx] ? 'star-filled' : 'star'}
            title={isInteractive ? `Оценить на ${value} из 5` : undefined}
            onMouseEnter={() => {
              if (isInteractive) setHoveredStar(value);
            }}
            onClick={() => {
              if (onClick && bookId) onClick(value, bookId);
            }}
          />
        ))}
      </div>

      <div className={'rating-number'}>{rating.toFixed(1)}</div>
    </Body>
  );
};

export default StarCounter;

interface IStyledProps {
  interactive: boolean
}

const Body = styled.div<IStyledProps>`
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  height: 27px;
  margin: 20px 0;

  @media screen and (max-width: 960px) {
    margin: 12px 0;
  }

  .rating-mobile {
    display: none;

    @media screen and (max-width: 520px) {
      display: flex;
    }
  }

  .rating-stars {
    display: flex;
    width: 100%;
    height: 26px;
    justify-content: space-around;
    align-items: center;

    @media screen and (max-width: 400px) {
      justify-content: space-between;
    }
  
    .star {
      display: flex;
      width: 26px;
      height: 26px;
      cursor: ${(props) => (props.interactive ? 'pointer' : 'auto')};
      background: url("${star}");
      background-size: cover;
      transition: transform 0.12s ease;

      &:hover {
        transform: ${(props) => (props.interactive ? 'scale(1.12)' : 'none')};
      }

      @media screen and (max-width: 960px) {
        width: 20px;
        height: 20px;
      }
    }

    .star-filled {
      display: flex;
      width: 26px;
      height: 26px;
      cursor: ${(props) => (props.interactive ? 'pointer' : 'auto')};
      background: url("${starFilled}");
      background-size: cover;
      transition: transform 0.12s ease;

      &:hover {
        transform: ${(props) => (props.interactive ? 'scale(1.12)' : 'none')};
      }

      @media screen and (max-width: 960px) {
        width: 20px;
        height: 20px;
      }
    }
  }
  
  .rating-number {
    font-weight: 500;
    font-size: 16px;
    line-height: 24px;
    color: var(--dark_grey);
    text-align: center;
    align-items: center;

    @media screen and (max-width: 400px) {
      display: none;
    }
  }
`;
