"use client";

import { cn } from "@/lib/utils";
import type { LoaderProps } from "@/components/ai-elements/loader";

/**
 * Golden Snitch Loader — replaces the default spinner
 * for Gryffindor-classified tool calls.
 *
 * Animated golden sphere with silver wings,
 * zigzag flight path across the chat window.
 *
 * Usage (in chat message tool-call UI):
 *   {toolHouse === "gryffindor" ? <SnitchLoader /> : <Loader />}
 */
export function SnitchLoader({ className, size = 32 }: LoaderProps) {
  return (
    <div
      className={cn(
        "relative inline-flex items-center justify-center",
        className,
      )}
      style={{ width: size * 2.5, height: size }}
      role="status"
      aria-label="Tool executing…"
    >
      {/* Golden sphere body */}
      <div
        className="absolute rounded-full bg-gradient-to-br from-yellow-300 to-yellow-600 "
        style={{
          width: size,
          height: size,
          boxShadow: "0 0 8px 2px rgba(250, 204, 21, 0.6)",
          zIndex: 2,
        }}
      />

      {/* Left wing */}
      <div
        className="absolute left-[-6px] top-1/2 -translate-y-1/2 animate-snitch-flutter"
        style={{
          width: size * 0.7,
          height: size * 0.55,
          background:
            "linear-gradient(135deg, #e5e7eb 0%, #fafafa 40%, #d1d5db 100%)",
          borderRadius: "60% 0 0 60%",
          transformOrigin: "right center",
          animationDuration: "0.15s",
          zIndex: 1,
        }}
      />

      {/* Right wing */}
      <div
        className="absolute right-[-6px] top-1/2 -translate-y-1/2 animate-snitch-flutter"
        style={{
          width: size * 0.7,
          height: size * 0.55,
          background:
            "linear-gradient(225deg, #e5e7eb 0%, #fafafa 40%, #d1d5db 100%)",
          borderRadius: "0 60% 60% 0",
          transformOrigin: "left center",
          animationDuration: "0.15s",
          animationDelay: "0.075s",
          zIndex: 1,
        }}
      />

      {/* Glow shimmer */}
      <div
        className="absolute inset-0 rounded-full animate-ping-slow opacity-30"
        style={{
          background:
            "radial-gradient(circle, rgba(250,204,21,0.4) 0%, transparent 70%)",
        }}
      />

      {/* Zigzag flight animation (CSS) */}
      <style>{`
        @keyframes snitch-flight {
          0%   { transform: translate(0, 0) rotate(0deg); }
          15%  { transform: translate(18px, -12px) rotate(15deg); }
          30%  { transform: translate(-10px, 8px) rotate(-10deg); }
          50%  { transform: translate(22px, -6px) rotate(20deg); }
          70%  { transform: translate(-14px, 14px) rotate(-18deg); }
          85%  { transform: translate(8px, -10px) rotate(12deg); }
          100% { transform: translate(0, 0) rotate(0deg); }
        }
        @keyframes snitch-flutter {
          0%, 100% { transform: rotate(0deg) scaleY(1); }
          50%       { transform: rotate(25deg) scaleY(0.7); }
        }
        @keyframes ping-slow {
          0%   { transform: scale(0.8); opacity: 0.4; }
          80%  { transform: scale(1.6); opacity: 0; }
          100% { transform: scale(1.6); opacity: 0; }
        }
        .animate-snitch-flight  { animation: snitch-flight 2.2s ease-in-out infinite; }
        .animate-snitch-flutter { animation: snitch-flutter 0.15s ease-in-out infinite alternate; }
        .animate-ping-slow { animation: ping-slow 1.8s cubic-bezier(0,0,0.2,1) infinite; }
      `}</style>
    </div>
  );
}

/**
 * CSS module — Scoped Snitch animation keyframes.
 * Import this in your global CSS or component-scoped CSS module.
 */
export const snitchStyles = `
@keyframes snitch-flight {
  0%   { translate: 0px 0px; rotate: 0deg; }
  15%  { translate: 18px -12px; rotate: 15deg; }
  30%  { translate: -10px 8px; rotate(-10deg); }
  50%  { translate: 22px -6px; rotate: 20deg); }
  70%  { translate: -14px 14px; rotate(-18deg); }
  85%  { translate: 8px -10px; rotate(12deg); }
  100% { translate: 0px 0px; rotate: 0deg; }
}
@keyframes snitch-flutter {
  0%, 100% { rotate(0deg) scaleY(1); }
  50%       { rotate(25deg) scaleY(0.7); }
}
.snitch-body {
  animation: snitch-flight 2.2s ease-in-out infinite;
}
.snitch-left-wing, .snitch-right-wing {
  animation: snitch-flutter 0.15s ease-in-out infinite alternate;
}
`;
