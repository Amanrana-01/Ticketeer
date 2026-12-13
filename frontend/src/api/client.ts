import type { Booking, EventFilters, EventInput, EventItem, User } from '../types';

const BASE_URL = import.meta.env.VITE_API_URL ?? '/api';
const TOKEN_KEY = 'ticketeer.token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

/** Error carrying the HTTP status and the backend's `{ error }` message. */
export class ApiError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** Fired when the server rejects our token so the app can log out. */
export const UNAUTHORIZED_EVENT = 'ticketeer:unauthorized';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = tokenStore.get();
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    throw new ApiError(res.status, body.error ?? `Request failed (${res.status})`);
  }
  return body as T;
}

const post = <T>(path: string, data?: unknown) =>
  request<T>(path, { method: 'POST', body: data === undefined ? undefined : JSON.stringify(data) });

type AuthResponse = { token: string; user: User };

export const api = {
  register: (data: { name: string; email: string; password: string }) => post<AuthResponse>('/auth/register', data),
  login: (data: { email: string; password: string }) => post<AuthResponse>('/auth/login', data),

  listEvents: () => request<EventItem[]>('/events'),
  searchEvents: (filters: EventFilters) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (!value) return;
      // Date inputs give "YYYY-MM-DD": widen to the start/end of that local day.
      if (key === 'from') params.set(key, new Date(`${value}T00:00:00`).toISOString());
      else if (key === 'to') params.set(key, new Date(`${value}T23:59:59.999`).toISOString());
      else params.set(key, value);
    });
    return request<EventItem[]>(`/events/search?${params}`);
  },
  createEvent: (data: EventInput) => post<EventItem>('/events', data),
  updateEvent: (id: number, data: Partial<EventInput>) =>
    request<EventItem>(`/events/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteEvent: (id: number) => request<void>(`/events/${id}`, { method: 'DELETE' }),
  addSeats: (id: number, seats: number) => post<EventItem>(`/events/${id}/add-seats`, { seats }),

  bookEvent: (id: number, tickets: number) => post<Booking>(`/events/${id}/book`, { tickets }),
  myBookings: () => request<Booking[]>('/bookings/me'),
  cancelBooking: (id: number) => post<Booking>(`/bookings/${id}/cancel`),
};
