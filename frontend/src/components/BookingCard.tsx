import type { Booking } from "../api/types";
import { formatPrice } from "../lib/eventRules";
import { formatDateTime, pluralise } from "../lib/format";
import { CategoryBadge } from "./CategoryBadge";

interface BookingCardProps {
  booking: Booking;
  onCancel: (booking: Booking) => void;
}

/** Status shown to the user: a confirmed booking for a past event reads as "Attended". */
function displayStatus(booking: Booking) {
  if (booking.status === "cancelled") return { label: "Cancelled", style: "bg-red-50 text-red-700" };
  if (!booking.canCancel) return { label: "Confirmed · Past", style: "bg-ink/5 text-ink-soft" };
  return { label: "Confirmed", style: "bg-mint/10 text-mint" };
}

export function BookingCard({ booking, onCancel }: BookingCardProps) {
  const status = displayStatus(booking);
  const cancelled = booking.status === "cancelled";

  return (
    <article
      className={`card flex animate-slide-up flex-col gap-4 p-5 sm:flex-row sm:items-center ${cancelled ? "opacity-70" : ""}`}
    >
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <CategoryBadge category={booking.event.category} />
          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${status.style}`}>{status.label}</span>
        </div>
        <h3 className={`truncate text-lg font-bold ${cancelled ? "line-through decoration-2" : ""}`}>
          {booking.event.name}
        </h3>
        <p className="text-sm text-ink-soft">
          {formatDateTime(booking.event.startsAt)} · {booking.event.venue}
        </p>
        <p className="font-mono text-[11px] text-ink-soft">
          Booking #{booking.id} · booked {formatDateTime(booking.bookedAt)}
          {booking.cancelledAt && ` · cancelled ${formatDateTime(booking.cancelledAt)}`}
        </p>
      </div>

      <div className="flex items-center justify-between gap-6 sm:flex-col sm:items-end sm:gap-2">
        <div className="text-right">
          <p className="text-xs text-ink-soft">
            {pluralise(booking.tickets, "ticket")} × {formatPrice(booking.unitPrice)}
          </p>
          <p className="font-display text-2xl font-extrabold">{formatPrice(booking.totalPrice)}</p>
        </div>
        {booking.canCancel && (
          <button
            type="button"
            className="btn-ghost text-red-700 hover:border-red-200 hover:bg-red-50"
            onClick={() => onCancel(booking)}
            aria-label="Cancel booking"
          >
            Cancel
          </button>
        )}
      </div>
    </article>
  );
}
