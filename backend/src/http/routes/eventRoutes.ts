import { Router, type Request } from "express";
import { NotFoundError } from "../../domain/errors";
import type { BookingService } from "../../services/bookingService";
import type { EventService } from "../../services/eventService";
import { currentUserId, requireAdmin } from "../middleware/authenticate";
import { addSeatsSchema, bookTicketsSchema } from "../validation/bookingSchemas";
import {
  createEventSchema,
  eventIdParam,
  searchEventsSchema,
  updateEventSchema,
} from "../validation/eventSchemas";
import { validate } from "../validation/validate";

/** Parses `:id`; a malformed id is indistinguishable from a missing event. */
export const eventIdFrom = (req: Request): number => {
  const parsed = eventIdParam.safeParse(req.params.id);
  if (!parsed.success) throw new NotFoundError("Event not found");
  return parsed.data;
};

/** Mounted behind `authenticate`, so every route here requires a logged-in user. */
export function eventRoutes(events: EventService, bookings: BookingService): Router {
  const router = Router();

  router.get("/", (_req, res) => {
    res.json({ events: events.listUpcoming() });
  });

  // Must be registered before "/:id" so "search" is not parsed as an id.
  router.get("/search", (req, res) => {
    res.json({ events: events.search(validate(searchEventsSchema, req.query)) });
  });

  router.get("/:id", (req, res) => {
    res.json({ event: events.get(eventIdFrom(req)) });
  });

  router.post("/", requireAdmin, (req, res) => {
    res.status(201).json({ event: events.create(validate(createEventSchema, req.body)) });
  });

  router.put("/:id", requireAdmin, (req, res) => {
    const id = eventIdFrom(req);
    res.json({ event: events.update(id, validate(updateEventSchema, req.body)) });
  });

  router.delete("/:id", requireAdmin, (req, res) => {
    events.delete(eventIdFrom(req));
    res.status(204).end();
  });

  router.post("/:id/book", (req, res) => {
    const eventId = eventIdFrom(req);
    const { tickets } = validate(bookTicketsSchema, req.body);
    res.status(201).json({ booking: bookings.book(currentUserId(req), eventId, tickets) });
  });

  router.post("/:id/add-seats", requireAdmin, (req, res) => {
    const eventId = eventIdFrom(req);
    const { seats } = validate(addSeatsSchema, req.body);
    res.json({ event: events.addSeats(eventId, seats) });
  });

  return router;
}
