import { validateFilters } from "./filterValidation";

describe("validateFilters", () => {
  it("accepts empty and sensible filters", () => {
    expect(validateFilters({})).toBeNull();
    expect(validateFilters({ minPrice: "100", maxPrice: "2000", from: "2030-01-01", to: "2030-01-31T23:59" })).toBeNull();
    expect(validateFilters({ minPrice: "500", maxPrice: "500" })).toBeNull();
  });

  it("explains an inverted price range", () => {
    expect(validateFilters({ minPrice: "2000", maxPrice: "100" })).toBe(
      "Min price can't be more than max price.",
    );
  });

  it("explains an inverted date range", () => {
    expect(validateFilters({ from: "2030-02-01", to: "2030-01-01T23:59" })).toBe(
      "'From' date can't be after the 'To' date.",
    );
  });

  it("rejects negative prices", () => {
    expect(validateFilters({ minPrice: "-5" })).toBe("Prices can't be negative.");
  });
});
