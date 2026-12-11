import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { makeEvent } from "../test/fixtures";
import { BookingDialog } from "./BookingDialog";

describe("BookingDialog", () => {
  it("starts at one ticket and shows the running total", async () => {
    render(<BookingDialog event={makeEvent({ price: 45 })} onConfirm={vi.fn()} onClose={vi.fn()} />);

    expect(screen.getByLabelText(/number of tickets/i)).toHaveValue(1);
    expect(screen.getByTestId("booking-total")).toHaveTextContent("£45.00");

    await userEvent.click(screen.getByRole("button", { name: /add a ticket/i }));

    expect(screen.getByLabelText(/number of tickets/i)).toHaveValue(2);
    expect(screen.getByTestId("booking-total")).toHaveTextContent("£90.00");
  });

  it("does not let the user go below 1 or above the seats available", async () => {
    render(<BookingDialog event={makeEvent({ seatsAvailable: 2 })} onConfirm={vi.fn()} onClose={vi.fn()} />);
    const add = screen.getByRole("button", { name: /add a ticket/i });
    const remove = screen.getByRole("button", { name: /remove a ticket/i });

    expect(remove).toBeDisabled();
    await userEvent.click(add);
    expect(add).toBeDisabled();
    expect(screen.getByLabelText(/number of tickets/i)).toHaveValue(2);
  });

  it("confirms the chosen number of tickets", async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    render(<BookingDialog event={makeEvent()} onConfirm={onConfirm} onClose={vi.fn()} />);

    await userEvent.click(screen.getByRole("button", { name: /add a ticket/i }));
    await userEvent.click(screen.getByRole("button", { name: /add a ticket/i }));
    await userEvent.click(screen.getByRole("button", { name: /confirm booking/i }));

    expect(onConfirm).toHaveBeenCalledWith(3);
  });

  it("shows the server's error message if booking fails", async () => {
    const onConfirm = vi.fn().mockRejectedValue(new Error("Only 1 seat(s) available"));
    render(<BookingDialog event={makeEvent()} onConfirm={onConfirm} onClose={vi.fn()} />);

    await userEvent.click(screen.getByRole("button", { name: /confirm booking/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Only 1 seat(s) available");
  });
});
