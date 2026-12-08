import { describe, expect, it } from "vitest";
import { confirmationAttempt, confirmationParams } from "./confirmation";
import { confirmErrorKind } from "./confirmErrors";
import { BookingApiError } from "@/api/booking";

describe("patvirtinimo nuoroda", () => {
  it("atkuria pasirinkimus ir naudoja serverio laikymo datas", () => {
    const params = new URLSearchParams("laikymas=7&valanda=16&paslaugos=kedute,apsauga&location=Vilnius");
    expect(confirmationParams(4, params, { from: "2026-12-10", to: "2026-12-12" })).toEqual({
      holdId: 7, location: "Vilnius",
      draft: { carId: 4, from: "2026-12-10", to: "2026-12-12", pickupHour: 16, extras: ["kedute", "apsauga"] },
    });
  });

  it("atmeta pakartotą laikymo ID ir dviprasmišką valandą", () => {
    const params = new URLSearchParams("laikymas=7&laikymas=8&valanda=16&valanda=17");
    expect(confirmationParams(4, params, { from: "2026-12-10", to: "2026-12-12" })).toMatchObject({
      holdId: null, draft: null,
    });
  });
});

describe("patvirtinimo raktas", () => {
  const input = { holdId: 7, extras: ["a", "b"], pickupHour: 16, termsVersion: "1", expectedTotal: 80 };
  const first = confirmationAttempt(input);

  it("tam pačiam prašymui po pakartojimo išlaiko raktą", () => {
    expect(confirmationAttempt({ ...input, extras: ["b", "a"] }, first).idempotencyKey).toBe(first.idempotencyKey);
  });

  it.each([{ pickupHour: 17 }, { termsVersion: "2" }, { expectedTotal: 81 }, { extras: ["b"] }, { holdId: 8 }])(
    "pakeitus prašymą %j sukuria naują raktą", (changes) => {
      expect(confirmationAttempt({ ...input, ...changes }, first).idempotencyKey).not.toBe(first.idempotencyKey);
    },
  );
});

describe("patvirtinimo klaidos", () => {
  it.each([
    [409, "Kaina buvo atnaujinta.", "conflict"],
    [409, "Nuomos sąlygos pasikeitė.", "conflict"],
    [409, "Ši rezervacija jau patvirtinta.", "conflict"],
    [422, "Netinkamas prašymas.", "rejected"],
    [410, "Laikymo laikas baigėsi.", "expired"],
    [429, "Per daug laikymų.", "limited"],
    [500, "Serverio klaida.", "uncertain"],
  ])("atpažįsta %i %s", (status, message, kind) => {
    expect(confirmErrorKind(new BookingApiError("http", message, status))).toBe(kind);
  });

  it("nutrūkus ryšiui palieka rezultatą neaiškų", () => {
    expect(confirmErrorKind(new BookingApiError("network", "Ryšio klaida"))).toBe("uncertain");
  });
});