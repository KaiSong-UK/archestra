/**
 * Sorting Hat — unit tests
 */

import { describe, it, expect } from "vitest";
import { classifyTool } from "../src/houses.js";
import { generateRhyme, generateRhymeStream } from "../src/rhyme.js";
import type { House } from "../src/types.js";

describe("classifyTool", () => {
  it("sorts a destructive tool into Slytherin", () => {
    const { house, confidence } = classifyTool(
      "delete_database",
      "Permanently deletes the specified database and all its tables.",
    );
    expect(house).toBe("slytherin");
    expect(confidence).toBeGreaterThan(0);
  });

  it("sorts a read-only tool into Ravenclaw", () => {
    const { house } = classifyTool(
      "list_users",
      "Retrieves a list of all users in the workspace.",
    );
    expect(house).toBe("ravenclaw");
  });

  it("sorts a constructive tool into Hufflepuff", () => {
    const { house } = classifyTool(
      "create_document",
      "Creates a new document in the knowledge base.",
    );
    expect(house).toBe("hufflepuff");
  });

  it("sorts a high-impact publish tool into Gryffindor", () => {
    const { house } = classifyTool(
      "deploy_service",
      "Builds and deploys the service to production.",
    );
    expect(house).toBe("gryffindor");
  });

  it("respects `please_not_slytherin` user preference", () => {
    const { house: h1 } = classifyTool(
      "delete_database",
      "Dangerous delete operation.",
    );
    expect(h1).toBe("slytherin"); // without preference

    const { house: h2 } = classifyTool(
      "delete_database",
      "Dangerous delete operation.",
      "please_not_slytherin",
    );
    expect(h2).not.toBe("slytherin"); // with preference
  });

  it("returns a confidence between 0 and 1", () => {
    const { confidence } = classifyTool("get_status", "Get system status.");
    expect(confidence).toBeGreaterThanOrEqual(0);
    expect(confidence).toBeLessThanOrEqual(1);
  });

  it("defaults to Hufflepuff when no keywords match", () => {
    const { house } = classifyTool(
      "xyz_abc_123",
      "Does something unrecognized.",
    );
    expect(house).toBe("hufflepuff");
  });
});

describe("generateRhyme", () => {
  it("produces rhyming output with a house reveal", () => {
    const text = generateRhyme("delete_database", "slytherin");
    expect(text).toContain("SLYTHERIN");
    expect(text.length).toBeGreaterThan(50);
  });

  it("is deterministic with the same seed", () => {
    const a = generateRhyme("tool_x", "gryffindor", 42);
    const b = generateRhyme("tool_x", "gryffindor", 42);
    expect(a).toBe(b);
  });

  it("replaces {{tool}} with the tool name", () => {
    const text = generateRhyme("wizard_duel", "gryffindor");
    expect(text.toLowerCase()).toContain("wizard_duel");
  });
});

describe("generateRhymeStream", () => {
  it("yields a non-empty stream of tokens", async () => {
    const tokens: string[] = [];
    for await (const t of generateRhymeStream("test_tool", "ravenclaw")) {
      tokens.push(t);
    }
    expect(tokens.length).toBeGreaterThan(0);
    const fullText = tokens.join("");
    expect(fullText.toLowerCase()).toMatch(/ravenclaw|gryffindor|slytherin|hufflepuff/);
  });
});
