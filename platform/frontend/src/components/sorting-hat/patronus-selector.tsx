"use client";

import { useState, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import type { PatronusForm } from "./types";

/**
 * Patronus Selector — Settings page component.
 *
 * Shows the user's deterministic Patronus form,
 * with a Canvas animation (floating animal silhouette).
 *
 * Props:
 *  - `userId`: the Archestra user ID (determines Patronus form)
 *  - `corporeal`: whether the Patronus is fully formed
 *  - `onTrain`: callback when user clicks "Train my Patronus"
 */
interface PatronusSelectorProps {
  userId: string;
  corporeal: boolean;
  onTrain: () => void;
  className?: string;
}

/* ── Deterministic Patronus form (mirrors backend logic) ── */

const PATRONUS_FORMS: PatronusForm[] = [
  "otter", "stag", "doe", "phoenix", "hare",
  "goat", "fish", "horse", "swan", "lynx",
  "wolf", "eagle", "badger", "snake", "lion",
  "raven", "boar",
];

function hashUserId(userId: string): number {
  let hash = 5381;
  for (let i = 0; i < userId.length; i++) {
    hash = ((hash << 5) + hash + userId.charCodeAt(i)) | 0;
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getPatronusForm(userId: string): PatronusForm {
  const seed = hashUserId(userId);
  const rng = mulberry32(seed);
  return PATRONUS_FORMS[Math.floor(rng() * PATRONUS_FORMS.length)]!;
}

/* ── Emoji map for each form ── */

const FORM_EMOJI: Record<PatronusForm, string> = {
  otter: "🦦", stag: "🦌", doe: "🦌", phoenix: "🔥",
  hare: "🐇", goat: "🐐", fish: "🐟", horse: "🐎",
  swan: "🦢", lynx: "🐱", wolf: "🐺", eagle: "🦅",
  badger: "🦡", snake: "🐍", lion: "🦁", raven: "🦅",
  boar: "🐗",
};

/* ── Canvas animation ── */

function usePatronusCanvas(
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  form: PatronusForm,
  corporeal: boolean,
) {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let t = 0;

    const render = () => {
      t++;
      ctx.clearRect(0, 0, canvas!.width, canvas!.height);

      const cx = canvas!.width / 2;
      const cy = canvas!.height / 2;

      if (corporeal) {
        // Full animal: draw emoji scaled + floating
        const floatY = Math.sin(t * 0.02) * 8;
        ctx.font = "48px serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(FORM_EMOJI[form] ?? "✨", cx, cy + floatY);
      } else {
        // Non-corporeal: silver mist particles
        for (let i = 0; i < 18; i++) {
          const angle = (t + i * 20) * 0.04;
          const r = 30 + Math.sin(t * 0.03 + i) * 12;
          const px = cx + Math.cos(angle) * r;
          const py = cy + Math.sin(angle) * r + Math.sin(t * 0.02 + i) * 6;
          const alpha = 0.25 + 0.25 * Math.sin(t * 0.05 + i);
          ctx.beginPath();
          ctx.arc(px, py, 3, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(200,210,255,${alpha})`;
          ctx.fill();
        }
      }

      animId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animId);
  }, [canvasRef, form, corporeal]);
}

/* ── Component ── */

export function PatronusSelector({
  userId,
  corporeal,
  onTrain,
  className,
}: PatronusSelectorProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const form = getPatronusForm(userId);
  const [trained, setTrained] = useState(corporeal);

  usePatronusCanvas(canvasRef, form, trained);

  const handleTrain = () => {
    setTrained(true);
    onTrain();
  };

  return (
    <div
      className={cn(
        "rounded-2xl border p-6 transition-colors",
        trained
          ? "border-green-600/40 bg-green-950/20"
          : "border-gray-700 bg-gray-900/40",
        className,
      )}
    >
      <h3 className="mb-1 text-lg font-semibold text-gray-100">
        🏰 Your Patronus
      </h3>
      <p className="mb-4 text-sm text-gray-400">
        Your Patronus form is deterministically derived from your user ID.
        Train it to make it <strong>corporeal</strong> (fully formed).
      </p>

      <div className="mb-4 flex flex-col items-center gap-4 sm:flex-row sm:items-start">
        {/* Canvas animation */}
        <canvas
          ref={canvasRef}
          width={160}
          height={160}
          className="rounded-xl border border-gray-700 bg-black/30"
          aria-label={`Patronus form: ${form}, ${trained ? "corporeal" : "non-corporeal"}`}
        />

        {/* Details */}
        <div className="flex-1">
          <p className="text-sm text-gray-400">Form</p>
          <p className="text-xl font-bold capitalize text-gray-100">
            {FORM_EMOJI[form]} {form}
          </p>

          <p className="mt-3 text-sm text-gray-400">Status</p>
          <p className="text-sm">
            {trained ? (
              <span className="font-semibold text-green-400">
                ✅ Corporeal — your Patronus can guard against Slytherin tools!
              </span>
            ) : (
              <span className="font-semibold text-amber-400">
                ⚠️ Non-corporeal — Slytherin tools will be blocked.
              </span>
            )}
          </p>
        </div>
      </div>

      {/* Train button */}
      {!trained && (
        <button
          onClick={handleTrain}
          className="w-full rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-500"
        >
          ✨ Train my Patronus
        </button>
      )}
      {trained && (
        <p className="text-center text-sm text-green-400">
          🎉 Your Patronus is now fully formed!
        </p>
      )}
    </div>
  );
}
