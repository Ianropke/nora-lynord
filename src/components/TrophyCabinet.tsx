import { useRef, useState, useMemo } from "react";
import { Trophy, Star, ArrowLeft, Sparkles, Brain, Flame, Crown, Check, Download, Upload, WifiOff } from "lucide-react";
import { CURRENT_PROGRESS_VERSION, validateProgress, type Progress } from "../hooks/useProgress";
import { worlds } from "../data/words";
import { stories } from "../data/stories";
import { mathQuizzes } from "../data/math";
import { getPhonicsTip } from "../utils/danishPhonics";
import { downloadAllAudioForOffline } from "../utils/offlineCache";
import {
  COMPANIONS,
  getCompanionEvolution,
  getOverallMasteryStats,
  type CompanionId,
} from "../utils/spacedRepetition";
import { CompanionBadge } from "./VisualParts";

interface TrophyCabinetProps {
  progress: Progress;
  onBack: () => void;
  onSelectCompanion?: (id: CompanionId) => void;
  onOpenClinic?: () => void;
  onResetProgress?: () => void;
  onRestoreProgress?: (progress: Progress) => void;
}

const PRIZES = [
  { stars: 10, name: "Pokéball", emoji: "🔴" },
  { stars: 25, name: "Pikachu Bamse", emoji: "⚡" },
  { stars: 50, name: "Great Ball", emoji: "🔵" },
  { stars: 75, name: "Eevee Bamse", emoji: "🦊" },
  { stars: 100, name: "Ultra Ball", emoji: "🟡" },
  { stars: 140, name: "Mew Bamse", emoji: "✨" },
  { stars: 180, name: "Master Ball", emoji: "🟣" },
  { stars: 240, name: "Lugia Bamse", emoji: "🌊" },
  { stars: 320, name: "Guld Pokal", emoji: "🏆" },
];

