import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${isActive ? 'bg-ink text-white' : 'text-ink/70 hover:text-ink'}`;

export function Navbar() {
  const { user, isAdmin, logout } = useAuth();

  return (
    <header className="sticky top-0 z-30 border-b border-ink/10 bg-paper/85 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <NavLink to="/" className="flex items-center gap-2 font-display text-xl font-extrabold">
          <span className="grid size-8 place-items-center rounded-lg bg-brand-500 text-base text-white">🎟</span>
          Ticketeer
        </NavLink>
        {user && (
          <div className="flex flex-wrap items-center gap-1 sm:gap-2">
            <NavLink to="/" end className={linkClass}>
              Events
            </NavLink>
            <NavLink to="/bookings" className={linkClass}>
              My Bookings
            </NavLink>
            <span className="ml-2 hidden text-sm text-ink/60 md:inline">
              {user.name}
              {isAdmin && <span className="ml-1.5 rounded-full bg-plum-500 px-2 py-0.5 text-xs font-bold text-white">ADMIN</span>}
            </span>
            <button onClick={logout} className="btn-ghost px-3 py-1.5">
              Log out
            </button>
          </div>
        )}
      </nav>
    </header>
  );
}
