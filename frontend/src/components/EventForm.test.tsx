import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ApiError } from "../api/client";
import { makeEvent } from "../test/fixtures";
import { EventForm } from "./EventForm";

describe("EventForm", () => {
  it("submits a complete, correctly typed payload when creating", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<EventForm onSubmit={onSubmit} onCancel={vi.fn()} />);

    await userEvent.type(screen.getByLabelText(/event code/i), "JAZZ-1");
    await userEvent.type(screen.getByLabelText(/^name/i), "Jazz Night");
    await userEvent.type(screen.getByLabelText(/venue/i), "Blue Note");
    await userEvent.selectOptions(screen.getByLabelText(/category/i), "concert");
    await userEvent.type(screen.getByLabelText(/date & time/i), "2030-05-01T20:00");
    await userEvent.type(screen.getByLabelText(/price \(₹\)/i), "799");
    await userEvent.type(screen.getByLabelText(/seats/i), "80");
    await userEvent.click(screen.getByRole("button", { name: /create event/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      code: "JAZZ-1",
      name: "Jazz Night",
      venue: "Blue Note",
      category: "concert",
      startsAt: new Date("2030-05-01T20:00").toISOString(),
      price: 799,
      seatsAvailable: 80,
      description: "",
    });
  });

  it("prefills an existing event and leaves seats out of updates", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const event = makeEvent();
    render(<EventForm initial={event} onSubmit={onSubmit} onCancel={vi.fn()} />);

    expect(screen.getByLabelText(/^name/i)).toHaveValue("Sufi Nights");
    expect(screen.queryByLabelText(/seats/i)).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /save changes/i }));

    const payload = onSubmit.mock.calls[0][0];
    expect(payload).not.toHaveProperty("seatsAvailable");
    expect(payload).toMatchObject({ name: "Sufi Nights", price: 1499 });
  });

  it("shows field errors returned by the API next to the right field", async () => {
    const onSubmit = vi
      .fn()
      .mockRejectedValue(
        new ApiError(409, "DUPLICATE_EVENT_CODE", "An event with code SUFI-NIGHTS already exists"),
      );
    render(<EventForm initial={makeEvent()} onSubmit={onSubmit} onCancel={vi.fn()} />);

    await userEvent.click(screen.getByRole("button", { name: /save changes/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/already exists/);
  });
});
