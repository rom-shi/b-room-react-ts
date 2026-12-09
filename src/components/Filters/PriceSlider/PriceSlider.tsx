import { useCallback, useEffect, useState, useRef } from 'react';
import './styles.css';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { reqPagination, reqPrice } from '../../../store/reducers/request';

interface IPrice {
  minVal: number
  maxVal: number
};

const PriceSlider: React.FC = () => {
  const dispatch = useAppDispatch();

  const { minPrice, maxPrice, catalogStatus } = useAppSelector((state) => state.bookSlice);
  const { selectedMinPrice, selectedMaxPrice } = useAppSelector((state) => state.requestSlice);

  const [minVal, setMinVal] = useState<number>(selectedMinPrice || minPrice);
  const [maxVal, setMaxVal] = useState<number>(selectedMaxPrice || maxPrice);

  const range = useRef<HTMLDivElement>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setMinVal(selectedMinPrice > 0 ? selectedMinPrice : minPrice);
    setMaxVal(selectedMaxPrice > 0 ? selectedMaxPrice : maxPrice);
  }, [selectedMinPrice, selectedMaxPrice, minPrice, maxPrice]);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const schedulePriceDispatch = useCallback(
    (price: IPrice) => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = setTimeout(() => {
        debounceTimerRef.current = null;
        dispatch(reqPrice(price));
        dispatch(reqPagination(0));
      }, 500);
    },
    [dispatch],
  );

  const getPercent = useCallback(
    (value: number) => {
      if (maxPrice <= minPrice) return 0;
      return Math.round(((value - minPrice) / (maxPrice - minPrice)) * 100);
    },
    [minPrice, maxPrice],
  );

  useEffect(() => {
    if (!range.current || maxPrice <= minPrice) return;
    const clampedMin = Math.max(minPrice, Math.min(minVal, maxPrice));
    const clampedMax = Math.max(clampedMin, Math.min(maxVal, maxPrice));
    const minPercent = getPercent(clampedMin);
    const maxPercent = getPercent(clampedMax);

    range.current.style.left = `${minPercent}%`;
    range.current.style.width = `${Math.max(0, maxPercent - minPercent)}%`;
  }, [minVal, maxVal, minPrice, maxPrice, getPercent]);

  const onMinChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = Math.floor(Math.min(+event.target.value, maxVal - 1));

    setMinVal(value);
    event.target.value = value.toString();
    schedulePriceDispatch({ minVal: value, maxVal });
  };

  const onMaxChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = Math.ceil(Math.max(+event.target.value, minVal + 1));

    setMaxVal(value);
    event.target.value = value.toString();
    schedulePriceDispatch({ minVal, maxVal: value });
  };

  const isDisconnected =
    catalogStatus === 'error' || (maxPrice <= 0 && catalogStatus !== 'loading');

  if (isDisconnected) {
    return (
      <div className={'container container--empty'}>
        <span className={'slider__no-connection'}>No connection</span>
      </div>
    );
  }

  return (
    <div className={'container'}>
      <input
        max={maxPrice}
        min={minPrice}
        onChange={onMinChange}
        type={'range'}
        value={minVal}
        className={'thumb thumb--zindex-3'}
      />

      <input
        className={'thumb thumb--zindex-4'}
        max={maxPrice}
        min={minPrice}
        onChange={onMaxChange}
        type={'range'}
        value={maxVal}
      />

      <div className={'slider'}>
        <div className={'slider__track'} />
        <div className={'slider__range'} ref={range} />
        <div className={'slider__left-value'}>$ {minVal}</div>
        <div className={'slider__right-value'}>$ {maxVal}</div>
      </div>
    </div>
  );
};

export default PriceSlider;
