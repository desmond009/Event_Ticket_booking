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

const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const rupeesWithPaise = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2 });

/** Indian rupees with lakh/crore grouping (₹1,50,000); paise only shown when non-zero. */
export const formatPrice = (amount: number) => {
  if (amount === 0) return "Free";
  return Number.isInteger(amount) ? rupees.format(amount) : rupeesWithPaise.format(amount);
};
