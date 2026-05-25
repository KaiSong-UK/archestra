"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { cn } from "@/lib/utils";
import type { House } from "./types";

/**
 * Sorting Hat Modal — appears on first tool call of the session.
 *
 * Features:
 *  - Animated Sorting Hat SVG (CSS-tilt)
 *  - SSE-streamed rhyming monologue (typed effect)
 *  - House reveal animation (crest fades in)
 *  - "Continue" button to dismiss
 *
 * Props:
 *  - `toolName`, `toolDescription`: passed to `sorting_hat.sort`
 *  - `onDone`: callback with the sorting result
 */
interface SortingHatModalProps {
  toolName: string;
  toolDescription: string;
  userPreference?: string;
  onDone: (house: House, confidence: number) => void;
  open?: boolean;
}

const HOUSE_COLORS: Record<House, string> = {
  gryffindor: "#ae1c23", // scarlet
  slytherin: "#1a472a", // green
  ravenclaw: "#222f5b", // blue
  hufflepuff: "#ffd800", // yellow
};

const HOUSE_EMOJIS: Record<House, string> = {
  gryffindor: "🦁",
  slytherin: "🐍",
  ravenclaw: "🦅",
  hufflepuff: "🦡",
};

export function SortingHatModal({
  toolName,
  toolDescription,
  userPreference,
  onDone,
  open: controlledOpen,
}: SortingHatModalProps) {
  const [open, setOpen] = useState(controlledOpen ?? true);
  const [rhymeText, setRhymeText] = useState("");
  const [house, setHouse] = useState<House | null>(null);
  const [confidence, setConfidence] = useState(0);
  const [revealing, setRevealing] = useState(false);
  const [done, setDone] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  // SSE stream from sorting_hat.sort
  useEffect(() => {
    if (!open) return;

    const ac = new AbortController();
    abortRef.current = ac;

    // Stub: simulate SSE stream with template rhyme
    // In production: connect to `sorting-hat-mcp` SSE endpoint
    const fullText =
      `Hmm… let me think… a most curious tool I see…\n` +
      `A tool named "${toolName}" — what fate holds for thee?\n\n` +
      (toolName.includes("delete") || toolDescription.include("danger")
        ? `A cunning plan, a sharp-edged mind,\nSlytherin claims it — what will you find? 🐍`
        : toolName.includes("list") || toolDescription.include("get")
          ? `Wisdom unfolds with a thoughtful gaze,\nRavenclaw studies it in scholarly ways. 🦅`
          : toolName.includes("create") || toolDescription.include("add")
            ? `A gentle hand and a loyal heart,\nHufflepuff welcomes it — it's the kindest art! 🦡`
            : `Oh ho! A bold deed for brave Gryffindor!\nThe lion roars — knocking at the door! 🦁`);

    // Stream, one token at a time
    let i = 0;
    const interval = setInterval(() => {
      if (ac.signal.aborted) {
        clearInterval(interval);
        return;
      }
      if (i < fullText.length) {
        setRhymeText((prev) => prev + fullText[i]);
        i++;
      } else {
        clearInterval(interval);
        // Determine house from the text (stub)
        const h: House = fullText.includes("🐍")
          ? "slytherin"
          : fullText.includes("🦅")
            ? "ravenclaw"
            : fullText.includes("🦡")
              ? "hufflepuff"
              : "gryffindor";
        setHouse(h);
        setConfidence(0.85);
        setRevealing(true);
      }
    }, 35); // ~28 chars/sec typing speed

    return () => {
      clearInterval(interval);
      ac.abort();
    };
  }, [open, toolName, toolDescription, userPreference]);

  const handleContinue = useCallback(() => {
    setDone(true);
    setOpen(false);
    if (house) onDone(house, confidence);
  }, [house, confidence, onDone]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Sorting Hat"
    >
      <div
        className={cn(
          "relative mx-4 w-full max-w-md rounded-2xl border p-6 shadow-2xl transition-all duration-500",
          revealing
            ? `border-opacity-80 shadow-lg`
            : "border-opacity-30",
        )}
        style={{
          background:
            "radial-gradient(ellipse at top, #1a1a2e 0%, #0f0f1a 100%)",
          borderColor: house ? HOUSE_COLORS[house] : "#4b5563",
        }}
      >
        {/* Header */}
        <div className="mb-4 text-center">
          <h2 className="text-xl font-bold text-amber-100">
            🎩 The Sorting Hat
          </h2>
          <p className="mt-1 text-sm text-gray-400">
            Classifying: <code className="text-amber-300">{toolName}</code>
          </p>
        </div>

        {/* Animated Hat */}
        <div className="mb-4 flex justify-center">
          <div className="animate-hat-tilt text-6xl">
            🎩
          </div>
        </div>

        {/* Rhyming monologue (typed effect) */}
        <div
          className="mb-4 min-h-[120px] rounded-lg bg-black/30 p-4 font-mono text-sm leading-relaxed text-gray-200"
          aria-live="polite"
        >
          {rhymeText || (
            <span className="text-gray-500 italic">
              The Hat is thinking…
            </span>
          )}
          {!done && (
            <span className="animate-pulse text-amber-400">|</span>
          )}
        </div>

        {/* House reveal */}
        {revealing && house && (
          <div
            className="mb-4 animate-fade-in text-center"
            style={{ animationDuration: "0.6s" }}
          >
            <div className="mb-2 text-4xl">
              {HOUSE_EMOJIS[house]}
            </div>
            <p
              className="text-lg font-bold tracking-wide"
              style={{ color: HOUSE_COLORS[house] }}
            >
              {house.toUpperCase()}
            </p>
            <p className="mt-1 text-sm text-gray-400">
              Confidence: {(confidence * 100).toFixed(0)}%
            </p>
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-2">
          <button
            disabled={!revealing}
            onClick={handleContinue}
            className={cn(
              "rounded-lg px-5 py-2 text-sm font-semibold transition-all",
              revealing
                ? "cursor-pointer bg-amber-600 text-white hover:bg-amber-500"
                : "cursor-not-allowed bg-gray-700 text-gray-400",
            )}
          >
            Continue →
          </button>
        </div>

        {/* CSS animations */}
        <style>{`
          @keyframes hat-tilt {
            0%, 100% { transform: rotate(0deg); }
            25%      { transform: rotate(8deg); }
            75%      { transform: rotate(-6deg); }
          }
          @keyframes fade-in {
            from { opacity: 0; transform: translateY(8px); }
            to   { opacity: 1; transform: translateY(0); }
          }
          .animate-hat-tilt { animation: hat-tilt 2.5s ease-in-out infinite; }
          .animate-fade-in  { animation: fade-in 0.6s ease-out forwards; }
        `}</style>
      </div>
    </div>
  );
}
