import { api } from '../api/client';
import { BookingModal } from './BookingModal';
import { EventFormModal } from './EventFormModal';
import { AddSeatsModal } from './AddSeatsModal';
import { ConfirmDialog } from './ConfirmDialog';
import type { EventItem } from '../types';

export type Dialog =
  | { kind: 'book'; event: EventItem }
  | { kind: 'edit'; event: EventItem }
  | { kind: 'create' }
  | { kind: 'seats'; event: EventItem }
  | { kind: 'delete'; event: EventItem }
  | null;

interface EventDialogsProps {
  dialog: Dialog;
  onClose: () => void;
  /** Runs an admin action with toast feedback and a list refresh. */
  run: (action: () => Promise<unknown>, success: string) => Promise<void>;
  onBook: (event: EventItem, tickets: number) => Promise<void>;
}

/** Renders whichever dialog is open on the events dashboard. */
export function EventDialogs({ dialog, onClose, run, onBook }: EventDialogsProps) {
  if (!dialog) return null;

  switch (dialog.kind) {
    case 'book':
      return <BookingModal event={dialog.event} onClose={onClose} onConfirm={(tickets) => onBook(dialog.event, tickets)} />;
    case 'create':
      return <EventFormModal onClose={onClose} onSubmit={(data) => run(() => api.createEvent(data), 'Event created')} />;
    case 'edit':
      return (
        <EventFormModal
          event={dialog.event}
          onClose={onClose}
          onSubmit={(data) => {
            // Only send the date if it changed, so editing other fields of a near-term event still works.
            const { dateTime, ...rest } = data;
            const payload = dateTime === dialog.event.dateTime ? rest : data;
            return run(() => api.updateEvent(dialog.event.id, payload), 'Event updated');
          }}
        />
      );
    case 'seats':
      return (
        <AddSeatsModal
          event={dialog.event}
          onClose={onClose}
          onSubmit={(seats) => run(() => api.addSeats(dialog.event.id, seats), `Added ${seats} seats`)}
        />
      );
    case 'delete':
      return (
        <ConfirmDialog
          title="Delete event?"
          message={`"${dialog.event.name}" and all of its bookings will be permanently removed.`}
          confirmLabel="Delete event"
          onClose={onClose}
          onConfirm={() => run(() => api.deleteEvent(dialog.event.id), 'Event deleted')}
        />
      );
  }
}
