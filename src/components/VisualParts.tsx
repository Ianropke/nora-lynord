import React from "react";
import { splitIntoSyllables } from "../utils/danishPhonics";
import { getCompanionEvolution, type CompanionId } from "../utils/spacedRepetition";

/**
 * Glossy Pokéball SVG used consistently across the entire app.
 */
export function Pokeball({ className = "", size = 24 }: { className?: string; size?: number }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} aria-hidden="true">
      <circle cx="50" cy="50" r="46" fill="#EF4444" stroke="#1E293B" strokeWidth="5" />
      <path d="M4,50 A46,46 0 0,0 96,50 Z" fill="#F8FAFC" stroke="#1E293B" strokeWidth="5" />
      <path d="M18,24 A38,38 0 0,1 54,12" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="5" strokeLinecap="round" />
      <rect x="4" y="46" width="92" height="8" fill="#1E293B" />
      <circle cx="50" cy="50" r="15" fill="#F8FAFC" stroke="#1E293B" strokeWidth="5" />
      <circle cx="50" cy="50" r="7" fill="#38BDF8" />
    </svg>
  );
}

/**
 * Circular SVG progress gauge for Daily Mission & Companion evolution.
 */
export function ProgressRing({
  percent,
  size = 56,
  strokeWidth = 5,
  color = "#FACC15",
  trackColor = "rgba(255,255,255,0.14)",
  children,
}: {
  percent: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  trackColor?: string;
  children?: React.ReactNode;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 0.5s ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  );
}

/**
 * Renders a Danish word with optional "Stavelses-briller" (Syllable Color-Coding)
 * based on Science of Reading / Orthographic Mapping research.
 */
const SYLLABLE_PALETTE_DARK = [
  "text-amber-300",
  "text-sky-300",
  "text-emerald-300",
  "text-pink-300",
];

const SYLLABLE_PALETTE_LIGHT = [
  "text-rose-700",
  "text-blue-700",
  "text-emerald-700",
  "text-purple-700",
];

export function SyllableWord({
  word,
  showSyllables,
  surface = "dark",
  className = "",
}: {
  word: string;
  showSyllables: boolean;
  surface?: "dark" | "light";
  className?: string;
}) {
  if (!showSyllables) {
    return <span className={className}>{word}</span>;
  }

  const syllables = splitIntoSyllables(word);
  if (syllables.length <= 1) {
    return <span className={className}>{word}</span>;
  }

  const palette = surface === "dark" ? SYLLABLE_PALETTE_DARK : SYLLABLE_PALETTE_LIGHT;

  return (
    <span className={className} aria-label={word}>
      {syllables.map((syl, idx) => (
        <React.Fragment key={`${syl}-${idx}`}>
          <span className={palette[idx % palette.length]}>{syl}</span>
          {idx < syllables.length - 1 && (
            <span
              className={surface === "dark" ? "text-white/35 mx-0.5" : "text-gray-400 mx-0.5"}
              aria-hidden="true"
            >
              ·
            </span>
          )}
        </React.Fragment>
      ))}
    </span>
  );
}

/**
 * Evolving Pokémon Companion Avatar badge with stage ring.
 */
export function CompanionBadge({
  companionId,
  stars,
  size = "md",
}: {
  companionId: CompanionId;
  stars: number;
  size?: "sm" | "md" | "lg";
}) {
  const { current, progressToNext } = getCompanionEvolution(companionId, stars);
  const dim = size === "sm" ? 44 : size === "lg" ? 76 : 58;
  const emojiSize = size === "sm" ? "text-xl" : size === "lg" ? "text-4xl" : "text-2xl";

  return (
    <ProgressRing percent={progressToNext} size={dim} strokeWidth={size === "sm" ? 3 : 4} color="#FACC15">
      <div
        className={`rounded-full bg-gradient-to-br ${current.auraClass} flex items-center justify-center shadow-lg`}
        style={{ width: dim - 10, height: dim - 10 }}
      >
        <span className={`${emojiSize} drop-shadow-sm`} role="img" aria-label={current.name}>
          {current.emoji}
        </span>
      </div>
    </ProgressRing>
  );
}

