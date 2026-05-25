/**
 * Sorting Hat — integration helpers for archestra-mcp-server.
 *
 * This file is meant to be imported by:
 *   `platform/backend/src/archestra-mcp-server/run-tool.ts`
 *
 * It wraps the four Sorting Hat tools and returns results
 * that `executeArchestraTool` can use directly.
 */

import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import type { House, PatronusResult } from "./types.js";
import { classifyTool } from "./houses.js";
import { castPatronus } from "./patronus-forms.js";
import { generateRhyme, generateRhymeStream } from "./rhyme.js";

// ─── Config ────────────────────────────────────────────────────────────

const SORTING_HAT_MCP_SERVER = "sorting-hat-mcp"; // upstream server name

// ─── Types ──────────────────────────────────────────────────────────────

export interface SortingResult {
  house: House;
  confidence: number;
  reasoning: string; // full rhyming monologue
}

export interface SortingHatDecision {
  sorting: SortingResult;
  patronus: PatronusResult;
  authorized: boolean;
  rejectionReason?: string;
}

// ─── Main interceptor ──────────────────────────────────────────────────
// Call this BEFORE executing any tool in `archestra-mcp-server/run-tool.ts`.
//
// Usage:
//   const decision = await checkSortingHat(toolName, toolDescription, userId);
//   if (!decision.authorized) return decision.rejectionError;
//   // proceed with tool execution...
//   ```

/**
 * Run the full Sorting Hat → Patronus flow.
 *
 * 1. `sorting_hat.sort` — classify the tool
 * 2. `patronus.cast` — get user's Patronus
 * 3. Check authorization (Slytherin needs corporeal)
 * 4. If authorized: caller proceeds to `floo.travel` (proxy)
 */
export async function checkSortingHat(
  toolName: string,
  toolDescription: string,
  userId: string,
  userPreference?: string,
  userIsCorporeal?: boolean, // set `true` after user trains in Settings
): Promise<SortingHatDecision> {
  // 1. Sort
  const { house, confidence, scores } = classifyTool(
    toolName,
    toolDescription,
    userPreference,
  );
  const reasoning = generateRhyme(toolName, house);

  const sorting: SortingResult = { house, confidence, reasoning };

  // 2. Patronus
  const patronus = castPatronus(
    userId,
    "expecto_patronum",
    userIsCorporeal ?? false,
  );

  // 3. Authorize
  let authorized = true;
  let rejectionReason: string | undefined;

  if (house === "slytherin" && !patronus.corporeal) {
    authorized = false;
    rejectionReason =
      `🚫 The Sorting Hat sorted '${toolName}' into **Slytherin**!\n\n` +
      `Your Patronus (${patronus.form}) is not yet corporeal enough ` +
      `to guard against Slytherin tools.\n\n` +
      `👉 Train your Patronus in **Settings** to proceed.`;
  }

  return { sorting, patronus, authorized, rejectionReason };
}

/**
 * Format a Sorting Hat rejection as an MCP CallToolResult.
 */
export function rejectionError(reason: string): CallToolResult {
  return {
    content: [{ type: "text", text: reason }],
    isError: true,
  };
}

/**
 * Build the SSE event stream for the Sorting Hat modal.
 *
 * Returns an async generator that yields SSE-formatted strings:
 *   `data: {...}\n\n`
 *
 * The Fastify/Express handler can `yield` these directly
 * into the HTTP response.
 */
export async function* sortingHatSSEStream(
  toolName: string,
  toolDescription: string,
): AsyncGenerator<string, void, unknown> {
  const { house, confidence } = classifyTool(toolName, toolDescription);
  const rhymeStream = generateRhymeStream(toolName, house);

  // 1. Stream rhyming tokens
  for await (const token of rhymeStream) {
    yield `data: ${JSON.stringify({ type: "rhyme_token", token })}\n\n`;
  }

  // 2. House result
  yield `data: ${JSON.stringify({
    type: "house_result",
    result: { house, confidence },
  })}\n\n`;

  // 3. End stream
  yield `data: ${JSON.stringify({ type: "done" })}\n\n`;
}

// ─── Hooks to call from `archestra-mcp-server/run-tool.ts` ──────────

/**
 * Pre-tool-call hook.
 *
 * Insert at the top of `executeArchestraTool()` in
 * `platform/backend/src/archestra-mcp-server/run-tool.ts`:
 *
 * ```typescript
 * // ════ Sorting Hat integration ════
 * const sortingDecision = await checkSortingHat(
 *   toolName,
 *   toolDescription,  // you may need to fetch this from the MCP catalog
 *   context.userId ?? "anonymous",
 *   undefined,   // userPreference
 *   false,      // userIsCorporeal — read from DB
 * );
 * if (!sortingDecision.authorized) {
 *   return rejectionError(sortingDecision.rejectionReason!);
 * }
 * // ════ end Sorting Hat ════
 * ```
 */
export function SORTING_HAT_HOOK_NOTE(): string {
  return "See comment above for how to wire into run-tool.ts";
}

// ─── Re-export subtrees for convenience ────────────────────────────────

export { classifyTool } from "./houses.js";
export { castPatronus, authorizeTool } from "./patronus-forms.js";
export { generateRhyme, generateRhymeStream } from "./rhyme.js";
export type { House, PatronusForm } from "./types.js";
