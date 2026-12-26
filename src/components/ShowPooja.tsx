import { useMemo, useState } from "react";
import {
  ArrowLeft,
  Clock,
  Flame,
  Heart,
  Sparkles,
  Volume2,
  Share2,
  Check,
  AlertCircle,
  Trophy,
} from "lucide-react";
import type { Progress } from "../hooks/useProgress";
import { worlds } from "../data/words";
import { stories } from "../data/stories";
import { mathQuizzes } from "../data/math";
import { playWord } from "../hooks/useAudio";
import { getPhonicsTip } from "../utils/danishPhonics";
import {
  getCompanionEvolution,
  getLocalDateKey,
  getOverallMasteryStats,
} from "../utils/spacedRepetition";
import { CompanionBadge } from "./VisualParts";

interface ShowPoojaProps {
  progress: Progress;
  onBack: () => void;
  onOpenClinic?: () => void;
}

function formatDurationDanish(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds));
  if (sec === 0) return "0 min";
  if (sec < 60) return `${sec} sek`;
  const totalMinutes = Math.round(sec / 60);
  if (totalMinutes < 60) return `${totalMinutes} min`;
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return mins === 0 ? `${hours} t` : `${hours} t ${mins} min`;
}

const WEEKDAY_SHORT = ["søn", "man", "tir", "ons", "tor", "fre", "lør"];

