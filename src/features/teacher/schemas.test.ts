import { describe, expect, it } from "vitest";
import { AddStudentsInput, SettingsInput, StudentChange, parseLines } from "./schemas";

const classId = "10000000-0000-4000-8000-000000000001";

describe("parseLines", () => {
  it("reads nicknames with optional real names and skips blank lines", () => {
    expect(parseLines("KemFlash, Kemar Brown\n\n  Shani  \nDre, Andre, Jr")).toEqual([
      { nickname: "KemFlash", realName: "Kemar Brown" },
      { nickname: "Shani" },
      { nickname: "Dre", realName: "Andre, Jr" },
    ]);
  });
});

describe("AddStudentsInput", () => {
  it("accepts nicknames the database allows", () => {
    expect(AddStudentsInput.safeParse({ classId, students: [{ nickname: "Dre Bolt" }, { nickname: "tia_99" }] }).success).toBe(true);
  });
  it("refuses markup, too-short and too-long nicknames", () => {
    for (const nickname of ["<b>x</b>", "A", "x".repeat(21), "Kém"]) {
      expect(AddStudentsInput.safeParse({ classId, students: [{ nickname }] }).success).toBe(false);
    }
  });
  it("refuses an empty list and a bad class id", () => {
    expect(AddStudentsInput.safeParse({ classId, students: [] }).success).toBe(false);
    expect(AddStudentsInput.safeParse({ classId: "nope", students: [{ nickname: "Dre" }] }).success).toBe(false);
  });
});

describe("SettingsInput", () => {
  const settings = { timer: 25, board: "top", shop: true, read: true, calm_default: false, lock_free_play: false };
  it("accepts the timer and board choices on the form", () => {
    expect(SettingsInput.safeParse({ classId, settings }).success).toBe(true);
  });
  it("refuses other timer values and extra keys are dropped", () => {
    expect(SettingsInput.safeParse({ classId, settings: { ...settings, timer: 3 } }).success).toBe(false);
    const r = SettingsInput.parse({ classId, settings: { ...settings, admin: true } });
    expect("admin" in r.settings).toBe(false);
  });
});

describe("StudentChange", () => {
  it("only allows consent and archive changes", () => {
    const base = { classId, studentId: classId };
    expect(StudentChange.safeParse({ ...base, change: { kind: "consent", value: "given" } }).success).toBe(true);
    expect(StudentChange.safeParse({ ...base, change: { kind: "rp", value: 9999 } }).success).toBe(false);
  });
});
