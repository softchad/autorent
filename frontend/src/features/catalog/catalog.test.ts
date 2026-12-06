import { describe, expect, it } from "vitest";
import { capitalize, carsLabel, cityLocative, forDaysLabel, freeCarsLabel, groupByLocation, pluralLt, rentalDays, searchDatesLabel } from "./catalog";

describe("daugiskaita", () => {
  it("parenka formą pagal skaičiaus galūnę", () => {
    const form = (n: number) => pluralLt(n, "a", "b", "c");
    expect([1, 21, 101].map(form)).toEqual(["a", "a", "a"]);
    expect([2, 9, 22, 62].map(form)).toEqual(["b", "b", "b", "b"]);
    expect([0, 10, 11, 15, 19, 20, 30, 111].map(form)).toEqual(["c", "c", "c", "c", "c", "c", "c", "c"]);
  });

  it("katalogo užrašai", () => {
    expect(freeCarsLabel(62)).toBe("62 laisvi automobiliai");
    expect(freeCarsLabel(1)).toBe("1 laisvas automobilis");
    expect(freeCarsLabel(12)).toBe("12 laisvų automobilių");
    expect(carsLabel(23)).toBe("23 automobiliai");
    expect(capitalize("šviesiai pilka")).toBe("Šviesiai pilka");
    expect(forDaysLabel(2)).toBe("už 2 paras");
    expect(forDaysLabel(1)).toBe("už 1 parą");
    expect(forDaysLabel(10)).toBe("už 10 parų");
  });
});

describe("datos", () => {
  it("parų skaičius ir paieškos eilutė su paėmimo ir grąžinimo valandomis", () => {
    expect(rentalDays("2026-12-12", "2026-12-14")).toBe(2);
    expect(rentalDays("2026-12-30", "2027-01-02")).toBe(3);
    expect(searchDatesLabel("2026-12-12", "2026-12-14")).toBe("gruod. 12, 12:00 → gruod. 14, 10:00 · kaina už 2 paras");
  });

  it("netinkamos datos – be eilutės ir 0 parų", () => {
    expect(rentalDays("blogai", "2026-12-14")).toBe(0);
    expect(rentalDays("2026-12-14", "2026-12-12")).toBe(0);
    expect(searchDatesLabel("2026-12-14", "2026-12-14")).toBe("");
  });
});

describe("miestai", () => {
  it("vietininkas ir nežinomas miestas", () => {
    expect(cityLocative("Vilnius")).toBe("Vilniuje");
    expect(cityLocative("Šiauliai")).toBe("Šiauliuose");
    expect(cityLocative("Nida")).toBe("Nida");
  });

  it("grupuoja iš eilės einančius tos pačios vietos automobilius", () => {
    const car = (id: number, vieta: number | null) => ({ id, lokacija: vieta === null ? null : { vietos_id: vieta } });
    const groups = groupByLocation([car(1, 1), car(2, 1), car(3, 2), car(4, null)]);
    expect(groups.map((g) => [g.vietosId, g.cars.map((c) => c.id)])).toEqual([
      [1, [1, 2]],
      [2, [3]],
      [null, [4]],
    ]);
  });
});
