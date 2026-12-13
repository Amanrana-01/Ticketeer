import { Icon } from './Icon';

const HIGHLIGHTS = ['Instant booking', 'Cancel before the show', 'All tickets in one place'];

/** Brand panel for login/register: compact banner on phones, full height on desktop. */
export function AuthHero() {
  return (
    <section className="relative isolate overflow-hidden bg-plum-900 px-5 py-10 text-white sm:px-10 sm:py-14 lg:flex lg:flex-col lg:justify-end lg:p-14">
      <div className="absolute -top-24 -left-24 -z-10 size-96 rounded-full bg-brand-500/40 blur-3xl" aria-hidden />
      <div className="absolute right-0 bottom-0 -z-10 size-80 rounded-full bg-plum-500/50 blur-3xl" aria-hidden />
      <p className="text-xs font-semibold tracking-widest text-brand-100 uppercase sm:text-sm">Concerts · Conferences · Sports · Theatre</p>
      <h1 className="mt-3 font-display text-4xl leading-[0.95] font-extrabold sm:text-5xl lg:mt-4 xl:text-6xl">
        Your next unforgettable night <span className="text-brand-500">starts here.</span>
      </h1>
      <p className="mt-4 max-w-md text-sm text-white/70 sm:text-base lg:mt-6">
        Discover live events, pick your seats in seconds and manage every booking in one place.
      </p>
      <ul className="mt-6 hidden flex-wrap gap-2 sm:flex lg:mt-8">
        {HIGHLIGHTS.map((item) => (
          <li key={item} className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold ring-1 ring-white/15">
            <Icon name="check" className="size-3.5 text-brand-500" />
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}
