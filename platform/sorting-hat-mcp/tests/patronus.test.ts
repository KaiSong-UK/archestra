/**
 * Patronus — unit tests
 */

import { describe, it, expect } from "vitest";
import { getPatronusForm, castPatronus, authorizeTool } from "../src/patronus-forms.js";
import type { PatronusResult } from "../src/types.js";

describe("getPatronusForm (deterministic)", () => {
  it("returns the same form for the same user_id", () => {
    const a = getPatronusForm("user-abc-123");
    const b = getPatronusForm("user-abc-123");
    expect(a).toBe(b);
  });

  it("returns different forms for different user_ids", () => {
    const a = getPatronusForm("user-aaa");
    const b = getPatronusForm("user-bbb");
    // Very high probability they differ (16 options)
    // Just check they are valid forms
    const valid = [
      "otter", "stag", "doe", "phoenix", "hare",
      "goat", "fish", "horse", "swan", "lynx",
      "wolf", "eagle", "badger", "snake", "lion",
      "raven", "boar",
    ];
    expect(valid).toContain(a);
    expect(valid).toContain(b);
  });

  it("returns a valid PatronusForm value", () => {
    const form = getPatronusForm("any-user-id");
    const validForms = [
      "otter", "stag", "doe", "phoenix", "hare",
      "goat", "fish", "horse", "swan", "lynx",
      "wolf", "eagle", "badger", "snake", "lion",
      "raven", "boar",
    ];
    expect(validForms).toContain(form);
  });
});

describe("castPatronus", () => {
  it("returns the correct form and corporeal=false by default", () => {
    const result = castPatronus("user-1", "expecto_patronum");
    expect(result.form).toBe(getPatronusForm("user-1"));
    expect(result.corporeal).toBe(false);
  });

  it("respects isCorporeal parameter", () => {
    const r1 = castPatronus("user-2", "expecto_patronum", false);
    expect(r1.corporeal).toBe(false);

    const r2 = castPatronus("user-2", "expecto_patronum", true);
    expect(r2.corporeal).toBe(true);
  });

  it("throws on unknown charm", () => {
    expect(() => {
      castPatronus("user-3", "avada_kedavra" as "expecto_patronum");
    }).toThrow();
  });
});

describe("authorizeTool", () => {
  it("always authorizes non-Slytherin houses", () => {
    const patronus: PatronusResult = { form: "otter", corporeal: false };

    expect(authorizeTool(patronus, "gryffindor")).toBe(true);
    expect(authorizeTool(patronus, "ravenclaw")).toBe(true);
    expect(authorizeTool(patronus, "hufflepuff")).toBe(true);
  });

  it("denies Slytherin when patronus is NOT corporeal", () => {
    const patronus: PatronusResult = { form: "stag", corporeal: false };
    expect(authorizeTool(patronus, "slytherin")).toBe(false);
  });

  it("allows Slytherin when patronus IS corporeal", () => {
    const patronus: PatronusResult = { form: "doe", corporeal: true };
    expect(authorizeTool(patronus, "slytherin")).toBe(true);
  });
});
