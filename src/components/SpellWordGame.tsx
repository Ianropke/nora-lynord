import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Volume2, Trophy, Check, Lightbulb, Flame } from "lucide-react";
import confetti from "canvas-confetti";
import type { World } from "../data/words";
import { CorrectFeedback } from "./CorrectFeedback";
import { playWord, stopAudio, playCorrectSound, playWrongSound } from "../hooks/useAudio";
import { shuffle } from "../utils/shuffle";
import { getPhonicsTip, getSpellingDistractorLetters, splitIntoSyllables } from "../utils/danishPhonics";

interface LetterItem {
  id: string;
  char: string;
  isDistractor?: boolean;
}

interface SpellWordGameProps {
  world: World;
  onComplete: (stars: number) => void;
  onBack: () => void;
  onWordAttempt?: (word: string, isCorrect: boolean) => void;
  rng?: () => number;
}

export function SpellWordGame({ world, onComplete, onBack, onWordAttempt, rng }: SpellWordGameProps) {
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [isDone, setIsDone] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const [showCorrect, setShowCorrect] = useState(false);
  const [correctWord, setCorrectWord] = useState("");
  const [showHintBanner, setShowHintBanner] = useState(false);

  const [selectedLetters, setSelectedLetters] = useState<LetterItem[]>([]);
  const [availableLetters, setAvailableLetters] = useState<LetterItem[]>([]);

  const completionHandledRef = useRef(false);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const addTimer = (timerId: ReturnType<typeof setTimeout>) => {
    timersRef.current.push(timerId);
  };

  const clearAllTimers = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  };

  // Cleanup timers and audio on unmount
  useEffect(() => {
    return () => {
      clearAllTimers();
      stopAudio();
    };
  }, []);

  const currentWordObj = world.words[currentWordIndex];
  const currentWord = currentWordObj?.text || "";
  const phonicsTip = getPhonicsTip(currentWord);
  const syllables = splitIntoSyllables(currentWord);

  // Higher regions (Johto, Hoenn, Sinnoh, Unova, Kalos) add 1-2 plausible distractor letters for extra challenge
  const distractorCount = world.id >= 25 ? 2 : world.id >= 13 ? 1 : 0;

  const isLongWord = currentWord.length > 8;
  const isVeryLongWord = currentWord.length > 10;

  const slotSizeClass = isVeryLongWord
    ? "w-10 h-10 text-xl"
    : isLongWord
    ? "w-12 h-12 text-2xl"
    : "w-14 h-14 text-3xl";

  const keySizeClass = isVeryLongWord
    ? "w-11 h-11 text-xl"
    : isLongWord
    ? "w-13 h-13 text-2xl"
    : "w-16 h-16 text-3xl";

  const containerPaddingClass = isVeryLongWord
    ? "p-2.5 border-4 gap-1.5 min-h-[70px]"
    : isLongWord
    ? "p-3 border-4 gap-2 min-h-[80px]"
    : "p-4 border-4 gap-2 min-h-[90px]";

  const playCurrentWordAudio = () => {
    if (!currentWord) return;
    playWord(currentWord);
  };

  const createScrambledLetters = (word: string): LetterItem[] => {
    const stamp = Date.now();
    const letters: LetterItem[] = word.split("").map((char, index) => ({
      id: `${char}-${index}-${stamp}`,
      char,
      isDistractor: false,
    }));
    const distractors = getSpellingDistractorLetters(word, distractorCount, rng).map(
      (char, idx) => ({
        id: `dist-${char}-${idx}-${stamp}`,
        char,
        isDistractor: true,
      })
    );
    return shuffle([...letters, ...distractors], rng);
  };

  useEffect(() => {
    clearAllTimers();
    if (currentWordIndex < world.words.length) {
      setAvailableLetters(createScrambledLetters(currentWord));
      setSelectedLetters([]);
      setShowHintBanner(false);
      const timer = setTimeout(playCurrentWordAudio, 500);
      addTimer(timer);
    } else if (currentWordIndex > 0 && !completionHandledRef.current) {
      setIsDone(true);
      try {
        confetti({ particleCount: 200, spread: 90, origin: { y: 0.6 } });
      } catch {
        // Silently continue if confetti fails
      }
    }
  }, [currentWordIndex, world]);

  const evaluateCompletion = (nextSelected: LetterItem[]) => {
    if (nextSelected.length === currentWord.length) {
      const spelledWord = nextSelected.map((l) => l.char).join("");
      if (spelledWord === currentWord) {
        playCorrectSound();
        setScore((s) => s + 1);
        setCombo((c) => c + 1);
        onWordAttempt?.(currentWord, true);
        setCorrectWord(syllables.length > 1 ? `${currentWord} (${syllables.join("·")})` : currentWord);
        setShowCorrect(true);
        const timer = setTimeout(() => {
          setShowCorrect(false);
          setCurrentWordIndex((i) => i + 1);
        }, 1200);
        addTimer(timer);
      } else {
        playWrongSound();
        setCombo(0);
        setShowHintBanner(true);
        onWordAttempt?.(currentWord, false);
        setIsShaking(true);
        const timer = setTimeout(() => {
          setIsShaking(false);
          setSelectedLetters([]);
          setAvailableLetters(createScrambledLetters(currentWord));
        }, 800);
        addTimer(timer);
      }
    }
  };

  const handleSelectLetter = (letter: LetterItem) => {
    if (isDone || showCorrect || isShaking) return;
    if (selectedLetters.length >= currentWord.length) return;
    setAvailableLetters((prev) => prev.filter((l) => l.id !== letter.id));
    const newSelected = [...selectedLetters, letter];
    setSelectedLetters(newSelected);
    evaluateCompletion(newSelected);
  };

  const handleDeselectLetter = (letter: LetterItem) => {
    if (isDone || showCorrect || isShaking) return;
    setSelectedLetters((prev) => prev.filter((l) => l.id !== letter.id));
    setAvailableLetters((prev) => [...prev, letter]);
  };

  /**
   * Progressive Scaffolding Hint: reveals the phonics tip and gently snaps the next
   * correct letter into place (or clears a misplaced prefix first).
   */
  const handleHint = () => {
    if (isDone || showCorrect || isShaking || !currentWord) return;
    setShowHintBanner(true);
    playCurrentWordAudio();

    // Find first mismatched position
    let matchPrefixLen = 0;
    while (
      matchPrefixLen < selectedLetters.length &&
      selectedLetters[matchPrefixLen]?.char === currentWord[matchPrefixLen]
    ) {
      matchPrefixLen++;
    }

    const keptSelected = selectedLetters.slice(0, matchPrefixLen);
    const returnedToPool = selectedLetters.slice(matchPrefixLen);
    const pool = [...availableLetters, ...returnedToPool];

    const neededChar = currentWord[matchPrefixLen];
    if (!neededChar) return;

    const matchIdx = pool.findIndex((l) => l.char === neededChar);
    if (matchIdx === -1) return;

    const picked = pool[matchIdx]!;
    const remainingPool = pool.filter((_, idx) => idx !== matchIdx);
    const nextSelected = [...keptSelected, picked];

    setAvailableLetters(remainingPool);
    setSelectedLetters(nextSelected);
    evaluateCompletion(nextSelected);
  };

  const handleCompleteClick = () => {
    if (completionHandledRef.current) return;
    completionHandledRef.current = true;
    onComplete(3);
  };

  const emptySlots = Math.max(0, currentWord.length - selectedLetters.length);

  return (
    <div className="min-h-screen bg-gradient-to-b from-rose-700 via-red-700 to-rose-950 relative overflow-hidden font-sans flex flex-col">
      <CorrectFeedback show={showCorrect} word={correctWord} />
      <div className="absolute top-0 left-0 right-0 h-2.5 bg-red-950/60" />

      {/* Header */}
      <div className="relative z-10 p-4 flex justify-between items-center mt-1">
        <button
          onClick={onBack}
          aria-label="Gå tilbage"
          className="bg-white/20 backdrop-blur-md rounded-full p-3 shadow-lg hover:bg-white/30 transition active:scale-90"
        >
          <ArrowLeft className="w-7 h-7 text-white" />
        </button>

        <div className="flex items-center gap-2">
          {combo >= 2 && (
            <span className="bg-amber-400 text-slate-950 px-3 py-1.5 rounded-full text-xs font-black flex items-center gap-1 shadow">
              <Flame className="w-3.5 h-3.5 fill-current" /> x{combo}
            </span>
          )}
          <button
            onClick={handleHint}
            aria-label="Få et bogstav-hint"
            className="bg-amber-300/25 border border-amber-200/40 backdrop-blur-md px-3.5 py-2 rounded-full text-xs font-black text-amber-100 flex items-center gap-1.5 hover:bg-amber-300/35 active:scale-95 transition"
          >
            <Lightbulb className="w-4 h-4 text-amber-300" />
            Hjælp
          </button>
          <div className="bg-white/20 backdrop-blur-sm px-4 py-2 rounded-2xl font-black text-white flex items-center gap-2 text-base">
            <Trophy className="w-5 h-5 text-yellow-300" />
            {score} / {world.words.length}
          </div>
        </div>
      </div>

      {!isDone && (
        <div className="flex-1 flex flex-col items-center justify-center p-5 gap-6">
          {/* Audio button + difficulty badge */}
          <div className="flex flex-col items-center gap-2">
            <button
              onClick={playCurrentWordAudio}
              aria-label="Hør ordet igennem"
              className="w-20 h-20 bg-white shadow-2xl rounded-full flex items-center justify-center animate-bounce hover:scale-110 active:scale-90 transition-transform"
            >
              <Volume2 className="w-10 h-10 text-rose-600" />
            </button>
            {distractorCount > 0 && (
              <span className="text-[11px] font-extrabold bg-black/25 text-amber-200 px-3 py-1 rounded-full border border-white/15">
                ⚡ Mester-udfordring: Pas på {distractorCount} snuble-{distractorCount === 1 ? "bogstav" : "bogstaver"}!
              </span>
            )}
          </div>

          {/* Scaffolding Hint Banner */}
          {showHintBanner && (
            <div className="bg-slate-950/45 backdrop-blur-md border border-amber-300/40 rounded-2xl px-4 py-2.5 text-center max-w-sm animate-pop-in">
              <p className="text-xs font-black text-amber-200">
                💡 {phonicsTip ? phonicsTip.label : `Stavelser: ${syllables.length} ${syllables.length === 1 ? "stavelse" : "stavelser"}`}
              </p>
              <p className="text-xs text-white/85 mt-0.5">
                {phonicsTip
                  ? phonicsTip.explanation
                  : `Ordet starter med "${currentWord[0]?.toUpperCase()}" og har ${currentWord.length} bogstaver.`}
              </p>
            </div>
          )}

          {/* Pokédex Screen */}
          <motion.div
            animate={isShaking ? { x: [-8, 8, -8, 8, 0] } : {}}
            transition={{ duration: 0.4 }}
            className="w-full max-w-md"
          >
            <div className={`bg-cyan-50 rounded-2xl ${containerPaddingClass} border-slate-900 shadow-[0_12px_30px_rgba(0,0,0,0.35),inset_0_0_20px_rgba(0,0,0,0.12)] relative flex items-center justify-center flex-wrap`}>
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-14 h-2 bg-rose-400 rounded-full shadow-md" />
              <div className="absolute -bottom-5 left-4 w-4 h-4 bg-red-500 rounded-full border-2 border-slate-900" />
              <div className="absolute -bottom-5 left-10 w-4 h-4 bg-yellow-400 rounded-full border-2 border-slate-900" />
              <div className="absolute -bottom-5 left-16 w-4 h-4 bg-emerald-400 rounded-full border-2 border-slate-900" />

              {selectedLetters.map((letter) => (
                <motion.button
                  key={`sel-${letter.id}`}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  onClick={() => handleDeselectLetter(letter)}
                  className={`${slotSizeClass} bg-white text-rose-700 rounded-xl shadow-md flex items-center justify-center font-black uppercase hover:scale-105 active:scale-90 border-2 border-slate-300`}
                >
                  {letter.char}
                </motion.button>
              ))}
              {[...Array(emptySlots)].map((_, i) => (
                <div
                  key={`slot-${i}`}
                  className={`${slotSizeClass} border-2 border-dashed border-slate-400 rounded-xl flex items-center justify-center bg-white/60`}
                >
                  <span className="text-slate-400 font-bold">_</span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Available letters */}
          <div className="flex gap-2 sm:gap-3 flex-wrap justify-center max-w-md w-full mt-2">
            {availableLetters.map((letter) => (
              <motion.button
                key={`avail-${letter.id}`}
                initial={{ scale: 0, rotate: -16 }}
                animate={{ scale: 1, rotate: 0 }}
                whileTap={{ scale: 0.86 }}
                onClick={() => handleSelectLetter(letter)}
                className={`${keySizeClass} bg-gradient-to-b from-amber-300 to-amber-500 border-b-4 border-amber-700 text-slate-950 rounded-2xl shadow-lg flex items-center justify-center font-black uppercase hover:brightness-105 active:translate-y-1 active:border-b-0 transition-all`}
              >
                {letter.char}
              </motion.button>
            ))}
          </div>
        </div>
      )}

      {/* Completion screen */}
      {isDone && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-rose-950/75 backdrop-blur-md">
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", bounce: 0.4 }}
            className="bg-white p-8 rounded-3xl shadow-2xl text-center max-w-sm w-full mx-4"
          >
            <div className="text-6xl mb-4">📖</div>
            <h2 className="text-3xl font-black text-slate-800 mb-2">Super Stavet!</h2>
            <p className="text-slate-500 font-semibold mb-2">Du er en sand Pokédex-mester!</p>
            <div className="text-yellow-400 text-2xl mb-6">⭐⭐⭐</div>
            <div className="flex gap-3 justify-center">
              <button
                onClick={handleCompleteClick}
                className="bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-white rounded-2xl px-6 py-4 font-black text-lg flex items-center gap-2 transition shadow-lg"
              >
                <Check className="w-6 h-6" /> Fortsæt
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
