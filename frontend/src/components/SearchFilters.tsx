import { useState, type FormEvent } from 'react';
import { CATEGORIES, type EventFilters } from '../types';
import { CATEGORY_STYLE } from '../lib/format';
import { Icon } from './Icon';

interface SearchFiltersProps {
  onSearch: (filters: EventFilters) => void;
}

const EMPTY: EventFilters = { name: '', venue: '', category: '', from: '', to: '', minPrice: '', maxPrice: '' };
const ADVANCED: Array<keyof EventFilters> = ['venue', 'from', 'to', 'minPrice', 'maxPrice'];

/** Search bar, category chips and expandable advanced filters (venue, dates, price). */
export function SearchFilters({ onSearch }: SearchFiltersProps) {
  const [filters, setFilters] = useState<EventFilters>(EMPTY);
  const [expanded, setExpanded] = useState(false);
  const advancedCount = ADVANCED.filter((key) => filters[key]).length;
  const anyActive = Object.values(filters).some(Boolean);

  const set = (field: keyof EventFilters) => (e: { target: { value: string } }) =>
    setFilters((f) => ({ ...f, [field]: e.target.value }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSearch(filters);
  };

  const reset = () => {
    setFilters(EMPTY);
    onSearch(EMPTY);
  };

  const pickCategory = (category: string) => {
    const next = { ...filters, category: filters.category === category ? '' : category };
    setFilters(next);
    onSearch(next);
  };

  return (
    <form onSubmit={submit} className="rounded-3xl bg-white p-3 shadow-sm ring-1 ring-ink/5 sm:p-4" role="search">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-ink/40" />
          <input
            type="search"
            aria-label="Search by event name"
            className="input pl-11"
            placeholder="Search events…"
            value={filters.name}
            onChange={set('name')}
          />
        </div>
        <button
          type="button"
          className="btn-ghost relative px-3 sm:px-4"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          aria-controls="advanced-filters"
          aria-label="Filters"
        >
          <Icon name="sliders" className="size-5" />
          <span className="hidden sm:inline">Filters</span>
          {advancedCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-brand-500 text-[10px] font-bold text-white">
              {advancedCount}
            </span>
          )}
        </button>
        <button type="submit" className="btn-dark px-3 sm:px-5" aria-label="Search">
          <Icon name="search" className="size-5 sm:hidden" />
          <span className="hidden sm:inline">Search</span>
        </button>
      </div>

      {/* Horizontally scrollable on phones, wraps on larger screens. */}
      <div className="no-scrollbar -mx-3 mt-3 flex gap-2 overflow-x-auto px-3 sm:mx-0 sm:flex-wrap sm:px-0">
        {CATEGORIES.map((c) => {
          const active = filters.category === c;
          return (
            <button
              key={c}
              type="button"
              onClick={() => pickCategory(c)}
              aria-pressed={active}
              className={`flex min-h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold capitalize transition ${
                active ? 'bg-brand-500 text-white shadow-sm shadow-brand-500/30' : 'bg-ink/5 text-ink/70 hover:bg-ink/10'
              }`}
            >
              <span aria-hidden>{CATEGORY_STYLE[c].emoji}</span>
              {c}
            </button>
          );
        })}
      </div>

      {expanded && (
        <div id="advanced-filters" className="animate-rise mt-4 grid grid-cols-2 gap-3 border-t border-ink/10 pt-4 md:grid-cols-3 xl:grid-cols-5">
          <div className="col-span-2 md:col-span-3 xl:col-span-1">
            <label className="label" htmlFor="f-venue">Venue</label>
            <input id="f-venue" className="input" value={filters.venue} onChange={set('venue')} placeholder="Any venue" />
          </div>
          <div>
            <label className="label" htmlFor="f-from">From date</label>
            <input id="f-from" type="date" className="input" value={filters.from} onChange={set('from')} />
          </div>
          <div>
            <label className="label" htmlFor="f-to">To date</label>
            <input id="f-to" type="date" className="input" value={filters.to} onChange={set('to')} min={filters.from || undefined} />
          </div>
          <div>
            <label className="label" htmlFor="f-min">Min price (₹)</label>
            <input id="f-min" type="number" inputMode="numeric" min={0} className="input" value={filters.minPrice} onChange={set('minPrice')} placeholder="0" />
          </div>
          <div>
            <label className="label" htmlFor="f-max">Max price (₹)</label>
            <input id="f-max" type="number" inputMode="numeric" min={0} className="input" value={filters.maxPrice} onChange={set('maxPrice')} placeholder="Any" />
          </div>
          <div className="col-span-2 flex flex-col-reverse gap-2 xs:flex-row xs:justify-end md:col-span-3 xl:col-span-5">
            <button type="button" className="btn-ghost" onClick={reset} disabled={!anyActive}>
              Clear all
            </button>
            <button type="submit" className="btn-dark">
              Apply filters
            </button>
          </div>
        </div>
      )}
    </form>
  );
}
