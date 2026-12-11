import { useCallback, useEffect, useMemo, useState } from "react";
import { eventsApi } from "../api/endpoints";
import type { EventInput, EventItem, EventUpdate } from "../api/types";
import { CategoryBadge } from "../components/CategoryBadge";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { EmptyState } from "../components/EmptyState";
import { EventForm } from "../components/EventForm";
import { Modal } from "../components/Modal";
import { Spinner } from "../components/Spinner";
import { useToast } from "../components/Toast";
import { formatPrice } from "../lib/eventRules";
import { errorMessage } from "../lib/errors";
import { formatDateTime } from "../lib/format";
import { useNow } from "../lib/useNow";

type Dialog =
  | { kind: "create" }
  | { kind: "edit"; event: EventItem }
  | { kind: "seats"; event: EventItem }
  | { kind: "delete"; event: EventItem };

/** Far-past lower bound so admins also see events that have already happened. */
const ALL_TIME = { from: "2000-01-01" };

export function AdminPage() {
  const toast = useToast();
  const now = useNow();
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [dialog, setDialog] = useState<Dialog | null>(null);

  const load = useCallback(async () => {
    try {
      setEvents(await eventsApi.search(ALL_TIME));
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const done = (message: string) => {
    toast(message);
    setDialog(null);
    load();
  };

  const stats = useMemo(() => {
    const list = events ?? [];
    const upcoming = list.filter((e) => new Date(e.startsAt) > now);
    return {
      total: list.length,
      upcoming: upcoming.length,
      soldOut: upcoming.filter((e) => e.seatsAvailable === 0).length,
      seats: upcoming.reduce((sum, e) => sum + e.seatsAvailable, 0),
    };
  }, [events, now]);

  const visible = (events ?? []).filter((e) =>
    [e.name, e.venue, e.code].some((field) => field.toLowerCase().includes(query.trim().toLowerCase())),
  );

  if (error) return <EmptyState emoji="🛰️" title="Couldn't load events">{error}</EmptyState>;
  if (!events) return <Spinner />;

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs tracking-widest text-coral uppercase">Admin console</p>
          <h1 className="text-4xl font-extrabold sm:text-5xl">Manage events</h1>
        </div>
        <button type="button" className="btn-primary py-3" onClick={() => setDialog({ kind: "create" })}>
          ＋ New event
        </button>
      </header>

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ["All events", stats.total],
          ["Upcoming", stats.upcoming],
          ["Sold out", stats.soldOut],
          ["Open seats", stats.seats.toLocaleString("en-GB")],
        ].map(([label, value]) => (
          <div key={label} className="card p-4">
            <dt className="text-xs font-semibold tracking-wider text-ink-soft uppercase">{label}</dt>
            <dd className="font-display text-3xl font-extrabold">{value}</dd>
          </div>
        ))}
      </dl>

      <input type="search" className="input max-w-sm" placeholder="Filter by name, venue or code…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Filter events" />

      {visible.length === 0 ? (
        <EmptyState emoji="🗓️" title="No events yet">Create your first event to get started.</EmptyState>
      ) : (
        <ul className="card divide-y divide-line overflow-hidden">
          {visible.map((event) => {
            const past = new Date(event.startsAt) <= now;
            return (
              <li key={event.id} className={`flex flex-col gap-3 p-4 md:flex-row md:items-center ${past ? "bg-paper-dim/60" : ""}`}>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <CategoryBadge category={event.category} />
                    <span className="font-mono text-[11px] text-ink-soft">#{event.code}</span>
                    {past && <span className="rounded-full bg-ink/10 px-2 py-0.5 text-[11px] font-semibold">Past</span>}
                  </div>
                  <p className="mt-1 truncate font-bold">{event.name}</p>
                  <p className="truncate text-sm text-ink-soft">
                    {formatDateTime(event.startsAt)} · {event.venue}
                  </p>
                </div>
                <div className="flex items-center gap-6 text-sm">
                  <div>
                    <p className="text-xs text-ink-soft">Price</p>
                    <p className="font-semibold">{formatPrice(event.price)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-ink-soft">Seats</p>
                    <p className={`font-semibold ${event.seatsAvailable === 0 ? "text-coral-dark" : ""}`}>
                      {event.seatsAvailable === 0 ? "Sold out" : event.seatsAvailable}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button className="btn-ghost px-3.5 py-2" onClick={() => setDialog({ kind: "seats", event })}>
                    ＋ Seats
                  </button>
                  <button className="btn-ghost px-3.5 py-2" onClick={() => setDialog({ kind: "edit", event })}>
                    Edit
                  </button>
                  <button className="btn-ghost px-3.5 py-2 text-red-700 hover:bg-red-50" onClick={() => setDialog({ kind: "delete", event })}>
                    Delete
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {dialog?.kind === "create" && (
        <Modal title="New event" size="lg" onClose={() => setDialog(null)}>
          <EventForm
            onCancel={() => setDialog(null)}
            onSubmit={async (payload) => {
              const created = await eventsApi.create(payload as EventInput);
              done(`Created ${created.name}`);
            }}
          />
        </Modal>
      )}
      {dialog?.kind === "edit" && (
        <Modal title={`Edit ${dialog.event.name}`} size="lg" onClose={() => setDialog(null)}>
          <EventForm
            initial={dialog.event}
            onCancel={() => setDialog(null)}
            onSubmit={async (payload) => {
              await eventsApi.update(dialog.event.id, payload as EventUpdate);
              done("Event updated");
            }}
          />
        </Modal>
      )}
      {dialog?.kind === "seats" && (
        <AddSeatsDialog
          event={dialog.event}
          onClose={() => setDialog(null)}
          onSubmit={async (seats) => {
            const updated = await eventsApi.addSeats(dialog.event.id, seats);
            done(`Added ${seats} seats. ${updated.seatsAvailable} now available`);
          }}
        />
      )}
      {dialog?.kind === "delete" && (
        <ConfirmDialog
          title="Delete event?"
          danger
          confirmLabel="Delete event"
          body={
            <>
              <strong className="text-ink">{dialog.event.name}</strong> and all of its bookings will be permanently removed.
            </>
          }
          onClose={() => setDialog(null)}
          onConfirm={async () => {
            await eventsApi.remove(dialog.event.id);
            done(`Deleted ${dialog.event.name}`);
          }}
        />
      )}
    </div>
  );
}

function AddSeatsDialog({ event, onSubmit, onClose }: { event: EventItem; onSubmit: (seats: number) => Promise<void>; onClose: () => void }) {
  const [seats, setSeats] = useState("50");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <Modal title="Add seats" onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError(null);
          try {
            await onSubmit(Number(seats));
          } catch (err) {
            setError(errorMessage(err));
            setBusy(false);
          }
        }}
      >
        <p className="text-sm text-ink-soft">
          <strong className="text-ink">{event.name}</strong> currently has {event.seatsAvailable} seats available.
        </p>
        <div>
          <label htmlFor="add-seats" className="label">Seats to add</label>
          <input id="add-seats" type="number" min={1} step={1} className="input" value={seats} onChange={(e) => setSeats(e.target.value)} />
        </div>
        {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={busy}>{busy ? "Adding…" : "Add seats"}</button>
        </div>
      </form>
    </Modal>
  );
}
