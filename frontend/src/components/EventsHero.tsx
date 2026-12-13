import { Icon, type IconName } from './Icon';

function Stat({ icon, label, value }: { icon: IconName; label: string; value: string | number }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white/10 px-3 py-3 ring-1 ring-white/15 backdrop-blur sm:px-4">
      <span className="hidden size-10 shrink-0 place-items-center rounded-xl bg-white/15 sm:grid">
        <Icon name={icon} className="size-5" />
      </span>
      <div className="min-w-0">
        <div className="font-display text-xl leading-none font-extrabold sm:text-2xl">{value}</div>
        <div className="mt-1 truncate text-xs text-white/70">{label}</div>
      </div>
    </div>
  );
}

interface EventsHeroProps {
  firstName: string;
  isAdmin: boolean;
  loading: boolean;
  stats: { count: number; seats: string; categories: number };
  onCreate: () => void;
}

/** Dark hero band at the top of the dashboard with greeting and live stats. */
export function EventsHero({ firstName, isAdmin, loading, stats, onCreate }: EventsHeroProps) {
  const show = (value: string | number) => (loading ? '—' : value);

  return (
    <section className="relative isolate overflow-hidden bg-plum-900 text-white">
      <div className="absolute -top-32 -left-20 -z-10 size-96 rounded-full bg-brand-500/40 blur-3xl" aria-hidden />
      <div className="absolute -right-20 -bottom-40 -z-10 size-[28rem] rounded-full bg-plum-500/50 blur-3xl" aria-hidden />
      <div className="page pt-6 pb-20 sm:pt-12 sm:pb-24">
        <div className="flex flex-col justify-between gap-5 sm:gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-brand-100">Hi {firstName}</p>
            <h1 className="mt-2 font-display text-4xl leading-[1.05] font-extrabold xs:text-5xl lg:text-6xl">
              Upcoming <span className="text-brand-500">events</span>
            </h1>
            <p className="mt-3 text-white/70 sm:text-lg">Find something worth leaving the house for.</p>
          </div>
          {isAdmin && (
            <button className="btn-primary self-start lg:self-auto" onClick={onCreate}>
              <Icon name="plus" className="size-4" /> New event
            </button>
          )}
        </div>
        <div className="mt-6 grid grid-cols-3 gap-2 sm:mt-8 sm:gap-3">
          <Stat icon="calendar" label="Events" value={show(stats.count)} />
          <Stat icon="seats" label="Seats open" value={show(stats.seats)} />
          <Stat icon="sparkles" label="Categories" value={show(stats.categories)} />
        </div>
      </div>
    </section>
  );
}
