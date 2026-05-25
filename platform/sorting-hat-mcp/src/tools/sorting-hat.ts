/**
 * Sorting Hat tool — `sorting_hat.sort`
 *
 * Classifies an MCP tool into a Hogwarts house,
 * and streams a rhyming monologue (SSE-friendly).
 */

import { z } from "zod";
import type { House, SortingResult, SortingStreamEvent } from "../types.js";
import { classifyTool } from "../houses.js";
import { generateRhyme, generateRhymeStream } from "../rhyme.js";

export const SortToolArgsSchema = z.object({
  tool_name: z
    .string()
    .min(1)
    .describe(
      "Name of the MCP tool being invoked, e.g. 'delete_database' or 'archestra__list_tools'.",
    ),
  tool_description: z
    .string()
    .describe(
      "The description (from the MCP tool schema) that explains what the tool does." +
      " The Sorting Hat uses this plus the tool name to make its decision.",
    ),
  user_preference: z
    .string()
    .optional()
    .describe(
      "Optional user preference, e.g. 'please_not_slytherin'." +
      " If provided, the Sorting Hat will take it into gentle consideration." +
      " Allowed values: 'please_not_slytherin', 'please_not_gryffindor'.",
    ),
});

export type SortToolArgs = z.infer<typeof SortToolArgsSchema>;

/**
 * Non-streaming version: returns the full result at once.
 *
 * Use this if you don't need SSE streaming.
 */
export function sortTool(args: SortToolArgs): SortingResult & { reasoning: string; scores: Record<string, number>; scoreSummary: string } {
  const { house, confidence, scores } = classifyTool(
    args.tool_name,
    args.tool_description,
    args.user_preference,
  );

  // Build a short score summary for the reasoning text
  const scoreSummary = Object.entries(scores)
    .map(([h, s]) => `  ${h}: ${s}`)
    .join("\n");

  const reasoning = generateRhyme(args.tool_name, house);

  return {
    house,
    confidence,
    scores,
    reasoning,
    scoreSummary,
  };
}

/**
 * Streaming version: yields `SortingStreamEvent` objects
 * that can be serialized as SSE events.
 *
 * Usage (in an SSE endpoint handler):
 * ```typescript
 * const stream = streamSortTool(args);
 * for await (const event of stream) {
 *   res.write(`data: ${JSON.stringify(event)}\n\n`);
 * }
 * ```
 */
export async function* streamSortTool(
  args: SortToolArgs,
): AsyncGenerator<SortingStreamEvent, void, unknown> {
  const { house, confidence, scores } = classifyTool(
    args.tool_name,
    args.tool_description,
    args.user_preference,
  );

  // 1. Stream the rhyming monologue token-by-token
  const rhymeStream = generateRhymeStream(args.tool_name, house);
  for await (const token of rhymeStream) {
    yield {
      type: "rhyme_token",
      token,
    };
  }

  // 2. Final result event
  yield {
    type: "house_result",
    result: {
      house,
      confidence,
      reasoning: `Sorted into ${house} (confidence: ${(confidence * 100).toFixed(0)}%)`,
    },
  };
}

/**
 * Format the result as an MCP `CallToolResult` (text content).
 */
export function formatSortResult(
  result: ReturnType<typeof sortTool>,
): { content: { type: "text"; text: string }[] } {
  const lines = [
    `🎩 The Sorting Hat has spoken!`,
    ``,
    `House: **${result.house.toUpperCase()}**`,
    `Confidence: ${(result.confidence * 100).toFixed(0)}%`,
    ``,
    `--- Sorting Hat's Razor ---`,
    result.reasoning,
    ``,
    `Scores:`,
    result.scoreSummary,
  ];

  return {
    content: [{ type: "text", text: lines.join("\n") }],
  };
}
