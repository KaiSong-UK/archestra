/**
 * Sorting Hat MCP Server — Types
 *
 * Shared types for all Sorting Hat tools.
 */

export type House = "gryffindor" | "slytherin" | "ravenclaw" | "hufflepuff";

export type PatronusForm =
  | "otter"
  | "stag"
  | "doe"
  | "phoenix"
  | "hare"
  | "goat"
  | "fish"
  | "horse"
  | "swan"
  | "lynx"
  | "wolf"
  | "eagle"
  | "badger"
  | "snake"
  | "lion"
  | "raven"
  | "boar";

export interface SortingResult {
  house: House;
  confidence: number; // 0.0 – 1.0
  reasoning: string; // full rhyming monologue (for non-streaming use)
}

export interface PatronusResult {
  form: PatronusForm;
  corporeal: boolean;
}

export interface FlooTravelResult {
  fromServer: string;
  toServer: string;
  forwarded: boolean;
  greenFlame: boolean;
}

export interface QuidditchFrame {
  frameId: number;
  snitch: {
    x: number; // 0–1 normalized
    y: number; // 0–1 normalized
    velocityX: number;
    velocityY: number;
  };
  trail: Array<{ x: number; y: number; opacity: number }>;
  timestampMs: number;
}

/** SSE event for Sorting Hat rhyming stream */
export interface SortingStreamEvent {
  type: "rhyme_token" | "house_result" | "error";
  token?: string; // partial rhyme token (for rhyme_token events)
  result?: SortingResult; // final result (for house_result events)
  message?: string; // error message (for error events)
}

/** SSE event for Floo Network green flame effect */
export interface FlooFlameEvent {
  type: "floo_flame";
  particles: Array<{
    x: number;
    y: number;
    size: number;
    opacity: number;
    color: string; // e.g. "##greens-green-500"
  }>;
}

/** SSE event for Quidditch Snitch loader */
export interface SnitchFrameEvent {
  type: "snitch_frame";
  data: QuidditchFrame;
}
