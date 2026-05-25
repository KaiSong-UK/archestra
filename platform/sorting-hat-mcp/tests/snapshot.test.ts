/**
 * Patronus snapshot tests — deterministic form generation.
 *
 * Run with:  npx vitest run tests/snapshot.test.ts
 *
 * If the snapshot needs updating:  npx vitest run --updateSnapshot
 */

import { describe, it, expect } from "vitest";
import { getPatronusForm, castPatronus } from "../src/patronus-forms.js";

describe("Patronus form — snapshot (deterministic)", () => {
  const testUserIds = [
    "user-aaa-111",
    "user-bbb-222",
    "user-ccc-333",
    "admin-001",
    "test-user-xyz",
  ];

  for (const userId of testUserIds) {
    it(`returns the same form for userId='${userId}' on repeated calls`, () => {
      const form1 = getPatronusForm(userId);
      const form2 = getPatronusForm(userId);
      const form3 = getPatronusForm(userId);
      expect(form1).toBe(form2);
      expect(form2).toBe(form3);
    });
  }

  it("snapshot: 'user-123' → form (update snapshot if intentional change)", () => {
    expect(getPatronusForm("user-123")).toMatchSnapshot();
  });

  it("snapshot: 'user-456' → form (update snapshot if intentational change)", () => {
    expect(getPatronusForm("user-456")).toMatchSnapshot();
  });

  it("snapshot: castPatronus('user-789', expecto_patronum, false)", () => {
    const result = castPatronus("user-789", "expecto_patronum", false);
    expect(result).toMatchSnapshot();
  });

  it("different user_ids produce different forms (high probability)", () => {
    const ids = Array.from({ length: 20 }, (_, i) => `user-snapshot-${i}`);
    const forms = ids.map((id) => getPatronusForm(id));
    const unique = new Set(forms);
    // With 16 possible forms and 20 users, very likely >1 unique
    expect(unique.size).toBeGreaterThan(1);
  });
});
