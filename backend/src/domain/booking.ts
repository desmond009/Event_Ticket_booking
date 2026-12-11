import { centsToAmount, hasStarted, type Event, type EventCategory } from "./event";

export type BookingStatus = "confirmed" | "cancelled";

export interface Booking {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  /** Ticket price captured when the booking was made, so later price edits don't affect it. */
  unitPriceCents: number;
  totalPriceCents: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
}

export type EventSummary = Pick<Event, "id" | "code" | "name" | "venue" | "category" | "startsAt">;

export interface BookingWithEvent extends Booking {
  event: EventSummary;
}

export interface BookingDto {
  id: number;
  eventId: number;
  event: EventSummary;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  /** Convenience flag so clients don't have to re-implement the cancellation rule. */
  canCancel: boolean;
}

/** A booking can be cancelled while it is still confirmed and its event hasn't started. */
export const isCancellable = (booking: BookingWithEvent, now: Date): boolean =>
  booking.status === "confirmed" && !hasStarted(booking.event, now);

export const toBookingDto = (booking: BookingWithEvent, now: Date): BookingDto => ({
  id: booking.id,
  eventId: booking.eventId,
  event: booking.event,
  tickets: booking.tickets,
  unitPrice: centsToAmount(booking.unitPriceCents),
  totalPrice: centsToAmount(booking.totalPriceCents),
  status: booking.status,
  bookedAt: booking.bookedAt,
  cancelledAt: booking.cancelledAt,
  canCancel: isCancellable(booking, now),
});

export type { EventCategory };
