import { useState } from "react";
import { EVENT_CATEGORIES, type EventFilters } from "../api/types";
import { CATEGORY_STYLES } from "./CategoryBadge";

interface FilterBarProps {
  filters: EventFilters;
  onChange: (filters: EventFilters) => void;
}

const isAdvancedActive = (f: EventFilters) => Boolean(f.from || f.to || f.minPrice || f.maxPrice);

/** Search box + category chips, with date and price ranges tucked behind "More filters". */
export function FilterBar({ filters, onChange }: FilterBarProps) {
  const [showMore, setShowMore] = useState(isAdvancedActive(filters));
  const set = (patch: Partial<EventFilters>) => onChange({ ...filters, ...patch });
  const hasAny = Object.values(filters).some(Boolean);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Search events</span>
          <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-lg" aria-hidden>
            🔎
          </span>
          <input
            type="search"
            className="input rounded-full py-3.5 pl-12 text-base shadow-sm"
            placeholder="Search by event, venue or code…"
            value={filters.q ?? ""}
            onChange={(e) => set({ q: e.target.value })}
          />
        </label>
        <div className="flex gap-2">
          <button
            type="button"
            className={`btn-ghost flex-1 py-3 sm:flex-none ${showMore ? "border-ink" : ""}`}
            aria-expanded={showMore}
            onClick={() => setShowMore((s) => !s)}
          >
            ⚙️ More filters{isAdvancedActive(filters) && <span className="size-2 rounded-full bg-coral" />}
          </button>
          {hasAny && (
            <button type="button" className="btn-ghost py-3" onClick={() => onChange({})}>
              Clear
            </button>
          )}
        </div>
      </div>

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Filter by category">
        <Chip active={!filters.category} onClick={() => set({ category: "" })}>
          All
        </Chip>
        {EVENT_CATEGORIES.map((category) => (
          <Chip key={category} active={filters.category === category} onClick={() => set({ category: filters.category === category ? "" : category })}>
            {CATEGORY_STYLES[category].emoji} {CATEGORY_STYLES[category].label}
          </Chip>
        ))}
      </div>

      {showMore && (
        <div className="card grid animate-slide-up gap-4 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="filter-from" className="label">From date</label>
            <input id="filter-from" type="date" className="input" value={filters.from ?? ""} onChange={(e) => set({ from: e.target.value })} />
          </div>
          <div>
            <label htmlFor="filter-to" className="label">To date</label>
            <input id="filter-to" type="date" className="input" value={filters.to?.slice(0, 10) ?? ""} min={filters.from} onChange={(e) => set({ to: e.target.value ? `${e.target.value}T23:59` : "" })} />
          </div>
          <div>
            <label htmlFor="filter-min" className="label">Min price (£)</label>
            <input id="filter-min" type="number" min={0} className="input" value={filters.minPrice ?? ""} onChange={(e) => set({ minPrice: e.target.value })} />
          </div>
          <div>
            <label htmlFor="filter-max" className="label">Max price (£)</label>
            <input id="filter-max" type="number" min={0} className="input" value={filters.maxPrice ?? ""} onChange={(e) => set({ maxPrice: e.target.value })} />
          </div>
        </div>
      )}
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold whitespace-nowrap transition ${active ? "border-ink bg-ink text-paper" : "border-line bg-white text-ink-soft hover:border-ink/30 hover:text-ink"}`}
    >
      {children}
    </button>
  );
}
