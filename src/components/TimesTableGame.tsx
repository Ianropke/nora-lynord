import { useState, useEffect, useMemo } from "react";
import { ArrowLeft, Check, RotateCcw, Volume2, Lightbulb, Flame } from "lucide-react";
import confetti from "canvas-confetti";
import { shuffle } from "../utils/shuffle";
import { playCorrectSound, playWrongSound } from "../hooks/useAudio";
import { Pokeball, MultiplicationArrayVisual } from "./VisualParts";

function speakQuestion(text: string) {
  if (!("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const formatted = text
      .replace(/×|\*/g, " gange ")
      .replace(/\+/g, " plus ")
      .replace(/-/g, " minus ")
      .replace(/=/g, " er ");
    const utterance = new SpeechSynthesisUtterance(formatted);
    utterance.lang = "da-DK";
    utterance.rate = 0.85;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis errors
  }
}

interface Question {
  question: string;
  answer: number;
  options: number[];
  rows: number;
  cols: number;
  sequence?: (number | string)[];
}

interface TimesTableGameProps {
  tableId: number;
  mode: "mult" | "count" | "mixed";
  onBack: () => void;
  onComplete: () => void;
}

export function TimesTableGame({ tableId, mode, onBack, onComplete }: TimesTableGameProps) {
  const [index, setIndex] = useState(0);
  const [options, setOptions] = useState<number[]>([]);
  const [shakeId, setShakeId] = useState<number | null>(null);
  const [correct, setCorrect] = useState<number | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [combo, setCombo] = useState(0);
  const [showArray, setShowArray] = useState(false);
  const [finished, setFinished] = useState(false);

  // Generate 10 questions
  const questions = useMemo(() => {
    const qs: Question[] = [];

    if (mode === "mixed") {
      // Interleaved practice across tables 2..10 (proven superior to blocked-only practice!)
      const pairs: [number, number][] = [];
      for (let t = 2; t <= 10; t++) {
        for (let m = 2; m <= 10; m++) {
          pairs.push([m, t]);
        }
      }
      const chosen = shuffle(pairs).slice(0, 10);
      for (const [m, t] of chosen) {
        const answer = m * t;
        const opts = new Set<number>([answer]);
        while (opts.size < 4) {
          const offset = Math.random() > 0.5 ? t : Math.floor(Math.random() * 5) + 1;
          const wrongAns = answer + (Math.random() > 0.5 ? offset : -offset);
          if (wrongAns > 0 && wrongAns !== answer) opts.add(wrongAns);
        }
        qs.push({
          question: `${m} × ${t}`,
          answer,
          options: Array.from(opts),
          rows: m,
          cols: t,
        });
      }
      return qs;
    }

    for (let i = 1; i <= 10; i++) {
      const answer = i * tableId;
      const opts = new Set<number>();
      opts.add(answer);

      while (opts.size < 4) {
        let wrongAns = 0;

        if (mode === "count") {
          const candidateMultipliers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter(
            (m) => m !== i && !opts.has(m * tableId)
          );
          if (candidateMultipliers.length > 0) {
            const randomM = candidateMultipliers[Math.floor(Math.random() * candidateMultipliers.length)];
            if (randomM !== undefined) wrongAns = randomM * tableId;
          } else {
            wrongAns = answer + (opts.size + 1) * tableId;
          }
        } else {
          const isCommonError = Math.random() > 0.5;
          if (isCommonError) {
            const wrongI = i + (Math.random() > 0.5 ? 1 : -1);
            wrongAns = (wrongI > 0 ? wrongI : 2) * tableId;
          } else {
            const offset = Math.floor(Math.random() * 5) + 1;
            wrongAns = answer + (Math.random() > 0.5 ? offset : -offset);
          }
        }

        if (wrongAns > 0 && wrongAns !== answer && !opts.has(wrongAns)) {
          opts.add(wrongAns);
        }
      }

      if (mode === "mult") {
        qs.push({
          question: `${i} × ${tableId}`,
          answer,
          options: Array.from(opts),
          rows: i,
          cols: tableId,
        });
      } else {
        const start = Math.max(1, Math.min(6, i - Math.floor(Math.random() * 5)));
        const sequence: (number | string)[] = [];
        for (let j = 0; j < 5; j++) {
          const currentMult = start + j;
          sequence.push(currentMult === i ? "?" : currentMult * tableId);
        }
        qs.push({
          question: "Hvad mangler i rækken?",
          answer,
          options: Array.from(opts),
          rows: i,
          cols: tableId,
          sequence,
        });
      }
    }
    return shuffle(qs);
  }, [tableId, mode]);

  useEffect(() => {
    if (!finished && questions.length > 0) {
      const q = questions[index];
      if (!q) return;
      setOptions(shuffle(q.options));
      setCorrect(null);
      setShakeId(null);
      setShowArray(false);
    }
  }, [index, questions, finished]);

  const question = questions[index] ?? questions[0]!;

  const handlePick = (picked: number) => {
    if (correct !== null) return;

    if (picked === question.answer) {
      setCorrect(picked);
      setCombo((c) => c + 1);
      playCorrectSound();

      confetti({
        particleCount: 22,
        spread: 45,
        origin: { y: 0.6 },
        colors: ["#FACC15", "#34d399", "#A855F7"],
      });

      setTimeout(() => {
        if (index < questions.length - 1) {
          setIndex((i) => i + 1);
        } else {
          if (mistakes === 0) {
            const duration = 2200;
            const end = Date.now() + duration;
            const fire = () => {
              confetti({
                particleCount: 70,
                spread: 100,
                origin: { x: Math.random(), y: Math.random() * 0.5 },
                colors: ["#FACC15", "#EF4444", "#38BDF8", "#34D399", "#A855F7"],
              });
              if (Date.now() < end) requestAnimationFrame(fire);
            };
            fire();
          }
          setFinished(true);
        }
      }, 800);
    } else {
      setShakeId(picked);
      setCombo(0);
      setMistakes((m) => m + 1);
      setShowArray(true); // Show CRA multiplication array automatically on slip!
      playWrongSound();
      setTimeout(() => setShakeId(null), 500);
    }
  };

  if (finished) {
    const perfect = mistakes === 0;
    return (
      <div className="min-h-full px-4 py-6 flex flex-col items-center justify-center">
        <div className="glass-strong rounded-3xl p-8 text-center max-w-sm animate-pop-in border border-white/20">
          {perfect ? (
            <div className="animate-catch-bounce inline-block mb-4">
              <Pokeball size={64} />
            </div>
          ) : (
            <span className="text-6xl block mb-4">🧠</span>
          )}
          <h2 className="text-3xl font-black mb-2">
            {perfect
              ? mode === "mixed"
                ? "Lyn-Duel Klaret!"
                : `${tableId}-tabellen er klaret!`
              : "Godt kæmpet!"}
          </h2>
          <p className="text-white/75 text-sm font-semibold mb-6">
            {perfect
              ? mode === "mixed"
                ? "Utroligt! Du klarede 10 blandede gangestykker helt uden fejl! ⚡"
                : `Flot klaret! Du fik 10 stjerner for ${mode === "count" ? "tælleremsen" : "gange-mesteren"}!`
              : `Du havde ${mistakes} øve-fejl. Brug Gange-Gitteret og prøv igen for guld-medaljen!`}
          </p>
          <div className="flex gap-3 justify-center">
            {perfect ? (
              <button
                onClick={onComplete}
                className="btn-touch bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-2xl px-6 py-3 font-black flex items-center gap-2 shadow-lg hover:brightness-110 active:scale-95 transition-all"
              >
                <Check className="w-5 h-5" /> Få 10 ⭐
              </button>
            ) : (
              <button
                onClick={onBack}
                className="btn-touch glass text-white rounded-2xl px-5 py-3 font-bold flex items-center gap-2 shadow-lg"
              >
                Tilbage
              </button>
            )}

            {!perfect && (
              <button
                onClick={() => {
                  setIndex(0);
                  setMistakes(0);
                  setCombo(0);
                  setFinished(false);
                }}
                className="btn-touch bg-gradient-to-r from-purple-600 to-pink-500 text-white rounded-2xl px-5 py-3 font-black flex items-center gap-2 shadow-lg hover:brightness-110"
              >
                <RotateCcw className="w-4 h-4" />
                Prøv igen
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!question) return null;

  return (
    <div className="min-h-full px-4 py-5 flex flex-col max-w-lg mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 animate-slide-up">
        <button
          onClick={onBack}
          aria-label="Gå tilbage"
          className="btn-touch glass rounded-full p-3 hover:bg-white/20 transition-colors"
        >
          <ArrowLeft className="w-6 h-6 text-white" />
        </button>

        <div className="flex items-center gap-2">
          <span className="text-white/75 font-bold text-xs sm:text-sm">
            {mode === "count"
              ? "🏃‍♂️ Tælleremse"
              : mode === "mixed"
              ? "⚡ Blandet Duel"
              : "⚔️ Gange-Mester"}{" "}
            · {index + 1} / {questions.length}
          </span>
          {combo >= 2 && (
            <span className="bg-amber-400 text-slate-950 px-2 py-0.5 rounded-full text-xs font-black flex items-center gap-0.5">
              <Flame className="w-3 h-3 fill-current" /> x{combo}
            </span>
          )}
        </div>

        <button
          onClick={() => setShowArray((a) => !a)}
          className={`btn-touch px-3 py-1.5 rounded-full text-xs font-extrabold flex items-center gap-1 border ${
            showArray
              ? "bg-purple-400/30 border-purple-300 text-purple-100"
              : "glass border-white/15 text-white/80"
          }`}
          aria-pressed={showArray}
        >
          <Lightbulb className="w-3.5 h-3.5 text-amber-300" />
          Gitter
        </button>
      </div>

      {/* Progress bar */}
      <div className="w-full h-2.5 rounded-full bg-white/10 mb-6 overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-purple-400 to-pink-500 transition-all duration-500"
          style={{ width: `${((index + 1) / questions.length) * 100}%` }}
        />
      </div>

      {/* Question */}
      <div className="flex-1 flex flex-col items-center justify-center gap-4">
        <div className="animate-pop-in text-center w-full flex flex-col items-center gap-3">
          {mode !== "count" ? (
            <>
              <div className="glass-strong rounded-[2.5rem] px-10 py-8 flex flex-col items-center border border-white/20 shadow-2xl">
                <span className="text-6xl sm:text-7xl font-black tracking-wide text-white drop-shadow-md whitespace-nowrap">
                  {question.question}
                </span>
              </div>
              <button
                onClick={() => speakQuestion(question.question)}
                className="btn-touch glass px-4 py-2 rounded-full text-white/85 hover:text-white text-xs font-bold flex items-center gap-2 border border-white/15"
              >
                <Volume2 className="w-4 h-4 text-purple-300" />
                <span>Hør opgaven</span>
              </button>
            </>
          ) : (
            <div className="flex flex-col items-center gap-3 w-full">
              <div className="glass-strong rounded-[2rem] p-4 sm:p-6 flex justify-center items-center gap-0.5 sm:gap-2 border border-white/20 shadow-2xl w-full overflow-hidden">
                {question.sequence?.map((num, idx) => {
                  const isGap = num === "?";
                  return (
                    <div key={idx} className="flex items-center">
                      <div
                        className={`rounded-xl sm:rounded-2xl w-11 h-11 sm:w-14 sm:h-14 flex items-center justify-center text-base sm:text-2xl font-black transition-all duration-300 ${
                          isGap
                            ? correct !== null
                              ? "bg-emerald-500 text-white scale-110 border-2 border-emerald-300"
                              : "bg-purple-900/50 border-2 border-dashed border-purple-300 text-purple-200 animate-pulse"
                            : "bg-white/10 text-white border border-white/15"
                        }`}
                      >
                        {isGap && correct !== null ? correct : num}
                      </div>
                      {idx < 4 && (
                        <span className="text-white/25 text-xs sm:text-base font-black mx-0.5 sm:mx-1.5">➔</span>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="flex items-center gap-3">
                <p className="text-white/80 font-bold text-sm">Hvad skal stå i stedet for ?</p>
                <button
                  onClick={() => {
                    const spoken = (question.sequence || [])
                      .map((s) => (s === "?" ? "hvad" : s))
                      .join(" ");
                    speakQuestion(`Tæl med ${tableId}-tabellen: ${spoken}`);
                  }}
                  className="btn-touch glass p-2 rounded-full text-white/85 border border-white/15"
                  title="Hør remsen"
                >
                  <Volume2 className="w-4 h-4 text-purple-300" />
                </button>
              </div>
            </div>
          )}

          {showArray && <MultiplicationArrayVisual rows={question.rows} cols={question.cols} />}
        </div>

        {/* Options */}
        <div className="grid grid-cols-2 gap-4 w-full px-1 mt-auto pb-4">
          {options.map((opt, i) => {
            const isCorrectPick = correct === opt;
            const isShaking = shakeId === opt;
            return (
              <button
                key={`${index}-${opt}-${i}`}
                onClick={() => handlePick(opt)}
                className={`
                  btn-touch rounded-3xl py-6 text-4xl font-black
                  transition-all duration-200 border-b-4
                  ${
                    isCorrectPick
                      ? "bg-emerald-500 border-emerald-700 text-white scale-105 shadow-xl"
                      : isShaking
                      ? "bg-rose-500 border-rose-700 text-white animate-shake"
                      : "bg-white border-slate-300 text-purple-950 hover:bg-slate-50 active:border-b-0 active:translate-y-1"
                  }
                `}
                disabled={correct !== null}
              >
                {opt}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
