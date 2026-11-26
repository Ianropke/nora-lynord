import { useState, useEffect, useCallback, useRef } from "react";
import { ArrowLeft, Volume2, Eye, Check, Sparkles, Search } from "lucide-react";
import confetti from "canvas-confetti";
import { worlds, type World } from "../data/words";
import { getSentencePuzzleForWord } from "../data/sentences";
import { playWord, stopAudio, playCorrectSound, playWrongSound } from "../hooks/useAudio";
import { shuffle } from "../utils/shuffle";
import { selectSmartDistractors } from "../utils/danishPhonics";
import { SyllableWord } from "./VisualParts";

interface SentenceDetectiveGameProps {
  world: World;
  onBack: () => void;
  onWordAttempt: (word: string, isCorrect: boolean) => void;
  onComplete: (stars: number) => void;
}

function speakDanishSentence(sentence: string) {
  if (!("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const spoken = sentence.replace("___", " ... øh ... ");
    const utterance = new SpeechSynthesisUtterance(spoken);
    utterance.lang = "da-DK";
    utterance.rate = 0.85;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis errors
  }
}

export function SentenceDetectiveGame({
  world,
  onBack,
  onWordAttempt,
  onComplete,
}: SentenceDetectiveGameProps) {
  const [puzzleWords] = useState<string[]>(() =>
    shuffle(world.words.map((w) => w.text)).slice(0, 6)
  );
  const [index, setIndex] = useState(0);
  const [options, setOptions] = useState<string[]>([]);
  const [pickedCorrect, setPickedCorrect] = useState<string | null>(null);
  const [shakeOpt, setShakeOpt] = useState<string | null>(null);
  const [showSyllables, setShowSyllables] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const targetWord = puzzleWords[index] ?? world.words[0]?.text ?? "";
  const puzzle = getSentencePuzzleForWord(targetWord, world.name, world.emoji);

  const buildOptions = useCallback(
    (word: string) => {
      const routePool = world.words.map((w) => w.text);
      const allPool = worlds.flatMap((w) => w.words.map((wo) => wo.text));
      const distractors = selectSmartDistractors(word, [...routePool, ...allPool], 3, "gentle");
      setOptions(shuffle([word, ...distractors]));
      setPickedCorrect(null);
      setShakeOpt(null);
    },
    [world.words]
  );

  useEffect(() => {
    return () => {
      timersRef.current.forEach(clearTimeout);
      stopAudio();
    };
  }, []);

  useEffect(() => {
    if (!finished && targetWord) {
      buildOptions(targetWord);
    }
  }, [index, targetWord, finished, buildOptions]);

  const handlePick = (opt: string) => {
    if (pickedCorrect || finished) return;

    if (opt === targetWord) {
      setPickedCorrect(opt);
      setScore((s) => s + 1);
      onWordAttempt(targetWord, true);
      playCorrectSound();
      playWord(targetWord);

      confetti({
        particleCount: 28,
        spread: 55,
        origin: { y: 0.65 },
        colors: ["#38BDF8", "#FACC15", "#34D399"],
      });

      const t = setTimeout(() => {
        if (index + 1 < puzzleWords.length) {
          setIndex((i) => i + 1);
        } else {
          setFinished(true);
          confetti({ particleCount: 140, spread: 90, origin: { y: 0.6 } });
        }
      }, 1100);
      timersRef.current.push(t);
    } else {
      setShakeOpt(opt);
      onWordAttempt(targetWord, false);
      playWrongSound();
      const t = setTimeout(() => setShakeOpt(null), 550);
      timersRef.current.push(t);
    }
  };

  if (finished) {
    return (
      <div className="min-h-full px-4 py-6 flex flex-col items-center justify-center">
        <div className="glass-strong rounded-3xl p-8 text-center max-w-sm w-full animate-pop-in border border-white/20">
          <div className="text-6xl mb-3">🔍</div>
          <h2 className="text-3xl font-black text-white mb-2">Mester-Detektiv!</h2>
          <p className="text-white/75 text-sm font-semibold mb-4">
            Du løste alle {puzzleWords.length} sætningsgåder i {world.name}!
          </p>
          <div className="inline-flex items-center gap-2 bg-cyan-400/20 border border-cyan-300/40 text-cyan-200 px-4 py-2 rounded-full font-black text-sm mb-6">
            <Sparkles className="w-4 h-4" /> +{score} Stjerner optjent ⭐
          </div>
          <button
            onClick={() => onComplete(Math.max(5, score))}
            className="btn-touch w-full bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-2xl px-6 py-4 font-black text-lg flex items-center justify-center gap-2 shadow-lg"
          >
            <Check className="w-6 h-6" /> Fortsæt
          </button>
        </div>
      </div>
    );
  }

  const parts = puzzle.sentence.split("___");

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

        <div className="flex items-center gap-1.5 text-sm font-black text-cyan-200">
          <Search className="w-4 h-4" />
          <span>
            Sætnings-Detektiv · {index + 1} / {puzzleWords.length}
          </span>
        </div>

        <button
          onClick={() => setShowSyllables((s) => !s)}
          className={`btn-touch px-3 py-1.5 rounded-full text-xs font-extrabold flex items-center gap-1.5 border ${
            showSyllables
              ? "bg-sky-400/25 border-sky-300 text-sky-100"
              : "glass border-white/15 text-white/75"
          }`}
          aria-pressed={showSyllables}
        >
          <Eye className="w-3.5 h-3.5" />
          Stavelser
        </button>
      </div>

      {/* Progress Bar */}
      <div className="w-full h-2 rounded-full bg-white/10 mb-6 overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-indigo-400 transition-all duration-500"
          style={{ width: `${((index + 1) / puzzleWords.length) * 100}%` }}
        />
      </div>

      {/* Sentence Card */}
      <div className="glass-strong rounded-3xl p-6 mb-6 border border-white/20 text-center">
        <span className="text-5xl block mb-3">{puzzle.emoji}</span>
        <p className="text-xl sm:text-2xl font-extrabold leading-relaxed text-white">
          {parts[0]}
          <span
            className={`inline-block mx-1.5 px-3 py-0.5 rounded-xl border-2 transition-all ${
              pickedCorrect
                ? "bg-emerald-500 border-emerald-300 text-white scale-105"
                : "bg-amber-400/20 border-dashed border-amber-300 text-amber-200"
            }`}
          >
            {pickedCorrect ?? "_____"}
          </span>
          {parts[1] ?? ""}
        </p>

        <div className="flex items-center justify-center gap-2 mt-5">
          <button
            onClick={() => speakDanishSentence(puzzle.sentence)}
            className="btn-touch glass px-4 py-2 rounded-full text-xs font-extrabold text-sky-200 flex items-center gap-1.5 border border-sky-300/25 hover:bg-white/15"
          >
            <Volume2 className="w-4 h-4" /> Hør sætningen
          </button>
          <button
            onClick={() => playWord(targetWord)}
            className="btn-touch glass px-4 py-2 rounded-full text-xs font-extrabold text-amber-200 flex items-center gap-1.5 border border-amber-300/25 hover:bg-white/15"
          >
            <Volume2 className="w-4 h-4" /> Lyd-hint (ordet)
          </button>
        </div>
      </div>

      {/* Answer Choices */}
      <p className="text-center text-xs font-bold uppercase tracking-widest text-white/55 mb-3">
        Hvilket ord passer ind i sætningen?
      </p>
      <div className="grid grid-cols-2 gap-3 mt-auto pb-4">
        {options.map((opt, i) => {
          const isCorrect = pickedCorrect === opt;
          const isShaking = shakeOpt === opt;
          return (
            <button
              key={`${index}-${opt}-${i}`}
              onClick={() => handlePick(opt)}
              disabled={!!pickedCorrect}
              className={`btn-touch rounded-2xl py-5 px-3 text-xl sm:text-2xl font-black transition-all border-b-4 ${
                isCorrect
                  ? "bg-gradient-to-r from-emerald-500 to-green-500 border-emerald-700 text-white scale-105 shadow-xl"
                  : isShaking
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
  );
}
