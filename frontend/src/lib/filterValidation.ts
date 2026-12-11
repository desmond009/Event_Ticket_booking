import type { EventFilters } from "../api/types";

const toNumber = (value?: string) => (value === undefined || value === "" ? undefined : Number(value));

/**
 * Catches filter combinations the API would reject, so the user gets a clear
 * hint next to the filters instead of a failed search.
 * @returns a human-readable problem, or null when the filters are usable
 */
export function validateFilters(filters: EventFilters): string | null {
  const min = toNumber(filters.minPrice);
  const max = toNumber(filters.maxPrice);
  if ((min !== undefined && min < 0) || (max !== undefined && max < 0)) return "Prices can't be negative.";
  if (min !== undefined && max !== undefined && min > max) return "Min price can't be more than max price.";
  if (filters.from && filters.to && new Date(filters.from) > new Date(filters.to)) {
    return "'From' date can't be after the 'To' date.";
  }
  return null;
}
