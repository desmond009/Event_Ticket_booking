import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { makeBooking } from "../test/fixtures";
import { BookingCard } from "./BookingCard";

describe("BookingCard", () => {
  it("shows tickets, total and status", () => {
    render(<BookingCard booking={makeBooking()} onCancel={vi.fn()} />);

    expect(screen.getByText("Sufi Nights")).toBeInTheDocument();
    expect(screen.getByText(/2 tickets/i)).toBeInTheDocument();
    expect(screen.getByText("₹2,998")).toBeInTheDocument();
    expect(screen.getByText(/confirmed/i)).toBeInTheDocument();
  });

  it("offers Cancel only when the booking can still be cancelled", async () => {
    const onCancel = vi.fn();
    const booking = makeBooking();
    render(<BookingCard booking={booking} onCancel={onCancel} />);

    await userEvent.click(screen.getByRole("button", { name: /cancel booking/i }));

    expect(onCancel).toHaveBeenCalledWith(booking);
  });

  it.each([
    ["cancelled", makeBooking({ status: "cancelled", canCancel: false, cancelledAt: "2030-01-02T00:00:00.000Z" })],
    ["past", makeBooking({ canCancel: false })],
  ])("hides Cancel for %s bookings", (_label, booking) => {
    render(<BookingCard booking={booking} onCancel={vi.fn()} />);

    expect(screen.queryByRole("button", { name: /cancel booking/i })).not.toBeInTheDocument();
  });
});
