import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventCard } from './EventCard';
import type { EventItem } from '../types';

const future = new Date(Date.now() + 7 * 86_400_000).toISOString();
const base: EventItem = {
  id: 1, code: 'ROCK-1', name: 'Rock Night', venue: 'Arena', category: 'concert', description: 'Loud',
  dateTime: future, price: 500, seatsAvailable: 20,
};
const noop = () => {};
const renderCard = (event: EventItem, isAdmin = false, onBook = noop) =>
  render(<EventCard event={event} isAdmin={isAdmin} onBook={onBook} onEdit={noop} onDelete={noop} onAddSeats={noop} />);

describe('<EventCard />', () => {
  it('shows event details and an enabled Book button', async () => {
    const onBook = vi.fn();
    renderCard(base, false, onBook);
    expect(screen.getByText('Rock Night')).toBeInTheDocument();
    expect(screen.getByText('20 seats left')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /book rock night/i }));
    expect(onBook).toHaveBeenCalledWith(base);
  });

  it('disables the Book button when sold out', () => {
    renderCard({ ...base, seatsAvailable: 0 });
    expect(screen.getByRole('button', { name: /book rock night/i })).toBeDisabled();
  });

  it('disables the Book button when the event has started', () => {
    renderCard({ ...base, dateTime: new Date(Date.now() - 60_000).toISOString() });
    expect(screen.getByRole('button', { name: /book rock night/i })).toBeDisabled();
  });

  it('shows admin actions only to admins', () => {
    const { rerender } = renderCard(base);
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
    rerender(<EventCard event={base} isAdmin onBook={noop} onEdit={noop} onDelete={noop} onAddSeats={noop} />);
    expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument();
  });
});
