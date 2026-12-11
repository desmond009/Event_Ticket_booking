import type { EventItem } from "../api/types";
import { bookingAvailability, formatPrice, LOW_STOCK_THRESHOLD } from "../lib/eventRules";
import { dateParts } from "../lib/format";
import { CATEGORY_STYLES, CategoryBadge } from "./CategoryBadge";

interface EventCardProps {
  event: EventItem;
  now: Date;
  onBook: (event: EventItem) => void;
}

const BUTTON_LABEL = { "sold-out": "Sold out", started: "Started" } as const;

/** An event rendered as a tear-off ticket: coloured date stub, perforation, details. */
export function EventCard({ event, now, onBook }: EventCardProps) {
  const { canBook, reason } = bookingAvailability(event, now);
  const { month, day, weekday, time } = dateParts(event.startsAt);
  const lowStock = canBook && event.seatsAvailable <= LOW_STOCK_THRESHOLD;

  return (
    <article className="group relative flex animate-slide-up overflow-hidden rounded-3xl border border-line bg-white transition duration-200 hover:-translate-y-1 hover:shadow-[0_14px_30px_-14px_rgba(29,26,47,0.35)]">
      <div
        className={`flex w-20 shrink-0 flex-col items-center justify-center gap-0.5 text-white sm:w-24 ${CATEGORY_STYLES[event.category].stub} ${canBook ? "" : "grayscale-[0.6]"}`}
      >
        <span className="text-xs font-bold tracking-widest opacity-90">{month}</span>
        <span className="font-display text-4xl leading-none font-extrabold">{day}</span>
        <span className="text-xs opacity-90">{weekday}</span>
        <span className="mt-1 rounded-full bg-black/15 px-2 py-0.5 font-mono text-[11px]">{time}</span>
      </div>

      {/* Perforation with notches cut out of the ticket edge. */}
      <div className="relative w-0 border-l-2 border-dashed border-line" aria-hidden>
        <span className="absolute -top-3 -left-3 size-6 rounded-full bg-paper" />
        <span className="absolute -bottom-3 -left-3 size-6 rounded-full bg-paper" />
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-3 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <CategoryBadge category={event.category} />
          <span className="font-mono text-[11px] text-ink-soft">#{event.code}</span>
        </div>
        <div className="min-w-0">
          <h3 className="truncate text-lg leading-tight font-bold">{event.name}</h3>
          <p className="mt-0.5 flex items-center gap-1 truncate text-sm text-ink-soft">
            <span aria-hidden>📍</span>
            <span className="truncate">{event.venue}</span>
          </p>
        </div>
        {event.description && <p className="line-clamp-2 text-sm text-ink-soft">{event.description}</p>}

        <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-1">
          <div>
            <p className="font-display text-2xl font-extrabold">{formatPrice(event.price)}</p>
            <p className={`text-xs font-medium ${lowStock ? "text-coral-dark" : "text-ink-soft"}`}>
              {event.seatsAvailable === 0
                ? "No seats left"
                : lowStock
                  ? `🔥 Only ${event.seatsAvailable} left`
                  : `${event.seatsAvailable} seats left`}
            </p>
          </div>
          <button
            type="button"
            className="btn-primary"
            disabled={!canBook}
            onClick={() => onBook(event)}
          >
            {reason ? BUTTON_LABEL[reason] : "Book"}
          </button>
        </div>
      </div>
    </article>
  );
}
