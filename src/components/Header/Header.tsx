import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { reqPagination, reqQuery } from '../../store/reducers/request';
import { isCatalogRoute } from '../../utils/catalogSearchParams';
import ULink from '../UI/Link/ULink';
import logo from '../../assets/logo-header.svg';
import searchIco from '../../assets/search-ico.svg';
import clearIco from '../../assets/icons/Close.svg';
import cartIco from '../../assets/button-cart.svg';
import favoriteIco from '../../assets/button-favorite.svg';
import userIco from '../../assets/button_user.svg';

const Header: React.FC = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const user = useAppSelector((state) => state.userSlice.user);
  const cartBooks = useAppSelector((state) => state.cartSlice.cartItems);
  const selectedQuery = useAppSelector((state) => state.requestSlice.selectedQuery);

  const [searchValue, setSearchValue] = useState<string>(selectedQuery);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cartPositionsCount = cartBooks.reduce(
    (sum, item) => sum + (item.hardCoverCount > 0 ? 1 : 0) + (item.paperCoverCount > 0 ? 1 : 0),
    0,
  );

  useEffect(() => {
    setSearchValue(selectedQuery);
  }, [selectedQuery]);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value;
    setSearchValue(rawValue);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      debounceTimerRef.current = null;
      const trimmed = rawValue.trim();

      dispatch(reqQuery({ query: trimmed }));
      dispatch(reqPagination(0));

      if (!isCatalogRoute(window.location.pathname) && trimmed.length > 0) {
        navigate(`/catalog?search=${encodeURIComponent(trimmed)}`);
      }
    }, 500);
  };

  const getPageName = () => {
    switch (location.pathname) {
    case '/': return 'Catalog';
    case '/cart': return 'Cart';
    case '/signup': return 'Sign Up';
    case '/login': return 'Log In';
    case '/catalog': return 'Catalog';
    case '/favorite': return 'Favorite';
    case '/profile': return 'Profile';
    case '/payment': return 'Payment';
    default: return 'Catalog';
    }
  };

  const clearInput = () => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    setSearchValue('');
    dispatch(reqQuery({ query: '' }));
    dispatch(reqPagination(0));
  };

  return (
    <Body>
      <div className={'header'}>
        <NavLink to={'/'} className={'header__logo'} title={'Home page'}>Header logo</NavLink>

        <div className={'header__center'}>
          <div className={'header__center__label'}>{getPageName()}</div>

          <div className={'header__input'}>
            <img className={'header__input__ico'} src={searchIco} alt='search icon' />

            <input
              className={'header__input__body'}
              placeholder={'Search in catalog'}
              value={searchValue}
              onChange={handleInputChange}
            />

            {searchValue.length > 0 && (
              <img className={'header__input__clear'} src={clearIco} alt={'clear search'} onClick={clearInput} />
            )}
          </div>
        </div>

        {user
          ? <nav className={'header__navbar'}>
            <NavLink to={'/cart'} className={'header__navbar__cart'}>
              Cart
              {cartPositionsCount !== 0 && <div className={'cart__position'}>{cartPositionsCount}</div>}
            </NavLink>

            <NavLink to={'/favorite'} className={'header__navbar__favorite'}>Favorite</NavLink>

            <NavLink to={'/profile'} className={'header__navbar__user'}>Profile</NavLink>
          </nav>
          : <nav className={'header__auth'}>
            <ULink to={'/signup'} text={'Sign Up'} view={'secondary'} className={'signup__button'} />

            <ULink to={'/login'} text={'Log In'} view={'primary'} className={'login__button'} />
          </nav>
        }
      </div>

      <div className={'header__input__mobile'}>
        <img className={'header__input__ico'} src={searchIco} alt={'search icon'} />

        <input
          className={'header__input__body'}
          placeholder={'Search in catalog'}
          value={searchValue}
          onChange={handleInputChange}
        />

        {searchValue.length > 0 && (
          <img className={'header__input__clear'} src={clearIco} alt={'clear search'} onClick={clearInput} />
        )}
      </div>
    </Body>
  );
};

export default Header;

