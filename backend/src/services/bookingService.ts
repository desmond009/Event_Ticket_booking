import { inTransaction, type Database } from "../db/database";
import { toBookingDto, type BookingDto } from "../domain/booking";
import type { Clock } from "../domain/clock";
import { ConflictError, ForbiddenError, NotFoundError } from "../domain/errors";
import { hasStarted, type Event } from "../domain/event";
import type { BookingRepository } from "../repositories/bookingRepository";
import type { EventRepository } from "../repositories/eventRepository";

const eventAlreadyStarted = () =>
  new ConflictError("EVENT_ALREADY_STARTED", "This event has already started");

const alreadyCancelled = () =>
  new ConflictError("BOOKING_ALREADY_CANCELLED", "This booking has already been cancelled");

/**
 * Booking and cancellation. Each operation runs in a single transaction so the
 * booking record and the event's seat count always change together.
 */
export class BookingService {
  constructor(
    private readonly db: Database,
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository,
    private readonly clock: Clock,
  ) {}

  /** @param tickets already validated as a whole number >= 1 */
  book(userId: number, eventId: number, tickets: number): BookingDto {
    const now = this.clock.now();
    const booking = inTransaction(this.db, () => {
      const event = this.findEventOrThrow(eventId);
      if (hasStarted(event, now)) throw eventAlreadyStarted();
      if (!this.events.reserveSeats(event.id, tickets)) throw insufficientSeats(event, tickets);

      return this.bookings.create({
        userId,
        eventId: event.id,
        tickets,
        unitPriceCents: event.priceCents,
        totalPriceCents: event.priceCents * tickets,
        bookedAt: now.toISOString(),
      });
    });
    return toBookingDto(booking, now);
  }

  listForUser(userId: number): BookingDto[] {
    const now = this.clock.now();
    return this.bookings.findByUser(userId).map((booking) => toBookingDto(booking, now));
  }

  /** Only the booking's owner may cancel, only before the event starts, and only once. */
  cancel(userId: number, bookingId: number): BookingDto {
    const now = this.clock.now();
    const booking = inTransaction(this.db, () => {
      const booking = this.bookings.findById(bookingId);
      if (!booking) throw new NotFoundError("Booking not found");
      if (booking.userId !== userId) {
        throw new ForbiddenError("You can only cancel your own bookings");
      }
      if (booking.status === "cancelled") throw alreadyCancelled();
      if (hasStarted(booking.event, now)) throw eventAlreadyStarted();
      // The guarded update is the source of truth if two cancels race each other.
      if (!this.bookings.markCancelled(booking.id, now.toISOString())) throw alreadyCancelled();

      this.events.increaseSeats(booking.eventId, booking.tickets);
      return this.bookings.findById(booking.id)!;
    });
    return toBookingDto(booking, now);
  }

  private findEventOrThrow(eventId: number): Event {
    const event = this.events.findById(eventId);
    if (!event) throw new NotFoundError("Event not found");
    return event;
  }
}

function insufficientSeats(event: Event, requested: number): ConflictError {
  const message =
    event.seatsAvailable === 0
      ? "This event is sold out"
      : `Only ${event.seatsAvailable} seat(s) available, but ${requested} were requested`;
  return new ConflictError("INSUFFICIENT_SEATS", message);
}
