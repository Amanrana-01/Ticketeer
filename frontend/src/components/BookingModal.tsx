import { useState } from 'react';
import { Modal } from './Modal';
import { Icon } from './Icon';
import type { EventItem } from '../types';
import { clampTickets } from '../lib/rules';
import { CATEGORY_STYLE, formatDateTime, formatPrice } from '../lib/format';

interface BookingModalProps {
  event: EventItem;
  onClose: () => void;
  onConfirm: (tickets: number) => Promise<void>;
}

const QUICK_PICKS = [1, 2, 4, 6];

/** Lets the user pick a ticket count (1..seats available) and confirm the booking. */
export function BookingModal({ event, onClose, onConfirm }: BookingModalProps) {
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const max = event.seatsAvailable;
  const set = (value: number) => setTickets(clampTickets(value, max));
  const style = CATEGORY_STYLE[event.category] ?? CATEGORY_STYLE.other;

  const submit = async () => {
    setSubmitting(true);
    try {
      await onConfirm(tickets);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title="Book tickets"
      onClose={onClose}
      footer={
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-xs text-ink/50">
              {tickets} × {formatPrice(event.price)}
            </div>
            <div className="truncate font-display text-2xl font-extrabold sm:text-3xl">{formatPrice(event.price * tickets)}</div>
          </div>
          <button className="btn-primary px-5 sm:px-6" onClick={submit} disabled={submitting}>
            {submitting ? 'Booking…' : 'Confirm booking'}
          </button>
        </div>
      }
    >
      <div className={`rounded-2xl bg-gradient-to-br ${style.gradient} p-4 text-white`}>
        <div className="font-display text-lg leading-tight font-extrabold">{event.name}</div>
        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-white/85">
          <span className="flex items-center gap-1.5">
            <Icon name="calendar" className="size-4" />
            {formatDateTime(event.dateTime)}
          </span>
          <span className="flex items-center gap-1.5">
            <Icon name="pin" className="size-4" />
            {event.venue}
          </span>
        </div>
      </div>

      <label htmlFor="ticket-count" className="label mt-6">
        Number of tickets
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <button className="btn-ghost size-11 p-0" onClick={() => set(tickets - 1)} disabled={tickets <= 1} aria-label="Fewer tickets">
            <Icon name="minus" />
          </button>
          <input
            id="ticket-count"
            type="number"
            inputMode="numeric"
            min={1}
            max={max}
            value={tickets}
            onChange={(e) => set(Number(e.target.value))}
            className="input w-20 text-center text-lg font-bold"
          />
          <button className="btn-ghost size-11 p-0" onClick={() => set(tickets + 1)} disabled={tickets >= max} aria-label="More tickets">
            <Icon name="plus" />
          </button>
        </div>
        <span className="text-sm text-ink/50">{max} available</span>
      </div>

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Quick select">
        {QUICK_PICKS.filter((n) => n <= max).map((n) => (
          <button
            key={n}
            onClick={() => set(n)}
            className={`min-h-9 rounded-full px-4 text-sm font-semibold transition ${
              tickets === n ? 'bg-ink text-white' : 'bg-ink/5 text-ink/70 hover:bg-ink/10'
            }`}
          >
            {n}
          </button>
        ))}
      </div>
    </Modal>
  );
}