export function TrophyCabinet({
  progress,
  onBack,
  onSelectCompanion,
  onOpenClinic,
  onResetProgress,
  onRestoreProgress,
}: TrophyCabinetProps) {
  const [tab, setTab] = useState<"prizes" | "companion" | "insights">("prizes");
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const [offlineState, setOfflineState] = useState<{
    running: boolean;
    done: number;
    total: number;
    message: string | null;
  }>({ running: false, done: 0, total: 722, message: null });
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleDownloadOfflineAudio = async () => {
    setOfflineState({ running: true, done: 0, total: 722, message: null });
    try {
      const result = await downloadAllAudioForOffline((done, total) => {
        setOfflineState((prev) => ({ ...prev, running: true, done, total }));
      });
      setOfflineState({
        running: false,
        done: result.cached,
        total: result.total,
        message:
          result.failed === 0
            ? `Klar til flytilstand! Alle ${result.cached} lydfiler er gemt offline.`
            : `${result.cached} af ${result.total} gemt offline (${result.failed} fejlede).`,
      });
    } catch {
      setOfflineState({
        running: false,
        done: 0,
        total: 722,
        message: "Kunne ikke gemme lydfiler offline i denne browser.",
      });
    }
  };

  const earnedBadges = worlds.filter((w) => progress.completedWorlds.includes(w.id));
  const stats = getOverallMasteryStats(progress.wordMastery);
  const evolution = getCompanionEvolution(progress.companionId, progress.stars);

  const phonicsInsights = useMemo(() => {
    const groups = new Map<string, { label: string; correct: number; wrong: number; words: string[] }>();
    for (const [word, rec] of Object.entries(progress.wordMastery)) {
      if (rec.wrong <= 0 && rec.correct <= 0) continue;
      const tip = getPhonicsTip(word);
      if (!tip) continue;
      const existing = groups.get(tip.label) ?? {
        label: tip.label,
        correct: 0,
        wrong: 0,
        words: [],
      };
      existing.correct += rec.correct;
      existing.wrong += rec.wrong;
      if (rec.wrong > 0 && !existing.words.includes(word)) {
        existing.words.push(word);
      }
      groups.set(tip.label, existing);
    }
    return Array.from(groups.values())
      .filter((g) => g.wrong > 0)
      .map((g) => ({
        ...g,
        total: g.correct + g.wrong,
        accuracy: Math.round((g.correct / Math.max(1, g.correct + g.wrong)) * 100),
      }))
      .sort((a, b) => b.wrong - a.wrong || a.accuracy - b.accuracy)
      .slice(0, 6);
  }, [progress.wordMastery]);

  const handleDownloadBackup = () => {
    try {
      const payload = {
        version: CURRENT_PROGRESS_VERSION,
        exportedAt: new Date().toISOString(),
        data: progress,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `noras-lynord-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setBackupMessage("Backup gemt som fil.");
    } catch {
      setBackupMessage("Kunne ikke gemme backup.");
    }
  };

  const handleRestoreFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !onRestoreProgress) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const rawData =
          parsed && typeof parsed === "object" && "data" in parsed
            ? (parsed as { data: unknown }).data
            : parsed;
        const validated = validateProgress(rawData);
        onRestoreProgress(validated);
        setBackupMessage(`Backup gendannet (${validated.stars} stjerner).`);
      } catch {
        setBackupMessage("Ugyldig backup-fil.");
      }
    };
    reader.onerror = () => setBackupMessage("Kunne ikke læse filen.");
    reader.readAsText(file);
  };

  return (
    <div className="min-h-full px-4 py-6 flex flex-col max-w-lg mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-5 animate-slide-up">
        <button
          onClick={onBack}
          className="btn-touch glass rounded-full p-3 hover:bg-white/20 transition-colors"
          aria-label="Gå tilbage"
        >
          <ArrowLeft className="w-6 h-6 text-white" />
        </button>
        <h1 className="text-2xl font-black text-white text-center flex-1 poke-title">
          Præmieskab
        </h1>
        <div className="w-12" />
      </div>

      {/* Tab Switcher */}
      <div className="grid grid-cols-3 gap-2 p-1.5 glass rounded-2xl mb-6 border border-white/15">
        <button
          onClick={() => setTab("prizes")}
          className={`btn-touch rounded-xl py-2 text-xs font-black transition-all flex items-center justify-center gap-1 ${
            tab === "prizes"
              ? "bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow-md"
              : "text-white/75 hover:bg-white/10"
          }`}
        >
          <Trophy className="w-3.5 h-3.5" /> Præmier
        </button>
        <button
          onClick={() => setTab("companion")}
          className={`btn-touch rounded-xl py-2 text-xs font-black transition-all flex items-center justify-center gap-1 ${
            tab === "companion"
              ? "bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow-md"
              : "text-white/75 hover:bg-white/10"
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" /> Makker
        </button>
        <button
          onClick={() => setTab("insights")}
          className={`btn-touch rounded-xl py-2 text-xs font-black transition-all flex items-center justify-center gap-1 ${
            tab === "insights"
              ? "bg-gradient-to-r from-sky-400 to-indigo-500 text-white shadow-md"
              : "text-white/75 hover:bg-white/10"
          }`}
        >
          <Brain className="w-3.5 h-3.5" /> Forældre
        </button>
      </div>

      <div className="space-y-6 pb-12">
        {tab === "prizes" && (
          <>
            {/* Star Prizes Section */}
            <div className="glass-strong rounded-3xl p-5 animate-pop-in border border-white/15">
              <div className="flex items-center gap-3 mb-5">
                <Star className="w-7 h-7 text-yellow-400 fill-yellow-400" />
                <h2 className="text-lg font-black text-white">Stjerne-præmier</h2>
                <span className="ml-auto bg-white/15 px-3 py-1 rounded-full text-sm font-black text-amber-200">
                  {progress.stars} ⭐
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {PRIZES.map((prize) => {
                  const unlocked = progress.stars >= prize.stars;
                  return (
                    <div
                      key={prize.stars}
                      className={`relative flex flex-col items-center justify-center p-3.5 rounded-2xl transition-all border ${
                        unlocked
                          ? "bg-white/15 border-amber-300/35 shadow-lg animate-float"
                          : "bg-black/25 border-white/5 opacity-55 grayscale"
                      }`}
                    >
                      <span className="text-3xl mb-1.5 drop-shadow-md">
                        {unlocked ? prize.emoji : "❓"}
                      </span>
                      <span className="text-[11px] font-extrabold text-white text-center leading-tight">
                        {unlocked ? prize.name : `${prize.stars} ⭐`}
                      </span>
                      {unlocked && (
                        <div className="absolute -top-2 -right-2 bg-yellow-400 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded-full shadow">
                          VUNDET
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Badges & Boss Crowns Section */}
            <div className="glass-strong rounded-3xl p-5 animate-pop-in border border-white/15">
              <div className="flex items-center gap-3 mb-4">
                <Trophy className="w-7 h-7 text-yellow-400" />
                <div>
                  <h2 className="text-lg font-black text-white">Gym Badges & Boss-Kroner</h2>
                  <p className="text-[11px] text-white/60 font-semibold">
                    👑 {progress.bossDefeatedWorlds.length} Boss-sejre · 🏅 {earnedBadges.length} / {worlds.length} badges
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
                {worlds.map((world) => {
                  const unlocked = progress.completedWorlds.includes(world.id);
                  const bossDone = progress.bossDefeatedWorlds.includes(world.id);
                  return (
                    <div
                      key={world.id}
                      className={`aspect-square rounded-xl flex items-center justify-center text-2xl relative transition-all ${
                        unlocked
                          ? "bg-gradient-to-br from-yellow-300 to-amber-500 shadow-lg scale-100 hover:scale-110"
                          : "bg-black/25 scale-95 opacity-35"
                      }`}
                      title={world.name}
                    >
                      {unlocked ? world.emoji : "🔒"}
                      {bossDone && (
                        <span
                          className="absolute -top-1 -right-1 text-xs drop-shadow"
                          title="Boss besejret!"
                        >
                          👑
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {tab === "companion" && (
          <div className="space-y-5 animate-pop-in">
            {/* Active Companion Spotlight */}
            <div className="glass-strong rounded-3xl p-6 border border-amber-300/25 text-center relative overflow-hidden pokeball-bg">
              <div className="flex justify-center mb-3">
                <CompanionBadge companionId={progress.companionId} stars={progress.stars} size="lg" />
              </div>
              <span className="inline-block text-[11px] font-black uppercase tracking-widest text-amber-300 bg-amber-400/15 px-3 py-1 rounded-full border border-amber-300/25 mb-2">
                Trin {evolution.current.stage} af 4 · {evolution.current.title}
              </span>
              <h2 className="text-2xl font-black text-white">{evolution.current.name}</h2>
              <p className="text-sm text-white/75 font-semibold mt-1">
                &ldquo;{evolution.current.motto}&rdquo;
              </p>

              {evolution.next ? (
                <div className="mt-4 bg-black/25 rounded-2xl p-3 border border-white/10">
                  <div className="flex items-center justify-between gap-3 text-xs font-bold text-white/80 mb-1.5">
                    <span className="truncate">Næste: {evolution.next.emoji} {evolution.next.name}</span>
                    <span className="text-amber-300 whitespace-nowrap shrink-0">{progress.stars} / {evolution.next.minStars} ⭐</span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500 transition-all duration-500"
                      style={{ width: `${evolution.progressToNext}%` }}
                    />
                  </div>
                </div>
              ) : (
                <p className="mt-4 text-xs font-black text-amber-300">
                  👑 Maksimal udvikling nået!
                </p>
              )}
            </div>

            {/* Companion Picker */}
            <div className="glass-strong rounded-3xl p-5 border border-white/15">
              <h3 className="text-base font-black text-white mb-3">Vælg din lærings-makker</h3>
              <div className="grid grid-cols-2 gap-3">
                {COMPANIONS.map((c) => {
                  const selected = progress.companionId === c.id;
                  const ev = getCompanionEvolution(c.id, progress.stars);
                  return (
                    <button
                      key={c.id}
                      onClick={() => onSelectCompanion?.(c.id)}
                      className={`btn-touch rounded-2xl p-4 text-left border transition-all relative ${
                        selected
                          ? "bg-gradient-to-br from-amber-400/25 to-orange-500/15 border-amber-300 shadow-lg"
                          : "glass border-white/10 hover:bg-white/15"
                      }`}
                    >
                      {selected && (
                        <span className="absolute top-2.5 right-2.5 bg-amber-400 text-slate-950 rounded-full p-0.5">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      )}
                      <span className="text-3xl block mb-1.5">{ev.current.emoji}</span>
                      <span className="block font-black text-white text-sm">{ev.current.name}</span>
                      <span className="block text-[11px] text-white/65 font-semibold">{ev.current.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {tab === "insights" && (
          <div className="space-y-5 animate-pop-in">
            {/* Observed Learning Metrics */}
            <div className="glass-strong rounded-3xl p-5 border border-sky-400/25">
              <div className="flex items-center gap-2.5 mb-4">
                <Brain className="w-6 h-6 text-sky-300" />
                <div>
                  <h2 className="text-lg font-black text-white">Forældre-Indsigt</h2>
                  <p className="text-xs text-white/60 font-semibold">
                    100% baseret på Noras faktiske træningsforsøg lokalt på enheden
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="bg-black/25 rounded-2xl p-3.5 border border-white/10">
                  <span className="text-[11px] text-white/60 font-bold block">Ord øvet / mestret</span>
                  <span className="text-2xl font-black text-white mt-0.5 block">
                    {stats.practicedWords} / <span className="text-emerald-300">{stats.masteredWords}</span>
                  </span>
                </div>
                <div className="bg-black/25 rounded-2xl p-3.5 border border-white/10">
                  <span className="text-[11px] text-white/60 font-bold block">Træfsikkerhed</span>
                  <span className="text-2xl font-black text-sky-300 mt-0.5 block">
                    {stats.accuracyPercent !== null ? `${stats.accuracyPercent}%` : "Ingen data"}
                  </span>
                </div>
                <div className="bg-black/25 rounded-2xl p-3.5 border border-white/10">
                  <span className="text-[11px] text-white/60 font-bold block flex items-center gap-1">
                    <Flame className="w-3.5 h-3.5 text-orange-400" /> Daglig serie
                  </span>
                  <span className="text-2xl font-black text-amber-300 mt-0.5 block">
                    {progress.dailyStreak} {progress.dailyStreak === 1 ? "dag" : "dage"}
                  </span>
                </div>
                <div className="bg-black/25 rounded-2xl p-3.5 border border-white/10">
                  <span className="text-[11px] text-white/60 font-bold block flex items-center gap-1">
                    <Crown className="w-3.5 h-3.5 text-yellow-400" /> Læsning & Matematik
                  </span>
                  <span className="text-sm font-black text-white mt-1.5 block">
                    📚 {progress.completedStories.length}/{stories.length} · 🧮 {progress.completedMathQuizzes.length}/{mathQuizzes.length}
                  </span>
                </div>
              </div>

              {/* Hard Words Section */}
              <div className="bg-rose-950/30 rounded-2xl p-4 border border-rose-400/25">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-black text-rose-200 uppercase tracking-wider">
                    Svære ord til ekstra øvelse ({progress.hardWords.length})
                  </span>
                  {progress.hardWords.length > 0 && onOpenClinic && (
                    <button
                      onClick={onOpenClinic}
                      className="text-xs font-black bg-rose-500 text-white px-3 py-1 rounded-full hover:bg-rose-400 transition"
                    >
                      Øv nu →
                    </button>
                  )}
                </div>
                {progress.hardWords.length === 0 ? (
                  <p className="text-xs text-white/65 font-semibold">
                    Ingen svære ord registreret endnu. Når Nora rammer ved siden af et ord, opsamles det automatisk her til blid gentagelse.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {progress.hardWords.slice(0, 18).map((w) => (
                      <span
                        key={w}
                        className="text-xs font-bold bg-rose-500/20 text-rose-100 border border-rose-400/30 px-2.5 py-1 rounded-full"
                      >
                        {w}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Phonics Pattern Breakdown */}
            <div className="glass-strong rounded-3xl p-5 border border-indigo-400/25">
              <h3 className="text-sm font-black text-white mb-1">Lydmønstre der driller</h3>
              <p className="text-xs text-white/60 font-semibold mb-3">
                Grupperet ud fra fejl i Noras faktiske ordforsøg
              </p>
              {phonicsInsights.length === 0 ? (
                <p className="text-xs text-white/65 font-semibold">
                  Ingen registrerede fejl i lydmønstre endnu.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {phonicsInsights.map((item) => (
                    <div
                      key={item.label}
                      className="bg-black/25 rounded-2xl p-3 border border-white/10"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-xs font-black text-white">{item.label}</span>
                        <span className="text-[11px] font-bold text-amber-300 shrink-0">
                          {item.wrong} fejl · {item.accuracy}% rigtig
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden mb-1.5">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-rose-400 to-emerald-400"
                          style={{ width: `${item.accuracy}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-white/65 font-semibold">
                        Ord: {item.words.slice(0, 6).join(", ")}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Offline Audio Download */}
            <div className="glass-strong rounded-3xl p-5 border border-cyan-400/20">
              <div className="flex items-center gap-2 mb-1">
                <WifiOff className="w-4 h-4 text-cyan-300" />
                <h3 className="text-sm font-black text-white">Offline-lyd (fly & bil)</h3>
              </div>
              <p className="text-xs text-white/60 font-semibold mb-3">
                Hent alle 720 ord og lydeffekter (~5,3 MB) på forhånd, så appen virker uden internet.
              </p>
              <button
                onClick={handleDownloadOfflineAudio}
                disabled={offlineState.running}
                className="btn-touch w-full flex items-center justify-center gap-2 rounded-xl bg-cyan-500/20 border border-cyan-400/35 px-3 py-2.5 text-xs font-black text-cyan-100 hover:bg-cyan-500/30 transition disabled:opacity-60"
              >
                <Download className="w-4 h-4" />
                {offlineState.running
                  ? `Henter ${offlineState.done} / ${offlineState.total} lydfiler...`
                  : "Hent alle ord til offline"}
              </button>
              {offlineState.running && (
                <div className="mt-2.5 w-full h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-sky-500 transition-all duration-150"
                    style={{
                      width: `${Math.round(
                        (offlineState.done / Math.max(1, offlineState.total)) * 100
                      )}%`,
                    }}
                  />
                </div>
              )}
              {offlineState.message && (
                <p className="mt-2.5 text-xs font-bold text-cyan-200">{offlineState.message}</p>
              )}
            </div>

            {/* Backup & Restore */}
            <div className="glass-strong rounded-3xl p-5 border border-emerald-400/20">
              <h3 className="text-sm font-black text-white mb-1">Backup af fremskridt</h3>
              <p className="text-xs text-white/60 font-semibold mb-3">
                Gem stjerner og ordmestring som en fil, eller gendan en tidligere backup.
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  onClick={handleDownloadBackup}
                  className="btn-touch flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/35 px-3 py-2.5 text-xs font-black text-emerald-100 hover:bg-emerald-500/30 transition"
                >
                  <Download className="w-4 h-4" /> Gem backup
                </button>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={!onRestoreProgress}
                  className="btn-touch flex items-center justify-center gap-1.5 rounded-xl bg-sky-500/20 border border-sky-400/35 px-3 py-2.5 text-xs font-black text-sky-100 hover:bg-sky-500/30 transition disabled:opacity-40"
                >
                  <Upload className="w-4 h-4" /> Gendan backup
                </button>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleRestoreFile}
                className="hidden"
                aria-label="Vælg backup-fil"
              />
              {backupMessage && (
                <p className="mt-2.5 text-xs font-bold text-emerald-200">{backupMessage}</p>
              )}
            </div>

            {/* Learning Science Summary */}
            <div className="glass rounded-3xl p-5 border border-white/10 space-y-2.5 text-xs text-white/75">
              <h3 className="text-sm font-black text-white">Evidensbaseret Læringsdesign</h3>
              <p>• <strong className="text-white">Ortografisk Kortlægning:</strong> Stavelses-briller & danske lydregler (hv-, hj-, ng, dobbeltkonsonant) forbinder lyd med bogstavmønstre.</p>
              <p>• <strong className="text-white">Spaced Repetition (Leitner):</strong> Dagens Mission genbesøger automatisk ord lige før de glemmes (4t → 1d → 3d → 7d → 21d).</p>
              <p>• <strong className="text-white">CRA-Matematik & Interleaving:</strong> Visuelle 10-rammer og gange-gitre opbygger talforståelse før ren udenadslære.</p>
              <p>• <strong className="text-white">Læseforståelse:</strong> Kontekstuel Sætnings-Detektiv og forståelsesspørgsmål sikrer at ordene forstås i sammenhæng.</p>
            </div>

            {/* Discrete Parent Reset Progress Button */}
            {onResetProgress && (
              <div className="pt-2 text-center">
                <button
                  onClick={() => {
                    if (
                      window.confirm(
                        "Er du sikker på, at du vil nulstille alle stjerner og fremskridt? Denne handling kan ikke fortrydes."
                      )
                    ) {
                      onResetProgress();
                    }
                  }}
                  className="text-xs text-white/40 hover:text-rose-300 underline transition-colors btn-touch py-2 px-4"
                >
                  Nulstil fremskridt (Forældre)
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
