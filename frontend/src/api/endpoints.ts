import { apiRequest } from "./client";
import type { AuthResponse, Booking, EventFilters, EventInput, EventItem, EventUpdate, User } from "./types";

export const authApi = {
  register: (body: { name: string; email: string; password: string }) =>
    apiRequest<AuthResponse>("/auth/register", { method: "POST", body }),
  login: (body: { email: string; password: string }) =>
    apiRequest<AuthResponse>("/auth/login", { method: "POST", body }),
  me: () => apiRequest<{ user: User }>("/auth/me").then((r) => r.user),
};

/** Converts a local `datetime-local`/date input value to an ISO string the API accepts. */
const toIso = (value?: string) => (value ? new Date(value).toISOString() : undefined);

export const eventsApi = {
  list: () => apiRequest<{ events: EventItem[] }>("/events").then((r) => r.events),
  search: (filters: EventFilters) =>
    apiRequest<{ events: EventItem[] }>("/events/search", {
      query: { ...filters, from: toIso(filters.from), to: toIso(filters.to) },
    }).then((r) => r.events),
  create: (body: EventInput) =>
    apiRequest<{ event: EventItem }>("/events", { method: "POST", body }).then((r) => r.event),
  update: (id: number, body: EventUpdate) =>
    apiRequest<{ event: EventItem }>(`/events/${id}`, { method: "PUT", body }).then((r) => r.event),
  remove: (id: number) => apiRequest<void>(`/events/${id}`, { method: "DELETE" }),
  addSeats: (id: number, seats: number) =>
    apiRequest<{ event: EventItem }>(`/events/${id}/add-seats`, { method: "POST", body: { seats } }).then(
      (r) => r.event,
    ),
  book: (id: number, tickets: number) =>
    apiRequest<{ booking: Booking }>(`/events/${id}/book`, { method: "POST", body: { tickets } }).then(
      (r) => r.booking,
    ),
};

export const bookingsApi = {
  mine: () => apiRequest<{ bookings: Booking[] }>("/bookings/me").then((r) => r.bookings),
  cancel: (id: number) =>
    apiRequest<{ booking: Booking }>(`/bookings/${id}/cancel`, { method: "POST" }).then((r) => r.booking),
};
