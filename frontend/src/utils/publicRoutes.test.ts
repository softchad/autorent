import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isStaffPath, STAFF_ROUTES } from "./publicRoutes";

describe("darbuotojų portalo keliai", () => {
  // Pamirštas naujas puslapis liktų be prisijungimo patikros.
  it("apima visus app/(staff) puslapius", () => {
    const pages = readdirSync(new URL("../app/(staff)", import.meta.url), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => `/${entry.name}`);
    expect([...STAFF_ROUTES].sort()).toEqual(pages.sort());
  });

  it("neapima viešų ir neegzistuojančių adresų", () => {
    expect(isStaffPath("/orders/5")).toBe(true);
    for (const path of ["/", "/login", "/oauth", "/automobiliai/25", "/paskyra", "/nera-tokio", "/ordersx"]) {
      expect(isStaffPath(path)).toBe(false);
    }
  });
});