export function ShowPooja({ progress, onBack, onOpenClinic }: ShowPoojaProps) {
  const [shareMessage, setShareMessage] = useState<string | null>(null);
  const stats = getOverallMasteryStats(progress.wordMastery);
  const evolution = getCompanionEvolution(progress.companionId, progress.stars);

  const todayKey = getLocalDateKey();
  const todaySeconds = progress.practiceSecondsByDate[todayKey] ?? 0;

  const last7Days = useMemo(() => {
    const now = new Date();
    const days: { key: string; label: string; seconds: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = getLocalDateKey(d);
      const label = i === 0 ? "i dag" : (WEEKDAY_SHORT[d.getDay()] ?? "");
      days.push({
        key,
        label,
        seconds: progress.practiceSecondsByDate[key] ?? 0,
      });
    }
    return days;
  }, [progress.practiceSecondsByDate]);

  const weekSeconds = useMemo(
    () => last7Days.reduce((sum, d) => sum + d.seconds, 0),
    [last7Days]
  );
  const maxDaySeconds = useMemo(
    () => Math.max(60, ...last7Days.map((d) => d.seconds)),
    [last7Days]
  );

  const masteredShowcase = useMemo(() => {
    return Object.entries(progress.wordMastery)
      .filter(([, rec]) => rec.box >= 3 || (rec.correct >= 2 && rec.wrong === 0))
      .sort((a, b) => b[1].box - a[1].box || b[1].correct - a[1].correct)
      .slice(0, 10)
      .map(([word]) => word);
  }, [progress.wordMastery]);

  const trickyWords = useMemo(() => {
    const fromMastery = Object.entries(progress.wordMastery)
      .filter(([, rec]) => rec.wrong > 0)
      .sort((a, b) => b[1].wrong - a[1].wrong || a[1].correct - b[1].correct)
      .map(([word, rec]) => ({ word, wrong: rec.wrong }));

    const seen = new Set(fromMastery.map((x) => x.word));
    for (const hw of progress.hardWords) {
      const key = hw.toLowerCase();
      if (!seen.has(key)) {
        fromMastery.push({ word: hw, wrong: 0 });
        seen.add(key);
      }
    }
    return fromMastery.slice(0, 8);
  }, [progress.wordMastery, progress.hardWords]);

  const trickyPatterns = useMemo(() => {
    const map = new Map<string, { label: string; wrong: number; words: string[] }>();
    for (const [word, rec] of Object.entries(progress.wordMastery)) {
      if (rec.wrong <= 0) continue;
      const tip = getPhonicsTip(word);
      if (!tip) continue;
      const existing = map.get(tip.label) ?? { label: tip.label, wrong: 0, words: [] };
      existing.wrong += rec.wrong;
      if (!existing.words.includes(word)) existing.words.push(word);
      map.set(tip.label, existing);
    }
    return Array.from(map.values())
      .sort((a, b) => b.wrong - a.wrong)
      .slice(0, 4);
  }, [progress.wordMastery]);

  const handleShare = async () => {
    const summaryLines = [
      "Vis Pooja — Noras Lynord",
      `⭐ Stjerner: ${progress.stars}`,
      `🏅 Ruter/badges: ${progress.completedWorlds.length} / ${worlds.length}`,
      `📚 Ord øvet / mestret: ${stats.practicedWords} / ${stats.masteredWords}`,
      `⏱️ Tid brugt i alt: ${formatDurationDanish(progress.totalPracticeSeconds)} (i dag: ${formatDurationDanish(todaySeconds)})`,
      trickyWords.length > 0
        ? `🧠 Øver lige nu: ${trickyWords
            .slice(0, 5)
            .map((w) => w.word)
            .join(", ")}`
        : "✨ Ingen svære ord registreret endnu",
    ];
    const text = summaryLines.join("\n");

    try {
      if (navigator.share) {
        await navigator.share({ title: "Vis Pooja — Noras Lynord", text });
        setShareMessage("Delt!");
        return;
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        setShareMessage("Kopieret — klar til at sende til Pooja!");
        return;
      }
      setShareMessage("Deling understøttes ikke i denne browser.");
    } catch {
      // User cancelled share or clipboard blocked
    }
  };

  return (
    <div className="min-h-full px-4 py-6 pb-16 flex flex-col max-w-lg mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-5 animate-slide-up">
        <button
          onClick={onBack}
          className="btn-touch glass rounded-full p-3 hover:bg-white/20 transition-colors"
          aria-label="Gå tilbage"
        >
          <ArrowLeft className="w-6 h-6 text-white" />
        </button>
        <div className="text-center flex-1">
          <h1 className="text-2xl font-black text-white poke-title flex items-center justify-center gap-2">
            <Heart className="w-6 h-6 text-pink-400 fill-pink-400" />
            Vis Pooja
          </h1>
          <p className="text-xs text-white/65 font-semibold">
            Se hvad Nora har lært, øvet og brugt tid på
          </p>
        </div>
        <button
          onClick={handleShare}
          className="btn-touch glass rounded-full p-3 hover:bg-white/20 transition-colors"
          aria-label="Del med Pooja"
          title="Del opsummering"
        >
          {shareMessage ? (
            <Check className="w-5 h-5 text-emerald-300" />
          ) : (
            <Share2 className="w-5 h-5 text-pink-200" />
          )}
        </button>
      </div>

      {shareMessage && (
        <div className="mb-4 text-center text-xs font-bold text-emerald-200 bg-emerald-500/15 border border-emerald-400/30 rounded-2xl py-2 px-3">
          {shareMessage}
        </div>
      )}

      <div className="space-y-5">
        {/* Proud Hero Card */}
        <div className="glass-strong rounded-3xl p-5 border border-pink-300/30 pokeball-bg animate-pop-in">
          <div className="flex items-center gap-3.5 mb-4">
            <CompanionBadge companionId={progress.companionId} stars={progress.stars} size="md" />
            <div className="flex-1 min-w-0">
              <span className="inline-flex items-center gap-1 text-[11px] font-black uppercase tracking-wider text-pink-200 bg-pink-500/20 px-2.5 py-0.5 rounded-full border border-pink-300/30 mb-1">
                <Sparkles className="w-3 h-3" /> Noras fremskridt
              </span>
              <h2 className="text-xl font-black text-white leading-tight">
                {progress.stars} stjerner & {progress.completedWorlds.length} badges!
              </h2>
              <p className="text-xs text-white/70 font-semibold mt-0.5">
                Makker: {evolution.current.name} · {evolution.current.title}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="bg-black/25 rounded-2xl p-3 border border-white/10">
              <span className="text-[11px] text-white/60 font-bold block">Ord øvet / mestret</span>
              <span className="text-xl font-black text-white mt-0.5 block">
                {stats.practicedWords} /{" "}
                <span className="text-emerald-300">{stats.masteredWords}</span>
              </span>
            </div>
            <div className="bg-black/25 rounded-2xl p-3 border border-white/10">
              <span className="text-[11px] text-white/60 font-bold block">Træfsikkerhed</span>
              <span className="text-xl font-black text-sky-300 mt-0.5 block">
                {stats.accuracyPercent !== null ? `${stats.accuracyPercent}%` : "Ingen data"}
              </span>
            </div>
            <div className="bg-black/25 rounded-2xl p-3 border border-white/10">
              <span className="text-[11px] text-white/60 font-bold flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-orange-400" /> Daglig serie
              </span>
              <span className="text-xl font-black text-amber-300 mt-0.5 block">
                {progress.dailyStreak} {progress.dailyStreak === 1 ? "dag" : "dage"}
              </span>
            </div>
            <div className="bg-black/25 rounded-2xl p-3 border border-white/10">
              <span className="text-[11px] text-white/60 font-bold flex items-center gap-1">
                <Trophy className="w-3.5 h-3.5 text-yellow-400" /> Mere end ord
              </span>
              <span className="text-xs font-black text-white mt-1.5 block">
                📚 {progress.completedStories.length}/{stories.length} · 🧮{" "}
                {progress.completedMathQuizzes.length}/{mathQuizzes.length}
              </span>
            </div>
          </div>
        </div>

        {/* Time Spent Section */}
        <div className="glass-strong rounded-3xl p-5 border border-sky-400/25">
          <div className="flex items-center gap-2 mb-3">
            <Clock className="w-5 h-5 text-sky-300" />
            <h2 className="text-base font-black text-white">Hvor lang tid har Nora brugt?</h2>
          </div>

          <div className="grid grid-cols-3 gap-2.5 mb-4">
            <div className="bg-black/25 rounded-2xl p-3 text-center border border-white/10">
              <span className="text-[10px] font-bold text-white/60 uppercase block">I dag</span>
              <span className="text-sm font-black text-sky-200 mt-0.5 block">
                {formatDurationDanish(todaySeconds)}
              </span>
            </div>
            <div className="bg-black/25 rounded-2xl p-3 text-center border border-white/10">
              <span className="text-[10px] font-bold text-white/60 uppercase block">7 dage</span>
              <span className="text-sm font-black text-indigo-200 mt-0.5 block">
                {formatDurationDanish(weekSeconds)}
              </span>
            </div>
            <div className="bg-black/25 rounded-2xl p-3 text-center border border-white/10">
              <span className="text-[10px] font-bold text-white/60 uppercase block">I alt</span>
              <span className="text-sm font-black text-amber-200 mt-0.5 block">
                {formatDurationDanish(progress.totalPracticeSeconds)}
              </span>
            </div>
          </div>

          {/* 7-day bar chart */}
          <div className="grid grid-cols-7 gap-1.5 items-end h-24 pt-2 px-1 bg-black/20 rounded-2xl border border-white/10 pb-2">
            {last7Days.map((day) => {
              const heightPercent =
                day.seconds > 0
                  ? Math.max(12, Math.round((day.seconds / maxDaySeconds) * 100))
                  : 4;
              const mins = Math.round(day.seconds / 60);
              return (
                <div key={day.key} className="flex flex-col items-center justify-end h-full gap-1">
                  <div className="w-full flex-1 flex items-end justify-center">
                    <div
                      className={`w-full max-w-[22px] rounded-t-md transition-all ${
                        day.seconds > 0
                          ? "bg-gradient-to-t from-sky-500 to-cyan-300"
                          : "bg-white/10"
                      }`}
                      style={{ height: `${heightPercent}%` }}
                      title={`${day.label}: ${mins} min`}
                    />
                  </div>
                  <span className="text-[9px] font-bold text-white/65 leading-none">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>

          {progress.totalPracticeSeconds === 0 && (
            <p className="mt-3 text-[11px] text-white/60 font-semibold">
              Tidtagning starter automatisk, næste gang Nora går ind i en øvelse — tid før
              opdateringen blev ikke målt.
            </p>
          )}
        </div>

        {/* Mastered Words Showcase */}
        <div className="glass-strong rounded-3xl p-5 border border-emerald-400/25">
          <h2 className="text-base font-black text-white mb-1">Ord Nora allerede kan!</h2>
          <p className="text-xs text-white/60 font-semibold mb-3">
            Tryk på et ord for at høre det sammen med Pooja
          </p>
          {masteredShowcase.length === 0 ? (
            <p className="text-xs text-white/65 font-semibold">
              Så snart Nora har svaret rigtigt på de første ord, dukker hendes stærkeste ord op her.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {masteredShowcase.map((word) => (
                <button
                  key={word}
                  onClick={() => playWord(word)}
                  className="btn-touch flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/35 px-3 py-1.5 text-xs font-black text-emerald-100 hover:bg-emerald-500/30 transition"
                >
                  <Volume2 className="w-3.5 h-3.5 text-emerald-300" />
                  {word}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* What has been hard */}
        <div className="glass-strong rounded-3xl p-5 border border-rose-400/25">
          <div className="flex items-center justify-between gap-2 mb-1">
            <h2 className="text-base font-black text-white flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-rose-300" />
              Det har været svært
            </h2>
            {trickyWords.length > 0 && onOpenClinic && (
              <button
                onClick={onOpenClinic}
                className="btn-touch text-xs font-black bg-rose-500 text-white px-3 py-1 rounded-full hover:bg-rose-400 transition shrink-0"
              >
                Øv nu →
              </button>
            )}
          </div>
          <p className="text-xs text-white/60 font-semibold mb-3">
            Ord og lydregler, som Nora stadig er ved at blive stærk til
          </p>

          {trickyWords.length === 0 ? (
            <p className="text-xs text-white/65 font-semibold">
              Ingen svære ord registreret endnu.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2 mb-3">
              {trickyWords.map(({ word, wrong }) => (
                <button
                  key={word}
                  onClick={() => playWord(word)}
                  className="btn-touch flex items-center gap-1.5 rounded-full bg-rose-500/20 border border-rose-400/35 px-3 py-1.5 text-xs font-black text-rose-100 hover:bg-rose-500/30 transition"
                >
                  <Volume2 className="w-3.5 h-3.5 text-amber-300" />
                  {word}
                  {wrong > 0 && (
                    <span className="text-[10px] text-rose-200/80">({wrong})</span>
                  )}
                </button>
              ))}
            </div>
          )}

          {trickyPatterns.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-white/10">
              {trickyPatterns.map((pattern) => (
                <div
                  key={pattern.label}
                  className="bg-black/25 rounded-2xl px-3 py-2 border border-white/10 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="text-xs font-black text-white block">{pattern.label}</span>
                    <span className="text-[11px] text-white/60 font-semibold truncate block">
                      Fx: {pattern.words.slice(0, 4).join(", ")}
                    </span>
                  </div>
                  <span className="text-[11px] font-black text-amber-300 shrink-0">
                    {pattern.wrong} fejl
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
