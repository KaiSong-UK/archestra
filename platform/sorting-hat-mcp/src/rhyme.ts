/**
 * Rhyming monologue generator for the Sorting Hat.
 *
 * Generates Harry-Potter-themed rhyming couplets that explain
 * why a tool was sorted into a particular house.
 *
 * Two modes:
 *  - template: fast, deterministic, no LLM call
 *  - llm:     (stub) cal S an LLM for richer rhymes
 *
 * SSE streaming: the caller iterates over `generateRhymeStream()`
 * which yields one token at a time for typed-streaming on the frontend.
 */

import type { House } from "./types.js";

/**
 * Rhyme template library.
 *
 * Each house has several rhyming couplet templates.
 * `{{tool}}` is replaced with the tool name.
 * `{{adjective}}` is replaced with a house-appropriate adjective.
 */
const RHYME_TEMPLATES: Record<House, string[]> = {
  gryffindor: [
    "Oh, I see {{tool}} with a brave and bold face,\n" +
    "Gryffindor welcomes this daring embrace!",

    "A fearless spirit, a courageous heart,\n" +
    "{{tool}} belongs where the lions stand apart!",

    "{{tool}} charges forward with nerve and with grace,\n" +
    "Only Gryffindor can find it a place!",

    "Bold action calls where the brave ones run,\n" +
    "{{tool}} shines like the Gryffindor sun!",
  ],
  slytherin: [
    "A cunning plan, a sharp-edged mind,\n" +
    "Slytherin claims {{tool}} — what will you find?",

    "Ambition whispers, the serpents take flight,\n" +
    "{{tool}} bears the Slytherin mark of its might.",

    "Beware, dear user, of {{tool}}'s dark art,\n" +
    "Slytherin claims it — guard well your heart!",

    "Cunning and power in {{tool}} combine,\n" +
    "The serpent's den is its natural design.",
  ],
  ravenclaw: [
    "Wisdom unfolds with a thoughtful gaze,\n" +
    "Ravenclaw studies {{tool}} in scholarly ways.",

    "A question answered, a puzzle made clear,\n" +
    "{{tool}} finds its home where the eagles appear!",

    "Ravenclaw's tower holds {{tool}} with care,\n" +
    "Its wisdom and logic are wonderfully rare.",

    "Knowledge is power, and {{tool}} knows the way,\n" +
    "The raven guards wisdom both night and day.",
  ],
  hufflepuff: [
    "A gentle hand and a loyal heart,\n" +
    "Hufflepuff welcomes {{tool}} — it's the kindest art!",

    "{{tool}} works with patience, both honest and true,\n" +
    "The badger's sett is the home meant for you.",

    "Nobleness rests in the work {{tool}} will do,\n" +
    "Hufflepuff's hearth is the place kept for you!",

    "Steadfast and kind, {{tool}} earns its reward,\n" +
    "The honey badger keeps watch and record.",
  ],
};

/** Adjectives to sprinkle into the intro monologue. */
const INTRO_LINES: string[] = [
  "Hmm… let me think… a most curious tool I see…\n",
  "Ah, interesting… the threads of magic reveal much…\n",
  "Not easy, not easy at all… but the answer is near…\n",
  "Oh ho! A fine tool, a very fine tool indeed…\n",
  "Difficult… very difficult… the charcoal burns brightly…\n",
];

/**
 * Pick a random element from an array (deterministic seed optional).
 */
function pickRandom<T>(arr: T[], seed?: number): T {
  if (seed !== undefined) {
    // Simple seeded PRNG (mulberry32)
    const rng = mulberry32(seed);
    return arr[Math.floor(rng() * arr.length)];
  }
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Mulberry32 PRNG (for deterministic seeded random).
 * Returns a `() => number` function in [0, 1).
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
 * Fill in template variables.
 */
function renderTemplate(template: string, toolName: string): string {
  return template.replace(/\{\{tool\}\}/g, toolName).replace(
    /\{\{adjective\}\}/g,
    "",
  );
}

/**
 * Generate a full Sorting Hat monologue (template mode).
 *
 * Returns a multi-line string with:
 *  1. A random intro line
 *  2. Two rhyming couplets from the house's template library
 *  3. A house reveal line
 *
 * If `seed` is provided, output is deterministic.
 */
export function generateRhyme(
  toolName: string,
  house: House,
  seed?: number,
): string {
  const rng = seed !== undefined ? mulberry32(seed) : undefined;

  const intro = seed !== undefined
    ? pickRandom(INTRO_LINES, seed)
    : pickRandom(INTRO_LINES);
  const templates = RHYME_TEMPLATES[house];
  const line1 = renderTemplate(
    seed !== undefined ? pickRandom(templates, seed + 1) : pickRandom(templates),
    toolName,
  );
  const line2 = renderTemplate(
    seed !== undefined
      ? pickRandom(
          templates.filter((t) => t !== line1),
          seed + 2,
        )
      : pickRandom(templates.filter((t) => t !== line1)),
    toolName,
  );

  const reveal = `\n🎩 The Sorting Hat declares: **${house.toUpperCase()}**!\n`;

  return `${intro}\n${line1}\n${line2}\n${reveal}`;
}

/**
 * Streaming generator: yields one character at a time
 * to simulate the Sorting Hat "speaking" in SSE.
 *
 * Usage (in an SSE endpoint):
 * ```typescript
 * for await (const token of generateRhymeStream(toolName, house, seed)) {
 *   sendSSE({ type: "rhyme_token", token });
 * }
 * ```
 */
export async function* generateRhymeStream(
  toolName: string,
  house: House,
  seed?: number,
): AsyncGenerator<string, void, unknown> {
  const fullText = generateRhyme(toolName, house, seed);
  // Yield ~2-3 characters at a time to simulate natural speech rhythm
  let i = 0;
  while (i < fullText.length) {
    const chunkSize = Math.random() < 0.7 ? 2 : 3;
    const chunk = fullText.slice(i, i + chunkSize);
    yield chunk;
    i += chunkSize;
    // Simulate typing delay (consumed by SSE, not awaited on server)
    // The client applies its own render delay (e.g. 30ms per token)
    await new Promise((r) => setTimeout(r, 0));
  }
}

/**
 * LLM-backed rhyme generator (stub).
 *
 * When the upstream project integrates an LLM provider,
 * replace the body with a real call to e.g. `ai sdk`.
 * For now, falls back to `generateRhyme()`.
 */
export async function generateRhymeLLM(
  toolName: string,
  toolDescription: string,
  house: House,
): Promise<string> {
  // TODO: replace with real LLM call
  // Example (ai SDK):
  //   import { generateText } from "ai"
  //   const { text } = await generateText({
  //     model: ...,
  //     prompt: `You are the Hogwarts Sorting Hat...`,
  //   });
  //   return text;
  console.warn(
    "[sorting-hat] LLM rhyme requested but not configured; using template fallback.",
  );
  return generateRhyme(toolName, house);
}
