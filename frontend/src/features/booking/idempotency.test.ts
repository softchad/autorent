import { describe, expect, it } from "vitest";
import { generateIdempotencyKey, isValidIdempotencyKey } from "./idempotency";

describe("idempotencijos raktas", () => {
  it("sukuria serveriui tinkamą 36 simbolių raktą", () => {
    const key = generateIdempotencyKey(() => 0, 0x123);
    expect(key).toBe("00000000-0000-4000-0000-000000000123");
    expect(isValidIdempotencyKey(key)).toBe(true);
    expect(generateIdempotencyKey(() => 0.5, 0x123)).not.toBe(key);
    expect(generateIdempotencyKey(() => 0, 0x124)).not.toBe(key);
  });

  it.each(["a".repeat(16), "A-0".repeat(21) + "z"])("priima ribinio ilgio raktą %s", (key) => {
    expect(isValidIdempotencyKey(key)).toBe(true);
  });

  it.each(["a".repeat(15), "a".repeat(65), "abcd_123456789012", "abcd 123456789012"])(
    "atmeta netinkamą raktą %s",
    (key) => expect(isValidIdempotencyKey(key)).toBe(false),
  );
});
