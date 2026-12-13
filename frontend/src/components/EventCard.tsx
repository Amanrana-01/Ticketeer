import type { EventItem } from '../types';
import { bookingBlockReason } from '../lib/rules';
import { CATEGORY_STYLE, dayAndMonth, formatPrice, formatTime, formatWeekdayDate } from '../lib/format';
import { Icon } from './Icon';

interface EventCardProps {
  event: EventItem;
  isAdmin: boolean;
  onBook: (event: EventItem) => void;
  onEdit: (event: EventItem) => void;
  onDelete: (event: EventItem) => void;
  onAddSeats: (event: EventItem) => void;
}

/** Visual availability state shown on the card. */
function seatState(seats: number) {
  if (seats === 0) return { label: 'Sold out', tone: 'bg-red-50 text-red-700 ring-red-200' };
  if (seats <= 10) return { label: `Only ${seats} left`, tone: 'bg-amber-50 text-amber-700 ring-amber-200' };
  return { label: `${seats} seats left`, tone: 'bg-emerald-50 text-emerald-700 ring-emerald-200' };
}

/** A ticket-shaped card summarising one event, with booking and admin actions. */
export function EventCard({ event, isAdmin, onBook, onEdit, onDelete, onAddSeats }: EventCardProps) {
  const style = CATEGORY_STYLE[event.category] ?? CATEGORY_STYLE.other;
  const { day, month } = dayAndMonth(event.dateTime);
  const blocked = bookingBlockReason(event);
  const seats = seatState(event.seatsAvailable);

  return (
    <article className="animate-rise group flex h-full flex-col overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-ink/5 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-ink/10">
      <div className={`relative isolate overflow-hidden bg-gradient-to-br ${style.gradient} p-5 text-white`}>
        {/* Decorative oversized emoji watermark. */}
        <span className="absolute -right-3 -bottom-6 -z-10 text-[7rem] leading-none opacity-25 transition duration-500 group-hover:scale-110 group-hover:rotate-6" aria-hidden>
          {style.emoji}
        </span>
        <div className="flex items-start justify-between gap-3">
          <div className="rounded-2xl bg-white/20 px-3 py-2 text-center ring-1 ring-white/30 backdrop-blur">
            <div className="font-display text-2xl leading-none font-extrabold">{day}</div>
            <div className="text-[11px] font-bold tracking-widest">{month}</div>
          </div>
          <span className="rounded-full bg-black/20 px-3 py-1 text-xs font-bold capitalize backdrop-blur">{event.category}</span>
        </div>
        <h3 className="mt-6 line-clamp-2 min-h-[2.5em] font-display text-xl leading-tight font-extrabold sm:text-2xl">{event.name}</h3>
      </div>

      <div className="ticket-perforation h-3 bg-white" aria-hidden />

      <div className="flex flex-1 flex-col gap-3 px-5 pb-5">
        <ul className="space-y-1.5 text-sm text-ink/70">
          <li className="flex items-center gap-2">
            <Icon name="calendar" className="size-4 text-ink/40" />
            {formatWeekdayDate(event.dateTime)}
          </li>
          <li className="flex items-center gap-2">
            <Icon name="clock" className="size-4 text-ink/40" />
            {formatTime(event.dateTime)}
          </li>
          <li className="flex items-center gap-2">
            <Icon name="pin" className="size-4 text-ink/40" />
            <span className="truncate">{event.venue}</span>
          </li>
        </ul>

        {event.description && <p className="line-clamp-2 text-sm text-ink/55">{event.description}</p>}

        <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-2">
          <div>
            <div className="text-xs text-ink/50">per ticket</div>
            <div className="font-display text-2xl font-extrabold">{formatPrice(event.price)}</div>
          </div>
          <span className={`rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${seats.tone}`}>{seats.label}</span>
        </div>

        <button className="btn-primary w-full" disabled={blocked !== null} onClick={() => onBook(event)} aria-label={`Book ${event.name}`}>
          {blocked ?? (
            <>
              <Icon name="ticket" className="size-4" /> Book tickets
            </>
          )}
        </button>

        {isAdmin && (
          <div className="grid grid-cols-3 gap-2 border-t border-dashed border-ink/10 pt-3">
            <button className="btn-ghost min-h-10 px-2 py-2 text-xs" onClick={() => onEdit(event)}>
              <Icon name="edit" className="size-4" />
              <span>Edit</span>
            </button>
            <button className="btn-ghost min-h-10 px-2 py-2 text-xs" onClick={() => onAddSeats(event)}>
              <Icon name="seats" className="size-4" />
              <span>Seats</span>
            </button>
            <button className="btn-danger min-h-10 px-2 py-2 text-xs" onClick={() => onDelete(event)} aria-label="Delete">
              <Icon name="trash" className="size-4" />
              <span>Delete</span>
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
