import { describe, expect, it } from "vitest";
import {
  branchRows,
  dateRangeLabel,
  durationLabel,
  euro,
  issueRows,
  lateLabel,
  lateMinutes,
  longDateLabel,
  monthRevenue,
  nearlyFull,
  nextDays,
  returnRows,
  serverTimeToUtcMs,
  shortDayLabel,
  vilniusNow,
  waitingTone,
} from "./today";

const utc = (iso: string) => Date.parse(iso);

describe("Vilniaus laikas", () => {
  it("data ir laikas nepriklauso nuo naršyklės juostos", () => {
    // Žiema UTC+2: 23:30 UTC jau kita diena Vilniuje.
    expect(vilniusNow(utc("2026-12-05T23:30:00Z"))).toEqual({ date: "2026-12-06", time: "01:30" });
    // Vasara UTC+3.
    expect(vilniusNow(utc("2026-07-01T07:05:00Z"))).toEqual({ date: "2026-07-01", time: "10:05" });
  });

  it("antraštės ir langelių užrašai lietuviški", () => {
    expect(longDateLabel("2026-12-05")).toBe("Šeštadienis, gruodžio 5");
    expect(shortDayLabel("2026-12-07")).toBe("Pr 7");
    expect(dateRangeLabel("2026-12-12", "2026-12-15")).toBe("gruod. 12–15");
    expect(dateRangeLabel("2026-12-30", "2027-01-02")).toBe("gruod. 30 – saus. 2");
  });
});

describe("vėluoja N min", () => {
  it("skaičiuoja nuo 10:00 Vilniaus laiku žiemą ir vasarą", () => {
    expect(lateMinutes("2026-12-05", utc("2026-12-05T08:42:00Z"))).toBe(42);
    expect(lateMinutes("2026-07-01", utc("2026-07-01T07:42:00Z"))).toBe(42);
  });

  it("iki termino ir lygiai 10:00 – nevėluoja", () => {
    expect(lateMinutes("2026-12-05", utc("2026-12-05T07:59:00Z"))).toBe(0);
    expect(lateMinutes("2026-12-05", utc("2026-12-05T08:00:00Z"))).toBe(0);
  });

  it("vėlavimas iš ankstesnių dienų skaičiuojamas dienomis", () => {
    const minutes = lateMinutes("2026-12-03", utc("2026-12-05T08:00:00Z"));
    expect(minutes).toBe(2 * 24 * 60);
    expect(durationLabel(minutes)).toBe("2 d.");
    expect(durationLabel(42)).toBe("42 min");
    expect(durationLabel(5 * 60 + 10)).toBe("5 val.");
  });

  it("serverio laikas be juostos – Vilniaus laikas", () => {
    expect(serverTimeToUtcMs("2026-12-05T19:15:51")).toBe(utc("2026-12-05T17:15:51Z"));
    expect(serverTimeToUtcMs("2026-07-01T10:00:00")).toBe(utc("2026-07-01T07:00:00Z"));
    expect(serverTimeToUtcMs("2026-12-05T19:15:51Z")).toBe(utc("2026-12-05T19:15:51Z"));
    expect(serverTimeToUtcMs("2026-12-05T19:15:51.123456+00:00")).toBe(utc("2026-12-05T19:15:51.123Z"));
  });

  it("pokalbio laukimas: iki paros warn, nuo paros bad", () => {
    const now = utc("2026-12-05T12:00:00Z");
    expect(waitingTone("2026-12-05T07:00:00Z", now)).toEqual({ minutes: 300, tone: "warn" });
    expect(waitingTone("2026-12-05T09:00:00", now)).toEqual({ minutes: 300, tone: "warn" });
    expect(waitingTone("2026-12-04T12:00:00Z", now).tone).toBe("bad");
  });
});

