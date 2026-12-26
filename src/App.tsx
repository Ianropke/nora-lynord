import {
  useState,
  useCallback,
  useEffect,
  useRef,
  useMemo,
  lazy,
  Suspense,
} from "react";
import {
  BookOpen,
  ChevronRight,
  Volume2,
  VolumeX,
  ArrowLeft,
  Trophy,
  Target,
  Layers,
  Type,
  Train,
  Zap,
  Check,
  Lock,
  RotateCcw,
  Flame,
  Swords,
  Search,
  Eye,
  Sparkles,
  Brain,
  Crown,
  Download,
  Heart,
} from "lucide-react";
import confetti from "canvas-confetti";
import { worlds, regions, type World } from "./data/words";
import { stories } from "./data/stories";
import { mathQuizzes } from "./data/math";
import { useProgress } from "./hooks/useProgress";
import {
  playWord,
  stopAudio,
  preloadWords,
  unlockAudio,
  playCorrectSound,
  playWrongSound,
  isSfxMuted,
  setSfxMuted,
} from "./hooks/useAudio";
import { shuffle } from "./utils/shuffle";
import {
  getPhonicsTip,
  selectSmartDistractors,
} from "./utils/danishPhonics";
import {
  BOX_LABELS,
  getCompanionEvolution,
  getLocalDateKey,
  getWorldMasterySummary,
  selectDailyMissionWords,
} from "./utils/spacedRepetition";

import { Pokeball, CompanionBadge, SyllableWord } from "./components/VisualParts";

const TrophyCabinet = lazy(() =>
  import("./components/TrophyCabinet").then((m) => ({ default: m.TrophyCabinet }))
);
const MemoryGame = lazy(() =>
  import("./components/MemoryGame").then((m) => ({ default: m.MemoryGame }))
);
const SpellWordGame = lazy(() =>
  import("./components/SpellWordGame").then((m) => ({ default: m.SpellWordGame }))
);
const TrainGame = lazy(() =>
  import("./components/TrainGame").then((m) => ({ default: m.TrainGame }))
);
const StoryShelf = lazy(() =>
  import("./components/StoryShelf").then((m) => ({ default: m.StoryShelf }))
);
const StoryReader = lazy(() =>
  import("./components/StoryReader").then((m) => ({ default: m.StoryReader }))
);
const MathShelf = lazy(() =>
  import("./components/MathShelf").then((m) => ({ default: m.MathShelf }))
);
const MathQuiz = lazy(() =>
  import("./components/MathQuiz").then((m) => ({ default: m.MathQuiz }))
);
const TimesTableShelf = lazy(() =>
  import("./components/TimesTableShelf").then((m) => ({ default: m.TimesTableShelf }))
);
const TimesTableGame = lazy(() =>
  import("./components/TimesTableGame").then((m) => ({ default: m.TimesTableGame }))
);
const BossBattleGame = lazy(() =>
  import("./components/BossBattleGame").then((m) => ({ default: m.BossBattleGame }))
);
const SentenceDetectiveGame = lazy(() =>
  import("./components/SentenceDetectiveGame").then((m) => ({ default: m.SentenceDetectiveGame }))
);
const DailyMissionGame = lazy(() =>
  import("./components/DailyMissionGame").then((m) => ({ default: m.DailyMissionGame }))
);
const ShowPooja = lazy(() =>
  import("./components/ShowPooja").then((m) => ({ default: m.ShowPooja }))
);

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

type Screen =
  | { type: "home" }
  | { type: "world-menu"; worldId: number }
  | { type: "listen"; worldId: number }
  | { type: "find"; worldId: number }
  | { type: "memory"; worldId: number }
  | { type: "spell"; worldId: number }
  | { type: "train"; worldId: number }
  | { type: "boss"; worldId: number }
  | { type: "sentence"; worldId: number }
  | { type: "daily-mission"; mode: "daily" | "clinic" }
  | { type: "trophy-cabinet" }
  | { type: "show-pooja" }
  | { type: "story-shelf" }
  | { type: "story-reader"; storyId: string }
  | { type: "math-shelf" }
  | { type: "math-quiz"; quizId: string }
  | { type: "times-table-shelf" }
  | { type: "times-table-game"; tableId: number; mode: "mult" | "count" | "mixed" };

// ────────────────────────────────────────────────────────────
// Floating ambient stardust / Pokéballs
// ────────────────────────────────────────────────────────────
function FloatingParticles() {
  const particles = useMemo(() => {
    return Array.from({ length: 10 }, (_, i) => ({
      id: i,
      left: (i * 11 + 5) % 95,
      top: (i * 19 + 8) % 90,
      size: 10 + (i % 4) * 4,
      delay: (i % 5) * 0.8,
      duration: 5 + (i % 4) * 1.5,
      opacity: 0.05 + (i % 3) * 0.025,
    }));
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
      {particles.map((p) => (
        <div
          key={p.id}
          className="absolute animate-float"
          style={{
            left: `${p.left}%`,
            top: `${p.top}%`,
            opacity: p.opacity,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
          }}
        >
          <Pokeball size={p.size} />
        </div>
      ))}
    </div>
  );
}

// ────────────────────────────────────────────────────────────
// Badge counter (Stars / Zap)
// ────────────────────────────────────────────────────────────
function BadgeCounter({ count }: { count: number }) {
  const [animate, setAnimate] = useState(false);
  const prevCount = useRef(count);

  useEffect(() => {
    if (count > prevCount.current) {
      setAnimate(true);
      const t = setTimeout(() => setAnimate(false), 600);
      prevCount.current = count;
      return () => clearTimeout(t);
    }
    prevCount.current = count;
  }, [count]);

  return (
    <div className="flex items-center gap-1.5 badge-counter rounded-full px-3.5 py-1.5 shadow-lg">
      <Zap
        className={`w-4 h-4 fill-current ${animate ? "animate-bounce-star" : ""}`}
      />
      <span className="text-base font-black">{count}</span>
    </div>
  );
}

// ────────────────────────────────────────────────────────────
// Back button
// ────────────────────────────────────────────────────────────
function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="btn-touch glass rounded-full p-3 hover:bg-white/20 transition-colors"
      aria-label="Gå tilbage"
    >
      <ArrowLeft className="w-6 h-6" />
    </button>
  );
}