const Body = styled.header`
  margin: 24px auto;
  padding: 0 calc((1.3% - 9px) * 8);
  max-width: var(--width_content);

  @media (max-width: 1024px) {
    padding: 0 16px;   
  }

  @media (max-width: 520px) {
    margin: 16px auto;
  }

  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    max-width: var(--width_content);
  }

  .header__logo {
    min-width: 88.5px;
    min-height: 46px;
    background-image: url("${logo}");
    background-size: cover;
    color: #00000000;
    font-size: 1px;    

    @media (max-width: 1024px) {
      min-width: 62px;
      min-height: 31px;    
    }
  }

  .header__center {
    display: flex;
    align-items: center;
    justify-content: space-between;
    max-width: 782px;
    width: 100%;
    
    &__label {
      display: flex;
      color: #000000;
      font-weight: 500;
      font-size: 16px;
      line-height: 24px;
      justify-content: center;
      width: 100%;
      max-width: 152px;

      @media (max-width: 1024px) {
        max-width: 90px;
      }

      @media (max-width: 520px) {
        margin: 0 auto;
      }
    }
  }

  .header__input {
    display: flex;
    position: relative;
    width: 100%;

    @media (max-width: 520px) {
      display: none;
    }
    
    &__ico {
      display: flex;
      position: absolute;
      top: 20px;
      left: 24px;

      @media (max-width: 1024px) {
        top: 12px;
        left: 12px;
      }
    }
    
    &__body {
      height: 24px;
      width: 100%;
      padding: 20px 20px 20px 64px;
      border: none;
      display: flex;
      align-items: center;
      letter-spacing: 0.75px;
      color: black;
      background: var(--light);
      border-radius: 16px;
      outline: none;
      font-weight: 400;
      font-size: 16px;
      line-height: 24px;

      @media (max-width: 1024px) {
        padding: 12px 12px 12px 46px;
      }
    }

    &__clear {
      display: flex;
      position: absolute;
      top: 20px;
      right: 24px;
      cursor: pointer;
      
      @media (max-width: 1024px) {
        top: 12px;
        right: 14px;
      }
    }
  }

  .header__input__mobile {
    display: none;
    position: relative;
    width: 100%;
    margin-top: 20px;

    @media (max-width: 520px) {
      display: flex;
    }
  }

  .header__navbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    min-width: 230px;
    margin-left: 51px; 

    @media (max-width: 1024px) {
      margin-left: 20px; 
      min-width: 150px;
    }

    @media (max-width: 520px) {
      margin-left: 0px; 
    }

    
    @media (max-width: 400px) {
      min-width: 130px; 
    }
  
    &__cart {
      background-image: url("${cartIco}");
      background-size: cover;
      width: 48px;
      height: 48px;
      position: relative;
      color: #00000000;
      font-size: 1px;
      
      .cart__position {
        position: absolute;
        top: -5px;
        right: -5px;
        display: flex;
        justify-content: center;
        align-items: center;
        background: var(--green);
        border-radius: 50%;
        color: var(--dark_blue);
        font-weight: 600;
        font-size: 14px;
        width: 20px;
        height: 20px;
      }

      @media (max-width: 1024px) {
        width: 33px;
        height: 34px;
      }
    }

    &__favorite {
      background-image: url("${favoriteIco}");
      background-size: cover;
      background-color: white;
      width: 48px;
      height: 48px;
      border: none;
      cursor: pointer;
      color: #00000000;
      font-size: 1px;

      @media (max-width: 1024px) {
        width: 33px;
        height: 33px;
      }
    }

    &__user {
      background-image: url("${userIco}");
      background-size: cover;
      width: 48px;
      height: 48px;
      color: #00000000;
      font-size: 1px;

      @media (max-width: 1024px) {
        width: 33px;
        height: 33px;
      }
    }
  }

  .header__auth {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-left: 51px; 
    gap: 16px;

    @media (max-width: 1024px) {
      margin-left: 20px; 
    }

    @media (max-width: 650px) {
      gap: 8px;
    }
    
    @media (max-width: 520px) {
      margin-left: 0px; 
    }
  }

  .signup__button {
    @media (max-width: 1024px) {
      width: 80px;
      height: 35px;
    }  
  }

  .login__button {
    @media (max-width: 1024px) {
      width: 80px;
      height: 35px;
    }  
  }
`;
