import { z } from "zod";
import { EVENT_CATEGORIES } from "../../domain/event";

/** Accepts any ISO-8601 date-time and normalises it to UTC `toISOString()` form. */
const isoDateTime = z
  .string()
  .refine((value) => !Number.isNaN(Date.parse(value)), "Must be a valid ISO-8601 date-time")
  .transform((value) => new Date(value).toISOString());

const hasAtMostTwoDecimals = (value: number) =>
  Math.abs(value * 100 - Math.round(value * 100)) < 1e-9;

const price = z
  .number()
  .min(0, "Price cannot be negative")
  .max(1_000_000)
  .refine(hasAtMostTwoDecimals, "Price can have at most 2 decimal places");

const eventFields = {
  code: z
    .string()
    .trim()
    .min(1, "Event code is required")
    .max(30)
    .regex(/^[A-Za-z0-9_-]+$/, "Use letters, numbers, dashes or underscores"),
  name: z.string().trim().min(1, "Name is required").max(150),
  venue: z.string().trim().min(1, "Venue is required").max(150),
  category: z.enum(EVENT_CATEGORIES),
  startsAt: isoDateTime,
  price,
  description: z.string().trim().max(2000).optional(),
};

export const createEventSchema = z.object({
  ...eventFields,
  seatsAvailable: z.number().int("Seats must be a whole number").min(0).max(1_000_000),
});

export const updateEventSchema = z
  .object(eventFields)
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, "Provide at least one field to update");

export const eventIdParam = z.coerce.number().int().positive();

/** Query strings arrive as text; blank values are treated as "not provided". */
const blankToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const optionalText = z.preprocess(blankToUndefined, z.string().trim().max(100).optional());
const optionalAmount = z.preprocess(blankToUndefined, z.coerce.number().min(0).optional());

export const searchEventsSchema = z
  .object({
    q: optionalText,
    name: optionalText,
    venue: optionalText,
    category: z.preprocess(blankToUndefined, z.enum(EVENT_CATEGORIES).optional()),
    from: z.preprocess(blankToUndefined, isoDateTime.optional()),
    to: z.preprocess(blankToUndefined, isoDateTime.optional()),
    minPrice: optionalAmount,
    maxPrice: optionalAmount,
  })
  .superRefine((value, ctx) => {
    if (value.minPrice !== undefined && value.maxPrice !== undefined && value.minPrice > value.maxPrice) {
      ctx.addIssue({ code: "custom", path: ["maxPrice"], message: "maxPrice must be ≥ minPrice" });
    }
    if (value.from && value.to && value.from > value.to) {
      ctx.addIssue({ code: "custom", path: ["to"], message: "'to' must be on or after 'from'" });
    }
  });
