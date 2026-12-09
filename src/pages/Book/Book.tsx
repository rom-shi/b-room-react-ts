import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import styled from 'styled-components';
import parse from 'html-react-parser';
import { CartItem, removeBookFromCartState, syncAddToCart } from '../../store/reducers/cart';
import { useAppSelector, useAppDispatch } from '../../store/hooks';
import {
  getOneBookThunk,
  loadGenreThunk,
  putCatalogBooks,
  removeBookEverywhere,
} from '../../store/reducers/book';
import { reqGenres, reqPagination } from '../../store/reducers/request';
import {
  addFavoriteBook,
  purgeDeletedBookFromUser,
  removeFavoriteBook,
} from '../../store/reducers/user';
import { AxiosError } from 'axios';
import { deleteBookApi } from '../../api/services/books';
import { toggleFavoriteBookApi } from '../../api/services/users';
import { isNetworkOrGatewayError } from '../../utils/networkStatus';
import { BookModel, getBookVariant } from '../../models/book';
import scrollToTop from '../../components/ScrollToTop/ScrollToTop';
import AuthBanner from '../../components/AuthBanner/AuthBanner';
import BookButton from '../../components/Book/Button/BookButton';
import BookCounter from '../../components/BookCounter/BookCounter';
import Comments from '../../components/Comments/Comments';
import Loader from '../../components/Loaders/Loader';
import RateBook from '../../components/Book/RateBook/RateBook';
import Recomendation from '../../components/Recomendation/Recomendation';
import starFilled from '../../assets/star-filled.svg';
import favoriteButton from '../../assets/button-favorite_unpressed.svg';
import favoriteButtonActive from '../../assets/button-favorite_pressed.svg';