describe("šiandienos sąrašai", () => {
  const res = (id: number, start: string, etapas: string, hour: number | null = null) =>
    ({ rezervacijos_id: id, automobilio_id: id, etapas, rezervacijos_pradzia: start, paemimo_valanda: hour });
  const ord = (id: number, busena: string, to: string, from = "2026-12-01") =>
    ({ uzsakymo_id: id, automobilio_id: id, uzsakymo_busena: busena, nuomos_data: from, grazinimo_data: to, grazinimo_vietos_id: 1 });
  const now = utc("2026-12-05T08:42:00Z"); // 10:42 Vilniuje

  it("išdavimai: tik šiandienos, pagal valandą, be nepatvirtintų", () => {
    const rows = issueRows(
      [
        res(1, "2026-12-05", "nuomos_laikas", 16),
        res(2, "2026-12-05", "isnuomota", 9),
        res(3, "2026-12-05", "nuomos_laikas"),
        res(4, "2026-12-05", "nepatvirtinta_laiku", 12),
        res(5, "2026-12-06", "patvirtinta", 12),
        res(6, "2026-12-05", "patvirtinta", 14),
      ],
      "2026-12-05",
    );
    expect(rows.map((r) => r.rezervacijos_id)).toEqual([2, 3, 6, 1]);
  });

  it("grąžinimai: vėluojantys viršuje, grąžinti apačioje, ateities ir laukiami – ne", () => {
    const rows = returnRows(
      [
        ord(1, "užbaigta", "2026-12-05"),
        ord(2, "vykdoma", "2026-12-05"),
        ord(3, "vykdoma", "2026-12-03"),
        ord(4, "vykdoma", "2026-12-06"),
        ord(5, "laukiama", "2026-12-05"),
        ord(6, "užbaigta", "2026-12-04"),
      ],
      "2026-12-05",
      now,
    );
    expect(rows.map((r) => [r.order.uzsakymo_id, r.late, r.returned])).toEqual([
      [3, 2 * 24 * 60 + 42, false],
      [2, 42, false],
      [1, 0, true],
    ]);
  });

  it("prieš 10:00 šiandienos grąžinimas dar nevėluoja", () => {
    expect(returnRows([ord(2, "patvirtinta", "2026-12-05")], "2026-12-05", utc("2026-12-05T07:30:00Z"))[0].late).toBe(0);
  });

  it("vėlavimo žyma iki paros – su minutėmis", () => {
    expect(lateLabel(42)).toBe("42 min");
    expect(lateLabel(119)).toBe("1 val. 59 min");
    expect(lateLabel(120)).toBe("2 val.");
    expect(lateLabel(2 * 24 * 60 + 42)).toBe("2 d.");
  });
});

describe("7 dienų langeliai", () => {
  it("dienos nuo šiandien per mėnesio ir metų ribą", () => {
    expect(nextDays("2026-12-29", 7)).toEqual(["2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03", "2027-01-04"]);
  });

  it("dienos per vasaros laiko pakeitimą nepraleidžiamos", () => {
    expect(nextDays("2026-03-28", 3)).toEqual(["2026-03-28", "2026-03-29", "2026-03-30"]);
  });

  it("„šiandien“ – Vilniaus diena, ne UTC", () => {
    expect(nextDays(vilniusNow(utc("2026-12-05T22:30:00Z")).date, 1)).toEqual(["2026-12-06"]);
  });

  it("beveik pilna, kai laisvų ≤ 10 %", () => {
    expect(nearlyFull(7, 70)).toBe(true);
    expect(nearlyFull(8, 70)).toBe(false);
    expect(nearlyFull(0, 0)).toBe(false);
  });
});

