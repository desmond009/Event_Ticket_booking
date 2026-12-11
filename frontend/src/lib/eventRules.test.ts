import { makeEvent } from "../test/fixtures";
import { bookingAvailability, formatPrice, maxTicketsPerBooking } from "./eventRules";

describe("bookingAvailability", () => {
  const now = new Date("2030-01-01T10:00:00.000Z");

  it("is bookable when seats remain and the event is in the future", () => {
    expect(bookingAvailability(makeEvent(), now)).toEqual({ canBook: true, reason: null });
  });

  it("is not bookable when sold out", () => {
    expect(bookingAvailability(makeEvent({ seatsAvailable: 0 }), now)).toEqual({
      canBook: false,
      reason: "sold-out",
    });
  });

  it("is not bookable once the event has started (including the exact start time)", () => {
    const event = makeEvent({ startsAt: now.toISOString() });

    expect(bookingAvailability(event, now)).toEqual({ canBook: false, reason: "started" });
  });

  it("reports 'started' over 'sold-out' when both apply", () => {
    const event = makeEvent({ startsAt: "2029-01-01T00:00:00.000Z", seatsAvailable: 0 });

    expect(bookingAvailability(event, now).reason).toBe("started");
  });
});

describe("maxTicketsPerBooking", () => {
  it("caps the selector at 10 or the seats left, whichever is lower", () => {
    expect(maxTicketsPerBooking(makeEvent({ seatsAvailable: 500 }))).toBe(10);
    expect(maxTicketsPerBooking(makeEvent({ seatsAvailable: 3 }))).toBe(3);
  });
});

describe("formatPrice", () => {
  it("formats amounts in rupees, dropping paise for whole amounts", () => {
    expect(formatPrice(499)).toBe("₹499");
    expect(formatPrice(1234.5)).toBe("₹1,234.50");
  });

  it("uses Indian digit grouping (lakhs)", () => {
    expect(formatPrice(150000)).toBe("₹1,50,000");
  });

  it("shows zero as Free", () => {
    expect(formatPrice(0)).toBe("Free");
  });
});
