import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { bookingsApi } from "../api/endpoints";
import type { Booking } from "../api/types";
import { BookingCard } from "../components/BookingCard";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { EmptyState } from "../components/EmptyState";
import { Spinner } from "../components/Spinner";
import { useToast } from "../components/Toast";
import { formatPrice } from "../lib/eventRules";
import { errorMessage } from "../lib/errors";
import { formatDateTime, pluralise } from "../lib/format";

type Tab = "upcoming" | "past" | "cancelled";

const TABS: { id: Tab; label: string; matches: (b: Booking) => boolean }[] = [
  { id: "upcoming", label: "Upcoming", matches: (b) => b.canCancel },
  { id: "past", label: "Past", matches: (b) => b.status === "confirmed" && !b.canCancel },
  { id: "cancelled", label: "Cancelled", matches: (b) => b.status === "cancelled" },
];

export function MyBookingsPage() {
  const toast = useToast();
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("upcoming");
  const [cancelling, setCancelling] = useState<Booking | null>(null);

  const load = useCallback(async () => {
    try {
      setBookings(await bookingsApi.mine());
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const stats = useMemo(() => {
    const confirmed = (bookings ?? []).filter((b) => b.status === "confirmed");
    return {
      upcoming: (bookings ?? []).filter((b) => b.canCancel).length,
      tickets: confirmed.reduce((sum, b) => sum + b.tickets, 0),
      spent: confirmed.reduce((sum, b) => sum + b.totalPrice, 0),
    };
  }, [bookings]);

  const cancelBooking = async () => {
    if (!cancelling) return;
    await bookingsApi.cancel(cancelling.id);
    toast(`Cancelled your booking for ${cancelling.event.name}`, "info");
    setCancelling(null);
    load();
  };

  if (error) return <EmptyState emoji="🛰️" title="Couldn't load your bookings">{error}</EmptyState>;
  if (!bookings) return <Spinner label="Loading your bookings…" />;

  const visible = bookings.filter(TABS.find((t) => t.id === tab)!.matches);

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-4xl font-extrabold sm:text-5xl">My bookings</h1>
          <p className="mt-1 text-ink-soft">All your tickets in one place.</p>
        </div>
        <dl className="grid grid-cols-3 gap-3 text-center sm:min-w-96">
          <Stat label="Upcoming" value={String(stats.upcoming)} />
          <Stat label="Tickets" value={String(stats.tickets)} />
          <Stat label="Spent" value={formatPrice(stats.spent)} />
        </dl>
      </header>

      <div className="flex gap-2" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${tab === t.id ? "bg-ink text-paper" : "text-ink-soft hover:bg-paper-dim"}`}
          >
            {t.label} <span className="opacity-60">{bookings.filter(t.matches).length}</span>
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <EmptyState emoji={tab === "upcoming" ? "🎟️" : "🗂️"} title={tab === "upcoming" ? "No upcoming bookings" : `No ${tab} bookings`}>
          {tab === "upcoming" && (
            <Link to="/" className="font-semibold text-coral underline">
              Browse events
            </Link>
          )}
        </EmptyState>
      ) : (
        <div className="space-y-4">
          {visible.map((b) => (
            <BookingCard key={b.id} booking={b} onCancel={setCancelling} />
          ))}
        </div>
      )}

      {cancelling && (
        <ConfirmDialog
          title="Cancel this booking?"
          confirmLabel="Yes, cancel booking"
          danger
          body={
            <>
              You'll release {pluralise(cancelling.tickets, "ticket")} for <strong className="text-ink">{cancelling.event.name}</strong> on{" "}
              {formatDateTime(cancelling.event.startsAt)}. This can't be undone.
            </>
          }
          onConfirm={cancelBooking}
          onClose={() => setCancelling(null)}
        />
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card px-3 py-3">
      <dt className="text-[11px] font-semibold tracking-wider text-ink-soft uppercase">{label}</dt>
      <dd className="font-display text-xl font-extrabold sm:text-2xl">{value}</dd>
    </div>
  );
}
