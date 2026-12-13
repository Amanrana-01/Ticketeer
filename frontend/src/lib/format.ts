const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });

export const formatPrice = (value: number) => currency.format(value);

const wholeCurrency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

/** Rounded amount for tight spaces such as summary tiles on phones. */
export const formatPriceWhole = (value: number) => wholeCurrency.format(value);

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

export const formatWeekdayDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export const formatTime = (iso: string) => new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

export const dayAndMonth = (iso: string) => {
  const date = new Date(iso);
  return {
    day: date.toLocaleDateString(undefined, { day: '2-digit' }),
    month: date.toLocaleDateString(undefined, { month: 'short' }).toUpperCase(),
  };
};

/** Converts an ISO string to the value format of <input type="datetime-local">. */
export function toLocalInputValue(iso: string): string {
  const date = new Date(iso);
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

/** Visual identity per category: gradient for the card header and chip colours. */
export const CATEGORY_STYLE: Record<string, { gradient: string; chip: string; emoji: string }> = {
  concert: { gradient: 'from-brand-500 to-plum-500', chip: 'bg-brand-50 text-brand-700', emoji: '🎸' },
  conference: { gradient: 'from-sky-500 to-indigo-600', chip: 'bg-sky-50 text-sky-700', emoji: '🎤' },
  sports: { gradient: 'from-emerald-500 to-teal-700', chip: 'bg-emerald-50 text-emerald-700', emoji: '🏟️' },
  theatre: { gradient: 'from-rose-500 to-fuchsia-700', chip: 'bg-rose-50 text-rose-700', emoji: '🎭' },
  comedy: { gradient: 'from-amber-400 to-orange-600', chip: 'bg-amber-50 text-amber-700', emoji: '😂' },
  festival: { gradient: 'from-violet-500 to-pink-500', chip: 'bg-violet-50 text-violet-700', emoji: '🎪' },
  other: { gradient: 'from-slate-500 to-slate-800', chip: 'bg-slate-100 text-slate-700', emoji: '✨' },
};
