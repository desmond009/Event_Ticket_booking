import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { eventsApi } from "../api/endpoints";
import type { EventFilters, EventItem } from "../api/types";
import { useAuth } from "../auth/AuthContext";
import { BookingDialog } from "../components/BookingDialog";
import { EmptyState } from "../components/EmptyState";
import { EventCard } from "../components/EventCard";
import { FilterBar } from "../components/FilterBar";
import { Spinner } from "../components/Spinner";
import { useToast } from "../components/Toast";
import { formatPrice } from "../lib/eventRules";
import { errorMessage } from "../lib/errors";
import { validateFilters } from "../lib/filterValidation";
import { pluralise } from "../lib/format";
import { useDebounced } from "../lib/useDebounced";
import { useNow } from "../lib/useNow";

export function EventsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const now = useNow();
  const [filters, setFilters] = useState<EventFilters>({});
  const debouncedFilters = useDebounced(filters);
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [booking, setBooking] = useState<EventItem | null>(null);

  const filterProblem = validateFilters(debouncedFilters);

  const load = useCallback(async () => {
    if (validateFilters(debouncedFilters)) return; // invalid combo: hint shown instead of querying
    try {
      setEvents(await eventsApi.search(debouncedFilters));
      setLoadError(null);
    } catch (err) {
      setLoadError(errorMessage(err));
    }
  }, [debouncedFilters]);

  useEffect(() => {
    load();
  }, [load]);

  const confirmBooking = async (tickets: number) => {
    if (!booking) return;
    let result;
    try {
      result = await eventsApi.book(booking.id, tickets);
    } catch (err) {
      load(); // seats may have changed under us (e.g. someone else booked); refresh the cards
      throw err;
    }
    setBooking(null);
    toast(`Booked ${pluralise(tickets, "ticket")} for ${booking.name} · ${formatPrice(result.totalPrice)}`);
    load();
  };

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-[2rem] bg-ink px-6 py-10 text-paper sm:px-10 sm:py-14">
        <div aria-hidden className="absolute -top-10 -right-10 size-56 rounded-full bg-coral/80 blur-2xl" />
        <div aria-hidden className="absolute -bottom-16 right-40 size-48 rounded-full bg-plum/70 blur-2xl" />
        <div className="relative max-w-2xl">
          <p className="mb-3 font-mono text-xs tracking-widest text-coral uppercase">Namaste {user?.name.split(" ")[0]} 🙏</p>
          <h1 className="text-4xl leading-[1.05] font-extrabold sm:text-6xl">
            Kya plan hai <span className="text-coral">aaj?</span>
          </h1>
          <p className="mt-4 text-paper/70">
            Concerts, cricket, theatre and stand-up from Mumbai to Kolkata. Book your seats in a couple of taps.
          </p>
        </div>
      </section>

      <FilterBar filters={filters} onChange={setFilters} />

      {filterProblem ? (
        <p role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          ⚠️ {filterProblem}
        </p>
      ) : loadError ? (
        <EmptyState emoji="🛰️" title="Couldn't load events">
          {loadError}{" "}
          <button className="font-semibold text-coral underline" onClick={load}>
            Try again
          </button>
        </EmptyState>
      ) : events === null ? (
        <Spinner label="Finding events…" />
      ) : events.length === 0 ? (
        <EmptyState emoji="🎟️" title="No events match your search">
          Try a different keyword or clear some filters.
          {user?.role === "admin" && (
            <>
              {" "}Or{" "}
              <Link to="/admin" className="font-semibold text-coral underline">
                create one
              </Link>
              .
            </>
          )}
        </EmptyState>
      ) : (
        <section aria-label="Events">
          <p className="mb-4 text-sm text-ink-soft">
            {pluralise(events.length, "event")} {Object.values(debouncedFilters).some(Boolean) ? "found" : "coming up"}
          </p>
          <div className="grid gap-5 lg:grid-cols-2">
            {events.map((event) => (
              <EventCard key={event.id} event={event} now={now} onBook={setBooking} />
            ))}
          </div>
        </section>
      )}

      {booking && <BookingDialog event={booking} onConfirm={confirmBooking} onClose={() => setBooking(null)} />}
    </div>
  );
}
