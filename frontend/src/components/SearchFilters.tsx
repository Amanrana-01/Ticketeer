import { useState, type FormEvent } from 'react';
import { CATEGORIES, type EventFilters } from '../types';

interface SearchFiltersProps {
  onSearch: (filters: EventFilters) => void;
}

const EMPTY: EventFilters = { name: '', venue: '', category: '', from: '', to: '', minPrice: '', maxPrice: '' };

/** Search bar plus expandable advanced filters (venue, dates, price). */
export function SearchFilters({ onSearch }: SearchFiltersProps) {
  const [filters, setFilters] = useState<EventFilters>(EMPTY);
  const [expanded, setExpanded] = useState(false);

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
    <form onSubmit={submit} className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-ink/5 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          aria-label="Search by event name"
          className="input flex-1"
          placeholder="Search events…"
          value={filters.name}
          onChange={set('name')}
        />
        <div className="flex gap-2">
          <button type="button" className="btn-ghost flex-1 sm:flex-none" onClick={() => setExpanded((v) => !v)} aria-expanded={expanded}>
            Filters {expanded ? '▴' : '▾'}
          </button>
          <button type="submit" className="btn-dark flex-1 sm:flex-none">Search</button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => pickCategory(c)}
            className={`rounded-full px-3 py-1 text-xs font-semibold capitalize transition ${
              filters.category === c ? 'bg-brand-500 text-white' : 'bg-ink/5 text-ink/70 hover:bg-ink/10'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {expanded && (
        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-ink/10 pt-4 md:grid-cols-5">
          <div className="col-span-2 md:col-span-1">
            <label className="label" htmlFor="f-venue">Venue</label>
            <input id="f-venue" className="input" value={filters.venue} onChange={set('venue')} placeholder="Any venue" />
          </div>
          <div>
            <label className="label" htmlFor="f-from">From</label>
            <input id="f-from" type="date" className="input" value={filters.from} onChange={set('from')} />
          </div>
          <div>
            <label className="label" htmlFor="f-to">To</label>
            <input id="f-to" type="date" className="input" value={filters.to} onChange={set('to')} />
          </div>
          <div>
            <label className="label" htmlFor="f-min">Min price</label>
            <input id="f-min" type="number" min={0} className="input" value={filters.minPrice} onChange={set('minPrice')} />
          </div>
          <div>
            <label className="label" htmlFor="f-max">Max price</label>
            <input id="f-max" type="number" min={0} className="input" value={filters.maxPrice} onChange={set('maxPrice')} />
          </div>
          <div className="col-span-2 flex justify-end md:col-span-5">
            <button type="button" className="text-sm font-semibold text-ink/60 hover:text-ink" onClick={reset}>
              Clear all filters
            </button>
          </div>
        </div>
      )}
    </form>
  );
}
