import { queryAll, queryOne, type Database } from "../db/database";
import type { Event, EventCategory, EventDetails, EventSearchCriteria } from "../domain/event";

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
    const row = queryOne<EventRow>(
      this.db,
      `INSERT INTO events (code, name, venue, category, starts_at, price_cents, seats_available, description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING *`,
      details.code,
      details.name,
      details.venue,
      details.category,
      details.startsAt,
      details.priceCents,
      details.seatsAvailable,
      details.description,
    )!;
    return toEvent(row);
  }

  findById(id: number): Event | undefined {
    const row = queryOne<EventRow>(this.db, "SELECT * FROM events WHERE id = ?", id);
    return row && toEvent(row);
  }

  findByCode(code: string): Event | undefined {
    const row = queryOne<EventRow>(this.db, "SELECT * FROM events WHERE code = ?", code);
    return row && toEvent(row);
  }

  /** Events starting strictly after `now`, soonest first. */
  findUpcoming(now: Date): Event[] {
    return queryAll<EventRow>(
      this.db,
      "SELECT * FROM events WHERE starts_at > ? ORDER BY starts_at ASC, id ASC",
      now.toISOString(),
    ).map(toEvent);
  }

  /** Builds a parameterised WHERE clause from whichever criteria are present. */
  search(criteria: EventSearchCriteria): Event[] {
    const conditions: string[] = [];
    const params: (string | number)[] = [];
    const where = (sql: string, ...values: (string | number)[]) => {
      conditions.push(sql);
      params.push(...values);
    };

    if (criteria.text) {
      const pattern = likePattern(criteria.text);
      where(
        "(name LIKE ? ESCAPE '\\' OR venue LIKE ? ESCAPE '\\' OR code LIKE ? ESCAPE '\\')",
        pattern,
        pattern,
        pattern,
      );
    }
    if (criteria.name) where("name LIKE ? ESCAPE '\\'", likePattern(criteria.name));
    if (criteria.venue) where("venue LIKE ? ESCAPE '\\'", likePattern(criteria.venue));
    if (criteria.category) where("category = ?", criteria.category);
    if (criteria.from) where("starts_at >= ?", criteria.from.toISOString());
    if (criteria.to) where("starts_at <= ?", criteria.to.toISOString());
    if (criteria.minPriceCents !== undefined) where("price_cents >= ?", criteria.minPriceCents);
    if (criteria.maxPriceCents !== undefined) where("price_cents <= ?", criteria.maxPriceCents);

    const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    return queryAll<EventRow>(
      this.db,
      `SELECT * FROM events ${whereClause} ORDER BY starts_at ASC, id ASC`,
      ...params,
    ).map(toEvent);
  }

  update(id: number, changes: Partial<EventDetails>): Event | undefined {
    const entries = Object.entries(changes).filter(([, value]) => value !== undefined) as [
      keyof EventDetails,
      string | number,
    ][];
    if (entries.length === 0) return this.findById(id);

    const assignments = entries.map(([key]) => `${COLUMNS[key]} = ?`).join(", ");
    const row = queryOne<EventRow>(
      this.db,
      `UPDATE events SET ${assignments} WHERE id = ? RETURNING *`,
      ...entries.map(([, value]) => value),
      id,
    );
    return row && toEvent(row);
  }

  /**
   * Atomically takes `count` seats only if that many remain.
   * The guard lives in the UPDATE itself, so seats can never go negative.
   * @returns false when there were not enough seats (nothing changes)
   */
  reserveSeats(id: number, count: number): boolean {
    const result = this.db
      .prepare("UPDATE events SET seats_available = seats_available - ? WHERE id = ? AND seats_available >= ?")
      .run(count, id, count);
    return Number(result.changes) === 1;
  }

  /** Adds seats back (cancellation) or new capacity (admin add-seats). */
  increaseSeats(id: number, count: number): Event | undefined {
    const row = queryOne<EventRow>(
      this.db,
      "UPDATE events SET seats_available = seats_available + ? WHERE id = ? RETURNING *",
      count,
      id,
    );
    return row && toEvent(row);
  }

  delete(id: number): boolean {
    return Number(this.db.prepare("DELETE FROM events WHERE id = ?").run(id).changes) > 0;
  }
}

/** Wraps user text in % wildcards, escaping any LIKE metacharacters it contains. */
const likePattern = (text: string): string => `%${text.replace(/[\\%_]/g, (ch) => `\\${ch}`)}%`;
