import { canCancel, hasStarted } from '../lib/rules';
import { CATEGORY_STYLE, formatDateTime, formatPrice } from '../lib/format';
import { Icon } from './Icon';
import type { Booking } from '../types';

function StatusBadge({ booking }: { booking: Booking }) {
  const base = 'rounded-full px-2.5 py-1 text-[11px] font-bold tracking-wide';
  if (booking.status === 'cancelled') return <span className={`${base} bg-ink/5 text-ink/50`}>CANCELLED</span>;
  if (hasStarted(booking.event)) return <span className={`${base} bg-sky-50 text-sky-700`}>PAST</span>;
  return <span className={`${base} bg-emerald-50 text-emerald-700`}>CONFIRMED</span>;
}

/** One booking as a ticket: coloured stub + details; stacks vertically on phones. */
export function BookingItem({ booking, onCancel }: { booking: Booking; onCancel: (b: Booking) => void }) {
  const style = CATEGORY_STYLE[booking.event.category] ?? CATEGORY_STYLE.other;
  const cancelled = booking.status === 'cancelled';

  return (
    <li className={`animate-rise flex flex-col overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-ink/5 sm:flex-row ${cancelled ? 'opacity-60' : ''}`}>
      <div className={`flex items-center gap-3 bg-gradient-to-br ${style.gradient} px-5 py-3 text-white sm:w-32 sm:flex-col sm:justify-center sm:px-3 sm:py-5`}>
        <span className="text-3xl sm:text-4xl" aria-hidden>{style.emoji}</span>
        <span className="text-xs font-bold tracking-wider uppercase">{booking.event.category}</span>
      </div>

      <div className="flex flex-1 flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-lg font-extrabold sm:text-xl">{booking.event.name}</h2>
            <StatusBadge booking={booking} />
          </div>
          <div className="mt-2 flex flex-col gap-1 text-sm text-ink/60 sm:flex-row sm:flex-wrap sm:gap-x-4">
            <span className="flex items-center gap-1.5">
              <Icon name="calendar" className="size-4 text-ink/40" />
              {formatDateTime(booking.event.dateTime)}
            </span>
            <span className="flex min-w-0 items-center gap-1.5">
              <Icon name="pin" className="size-4 text-ink/40" />
              <span className="truncate">{booking.event.venue}</span>
            </span>
          </div>
          <p className="mt-2 text-xs text-ink/45">
            Booking #{booking.id} · booked {formatDateTime(booking.bookedAt)}
          </p>
        </div>

        <div className="flex items-center justify-between gap-5 border-t border-dashed border-ink/10 pt-4 md:flex-col md:items-end md:gap-2 md:border-0 md:pt-0">
          <div className="md:text-right">
            <div className="text-xs text-ink/50">
              {booking.tickets} ticket{booking.tickets > 1 ? 's' : ''}
            </div>
            <div className="font-display text-2xl font-extrabold">{formatPrice(booking.totalPrice)}</div>
          </div>
          {canCancel(booking) && (
            <button className="btn-danger min-h-10 px-4 py-1.5" onClick={() => onCancel(booking)}>
              Cancel
            </button>
          )}
        </div>
      </div>
    </li>
  );
}
