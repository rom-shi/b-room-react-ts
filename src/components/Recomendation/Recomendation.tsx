import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { getRecommendationsApi } from '../../api/services/books';
import { BookModel } from '../../models/book';
import Book from '../Book/Book';
import scrollToTop from '../ScrollToTop/ScrollToTop';

interface ILocalBook {
  thisBook: string | undefined
}

const Recomendation: React.FC<ILocalBook> = ({ thisBook }) => {
  const [recomendationBook, setRecomendationBook] = useState<BookModel[]>([]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const resp = await getRecommendationsApi(thisBook);
        if (active) {
          setRecomendationBook(resp);
        }
      } catch (error) {
        console.error('Error getRecomendation >> ', error);
      }
    })();
    return () => {
      active = false;
    };
  }, [thisBook]);

  return (
    <>
      {recomendationBook.length > 0 &&
      <Body>
        <h3 className={'recomentation__title'}>Recomendation</h3>

        <div className={'recomentation__content'}>
          {recomendationBook.map((book) => (
            <Book
              book={book}
              key={book.bookId}
              onClick={() => scrollToTop()}
            />
          ))}
        </div>
      </Body>}
    </>
  );
};

export default Recomendation;

const Body = styled.section`
  display: flex;
  flex-direction: column;

  .recomentation__title {
    font-weight: 700;
    font-size: 40px;
    line-height: 60px;
    margin: 0 0 50px;
    color: var(--dark_blue);

    @media screen and (max-width: 520px) {
      font-size: 32px;
      line-height: 54px;
    }
  }

  .recomentation__content {
    display: flex;
    flex-wrap: wrap;
    gap: 16px;

    @media screen and (max-width: 700px) {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }
  }
`;
