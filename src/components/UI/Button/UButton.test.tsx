import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import UButton from './UButton';

describe('UButton', () => {
  it('renders the label', () => {
    render(<UButton text="Buy" view="primary" />);

    expect(screen.getByRole('button', { name: 'Buy' })).toBeInTheDocument();
  });

  it('calls onClick when the button is pressed', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();

    render(<UButton text="Buy" view="secondary" onClick={onClick} />);
    await user.click(screen.getByRole('button', { name: 'Buy' }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