/**
 * CRA (Concrete-Representational-Abstract) Visual Math Scaffold for MathQuiz.
 * Parses simple "a + b" or "a - b" expressions and renders:
 * - Ten-Frame (10-ramme) orbs when result & operands are <= 20
 * - Step-by-step Number Line / Bridge-to-10 breakdown for larger numbers
 */
export function MathVisualScaffold({ expression }: { expression: string }) {
  const addMatch = expression.match(/^\s*(\d+)\s*\+\s*(\d+)\s*$/);
  const subMatch = expression.match(/^\s*(\d+)\s*-\s*(\d+)\s*$/);

  if (addMatch) {
    const a = Number(addMatch[1]);
    const b = Number(addMatch[2]);
    const sum = a + b;

    // Concrete Ten-Frame representation for sums <= 20
    if (sum <= 20) {
      const frames = sum > 10 ? 2 : 1;
      const totalCells = frames * 10;
      const bridgeNeed = a < 10 && sum > 10 ? 10 - a : 0;

      return (
        <div className="glass rounded-2xl p-4 w-full max-w-sm border border-sky-400/30 bg-sky-950/40 animate-pop-in">
          <p className="text-xs font-extrabold text-sky-200 mb-2 text-center">
            💡 10-Ramme: Tæl prikkerne sammen!
          </p>
          <div className="space-y-2">
            {Array.from({ length: frames }).map((_, frameIdx) => (
              <div key={frameIdx} className="grid grid-cols-5 gap-1.5 bg-slate-900/60 p-2 rounded-xl border border-white/10">
                {Array.from({ length: 10 }).map((__, cellIdx) => {
                  const globalIdx = frameIdx * 10 + cellIdx;
                  const isA = globalIdx < a;
                  const isB = globalIdx >= a && globalIdx < sum;
                  return (
                    <div
                      key={cellIdx}
                      className={`h-6 rounded-full flex items-center justify-center transition-all ${
                        isA
                          ? "bg-gradient-to-br from-sky-400 to-blue-500 shadow-[0_0_8px_rgba(56,189,248,0.6)]"
                          : isB
                          ? "bg-gradient-to-br from-amber-300 to-orange-500 shadow-[0_0_8px_rgba(251,191,36,0.6)]"
                          : "bg-white/5 border border-white/10"
                      }`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
          {bridgeNeed > 0 && (
            <p className="text-[11px] text-amber-200 font-bold text-center mt-2">
              Smart trick (10&apos;er-ven): {a} + {bridgeNeed} = 10, og så +{b - bridgeNeed} mere!
            </p>
          )}
          {totalCells === 10 && (
            <p className="text-[11px] text-sky-200/80 font-semibold text-center mt-2">
              Blå = {a} · Gule = {b}
            </p>
          )}
        </div>
      );
    }

    // Decompose tens and ones for larger addition
    const aTens = Math.floor(a / 10) * 10;
    const aOnes = a % 10;
    const bTens = Math.floor(b / 10) * 10;
    const bOnes = b % 10;
    return (
      <div className="glass rounded-2xl p-4 w-full max-w-sm border border-sky-400/30 bg-sky-950/40 animate-pop-in text-center">
        <p className="text-xs font-extrabold text-sky-200 mb-1.5">
          💡 Del op i tiere og enere!
        </p>
        <p className="text-sm font-bold text-white/90">
          {aTens > 0 || bTens > 0
            ? `Tiere: ${aTens} + ${bTens} = ${aTens + bTens} · Enere: ${aOnes} + ${bOnes} = ${aOnes + bOnes}`
            : `Start ved ${a} og hop ${b} skridt frem på tallinjen!`}
        </p>
      </div>
    );
  }

  if (subMatch) {
    const a = Number(subMatch[1]);
    const b = Number(subMatch[2]);
    if (a <= 20) {
      const remaining = Math.max(0, a - b);
      const frames = a > 10 ? 2 : 1;
      return (
        <div className="glass rounded-2xl p-4 w-full max-w-sm border border-sky-400/30 bg-sky-950/40 animate-pop-in">
          <p className="text-xs font-extrabold text-sky-200 mb-2 text-center">
            💡 10-Ramme: Vi starter med {a} og streger {b} over!
          </p>
          <div className="space-y-2">
            {Array.from({ length: frames }).map((_, frameIdx) => (
              <div key={frameIdx} className="grid grid-cols-5 gap-1.5 bg-slate-900/60 p-2 rounded-xl border border-white/10">
                {Array.from({ length: 10 }).map((__, cellIdx) => {
                  const globalIdx = frameIdx * 10 + cellIdx;
                  const isKept = globalIdx < remaining;
                  const isCrossed = globalIdx >= remaining && globalIdx < a;
                  return (
                    <div
                      key={cellIdx}
                      className={`h-6 rounded-full flex items-center justify-center text-xs font-black ${
                        isKept
                          ? "bg-gradient-to-br from-emerald-400 to-teal-500 shadow-[0_0_8px_rgba(52,211,153,0.5)]"
                          : isCrossed
                          ? "bg-rose-500/30 border border-rose-400/60 text-rose-200"
                          : "bg-white/5 border border-white/10"
                      }`}
                    >
                      {isCrossed ? "×" : ""}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          <p className="text-[11px] text-emerald-200/90 font-bold text-center mt-2">
            Hvor mange grønne prikker er der tilbage?
          </p>
        </div>
      );
    }

    return (
      <div className="glass rounded-2xl p-4 w-full max-w-sm border border-sky-400/30 bg-sky-950/40 animate-pop-in text-center">
        <p className="text-xs font-extrabold text-sky-200 mb-1.5">
          💡 Tallinje-trick: Hop baglæns!
        </p>
        <p className="text-sm font-bold text-white/90">
          Start ved {a} og træk først tierne fra, derefter enerne ({b} i alt).
        </p>
      </div>
    );
  }

  // Fallback for 3-number expressions or equations with ?
  return (
    <div className="glass rounded-2xl p-4 w-full max-w-sm border border-sky-400/30 bg-sky-950/40 animate-pop-in text-center">
      <p className="text-xs font-extrabold text-sky-200 mb-1">
        💡 Mester-strategi
      </p>
      <p className="text-sm font-bold text-white/90">
        Regn ét skridt ad gangen — eller prøv hvilket tal der får begge sider til at passe!
      </p>
    </div>
  );
}

/**
 * CRA Visual Multiplication Array for TimesTableGame.
 * Displays `rows` groups of `cols` glowing orbs so Nora *sees* the structure of multiplication.
 */
export function MultiplicationArrayVisual({
  rows,
  cols,
}: {
  rows: number;
  cols: number;
}) {
  // Keep grid visually crisp even for tables 11-20
  const showDotGrid = rows <= 10 && cols <= 10;

  if (!showDotGrid) {
    const splitA = Math.min(10, cols);
    const splitB = cols - splitA;
    return (
      <div className="glass rounded-2xl p-4 w-full max-w-sm border border-purple-400/30 bg-purple-950/40 animate-pop-in text-center">
        <p className="text-xs font-extrabold text-purple-200 mb-1.5">
          💡 Del tabellen op (Distributiv strategi)
        </p>
        <p className="text-sm font-bold text-white">
          {rows} × {cols} = ({rows} × {splitA}) + ({rows} × {splitB})
        </p>
        <p className="text-xs text-purple-200/80 mt-1">
          = {rows * splitA} + {rows * splitB}
        </p>
      </div>
    );
  }

  return (
    <div className="glass rounded-2xl p-4 w-full max-w-sm border border-purple-400/30 bg-purple-950/40 animate-pop-in">
      <p className="text-xs font-extrabold text-purple-200 mb-2 text-center">
        💡 Gange-Gitter: {rows} rækker med {cols} i hver
      </p>
      <div className="flex flex-col items-center gap-1.5 bg-slate-900/60 p-3 rounded-xl border border-white/10">
        {Array.from({ length: rows }).map((_, rIdx) => (
          <div key={rIdx} className="flex items-center gap-1.5">
            {Array.from({ length: cols }).map((__, cIdx) => (
              <div
                key={cIdx}
                className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-gradient-to-br from-fuchsia-400 to-purple-500 shadow-[0_0_6px_rgba(217,70,239,0.55)]"
              />
            ))}
          </div>
        ))}
      </div>
      <p className="text-[11px] text-purple-200/80 font-semibold text-center mt-2">
        Tæl {rows} gange med {cols} ({Array.from({ length: Math.min(rows, 5) }, (_, i) => (i + 1) * cols).join(", ")}
        {rows > 5 ? ", ..." : ""})
      </p>
    </div>
  );
}
