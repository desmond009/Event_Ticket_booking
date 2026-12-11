import type { Clock } from "../domain/clock";
import { ConflictError, NotFoundError, ValidationError } from "../domain/errors";
import {
  amountToCents,
  normaliseEventCode,
  toEventDto,
  type EventCategory,
  type EventDetails,
  type EventDto,
  type EventSearchCriteria,
} from "../domain/event";
import type { EventRepository } from "../repositories/eventRepository";

export interface EventSearchInput {
  q?: string;
  name?: string;
  venue?: string;
  category?: EventCategory;
  from?: string;
  to?: string;
  minPrice?: number;
  maxPrice?: number;
}

export interface EventInput {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  price: number;
  seatsAvailable: number;
  description?: string;
}

/** Seats are deliberately excluded: they only change through bookings or add-seats. */
export type EventUpdateInput = Partial<Omit<EventInput, "seatsAvailable">>;

/** Event catalogue management and enforcement of event-level business rules. */
export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly clock: Clock,
  ) {}

  create(input: EventInput): EventDto {
    const code = normaliseEventCode(input.code);
    this.assertCodeAvailable(code);
    this.assertInFuture(input.startsAt);

    const event = this.events.create({
      code,
      name: input.name,
      venue: input.venue,
      category: input.category,
      startsAt: input.startsAt,
      priceCents: amountToCents(input.price),
      seatsAvailable: input.seatsAvailable,
      description: input.description ?? "",
    });
    return toEventDto(event);
  }

  listUpcoming(): EventDto[] {
    return this.events.findUpcoming(this.clock.now()).map(toEventDto);
  }

  /**
   * Searches the catalogue. Without an explicit `from`, only events that have
   * not started yet are returned, matching the "upcoming events" listing.
   */
  search(input: EventSearchInput): EventDto[] {
    const criteria: EventSearchCriteria = {
      text: input.q,
      name: input.name,
      venue: input.venue,
      category: input.category,
      from: input.from ? new Date(input.from) : this.clock.now(),
      to: input.to ? new Date(input.to) : undefined,
      minPriceCents: input.minPrice === undefined ? undefined : amountToCents(input.minPrice),
      maxPriceCents: input.maxPrice === undefined ? undefined : amountToCents(input.maxPrice),
    };
    return this.events.search(criteria).map(toEventDto);
  }

  get(id: number): EventDto {
    return toEventDto(this.findOrThrow(id));
  }

  update(id: number, input: EventUpdateInput): EventDto {
    this.findOrThrow(id);
    const changes: Partial<EventDetails> = {
      name: input.name,
      venue: input.venue,
      category: input.category,
      description: input.description,
    };
    if (input.code !== undefined) {
      changes.code = normaliseEventCode(input.code);
      this.assertCodeAvailable(changes.code, id);
    }
    if (input.startsAt !== undefined) {
      this.assertInFuture(input.startsAt);
      changes.startsAt = input.startsAt;
    }
    if (input.price !== undefined) {
      changes.priceCents = amountToCents(input.price);
    }
    return toEventDto(this.events.update(id, changes)!);
  }

  /** Admin operation to release extra capacity for an event. */
  addSeats(id: number, seats: number): EventDto {
    const event = this.events.increaseSeats(id, seats);
    if (!event) throw new NotFoundError("Event not found");
    return toEventDto(event);
  }

  delete(id: number): void {
    if (!this.events.delete(id)) throw new NotFoundError("Event not found");
  }

  private findOrThrow(id: number) {
    const event = this.events.findById(id);
    if (!event) throw new NotFoundError("Event not found");
    return event;
  }

  /** @param exceptId the event being updated, which may keep its own code */
  private assertCodeAvailable(code: string, exceptId?: number): void {
    const existing = this.events.findByCode(code);
    if (existing && existing.id !== exceptId) {
      throw new ConflictError("DUPLICATE_EVENT_CODE", `An event with code ${code} already exists`);
    }
  }

  private assertInFuture(startsAt: string): void {
    if (new Date(startsAt).getTime() <= this.clock.now().getTime()) {
      throw new ValidationError("Request validation failed", [
        { field: "startsAt", message: "Event must be scheduled in the future" },
      ]);
    }
  }
}