// ────────────────────────────────────────────────────────────
// HOME SCREEN (Cosmic Pokédex Hub)
// ────────────────────────────────────────────────────────────
function HomeScreen({
  onSelectWorld,
  onOpenTrophies,
  onOpenShowPooja,
  onOpenStories,
  onOpenMath,
  onOpenTimesTables,
  onOpenDailyMission,
  onOpenClinic,
  progress,
  canInstallApp,
  onInstallApp,
}: {
  onSelectWorld: (worldId: number) => void;
  onOpenTrophies: () => void;
  onOpenShowPooja: () => void;
  onOpenStories: () => void;
  onOpenMath: () => void;
  onOpenTimesTables: () => void;
  onOpenDailyMission: () => void;
  onOpenClinic: () => void;
  progress: ReturnType<typeof useProgress>["progress"];
  canInstallApp?: boolean;
  onInstallApp?: () => void;
}) {
  const firstRegion = regions[0];
  const [selectedRegionId, setSelectedRegionId] = useState(firstRegion ? firstRegion.id : "kanto");
  const [sfxMuted, setSfxMutedState] = useState(() => isSfxMuted());
  const toggleSfxMute = () => {
    setSfxMutedState((prev) => {
      const next = !prev;
      setSfxMuted(next);
      return next;
    });
  };
  const regionTabsRef = useRef<HTMLDivElement>(null);
  const [showRegionScrollHint, setShowRegionScrollHint] = useState(false);

  const updateRegionScrollHint = useCallback(() => {
    const tabs = regionTabsRef.current;
    if (!tabs) return;
    const lastTab = tabs.lastElementChild as HTMLElement | null;
    if (!lastTab) {
      setShowRegionScrollHint(false);
      return;
    }
    setShowRegionScrollHint(
      lastTab.offsetLeft + lastTab.offsetWidth > tabs.scrollLeft + tabs.clientWidth + 4
    );
  }, []);

  useEffect(() => {
    const tabs = regionTabsRef.current;
    if (!tabs) return;
    updateRegionScrollHint();
    tabs.addEventListener("scroll", updateRegionScrollHint, { passive: true });
    window.addEventListener("resize", updateRegionScrollHint);
    return () => {
      tabs.removeEventListener("scroll", updateRegionScrollHint);
      window.removeEventListener("resize", updateRegionScrollHint);
    };
  }, [updateRegionScrollHint]);

  const revealMoreRegions = useCallback(() => {
    const tabs = regionTabsRef.current;
    if (!tabs) return;
    tabs.scrollBy({
      left: Math.max(tabs.clientWidth * 0.75, 160),
      behavior: "smooth",
    });
  }, []);

  const todayKey = getLocalDateKey();
  const isDailyDoneToday = progress.dailyCompletedDate === todayKey;
  const companion = getCompanionEvolution(progress.companionId, progress.stars);
  const dailyPreview = useMemo(
    () =>
      selectDailyMissionWords(
        progress.unlockedWorlds,
        progress.hardWords,
        progress.wordMastery,
        5
      ),
    [progress.unlockedWorlds, progress.hardWords, progress.wordMastery]
  );

  const activeRegion = regions.find((r) => r.id === selectedRegionId);
  const regionCompletedCount =
    activeRegion?.worlds.filter((w) => progress.completedWorlds.includes(w.id)).length ?? 0;

  return (
    <div className="min-h-full px-4 py-5 pb-20">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 animate-slide-up">
        <div>
          <div className="flex items-center gap-2">
            <Pokeball size={28} />
            <h1 className="text-2xl font-black tracking-tight poke-title">
              Noras Pokédex
            </h1>
          </div>
          <p className="text-white/55 text-xs font-bold mt-0.5 ml-1">
            {progress.completedWorlds.length} / {worlds.length} badges optjent
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={toggleSfxMute}
            className="btn-touch glass rounded-full p-2 border border-white/15 hover:bg-white/20 transition-colors"
            aria-label={sfxMuted ? "Slå lydeffekter til" : "Slå lydeffekter fra"}
            title={sfxMuted ? "Lydeffekter fra" : "Lydeffekter til"}
          >
            {sfxMuted ? (
              <VolumeX className="w-4 h-4 text-white/60" />
            ) : (
              <Volume2 className="w-4 h-4 text-amber-300" />
            )}
          </button>
          {progress.dailyStreak > 0 && (
            <div
              className="flex items-center gap-1 bg-orange-500/20 border border-orange-400/40 text-orange-200 px-2.5 py-1.5 rounded-full text-xs font-black"
              title="Daglig træningsserie"
            >
              <Flame className="w-3.5 h-3.5 text-orange-400 fill-orange-400" />
              {progress.dailyStreak}
            </div>
          )}
          <BadgeCounter count={progress.stars} />
        </div>
      </div>

      {canInstallApp && onInstallApp && (
        <button
          onClick={onInstallApp}
          className="btn-touch w-full mb-4 glass-strong rounded-2xl px-4 py-3 border border-indigo-400/35 flex items-center justify-center gap-2 text-xs font-black text-indigo-100 hover:bg-indigo-500/25 transition"
        >
          <Download className="w-4 h-4 text-indigo-300" />
          Installer Noras Lynord som app på din PC
        </button>
      )}

      {/* Evolving Companion Trainer Card */}
      <div className="glass-strong rounded-3xl p-4 mb-4 animate-slide-up pokeball-bg border border-white/15">
        <div className="flex items-center gap-3.5">
          <button
            onClick={onOpenTrophies}
            aria-label="Åbn Præmieskab og vælg makker"
            className="shrink-0 hover:scale-105 active:scale-95 transition-transform"
          >
            <CompanionBadge companionId={progress.companionId} stars={progress.stars} size="md" />
          </button>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className="font-black text-white text-base truncate">
                Nora & {companion.current.name}
              </p>
            </div>
            <p className="text-xs text-amber-200/90 font-bold truncate">
              {companion.current.title} · {companion.current.motto}
            </p>
            {companion.next && (
              <div className="mt-2">
                <div className="flex items-center justify-between gap-2 text-[10px] font-bold text-white/70 mb-1">
                  <span className="truncate">Næste: {companion.next.emoji} {companion.next.name}</span>
                  <span className="whitespace-nowrap shrink-0 text-amber-200">{progress.stars}/{companion.next.minStars} ⭐</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-300 to-orange-500 transition-all duration-500"
                    style={{ width: `${companion.progressToNext}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          <button
            onClick={onOpenTrophies}
            className="btn-touch shrink-0 flex flex-col items-center justify-center bg-gradient-to-b from-amber-300 to-orange-500 text-slate-950 px-3 py-2 rounded-2xl text-[11px] font-black shadow-lg hover:brightness-105"
          >
            <Trophy className="w-4 h-4 mb-0.5" />
            Præmier
          </button>
        </div>
      </div>

      {/* Vis Pooja Shortcut */}
      <button
        onClick={onOpenShowPooja}
        className="w-full btn-touch mb-4 glass-strong rounded-2xl px-4 py-3 border border-pink-300/35 bg-gradient-to-r from-pink-500/20 via-rose-500/15 to-amber-500/15 flex items-center justify-between gap-3 hover:brightness-110 transition-all animate-slide-up"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-pink-500/25 border border-pink-300/30 flex items-center justify-center shrink-0">
            <Heart className="w-4 h-4 text-pink-300 fill-pink-300" />
          </div>
          <div className="text-left min-w-0">
            <span className="block text-sm font-black text-white leading-tight">
              Vis Pooja
            </span>
            <span className="block text-[11px] font-semibold text-pink-100/80 truncate">
              Se hvad Nora har lært, tid brugt og svære ord
            </span>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-pink-200 shrink-0" />
      </button>

      {/* Adaptive Daily Mission Hero Card (Spaced Repetition + Interleaving) */}
      <button
        onClick={onOpenDailyMission}
        className={`w-full btn-touch rounded-3xl p-4 mb-4 text-left relative overflow-hidden border transition-all animate-slide-up ${
          isDailyDoneToday
            ? "bg-gradient-to-r from-emerald-600/80 via-teal-600/80 to-cyan-600/80 border-emerald-300/40 shadow-lg"
            : "bg-gradient-to-r from-amber-400 via-orange-500 to-pink-500 border-amber-200/50 shadow-[0_10px_28px_rgba(249,115,22,0.32)] hover:brightness-105"
        }`}
      >
        <div className="flex items-center justify-between gap-3 relative z-10">
          <div className="flex items-center gap-3">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shadow-inner ${
                isDailyDoneToday ? "bg-white/20" : "bg-black/15"
              }`}
            >
              {isDailyDoneToday ? "✅" : "🧠"}
            </div>
            <div>
              <span
                className={`block font-black text-base ${
                  isDailyDoneToday ? "text-white" : "text-slate-950"
                }`}
              >
                {isDailyDoneToday ? "Dagens Træning Klaret!" : "Dagens Smart-Træning ⚡"}
              </span>
              <span
                className={`block text-xs font-bold mt-0.5 ${
                  isDailyDoneToday ? "text-emerald-100" : "text-slate-900/80"
                }`}
              >
                {isDailyDoneToday
                  ? "Flot holdt serie! Tryk for en ekstra bonus-runde"
                  : `${dailyPreview.words.length} tilpassede ord + 2 regnestykker (+15 ⭐)`}
              </span>
            </div>
          </div>
          <ChevronRight
            className={`w-5 h-5 shrink-0 ${
              isDailyDoneToday ? "text-white/80" : "text-slate-950/75"
            }`}
          />
        </div>
      </button>

      {/* 2x2 Learning Hub Bento Grid */}
      <div className="grid grid-cols-2 gap-3 mb-5 animate-slide-up">
        <button
          onClick={onOpenStories}
          className="btn-touch bg-gradient-to-br from-emerald-500 to-teal-600 text-white rounded-2xl p-3.5 text-left border border-white/15 shadow-lg hover:brightness-110 transition-all relative overflow-hidden"
        >
          <div className="flex items-center justify-between mb-2">
            <BookOpen className="w-6 h-6 text-amber-200" />
            <span className="text-[10px] font-black bg-black/20 px-2 py-0.5 rounded-full">
              {progress.completedStories.length}/{stories.length}
            </span>
          </div>
          <span className="block font-black text-sm leading-tight">Noras Læsehjørne</span>
          <span className="block text-[11px] text-white/80 font-semibold mt-0.5">
            Historier & quiz 📚
          </span>
        </button>

        <button
          onClick={onOpenMath}
          className="btn-touch bg-gradient-to-br from-sky-500 to-indigo-600 text-white rounded-2xl p-3.5 text-left border border-white/15 shadow-lg hover:brightness-110 transition-all relative overflow-hidden"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xl">🧮</span>
            <span className="text-[10px] font-black bg-black/20 px-2 py-0.5 rounded-full">
              {progress.completedMathQuizzes.length}/{mathQuizzes.length}
            </span>
          </div>
          <span className="block font-black text-sm leading-tight">Noras Regnehjørne</span>
          <span className="block text-[11px] text-white/80 font-semibold mt-0.5">
            Med 10-ramme 💡
          </span>
        </button>

        <button
          onClick={onOpenTimesTables}
          className="btn-touch bg-gradient-to-br from-purple-500 to-pink-600 text-white rounded-2xl p-3.5 text-left border border-white/15 shadow-lg hover:brightness-110 transition-all relative overflow-hidden"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xl">✖️</span>
            <span className="text-[10px] font-black bg-black/20 px-2 py-0.5 rounded-full">
              {(progress.completedTimesTables.length + progress.completedTimesTablesCount.length)}/40
            </span>
          </div>
          <span className="block font-black text-sm leading-tight">Noras Tabeller</span>
          <span className="block text-[11px] text-white/80 font-semibold mt-0.5">
            Gitter & Lyn-Duel ⚡
          </span>
        </button>

        <button
          onClick={onOpenClinic}
          className="btn-touch bg-gradient-to-br from-rose-500 to-orange-600 text-white rounded-2xl p-3.5 text-left border border-white/15 shadow-lg hover:brightness-110 transition-all relative overflow-hidden"
        >
          <div className="flex items-center justify-between mb-2">
            <Brain className="w-6 h-6 text-amber-200" />
            <span className="text-[10px] font-black bg-black/20 px-2 py-0.5 rounded-full">
              {progress.hardWords.length > 0 ? `${progress.hardWords.length} svære` : "Klar"}
            </span>
          </div>
          <span className="block font-black text-sm leading-tight">Ord-Klinik</span>
          <span className="block text-[11px] text-white/80 font-semibold mt-0.5">
            Styrk drille-ord 💪
          </span>
        </button>
      </div>

      {/* Region Tabs */}
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-black uppercase tracking-widest text-white/55">
          Ord-Eventyr · Regioner
        </span>
        <span className="text-xs font-bold text-amber-300">
          {regionCompletedCount} / {activeRegion?.worlds.length ?? 12} klaret
        </span>
      </div>

      <div className="relative mb-4 animate-slide-up">
        <div
          ref={regionTabsRef}
          role="tablist"
          aria-label="Vælg niveau"
          className="flex gap-2 overflow-x-auto pb-1.5 pr-10 scrollbar-hide scroll-smooth"
        >
          {regions.map((region) => (
            <button
              key={region.id}
              type="button"
              role="tab"
              aria-selected={selectedRegionId === region.id}
              onClick={() => setSelectedRegionId(region.id)}
              className={`shrink-0 whitespace-nowrap px-4 py-2 rounded-xl font-extrabold text-xs sm:text-sm transition-all ${
                selectedRegionId === region.id
                  ? "bg-white text-indigo-950 shadow-lg scale-[1.03]"
                  : "glass text-white/70 hover:bg-white/15"
              }`}
            >
              {region.name}
            </button>
          ))}
        </div>
        {showRegionScrollHint && (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-0 top-0 bottom-1.5 w-14 bg-gradient-to-l from-slate-950/95 via-slate-950/60 to-transparent"
            />
            <button
              type="button"
              onClick={revealMoreRegions}
              aria-label="Vis flere levels"
              className="absolute right-0.5 top-1/2 -translate-y-1/2 rounded-full bg-white/95 p-1.5 text-indigo-950 shadow-lg transition-transform hover:scale-105 active:scale-95"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      {/* Route Grid */}
      <div className="grid grid-cols-2 gap-3">
        {activeRegion?.worlds.map((world, i) => {
          const isUnlocked = progress.unlockedWorlds.includes(world.id);
          const isCompleted = progress.completedWorlds.includes(world.id);
          const isBossDone = progress.bossDefeatedWorlds.includes(world.id);
          const mastery = getWorldMasterySummary(world.words, progress.wordMastery);

          return (
            <button
              key={world.id}
              onClick={() => isUnlocked && onSelectWorld(world.id)}
              disabled={!isUnlocked}
              className={`
                btn-touch rounded-2xl p-4 text-left relative overflow-hidden
                animate-pop-in stagger-${(i % 12) + 1} border
                ${
                  isUnlocked
                    ? `world-${((world.id - 1) % 12) + 1} border-white/20 shadow-lg hover:shadow-xl hover:scale-[1.02]`
                    : "bg-slate-900/60 border-white/5"
                }
                transition-all duration-200
              `}
              id={`world-${world.id}`}
            >
              {/* Status Badges */}
              <div className="absolute top-2.5 right-2.5 flex items-center gap-1">
                {isBossDone && (
                  <div className="bg-amber-300 rounded-full p-1 shadow" title="Boss besejret!">
                    <Crown className="w-3.5 h-3.5 text-slate-950" />
                  </div>
                )}
                {isCompleted && (
                  <div className="bg-yellow-400 rounded-full p-1 shadow" title="Rute klaret!">
                    <Trophy className="w-3.5 h-3.5 text-slate-950" />
                  </div>
                )}
              </div>

              {!isUnlocked && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/25">
                  <Lock className="w-7 h-7 text-white/35" />
                </div>
              )}

              <div className={!isUnlocked ? "opacity-30 grayscale" : ""}>
                <span className="text-3xl block mb-1 drop-shadow-sm">{world.emoji}</span>
                <h2 className="text-sm font-black leading-tight text-white drop-shadow-sm">
                  {world.name}
                </h2>
                <p className="text-[11px] text-white/85 mt-0.5 font-semibold">
                  Rute {world.id} · {world.words.length} ord
                </p>

                {/* Live Word Mastery Mini-Bar */}
                {isUnlocked && (
                  <div className="mt-2.5">
                    <div className="w-full h-1.5 rounded-full bg-black/25 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-white/90 transition-all duration-500"
                        style={{
                          width: `${Math.max(
                            isCompleted ? 100 : 0,
                            Math.round((mastery.practicedCount / mastery.total) * 100)
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────
// WORLD MENU (Select mode — now with Boss Arena & Sentence Detective!)
// ────────────────────────────────────────────────────────────
function WorldMenuScreen({
  world,
  progress,
  onBack,
  onSelectMode,
}: {
  world: World;
  progress: ReturnType<typeof useProgress>["progress"];
  onBack: () => void;
  onSelectMode: (mode: "listen" | "find" | "memory" | "spell" | "train" | "boss" | "sentence") => void;
}) {
  const isBossDefeated = progress.bossDefeatedWorlds.includes(world.id);

  const modes = [
    {
      key: "listen" as const,
      icon: BookOpen,
      title: "Lyt og Lær",
      desc: "Hør ordene med Stavelses-briller & lydtips",
      gradient: "from-sky-500 to-cyan-600",
    },
    {
      key: "find" as const,
      icon: Target,
      title: "Fang Ordet!",
      desc: "Find det rigtige ord & byg combo",
      gradient: "from-rose-500 to-orange-500",
    },
    {
      key: "sentence" as const,
      icon: Search,
      title: "Sætnings-Detektiv",
      desc: "Sæt det rigtige ord ind i en dansk sætning!",
      gradient: "from-teal-500 to-emerald-600",
      badge: "NY",
    },
    {
      key: "spell" as const,
      icon: Type,
      title: "Stav Ordet",
      desc: "Byg ordet med smart bogstav-hjælp",
      gradient: "from-indigo-500 to-purple-600",
    },
    {
      key: "memory" as const,
      icon: Layers,
      title: "Vendespil",
      desc: "Find to ens ord og styrk hukommelsen",
      gradient: "from-emerald-500 to-green-600",
    },
    {
      key: "train" as const,
      icon: Train,
      title: "Ord-Toget",
      desc: "Fyld vognen med det rigtige ord",
      gradient: "from-amber-500 to-yellow-600",
    },
  ];

  return (
    <div className="min-h-full px-4 py-6 pb-16">
      {/* Header */}
      <div className="flex items-center gap-4 mb-5 animate-slide-up">
        <BackButton onClick={onBack} />
        <div>
          <h1 className="text-xl font-black text-white">
            {world.emoji} {world.name}
          </h1>
          <p className="text-white/55 text-sm font-semibold">Rute {world.id} · Vælg en øvelse</p>
        </div>
      </div>

      {/* Words preview with Leitner mastery dots */}
      <div className="glass-strong rounded-2xl p-4 mb-5 animate-pop-in pokeball-bg border border-white/15">
        <p className="text-[11px] font-black text-white/55 uppercase tracking-widest mb-2.5">
          Ord i denne rute (tryk for at høre)
        </p>
        <div className="flex flex-wrap gap-2">
          {world.words.map((w) => {
            const box = progress.wordMastery[w.text.toLowerCase()]?.box ?? 0;
            const dotColor =
              box >= 4
                ? "bg-emerald-400"
                : box >= 2
                ? "bg-sky-400"
                : box === 1
                ? "bg-amber-400"
                : "bg-white/25";
            return (
              <button
                key={w.id}
                onClick={() => playWord(w.text)}
                className="bg-white/10 hover:bg-white/20 active:scale-95 transition rounded-full px-3 py-1 text-sm font-bold flex items-center gap-1.5 border border-white/10"
              >
                <span className={`w-2 h-2 rounded-full ${dotColor}`} />
                {w.text}
              </button>
            );
          })}
        </div>
      </div>

      {/* Featured Boss Arena Challenge */}
      <button
        onClick={() => onSelectMode("boss")}
        id="mode-boss"
        className="btn-touch w-full rounded-2xl p-4 mb-4 flex items-center gap-4 bg-gradient-to-r from-amber-400 via-orange-500 to-rose-600 text-slate-950 shadow-[0_8px_24px_rgba(244,63,94,0.32)] hover:brightness-105 transition-all border border-amber-200/50"
      >
        <div className="bg-black/15 rounded-xl p-3">
          <Swords className="w-6 h-6 text-slate-950" />
        </div>
        <div className="text-left flex-1">
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-black">Boss-Kamp: Lyn-Arena!</h3>
            {isBossDefeated && (
              <span className="bg-slate-950/20 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded-full">
                👑 KLARET
              </span>
            )}
          </div>
          <p className="text-slate-950/80 text-xs font-bold">
            Udfordr rutens vilde Boss med din makker! (+12 ⭐)
          </p>
        </div>
        <ChevronRight className="w-5 h-5 text-slate-950/70" />
      </button>

      {/* Mode cards */}
      <div className="space-y-3">
        {modes.map((mode, i) => (
          <button
            key={mode.key}
            onClick={() => onSelectMode(mode.key)}
            className={`
              btn-touch w-full rounded-2xl p-4 flex items-center gap-4
              bg-gradient-to-r ${mode.gradient}
              shadow-lg hover:shadow-xl hover:scale-[1.01] border border-white/15
              transition-all duration-200
              animate-pop-in stagger-${i + 2}
            `}
            id={`mode-${mode.key}`}
          >
            <div className="bg-white/20 rounded-xl p-3">
              <mode.icon className="w-6 h-6 text-white" />
            </div>
            <div className="text-left flex-1">
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black text-white">{mode.title}</h3>
                {"badge" in mode && mode.badge && (
                  <span className="bg-amber-300 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded-full">
                    {mode.badge}
                  </span>
                )}
              </div>
              <p className="text-white/85 text-xs sm:text-sm font-semibold">{mode.desc}</p>
            </div>
            <ChevronRight className="w-5 h-5 text-white/60" />
          </button>
        ))}
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────
// MODE 1: LYT OG LÆR (Orthographic Mapping + Stavelses-briller)
// ────────────────────────────────────────────────────────────
function ListenScreen({
  world,
  progress,
  onBack,
}: {
  world: World;
  progress: ReturnType<typeof useProgress>["progress"];
  onBack: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [showSyllables, setShowSyllables] = useState(true);
  const word = world.words[index] ?? world.words[0]!;
  const phonicsTip = getPhonicsTip(word.text);
  const masteryBox = progress.wordMastery[word.text.toLowerCase()]?.box ?? 0;
  const boxInfo = BOX_LABELS[masteryBox] ?? BOX_LABELS[0]!;

  useEffect(() => {
    preloadWords(world.words.map((w) => w.text));
  }, [world]);

  // NO auto-play — user must tap
  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, [word.text]);

  const handleSpeak = useCallback(() => {
    playWord(word.text);
  }, [word.text]);

  const prev = () => setIndex((i) => Math.max(0, i - 1));
  const next = () => setIndex((i) => Math.min(world.words.length - 1, i + 1));

  return (
    <div className="min-h-full px-4 py-6 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 animate-slide-up">
        <BackButton onClick={onBack} />
        <span className="text-white/70 font-bold text-sm">
          {index + 1} / {world.words.length}
        </span>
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

      {/* Progress bar */}
      <div className="w-full h-2.5 rounded-full bg-white/10 mb-6 overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-500 transition-all duration-500"
          style={{
            width: `${((index + 1) / world.words.length) * 100}%`,
          }}
        />
      </div>

      {/* Word display — tap to hear */}
      <div className="flex-1 flex flex-col items-center justify-center gap-5">
        <span className={`text-xs font-black px-3 py-1 rounded-full glass border border-white/15 ${boxInfo.color}`}>
          Niveau: {boxInfo.label}
        </span>

        <button
          onClick={handleSpeak}
          className="animate-pop-in"
          aria-label={`Læs ordet ${word.text} højt`}
        >
          <div className="glass-strong rounded-3xl px-10 py-10 flex flex-col items-center gap-4 hover:bg-white/15 active:scale-95 transition-all animate-float border border-white/20">
            <span className="text-6xl sm:text-7xl font-black tracking-wide text-white animate-electric-glow">
              <SyllableWord word={word.text} showSyllables={showSyllables} surface="dark" />
            </span>
            <div className="flex items-center gap-2 text-amber-300">
              <Volume2 className="w-6 h-6" />
              <span className="text-sm font-extrabold">Tryk for at lytte</span>
            </div>
          </div>
        </button>

        {/* Phonics & Orthographic Tip */}
        {phonicsTip && (
          <div className="glass rounded-2xl px-4 py-3 max-w-sm text-center border border-sky-300/25 animate-pop-in">
            <p className="text-xs font-black text-sky-200 flex items-center justify-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              Lyd-trick: {phonicsTip.label}
            </p>
            <p className="text-xs text-white/80 font-semibold mt-1">{phonicsTip.explanation}</p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between mt-auto pt-4 animate-slide-up">
        <button
          onClick={prev}
          disabled={index === 0}
          className="btn-touch glass rounded-2xl px-6 py-3 font-bold disabled:opacity-30 transition-opacity"
        >
          ← Forrige
        </button>
        <button
          onClick={next}
          disabled={index === world.words.length - 1}
          className="btn-touch glass rounded-2xl px-6 py-3 font-bold disabled:opacity-30 transition-opacity"
        >
          Næste →
        </button>
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────
// MODE 2: FANG ORDET (Adaptive Distractors + Mastery Logging)
// ────────────────────────────────────────────────────────────
function FindScreen({
  world,
  onBack,
  progress,
  addStars,
  recordWordAttempt,
  completeWorld,
}: {
  world: World;
  onBack: () => void;
  progress: ReturnType<typeof useProgress>["progress"];
  addStars: (n: number) => void;
  recordWordAttempt: (w: string, isCorrect: boolean) => void;
  completeWorld: (id: number) => void;
}) {
  const [index, setIndex] = useState(0);
  const [options, setOptions] = useState<string[]>([]);
  const [shakeId, setShakeId] = useState<string | null>(null);
  const [correct, setCorrect] = useState<string | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [missedWords, setMissedWords] = useState<string[]>([]);
  const [combo, setCombo] = useState(0);
  const [finished, setFinished] = useState(false);

  const word = world.words[index] ?? world.words[0]!;

  const generateOptions = useCallback(
    (currentWord: string) => {
      const allWords = worlds.flatMap((w) => w.words.map((wo) => wo.text));
      // Smarter orthographic distractors on higher worlds for escalating challenge!
      const mode = world.id >= 7 ? "challenge" : "gentle";
      const smartOthers = selectSmartDistractors(currentWord, allWords, 2, mode);
      setOptions(shuffle([currentWord, ...smartOthers]));
    },
    [world.id]
  );

  useEffect(() => {
    preloadWords(world.words.map((w) => w.text));
  }, [world]);

  useEffect(() => {
    if (!finished) {
      generateOptions(word.text);
      setCorrect(null);
      setShakeId(null);
      const timer = setTimeout(() => playWord(word.text), 400);
      return () => {
        clearTimeout(timer);
        stopAudio();
      };
    }
  }, [index, word.text, generateOptions, finished]);

  const handlePick = (picked: string) => {
    if (correct) return;

    if (picked === word.text) {
      setCorrect(picked);
      setCombo((c) => c + 1);
      addStars(1);
      recordWordAttempt(word.text, true);
      playCorrectSound();

      confetti({
        particleCount: 30,
        spread: 50,
        origin: { y: 0.7 },
        colors: ["#FACC15", "#EF4444", "#38BDF8", "#34d399"],
      });

      setTimeout(() => {
        if (index < world.words.length - 1) {
          setIndex((i) => i + 1);
        } else {
          if (mistakes === 0) {
            completeWorld(world.id);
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
      setMissedWords((prev) =>
        prev.includes(word.text) ? prev : [...prev, word.text]
      );
      recordWordAttempt(word.text, false);
      playWrongSound();
      setTimeout(() => setShakeId(null), 500);
    }
  };

  const handleReplay = () => playWord(word.text);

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
            {perfect ? "Gotcha!" : "Godt klaret!"}
          </h2>
          <p className="text-white/75 mb-4 text-sm font-semibold">
            {perfect
              ? `Alle ${world.words.length} ord fanget! Du fik en ny badge! ⚡`
              : `Du havde ${mistakes} fejl — de er gemt i din Ord-Klinik, så vi kan gøre dem stærke!`}
          </p>
          {!perfect && missedWords.length > 0 && (
            <div className="mb-5 bg-black/25 rounded-2xl p-3 border border-white/10">
              <p className="text-[11px] font-black text-amber-200 uppercase tracking-wider mb-2">
                Tryk for at høre igen
              </p>
              <div className="flex flex-wrap gap-2 justify-center">
                {missedWords.slice(0, 3).map((w) => (
                  <button
                    key={w}
                    onClick={() => playWord(w)}
                    className="btn-touch flex items-center gap-1.5 rounded-full bg-rose-500/20 border border-rose-400/35 px-3 py-1.5 text-xs font-black text-white hover:bg-rose-500/35 transition"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-amber-300" />
                    {w}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="flex gap-3 justify-center">
            <button
              onClick={onBack}
              className="btn-touch bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-2xl px-6 py-3 font-black flex items-center gap-2 shadow-lg hover:brightness-110 active:scale-95 transition-all"
            >
              <Check className="w-5 h-5" /> Fortsæt
            </button>
            {!perfect && (
              <button
                onClick={() => {
                  setIndex(0);
                  setMistakes(0);
                  setMissedWords([]);
                  setCombo(0);
                  setFinished(false);
                }}
                className="btn-touch bg-gradient-to-r from-rose-600 to-orange-500 rounded-2xl px-5 py-3 font-black flex items-center gap-2"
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
    <div className="min-h-full px-4 py-6 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 animate-slide-up">
        <BackButton onClick={onBack} />
        <div className="flex items-center gap-2">
          <span className="text-white/70 font-bold text-sm">
            {index + 1} / {world.words.length}
          </span>
          {combo >= 2 && (
            <span className="bg-amber-400 text-slate-950 px-2.5 py-0.5 rounded-full text-xs font-black flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 fill-current" /> x{combo}
            </span>
          )}
        </div>
        <BadgeCounter count={progress.stars} />
      </div>

      {/* Progress bar */}
      <div className="w-full h-2.5 rounded-full bg-white/10 mb-8 overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-rose-500 via-orange-400 to-amber-300 transition-all duration-500"
          style={{
            width: `${((index + 1) / world.words.length) * 100}%`,
          }}
        />
      </div>

      {/* Speaker */}
      <div className="flex-1 flex flex-col items-center justify-center">
        <button
          onClick={handleReplay}
          className="mb-10 animate-pop-in"
          aria-label="Hør ordet igen"
        >
          <div className="glass-strong rounded-full p-8 animate-pulse-glow hover:bg-white/15 transition-colors border border-amber-300/35">
            <Volume2 className="w-14 h-14 text-amber-300" />
          </div>
          <p className="text-center text-white/60 text-sm font-bold mt-3">
            Tryk for at høre ordet
          </p>
        </button>

        {/* Options */}
        <div className="w-full max-w-sm space-y-4">
          {options.map((opt, i) => {
            const isCorrectPick = correct === opt;
            const isShaking = shakeId === opt;
            return (
              <button
                key={`${index}-${opt}-${i}`}
                onClick={() => handlePick(opt)}
                className={`
                  btn-touch w-full rounded-2xl py-5 text-3xl font-black
                  transition-all duration-200 border-b-4
                  ${
                    isCorrectPick
                      ? "bg-gradient-to-r from-emerald-500 to-green-500 border-emerald-700 scale-105 shadow-xl"
                      : isShaking
                      ? "bg-rose-500/80 border-rose-700 animate-shake"
                      : "glass-strong border-white/20 hover:bg-white/15"
                  }
                  animate-pop-in stagger-${i + 1}
                `}
                disabled={!!correct}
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

// ────────────────────────────────────────────────────────────
// APP (Root)
// ────────────────────────────────────────────────────────────
export default function App() {
  const [screen, setScreenState] = useState<Screen>({ type: "home" });
  const isPoppingRef = useRef(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => setInstallPrompt(null);
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  const handleInstallApp = useCallback(async () => {
    if (!installPrompt) return;
    try {
      await installPrompt.prompt();
      await installPrompt.userChoice;
    } catch {
      // Ignore install prompt errors
    } finally {
      setInstallPrompt(null);
    }
  }, [installPrompt]);

  const setScreen = useCallback((next: Screen) => {
    setScreenState((prev) => {
      if (JSON.stringify(prev) === JSON.stringify(next)) return prev;
      if (!isPoppingRef.current && typeof window !== "undefined") {
        try {
          window.history.pushState({ noraScreen: next }, "");
        } catch {
          // Ignore history API errors
        }
      }
      return next;
    });
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.history.replaceState({ noraScreen: { type: "home" } }, "");
    } catch {
      // Ignore history API errors
    }
    const onPopState = (event: PopStateEvent) => {
      const state = event.state as { noraScreen?: Screen } | null;
      isPoppingRef.current = true;
      setScreenState(state?.noraScreen ?? { type: "home" });
      isPoppingRef.current = false;
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const {
    progress,
    addStars,
    recordWordAttempt,
    setCompanion,
    completeDailyMission,
    defeatBoss,
    completeWorld,
    completeStory,
    completeMathQuiz,
    completeTimesTable,
    completeTimesTableCount,
    resetProgress,
    restoreProgress,
    addPracticeSeconds,
  } = useProgress();

  const goHome = useCallback(() => setScreen({ type: "home" }), []);
  const goWorldMenu = useCallback(
    (worldId: number) => setScreen({ type: "world-menu", worldId }),
    []
  );
  const goTrophies = useCallback(() => setScreen({ type: "trophy-cabinet" }), []);
  const goShowPooja = useCallback(() => setScreen({ type: "show-pooja" }), []);
  const goStories = useCallback(() => setScreen({ type: "story-shelf" }), []);
  const goMath = useCallback(() => setScreen({ type: "math-shelf" }), []);
  const goTimesTables = useCallback(() => setScreen({ type: "times-table-shelf" }), []);
  const goDailyMission = useCallback(
    () => setScreen({ type: "daily-mission", mode: "daily" }),
    []
  );
  const goClinic = useCallback(
    () => setScreen({ type: "daily-mission", mode: "clinic" }),
    []
  );
  const getWorld = (id: number) => worlds.find((w) => w.id === id) ?? worlds[0]!;

  // Track active practice seconds only while inside a learning screen & visible tab
  const isPracticeScreen =
    screen.type !== "home" &&
    screen.type !== "trophy-cabinet" &&
    screen.type !== "show-pooja";

  useEffect(() => {
    if (!isPracticeScreen || typeof window === "undefined") return;
    let sessionStart = document.visibilityState === "visible" ? Date.now() : null;

    const flush = () => {
      if (sessionStart === null) return;
      const elapsedSec = Math.floor((Date.now() - sessionStart) / 1000);
      if (elapsedSec > 0) {
        addPracticeSeconds(elapsedSec);
        sessionStart = Date.now();
      }
    };

    const interval = window.setInterval(flush, 15000);
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        flush();
        sessionStart = null;
      } else {
        sessionStart = Date.now();
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
      flush();
    };
  }, [isPracticeScreen, addPracticeSeconds]);

  // Scroll to top when switching screens
  useEffect(() => {
    const rootEl = document.getElementById("root");
    if (rootEl) rootEl.scrollTop = 0;
  }, [screen]);

  // iOS audio context unlock
  const initialized = useRef(false);
  useEffect(() => {
    const handler = () => {
      if (!initialized.current) {
        initialized.current = true;
        unlockAudio();
      }
    };
    document.addEventListener("touchstart", handler, { once: true });
    document.addEventListener("click", handler, { once: true });
    return () => {
      document.removeEventListener("touchstart", handler);
      document.removeEventListener("click", handler);
    };
  }, []);

  return (
    <div className="min-h-screen aurora-canvas text-white font-sans overflow-hidden relative">
      {/* Subtle layered artwork + cosmic aurora veil */}
      <div
        className="fixed inset-0 z-0 bg-cover bg-center bg-no-repeat opacity-20 pointer-events-none"
        style={{ backgroundImage: "url('/bg.webp')" }}
      />
      <FloatingParticles />

      <div className="relative z-10 max-w-lg mx-auto min-h-screen flex flex-col">
        <Suspense
          fallback={
            <div className="min-h-screen flex items-center justify-center text-white/75 font-bold">
              Indlæser...
            </div>
          }
        >
        {screen.type === "home" && (
          <HomeScreen
            onSelectWorld={goWorldMenu}
            onOpenTrophies={goTrophies}
            onOpenShowPooja={goShowPooja}
            onOpenStories={goStories}
            onOpenMath={goMath}
            onOpenTimesTables={goTimesTables}
            onOpenDailyMission={goDailyMission}
            onOpenClinic={goClinic}
            progress={progress}
            canInstallApp={Boolean(installPrompt)}
            onInstallApp={handleInstallApp}
          />
        )}

        {screen.type === "trophy-cabinet" && (
          <TrophyCabinet
            progress={progress}
            onBack={goHome}
            onSelectCompanion={setCompanion}
            onOpenClinic={goClinic}
            onResetProgress={resetProgress}
            onRestoreProgress={restoreProgress}
          />
        )}

        {screen.type === "show-pooja" && (
          <ShowPooja
            progress={progress}
            onBack={goHome}
            onOpenClinic={goClinic}
          />
        )}

        {screen.type === "daily-mission" && (
          <DailyMissionGame
            mode={screen.mode}
            progress={progress}
            onBack={goHome}
            onWordAttempt={recordWordAttempt}
            onComplete={() => {
              if (screen.mode === "daily") {
                completeDailyMission();
              } else {
                addStars(5);
              }
              goHome();
            }}
          />
        )}

        {screen.type === "story-shelf" && (
          <StoryShelf
            progress={progress}
            onSelectStory={(storyId) => setScreen({ type: "story-reader", storyId })}
            onBack={goHome}
          />
        )}

        {screen.type === "story-reader" && (
          <StoryReader
            storyId={screen.storyId}
            onBack={() => setScreen({ type: "story-shelf" })}
            onComplete={() => {
              completeStory(screen.storyId);
              setScreen({ type: "story-shelf" });
            }}
            isCompletedBefore={progress.completedStories?.includes(screen.storyId) ?? false}
          />
        )}

        {screen.type === "world-menu" && (
          <WorldMenuScreen
            world={getWorld(screen.worldId)}
            progress={progress}
            onBack={goHome}
            onSelectMode={(mode) =>
              setScreen({ type: mode, worldId: screen.worldId })
            }
          />
        )}

        {screen.type === "listen" && (
          <ListenScreen
            world={getWorld(screen.worldId)}
            progress={progress}
            onBack={() => goWorldMenu(screen.worldId)}
          />
        )}

        {screen.type === "find" && (
          <FindScreen
            world={getWorld(screen.worldId)}
            onBack={() => goWorldMenu(screen.worldId)}
            progress={progress}
            addStars={addStars}
            recordWordAttempt={recordWordAttempt}
            completeWorld={completeWorld}
          />
        )}

        {screen.type === "boss" && (
          <BossBattleGame
            world={getWorld(screen.worldId)}
            companionId={progress.companionId}
            stars={progress.stars}
            onBack={() => goWorldMenu(screen.worldId)}
            onWordAttempt={recordWordAttempt}
            onBossDefeated={defeatBoss}
          />
        )}

        {screen.type === "sentence" && (
          <SentenceDetectiveGame
            world={getWorld(screen.worldId)}
            onBack={() => goWorldMenu(screen.worldId)}
            onWordAttempt={recordWordAttempt}
            onComplete={(starsEarned) => {
              addStars(starsEarned);
              completeWorld(screen.worldId);
              goWorldMenu(screen.worldId);
            }}
          />
        )}

        {screen.type === "memory" && (
          <MemoryGame
            world={getWorld(screen.worldId)}
            onBack={() => goWorldMenu(screen.worldId)}
            addStars={addStars}
            completeWorld={completeWorld}
            onWordAttempt={recordWordAttempt}
          />
        )}

        {screen.type === "spell" && (
          <SpellWordGame
            world={getWorld(screen.worldId)}
            onBack={() => goWorldMenu(screen.worldId)}
            onWordAttempt={recordWordAttempt}
            onComplete={(starsEarned) => {
              addStars(starsEarned);
              completeWorld(screen.worldId);
              goWorldMenu(screen.worldId);
            }}
          />
        )}

        {screen.type === "train" && (
          <TrainGame
            world={getWorld(screen.worldId)}
            onBack={() => goWorldMenu(screen.worldId)}
            onWordAttempt={recordWordAttempt}
            onComplete={(starsEarned) => {
              addStars(starsEarned);
              completeWorld(screen.worldId);
              goWorldMenu(screen.worldId);
            }}
          />
        )}

        {screen.type === "math-shelf" && (
          <MathShelf
            progress={progress}
            onSelectQuiz={(quizId) => setScreen({ type: "math-quiz", quizId })}
            onBack={goHome}
          />
        )}

        {screen.type === "math-quiz" && (
          <MathQuiz
            quizId={screen.quizId}
            onBack={() => setScreen({ type: "math-shelf" })}
            onComplete={() => {
              completeMathQuiz(screen.quizId);
              setScreen({ type: "math-shelf" });
            }}
          />
        )}

        {screen.type === "times-table-shelf" && (
          <TimesTableShelf
            progress={progress}
            onSelectTable={(tableId, mode) =>
              setScreen({ type: "times-table-game", tableId, mode })
            }
            onBack={goHome}
          />
        )}

        {screen.type === "times-table-game" && (
          <TimesTableGame
            tableId={screen.tableId}
            mode={screen.mode}
            onBack={() => setScreen({ type: "times-table-shelf" })}
            onComplete={() => {
              if (screen.mode === "mult") {
                completeTimesTable(screen.tableId);
              } else if (screen.mode === "count") {
                completeTimesTableCount(screen.tableId);
              } else {
                addStars(10);
              }
              setScreen({ type: "times-table-shelf" });
            }}
          />
        )}
        </Suspense>
      </div>
    </div>
  );
}
