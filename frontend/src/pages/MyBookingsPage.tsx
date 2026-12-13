import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { canCancel, hasStarted } from '../lib/rules';
import { CATEGORY_STYLE, formatDateTime, formatPrice } from '../lib/format';
import type { Booking } from '../types';

function StatusBadge({ booking }: { booking: Booking }) {
  if (booking.status === 'cancelled') {
    return <span className="rounded-full bg-ink/5 px-2.5 py-1 text-xs font-bold text-ink/50">CANCELLED</span>;
  }
  if (hasStarted(booking.event)) {
    return <span className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-bold text-sky-700">ATTENDED</span>;
  }
  return <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">CONFIRMED</span>;
}

/** The logged-in user's bookings with the ability to cancel eligible ones. */
export function MyBookingsPage() {
  const notify = useToast();
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [cancelling, setCancelling] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      setBookings(await api.myBookings());
    } catch (err) {
      notify('error', (err as Error).message);
      setBookings([]);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const cancel = async (booking: Booking) => {
    if (!window.confirm(`Cancel ${booking.tickets} ticket(s) for ${booking.event.name}?`)) return;
    setCancelling(booking.id);
    try {
      await api.cancelBooking(booking.id);
      notify('success', 'Booking cancelled — seats released');
      await load();
    } catch (err) {
      notify('error', (err as Error).message);
    } finally {
      setCancelling(null);
    }
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:py-12">
      <h1 className="font-display text-4xl font-extrabold sm:text-5xl">My bookings</h1>
      <p className="mt-2 text-ink/60">Every ticket you've booked, in one place.</p>

      {bookings === null ? (
        <div className="mt-8 space-y-4">
          {[0, 1].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-3xl bg-ink/5" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="mt-8 rounded-3xl border-2 border-dashed border-ink/10 p-12 text-center">
          <div className="text-5xl">🎫</div>
          <p className="mt-3 font-display text-xl font-extrabold">No bookings yet</p>
          <Link to="/" className="btn-primary mt-4">Browse events</Link>
        </div>
      ) : (
        <ul className="mt-8 space-y-4">
          {bookings.map((booking) => {
            const style = CATEGORY_STYLE[booking.event.category] ?? CATEGORY_STYLE.other;
            const cancelled = booking.status === 'cancelled';
            return (
              <li
                key={booking.id}
                className={`flex flex-col overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-ink/5 sm:flex-row ${cancelled ? 'opacity-60' : ''}`}
              >
                <div className={`flex items-center justify-center bg-gradient-to-br ${style.gradient} p-4 text-4xl sm:w-28`} aria-hidden>
                  {style.emoji}
                </div>
                <div className="flex flex-1 flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-xl font-extrabold">{booking.event.name}</h2>
                      <StatusBadge booking={booking} />
                    </div>
                    <p className="mt-1 text-sm text-ink/60">
                      {formatDateTime(booking.event.dateTime)} · {booking.event.venue}
                    </p>
                    <p className="mt-1 text-xs text-ink/45">
                      Booking #{booking.id} · booked {formatDateTime(booking.bookedAt)}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-5 sm:flex-col sm:items-end sm:gap-2">
                    <div className="text-right">
                      <div className="text-xs text-ink/50">
                        {booking.tickets} ticket{booking.tickets > 1 ? 's' : ''}
                      </div>
                      <div className="font-display text-2xl font-extrabold">{formatPrice(booking.totalPrice)}</div>
                    </div>
                    {canCancel(booking) && (
                      <button className="btn-danger px-3 py-1.5" onClick={() => cancel(booking)} disabled={cancelling === booking.id}>
                        {cancelling === booking.id ? 'Cancelling…' : 'Cancel'}
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
