import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { makeEvent } from "../test/fixtures";
import { EventCard } from "./EventCard";

const now = new Date("2030-01-01T10:00:00.000Z");

describe("EventCard", () => {
  it("shows the key event details", () => {
    render(<EventCard event={makeEvent()} now={now} onBook={() => {}} />);

    expect(screen.getByRole("heading", { name: "Sufi Nights" })).toBeInTheDocument();
    expect(screen.getByText("Purana Qila, New Delhi")).toBeInTheDocument();
    expect(screen.getByText("₹1,499")).toBeInTheDocument();
    expect(screen.getByText(/120 seats left/i)).toBeInTheDocument();
    expect(screen.getByText(/concert/i)).toBeInTheDocument();
  });

  it("calls onBook with the event when Book is clicked", async () => {
    const onBook = vi.fn();
    const event = makeEvent();
    render(<EventCard event={event} now={now} onBook={onBook} />);

    await userEvent.click(screen.getByRole("button", { name: /book/i }));

    expect(onBook).toHaveBeenCalledWith(event);
  });

  it("disables the Book button when the event is sold out", () => {
    render(<EventCard event={makeEvent({ seatsAvailable: 0 })} now={now} onBook={() => {}} />);

    expect(screen.getByRole("button", { name: /sold out/i })).toBeDisabled();
  });

  it("disables the Book button when the event has already started", () => {
    render(
      <EventCard event={makeEvent({ startsAt: "2029-12-31T20:00:00.000Z" })} now={now} onBook={() => {}} />,
    );

    expect(screen.getByRole("button", { name: /started/i })).toBeDisabled();
  });

  it("flags events that are almost sold out", () => {
    render(<EventCard event={makeEvent({ seatsAvailable: 3 })} now={now} onBook={() => {}} />);

    expect(screen.getByText(/only 3 left/i)).toBeInTheDocument();
  });
});
