import { z } from "zod";

const wholeNumberAtLeastOne = (label: string) =>
  z
    .number({ error: `${label} must be a number` })
    .int(`${label} must be a whole number`)
    .min(1, `${label} must be at least 1`)
    .max(100_000);

export const bookTicketsSchema = z.object({ tickets: wholeNumberAtLeastOne("Tickets") });

export const addSeatsSchema = z.object({ seats: wholeNumberAtLeastOne("Seats") });

export const bookingIdParam = z.coerce.number().int().positive();
