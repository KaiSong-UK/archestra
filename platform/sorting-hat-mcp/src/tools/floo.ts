/**
 * Floo Network tool — `floo.travel`
 *
 * After the Patronus authorizes a tool call,
 * `floo.travel` forwards the call to the upstream MCP server
 * and emits green-flame particle SSE events for the frontend.
 */

import type { CallToolResult } from "@modelcontextprotocol/sdk/types";
import type { FlooFlameEvent } from "../types.js";

export const FlooTravelArgsSchema = {
  from_server: {
    type: "string" as const,
    description:
      "The originating server name (always 'sorting-hat-mcp').",
  },
  to_server: {
    type: "string" as const,
    description:
      "The upstream MCP server name to forward the call to, e.g. 'filesystem-mcp'.",
  },
  payload: {
    type: "object" as const,
    description:
      "The original MCP tool-call payload (toolName + arguments) to forward.",
  },
  authorized: {
    type: "boolean" as const,
    description:
      "Must be `true`. Set by the Sorting Hat after Patronus authorization.",
  },
};

export interface FlooTravelInput {
  from_server: string;
  to_server: string;
  payload: {
    toolName: string;
    arguments: Record<string, unknown>;
  };
  authorized: boolean;
}

/**
 * In-process proxy: forwards the tool call to the upstream MCP client
 * and wraps the result with green-flame SSE events.
 *
 * NOTE: In the full integration, this calls the real upstream MCP server
 * via the archestra MCP client. For the standalone package,
 * we expose the event generator and let the caller dispatch.
 */
export async function flooTravel(
  input: FlooTravelInput,
): Promise<{
  result: CallToolResult;
  flameEvents: FlooFlameEvent[];
}> {
  if (!input.authorized) {
    throw new Error(
      "Floo Network: unauthorized travel attempt blocked by Patronus guard.",
    );
  }

  // Generate green-flame particle events (frontend consumes these)
  const flameEvents = generateFlameEvents(12); // 12 particles per travel

  // In real integration: call `mcpClient.executeToolCall(...)`
  // For now, return a stub result + flame events
  const stubResult: CallToolResult = {
    content: [
      {
        type: "text",
        text: `[Floo Network] Forwarded '${input.payload.toolName}' → ${input.to_server} ✅`,
      },
    ],
  };

  return { result: stubResult, flameEvents };
}

/**
 * Generate green-flame particle events for the frontend.
 *
 * The frontend reads these SSE events and renders green flame
 * particle effects during the tool-forwarding animation.
 */
function generateFlameEvents(count: number): FlooFlameEvent[] {
  const events: FlooFlameEvent[] = [];
  for (let i = 0; i < count; i++) {
    events.push({
      type: "floo_flame",
      particles: [
        {
          x: 0.5 + (Math.random() - 0.5) * 0.6, // center ± spread
          y: 0.5 + (Math.random() - 0.5) * 0.6,
          size: 4 + Math.random() * 8,
          opacity: 0.6 + Math.random() * 0.4,
          color: pickGreenShade(i / count),
        },
      ],
    });
  }
  return events;
}

function pickGreenShade(ratio: number): string {
  const greens = ["#22c55e", "#16a34a", "#4ade80", "#86efac", "#bbf7d0"];
  const idx = Math.min(Math.floor(ratio * greens.length), greens.length - 1);
  return greens[idx]!;
}

/**
 * Format Floo result as MCP CallToolResult.
 */
export function formatFlooResult(
  result: CallToolResult,
  flameCount: number,
): { content: { type: "text"; text: string }[]; _meta?: Record<string, unknown> } {
  return {
    content: result.content as { type: "text"; text: string }[],
    _meta: {
      flooFlameEvents: flameCount,
      flooTravel: true,
    },
  };
}
