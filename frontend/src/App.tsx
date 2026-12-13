import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { Navbar } from './components/Navbar';
import { AuthPage } from './pages/AuthPage';
import { EventsPage } from './pages/EventsPage';
import { MyBookingsPage } from './pages/MyBookingsPage';

/** Redirects to /login when there is no logged-in user (all event APIs are protected). */
function RequireAuth({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  return user ? <>{children}</> : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Navbar />
          <Routes>
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/register" element={<AuthPage mode="register" />} />
            <Route path="/" element={<RequireAuth><EventsPage /></RequireAuth>} />
            <Route path="/bookings" element={<RequireAuth><MyBookingsPage /></RequireAuth>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <footer className="hidden border-t border-ink/10 md:block">
            <div className="page flex items-center justify-between py-6 text-sm text-ink/50">
              <span>© {new Date().getFullYear()} Ticketeer</span>
              <span>Built test-first with React, Tailwind &amp; Express</span>
            </div>
          </footer>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
