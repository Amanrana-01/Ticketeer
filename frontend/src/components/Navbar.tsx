import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Icon, type IconName } from './Icon';

const NAV: Array<{ to: string; label: string; icon: IconName; end?: boolean }> = [
  { to: '/', label: 'Events', icon: 'home', end: true },
  { to: '/bookings', label: 'My Bookings', icon: 'ticket' },
];

const initials = (name: string) =>
  name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

export function Logo() {
  return (
    <NavLink to="/" className="flex items-center gap-2 font-display text-xl font-extrabold" aria-label="Ticketeer home">
      <span className="grid size-9 place-items-center rounded-xl bg-brand-500 text-white shadow-sm shadow-brand-500/40">
        <Icon name="ticket" className="size-5" />
      </span>
      Ticketeer
    </NavLink>
  );
}

/**
 * Top bar on every screen; on phones the page links move to a fixed bottom
 * tab bar so they stay within thumb reach.
 */
export function Navbar() {
  const { user, isAdmin, logout } = useAuth();

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-ink/10 bg-paper/85 backdrop-blur-md">
        <nav className="page flex h-16 items-center justify-between gap-3">
          <Logo />

          {user && (
            <div className="flex items-center gap-2 lg:gap-3">
              <div className="hidden items-center gap-1 rounded-full bg-ink/5 p-1 md:flex">
                {NAV.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                        isActive ? 'bg-white text-ink shadow-sm' : 'text-ink/60 hover:text-ink'
                      }`
                    }
                  >
                    <Icon name={item.icon} className="size-4" />
                    {item.label}
                  </NavLink>
                ))}
              </div>

              <div className="flex items-center gap-2.5 sm:border-l sm:border-ink/10 sm:pl-3">
                <span
                  className="grid size-9 place-items-center rounded-full bg-plum-900 text-xs font-bold text-white"
                  title={user.email}
                  aria-hidden
                >
                  {initials(user.name)}
                </span>
                <div className="hidden leading-tight lg:block">
                  <div className="max-w-40 truncate text-sm font-semibold">{user.name}</div>
                  <div className="text-xs text-ink/50">{isAdmin ? 'Administrator' : 'Member'}</div>
                </div>
                {isAdmin && (
                  <span className="rounded-full bg-plum-500 px-2 py-0.5 text-[10px] font-bold tracking-wider text-white lg:hidden">
                    ADMIN
                  </span>
                )}
                <button onClick={logout} className="btn-ghost size-10 min-h-0 p-0 sm:w-auto sm:px-3" aria-label="Log out">
                  <Icon name="logout" className="size-4" />
                  <span className="hidden sm:inline">Log out</span>
                </button>
              </div>
            </div>
          )}
        </nav>
      </header>

      {user && (
        <nav
          aria-label="Primary"
          className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-ink/10 bg-white/95 pt-2 backdrop-blur-md md:hidden"
        >
          <div className="mx-auto grid max-w-md grid-cols-2 gap-1 px-4">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-1 rounded-xl py-1.5 text-xs font-semibold transition ${
                    isActive ? 'text-brand-600' : 'text-ink/50'
                  }`
                }
              >
                <Icon name={item.icon} className="size-6" />
                {item.label}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </>
  );
}
