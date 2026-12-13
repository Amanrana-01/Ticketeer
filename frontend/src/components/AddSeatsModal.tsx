import { useState, type FormEvent } from 'react';
import { Modal } from './Modal';
import type { EventItem } from '../types';

interface AddSeatsModalProps {
  event: EventItem;
  onClose: () => void;
  onSubmit: (seats: number) => Promise<void>;
}

/** Admin dialog to increase an event's capacity. */
export function AddSeatsModal({ event, onClose, onSubmit }: AddSeatsModalProps) {
  const [seats, setSeats] = useState('50');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit(Number(seats));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal title="Add seats" onClose={onClose}>
      <form onSubmit={submit}>
        <p className="mb-4 text-sm text-ink/60">
          <strong className="text-ink">{event.name}</strong> currently has {event.seatsAvailable} seats available.
        </p>
        <label className="label" htmlFor="add-seats">Seats to add</label>
        <input id="add-seats" type="number" min={1} step={1} required className="input" value={seats} onChange={(e) => setSeats(e.target.value)} />
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? 'Adding…' : 'Add seats'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
