import { describe, expect, it } from "vitest";
import { cancellationState, freeUntil } from "./cancellation";
import { makeReservation } from "./testFixture";

describe("atšaukimo peržiūra", () => {
  const preview = { nemokamai: false, mokestis: 14.5, nemokamai_iki: "2026-12-01T10:00:00Z" };

  it("leidžia patvirtinti serverio nurodytą mokestį tik turint veiksmą ir peržiūrą", () => {
    expect(cancellationState(makeReservation({ veiksmai: ["atsaukti"], atsaukimas: preview }))).toEqual({
      kind: "available", preview,
    });
    expect(cancellationState(makeReservation({ veiksmai: [], atsaukimas: preview })).kind).toBe("unavailable");
  });

  it("po 409 atnaujinta būsena gali nukreipti į padalinį", () => {
    expect(cancellationState(makeReservation({ etapas: "patvirtinta", veiksmai: ["rasyti_pagalbai"], atsaukimas: null })).kind).toBe("branch");
    expect(cancellationState(makeReservation({ etapas: "atsaukta", veiksmai: [], atsaukimas: null })).kind).toBe("unavailable");
  });

  it("nemokamo atšaukimo terminą rodo Vilniaus laiku", () => {
    expect(freeUntil(preview.nemokamai_iki)).toContain("12:00");
    expect(freeUntil("")).toBe("–");
  });
});