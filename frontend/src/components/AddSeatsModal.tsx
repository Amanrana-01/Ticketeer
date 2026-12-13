import { useState, type FormEvent } from 'react';
import { Modal } from './Modal';
import type { EventItem } from '../types';

interface AddSeatsModalProps {
  event: EventItem;
  onClose: () => void;
  onSubmit: (seats: number) => Promise<void>;
}

const FORM_ID = 'add-seats-form';
const PRESETS = [10, 25, 50, 100];

/** Admin dialog to increase an event's capacity. */
export function AddSeatsModal({ event, onClose, onSubmit }: AddSeatsModalProps) {
  const [seats, setSeats] = useState('50');
  const [submitting, setSubmitting] = useState(false);
  const added = Number(seats) || 0;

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
    <Modal
      title="Add seats"
      onClose={onClose}
      size="sm"
      footer={
        <div className="flex flex-col-reverse gap-2 xs:flex-row xs:justify-end">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" form={FORM_ID} className="btn-primary" disabled={submitting}>
            {submitting ? 'Adding…' : 'Add seats'}
          </button>
        </div>
      }
    >
      <form id={FORM_ID} onSubmit={submit}>
        <p className="mb-4 text-sm text-ink/60">
          <strong className="text-ink">{event.name}</strong>
        </p>
        <div className="mb-5 grid grid-cols-2 gap-3 text-center">
          <div className="rounded-2xl bg-ink/5 p-3">
            <div className="text-xs text-ink/50">Now</div>
            <div className="font-display text-2xl font-extrabold">{event.seatsAvailable}</div>
          </div>
          <div className="rounded-2xl bg-emerald-50 p-3 text-emerald-800">
            <div className="text-xs">After</div>
            <div className="font-display text-2xl font-extrabold">{event.seatsAvailable + added}</div>
          </div>
        </div>
        <label className="label" htmlFor="add-seats">Seats to add</label>
        <input id="add-seats" type="number" inputMode="numeric" min={1} step={1} required className="input" value={seats} onChange={(e) => setSeats(e.target.value)} />
        <div className="mt-3 flex flex-wrap gap-2">
          {PRESETS.map((n) => (
            <button key={n} type="button" onClick={() => setSeats(String(n))} className="min-h-9 rounded-full bg-ink/5 px-4 text-sm font-semibold text-ink/70 hover:bg-ink/10">
              +{n}
            </button>
          ))}
        </div>
      </form>
    </Modal>
  );
}
