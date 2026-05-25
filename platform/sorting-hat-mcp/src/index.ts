/**
 * Sorting Hat MCP Server — Main Entry Point
 *
 * Exposes 4 MCP tools:
 *  1. sorting_hat.sort      — Classify a tool into a Hogwarts house
 *  2. patronus.cast         — Generate / verify a user's Patronus
 *  3. floo.travel           — Forward authorized tool calls (green-flame SSE)
 *  4. quidditch.stream      — 60fps Snitch progress SSE stream
 *
 * Follows the @modelcontextprotocol/sdk server.tool() API:
 *   server.tool(name, paramsSchema, callback)
 *   server.tool(name, annotations, callback)  — for zero-arg tools
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";

import {
  sortTool,
  formatSortResult,
} from "./tools/sorting-hat.js";
import {
  castPatronusTool,
  formatPatronusResult,
} from "./tools/patronus.js";
import { flooTravel, formatFlooResult } from "./tools/floo.js";
import { formatQuidditchResult } from "./tools/quidditch.js";

// ─── MCP Server setup ───────────────────────────────────────────────────

const server = new McpServer({
  name: "sorting-hat-mcp",
  version: "0.1.0",
  description:
    "The Hogwarts Sorting Hat — a governance layer for MCP tools. " +
    "Classifies tools into houses, requires Patronus authorization for risky calls, " +
    "and provides Harry-Potter-themed UI hooks (green flame, Golden Snitch loader).",
});

// ─── Tool #1: sorting_hat.sort ────────────────────────────────────────────

server.tool(
  "sorting_hat.sort",
  {
    tool_name: z.string().min(1).describe(
      "Name of the MCP tool being invoked, e.g. 'delete_database' or 'archestra__list_tools'.",
    ),
    tool_description: z.string().describe(
      "The description (from the MCP tool schema) that explains what the tool does." +
      " The Sorting Hat uses this plus the tool name to make its decision.",
    ),
    user_preference: z.string().optional().describe(
      "Optional user preference, e.g. 'please_not_slytherin'." +
      " If provided, the Sorting Hat will take it into gentle consideration." +
      " Allowed values: 'please_not_slytherin', 'please_not_gryffindor'.",
    ),
  },
  async (args, _extra) => {
    const result = sortTool(args);
    return formatSortResult(result);
  },
);

// ─── Tool #2: patronus.cast ──────────────────────────────────────────────────

server.tool(
  "patronus.cast",
  {
    user_id: z.string().min(1).describe(
      "The Archestra user ID. The Patronus form is deterministically derived from this ID.",
    ),
    charm: z.literal("expecto_patronum").describe(
      "The only supported charm. Must be 'expecto_patronum'.",
    ),
    is_corporeal: z.boolean().optional().default(false).describe(
      "Whether the user's Patronus is fully formed (corporeal)." +
      " Set to `true` after the user trains their Patronus in Settings." +
      " A non-corporeal Patronus cannot authorize Slytherin tools.",
    ),
  },
  async (args, _extra) => {
    const result = castPatronusTool({
      user_id: args.user_id,
      charm: args.charm,
      is_corporeal: args.is_corporeal ?? false,
      tool_house: undefined,
    });
    return formatPatronusResult(result);
  },
);

// ─── Tool #3: floo.travel ────────────────────────────────────────────────────

server.tool(
  "floo.travel",
  {
    from_server: z.string().describe(
      "The originating server name (always 'sorting-hat-mcp').",
    ),
    to_server: z.string().describe(
      "The upstream MCP server name to forward the call to, e.g. 'filesystem-mcp'.",
    ),
    payload: z.object({}).passthrough().describe(
      "The original MCP tool-call payload (toolName + arguments) to forward.",
    ),
    authorized: z.boolean().describe(
      "Must be `true`. Set by the Sorting Hat after Patronus authorization.",
    ),
  },
  async (args, _extra) => {
    const { result, flameEvents } = await flooTravel({
      from_server: args.from_server,
      to_server: args.to_server,
      payload: args.payload as { toolName: string; arguments: Record<string, unknown> },
      authorized: args.authorized,
    });
    return formatFlooResult(result, flameEvents.length);
  },
);

// ─── Tool #4: quidditch.stream ────────────────────────────────────────────────

server.tool(
  "quidditch.stream",
  {
    tool_call_id: z.string().describe(
      "The ID of the in-progress tool call to track.",
    ),
    duration_ms: z.number().optional().describe(
      "Expected tool execution duration in ms. Used to pace the Snitch flight.",
    ),
  },
  async (args, _extra) => {
    // In production: wire to real tool-status polling
    // For now, return a stub confirming the stream would start
    return formatQuidditchResult(args.tool_call_id, "success");
  },
);

// ─── HTTP transport (SSE-capable) ────────────────────────────────────────────

export async function createMcpServerTransport(port = 3007): Promise<void> {
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: () =>
      `sorting-hat-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
  });

  await server.connect(transport);
  console.log(`[sorting-hat-mcp] MCP server listening on port ${port}`);
  // In a real deployment, mount `transport` on an Express/Fastify handler
  // e.g.: `app.post("/mcp", async (req, res) => { await transport.handleRequest(req, res); });`
}

// ─── Exports for programmatic use (Archestra integration) ───────────────────

export { sortTool } from "./tools/sorting-hat.js";
export { castPatronusTool } from "./tools/patronus.js";
export { flooTravel } from "./tools/floo.js";
export { simulateQuiddetchStream, updateToolStatus } from "./tools/quidditch.js";
export type { House, PatronusForm } from "./types.js";
