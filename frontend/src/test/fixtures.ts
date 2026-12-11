import type { Booking, EventItem } from "../api/types";

export const makeEvent = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 1,
  code: "SUFI-NIGHTS",
  name: "Sufi Nights",
  venue: "Purana Qila, New Delhi",
  category: "concert",
  startsAt: "2030-02-01T14:00:00.000Z",
  price: 1499,
  seatsAvailable: 120,
  description: "Qawwali under the stars",
  ...overrides,
});

export const makeBooking = (overrides: Partial<Booking> = {}): Booking => ({
  id: 10,
  eventId: 1,
  event: {
    id: 1,
    code: "SUFI-NIGHTS",
    name: "Sufi Nights",
    venue: "Purana Qila, New Delhi",
    category: "concert",
    startsAt: "2030-02-01T14:00:00.000Z",
  },
  tickets: 2,
  unitPrice: 1499,
  totalPrice: 2998,
  status: "confirmed",
  bookedAt: "2030-01-01T10:00:00.000Z",
  cancelledAt: null,
  canCancel: true,
  ...overrides,
});
