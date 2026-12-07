import { describe, expect, it } from "vitest";
import type { BookingRulesOut } from "@/store/autorentApi";
import { bookingFromSearch, bookingSearchParams, selectionExpired } from "./bookingSearch";

const rules: BookingRulesOut = {
  siandien: "2026-12-07",
  min_paru: 1,
  max_paru: 30,
  grazinimas_iki_val: 10,
  paemimas_nuo_val: 12,
  paemimas_iki_val: 18,
  siandien_paemimas_nuo_val: 15,
};
const dates = { dateFrom: "2026-12-07", dateTo: "2026-12-10" };

describe("automobilio puslapio pasirinkimas", () => {
  it("atkuria datas, valandą ir paslaugas, o URL išsaugo miestą", () => {
    const draft = { carId: 7, from: dates.dateFrom, to: dates.dateTo, pickupHour: 16, extras: ["apsauga", "kedute"] };
    const params = bookingSearchParams(draft, "Vilnius");

    expect(params.get("location")).toBe("Vilnius");
    expect(bookingFromSearch(7, Object.fromEntries(params), rules)).toEqual({ draft, error: null });
  });

  it("katalogo datoms parenka pirmą galimą paėmimo valandą", () => {
    expect(bookingFromSearch(7, dates, rules).draft?.pickupHour).toBe(15);
  });

  it("po 18 val. atmeta nuomą nuo šiandien, bet priima nuo rytojaus", () => {
    const closed = { ...rules, siandien_paemimas_nuo_val: null };
    expect(bookingFromSearch(7, dates, closed)).toEqual({
      draft: null, error: "Šiandien automobilio paimti nebegalima.",
    });
    expect(bookingFromSearch(7, { ...dates, dateFrom: "2026-12-08" }, closed).draft?.pickupHour).toBe(12);
  });

  it.each([
    { dateFrom: "2026-12-06" },
    { dateFrom: "2026-02-30" },
    { dateTo: "2027-01-08" },
    { dateTo: ["2026-12-09", "2026-12-10"] },
    { dateTo: "" },
    { valanda: "14" },
    { valanda: "19" },
    { paslaugos: "apsauga,apsauga" },
  ])("išvalo netinkamą pasirinkimą %j", (query) => {
    expect(bookingFromSearch(7, { ...dates, ...query }, rules)).toEqual({
      draft: null, error: expect.any(String),
    });
  });

  it("atkuria tik vis dar siūlomas paslaugas ir paaiškina pokytį", () => {
    const restored = bookingFromSearch(7, { ...dates, paslaugos: "apsauga,kedute" }, rules, new Set(["apsauga"]));
    expect(restored.draft?.extras).toEqual(["apsauga"]);
    expect(restored.error).toBe("Kai kurios nuorodoje nurodytos paslaugos nebesiūlomos.");
  });

  it("pasirinkimas nustoja galioti serveriui uždarius paėmimą arba pasikeitus dienai", () => {
    const selection = { from: dates.dateFrom, to: dates.dateTo };
    expect(selectionExpired(selection, rules)).toBe(false);
    expect(selectionExpired(selection, { ...rules, siandien_paemimas_nuo_val: null })).toBe(true);
    expect(selectionExpired(selection, { ...rules, siandien: "2026-12-08" })).toBe(true);
  });

  it("tuščiam pasirinkimui klaidos nerodo ir URL palieka miestą", () => {
    expect(bookingFromSearch(7, {}, rules)).toEqual({ draft: null, error: null });
    expect(bookingSearchParams(null, "Vilnius").toString()).toBe("location=Vilnius");
  });
});
