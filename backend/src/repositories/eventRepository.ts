import type { Database } from "../db/database";
import type { Event, EventCategory, EventDetails } from "../domain/event";

interface EventRow {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  starts_at: string;
  price_cents: number;
  seats_available: number;
  description: string;
}

const toEvent = (row: EventRow): Event => ({
  id: row.id,
  code: row.code,
  name: row.name,
  venue: row.venue,
  category: row.category,
  startsAt: row.starts_at,
  priceCents: row.price_cents,
  seatsAvailable: row.seats_available,
  description: row.description,
});

/** Maps domain field names to their SQL columns for dynamic updates. */
const COLUMNS: Record<keyof EventDetails, string> = {
  code: "code",
  name: "name",
  venue: "venue",
  category: "category",
  startsAt: "starts_at",
  priceCents: "price_cents",
  seatsAvailable: "seats_available",
  description: "description",
};

export class EventRepository {
  constructor(private readonly db: Database) {}

  create(details: EventDetails): Event {
    const row = this.db
      .prepare(
        `INSERT INTO events (code, name, venue, category, starts_at, price_cents, seats_available, description)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING *`,
      )
      .get(
        details.code,
        details.name,
        details.venue,
        details.category,
        details.startsAt,
        details.priceCents,
        details.seatsAvailable,
        details.description,
      ) as unknown as EventRow;
    return toEvent(row);
  }

  findById(id: number): Event | undefined {
    const row = this.db.prepare("SELECT * FROM events WHERE id = ?").get(id) as unknown as
      | EventRow
      | undefined;
    return row && toEvent(row);
  }

  findByCode(code: string): Event | undefined {
    const row = this.db.prepare("SELECT * FROM events WHERE code = ?").get(code) as unknown as
      | EventRow
      | undefined;
    return row && toEvent(row);
  }

  /** Events starting strictly after `now`, soonest first. */
  findUpcoming(now: Date): Event[] {
    const rows = this.db
      .prepare("SELECT * FROM events WHERE starts_at > ? ORDER BY starts_at ASC, id ASC")
      .all(now.toISOString()) as unknown as EventRow[];
    return rows.map(toEvent);
  }

  update(id: number, changes: Partial<EventDetails>): Event | undefined {
    const entries = Object.entries(changes).filter(([, value]) => value !== undefined) as [
      keyof EventDetails,
      string | number,
    ][];
    if (entries.length === 0) return this.findById(id);

    const assignments = entries.map(([key]) => `${COLUMNS[key]} = ?`).join(", ");
    const row = this.db
      .prepare(`UPDATE events SET ${assignments} WHERE id = ? RETURNING *`)
      .get(...entries.map(([, value]) => value), id) as unknown as EventRow | undefined;
    return row && toEvent(row);
  }

  delete(id: number): boolean {
    return Number(this.db.prepare("DELETE FROM events WHERE id = ?").run(id).changes) > 0;
  }
}
