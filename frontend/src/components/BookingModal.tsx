import { useState } from 'react';
import { Modal } from './Modal';
import type { EventItem } from '../types';
import { clampTickets } from '../lib/rules';
import { formatDateTime, formatPrice } from '../lib/format';

interface BookingModalProps {
  event: EventItem;
  onClose: () => void;
  onConfirm: (tickets: number) => Promise<void>;
}

/** Lets the user pick a ticket count (1..seats available) and confirm the booking. */
export function BookingModal({ event, onClose, onConfirm }: BookingModalProps) {
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const max = event.seatsAvailable;
  const set = (value: number) => setTickets(clampTickets(value, max));

  const submit = async () => {
    setSubmitting(true);
    try {
      await onConfirm(tickets);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal title="Book tickets" onClose={onClose}>
      <div className="rounded-2xl bg-paper p-4">
        <div className="font-display text-lg font-extrabold">{event.name}</div>
        <div className="text-sm text-ink/60">
          {formatDateTime(event.dateTime)} · {event.venue}
        </div>
      </div>

      <label htmlFor="ticket-count" className="label mt-5">
        Number of tickets
      </label>
      <div className="flex items-center gap-3">
        <button className="btn-ghost size-11 p-0 text-xl" onClick={() => set(tickets - 1)} disabled={tickets <= 1} aria-label="Fewer tickets">
          −
        </button>
        <input
          id="ticket-count"
          type="number"
          min={1}
          max={max}
          value={tickets}
          onChange={(e) => set(Number(e.target.value))}
          className="input w-24 text-center text-lg font-bold"
        />
        <button className="btn-ghost size-11 p-0 text-xl" onClick={() => set(tickets + 1)} disabled={tickets >= max} aria-label="More tickets">
          +
        </button>
        <span className="text-sm text-ink/50">{max} available</span>
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-dashed border-ink/15 pt-4">
        <div>
          <div className="text-xs text-ink/50">
            {tickets} × {formatPrice(event.price)}
          </div>
          <div className="font-display text-3xl font-extrabold">{formatPrice(event.price * tickets)}</div>
        </div>
        <button className="btn-primary px-6" onClick={submit} disabled={submitting}>
          {submitting ? 'Booking…' : 'Confirm booking'}
        </button>
      </div>
    </Modal>
  );
}
