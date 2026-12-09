import React, { useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { AxiosError } from 'axios';
import styled from 'styled-components';
import { createBookApi } from '../../api/services/books';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { loadGenreThunk, putOneBook } from '../../store/reducers/book';
import { isNetworkOrGatewayError } from '../../utils/networkStatus';
import UButton from '../../components/UI/Button/UButton';
import scrollToTop from '../../components/ScrollToTop/ScrollToTop';

const AddBook: React.FC = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const user = useAppSelector((state) => state.userSlice.user);
  const genres = useAppSelector((state) => state.bookSlice.genres);

  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState('');

  const [coverDataUrl, setCoverDataUrl] = useState<string>('');
  const [coverUrlInput, setCoverUrlInput] = useState<string>('');

  const [hardcover, setHardcover] = useState(true);
  const [hardPriceUsd, setHardPriceUsd] = useState('14.99');
  const [hardStock, setHardStock] = useState('25');

  const [paperback, setPaperback] = useState(true);
  const [paperPriceUsd, setPaperPriceUsd] = useState('11.99');
  const [paperStock, setPaperStock] = useState('35');

  const [news, setNews] = useState(true);
  const [bestsaller, setBestsaller] = useState(false);
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const [genreQuery, setGenreQuery] = useState('');

  const [errorMessage, setErrorMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const filteredGenres = useMemo(() => {
    const q = genreQuery.trim().toLowerCase();
    if (!q) return genres;
    return genres.filter((g) => g.genre.toLowerCase().includes(q));
  }, [genres, genreQuery]);

  if (user && user.role !== 'admin') {
    return <Navigate to={'/'} replace />;
  }

  const previewSrc = coverDataUrl || coverUrlInput.trim();

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage('Image size must be under 5 MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCoverDataUrl(reader.result);
        setCoverUrlInput('');
        setErrorMessage('');
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleGenre = (genreId: string) => {
    setSelectedGenres((prev) =>
      prev.includes(genreId) ? prev.filter((id) => id !== genreId) : [...prev, genreId],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMessage('');

    const cleanTitle = title.trim();
    const cleanAuthor = author.trim();

    if (!cleanTitle || !cleanAuthor) {
      setErrorMessage('Please fill in both Title and Author.');
      return;
    }

    if (!hardcover && !paperback) {
      setErrorMessage('Enable at least one cover edition (Hardcover or Paperback).');
      return;
    }

    const parsedHardUsd = Number(hardPriceUsd);
    const parsedPaperUsd = Number(paperPriceUsd);

    if (hardcover && (Number.isNaN(parsedHardUsd) || parsedHardUsd <= 0)) {
      setErrorMessage('Enter a valid Hardcover price in USD.');
      return;
    }

    if (paperback && (Number.isNaN(parsedPaperUsd) || parsedPaperUsd <= 0)) {
      setErrorMessage('Enter a valid Paperback price in USD.');
      return;
    }

    try {
      setSubmitting(true);
      const createdBook = await createBookApi({
        title: cleanTitle,
        author: cleanAuthor,
        description,
        photo: previewSrc || undefined,
        date,
        hardcover,
        paperback,
        // Database stores internal unit = USD / 100 (e.g. $14.99 -> 0.1499)
        hardPrice: hardcover ? Number((parsedHardUsd / 100).toFixed(4)) : 0,
        paperPrice: paperback ? Number((parsedPaperUsd / 100).toFixed(4)) : 0,
        hardStockCount: hardcover ? Math.max(0, Math.floor(Number(hardStock) || 0)) : 0,
        paperStockCount: paperback ? Math.max(0, Math.floor(Number(paperStock) || 0)) : 0,
        available: true,
        news,
        bestsaller,
        genre: selectedGenres,
      });

      dispatch(putOneBook(createdBook));
      dispatch(loadGenreThunk());
      scrollToTop();
      navigate(`/catalog/${createdBook.bookId}`);
    } catch (err) {
      console.error('Error >> ', err);

      if (err instanceof AxiosError) {
        if (isNetworkOrGatewayError(err)) {
          setErrorMessage('No connection');
          return;
        }
        const data = err.response?.data as { message?: string } | undefined;
        setErrorMessage(data?.message || 'Failed to create book');
        return;
      }
      setErrorMessage('Unexpected error while saving book');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Body>
      <Helmet>
        <title>Add new book</title>
      </Helmet>

      <div className={'page-header'}>
        <h1 className={'page-header__title'}>Add new book</h1>
      </div>

      <FormGrid onSubmit={handleSubmit}>
        <CoverColumn>
          <div className={`cover-preview${previewSrc ? ' cover-preview--filled' : ''}`}>
            {previewSrc ? (
              <img src={previewSrc} alt={'Book cover preview'} />
            ) : (
              <span>Cover preview</span>
            )}
          </div>

          <input
            ref={fileInputRef}
            type={'file'}
            accept={'image/jpeg,image/png,image/webp,image/gif'}
            hidden
            onChange={handleFileSelect}
          />

          <div className={'cover-actions'}>
            <button
              type={'button'}
              className={'cover-btn'}
              onClick={() => fileInputRef.current?.click()}
            >
              Upload file
            </button>

            {previewSrc && (
              <button
                type={'button'}
                className={'cover-btn cover-btn--clear'}
                onClick={() => {
                  setCoverDataUrl('');
                  setCoverUrlInput('');
                  if (fileInputRef.current) fileInputRef.current.value = '';
                }}
              >
                Clear
              </button>
            )}
          </div>

          <input
            type={'url'}
            placeholder={'Or paste image URL (https://...)'}
            value={coverUrlInput}
            onChange={(e) => {
              setCoverUrlInput(e.target.value);
              if (e.target.value.trim()) setCoverDataUrl('');
            }}
            style={{
              maxWidth: 280,
              padding: '9px 12px',
              borderRadius: 12,
              border: '1px solid var(--light_grey)',
              fontSize: 13,
              boxSizing: 'border-box',
            }}
          />

          <p className={'cover-hint'}>JPEG, PNG, WEBP up to 5 MB</p>
        </CoverColumn>

        <FieldsColumn>
          <div className={'row-2'}>
            <div className={'field'}>
              <label className={'field__label'} htmlFor={'book-title'}>
                Title *
              </label>
              <input
                id={'book-title'}
                className={'field__input'}
                type={'text'}
                placeholder={'e.g. Dune'}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className={'field'}>
              <label className={'field__label'} htmlFor={'book-author'}>
                Author *
              </label>
              <input
                id={'book-author'}
                className={'field__input'}
                type={'text'}
                placeholder={'e.g. Frank Herbert'}
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                required
              />
            </div>
          </div>

          <div className={'row-2'}>
            <div className={'field'}>
              <label className={'field__label'} htmlFor={'book-date'}>
                Publication date
              </label>
              <input
                id={'book-date'}
                className={'field__input'}
                type={'date'}
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>

            <div className={'field'} style={{ justifyContent: 'flex-end' }}>
              <span className={'field__label'}>Catalog badges</span>
              <div className={'flags-row'} style={{ padding: '10px 0' }}>
                <label className={'check-label'}>
                  <input
                    type={'checkbox'}
                    checked={news}
                    onChange={(e) => setNews(e.target.checked)}
                  />
                  New
                </label>

                <label className={'check-label'}>
                  <input
                    type={'checkbox'}
                    checked={bestsaller}
                    onChange={(e) => setBestsaller(e.target.checked)}
                  />
                  Bestseller
                </label>
              </div>
            </div>
          </div>

          <div className={'editions-card'}>
            <div className={'editions-card__row'}>
              <label className={'check-label'}>
                <input
                  type={'checkbox'}
                  checked={hardcover}
                  onChange={(e) => setHardcover(e.target.checked)}
                />
                Hardcover
              </label>

              <div>
                <span className={'editions-card__sublabel'}>Price ($ USD)</span>
                <input
                  className={'editions-card__input'}
                  type={'number'}
                  step={'0.01'}
                  min={'0'}
                  disabled={!hardcover}
                  value={hardPriceUsd}
                  onChange={(e) => setHardPriceUsd(e.target.value)}
                />
              </div>

              <div>
                <span className={'editions-card__sublabel'}>Stock</span>
                <input
                  className={'editions-card__input'}
                  type={'number'}
                  step={'1'}
                  min={'0'}
                  disabled={!hardcover}
                  value={hardStock}
                  onChange={(e) => setHardStock(e.target.value)}
                />
              </div>
            </div>

            <div className={'editions-card__row'}>
              <label className={'check-label'}>
                <input
                  type={'checkbox'}
                  checked={paperback}
                  onChange={(e) => setPaperback(e.target.checked)}
                />
                Paperback
              </label>

              <div>
                <span className={'editions-card__sublabel'}>Price ($ USD)</span>
                <input
                  className={'editions-card__input'}
                  type={'number'}
                  step={'0.01'}
                  min={'0'}
                  disabled={!paperback}
                  value={paperPriceUsd}
                  onChange={(e) => setPaperPriceUsd(e.target.value)}
                />
              </div>

              <div>
                <span className={'editions-card__sublabel'}>Stock</span>
                <input
                  className={'editions-card__input'}
                  type={'number'}
                  step={'1'}
                  min={'0'}
                  disabled={!paperback}
                  value={paperStock}
                  onChange={(e) => setPaperStock(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className={'genres-box'}>
            <div className={'genres-box__header'}>
              <span className={'field__label'}>
                Genres {selectedGenres.length > 0 ? `(${selectedGenres.length} selected)` : ''}
              </span>

              <input
                className={'genres-box__search'}
                type={'text'}
                placeholder={'Filter genres...'}
                value={genreQuery}
                onChange={(e) => setGenreQuery(e.target.value)}
              />
            </div>

            <div className={'genres-box__list'}>
              {filteredGenres.map((g) => {
                const active = selectedGenres.includes(g.genreId);
                return (
                  <button
                    key={g.genreId}
                    type={'button'}
                    className={`genre-pill${active ? ' genre-pill--active' : ''}`}
                    onClick={() => toggleGenre(g.genreId)}
                  >
                    {g.genre}
                  </button>
                );
              })}
            </div>
          </div>

          <div className={'field'}>
            <label className={'field__label'} htmlFor={'book-description'}>
              Description
            </label>
            <textarea
              id={'book-description'}
              className={'field__textarea'}
              placeholder={'Short synopsis or full book description...'}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          {errorMessage && <div className={'error-banner'}>{errorMessage}</div>}

          <div className={'submit-row'}>
            <UButton
              view={'primary'}
              text={submitting ? 'Saving...' : 'Create book'}
            />
            <UButton
              view={'secondary'}
              text={'Cancel'}
              onClick={(e) => {
                e.preventDefault();
                navigate('/catalog');
              }}
            />
          </div>
        </FieldsColumn>
      </FormGrid>
    </Body>
  );
};

export default AddBook;

const Body = styled.main`
  display: flex;
  flex-direction: column;
  max-width: var(--width_content);
  width: 100%;
  margin: 40px auto 80px;
  padding: 0 calc((1.3% - 9px) * 8);
  min-height: calc(100vh - 112px - 294px);
  box-sizing: border-box;

  @media screen and (max-width: 1024px) {
    padding: 0 16px;
    margin: 28px auto 64px;
  }

  .page-header {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 32px;

    &__title {
      margin: 0;
      font-size: 36px;
      font-weight: 700;
      line-height: 48px;
      color: var(--dark);

      @media screen and (max-width: 580px) {
        font-size: 28px;
        line-height: 36px;
      }
    }
  }
`;

const FormGrid = styled.form`
  display: grid;
  grid-template-columns: 280px 1fr;
  gap: 48px;
  align-items: start;

  @media screen and (max-width: 860px) {
    grid-template-columns: 1fr;
    gap: 32px;
  }
`;

const CoverColumn = styled.div`
  display: flex;
  flex-direction: column;
  gap: 14px;

  .cover-preview {
    width: 100%;
    aspect-ratio: 2 / 3;
    max-width: 280px;
    border-radius: 16px;
    background-color: var(--light);
    border: 2px dashed var(--light_grey);
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    color: var(--dark_grey);
    font-size: 14px;
    text-align: center;
    padding: 16px;
    box-sizing: border-box;

    &--filled {
      border: none;
      padding: 0;
    }

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
  }

  .cover-actions {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
    max-width: 280px;
  }

  .cover-btn {
    flex: 1;
    min-width: 120px;
    padding: 10px 14px;
    border-radius: 12px;
    border: 1px solid var(--dark_blue);
    background-color: var(--white);
    color: var(--dark_blue);
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    transition: background-color 0.15s ease, color 0.15s ease;

    &:hover {
      background-color: var(--light);
    }

    &--clear {
      flex: 0 0 auto;
      min-width: auto;
      border-color: var(--light_grey);
      color: var(--dark_grey);
    }
  }

  .cover-hint {
    margin: 0;
    font-size: 12px;
    line-height: 18px;
    color: var(--dark_grey);
    max-width: 280px;
  }
`;

const FieldsColumn = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;

  .row-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;

    @media screen and (max-width: 580px) {
      grid-template-columns: 1fr;
    }
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: 6px;

    &__label {
      font-size: 14px;
      font-weight: 500;
      color: var(--dark_blue);
    }

    &__input,
    &__textarea {
      width: 100%;
      box-sizing: border-box;
      padding: 12px 16px;
      border-radius: 14px;
      border: 1px solid transparent;
      background-color: var(--light);
      color: var(--dark);
      font-size: 15px;
      line-height: 22px;
      outline: none;
      transition: border-color 0.15s ease, background-color 0.15s ease;

      &:focus {
        border-color: var(--dark_blue);
        background-color: var(--white);
      }

      &:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }
    }

    &__textarea {
      min-height: 130px;
      resize: vertical;
    }
  }

  .editions-card {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 18px 20px;
    border-radius: 16px;
    background-color: var(--light);

    &__row {
      display: grid;
      grid-template-columns: 150px 1fr 120px;
      gap: 14px;
      align-items: center;

      @media screen and (max-width: 640px) {
        grid-template-columns: 1fr 1fr;

        label:first-child {
          grid-column: 1 / -1;
        }
      }
    }

    &__input {
      width: 100%;
      box-sizing: border-box;
      padding: 9px 12px;
      border-radius: 12px;
      border: 1px solid var(--light_grey);
      background-color: var(--white);
      color: var(--dark);
      font-size: 14px;
      outline: none;

      &:focus {
        border-color: var(--dark_blue);
      }

      &:disabled {
        opacity: 0.5;
        background-color: var(--light);
      }
    }

    &__sublabel {
      display: block;
      font-size: 12px;
      color: var(--dark_grey);
      margin-bottom: 4px;
    }
  }

  .flags-row {
    display: flex;
    flex-wrap: wrap;
    gap: 24px;
  }

  .check-label {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 15px;
    font-weight: 500;
    color: var(--dark);
    cursor: pointer;
    user-select: none;

    input {
      width: 18px;
      height: 18px;
      accent-color: var(--dark_blue);
      cursor: pointer;
    }
  }

  .genres-box {
    display: flex;
    flex-direction: column;
    gap: 10px;

    &__header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    &__search {
      max-width: 220px;
      padding: 6px 12px;
      border-radius: 10px;
      border: 1px solid var(--light_grey);
      font-size: 13px;
      outline: none;

      &:focus {
        border-color: var(--dark_blue);
      }
    }

    &__list {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      max-height: 176px;
      overflow-y: auto;
      padding: 12px;
      border-radius: 14px;
      background-color: var(--light);
    }
  }

  .genre-pill {
    padding: 5px 12px;
    border-radius: 999px;
    border: 1px solid var(--light_grey);
    background-color: var(--white);
    color: var(--dark_blue);
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.15s ease;

    &--active {
      background-color: var(--dark_blue);
      border-color: var(--dark_blue);
      color: var(--white);
    }
  }

  .error-banner {
    padding: 12px 16px;
    border-radius: 12px;
    background-color: #fdecea;
    color: #b71c1c;
    font-size: 14px;
    font-weight: 500;
  }

  .submit-row {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-top: 4px;
  }
`;
