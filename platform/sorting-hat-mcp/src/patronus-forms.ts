/**
 * Patronus form generator — deterministic by user ID.
 *
 * The Patronus form is generated deterministically from the user ID
 * so that the same user always gets the same Patronus.
 *
 * A "corporeal" Patronus (fully formed animal) is required
 * to authorize Slytherin-classified tool calls.
 */

import type { PatronusForm, PatronusResult } from "./types.js";

/**
 * Full list of canonical Patronus forms (Harry Potter canon).
 * Ordered for deterministic index selection.
 */
const PATRONUS_FORMS: PatronusForm[] = [
  "otter", // Hermione Granger
  "stag", // Harry Potter
  "doe", // Severus Snape / Lily Potter
  "phoenix", // Albus Dumbledore
  "hare", // Luna Lovegood
  "goat", // unknown / generic
  "fish", // Filius Flitwick (pufferfish)
  "horse", // unspecified
  "swan", // unspecified
  "lynx", // unknown
  "wolf", // Remus Lupin
  "eagle", // unspecified
  "badger", // Hannah Abbott
  "snake", // dark Patronus variant
  "lion", // Gryffindor house mascot
  "raven", // Ravenclaw house mascot
  "boar", // unspecified
];

/**
 * Mulberry32 PRNG (seeded pseudo-random).
 * Returns () => number in [0, 1).
 */
function mulberry32(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Simple non-cryptographic hash: DJB2.
 * Converts a string (user ID) into a 32-bit integer seed.
 */
function hashUserId(userId: string): number {
  let hash = 5381;
  for (let i = 0; i < userId.length; i++) {
    hash = ((hash << 5) + hash + userId.charCodeAt(i)) | 0; // hash * 33 + c
  }
  return hash >>> 0; // unsigned 32-bit
}

/**
 * Determistically generate a Patronus form from a user ID.
 *
 * Same user ID → same Patronus form, always.
 *
 * @param userId - The Archestra user ID (UUID or string)
 * @returns The Patronus animal form, e.g. "otter"
 */
export function getPatronusForm(userId: string): PatronusForm {
  const seed = hashUserId(userId);
  const rng = mulberry32(seed);
  const index = Math.floor(rng() * PATRONUS_FORMS.length);
  return PATRONUS_FORMS[index]!;
}

/**
 * Cast the Patronus charm for a user.
 *
 * @param userId     - The user's Archestra user ID
 * @param charm       - Must be "expecto_patronum"
 * @param isCorporeal - Whether the user's Patronus is fully formed.
 *                        Set `true` after user "trains" in Settings UI.
 *
 * @returns { form, corporeal }
 *
 * @throws {Error} If `charm` is not "expecto_patronum"
 */
export function castPatronus(
  userId: string,
  charm: "expecto_patronum",
  isCorporeal = false,
): PatronusResult {
  if (charm !== "expecto_patronum") {
    throw new Error(
      `Unknown charm: ${charm}. Only "expecto_patronum" is supported.`,
    );
  }

  const form = getPatronusForm(userId);

  return {
    form,
    corporeal: isCorporeal,
  };
}

/**
 * Check if a Patronus is strong enough to authorize a Slytherin tool.
 *
 * @param patronus - Result from `castPatronus()`
 * @param house      - The house the tool was sorted into
 * @returns `true` if authorized, `false` if blocked
 *
 * Rules:
 *  - Slytherin tools REQUIRE a corporeal Patronus (fully formed animal)
 *  - All other houses: always authorized (corporeal or not)
 */
export function authorizeTool(
  patronus: PatronusResult,
  house: string,
): boolean {
  if (house === "slytherin") {
    return patronus.corporeal === true;
  }
  return true; // Gryffindor / Ravenclaw / Hufflepuff: always OK
}
