import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-full px-3.5 py-2 text-sm font-semibold transition ${isActive ? "bg-ink text-paper" : "text-ink-soft hover:bg-paper-dim hover:text-ink"}`;

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-paper/85 backdrop-blur-md">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <NavLink to="/" className="flex items-center gap-2 font-display text-xl font-extrabold">
          <img src="/favicon.svg" alt="" className="size-8" />
          Ticket<span className="-ml-2 text-coral">Stub</span>
        </NavLink>

        <div className="order-3 flex w-full gap-1 overflow-x-auto sm:order-none sm:w-auto">
          <NavLink to="/" end className={linkClass}>
            Events
          </NavLink>
          <NavLink to="/bookings" className={linkClass}>
            My bookings
          </NavLink>
          {user?.role === "admin" && (
            <NavLink to="/admin" className={linkClass}>
              Admin
            </NavLink>
          )}
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-sm leading-tight font-semibold">{user?.name}</p>
            <p className="text-xs leading-tight text-ink-soft">{user?.role === "admin" ? "Administrator" : user?.email}</p>
          </div>
          <span className="grid size-9 place-items-center rounded-full bg-coral font-display font-bold text-white" aria-hidden>
            {user?.name.charAt(0).toUpperCase()}
          </span>
          <button
            type="button"
            className="btn-ghost px-3.5 py-2"
            onClick={() => {
              logout();
              navigate("/login");
            }}
          >
            Log out
          </button>
        </div>
      </nav>
    </header>
  );
}
