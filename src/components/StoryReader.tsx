import { ArrowLeft, Check, Volume2, Star, Eye, HelpCircle } from "lucide-react";
import { playWord, playCorrectSound, playWrongSound, stopAudio } from "../hooks/useAudio";
import { stories } from "../data/stories";
import { regions } from "../data/words";
import confetti from "canvas-confetti";
import { useState, useEffect } from "react";
import { SyllableWord } from "./VisualParts";

interface StoryReaderProps {
  storyId: string;
  onBack: () => void;
  onComplete: () => void;
  isCompletedBefore: boolean;
}

export function StoryReader({ storyId, onBack, onComplete, isCompletedBefore }: StoryReaderProps) {
  const story = stories.find((s) => s.id === storyId);
  const [phase, setPhase] = useState<"reading" | "quiz" | "done">("reading");
  const [showSyllables, setShowSyllables] = useState(false);
  const [quizIdx, setQuizIdx] = useState(0);
  const [pickedOption, setPickedOption] = useState<number | null>(null);
  const [wrongOption, setWrongOption] = useState<number | null>(null);

  useEffect(() => {
    return () => stopAudio();
  }, []);

  if (!story) {
    return (
      <div className="p-6 text-center">
        <p className="text-white text-lg">Historien blev ikke fundet.</p>
        <button onClick={onBack} className="btn-touch glass rounded-xl px-4 py-2 mt-4 text-white font-bold">
          Tilbage
        </button>
      </div>
    );
  }

  // Get training words for this region
  const region = regions.find((r) => r.id === story.regionId);
  const regionWords = new Set(
    region?.worlds.flatMap((w) => w.words.map((wo) => wo.text.toLowerCase())) ?? []
  );

  // Every word is now tappable to hear! Highlighted region words stand out in warm amber.
  const renderInteractiveText = (text: string) => {
    const tokens = text.split(" ");
    return tokens.map((token, idx) => {
      const match = token.match(/^([.,/#!$%^&*;:{}=\-_`~()?"'–]*)(.*?)([.,/#!$%^&*;:{}=\-_`~()?"'–]*)$/);
      if (!match) return <span key={idx}>{token} </span>;

      const leading = match[1];
      const wordBody = match[2] ?? "";
      const trailing = match[3];
      const wordLower = wordBody.toLowerCase();

      if (regionWords.has(wordLower)) {
        return (
          <span key={idx} className="inline-block mr-1.5 mb-1.5 text-slate-800 text-xl sm:text-2xl font-extrabold">
            {leading}
            <button
              onClick={() => playWord(wordLower)}
              className="px-2 py-0.5 bg-amber-100 hover:bg-amber-200 active:scale-95 text-rose-700 font-extrabold rounded-lg shadow-sm border border-amber-300 transition-all text-xl sm:text-2xl inline-flex items-center gap-1 cursor-pointer"
              title="Tryk for at høre træningsordet"
            >
              <SyllableWord word={wordBody} showSyllables={showSyllables} surface="light" />
              <Volume2 className="w-4 h-4 text-rose-500 inline shrink-0" />
            </button>
            {trailing}
          </span>
        );
      }

      return (
        <span key={idx} className="inline-block mr-1.5 mb-1.5 text-slate-800 text-xl sm:text-2xl font-bold">
          {leading}
          <button
            onClick={() => wordBody && playWord(wordLower)}
            className="text-slate-800 hover:text-indigo-700 hover:bg-indigo-50 rounded-md px-0.5 text-xl sm:text-2xl font-bold leading-relaxed transition-colors cursor-pointer"
            title="Tryk for at høre ordet"
          >
            <SyllableWord word={wordBody} showSyllables={showSyllables} surface="light" />
          </button>
          {trailing}
        </span>
      );
    });
  };

  const finishStory = () => {
    setPhase("done");
    confetti({
      particleCount: 150,
      spread: 75,
      origin: { y: 0.6 },
      colors: ["#FACC15", "#EF4444", "#34D399", "#38BDF8"],
    });
    setTimeout(() => {
      onComplete();
    }, 1400);
  };

  const handleStartQuizOrFinish = () => {
    if (story.questions && story.questions.length > 0) {
      setPhase("quiz");
      setQuizIdx(0);
      setPickedOption(null);
      setWrongOption(null);
    } else {
      finishStory();
    }
  };

  const handleQuizAnswer = (optIdx: number) => {
    const currentQ = story.questions[quizIdx];
    if (!currentQ || pickedOption !== null) return;

    if (optIdx === currentQ.answerIndex) {
      setPickedOption(optIdx);
      playCorrectSound();
      confetti({ particleCount: 30, spread: 50, origin: { y: 0.65 } });
      setTimeout(() => {
        if (quizIdx + 1 < story.questions.length) {
          setQuizIdx((i) => i + 1);
          setPickedOption(null);
          setWrongOption(null);
        } else {
          finishStory();
        }
      }, 900);
    } else {
      setWrongOption(optIdx);
      playWrongSound();
      setTimeout(() => setWrongOption(null), 550);
    }
  };

  const currentQuestion = story.questions[quizIdx];

  return (
    <div className="min-h-full px-4 py-5 flex flex-col max-w-lg mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-5 animate-slide-up">
        <button
          onClick={onBack}
          className="btn-touch glass rounded-full p-3 hover:bg-white/20 transition-colors"
          aria-label="Gå tilbage"
        >
          <ArrowLeft className="w-6 h-6 text-white" />
        </button>

        <span className="text-white/75 font-bold text-sm">
          Læser: {story.pokemon}
        </span>

        <div className="flex items-center gap-2">
          {phase === "reading" && (
            <button
              onClick={() => setShowSyllables((s) => !s)}
              className={`btn-touch px-3 py-1.5 rounded-full text-xs font-extrabold flex items-center gap-1 border ${
                showSyllables
                  ? "bg-sky-400/25 border-sky-300 text-sky-100"
                  : "glass border-white/15 text-white/80"
              }`}
              aria-pressed={showSyllables}
            >
              <Eye className="w-3.5 h-3.5" />
              Stavelser
            </button>
          )}
          {isCompletedBefore && (
            <Star className="w-5 h-5 text-yellow-400 fill-current" />
          )}
        </div>
      </div>

      {/* Book Container */}
      <div className="flex-1 bg-[#fdf9f1] rounded-3xl p-6 sm:p-7 shadow-2xl border-4 border-amber-900/25 flex flex-col gap-5 animate-pop-in relative overflow-hidden">
        <div className="absolute top-0 bottom-0 left-3 w-[1px] bg-rose-200/70" />

        {/* Story Title */}
        <div className="text-center pb-4 border-b border-amber-200/80">
          <span className="text-4xl block mb-1.5">{story.emoji}</span>
          <h2 className="text-2xl font-black text-slate-800 tracking-tight">
            {story.title}
          </h2>
          <p className="text-xs text-slate-500 mt-1 font-bold">
            {phase === "reading"
              ? "Tryk på et hvilket som helst ord for at høre det — de gule er dine træningsord!"
              : phase === "quiz"
              ? `Læseforståelse · Spørgsmål ${quizIdx + 1} af ${story.questions.length}`
              : "Fantastisk læsning!"}
          </p>
        </div>

        {phase === "reading" && (
          <>
            <div className="flex-1 overflow-y-auto pr-1 text-left select-text">
              {renderInteractiveText(story.text)}
            </div>

            <div className="pt-4 border-t border-amber-200/80 flex justify-center">
              <button
                onClick={handleStartQuizOrFinish}
                className="btn-touch w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-105 active:scale-95 text-white font-black text-lg py-4 rounded-2xl flex items-center justify-center gap-2 shadow-lg transition-all"
              >
                <Check className="w-6 h-6" /> Jeg har læst bogen!
              </button>
            </div>
          </>
        )}

        {phase === "quiz" && currentQuestion && (
          <div className="flex-1 flex flex-col justify-center gap-5 animate-pop-in">
            <div className="bg-amber-50 border-2 border-amber-200 rounded-2xl p-5 text-center">
              <div className="inline-flex items-center gap-1.5 text-xs font-black text-amber-700 uppercase tracking-wider mb-2">
                <HelpCircle className="w-4 h-4" /> Forståelses-tjek
              </div>
              <h3 className="text-xl font-black text-slate-800">
                {currentQuestion.question}
              </h3>
            </div>

            <div className="space-y-3">
              {currentQuestion.options.map((opt, idx) => {
                const isRight = pickedOption === idx;
                const isWrong = wrongOption === idx;
                return (
                  <button
                    key={idx}
                    onClick={() => handleQuizAnswer(idx)}
                    disabled={pickedOption !== null}
                    className={`btn-touch w-full rounded-2xl px-5 py-4 text-left font-extrabold text-lg border-2 transition-all ${
                      isRight
                        ? "bg-emerald-500 border-emerald-600 text-white scale-[1.02] shadow-md"
                        : isWrong
                        ? "bg-rose-500 border-rose-600 text-white animate-shake"
                        : "bg-white border-slate-200 text-slate-800 hover:border-indigo-400 hover:bg-indigo-50/50"
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {phase === "done" && (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-6 animate-bounce">
            <span className="text-5xl mb-3">🎉</span>
            <span className="text-emerald-600 font-black text-2xl">
              Super flot læst & forstået!
            </span>
            <span className="text-amber-600 font-extrabold text-lg mt-1">+10 ⭐</span>
          </div>
        )}
      </div>
    </div>
  );
}
