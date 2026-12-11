import { useState, type FormEvent } from "react";
import { EVENT_CATEGORIES, type EventInput, type EventItem, type EventUpdate } from "../api/types";
import { errorMessage, fieldErrorsOf } from "../lib/errors";
import { toDateTimeLocal } from "../lib/format";
import { CATEGORY_STYLES } from "./CategoryBadge";
import { FormField } from "./FormField";

interface EventFormProps {
  /** When provided the form edits this event; otherwise it creates a new one. */
  initial?: EventItem;
  onSubmit: (payload: EventInput | EventUpdate) => Promise<void>;
  onCancel: () => void;
}

const emptyForm = {
  code: "",
  name: "",
  venue: "",
  category: "concert",
  startsAt: "",
  price: "",
  seatsAvailable: "",
  description: "",
};

export function EventForm({ initial, onSubmit, onCancel }: EventFormProps) {
  const isEdit = Boolean(initial);
  const [form, setForm] = useState(() =>
    initial
      ? {
          ...initial,
          startsAt: toDateTimeLocal(initial.startsAt),
          price: String(initial.price),
          seatsAvailable: String(initial.seatsAvailable),
        }
      : emptyForm,
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const update =
    (field: keyof typeof emptyForm) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [field]: e.target.value }));

  const buildPayload = (): EventInput | EventUpdate => {
    const base: EventUpdate = {
      code: form.code.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category as EventInput["category"],
      startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : "",
      price: Number(form.price),
      description: form.description.trim(),
    };
    // Seats are only set at creation; afterwards they change through "Add seats".
    return isEdit ? base : ({ ...base, seatsAvailable: Number(form.seatsAvailable) } as EventInput);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setFieldErrors({});
    try {
      await onSubmit(buildPayload());
    } catch (err) {
      setFieldErrors(fieldErrorsOf(err));
      setError(errorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
      <FormField label="Event code" name="code" required placeholder="e.g. JAZZ-2030" value={form.code} onChange={update("code")} error={fieldErrors.code} />
      <div>
        <label htmlFor="category" className="label">
          Category
        </label>
        <select id="category" className="input" value={form.category} onChange={update("category")}>
          {EVENT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_STYLES[c].emoji} {CATEGORY_STYLES[c].label}
            </option>
          ))}
        </select>
      </div>
      <div className="sm:col-span-2">
        <FormField label="Name" name="name" required value={form.name} onChange={update("name")} error={fieldErrors.name} />
      </div>
      <div className="sm:col-span-2">
        <FormField label="Venue" name="venue" required value={form.venue} onChange={update("venue")} error={fieldErrors.venue} />
      </div>
      <FormField label="Date & time" name="startsAt" type="datetime-local" required value={form.startsAt} onChange={update("startsAt")} error={fieldErrors.startsAt} />
      <FormField label="Ticket price (£)" name="price" type="number" min={0} step="0.01" required value={form.price} onChange={update("price")} error={fieldErrors.price} />
      {!isEdit && (
        <FormField label="Seats available" name="seatsAvailable" type="number" min={0} step={1} required value={form.seatsAvailable} onChange={update("seatsAvailable")} error={fieldErrors.seatsAvailable} />
      )}
      <div className="sm:col-span-2">
        <label htmlFor="description" className="label">
          Description <span className="font-normal normal-case">(optional)</span>
        </label>
        <textarea id="description" rows={3} className="input resize-y" value={form.description} onChange={update("description")} />
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 sm:col-span-2">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2 sm:col-span-2">
        <button type="button" className="btn-ghost" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? "Saving…" : isEdit ? "Save changes" : "Create event"}
        </button>
      </div>
    </form>
  );
}
