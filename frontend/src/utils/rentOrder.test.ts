import { expect, it } from "vitest";
import { rentOrderFrom } from "./rentOrder";

it("marks the issued car as an ongoing rental", () => {
  const order = rentOrderFrom({
    rezervacijos_id: 1, kliento_id: 2, automobilio_id: 3,
    rezervacijos_pradzia: "2026-12-15", rezervacijos_pabaiga: "2026-12-18",
  }, { vietos_id: 4 }, 5);
  expect(order.uzsakymo_busena).toBe("vykdoma");
});
