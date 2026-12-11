import type { EventCategory } from "../api/types";

/** One colour per category, reused by cards and badges so categories are recognisable at a glance. */
export const CATEGORY_STYLES: Record<EventCategory, { label: string; emoji: string; stub: string; badge: string }> = {
  concert: { label: "Concert", emoji: "🎸", stub: "bg-coral", badge: "bg-coral/10 text-coral-dark" },
  conference: { label: "Conference", emoji: "🎤", stub: "bg-sky", badge: "bg-sky/10 text-sky" },
  sports: { label: "Sports", emoji: "🏟️", stub: "bg-mint", badge: "bg-mint/10 text-mint" },
  theatre: { label: "Theatre", emoji: "🎭", stub: "bg-plum", badge: "bg-plum/10 text-plum" },
  comedy: { label: "Comedy", emoji: "😂", stub: "bg-sun", badge: "bg-sun/15 text-amber-700" },
  festival: { label: "Festival", emoji: "🎪", stub: "bg-pink-500", badge: "bg-pink-500/10 text-pink-600" },
  other: { label: "Other", emoji: "✨", stub: "bg-ink", badge: "bg-ink/10 text-ink" },
};

export function CategoryBadge({ category }: { category: EventCategory }) {
  const style = CATEGORY_STYLES[category];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${style.badge}`}>
      <span aria-hidden>{style.emoji}</span>
      {style.label}
    </span>
  );
}
