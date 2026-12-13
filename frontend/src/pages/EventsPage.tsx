import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { EventCard } from '../components/EventCard';
import { SearchFilters } from '../components/SearchFilters';
import { BookingModal } from '../components/BookingModal';
import { EventFormModal } from '../components/EventFormModal';
import { AddSeatsModal } from '../components/AddSeatsModal';
import type { EventFilters, EventInput, EventItem } from '../types';

type Dialog =
  | { kind: 'book'; event: EventItem }
  | { kind: 'edit'; event: EventItem }
  | { kind: 'create' }
  | { kind: 'seats'; event: EventItem }
  | null;

/** Dashboard of upcoming events with search, booking and admin management. */
export function EventsPage() {
  const { user, isAdmin } = useAuth();
  const notify = useToast();
  const navigate = useNavigate();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<EventFilters>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);

  const load = useCallback(async (active: EventFilters) => {
    setLoading(true);
    setError(null);
    try {
      const hasFilters = Object.values(active).some(Boolean);
      setEvents(hasFilters ? await api.searchEvents(active) : await api.listEvents());
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(filters);
  }, [filters, load]);

  /** Runs an API action, shows feedback, closes the dialog and refreshes the list. */
  const run = async (action: () => Promise<unknown>, success: string) => {
    try {
      await action();
      notify('success', success);
      setDialog(null);
      await load(filters);
    } catch (err) {
      notify('error', (err as Error).message);
    }
  };

  const remove = (event: EventItem) => {
    if (window.confirm(`Delete "${event.name}"? This also removes its bookings.`)) {
      run(() => api.deleteEvent(event.id), 'Event deleted');
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:py-12">
      <section className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold text-brand-600">Hi {user?.name.split(' ')[0]} 👋</p>
          <h1 className="mt-1 font-display text-4xl font-extrabold sm:text-5xl">Upcoming events</h1>
          <p className="mt-2 text-ink/60">Find something worth leaving the house for.</p>
        </div>
        {isAdmin && (
          <button className="btn-dark self-start sm:self-auto" onClick={() => setDialog({ kind: 'create' })}>
            + New event
          </button>
        )}
      </section>

      <SearchFilters onSearch={setFilters} />

      {error && <p className="mt-6 rounded-xl bg-red-50 p-4 text-red-700">{error}</p>}

      {loading ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-96 animate-pulse rounded-3xl bg-ink/5" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="mt-8 rounded-3xl border-2 border-dashed border-ink/10 p-12 text-center">
          <div className="text-5xl">🔍</div>
          <p className="mt-3 font-display text-xl font-extrabold">No events found</p>
          <p className="text-ink/60">Try different filters{isAdmin ? ' or create a new event' : ''}.</p>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              isAdmin={isAdmin}
              onBook={(e) => setDialog({ kind: 'book', event: e })}
              onEdit={(e) => setDialog({ kind: 'edit', event: e })}
              onAddSeats={(e) => setDialog({ kind: 'seats', event: e })}
              onDelete={remove}
            />
          ))}
        </div>
      )}

      {dialog?.kind === 'book' && (
        <BookingModal
          event={dialog.event}
          onClose={() => setDialog(null)}
          onConfirm={async (tickets) => {
            try {
              await api.bookEvent(dialog.event.id, tickets);
              notify('success', `Booked ${tickets} ticket${tickets > 1 ? 's' : ''} for ${dialog.event.name}`);
              setDialog(null);
              navigate('/bookings');
            } catch (err) {
              notify('error', (err as Error).message);
              await load(filters);
            }
          }}
        />
      )}
      {dialog?.kind === 'create' && (
        <EventFormModal onClose={() => setDialog(null)} onSubmit={(data: EventInput) => run(() => api.createEvent(data), 'Event created')} />
      )}
      {dialog?.kind === 'edit' && (
        <EventFormModal
          event={dialog.event}
          onClose={() => setDialog(null)}
          onSubmit={(data) => {
            // Only send the date if it changed, so editing other fields of a near-term event still works.
            const { dateTime, ...rest } = data;
            const payload = dateTime === dialog.event.dateTime ? rest : data;
            return run(() => api.updateEvent(dialog.event.id, payload), 'Event updated');
          }}
        />
      )}
      {dialog?.kind === 'seats' && (
        <AddSeatsModal
          event={dialog.event}
          onClose={() => setDialog(null)}
          onSubmit={(seats) => run(() => api.addSeats(dialog.event.id, seats), `Added ${seats} seats`)}
        />
      )}
    </main>
  );
}
