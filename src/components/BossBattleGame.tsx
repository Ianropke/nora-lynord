import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Volume2, Flame, Shield, Sparkles, Check, RotateCcw, Eye } from "lucide-react";
import confetti from "canvas-confetti";
import { worlds, type World } from "../data/words";
import { playWord, stopAudio, playCorrectSound, playWrongSound } from "../hooks/useAudio";
import { shuffle } from "../utils/shuffle";
import { selectSmartDistractors, getPhonicsTip } from "../utils/danishPhonics";
import { getCompanionEvolution, type CompanionId } from "../utils/spacedRepetition";
import { SyllableWord, Pokeball } from "./VisualParts";

interface BossBattleGameProps {
  world: World;
  companionId: CompanionId;
  stars: number;
  onBack: () => void;
  onWordAttempt: (word: string, isCorrect: boolean) => void;
  onBossDefeated: (worldId: number) => void;
}

const BOSS_ROSTER: Record<string, { name: string; emoji: string; arenaGradient: string }> = {
  Normal: { name: "Snorlax", emoji: "🐻", arenaGradient: "from-slate-800 via-indigo-950 to-slate-900" },
  Grass: { name: "Vileplume", emoji: "🌺", arenaGradient: "from-emerald-900 via-teal-950 to-slate-900" },
  Rock: { name: "Onix", emoji: "🪨", arenaGradient: "from-amber-900 via-stone-900 to-slate-950" },
  Water: { name: "Gyarados", emoji: "🐉", arenaGradient: "from-blue-900 via-cyan-950 to-slate-950" },
  Electric: { name: "Electabuzz", emoji: "⚡", arenaGradient: "from-yellow-900 via-amber-950 to-slate-950" },
  Fairy: { name: "Gardevoir", emoji: "🌸", arenaGradient: "from-pink-900 via-fuchsia-950 to-slate-950" },
  Ground: { name: "Rhydon", emoji: "🦏", arenaGradient: "from-yellow-900 via-orange-950 to-slate-950" },
  Psychic: { name: "Alakazam", emoji: "🔮", arenaGradient: "from-purple-900 via-fuchsia-950 to-slate-950" },
  Fire: { name: "Charizard", emoji: "🔥", arenaGradient: "from-orange-900 via-red-950 to-slate-950" },
  Dragon: { name: "Dragonite", emoji: "🐲", arenaGradient: "from-indigo-900 via-violet-950 to-slate-950" },
  Fighting: { name: "Machamp", emoji: "🥊", arenaGradient: "from-red-900 via-rose-950 to-slate-950" },
  Flying: { name: "Pidgeot", emoji: "🦅", arenaGradient: "from-sky-900 via-indigo-950 to-slate-950" },
  Bug: { name: "Scyther", emoji: "🪲", arenaGradient: "from-lime-900 via-emerald-950 to-slate-950" },
  Ghost: { name: "Gengar", emoji: "👻", arenaGradient: "from-violet-950 via-purple-950 to-slate-950" },
  Steel: { name: "Steelix", emoji: "⚙️", arenaGradient: "from-slate-800 via-cyan-950 to-slate-950" },
  Ice: { name: "Lapras", emoji: "❄️", arenaGradient: "from-cyan-900 via-blue-950 to-slate-950" },
  Master: { name: "Mewtwo", emoji: "✨", arenaGradient: "from-purple-900 via-indigo-950 to-amber-950" },
};

const TOTAL_ROUNDS = 8;