const Book: React.FC = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const params = useParams<{id: string | undefined}>();

  const cartItems = useAppSelector((state) => state.cartSlice.cartItems);
  const book = useAppSelector((state) => state.bookSlice.oneBook);
  const genres = useAppSelector((state) => state.bookSlice.genres);
  const status = useAppSelector((state) => state.bookSlice.oneBookStatus);
  const user = useAppSelector((state) => state.userSlice.user);

  const [thisBookInCart, setThisBookInCart] = useState<CartItem>();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    setConfirmDelete(false);
    setDeleteError(null);
    dispatch(getOneBookThunk(params.id));
  }, [dispatch, params.id]);

  useEffect(() => {
    setThisBookInCart(cartItems.filter((item) => item.cartId === book?.bookId)[0]);
  }, [cartItems, book]);

  const handleAddToCartPaper = (id: string, available: boolean, variantId?: string) => {
    if (!available) return;
    dispatch(syncAddToCart({ bookId: id, view: 'paper', variantId }));
  };

  const handleAddToCartHard = (id: string, available: boolean, variantId?: string) => {
    if (!available) return;
    dispatch(syncAddToCart({ bookId: id, view: 'hard', variantId }));
  };

  const handleToggleFavorite = (id: string) => {
    if (user?.favoriteBooks.includes(id)) {
      dispatch(removeFavoriteBook({ id }));
    } else {
      dispatch(addFavoriteBook({ id }));
    }

    toggleFavoriteBookApi(id).catch(() => undefined);
  };

  const isFavoriteBook = Boolean(book && user?.favoriteBooks.includes(book.bookId));
  const isAdmin = user?.role === 'admin';

  const handleConfirmDeleteBook = async (targetBook: BookModel) => {
    if (isDeleting) return;
    setDeleteError(null);

    try {
      setIsDeleting(true);
      await deleteBookApi(targetBook.bookId);

      const variantIds = (targetBook.variants ?? []).map((v) => v.variantId);
      dispatch(removeBookEverywhere(targetBook.bookId));
      dispatch(removeBookFromCartState(targetBook.bookId));
      dispatch(purgeDeletedBookFromUser({ bookId: targetBook.bookId, variantIds }));
      dispatch(loadGenreThunk());

      scrollToTop();
      navigate('/catalog', { replace: true });
    } catch (err) {
      console.error('Error >> ', err);

      if (isNetworkOrGatewayError(err as AxiosError)) {
        setDeleteError('No connection to server. Please try again.');
      } else {
        const message =
          (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          'Failed to delete book';
        setDeleteError(message);
      }
      setIsDeleting(false);
    }
  };

  const handleSetGenre = (id: string) => {
    scrollToTop();
    dispatch(reqGenres({ genresId: [id] }));
    dispatch(reqPagination(0));
    dispatch(putCatalogBooks([]));
    navigate(`/catalog?genres=${encodeURIComponent(id)}`);
  };

  if (status === 'loading' || genres.length === 0) {
    return (
      <Body>
        <Loader />
      </Body>
    );
  }

  if (status === 'error') {
    return (
      <Body>
        Error
      </Body>
    );
  }

  const getBookDescription = (book: BookModel) => {
    const paperVariant = getBookVariant(book, 'paper');
    const hardVariant = getBookVariant(book, 'hard');
    const isPaperAvailable = paperVariant ? paperVariant.available : book.available;
    const isHardAvailable = hardVariant ? hardVariant.available : book.available;
    const paperPrice = paperVariant ? paperVariant.price : book.paperPrice;
    const hardPrice = hardVariant ? hardVariant.price : book.hardPrice;

    return <>
      <h4 className={'discription__content__title-m'}>Description</h4>

      <p className={'discription__content__text'}>
        {parse(book.description)}
      </p>

      <p className={'discription__content__date'}>
        Published: {book.date}
      </p>

      <div className={'discription__content__genres'}>
        {book.genre.map((genre) => {
          const name = genres.find((item) => item.genreId === genre);
          if (!name) return null;

          return (
            <div
              key={name.genreId}
              onClick={() => handleSetGenre(name.genreId)}
            >
              {name.genre}
            </div>
          );
        })}
      </div>

      <div className={'buy__buttons'}>
        <div className={'buy__buttons__wrapper'}>
          <p className={'buy__buttons__label'}>Paperback</p>

          {thisBookInCart?.paperCoverCount
            ? <BookCounter
              id={book.bookId}
              view={'paper'}
              variantId={paperVariant?.variantId}
              variant={paperVariant}
            />
            : <BookButton
              available={isPaperAvailable}
              onClick={() => handleAddToCartPaper(book.bookId, isPaperAvailable, paperVariant?.variantId)}
              title={isPaperAvailable ? `$ ${(paperPrice * 100).toFixed(2)} USD` : 'Not available'}
              view={isPaperAvailable ? '' : 'not-availble'}
            />
          }
        </div>
        <div className={'buy__buttons__wrapper'}>
          <p className={'buy__buttons__label'}>Hardcover</p>

          {thisBookInCart?.hardCoverCount
            ? <BookCounter
              id={book.bookId}
              view={'hard'}
              variantId={hardVariant?.variantId}
              variant={hardVariant}
            />
            : <BookButton
              available={isHardAvailable}
              onClick={() => handleAddToCartHard(book.bookId, isHardAvailable, hardVariant?.variantId)}
              title={isHardAvailable ? `$ ${(hardPrice * 100).toFixed(2)} USD` : 'Not available'}
              view={isHardAvailable ? '' : 'not-availble'}
            />
          }
        </div>
      </div>

      {isAdmin && (
        <div className={'admin-delete'}>
          {!confirmDelete ? (
            <button
              type={'button'}
              className={'admin-delete__trigger'}
              onClick={() => {
                setDeleteError(null);
                setConfirmDelete(true);
              }}
            >
              Delete book
            </button>
          ) : (
            <div className={'admin-delete__confirm'}>
              <p className={'admin-delete__text'}>
                Delete «{book.title}» permanently? This action cannot be undone.
              </p>

              {deleteError && (
                <p className={'admin-delete__error'}>{deleteError}</p>
              )}

              <div className={'admin-delete__actions'}>
                <button
                  type={'button'}
                  className={'admin-delete__btn admin-delete__btn--danger'}
                  disabled={isDeleting}
                  onClick={() => handleConfirmDeleteBook(book)}
                >
                  {isDeleting ? 'Deleting...' : 'Yes, delete'}
                </button>
                <button
                  type={'button'}
                  className={'admin-delete__btn admin-delete__btn--cancel'}
                  disabled={isDeleting}
                  onClick={() => {
                    setConfirmDelete(false);
                    setDeleteError(null);
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </>;
  };

  return (
    <Body>

      {book
        ? <>
          <Helmet>
            <title>{book.title}</title>
          </Helmet>

          <section className={'discription'}>
            <div className={'discription__top'}>

              <div className={'discription__photo'}>
                <img className={'discription__photo__img'} src={book.photo} alt={'Book photo'}/>

                {user && (
                  <button
                    type={'button'}
                    className={`discription__favorite${isFavoriteBook ? ' discription__favorite--active' : ''}`}
                    onClick={() => handleToggleFavorite(book.bookId)}
                    title={isFavoriteBook ? 'Remove from favorites' : 'Add to favorite'}
                    aria-label={isFavoriteBook ? 'Remove from favorites' : 'Add to favorite'}
                  />
                )}
              </div>

              <div className={'discription__content'}>
                <h3 className={'discription__content__title'}>{book.title}</h3>

                <h4 className={'discription__content__title-m'}>{book.author}</h4>

                {/* {user */}
                  {/* // ? <div> */}
                    {/* <div className={'discription__content__rating'}>
                      <div className={'discription__content__rating__star'} />
                      {book.rating.toFixed(1)}
                    </div> */}
                    <RateBook bookId={book.bookId} rating={book.rating} />
                  {/* </div>
                  : 
                  <div className={'discription__content__stars'}><StarCounter rating={book.rating} /></div> */}
                {/* } */}

                <div className={'discription__content-pc'}>
                  {getBookDescription(book)}
                </div>
              </div>
            </div>

            <div className={'discription__content-mobile'}>
              {getBookDescription(book)}
            </div>
          </section>

          <Comments bookId={book.bookId} />

          {!user && <AuthBanner />}

          <Recomendation thisBook={book.bookId} />
        </>
        : <Loader/>
      }
    </Body>
  );
};

export default Book;

const Body = styled.main`
  display: flex;
  flex-direction: column;
  margin: 0 auto;
  padding: 24px calc((1.3% - 9px) * 8); 
  max-width: var(--width_content);
  margin-top: 60px;
  min-height: calc(100vh - 112px - 294px);
  gap: 96px;

  @media (max-width: 1024px) {
    padding: 24px 16px;
    gap: 64px;
  }

  @media screen and (max-width: 960px) {
    margin: 40px auto 48px;
  }

  .discription {
    display: flex;

    @media (max-width: 520px) {
      flex-direction: column;
    }

    &__top {
      display: flex
    }

    &__content-pc {
      display: flex;
      flex-direction: column;

      @media (max-width: 520px) {
        display: none;
      }
    }

    &__photo {
      position: relative;
      display: flex;
      height: fit-content;
    }

    &__favorite {
      position: absolute;
      top: 24px;
      left: 24px;
      display: flex;
      width: 56px;
      height: 56px;
      padding: 0;
      border: none;
      border-radius: 50%;
      cursor: pointer;
      background: url("${favoriteButton}") no-repeat center / contain;
      transition: background-image 0.2s ease;

      @media (hover: hover) and (pointer: fine) {
        &:hover {
          background: url("${favoriteButtonActive}") no-repeat center / contain;
        }
      }

      &--active {
        background: url("${favoriteButtonActive}") no-repeat center / contain;
      }

      @media (max-width: 960px) {
        top: 16px;
        left: 16px;
        width: 44px;
        height: 44px;
      }

      @media (max-width: 580px) {
        top: 12px;
        left: 12px;
        width: 36px;
        height: 36px;
      }
    }

    &__photo__img {
      height: 799px;
      width: 522px;
      border-radius: 20px;

      @media (max-width: 1024px) {
        height: 650px;
        width: 400px;
      }
      @media (max-width: 960px) {
        height: 540px;
        width: 350px;
      }

      @media (max-width: 830px) {
        height: 340px;
        width: 220px;
      }

      @media (max-width: 580px) {
        height: 300px;
        width: 200px;
      }

      @media (max-width: 520px) {
        height: 250px;
        width: 160px;
      }
    }

    &__content {
      display: flex;
      flex-direction: column;
      margin-left: 128px;

      @media (max-width: 1200px) {
        margin-left: 64px;
      }

      @media (max-width: 1120px) {
        margin-left: 32px;
      }

      @media (max-width: 700px) {
        margin-left: 24px;
      }

      @media (max-width: 520px) {
        margin-left: 16px;
        width: 100%;
      }

      &__title {
        font-weight: 700;
        font-size: 40px;
        line-height: 60px;
        margin: 0;

        @media (max-width: 580px) {
          font-size: 32px;
          line-height: 46px;
        }

        @media (max-width: 520px) {
          font-size: 24px;
          line-height: 32px;
        }
      }

      &__title-m {
        font-weight: 500;
        font-size: 24px;
        line-height: 36px;
        margin: 0;

        @media (max-width: 520px) {
          font-size: 18px;
          line-height: 32px;
          font-weight: 600;
          margin-top: 32px;
        }
      }

      &__stars {
        max-width: 300px;

        @media screen and (max-width: 960px) {
          max-width: 220px;
        }
      }

      &__text {
        font-weight: 500;
        font-size: 16px;
        line-height: 24px;
        margin: 12px 0;

        @media (max-width: 520px) {
          font-weight: 400;
        }
      }

      &__date {

      }

      &__genres {
        display: flex;
        margin: 10px 0 74px;
        flex-wrap: wrap;
        gap: 12px;

        @media screen and (max-width: 960px) {
          margin: 10px 0 32px;
        }

        div {
          padding: 3px 8px;
          border: 1px solid black;
          border-radius: 5px;
          cursor: pointer;
          min-width: max-content;
        }
      }

      &__rating {
        display: none;
        font-weight: 500;
        font-size: 16px;
        line-height: 24px;
        color: var(--dark_grey);
        margin-top: 16px;

        @media screen and (max-width: 400px) {
          display: flex;
        }

        &__star {
          background: url("${starFilled}");
          background-size: cover;
          width: 20px;
          height: 20px;
          margin-right: 8px;
        }
      }
    }

    &__content-mobile {
      display: none;

      @media screen and (max-width: 520px) {
        display: flex;
        flex-direction: column;
      }
    }
  }

  .buy__buttons {
    display: flex;
    
    &__wrapper {
      display: flex;
      flex-direction: column;
      width: 100%;

      :nth-child(1) {
        margin-right: 20px
      }
    }

    &__label {
      font-size: 14px;
    }
  }

  .admin-delete {
    margin-top: 28px;

    &__trigger {
      padding: 9px 18px;
      border-radius: 12px;
      border: 1.5px solid rgba(195, 0, 82, 0.45);
      background: transparent;
      color: #c30052;
      font-family: inherit;
      font-size: 14px;
      font-weight: 500;
      cursor: pointer;
      transition: background 0.15s ease, border-color 0.15s ease;

      @media (hover: hover) and (pointer: fine) {
        &:hover {
          background: rgba(195, 0, 82, 0.08);
          border-color: #c30052;
        }
      }
    }

    &__confirm {
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding: 16px 20px;
      border-radius: 16px;
      background: rgba(195, 0, 82, 0.06);
      border: 1px solid rgba(195, 0, 82, 0.28);
    }

    &__text {
      margin: 0;
      font-size: 14px;
      font-weight: 500;
      line-height: 20px;
      color: var(--dark_blue);
    }

    &__error {
      margin: 0;
      font-size: 13px;
      font-weight: 500;
      color: #c30052;
    }

    &__actions {
      display: flex;
      gap: 12px;
      flex-wrap: wrap;
    }

    &__btn {
      padding: 8px 18px;
      border-radius: 10px;
      font-family: inherit;
      font-size: 14px;
      font-weight: 500;
      cursor: pointer;
      border: none;

      &:disabled {
        opacity: 0.6;
        cursor: default;
      }

      &--danger {
        background: #c30052;
        color: #ffffff;
      }

      &--cancel {
        background: #e4e7ec;
        color: var(--dark_blue);
      }
    }
  }
`;
