import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG, HEADS, EXTRAS, TOPS, resolveConfig } from "./catalogue";
import { renderAvatar } from "./render";

const render = (cfg: unknown, pose: "stand" | "celebrate" | "think" = "stand") =>
  renderAvatar(resolveConfig(cfg), { uid: "t", pose });

describe("resolveConfig", () => {
  it("falls back to the default for empty or junk input", () => {
    expect(resolveConfig(undefined)).toEqual(DEFAULT_CONFIG);
    expect(resolveConfig("nope")).toEqual(DEFAULT_CONFIG);
    expect(resolveConfig([1, 2])).toEqual(DEFAULT_CONFIG);
  });

  it("keeps known values and accepts the demo's hairC key", () => {
    const c = resolveConfig({ top: "pilot3", head: "captain", hairC: "#3A62D6", skin: "#e5b791" });
    expect(c.top).toBe("pilot3");
    expect(c.head).toBe("captain");
    expect(c.hairColour).toBe("#3a62d6");
    expect(c.skin).toBe("#e5b791");
  });

  it("drops prototype keys and unknown ids", () => {
    const c = resolveConfig({ top: "__proto__", shoe: "constructor", head: "toString", pants: "hasOwnProperty" });
    expect(c.top).toBe(DEFAULT_CONFIG.top);
    expect(c.shoe).toBe(DEFAULT_CONFIG.shoe);
    expect(c.head).toBe(DEFAULT_CONFIG.head);
    expect(c.pants).toBe(DEFAULT_CONFIG.pants);
  });
});

describe("renderAvatar", () => {
  it("injects nothing from a hostile config", () => {
    const evil = '"/><script>alert(1)</script><g onload="x';
    const hostile = Object.fromEntries(Object.keys(DEFAULT_CONFIG).map((k) => [k, evil]));
    const out = render({ ...hostile, hairC: evil });
    expect(out).toBe(render(DEFAULT_CONFIG));
    expect(out).not.toMatch(/script|onload|javascript:/i);
  });

  it("strips unsafe characters from the id prefix", () => {
    const out = renderAvatar(DEFAULT_CONFIG, { uid: '"><x onload=1 ' });
    expect(out).not.toContain("onload=1");
    expect(out).not.toContain('"><x');
  });

  it("draws every top, head and extra in every pose without errors", () => {
    for (const top of Object.keys(TOPS)) {
      for (const pose of ["stand", "celebrate", "think"] as const) {
        expect(render({ top }, pose)).toContain("<path");
      }
    }
    for (const head of HEADS) expect(render({ head })).toContain("<path");
    for (const extra of EXTRAS) expect(render({ extra })).toContain("<path");
  });

  it("gives career gear its own drawing", () => {
    expect(render({ head: "captain" })).not.toBe(render({ head: "pcap" }));
    expect(render({ top: "pilot" })).not.toBe(render({ top: "pilot2" }));
  });
});
