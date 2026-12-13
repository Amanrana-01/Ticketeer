import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { hasStarted } from '../lib/rules';
import { formatPriceWhole } from '../lib/format';
import { BookingItem } from '../components/BookingItem';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Icon, type IconName } from '../components/Icon';
import type { Booking } from '../types';

type Tab = 'all' | 'upcoming' | 'past' | 'cancelled';

const TABS: Record<Tab, (b: Booking) => boolean> = {
  all: () => true,
  upcoming: (b) => b.status === 'confirmed' && !hasStarted(b.event),
  past: (b) => b.status === 'confirmed' && hasStarted(b.event),
  cancelled: (b) => b.status === 'cancelled',
};
const TAB_KEYS = Object.keys(TABS) as Tab[];

function SummaryCard({ icon, label, value, tone }: { icon: IconName; label: string; value: string | number; tone: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-ink/5 sm:p-4">
      <span className={`hidden size-11 shrink-0 place-items-center rounded-xl sm:grid ${tone}`}>
        <Icon name={icon} />
      </span>
      <div className="min-w-0">
        <div className="truncate font-display text-lg font-extrabold xs:text-xl sm:text-2xl">{value}</div>
        <div className="text-xs text-ink/50">{label}</div>
      </div>
    </div>
  );
}

/** The logged-in user's bookings with summary stats, filter tabs and cancellation. */
export function MyBookingsPage() {
  const notify = useToast();
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [tab, setTab] = useState<Tab>('all');
  const [toCancel, setToCancel] = useState<Booking | null>(null);

  const load = useCallback(async () => {
    try {
      setBookings(await api.myBookings());
    } catch (err) {
      notify('error', (err as Error).message);
      setBookings([]);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const list = useMemo(() => bookings ?? [], [bookings]);
  const active = list.filter((b) => b.status === 'confirmed');
  const visible = list.filter(TABS[tab]);

  const cancel = async (booking: Booking) => {
    try {
      await api.cancelBooking(booking.id);
      notify('success', 'Booking cancelled — seats released');
      setToCancel(null);
      await load();
    } catch (err) {
      notify('error', (err as Error).message);
    }
  };

  return (
    <main className="page max-w-5xl pt-8 pb-28 sm:pt-12 md:pb-16">
      <h1 className="font-display text-4xl font-extrabold xs:text-5xl">My bookings</h1>
      <p className="mt-2 text-ink/60">Every ticket you've booked, in one place.</p>

      <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
        <SummaryCard icon="calendar" label="Upcoming" value={list.filter(TABS.upcoming).length} tone="bg-brand-50 text-brand-600" />
        <SummaryCard icon="ticket" label="Active tickets" value={active.reduce((s, b) => s + b.tickets, 0)} tone="bg-violet-50 text-plum-500" />
        <SummaryCard icon="wallet" label="Total spent" value={formatPriceWhole(active.reduce((s, b) => s + b.totalPrice, 0))} tone="bg-emerald-50 text-emerald-700" />
      </div>

      <div role="tablist" aria-label="Filter bookings" className="no-scrollbar -mx-4 mt-8 flex gap-2 overflow-x-auto px-4 xs:mx-0 xs:px-0">
        {TAB_KEYS.map((key) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`flex min-h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold capitalize transition ${
              tab === key ? 'bg-ink text-white' : 'bg-white text-ink/60 ring-1 ring-ink/10 hover:text-ink'
            }`}
          >
            {key}
            <span className={`rounded-full px-1.5 text-xs ${tab === key ? 'bg-white/20' : 'bg-ink/5'}`}>{list.filter(TABS[key]).length}</span>
          </button>
        ))}
      </div>

      {bookings === null ? (
        <div className="mt-6 space-y-4">
          {[0, 1].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-3xl bg-ink/5" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="mt-6 rounded-3xl border-2 border-dashed border-ink/10 bg-white/50 px-6 py-14 text-center">
          <span className="mx-auto grid size-16 place-items-center rounded-full bg-ink/5 text-ink/40">
            <Icon name="ticket" className="size-8" />
          </span>
          <p className="mt-4 font-display text-xl font-extrabold">{list.length === 0 ? 'No bookings yet' : `No ${tab} bookings`}</p>
          <Link to="/" className="btn-primary mt-5">
            Browse events
          </Link>
        </div>
      ) : (
        <ul className="mt-6 space-y-4">
          {visible.map((booking) => (
            <BookingItem key={booking.id} booking={booking} onCancel={setToCancel} />
          ))}
        </ul>
      )}

      {toCancel && (
        <ConfirmDialog
          title="Cancel booking?"
          message={`Your ${toCancel.tickets} ticket(s) for "${toCancel.event.name}" will be released. This can't be undone.`}
          confirmLabel="Cancel booking"
          onClose={() => setToCancel(null)}
          onConfirm={() => cancel(toCancel)}
        />
      )}
    </main>
  );
}
