import { useState, useEffect } from "react";
import { ArrowLeft, Check, RotateCcw, Volume2, Lightbulb, Flame } from "lucide-react";
import confetti from "canvas-confetti";
import { mathQuizzes } from "../data/math";
import { shuffle } from "../utils/shuffle";
import { playCorrectSound, playWrongSound } from "../hooks/useAudio";
import { Pokeball, MathVisualScaffold } from "./VisualParts";

function speakMath(text: string) {
  if (!("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const formatted = text
      .replace(/\?/g, " hvad ")
      .replace(/\+/g, " plus ")
      .replace(/-/g, " minus ")
      .replace(/×|\*/g, " gange ")
      .replace(/=/g, " er lig med ");
    const utterance = new SpeechSynthesisUtterance(formatted);
    utterance.lang = "da-DK";
    utterance.rate = 0.85;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis errors
  }
}

interface MathQuizProps {
  quizId: string;
  onBack: () => void;
  onComplete: (quizId: string) => void;
}

export function MathQuiz({ quizId, onBack, onComplete }: MathQuizProps) {
  const quiz = mathQuizzes.find((q) => q.id === quizId);
  const [index, setIndex] = useState(0);
  const [options, setOptions] = useState<number[]>([]);
  const [correct, setCorrect] = useState<number | null>(null);
  const [shakeId, setShakeId] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const [combo, setCombo] = useState(0);
  const [showVisualHelp, setShowVisualHelp] = useState(false);

  // Shuffle options when index changes
  useEffect(() => {
    if (quiz && !finished) {
      const q = quiz.questions[index];
      if (!q) return;
      setOptions(shuffle(q.options));
      setCorrect(null);
      setShakeId(null);
      setShowVisualHelp(false);
    }
  }, [index, quiz, finished]);

  if (!quiz) {
    return (
      <div className="p-6 text-center">
        <p className="text-white text-lg">Opgaverne blev ikke fundet.</p>
        <button onClick={onBack} className="btn-touch glass rounded-xl px-4 py-2 mt-4 text-white font-bold">
          Tilbage
        </button>
      </div>
    );
  }

  const question = quiz.questions[index] ?? quiz.questions[0]!;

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
        colors: ["#FACC15", "#34d399", "#38BDF8"],
      });

      setTimeout(() => {
        if (index < quiz.questions.length - 1) {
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
                colors: ["#FACC15", "#EF4444", "#38BDF8", "#34D399", "#F472B6"],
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
      setShowVisualHelp(true); // Automatically offer CRA visual support!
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
            {perfect ? "Super regnet!" : "Din hjerne vokser!"}
          </h2>
          <p className="text-white/75 text-sm font-semibold mb-6">
            {perfect
              ? `Alle ${quiz.questions.length} stykker regnet fejlfrit!`
              : `Du gennemførte alle opgaver med ${mistakes} ${mistakes === 1 ? "øve-fejl" : "øve-fejl"}. Prøv én gang til for guld-stjernen!`}
          </p>
          <div className="flex gap-3 justify-center">
            {perfect ? (
              <button
                onClick={() => onComplete(quiz.id)}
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
                className="btn-touch bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 rounded-2xl px-5 py-3 font-black flex items-center gap-2 shadow-lg"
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

  return (
    <div className="min-h-full px-4 py-5 flex flex-col max-w-lg mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 animate-slide-up">
        <button
          onClick={onBack}
          className="btn-touch glass rounded-full p-3 hover:bg-white/20 transition-colors"
          aria-label="Gå tilbage"
        >
          <ArrowLeft className="w-6 h-6 text-white" />
        </button>

        <div className="flex items-center gap-2">
          <span className="text-white/75 font-bold text-sm">
            Opgave {index + 1} / {quiz.questions.length}
          </span>
          {combo >= 2 && (
            <span className="bg-amber-400 text-slate-950 px-2.5 py-0.5 rounded-full text-xs font-black flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 fill-current" /> x{combo}
            </span>
          )}
        </div>

        <button
          onClick={() => setShowVisualHelp((h) => !h)}
          className={`btn-touch px-3 py-1.5 rounded-full text-xs font-extrabold flex items-center gap-1 border ${
            showVisualHelp
              ? "bg-sky-400/25 border-sky-300 text-sky-100"
              : "glass border-white/15 text-white/80"
          }`}
          aria-pressed={showVisualHelp}
        >
          <Lightbulb className="w-3.5 h-3.5 text-amber-300" />
          Hjælp
        </button>
      </div>

      {/* Progress bar */}
      <div className="w-full h-2.5 rounded-full bg-white/10 mb-6 overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-sky-400 to-indigo-500 transition-all duration-500"
          style={{
            width: `${((index + 1) / quiz.questions.length) * 100}%`,
          }}
        />
      </div>

      {/* Question */}
      <div className="flex-1 flex flex-col items-center justify-center gap-4">
        <div className="animate-pop-in text-center flex flex-col items-center gap-3 w-full">
          <div className="glass-strong rounded-[2.5rem] px-10 py-8 flex flex-col items-center gap-2 border border-white/20 shadow-2xl">
            <span className="text-6xl sm:text-7xl font-black tracking-wide text-white drop-shadow-md">
              {question.question}
            </span>
          </div>

          <button
            onClick={() => speakMath(question.question)}
            className="btn-touch glass px-4 py-2 rounded-full text-white/85 hover:text-white text-xs font-bold flex items-center gap-2 border border-white/15"
          >
            <Volume2 className="w-4 h-4 text-sky-300" />
            <span>Hør opgaven</span>
          </button>

          {showVisualHelp && <MathVisualScaffold expression={question.question} />}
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
                      : "bg-white border-slate-300 text-indigo-950 hover:bg-slate-50 active:border-b-0 active:translate-y-1"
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
