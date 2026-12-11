import { describe, expect, it } from "vitest";
import type { PublicCar } from "@/hooks/usePublicCars";
import { sortCars } from "./sorting";

const cars = [
  { automobilio_id: 8, kaina_parai: 30, metai: 2024, galia_kw: 100, marke: "Honda", modelis: "Civic" },
  { automobilio_id: 2, kaina_parai: 30, metai: 2024, galia_kw: 100, marke: "Honda", modelis: "Civic" },
  { automobilio_id: 5, kaina_parai: 40, metai: 2023, galia_kw: 130, marke: "Audi", modelis: "A4" },
  { automobilio_id: 1, kaina_parai: 90, metai: 2025, galia_kw: 95, marke: "Ford", modelis: "Focus" },
] as PublicCar[];

describe("sortCars", () => {
  it.each([
    ["recommended", [2, 5, 1, 8]],
    ["price_asc", [2, 8, 5, 1]],
    ["price_desc", [1, 5, 2, 8]],
    ["newest", [1, 2, 8, 5]],
    ["power", [5, 2, 8, 1]],
  ] as const)("rikiuoja pagal %s", (order, expected) => {
    expect(sortCars(cars, order).map((car) => car.automobilio_id)).toEqual(expected);
    expect(cars.map((car) => car.automobilio_id)).toEqual([8, 2, 5, 1]);
  });
});
