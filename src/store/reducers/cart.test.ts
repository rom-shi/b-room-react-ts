import cartReducer, {
  decreaseCart,
  deleteCart,
  increaseCart,
  putCart,
} from './cart';

describe('cart reducer', () => {
  it('adds a hardcover book', () => {
    const state = cartReducer(undefined, putCart({ id: 'book-1', view: 'hard' }));

    expect(state.cartItems).toEqual([
      { cartId: 'book-1', hardCoverCount: 1, paperCoverCount: 0 },
    ]);
  });

  it('adds a paperback to a book that is already in the cart', () => {
    const withHard = cartReducer(undefined, putCart({ id: 'book-1', view: 'hard' }));
    const state = cartReducer(withHard, putCart({ id: 'book-1', view: 'paper' }));

    expect(state.cartItems).toEqual([
      { cartId: 'book-1', hardCoverCount: 1, paperCoverCount: 1 },
    ]);
  });

  it('increases the hardcover count', () => {
    const withHard = cartReducer(undefined, putCart({ id: 'book-1', view: 'hard' }));
    const state = cartReducer(withHard, increaseCart({ id: 'book-1', view: 'hard' }));

    expect(state.cartItems[0].hardCoverCount).toBe(2);
  });

  it('does not decrease the last copy of a single cover', () => {
    const withHard = cartReducer(undefined, putCart({ id: 'book-1', view: 'hard' }));
    const state = cartReducer(withHard, decreaseCart({ id: 'book-1', view: 'hard' }));

    expect(state.cartItems[0].hardCoverCount).toBe(1);
  });

  it('decreases a cover when the other cover is still in the cart', () => {
    const withHard = cartReducer(undefined, putCart({ id: 'book-1', view: 'hard' }));
    const withBoth = cartReducer(withHard, putCart({ id: 'book-1', view: 'paper' }));
    const state = cartReducer(withBoth, decreaseCart({ id: 'book-1', view: 'hard' }));

    expect(state.cartItems[0]).toEqual({
      cartId: 'book-1',
      hardCoverCount: 0,
      paperCoverCount: 1,
    });
  });

  it('removes only the selected cover when both covers are in the cart', () => {
    const withHard = cartReducer(undefined, putCart({ id: 'book-1', view: 'hard' }));
    const withBoth = cartReducer(withHard, putCart({ id: 'book-1', view: 'paper' }));
    const state = cartReducer(withBoth, deleteCart({ id: 'book-1', view: 'paper' }));

    expect(state.cartItems).toEqual([
      { cartId: 'book-1', hardCoverCount: 1, paperCoverCount: 0 },
    ]);
  });

  it('removes a book from the cart when the last remaining cover is deleted', () => {
    const withHard = cartReducer(undefined, putCart({ id: 'book-1', view: 'hard' }));
    const state = cartReducer(withHard, deleteCart({ id: 'book-1', view: 'hard' }));

    expect(state.cartItems).toEqual([]);
  });
});
