import { useState } from "react";
import { ArrowLeft, Star, X, Zap, ChevronRight } from "lucide-react";
import type { Progress } from "../hooks/useProgress";

interface TimesTableShelfProps {
  progress: Progress;
  onSelectTable: (tableId: number, mode: "mult" | "count" | "mixed") => void;
  onBack: () => void;
}

export function TimesTableShelf({ progress, onSelectTable, onBack }: TimesTableShelfProps) {
  const [selectedTable, setSelectedTable] = useState<number | null>(null);

  const tables = Array.from({ length: 20 }, (_, i) => i + 1);

  const multCompleted = progress.completedTimesTables?.length ?? 0;
  const countCompleted = progress.completedTimesTablesCount?.length ?? 0;
  const totalMedals = multCompleted + countCompleted;

  return (
    <div className="min-h-full px-4 py-6 flex flex-col max-w-lg mx-auto relative">
      {/* Header */}
      <div className="flex items-center justify-between mb-6 animate-slide-up">
        <button
          onClick={onBack}
          className="btn-touch glass rounded-full p-3 hover:bg-white/20 transition-colors"
          aria-label="Gå tilbage"
        >
          <ArrowLeft className="w-6 h-6 text-white" />
        </button>
        <h1 className="text-2xl font-black text-white text-center flex-1 poke-title flex items-center justify-center gap-2">
          <span className="text-2xl">✖️</span>
          Noras Tabeller
        </h1>
        <div className="w-12" />
      </div>

      {/* Stats Card */}
      <div className="glass-strong rounded-3xl p-5 mb-5 animate-pop-in border border-white/15 flex justify-between items-center relative overflow-hidden pokeball-bg">
        <div>
          <h2 className="text-lg font-black text-white">Medaljer</h2>
          <p className="text-xs text-white/70 mt-1">
            Mester begge spil for at få guld-kronen! 👑
          </p>
        </div>
        <div className="flex items-center gap-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white px-4 py-2.5 rounded-full text-sm font-black shadow-lg">
          <Star className="w-5 h-5 fill-current" />
          <span>{totalMedals} / 40 Medaljer</span>
        </div>
      </div>

      {/* Interleaved Practice Challenge CTA */}
      <button
        onClick={() => onSelectTable(0, "mixed")}
        className="w-full btn-touch bg-gradient-to-r from-amber-400 via-orange-500 to-pink-500 text-slate-950 rounded-2xl p-4 mb-5 flex items-center justify-between shadow-xl hover:brightness-105 transition-all"
      >
        <div className="flex items-center gap-3">
          <div className="bg-black/15 rounded-xl p-2.5">
            <Zap className="w-6 h-6 text-slate-950 fill-current" />
          </div>
          <div className="text-left">
            <span className="block font-black text-base">Blandet Lyn-Duel (2–10 tabellen)</span>
            <span className="block text-xs font-bold text-slate-900/80">
              Smart blandet træning med Gange-Gitter! ⚡
            </span>
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-slate-950/75" />
      </button>

      <div className="glass rounded-3xl p-5 flex-1 flex flex-col animate-slide-up stagger-1 border border-white/15 shadow-xl relative overflow-hidden mb-10">
        <div className="absolute top-0 left-0 w-full h-28 bg-gradient-to-b from-purple-500/20 to-transparent pointer-events-none" />

        <p className="text-white/85 text-center mb-5 font-bold text-base relative z-10">
          Vælg en tabel at øve dig på!
        </p>

        <div className="grid grid-cols-4 gap-3 relative z-10">
          {tables.map((tableId, i) => {
            const hasMult = progress.completedTimesTables?.includes(tableId);
            const hasCount = progress.completedTimesTablesCount?.includes(tableId);
            const hasBoth = hasMult && hasCount;

            return (
              <button
                key={tableId}
                onClick={() => setSelectedTable(tableId)}
                className={`
                  btn-touch rounded-2xl aspect-square flex flex-col items-center justify-center relative overflow-hidden
                  animate-pop-in border shadow-lg transition-all duration-200
                  ${hasBoth
                    ? "bg-gradient-to-br from-yellow-300 via-amber-400 to-yellow-500 text-slate-950 border-yellow-200/70 shadow-[0_0_15px_rgba(250,204,21,0.35)] scale-105"
                    : hasMult || hasCount
                    ? "bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-600 text-white border-purple-300/40"
                    : "glass hover:bg-white/20 active:scale-[0.95] text-white border-white/15"}
                `}
                style={{ animationDelay: `${(i % 10) * 0.04}s` }}
              >
                {hasBoth && (
                  <div className="absolute top-1 right-1 animate-pulse-slow">
                    <span className="text-xs">👑</span>
                  </div>
                )}

                <span className="text-2xl font-black mb-1">{tableId}</span>

                <div className="absolute bottom-1.5 left-0 right-0 flex justify-center gap-1">
                  {hasCount && <span className="text-[10px]" title="Hop-tælling">🏃‍♂️</span>}
                  {hasMult && <span className="text-[10px]" title="Gange-Mester">⚔️</span>}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Mode Selector Modal */}
      {selectedTable !== null && (
        <div className="fixed inset-0 bg-black/65 backdrop-blur-sm z-50 flex items-end justify-center p-4 transition-all duration-300">
          <div className="absolute inset-0" onClick={() => setSelectedTable(null)} />

          <div className="glass-strong border border-white/20 rounded-3xl w-full max-w-sm p-6 relative z-10 animate-slide-up mb-8 shadow-2xl">
            <button
              onClick={() => setSelectedTable(null)}
              aria-label="Luk vindue"
              className="absolute top-4 right-4 text-white/60 hover:text-white btn-touch"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-xl font-black text-center text-white mb-1">
              {selectedTable}-tabellen
            </h3>
            <p className="text-xs text-white/55 text-center mb-6">
              Hvilken træning vil du prøve?
            </p>

            <div className="space-y-4">
              <button
                onClick={() => {
                  onSelectTable(selectedTable, "count");
                  setSelectedTable(null);
                }}
                className={`w-full btn-touch p-4 rounded-2xl flex items-center justify-between text-left border transition-all ${
                  progress.completedTimesTablesCount?.includes(selectedTable)
                    ? "bg-gradient-to-r from-emerald-500/25 to-teal-500/15 border-emerald-400/50 text-white"
                    : "glass hover:bg-white/15 border-white/10 text-white"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl">🏃‍♂️</span>
                  <div>
                    <span className="block font-bold text-sm">Tælleremse (Hop-tælling)</span>
                    <span className="block text-[11px] text-white/65">Hop i rækkefølge med tabellen!</span>
                  </div>
                </div>
                {progress.completedTimesTablesCount?.includes(selectedTable) && (
                  <span className="text-sm font-black text-emerald-300">✓ Klaret</span>
                )}
              </button>

              <button
                onClick={() => {
                  onSelectTable(selectedTable, "mult");
                  setSelectedTable(null);
                }}
                className={`w-full btn-touch p-4 rounded-2xl flex items-center justify-between text-left border transition-all ${
                  progress.completedTimesTables?.includes(selectedTable)
                    ? "bg-gradient-to-r from-amber-500/25 to-yellow-500/15 border-yellow-400/50 text-white"
                    : "glass hover:bg-white/15 border-white/10 text-white"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl">⚔️</span>
                  <div>
                    <span className="block font-bold text-sm">Gange-Mester</span>
                    <span className="block text-[11px] text-white/65">Løs regnestykker med visuelt Gange-Gitter!</span>
                  </div>
                </div>
                {progress.completedTimesTables?.includes(selectedTable) && (
                  <span className="text-sm font-black text-yellow-300">✓ Klaret</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
