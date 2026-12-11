import type { ReactNode } from "react";
import { Link } from "react-router-dom";

/** Split-screen layout shared by the login and register pages. */
export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: ReactNode; children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-ink p-12 text-paper lg:flex lg:flex-col lg:justify-between">
        <Link to="/" className="font-display text-2xl font-extrabold">
          Ticket<span className="text-coral">Stub</span>
        </Link>
        <div className="relative z-10 max-w-md">
          <p className="font-display text-5xl leading-[1.05] font-extrabold">
            Your next favourite night out is <span className="text-coral">one stub away.</span>
          </p>
          <p className="mt-4 text-paper/70">Concerts, conferences, cricket and theatre across India, booked in seconds.</p>
        </div>
        <div className="flex gap-3 text-xs text-paper/60">
          <span>🎸 Concerts</span>
          <span>🎤 Conferences</span>
          <span>🏏 Sports</span>
          <span>🎭 Theatre</span>
        </div>
        {/* Decorative floating tickets */}
        <div aria-hidden className="absolute -right-16 top-24 h-40 w-80 rotate-12 rounded-3xl bg-coral/90" />
        <div aria-hidden className="absolute -right-24 top-72 h-40 w-80 -rotate-6 rounded-3xl bg-sun/80" />
        <div aria-hidden className="absolute right-10 bottom-32 h-32 w-64 rotate-3 rounded-3xl bg-plum/80" />
      </aside>

      <main className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-sm animate-slide-up">
          <Link to="/" className="mb-10 block font-display text-2xl font-extrabold lg:hidden">
            Ticket<span className="text-coral">Stub</span>
          </Link>
          <h1 className="text-4xl font-extrabold">{title}</h1>
          <p className="mt-2 mb-8 text-ink-soft">{subtitle}</p>
          {children}
        </div>
      </main>
    </div>
  );
}