export function BossBattleGame({
  world,
  companionId,
  stars,
  onBack,
  onWordAttempt,
  onBossDefeated,
}: BossBattleGameProps) {
  const boss = BOSS_ROSTER[world.pokemon] ?? BOSS_ROSTER["Master"]!;
  const { current: companionStage } = getCompanionEvolution(companionId, stars);

  const [battleWords, setBattleWords] = useState<string[]>(() =>
    shuffle(world.words.map((w) => w.text)).slice(0, TOTAL_ROUNDS)
  );
  const [roundIdx, setRoundIdx] = useState(0);
  const [options, setOptions] = useState<string[]>([]);
  const [bossHp, setBossHp] = useState(100);
  const [shields, setShields] = useState(3);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [attackBanner, setAttackBanner] = useState<string | null>(null);
  const [bossHit, setBossHit] = useState(false);
  const [shakeOpt, setShakeOpt] = useState<string | null>(null);
  const [correctPick, setCorrectPick] = useState<string | null>(null);
  const [showSyllables, setShowSyllables] = useState(false);
  const [outcome, setOutcome] = useState<"playing" | "won" | "lost">("playing");
  const roundStartRef = useRef<number>(Date.now());
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const addTimer = (id: ReturnType<typeof setTimeout>) => {
    timersRef.current.push(id);
  };

  useEffect(() => {
    return () => {
      timersRef.current.forEach(clearTimeout);
      stopAudio();
    };
  }, []);

  const targetWord = battleWords[roundIdx] ?? world.words[0]?.text ?? "";
  const phonicsTip = getPhonicsTip(targetWord);

  const buildRound = useCallback(
    (word: string) => {
      const allPool = worlds.flatMap((w) => w.words.map((wo) => wo.text));
      // Orthographically close distractors = genuine challenge!
      const distractors = selectSmartDistractors(word, allPool, 3, "challenge");
      setOptions(shuffle([word, ...distractors]));
      setCorrectPick(null);
      setShakeOpt(null);
      roundStartRef.current = Date.now();
    },
    []
  );

  useEffect(() => {
    if (outcome !== "playing" || !targetWord) return;
    buildRound(targetWord);
    const t = setTimeout(() => playWord(targetWord), 380);
    addTimer(t);
    return () => clearTimeout(t);
  }, [roundIdx, targetWord, outcome, buildRound]);

  const restartBattle = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
    setBattleWords(shuffle(world.words.map((w) => w.text)).slice(0, TOTAL_ROUNDS));
    setRoundIdx(0);
    setBossHp(100);
    setShields(3);
    setCombo(0);
    setBestCombo(0);
    setAttackBanner(null);
    setOutcome("playing");
  };

  const handlePick = (picked: string) => {
    if (outcome !== "playing" || correctPick) return;

    if (picked === targetWord) {
      const elapsedMs = Date.now() - roundStartRef.current;
      const isFast = elapsedMs < 3500;
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      setBestCombo((b) => Math.max(b, nextCombo));
      setCorrectPick(picked);
      setBossHit(true);
      onWordAttempt(targetWord, true);
      playCorrectSound();

      const damagePerRound = Math.ceil(100 / battleWords.length);
      const bonusDamage = isFast || nextCombo >= 3 ? 4 : 0;
      const nextHp = roundIdx >= battleWords.length - 1 ? 0 : Math.max(5, bossHp - damagePerRound - bonusDamage);
      setBossHp(nextHp);

      setAttackBanner(
        nextCombo >= 3
          ? `⚡ SUPER-COMBO x${nextCombo}! ${companionStage.name} rammer hårdt!`
          : isFast
          ? `🔥 LYN-ANGREB! Super hurtigt læst!`
          : `✨ Fuldtræffer! ${companionStage.name} angriber!`
      );

      confetti({
        particleCount: nextCombo >= 3 ? 45 : 22,
        spread: 60,
        origin: { y: 0.4 },
        colors: ["#FACC15", "#38BDF8", "#F97316", "#34D399"],
      });

      const t1 = setTimeout(() => setBossHit(false), 450);
      addTimer(t1);

      const t2 = setTimeout(() => {
        setAttackBanner(null);
        if (roundIdx + 1 >= battleWords.length || nextHp <= 0) {
          setBossHp(0);
          setOutcome("won");
          onBossDefeated(world.id);
          confetti({
            particleCount: 160,
            spread: 110,
            origin: { y: 0.55 },
            colors: ["#FACC15", "#EF4444", "#38BDF8", "#34D399", "#A855F7"],
          });
        } else {
          setRoundIdx((i) => i + 1);
        }
      }, 950);
      addTimer(t2);
    } else {
      setShakeOpt(picked);
      setCombo(0);
      onWordAttempt(targetWord, false);
      playWrongSound();
      const nextShields = shields - 1;
      setShields(nextShields);
      setAttackBanner("🛡️ Av! Lyt én gang til — din hjerne lærer af forsøget!");

      const t = setTimeout(() => {
        setShakeOpt(null);
        if (nextShields <= 0) {
          setOutcome("lost");
        } else {
          playWord(targetWord);
        }
      }, 850);
      addTimer(t);
    }
  };

  if (outcome === "won" || outcome === "lost") {
    const won = outcome === "won";
    return (
      <div className="min-h-full px-4 py-6 flex flex-col items-center justify-center">
        <div className="glass-strong rounded-3xl p-8 text-center max-w-sm w-full animate-pop-in border border-white/20">
          {won ? (
            <div className="animate-catch-bounce inline-block mb-4">
              <Pokeball size={68} />
            </div>
          ) : (
            <div className="text-6xl mb-4">🛡️</div>
          )}
          <h2 className="text-3xl font-black text-white mb-2">
            {won ? `${boss.name} besejret!` : "Stærk kamp!"}
          </h2>
          <p className="text-white/75 text-sm font-semibold mb-4">
            {won
              ? `Du og ${companionStage.name} vandt Boss-Kronen for ${world.name}! Bedste combo: 🔥 ${bestCombo}`
              : `Du kom helt til runde ${roundIdx + 1}! Prøv evt. med Stavelses-brillerne næste gang.`}
          </p>
          {won && (
            <div className="inline-flex items-center gap-2 bg-yellow-400/20 border border-yellow-300/40 text-yellow-200 px-4 py-2 rounded-full font-black text-sm mb-6">
              <Sparkles className="w-4 h-4" /> +12 Stjerner & Boss-Krone 👑
            </div>
          )}
          <div className="flex gap-3 justify-center">
            <button
              onClick={onBack}
              className="btn-touch bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-2xl px-6 py-3 font-black flex items-center gap-2 shadow-lg"
            >
              <Check className="w-5 h-5" /> Fortsæt
            </button>
            {!won && (
              <button
                onClick={restartBattle}
                className="btn-touch bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 rounded-2xl px-5 py-3 font-black flex items-center gap-2 shadow-lg"
              >
                <RotateCcw className="w-4 h-4" /> Kæmp igen
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen flex-1 px-4 py-5 flex flex-col bg-gradient-to-b ${boss.arenaGradient}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={onBack}
          className="btn-touch glass rounded-full p-3 hover:bg-white/20 transition-colors"
          aria-label="Gå tilbage"
        >
          <ArrowLeft className="w-6 h-6 text-white" />
        </button>

        <div className="flex items-center gap-2">
          {combo >= 2 && (
            <span className="bg-gradient-to-r from-orange-500 to-amber-400 text-slate-950 px-3 py-1 rounded-full text-xs font-black flex items-center gap-1 shadow-lg animate-bounce">
              <Flame className="w-3.5 h-3.5 fill-current" /> x{combo}
            </span>
          )}
          <button
            onClick={() => setShowSyllables((s) => !s)}
            className={`btn-touch px-3 py-1.5 rounded-full text-xs font-extrabold flex items-center gap-1.5 border transition-all ${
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

        {/* Nora's Shields */}
        <div className="flex items-center gap-1" aria-label={`${shields} skjolde tilbage`}>
          {[0, 1, 2].map((i) => (
            <Shield
              key={i}
              className={`w-5 h-5 transition-all ${
                i < shields ? "text-cyan-300 fill-cyan-400/40" : "text-white/15"
              }`}
            />
          ))}
        </div>
      </div>

      {/* Boss Arena Stage */}
      <div className="glass-strong rounded-3xl p-4 mb-4 border border-white/15 relative overflow-hidden">
        <div className="flex items-center justify-between gap-3">
          {/* Boss Info & HP */}
          <div className="flex-1">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-black text-white flex items-center gap-1.5">
                ⚔️ Boss {boss.name}
              </span>
              <span className="text-xs font-bold text-rose-200">{bossHp} HP</span>
            </div>
            <div className="w-full h-3 rounded-full bg-black/40 overflow-hidden border border-white/10">
              <motion.div
                className={`h-full rounded-full ${
                  bossHp > 50
                    ? "bg-gradient-to-r from-emerald-400 to-green-500"
                    : bossHp > 25
                    ? "bg-gradient-to-r from-amber-400 to-orange-500"
                    : "bg-gradient-to-r from-rose-500 to-red-600"
                }`}
                animate={{ width: `${bossHp}%` }}
                transition={{ type: "spring", stiffness: 120, damping: 18 }}
              />
            </div>
            <p className="text-[11px] text-white/60 font-bold mt-1.5">
              Runde {roundIdx + 1} / {battleWords.length} · Din makker: {companionStage.emoji} {companionStage.name}
            </p>
          </div>

          {/* Boss Sprite */}
          <motion.div
            animate={bossHit ? { x: [0, -10, 10, -6, 6, 0], scale: [1, 0.85, 1.05, 1] } : { y: [0, -5, 0] }}
            transition={bossHit ? { duration: 0.4 } : { duration: 2.6, repeat: Infinity }}
            className="w-16 h-16 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-4xl shadow-inner shrink-0"
          >
            {boss.emoji}
          </motion.div>
        </div>

        {/* Dynamic Attack Banner */}
        <AnimatePresence>
          {attackBanner && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-3 text-center text-xs font-extrabold bg-black/35 text-amber-200 py-1.5 px-3 rounded-xl border border-amber-300/25"
            >
              {attackBanner}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Audio Trigger & Phonics Hint */}
      <div className="flex flex-col items-center my-3">
        <button
          onClick={() => playWord(targetWord)}
          aria-label="Hør boss-ordet"
          className="btn-touch glass-strong rounded-full p-6 animate-pulse-glow border border-amber-300/35 hover:scale-105 transition-transform"
        >
          <Volume2 className="w-11 h-11 text-amber-300" />
        </button>
        <p className="text-xs font-bold text-white/70 mt-2">
          Lyt og vælg det præcise ord for at angribe!
        </p>
        {showSyllables && phonicsTip && (
          <div className="mt-2 px-3 py-1 rounded-full bg-sky-500/20 border border-sky-300/30 text-[11px] font-bold text-sky-100">
            💡 Tip: {phonicsTip.label}
          </div>
        )}
      </div>

      {/* 4 Orthographically Challenging Options */}
      <div className="grid grid-cols-2 gap-3 mt-auto pb-4">
        {options.map((opt, i) => {
          const isCorrect = correctPick === opt;
          const isShaking = shakeOpt === opt;
          return (
            <button
              key={`${roundIdx}-${opt}-${i}`}
              onClick={() => handlePick(opt)}
              disabled={!!correctPick}
              className={`btn-touch rounded-2xl py-5 px-3 text-xl sm:text-2xl font-black transition-all border-b-4 ${
                isCorrect
                  ? "bg-gradient-to-r from-emerald-500 to-green-500 border-emerald-700 text-white scale-105 shadow-xl"
                  : isShaking
                  ? "bg-rose-500/80 border-rose-700 text-white animate-shake"
                  : "glass-strong border-white/20 text-white hover:bg-white/15 active:translate-y-0.5"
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
