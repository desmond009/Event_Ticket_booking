import type { EventItem } from "../api/types";

/** Largest quantity offered in one booking, purely a UX choice; the API enforces seat limits. */
export const MAX_TICKETS_PER_BOOKING = 10;
export const LOW_STOCK_THRESHOLD = 10;

export type UnavailableReason = "sold-out" | "started";

/**
 * Mirrors the backend rules so the UI can disable the Book button up front.
 * A started event takes precedence because it can never become bookable again.
 */
export function bookingAvailability(
  event: Pick<EventItem, "startsAt" | "seatsAvailable">,
  now: Date,
): { canBook: boolean; reason: UnavailableReason | null } {
  if (new Date(event.startsAt).getTime() <= now.getTime()) return { canBook: false, reason: "started" };
  if (event.seatsAvailable <= 0) return { canBook: false, reason: "sold-out" };
  return { canBook: true, reason: null };
}

export const maxTicketsPerBooking = (event: Pick<EventItem, "seatsAvailable">) =>
  Math.min(MAX_TICKETS_PER_BOOKING, event.seatsAvailable);

const currency = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });

export const formatPrice = (amount: number) => (amount === 0 ? "Free" : currency.format(amount));
