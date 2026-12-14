import { describe, expect, it } from "vitest";
import { staffCanCancel } from "./staffActions";

describe("staffCanCancel", () => {
  it.each([
    ["laukia_patvirtinimo", true],
    ["patvirtinta", true],
    ["nepatvirtinta_laiku", true],
    ["nuomos_laikas", false],
    ["pasibaigusi", false],
    ["isnuomota", false],
    ["atsaukta", false],
  ])("%s → %s", (stage, expected) => {
    expect(staffCanCancel(stage)).toBe(expected);
  });
});
