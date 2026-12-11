import { queryAll, queryOne, type Database } from "../db/database";
import type { Booking, BookingStatus, BookingWithEvent } from "../domain/booking";
import type { EventCategory } from "../domain/event";

interface BookingRow {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  unit_price_cents: number;
  total_price_cents: number;
  status: BookingStatus;
  booked_at: string;
  cancelled_at: string | null;
  event_code: string;
  event_name: string;
  event_venue: string;
  event_category: EventCategory;
  event_starts_at: string;
}

const SELECT_WITH_EVENT = `
  SELECT b.*,
         e.code      AS event_code,
         e.name      AS event_name,
         e.venue     AS event_venue,
         e.category  AS event_category,
         e.starts_at AS event_starts_at
  FROM bookings b
  JOIN events e ON e.id = b.event_id`;

const toBooking = (row: BookingRow): BookingWithEvent => ({
  id: row.id,
  userId: row.user_id,
  eventId: row.event_id,
  tickets: row.tickets,
  unitPriceCents: row.unit_price_cents,
  totalPriceCents: row.total_price_cents,
  status: row.status,
  bookedAt: row.booked_at,
  cancelledAt: row.cancelled_at,
  event: {
    id: row.event_id,
    code: row.event_code,
    name: row.event_name,
    venue: row.event_venue,
    category: row.event_category,
    startsAt: row.event_starts_at,
  },
});

export type NewBooking = Omit<Booking, "id" | "status" | "cancelledAt">;

export class BookingRepository {
  constructor(private readonly db: Database) {}

  create(booking: NewBooking): BookingWithEvent {
    const { id } = queryOne<{ id: number }>(
      this.db,
      `INSERT INTO bookings (user_id, event_id, tickets, unit_price_cents, total_price_cents, status, booked_at)
       VALUES (?, ?, ?, ?, ?, 'confirmed', ?) RETURNING id`,
      booking.userId,
      booking.eventId,
      booking.tickets,
      booking.unitPriceCents,
      booking.totalPriceCents,
      booking.bookedAt,
    )!;
    return this.findById(id)!;
  }

  findById(id: number): BookingWithEvent | undefined {
    const row = queryOne<BookingRow>(this.db, `${SELECT_WITH_EVENT} WHERE b.id = ?`, id);
    return row && toBooking(row);
  }

  /** Newest bookings first. */
  findByUser(userId: number): BookingWithEvent[] {
    return queryAll<BookingRow>(
      this.db,
      `${SELECT_WITH_EVENT} WHERE b.user_id = ? ORDER BY b.booked_at DESC, b.id DESC`,
      userId,
    ).map(toBooking);
  }

  /**
   * Flips a confirmed booking to cancelled. Guarded on status so a booking
   * can never be cancelled (and its seats returned) twice.
   * @returns false if the booking was not in the confirmed state
   */
  markCancelled(id: number, cancelledAt: string): boolean {
    const result = this.db
      .prepare("UPDATE bookings SET status = 'cancelled', cancelled_at = ? WHERE id = ? AND status = 'confirmed'")
      .run(cancelledAt, id);
    return Number(result.changes) === 1;
  }
}
