import { Link } from "react-router-dom";
import { EmptyState } from "../components/EmptyState";

export function NotFoundPage() {
  return (
    <EmptyState emoji="🧭" title="This page took a wrong turn">
      <Link to="/" className="font-semibold text-coral underline">
        Back to events
      </Link>
    </EmptyState>
  );
}
