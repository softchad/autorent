import { expect, it } from "vitest";
import { formatApiError } from "./formatApiError";
import { translateValidationMsg } from "./translateValidationMsg";

it("serverio žinutę rodo be angliško priešdėlio", () => {
  const msg = "Value error, Slaptažodis turi būti bent 8 simbolių ilgio";
  expect(translateValidationMsg(msg)).toBe("Slaptažodis turi būti bent 8 simbolių ilgio");
  expect(formatApiError({ data: { detail: [{ loc: ["body", "naujas_slaptazodis"], msg }] } }))
    .toBe("Naujas slaptažodis: Slaptažodis turi būti bent 8 simbolių ilgio");
});
