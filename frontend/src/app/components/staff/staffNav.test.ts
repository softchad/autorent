import { describe, expect, it } from "vitest";
import { activeModuleId, modulePages, staffNav, visibleNav } from "./staffNav";

const hrefs = (pareigos: string | undefined) => visibleNav(pareigos).flatMap(modulePages).map((page) => page.href);

describe("visibleNav", () => {
  it("rodo pagalbą tik turintiems teisę", () => {
    expect(hrefs("Administratorius")).toContain("/support");
    expect(hrefs("Vadybininkas")).toContain("/support");
    expect(hrefs("Klientų aptarnavimas")).toContain("/support");
    expect(hrefs("Mechanikas")).not.toContain("/support");
    expect(hrefs(undefined)).not.toContain("/support");
  });

  it("išmeta modulį, kuriame neliko puslapių", () => {
    expect(visibleNav("Mechanikas").map((module) => module.id)).not.toContain("support");
  });

  it("kitus buvusio šoninio meniu puslapius rodo visiems", () => {
    for (const href of ["/dashboard", "/fleet", "/clients", "/reservations", "/orders", "/invoices", "/employees"]) {
      expect(hrefs("Mechanikas")).toContain(href);
    }
  });

  it("nekeičia pradinės konfigūracijos", () => {
    visibleNav("Mechanikas");
    expect(staffNav.find((module) => module.id === "support")?.sections[0].pages).toHaveLength(1);
  });
});

describe("activeModuleId", () => {
  it("randa modulį pagal puslapį", () => {
    expect(activeModuleId("/dashboard")).toBe("today");
    expect(activeModuleId("/orders")).toBe("reservations");
    expect(activeModuleId("/reservations")).toBe("reservations");
    expect(activeModuleId("/invoices")).toBe("finance");
  });

  it("atpažįsta gilesnį kelią, bet ne panašų pavadinimą", () => {
    expect(activeModuleId("/fleet/12")).toBe("fleet");
    expect(activeModuleId("/fleetx")).toBeNull();
  });

  it("profiliui modulio nėra", () => {
    expect(activeModuleId("/profile")).toBeNull();
  });
});