describe("monthRevenue", () => {
  const orders = [
    { uzsakymo_id: 1, automobilio_id: 1, uzsakymo_busena: "užbaigta", nuomos_data: "2026-12-01", grazinimo_data: "2026-12-04" },
    { uzsakymo_id: 2, automobilio_id: 2, uzsakymo_busena: "užbaigta", nuomos_data: "2026-12-05", grazinimo_data: "2026-12-05" },
  ];

  it("lygina su tuo pačiu praėjusio mėnesio laikotarpiu", () => {
    const revenue = monthRevenue(
      [
        { order_id: 1, total: 300, invoice_date: "2026-12-02" },
        { order_id: 2, total: 100, invoice_date: "2026-12-05" },
        { order_id: 9, total: 200, invoice_date: "2026-11-05" },
        { order_id: 9, total: 999, invoice_date: "2026-11-06" },
      ],
      orders,
      "2026-12-05",
    );
    expect(revenue).toMatchObject({ month: "gruodis", sum: 400, previousSum: 200, changePercent: 100, today: 100, averageRental: 200, averageDays: 2 });
    expect(revenue.previousLabel).toBe("Lapkritį iki 5 d.");
  });

  it("trumpesnis praėjęs mėnuo – iki jo galo; be pajamų – be procentų", () => {
    const revenue = monthRevenue([{ order_id: 1, total: 50, invoice_date: "2026-02-28" }], orders, "2026-03-31");
    expect(revenue).toMatchObject({ sum: 0, previousSum: 50, changePercent: -100, averageRental: null, averageDays: null });
    expect(revenue.previousLabel).toBe("Vasarį iki 28 d.");
    expect(monthRevenue([], orders, "2026-01-10")).toMatchObject({ previousLabel: "Gruodį iki 10 d.", changePercent: null });
  });

  it("suma su nelaužomais tarpais", () => {
    expect(euro(18420)).toBe("18 420 €");
    expect(euro(186.4)).toBe("186 €");
  });
});

describe("branchRows", () => {
  it("tie patys šiandienos išdavimai ir grąžinimai kaip valdikliuose, pagal miestą", () => {
    const now = utc("2026-12-05T09:00:00Z");
    const rows = branchRows(
      [
        { automobilio_id: 1, automobilio_statusas: "laisvas", lokacija: { miestas: "Vilnius" } },
        { automobilio_id: 2, automobilio_statusas: "laisvas", lokacija: { miestas: "Vilnius" } },
        { automobilio_id: 3, automobilio_statusas: "servise", lokacija: { miestas: "Kaunas" } },
        { automobilio_id: 8, automobilio_statusas: "isnuomotas", lokacija: { miestas: "Kaunas" } },
      ],
      [
        { rezervacijos_id: 1, automobilio_id: 8, etapas: "isnuomota", rezervacijos_pradzia: "2026-12-05", paemimo_valanda: 12 },
        { rezervacijos_id: 2, automobilio_id: 1, etapas: "nuomos_laikas", rezervacijos_pradzia: "2026-12-05", paemimo_valanda: null },
        { rezervacijos_id: 3, automobilio_id: 2, etapas: "laukia_patvirtinimo", rezervacijos_pradzia: "2026-12-05", paemimo_valanda: null },
      ],
      [
        { uzsakymo_id: 1, automobilio_id: 5, uzsakymo_busena: "užbaigta", nuomos_data: "2026-12-01", grazinimo_data: "2026-12-05", grazinimo_vietos_id: 3 },
        { uzsakymo_id: 2, automobilio_id: 6, uzsakymo_busena: "vykdoma", nuomos_data: "2026-12-01", grazinimo_data: "2026-12-05", grazinimo_vietos_id: 2 },
        { uzsakymo_id: 3, automobilio_id: 7, uzsakymo_busena: "vykdoma", nuomos_data: "2026-11-20", grazinimo_data: "2026-11-25", grazinimo_vietos_id: 2 },
        { uzsakymo_id: 4, automobilio_id: 9, uzsakymo_busena: "laukiama", nuomos_data: "2026-12-05", grazinimo_data: "2026-12-05", grazinimo_vietos_id: 1 },
      ],
      [
        { vietos_id: 1, miestas: "Vilnius" },
        { vietos_id: 3, miestas: "Vilnius" },
        { vietos_id: 2, miestas: "Kaunas" },
      ],
      "2026-12-05",
      now,
    );
    expect(rows).toEqual([
      { city: "Vilnius", free: 2, issuing: 1, returning: 1, late: 0 },
      { city: "Kaunas", free: 0, issuing: 1, returning: 1, late: 2 },
    ]);
  });
});
