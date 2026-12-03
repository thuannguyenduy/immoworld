import { describe, expect, it } from "vitest";
import { parseZahl } from "./format";

describe("parseZahl (deutsche Eingabe)", () => {
  it.each([
    ["1.234,56", 1234.56],
    ["500.000", 500000],
    ["1.250.000", 1250000],
    ["3,5", 3.5],
    ["3.5", 3.5],
    ["12,50 €", 12.5],
    ["4 %", 4],
    ["-1.000", -1000],
    ["", null],
    ["abc", null],
  ])("%s → %s", (ein, aus) => expect(parseZahl(ein)).toBe(aus));
});
