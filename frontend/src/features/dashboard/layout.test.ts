import { describe, expect, it } from "vitest";
import {
  defaultLayout,
  layoutFromTemplate,
  matchesTemplate,
  moveNextTo,
  moveBy,
  reconcileLayout,
  setSize,
  setVisible,
  shownItems,
  storageKey,
  templateForRole,
} from "./layout";
import { WIDGETS } from "./widgets";

const ids = (items: { id: string }[]) => items.map((item) => item.id);

describe("numatytas išdėstymas", () => {
  it("parenka šabloną pagal pareigas", () => {
    expect(templateForRole("Administratorius")).toBe("vadybininkas");
    expect(templateForRole("Vadybininkas")).toBe("vadybininkas");
    expect(templateForRole("Klientų aptarnavimas")).toBe("aptarnavimas");
    expect(templateForRole("Mechanikas")).toBe("isdavimas");
    expect(templateForRole(undefined)).toBe("isdavimas");
  });

  it("šablono valdikliai pirmi ir matomi, likę – gale paslėpti", () => {
    const layout = layoutFromTemplate("aptarnavimas");
    expect(ids(layout)).toHaveLength(WIDGETS.length);
    expect(ids(shownItems(layout, "Klientų aptarnavimas"))).toEqual(["action", "issue", "return", "availability", "fleet"]);
    expect(layout.slice(5).every((item) => !item.visible)).toBe(true);
  });

  it("raktas priklauso nuo darbuotojo", () => {
    expect(storageKey(7)).toBe("autorent.dashboard.v1.7");
  });
});

describe("reconcileLayout", () => {
  it("ne masyvas – numatytas išdėstymas", () => {
    expect(reconcileLayout(null, "Vadybininkas")).toEqual(defaultLayout("Vadybininkas"));
    expect(reconcileLayout({ id: "issue" }, "Vadybininkas")).toEqual(defaultLayout("Vadybininkas"));
  });

  it("išmeta nežinomus ir pasikartojančius id, pataiso dydį", () => {
    const layout = reconcileLayout(
      [
        { id: "fleet", size: "L", visible: true },
        { id: "senas", size: "M", visible: true },
        { id: "fleet", size: "S", visible: false },
        { id: "issue", size: "L", visible: false },
        "šiukšlė",
      ],
      "Vadybininkas",
    );
    expect(layout[0]).toEqual({ id: "fleet", size: "S", visible: true });
    expect(layout[1]).toEqual({ id: "issue", size: "L", visible: false });
    expect(ids(layout)).not.toContain("senas");
    expect(new Set(ids(layout)).size).toBe(layout.length);
  });

  it("naujus registro valdiklius prideda gale", () => {
    const layout = reconcileLayout([{ id: "branches", size: "M", visible: true }], "Vadybininkas");
    expect(layout[0].id).toBe("branches");
    expect(ids(layout)).toHaveLength(WIDGETS.length);
    expect(layout.find((item) => item.id === "issue")?.visible).toBe(true);
  });
});

describe("teisės", () => {
  it("be teisės pajamų ir kitų ribotų valdiklių nerodo, net jei jie įjungti", () => {
    const layout = setVisible(defaultLayout("Vadybininkas"), "revenue", true);
    expect(ids(shownItems(layout, "Vadybininkas"))).toContain("revenue");
    expect(ids(shownItems(layout, "Svečias"))).not.toContain("revenue");
    expect(ids(shownItems(layout, undefined))).not.toContain("revenue");
  });
});

describe("keitimai", () => {
  const base = layoutFromTemplate("vadybininkas");

  it("dydis keičiamas tik į leidžiamą", () => {
    expect(setSize(base, "fleet", "M").find((i) => i.id === "fleet")?.size).toBe("M");
    expect(setSize(base, "fleet", "L").find((i) => i.id === "fleet")?.size).toBe("S");
  });

  it("tempiant perkelia prieš kitą arba po jo – ir į pačią pabaigą", () => {
    expect(ids(moveNextTo(base, "branches", "issue", "before")).slice(0, 3)).toEqual(["branches", "issue", "return"]);
    expect(ids(moveNextTo(base, "issue", "branches", "after")).at(-1)).toBe("issue");
    expect(ids(moveNextTo(base, "issue", "return", "after")).slice(0, 2)).toEqual(["return", "issue"]);
    expect(moveNextTo(base, "issue", "issue", "after")).toBe(base);
  });

  it("perkelia aukštyn ir žemyn tarp rodomų, kraštuose nieko nedaro", () => {
    expect(ids(moveBy(base, "return", -1, "Vadybininkas")).slice(0, 2)).toEqual(["return", "issue"]);
    expect(moveBy(base, "issue", -1, "Vadybininkas")).toBe(base);
    expect(moveBy(base, "branches", 1, "Vadybininkas")).toBe(base);
  });

  it("perkeliant praleidžia paslėptus", () => {
    const hidden = setVisible(base, "return", false);
    expect(ids(shownItems(moveBy(hidden, "issue", 1, "Vadybininkas"), "Vadybininkas")).slice(0, 2)).toEqual(["action", "issue"]);
  });

  it("atpažįsta, ar išdėstymas sutampa su šablonu", () => {
    expect(matchesTemplate(base, "vadybininkas", "Vadybininkas")).toBe(true);
    expect(matchesTemplate(setSize(base, "issue", "L"), "vadybininkas", "Vadybininkas")).toBe(false);
    expect(matchesTemplate(base, "isdavimas", "Vadybininkas")).toBe(false);
  });
});
