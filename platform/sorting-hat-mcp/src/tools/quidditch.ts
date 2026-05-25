/**
 * Quidditch tool — `quidditch.stream`
 *
 * Long-polls the tool execution status and emits
 * 60fps Golden-Snitch-shaped progress events (SSE).
 *
 * The frontend consumes these events to render a Snitch
 * loader in place of the default spinner.
 */

import type { QuidditchFrame, SnitchFrameEvent } from "../types.js";

export const QuidditchStreamArgsSchema = {
  tool_call_id: {
    type: "string" as const,
    description:
      "The ID of the in-progress tool call to track.",
  },
  duration_ms: {
    type: "number" as const,
    description:
      "Expected tool execution duration in ms. Used to pace the Snitch flight.",
    optional: true,
  },
};

export interface QuidditchStreamInput {
  tool_call_id: string;
  duration_ms?: number;
  // Internal: abort signal to cancel streaming
  abort_signal?: AbortSignal;
}

/**
 * In-memory registry of active tool-call statuses.
 *
 * In production this would be replaced by Redis / DB polling.
 * For the MVP, the caller sets the status via `updateToolStatus()`.
 */
const TOOL_STATUSES = new Map<
  string,
  "running" | "success" | "error"
>();

export function updateToolStatus(
  toolCallId: string,
  status: "running" | "success" | "error",
): void {
  TOOL_STATUSES.set(toolCallId, status);
}

/**
 * Snitch physics simulation state.
 *
 * Simple 2D Brownian-ish motion with slight orbiting
 * around the center of the viewport.
 */
interface SnitchState {
  x: number; // 0–1 normalized
  y: number;
  vx: number;
  vy: number;
  trail: { x: number; y: number; opacity: number }[];
}

function createInitialState(): SnitchState {
  return {
    x: 0.5 + (Math.random() - 0.5) * 0.3,
    y: 0.5 + (Math.random() - 0.5) * 0.3,
    vx: (Math.random() - 0.5) * 0.02,
    vy: (Math.random() - 0.5) * 0.02,
    trail: [],
  };
}

/**
 * Emit one Quidditch frame (Snitch position + trail).
 *
 * Call this at 60fps (every ~16ms) until the tool finishes.
 *
 * @param toolCallId  - The tool call being tracked
 * @param frameId     - Monotonically increasing frame counter
 * @param state       - Mutable Snitch physics state
 * @param canvasW    - Viewport width (normalized, use 1.0)
 * @param canvasH    - Viewport height (normalized, use 1.0)
 */
export function emitQuidditchFrame(
  toolCallId: string,
  frameId: number,
  state: SnitchState,
  _canvasW = 1.0,
  _canvasH = 1.0,
): SnitchFrameEvent | null {
  const status = TOOL_STATUSES.get(toolCallId) ?? "running";

  // Stop streaming when tool finishes
  if (status !== "running") {
    return null;
  }

  // Update Snitch position (simple random walk + gentle centering)
  state.vx += (0.5 - state.x) * 0.01 + (Math.random() - 0.5) * 0.015;
  state.vy += (0.5 - state.y) * 0.01 + (Math.random() - 0.5) * 0.015;
  // Dampen velocity
  state.vx *= 0.98;
  state.vy *= 0.98;
  state.x += state.vx;
  state.y += state.vy;
  // Clamp to viewport
  state.x = Math.max(0.02, Math.min(0.98, state.x));
  state.y = Math.max(0.02, Math.min(0.98, state.y));

  // Update trail (max 20 points)
  state.trail.push({ x: state.x, y: state.y, opacity: 0.6 });
  if (state.trail.length > 20) {
    state.trail.shift();
  }
  // Fade older trail points
  state.trail = state.trail.map((p, i) => ({
    ...p,
    opacity: 0.6 * (i / state.trail.length),
  }));

  const frame: SnitchFrameEvent = {
    type: "snitch_frame",
    data: {
      frameId,
      snitch: { x: state.x, y: state.y, velocityX: state.vx, velocityY: state.vy },
      trail: state.trail,
      timestampMs: Date.now(),
    },
  };

  return frame;
}

/**
 * Simulate a full Quidditch stream as an async generator.
 *
 * In production, replace the `while` loop with real tool-status polling.
 *
 * Usage (in an SSE endpoint):
 * ```typescript
 * const state = createInitialState();
 * for await (const event of simulateQuiddetchStream(toolCallId, state)) {
 *   res.write(`data: ${JSON.stringify(event)}\n\n`);
 * }
 * ```
 */
export async function* simulateQuiddetchStream(
  toolCallId: string,
  state: SnitchState,
): AsyncGenerator<SnitchFrameEvent, void, unknown> {
  let frameId = 0;
  const frameIntervalMs = 1000 / 60; // 60fps

  while (true) {
    const event = emitQuidditchFrame(toolCallId, frameId, state);
    if (event === null) {
      // Tool finished — emit one final "done" event
      yield {
        type: "snitch_frame",
        data: {
          frameId,
          snitch: { x: state.x, y: state.y, velocityX: 0, velocityY: 0 },
          trail: state.trail,
          timestampMs: Date.now(),
        },
      };
      break;
    }

    yield event;
    frameId++;

    // Simulate 2-second tool execution for demo
    if (frameId > 120) {
      // ~2s at 60fps
      updateToolStatus(toolCallId, "success");
    }

    // Real implementation: check tool status here
    // const realStatus = await fetchToolStatus(toolCallId);
    // if (realStatus !== "running") break;

    await new Promise((r) => setTimeout(r, frameIntervalMs));
  }
}

/**
 * Format a Quidditch frame as MCP CallToolResult content.
 *
 * The SSE events are sent as raw SSE; this helper is for
 * non-streaming callers who just want the final result.
 */
export function formatQuidditchResult(
  toolCallId: string,
  finalStatus: "success" | "error",
): { content: { type: "text"; text: string }[] } {
  const emoji = finalStatus === "success" ? "🥇" : "💥";
  return {
    content: [
      {
        type: "text" as const,
        text: `${emoji} Quidditch stream ended for tool call \`${toolCallId}\`.\nStatus: **${finalStatus}**`,
      },
    ],
  };
}
