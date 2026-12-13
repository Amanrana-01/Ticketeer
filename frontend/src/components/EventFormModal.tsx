import { useState, type FormEvent } from 'react';
import { Modal } from './Modal';
import { CATEGORIES, type EventInput, type EventItem } from '../types';
import { toLocalInputValue } from '../lib/format';

interface EventFormModalProps {
  /** When provided the form edits this event; otherwise it creates a new one. */
  event?: EventItem;
  onClose: () => void;
  onSubmit: (data: EventInput) => Promise<void>;
}

const FORM_ID = 'event-form';

/** Admin form to create or update an event. */
export function EventFormModal({ event, onClose, onSubmit }: EventFormModalProps) {
  const [form, setForm] = useState({
    code: event?.code ?? '',
    name: event?.name ?? '',
    venue: event?.venue ?? '',
    category: event?.category ?? 'concert',
    description: event?.description ?? '',
    dateTime: event ? toLocalInputValue(event.dateTime) : '',
    price: String(event?.price ?? ''),
    seatsAvailable: String(event?.seatsAvailable ?? ''),
  });
  const [submitting, setSubmitting] = useState(false);

  const update = (field: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit({
        ...form,
        category: form.category as EventInput['category'],
        dateTime: new Date(form.dateTime).toISOString(),
        price: Number(form.price),
        seatsAvailable: Number(form.seatsAvailable),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={event ? 'Edit event' : 'New event'}
      onClose={onClose}
      size="lg"
      footer={
        <div className="flex flex-col-reverse gap-2 xs:flex-row xs:justify-end">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form={FORM_ID} className="btn-primary" disabled={submitting}>
            {submitting ? 'Saving…' : event ? 'Save changes' : 'Create event'}
          </button>
        </div>
      }
    >
      <form id={FORM_ID} onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="ev-code">Event code</label>
          <input id="ev-code" className="input font-mono uppercase" required value={form.code} onChange={update('code')} placeholder="ROCK-2026" />
        </div>
        <div>
          <label className="label" htmlFor="ev-category">Category</label>
          <select id="ev-category" className="input capitalize" value={form.category} onChange={update('category')}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="ev-name">Name</label>
          <input id="ev-name" className="input" required value={form.name} onChange={update('name')} placeholder="Neon Nights Live" />
        </div>
        <div>
          <label className="label" htmlFor="ev-venue">Venue</label>
          <input id="ev-venue" className="input" required value={form.venue} onChange={update('venue')} placeholder="Skyline Arena, Mumbai" />
        </div>
        <div>
          <label className="label" htmlFor="ev-date">Date &amp; time</label>
          <input id="ev-date" type="datetime-local" className="input" required value={form.dateTime} onChange={update('dateTime')} />
        </div>
        <div>
          <label className="label" htmlFor="ev-price">Ticket price (₹)</label>
          <input id="ev-price" type="number" inputMode="decimal" min={0} step="0.01" className="input" required value={form.price} onChange={update('price')} />
        </div>
        <div>
          <label className="label" htmlFor="ev-seats">Seats available</label>
          <input id="ev-seats" type="number" inputMode="numeric" min={0} step={1} className="input" required value={form.seatsAvailable} onChange={update('seatsAvailable')} />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="ev-desc">Description</label>
          <textarea id="ev-desc" rows={3} className="input" value={form.description} onChange={update('description')} placeholder="What makes this event special?" />
        </div>
      </form>
    </Modal>
  );
}
