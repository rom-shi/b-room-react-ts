import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import { useAppSelector, useAppDispatch } from '../../store/hooks';
import {
  CartItem,
  syncDecreaseCart,
  syncDeleteCartCover,
  syncIncreaseCart,
} from '../../store/reducers/cart';
import { BookVariantModel, CoverType } from '../../models/book';
import Minus from '../../assets/icons/Minus.svg';
import Plus from '../../assets/icons/Plus.svg';
import Delete from '../../assets/icons/Delete.svg';

interface ICounter {
  id: string
  view: CoverType
  variantId?: string
  variant?: BookVariantModel
};

const BookCounter: React.FC<ICounter> = ({ id, view, variantId, variant }) => {
  const dispatch = useAppDispatch();

  const { cartItems } = useAppSelector((state) => state.cartSlice);

  const [item, setItem] = useState<CartItem>();

  useEffect(() => {
    setItem(cartItems.find((entry) => entry.cartId === id));
  }, [cartItems, id]);

  const resolvedVariantId =
    variantId ?? variant?.variantId ?? (view === 'hard' ? item?.hardVariantId : item?.paperVariantId);

  const currentCount = view === 'hard' ? (item?.hardCoverCount ?? 0) : (item?.paperCoverCount ?? 0);
  const otherCount = view === 'hard' ? (item?.paperCoverCount ?? 0) : (item?.hardCoverCount ?? 0);

  const isVariantAvailable = variant ? Boolean(variant.available) && variant.stockCount > 0 : true;
  const maxStock = variant ? variant.stockCount : Number.POSITIVE_INFINITY;

  const isPlusDisabled = !isVariantAvailable || currentCount >= maxStock;
  const isMinusDisabled =
    (!isVariantAvailable && currentCount === 0) ||
    currentCount <= 0 ||
    (currentCount === 1 && otherCount === 0);
  const isDeleteDisabled = currentCount <= 0;

  const plusTitle = !isVariantAvailable
    ? 'Недоступно в этой обложке'
    : currentCount >= maxStock
      ? `Больше нет в наличии (доступно: ${maxStock} шт.)`
      : Number.isFinite(maxStock)
        ? `Добавить (доступно ещё: ${maxStock - currentCount} шт.)`
        : 'Увеличить количество';

  const minusTitle = !isVariantAvailable && currentCount === 0
    ? 'Недоступно в этой обложке'
    : currentCount <= 0
      ? 'Эта обложка не добавлена в корзину'
      : currentCount === 1 && otherCount === 0
        ? 'Для удаления книги из корзины нажмите на иконку удаления'
        : 'Уменьшить количество';

  const deleteTitle = currentCount <= 0
    ? (!isVariantAvailable ? 'Недоступно в этой обложке' : 'Эта обложка не добавлена в корзину')
    : 'Удалить эту обложку из корзины';

  const handleDecrease = () => {
    if (isMinusDisabled) return;
    dispatch(syncDecreaseCart({ bookId: id, view, variantId: resolvedVariantId }));
  };

  const handleIncrease = () => {
    if (isPlusDisabled) return;
    dispatch(syncIncreaseCart({ bookId: id, view, variantId: resolvedVariantId }));
  };

  const handleDelete = () => {
    if (isDeleteDisabled) return;
    dispatch(syncDeleteCartCover({ bookId: id, view, variantId: resolvedVariantId }));
  };

  return (
    <Body>
      <button
        type={'button'}
        aria-disabled={isMinusDisabled}
        className={`counter minus ${isMinusDisabled ? 'is-disabled' : ''}`}
        title={minusTitle}
        onClick={handleDecrease}
      >
        <img src={Minus} alt={'minus'} />
      </button>

      <div className={`count ${!isVariantAvailable && currentCount === 0 ? 'count-unavailable' : ''}`}>
        {currentCount}
      </div>

      <button
        type={'button'}
        aria-disabled={isPlusDisabled}
        className={`counter plus ${isPlusDisabled ? 'is-disabled' : ''}`}
        title={plusTitle}
        onClick={handleIncrease}
      >
        <img className={'svg-plus'} src={Plus} alt={'plus'} />
      </button>

      <button
        type={'button'}
        aria-disabled={isDeleteDisabled}
        className={`counter delete ${isDeleteDisabled ? 'is-disabled' : ''}`}
        title={deleteTitle}
        onClick={handleDelete}
      >
        <img src={Delete} alt={'delete'} />
      </button>
    </Body>
  );
};

export default BookCounter;

const Body = styled.div`
  display: flex;
  align-items: center;
  margin: 8px 0;
  max-width: 180px;

  .counter {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 32px;
    width: 32px;
    cursor: pointer;
    border-radius: 50%;
    transition: opacity 0.15s ease;

    &.is-disabled {
      opacity: 0.35;
      cursor: not-allowed;
    }
  }

  .minus {
    background: #00000016;
    border: none;
  }

  .count {
    font-size: 16px;
    margin: 0 20px;

    &.count-unavailable {
      color: #b9bac4;
    }

    @media screen and (max-width: 700px) {
      margin: 0 12px;
    }
  }

  .svg-plus {
    width: 16px;
  }

  .plus {
    background: #00000016;
    border: none;
  }

  .delete {
    background: none;
    border: none;
    margin-left: auto;
  }
`;
