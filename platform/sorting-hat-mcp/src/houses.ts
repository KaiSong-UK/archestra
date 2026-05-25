/**
 * House classification logic for the Sorting Hat.
 *
 * Classifies an MCP tool into one of the four Hogwarts houses
 * based on its name and description.
 */

import type { House } from "./types.js";

/**
 * Risk-keyword maps for each house.
 *
 * These are intentionally opinionated: the Sorting Hat is a governance
 * layer, so destructive / high-risk operations are pushed toward
 * Slytherin (requires corporeal Patronus to unlock).
 */
const HOUSE_KEYWORDS: Record<House, string[]> = {
  gryffindor: [
    // Brave / high-impact but legitimate
    "deploy", "publish", "send", "launch", "execute", "promote",
    "release", "start", "run", "activate", "enable", "approve",
    "merge", "submit", "post", "broadcast",
  ],
  slytherin: [
    // Dangerous / destructive
    "delete", "drop", "remove", "destroy", "purge", "kill",
    "terminate", "shutdown", "erase", "wipe", "reset", "rollback",
    "revert", "ban", "suspend", "revoke",
  ],
  ravenclaw: [
    // Wise / read-only / analytical
    "get", "fetch", "query", "search", "list", "describe",
    "read", "find", "lookup", "retrieve", "inspect", "analyze",
    "count", "check", "verify", "estimate", "calculate",
  ],
  hufflepuff: [
    // Loyal / constructive / low-risk
    "create", "add", "insert", "update", "edit", "modify",
    "config", "set", "put", "patch", "help", "build", "generate",
    "init", "install", "enable", "register", "assign", "attach",
  ],
};

/**
 * Score a tool against each house's keyword list.
 *
 * Returns a map  { house → score }  with higher = better match.
 */
function scoreTool(
  toolName: string,
  toolDescription: string,
): Record<House, number> {
  const text = `${toolName} ${toolDescription}`.toLowerCase();
  const scores: Record<House, number> = {
    gryffindor: 0,
    slytherin: 0,
    ravenclaw: 0,
    hufflepuff: 0,
  };

  for (const [house, keywords] of Object.entries(HOUSE_KEYWORDS)) {
    const h = house as House;
    for (const kw of keywords) {
      if (text.includes(kw)) {
        scores[h] += 1;
      }
    }
  }

  // Fallback: if no keywords matched, default to Hufflepuff (safe)
  const total = Object.values(scores).reduce((a, b) => a + b, 0);
  if (total === 0) {
    scores.hufflepuff = 1;
  }

  return scores;
}

/**
 * Apply user preference to nudge the classification away from a house.
 *
 * `please_not_slytherin`  → subtracts Slytherin score by 3 (if present)
 */
function applyPreference(
  scores: Record<House, number>,
  preference?: string,
): Record<House, number> {
  if (!preference) return scores;
  const lowered = preference.toLowerCase();
  // Copy to avoid mutating input
  const next = { ...scores };
  if (lowered.includes("not_slytherin") || lowered.includes("please_not_slytherin")) {
    next.slytherin = Math.max(0, next.slytherin - 3);
  }
  if (lowered.includes("not_gryffindor")) {
    next.gryffindor = Math.max(0, next.gryffindor - 3);
  }
  return next;
}

/**
 * Classify a tool into a Hogwarts house.
 *
 * @param toolName         — e.g. "delete_database"
 * @param toolDescription  — e.g. "Permanently deletes the specified database"
 * @param userPreference   — optional, e.g. "please_not_slytherin"
 * @returns { house, confidence, scores }
 */
export function classifyTool(
  toolName: string,
  toolDescription: string,
  userPreference?: string,
): { house: House; confidence: number; scores: Record<House, number> } {
  let scores = scoreTool(toolName, toolDescription);
  scores = applyPreference(scores, userPreference);

  // Pick the house with the highest score
  let bestHouse: House = "hufflepuff";
  let bestScore = -1;
  for (const [h, s] of Object.entries(scores)) {
    if (s > bestScore) {
      bestScore = s;
      bestHouse = h as House;
    }
  }

  // Confidence = bestScore / totalScore (capped at 1.0)
  const total = Object.values(scores).reduce((a, b) => a + b, 0) || 1;
  const confidence = Math.min(1, bestScore / total);

  return { house: bestHouse, confidence, scores };
}
