export const EVENT_CATEGORIES = [
  "concert",
  "conference",
  "sports",
  "theatre",
  "comedy",
  "festival",
  "other",
] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number];

/**
 * An event as the domain sees it. Money is kept in integer cents to avoid
 * floating-point rounding errors; it is converted to a decimal only at the API edge.
 */
export interface Event {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string; // ISO-8601, UTC
  priceCents: number;
  seatsAvailable: number;
  description: string;
}

export type EventDetails = Omit<Event, "id">;

/** The JSON shape returned by the API. */
export interface EventDto {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  price: number;
  seatsAvailable: number;
  description: string;
}

export const toEventDto = ({ priceCents, ...rest }: Event): EventDto => ({
  ...rest,
  price: centsToAmount(priceCents),
});

export const amountToCents = (amount: number): number => Math.round(amount * 100);
export const centsToAmount = (cents: number): number => cents / 100;

/** Event codes are compared case-insensitively and stored upper-cased. */
export const normaliseEventCode = (code: string): string => code.trim().toUpperCase();

export const hasStarted = (event: Pick<Event, "startsAt">, now: Date): boolean =>
  new Date(event.startsAt).getTime() <= now.getTime();

/** All criteria are optional and combined with AND. Text matches are partial and case-insensitive. */
export interface EventSearchCriteria {
  text?: string; // matches name, venue or code
  name?: string;
  venue?: string;
  category?: EventCategory;
  from?: Date;
  to?: Date;
  minPriceCents?: number;
  maxPriceCents?: number;
}
