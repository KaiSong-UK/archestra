/**
 * Patronus tool — `patronus.cast`
 *
 * Determistically generates a Patronus form for a user,
 * and checks if it is corporeal (required for Slytherin tool authorization).
 */

import { z } from "zod";
import { castPatronus, authorizeTool } from "../patronus-forms.js";
import type { PatronusResult } from "../types.js";

export const PatronusCastArgsSchema = z.object({
  user_id: z
    .string()
    .min(1)
    .describe(
      "The Archestra user ID. The Patronus form is deterministically derived from this ID.",
    ),
  charm: z
    .literal("expecto_patronum")
    .describe("The only supported charm. Must be 'expecto_patronum'."),
  is_corporeal: z
    .boolean()
    .optional()
    .default(false)
    .describe(
      "Whether the user's Patronus is fully formed (corporeal)." +
      " Set to `true` after the user trains their Patronus in Settings." +
      " A non-corporeal Patronus cannot authorize Slytherin tools.",
    ),
});

export type PatronusCastArgs = z.infer<typeof PatronusCastArgsSchema>;

/**
 * Execute `patronus.cast`.
 *
 * Returns the Patronus form and whether it is corporeal.
 * Also checks authorization for Slytherin tools if `tool_house` is provided.
 */
export function castPatronusTool(
  args: PatronusCastArgs & { tool_house?: string },
): PatronusResult & { authorized: boolean; message: string } {
  const patronus = castPatronus(args.user_id, args.charm, args.is_corporeal ?? false);

  const authorized = authorizeTool(patronus, args.tool_house ?? "hufflepuff");

  let message: string;
  if (!authorized) {
    message =
      `🚫 Your Patronus is not yet corporeal enough to guard against Slytherin tools! ` +
      `Train your Patronus in Settings to proceed. ` +
      `(Current form: ${patronus.form}, corporeal: ${patronus.corporeal})`;
  } else {
    const emoji = PATRONUS_EMOJIS[patronus.form] ?? "✨";
    message = `${emoji} Your Patronus takes the form of a **${patronus.form}**! ` +
      `(Corporeal: ${patronus.corporeal})`;
  }

  return {
    ...patronus,
    authorized,
    message,
  };
}

/** Map Patronus forms to emojis for display */
const PATRONUS_EMOJIS: Record<string, string> = {
  otter: "🦦",
  stag: "🦌",
  doe: "🦌",
  phoenix: "🔥",
  hare: "🐇",
  goat: "🐐",
  fish: "🐟",
  horse: "🐎",
  swan: "🦢",
  lynx: "🐱",
  wolf: "🐺",
  eagle: "🦅",
  badger: "🦡",
  snake: "🐍",
  lion: "🦁",
  raven: "🐦",
  boar: "🐗",
};

/**
 * Format result as MCP CallToolResult content.
 */
export function formatPatronusResult(
  result: ReturnType<typeof castPatronusTool>,
): { content: { type: "text"; text: string }[]; isError?: boolean } {
  const lines = [
    `🏰 Patronus Charm Cast!`,
    ``,
    `Form: **${result.form}** ${PATRONUS_EMOJIS[result.form] ?? ""}`,
    `Corporeal: ${result.corporeal ? "Yes ✅" : "Not yet ❌"}`,
    ``,
    result.message,
  ];

  if (!result.authorized) {
    lines.push(
      ``,
      `> 🚫 **Authorization denied.** Slytherin-classified tools require a corporeal Patronus.`,
    );
  }

  return {
    content: [{ type: "text", text: lines.join("\n") }],
    isError: !result.authorized,
  };
}
