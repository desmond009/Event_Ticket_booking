import { Router, type Request } from "express";
import { NotFoundError } from "../../domain/errors";
import type { EventService } from "../../services/eventService";
import { requireAdmin } from "../middleware/authenticate";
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
export function eventRoutes(events: EventService): Router {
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

  return router;
}
