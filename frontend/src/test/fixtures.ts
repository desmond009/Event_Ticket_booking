import type { Booking, EventItem } from "../api/types";

export const makeEvent = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 1,
  code: "NEON-NIGHTS",
  name: "Neon Nights",
  venue: "Electric Ballroom",
  category: "concert",
  startsAt: "2030-02-01T19:30:00.000Z",
  price: 45,
  seatsAvailable: 120,
  description: "Synthwave all night",
  ...overrides,
});

export const makeBooking = (overrides: Partial<Booking> = {}): Booking => ({
  id: 10,
  eventId: 1,
  event: {
    id: 1,
    code: "NEON-NIGHTS",
    name: "Neon Nights",
    venue: "Electric Ballroom",
    category: "concert",
    startsAt: "2030-02-01T19:30:00.000Z",
  },
  tickets: 2,
  unitPrice: 45,
  totalPrice: 90,
  status: "confirmed",
  bookedAt: "2030-01-01T10:00:00.000Z",
  cancelledAt: null,
  canCancel: true,
  ...overrides,
});
