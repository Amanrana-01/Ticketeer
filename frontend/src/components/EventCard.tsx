import type { EventItem } from '../types';
import { bookingBlockReason } from '../lib/rules';
import { CATEGORY_STYLE, dayAndMonth, formatDateTime, formatPrice } from '../lib/format';

interface EventCardProps {
  event: EventItem;
  isAdmin: boolean;
  onBook: (event: EventItem) => void;
  onEdit: (event: EventItem) => void;
  onDelete: (event: EventItem) => void;
  onAddSeats: (event: EventItem) => void;
}

/** A ticket-shaped card summarising one event, with booking and admin actions. */
export function EventCard({ event, isAdmin, onBook, onEdit, onDelete, onAddSeats }: EventCardProps) {
  const style = CATEGORY_STYLE[event.category] ?? CATEGORY_STYLE.other;
  const { day, month } = dayAndMonth(event.dateTime);
  const blocked = bookingBlockReason(event);
  const lowStock = event.seatsAvailable > 0 && event.seatsAvailable <= 10;

  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-ink/5 transition hover:-translate-y-1 hover:shadow-xl">
      <div className={`relative bg-gradient-to-br ${style.gradient} p-5 text-white`}>
        <div className="flex items-start justify-between">
          <div className="rounded-2xl bg-white/15 px-3 py-2 text-center backdrop-blur">
            <div className="font-display text-2xl leading-none font-extrabold">{day}</div>
            <div className="text-[11px] font-bold tracking-widest">{month}</div>
          </div>
          <span className="text-4xl drop-shadow" aria-hidden>
            {style.emoji}
          </span>
        </div>
        <h3 className="mt-6 font-display text-2xl leading-tight font-extrabold">{event.name}</h3>
        <p className="mt-1 text-sm text-white/85">📍 {event.venue}</p>
      </div>

      <div className="ticket-perforation h-3 bg-white" />

      <div className="flex flex-1 flex-col gap-3 px-5 pb-5">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className={`rounded-full px-2.5 py-1 capitalize ${style.chip}`}>{event.category}</span>
          <span className="rounded-full bg-ink/5 px-2.5 py-1 font-mono text-ink/60">{event.code}</span>
        </div>
        <p className="text-sm text-ink/70">{formatDateTime(event.dateTime)}</p>
        {event.description && <p className="line-clamp-2 text-sm text-ink/60">{event.description}</p>}

        <div className="mt-auto flex items-end justify-between pt-2">
          <div>
            <div className="text-xs text-ink/50">from</div>
            <div className="font-display text-2xl font-extrabold">{formatPrice(event.price)}</div>
          </div>
          <div className={`text-right text-sm font-semibold ${event.seatsAvailable === 0 ? 'text-red-600' : lowStock ? 'text-amber-600' : 'text-emerald-700'}`}>
            {event.seatsAvailable === 0 ? 'Sold out' : `${event.seatsAvailable} seats left`}
          </div>
        </div>

        <button
          className="btn-primary w-full"
          disabled={blocked !== null}
          onClick={() => onBook(event)}
          aria-label={`Book ${event.name}`}
        >
          {blocked ?? 'Book tickets'}
        </button>

        {isAdmin && (
          <div className="grid grid-cols-3 gap-2 border-t border-dashed border-ink/10 pt-3">
            <button className="btn-ghost px-2 py-2 text-xs" onClick={() => onEdit(event)}>
              Edit
            </button>
            <button className="btn-ghost px-2 py-2 text-xs" onClick={() => onAddSeats(event)}>
              + Seats
            </button>
            <button className="btn-danger px-2 py-2 text-xs" onClick={() => onDelete(event)}>
              Delete
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
