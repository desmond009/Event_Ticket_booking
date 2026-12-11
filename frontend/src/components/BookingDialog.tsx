import { useState } from "react";
import type { EventItem } from "../api/types";
import { formatPrice, maxTicketsPerBooking } from "../lib/eventRules";
import { formatDateTime } from "../lib/format";
import { Modal } from "./Modal";

interface BookingDialogProps {
  event: EventItem;
  /** Resolves when booked; rejects with an Error whose message is shown to the user. */
  onConfirm: (tickets: number) => Promise<void>;
  onClose: () => void;
}

export function BookingDialog({ event, onConfirm, onClose }: BookingDialogProps) {
  const max = maxTicketsPerBooking(event);
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clamp = (n: number) => Math.max(1, Math.min(max, Math.trunc(n) || 1));

  const confirm = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await onConfirm(tickets);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Booking failed");
      setSubmitting(false);
    }
  };

  return (
    <Modal title="Book tickets" onClose={onClose}>
      <div className="space-y-5">
        <div className="rounded-2xl bg-paper-dim p-4">
          <p className="font-display text-lg font-bold">{event.name}</p>
          <p className="text-sm text-ink-soft">
            {formatDateTime(event.startsAt)} · {event.venue}
          </p>
        </div>

        <div>
          <label htmlFor="ticket-count" className="label">
            Number of tickets
          </label>
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="btn-ghost size-11 p-0 text-xl"
              aria-label="Remove a ticket"
              disabled={tickets <= 1}
              onClick={() => setTickets((t) => clamp(t - 1))}
            >
              −
            </button>
            <input
              id="ticket-count"
              type="number"
              inputMode="numeric"
              min={1}
              max={max}
              value={tickets}
              onChange={(e) => setTickets(clamp(Number(e.target.value)))}
              className="input w-20 text-center font-display text-xl font-bold"
            />
            <button
              type="button"
              className="btn-ghost size-11 p-0 text-xl"
              aria-label="Add a ticket"
              disabled={tickets >= max}
              onClick={() => setTickets((t) => clamp(t + 1))}
            >
              +
            </button>
            <span className="text-xs text-ink-soft">max {max} per booking</span>
          </div>
        </div>

        <div className="flex items-baseline justify-between border-t border-dashed border-line pt-4">
          <span className="text-sm text-ink-soft">
            {tickets} × {formatPrice(event.price)}
          </span>
          <span data-testid="booking-total" className="font-display text-3xl font-extrabold">
            {formatPrice(event.price * tickets)}
          </span>
        </div>

        {error && (
          <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Not now
          </button>
          <button type="button" className="btn-primary" onClick={confirm} disabled={submitting}>
            {submitting ? "Booking…" : "Confirm booking"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
