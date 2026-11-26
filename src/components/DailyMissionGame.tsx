import { useState, useEffect, useMemo, useRef } from "react";
import { ArrowLeft, Volume2, Sparkles, Check, Eye, Brain, Lightbulb } from "lucide-react";
import confetti from "canvas-confetti";
import { worlds } from "../data/words";
import { mathQuizzes } from "../data/math";
import type { Progress } from "../hooks/useProgress";
import { playWord, stopAudio, playCorrectSound, playWrongSound } from "../hooks/useAudio";
import { shuffle } from "../utils/shuffle";
import { selectSmartDistractors, getPhonicsTip } from "../utils/danishPhonics";
import { selectDailyMissionWords } from "../utils/spacedRepetition";
import { SyllableWord, MathVisualScaffold } from "./VisualParts";

interface DailyMissionGameProps {
  mode: "daily" | "clinic";
  progress: Progress;
  onBack: () => void;
  onWordAttempt: (word: string, isCorrect: boolean) => void;
  onComplete: () => void;
}

type MissionStep =
  | { kind: "word-listen"; word: string; options: string[]; reason: string }
  | { kind: "math"; question: string; answer: number; options: number[] };

export function DailyMissionGame({
  mode,
  progress,
  onBack,
  onWordAttempt,
  onComplete,
}: DailyMissionGameProps) {
  const steps = useMemo<MissionStep[]>(() => {
    const allWordTexts = worlds.flatMap((w) => w.words.map((wo) => wo.text));
    const mission = selectDailyMissionWords(
      progress.unlockedWorlds,
      progress.hardWords,
      progress.wordMastery,
      mode === "clinic" ? 6 : 5
    );

    const list: MissionStep[] = mission.words.map((w) => {
      const isHard = progress.hardWords.some((hw) => hw.toLowerCase() === w.text.toLowerCase());
      const rec = progress.wordMastery[w.text.toLowerCase()];
      const reason = isHard
        ? "Svært ord — vi gør det stærkt! 💪"
        : rec && rec.box > 0
        ? "Tid til smart gentagelse! 🧠"
        : "Nyt spændende ord fra din rute! ✨";
      const distractors = selectSmartDistractors(w.text, allWordTexts, 3, "challenge");
      return {
        kind: "word-listen",
        word: w.text,
        options: shuffle([w.text, ...distractors]),
        reason,
      };
    });

    // Interleaved Practice (in daily mode, weave in 2 math questions!)
    if (mode === "daily") {
      const completedMathCount = progress.completedMathQuizzes.length;
      const quizIndex = Math.min(mathQuizzes.length - 1, Math.floor(completedMathCount / 2));
      const targetQuiz = mathQuizzes[quizIndex] ?? mathQuizzes[0]!;
      const pickedMath = shuffle(targetQuiz.questions).slice(0, 2);
      for (const mq of pickedMath) {
        list.push({
          kind: "math",
          question: mq.question,
          answer: mq.answer,
          options: shuffle(mq.options),
        });
      }
    }

    return list;
  }, [mode, progress.unlockedWorlds, progress.hardWords, progress.wordMastery, progress.completedMathQuizzes.length]);

  const [stepIdx, setStepIdx] = useState(0);
  const [pickedRight, setPickedRight] = useState<string | number | null>(null);
  const [shakeVal, setShakeVal] = useState<string | number | null>(null);
  const [showSyllables, setShowSyllables] = useState(mode === "clinic");
  const [showMathHint, setShowMathHint] = useState(false);
  const [correctFirstTry, setCorrectFirstTry] = useState(0);
  const [missedCurrent, setMissedCurrent] = useState(false);
  const [finished, setFinished] = useState(false);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const currentStep = steps[stepIdx];

  useEffect(() => {
    return () => {
      timersRef.current.forEach(clearTimeout);
      stopAudio();
    };
  }, []);

  useEffect(() => {
    if (!finished && currentStep?.kind === "word-listen") {
      const t = setTimeout(() => playWord(currentStep.word), 380);
      timersRef.current.push(t);
      return () => clearTimeout(t);
    }
  }, [stepIdx, finished, currentStep]);

  const advance = () => {
    setPickedRight(null);
    setShakeVal(null);
    setShowMathHint(false);
    setMissedCurrent(false);
    if (stepIdx + 1 < steps.length) {
      setStepIdx((i) => i + 1);
    } else {
      setFinished(true);
      confetti({
        particleCount: 150,
        spread: 100,
        origin: { y: 0.55 },
        colors: ["#FACC15", "#38BDF8", "#34D399", "#F472B6"],
      });
    }
  };

  const handleWordPick = (opt: string, target: string) => {
    if (pickedRight !== null) return;
    if (opt === target) {
      setPickedRight(opt);
      if (!missedCurrent) setCorrectFirstTry((c) => c + 1);
      onWordAttempt(target, true);
      playCorrectSound();
      confetti({ particleCount: 25, spread: 50, origin: { y: 0.65 } });
      const t = setTimeout(advance, 850);
      timersRef.current.push(t);
    } else {
      setShakeVal(opt);
      setMissedCurrent(true);
      onWordAttempt(target, false);
      playWrongSound();
      const t = setTimeout(() => setShakeVal(null), 500);
      timersRef.current.push(t);
    }
  };

  const handleMathPick = (opt: number, answer: number) => {
    if (pickedRight !== null) return;
    if (opt === answer) {
      setPickedRight(opt);
      if (!missedCurrent) setCorrectFirstTry((c) => c + 1);
      playCorrectSound();
      confetti({ particleCount: 25, spread: 50, origin: { y: 0.65 } });
      const t = setTimeout(advance, 850);
      timersRef.current.push(t);
    } else {
      setShakeVal(opt);
      setMissedCurrent(true);
      setShowMathHint(true);
      playWrongSound();
      const t = setTimeout(() => setShakeVal(null), 500);
      timersRef.current.push(t);
    }
  };

  if (finished) {
    return (
      <div className="min-h-full px-4 py-6 flex flex-col items-center justify-center">
        <div className="glass-strong rounded-3xl p-8 text-center max-w-sm w-full animate-pop-in border border-white/20">
          <div className="text-6xl mb-3">{mode === "daily" ? "🌟" : "💪"}</div>
          <h2 className="text-3xl font-black text-white mb-2">
            {mode === "daily" ? "Dagens Mission Klaret!" : "Ord-Klinik Fuldført!"}
          </h2>
          <p className="text-white/75 text-sm font-semibold mb-4">
            Din hjerne blev endnu stærkere i dag! {correctFirstTry} af {steps.length} sad lige i skabet i første forsøg.
          </p>
          <div className="inline-flex items-center gap-2 bg-amber-400/20 border border-amber-300/40 text-amber-200 px-4 py-2 rounded-full font-black text-sm mb-6">
            <Sparkles className="w-4 h-4" />
            {mode === "daily" ? "+15 Stjerner & Daglig Serie 🔥" : "Alle svære ord opdateret 🧠"}
          </div>
          <button
            onClick={onComplete}
            className="btn-touch w-full bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-2xl px-6 py-4 font-black text-lg flex items-center justify-center gap-2 shadow-lg"
          >
            <Check className="w-6 h-6" /> Tilbage til Pokédex
          </button>
        </div>
      </div>
    );
  }

  if (!currentStep) return null;

  return (
    <div className="min-h-full px-4 py-5 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={onBack}
          className="btn-touch glass rounded-full p-3 hover:bg-white/20 transition-colors"
          aria-label="Gå tilbage"
        >
          <ArrowLeft className="w-6 h-6 text-white" />
        </button>

        <div className="flex items-center gap-1.5 text-sm font-black text-amber-200">
          <Brain className="w-4 h-4" />
          <span>
            {mode === "daily" ? "Dagens Træning" : "Ord-Klinik"} · {stepIdx + 1} / {steps.length}
          </span>
        </div>

        {currentStep.kind === "word-listen" ? (
          <button
            onClick={() => setShowSyllables((s) => !s)}
            className={`btn-touch px-3 py-1.5 rounded-full text-xs font-extrabold flex items-center gap-1 border ${
              showSyllables
                ? "bg-sky-400/25 border-sky-300 text-sky-100"
                : "glass border-white/15 text-white/75"
            }`}
          >
            <Eye className="w-3.5 h-3.5" /> Stavelser
          </button>
        ) : (
          <button
            onClick={() => setShowMathHint((h) => !h)}
            className={`btn-touch px-3 py-1.5 rounded-full text-xs font-extrabold flex items-center gap-1 border ${
              showMathHint
                ? "bg-amber-400/25 border-amber-300 text-amber-100"
                : "glass border-white/15 text-white/75"
            }`}
          >
            <Lightbulb className="w-3.5 h-3.5" /> Hjælp
          </button>
        )}
      </div>

      {/* Progress Bar */}
      <div className="w-full h-2.5 rounded-full bg-white/10 mb-6 overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-amber-400 via-pink-500 to-cyan-400 transition-all duration-500"
          style={{ width: `${((stepIdx + 1) / steps.length) * 100}%` }}
        />
      </div>

      {currentStep.kind === "word-listen" ? (
        <div className="flex-1 flex flex-col items-center justify-center">
          <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-white/10 text-sky-200 border border-white/15 mb-5">
            {currentStep.reason}
          </span>

          <button
            onClick={() => playWord(currentStep.word)}
            aria-label="Hør ordet"
            className="btn-touch glass-strong rounded-full p-7 animate-pulse-glow border border-amber-300/35 mb-4"
          >
            <Volume2 className="w-12 h-12 text-amber-300" />
          </button>

          {(() => {
            const tip = getPhonicsTip(currentStep.word);
            if (!tip || (!showSyllables && !missedCurrent)) return null;
            return (
              <div className="mb-5 px-4 py-2 rounded-2xl bg-sky-500/20 border border-sky-300/30 text-center max-w-sm">
                <p className="text-xs font-black text-sky-200">💡 {tip.label}</p>
                <p className="text-xs text-white/80 mt-0.5">{tip.explanation}</p>
              </div>
            );
          })()}

          <div className="grid grid-cols-2 gap-3 w-full max-w-sm mt-auto pb-4">
            {currentStep.options.map((opt, i) => {
              const isRight = pickedRight === opt;
              const isWrong = shakeVal === opt;
              return (
                <button
                  key={`${stepIdx}-${opt}-${i}`}
                  onClick={() => handleWordPick(opt, currentStep.word)}
                  disabled={pickedRight !== null}
                  className={`btn-touch rounded-2xl py-5 px-3 text-xl sm:text-2xl font-black transition-all border-b-4 ${
                    isRight
                      ? "bg-gradient-to-r from-emerald-500 to-green-500 border-emerald-700 text-white scale-105"
                      : isWrong
                      ? "bg-rose-500/80 border-rose-700 text-white animate-shake"
                      : "glass-strong border-white/20 text-white hover:bg-white/15"
                  }`}
                >
                  <SyllableWord word={opt} showSyllables={showSyllables} surface="dark" />
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center gap-4">
          <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-indigo-500/25 text-indigo-200 border border-indigo-400/30">
            🧮 Regne-opvarmning (blandet træning!)
          </span>

          <div className="glass-strong rounded-[2.5rem] px-10 py-8 border border-white/20">
            <span className="text-6xl sm:text-7xl font-black text-white">
              {currentStep.question}
            </span>
          </div>

          {showMathHint && <MathVisualScaffold expression={currentStep.question} />}

          <div className="grid grid-cols-3 gap-3 w-full max-w-sm mt-auto pb-4">
            {currentStep.options.map((opt, i) => {
              const isRight = pickedRight === opt;
              const isWrong = shakeVal === opt;
              return (
                <button
                  key={`${stepIdx}-${opt}-${i}`}
                  onClick={() => handleMathPick(opt, currentStep.answer)}
                  disabled={pickedRight !== null}
                  className={`btn-touch rounded-2xl py-5 text-3xl font-black transition-all border-b-4 ${
                    isRight
                      ? "bg-emerald-500 border-emerald-700 text-white scale-105"
                      : isWrong
                      ? "bg-rose-500 border-rose-700 text-white animate-shake"
                      : "bg-white border-slate-300 text-indigo-950 hover:bg-slate-50"
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
