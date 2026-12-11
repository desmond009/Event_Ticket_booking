/** Types mirroring the backend's JSON contract. */

export const EVENT_CATEGORIES = [
  "concert",
  "conference",
  "sports",
  "theatre",
  "comedy",
  "festival",
  "other",
] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export type Role = "user" | "admin";

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface EventItem {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  price: number;
  seatsAvailable: number;
  description: string;
}

export type EventInput = Omit<EventItem, "id">;
export type EventUpdate = Partial<Omit<EventInput, "seatsAvailable">>;

export interface EventFilters {
  q?: string;
  category?: EventCategory | "";
  from?: string;
  to?: string;
  minPrice?: string;
  maxPrice?: string;
}

export type BookingStatus = "confirmed" | "cancelled";

export interface Booking {
  id: number;
  eventId: number;
  event: Pick<EventItem, "id" | "code" | "name" | "venue" | "category" | "startsAt">;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  canCancel: boolean;
}
