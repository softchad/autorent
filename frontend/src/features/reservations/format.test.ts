import { describe, expect, it } from "vitest";
import { formatMoney } from "./format";

describe("rezervacijos sumos formatas", () => {
  it.each([
    [1234.5, "1 234,50 €"],
    [1500, "1 500,00 €"],
    [0, "0,00 €"],
    [-1234.5, "−1 234,50 €"],
  ])("formatuoja %s taip pat kaip programėlė", (amount, text) => {
    expect(formatMoney(amount)).toBe(text);
  });
});