import { Router } from "express";
import { NotFoundError } from "../../domain/errors";
import type { BookingService } from "../../services/bookingService";
import { currentUserId } from "../middleware/authenticate";
import { bookingIdParam } from "../validation/bookingSchemas";

/** Mounted behind `authenticate`. */
export function bookingRoutes(bookings: BookingService): Router {
  const router = Router();

  router.get("/me", (req, res) => {
    res.json({ bookings: bookings.listForUser(currentUserId(req)) });
  });

  router.post("/:id/cancel", (req, res) => {
    const parsed = bookingIdParam.safeParse(req.params.id);
    if (!parsed.success) throw new NotFoundError("Booking not found");
    res.json({ booking: bookings.cancel(currentUserId(req), parsed.data) });
  });

  return router;
}
