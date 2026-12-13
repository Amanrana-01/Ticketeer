import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { EventCard } from '../components/EventCard';
import { SearchFilters } from '../components/SearchFilters';
import { EventsHero } from '../components/EventsHero';
import { EventDialogs, type Dialog } from '../components/EventDialogs';
import { Icon } from '../components/Icon';
import type { EventFilters, EventItem } from '../types';

type SortKey = 'date' | 'price-asc' | 'price-desc' | 'seats';

const SORTERS: Record<SortKey, (a: EventItem, b: EventItem) => number> = {
  date: (a, b) => a.dateTime.localeCompare(b.dateTime),
  'price-asc': (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price,
  seats: (a, b) => b.seatsAvailable - a.seatsAvailable,
};

/** 1 column on phones, growing to 5 on very wide monitors. */
const GRID = 'mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 3xl:grid-cols-5';

/** Dashboard of upcoming events with search, sorting, booking and admin management. */
export function EventsPage() {
  const { user, isAdmin } = useAuth();
  const notify = useToast();
  const navigate = useNavigate();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<EventFilters>({});
  const [sort, setSort] = useState<SortKey>('date');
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

  const sorted = useMemo(() => [...events].sort(SORTERS[sort]), [events, sort]);
  const stats = useMemo(
    () => ({
      count: events.length,
      seats: events.reduce((sum, e) => sum + e.seatsAvailable, 0).toLocaleString(),
      categories: new Set(events.map((e) => e.category)).size,
    }),
    [events],
  );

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

  const book = async (event: EventItem, tickets: number) => {
    try {
      await api.bookEvent(event.id, tickets);
      notify('success', `Booked ${tickets} ticket${tickets > 1 ? 's' : ''} for ${event.name}`);
      setDialog(null);
      navigate('/bookings');
    } catch (err) {
      notify('error', (err as Error).message);
      await load(filters);
    }
  };

  return (
    <main className="pb-28 md:pb-16">
      <EventsHero
        firstName={user?.name.split(' ')[0] ?? ''}
        isAdmin={isAdmin}
        loading={loading}
        stats={stats}
        onCreate={() => setDialog({ kind: 'create' })}
      />

      {/* relative z-10 lifts the overlapping search card above the hero's stacking context. */}
      <div className="page relative z-10 -mt-12 sm:-mt-14">
        <SearchFilters onSearch={setFilters} />

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink/60" aria-live="polite">
            {loading ? 'Loading events…' : `${sorted.length} event${sorted.length === 1 ? '' : 's'} found`}
          </p>
          <label className="flex items-center gap-2 text-sm text-ink/60">
            <span className="hidden xs:inline">Sort by</span>
            <select className="input min-h-10 w-auto py-2 pr-8" value={sort} onChange={(e) => setSort(e.target.value as SortKey)} aria-label="Sort events">
              <option value="date">Soonest first</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="seats">Most seats left</option>
            </select>
          </label>
        </div>

        {error && (
          <div role="alert" className="mt-6 flex items-center gap-3 rounded-2xl bg-red-50 p-4 text-red-700">
            <Icon name="alert" /> {error}
          </div>
        )}

        {loading ? (
          <div className={GRID}>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-[28rem] animate-pulse rounded-3xl bg-ink/5" />
            ))}
          </div>
        ) : sorted.length === 0 ? (
          <div className="mt-4 rounded-3xl border-2 border-dashed border-ink/10 bg-white/50 px-6 py-16 text-center">
            <span className="mx-auto grid size-16 place-items-center rounded-full bg-ink/5 text-ink/40">
              <Icon name="search" className="size-8" />
            </span>
            <p className="mt-4 font-display text-xl font-extrabold">No events found</p>
            <p className="mt-1 text-ink/60">Try different filters{isAdmin ? ' or create a new event' : ''}.</p>
          </div>
        ) : (
          <div className={GRID}>
            {sorted.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                isAdmin={isAdmin}
                onBook={(e) => setDialog({ kind: 'book', event: e })}
                onEdit={(e) => setDialog({ kind: 'edit', event: e })}
                onAddSeats={(e) => setDialog({ kind: 'seats', event: e })}
                onDelete={(e) => setDialog({ kind: 'delete', event: e })}
              />
            ))}
          </div>
        )}
      </div>

      <EventDialogs dialog={dialog} onClose={() => setDialog(null)} run={run} onBook={book} />
    </main>
  );
}
