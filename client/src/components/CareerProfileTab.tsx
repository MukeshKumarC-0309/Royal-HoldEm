import React from 'react';
import {
  Award,
  BarChart3,
  Crown,
  Flame,
  History,
  RotateCcw,
  Trophy,
} from 'lucide-react';
import { POKER_VARIANTS } from '@shared/types';
import {
  computeVipRank,
  evaluateAchievements,
  type CareerStats,
} from '../types/careerStats';
import { CyberAvatar } from './CyberAvatar';
import { EmoteGlyph } from './EmoteBar';

interface CareerProfileTabProps {
  playerName: string;
  avatar: string;
  stats: CareerStats;
  onResetStats: () => void;
}

export const CareerProfileTab: React.FC<CareerProfileTabProps> = ({
  playerName,
  avatar,
  stats,
  onResetStats,
}) => {
  const rank = computeVipRank(stats);
  const achievements = evaluateAchievements(stats);
  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const winRate =
    stats.handsPlayed > 0
      ? Math.round((stats.handsWon / stats.handsPlayed) * 100)
      : 0;

  return (
    <div className="w-[min(1280px,100%)] mx-auto flex flex-col gap-5">
      {/* Top VIP Rank Hero Banner */}
      <section className="p-6 rounded-3xl bg-gradient-to-br from-white/[0.07] via-white/[0.03] to-transparent border border-white/15 backdrop-blur-2xl shadow-[0_24px_60px_rgba(0,0,0,0.6)] flex items-center justify-between gap-6 flex-wrap">
        <div className="flex items-center gap-4">
          <CyberAvatar avatar={avatar} size="lg" />
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold tracking-[0.16em] uppercase bg-cyan-400/15 border border-cyan-400/40 text-cyan-300">
              <Crown size={11} /> {rank.title}
            </span>
            <h2
              className="text-2xl sm:text-3xl font-bold text-white mt-1.5"
              style={{ fontFamily: "'Space Grotesk', sans-serif" }}
            >
              {playerName || 'High Roller'}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {rank.xp.toLocaleString()} VIP XP · {unlockedCount}/{achievements.length} Badges Unlocked
            </p>
          </div>
        </div>

        <div className="w-[min(360px,100%)] flex flex-col gap-2">
          <div className="flex justify-between text-[11px] font-mono text-slate-400">
            <span>RANK PROGRESSION</span>
            <span className="text-cyan-300 font-bold">{rank.progressPct}%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-white/[0.08] overflow-hidden border border-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-indigo-400 shadow-[0_0_14px_rgba(34,211,238,0.65)]"
              style={{ width: `${rank.progressPct}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px] font-mono text-slate-500">
            <span>{rank.xp.toLocaleString()} XP</span>
            <span>Next Tier: {rank.nextXp.toLocaleString()} XP</span>
          </div>
        </div>
      </section>

      {/* Telemetry Stat Cards */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Hands Played', val: String(stats.handsPlayed), cls: 'text-white' },
          { label: 'Win Rate', val: `${winRate}%`, cls: 'text-emerald-300' },
          { label: 'Pots Won', val: String(stats.handsWon), cls: 'text-white' },
          { label: 'Biggest Pot', val: `$${stats.biggestPotWon.toLocaleString()}`, cls: 'text-cyan-300' },
          { label: 'Total Won', val: `$${stats.totalWonAmount.toLocaleString()}`, cls: 'text-cyan-300' },
          { label: 'Table Crowns', val: String(stats.tablesWon), cls: 'text-amber-300', icon: <Trophy size={15} className="text-amber-300 mr-1.5" /> },
        ].map((m) => (
          <div
            key={m.label}
            className="p-4 rounded-2xl bg-white/[0.035] border border-white/[0.08] backdrop-blur-xl flex flex-col gap-1"
          >
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
              {m.label}
            </span>
            <span className={`font-mono text-xl font-bold flex items-center ${m.cls}`}>
              {m.icon}
              {m.val}
            </span>
          </div>
        ))}
      </section>

      {/* Achievements + Recent Hands */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.3fr_1fr] gap-4">
        <section className="p-5 rounded-2xl bg-white/[0.035] border border-white/[0.09] backdrop-blur-2xl flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Award size={17} className="text-cyan-300" />
              <h3
                className="text-base font-bold text-white"
                style={{ fontFamily: "'Space Grotesk', sans-serif" }}
              >
                Achievements
              </h3>
            </div>
            <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-white/[0.06] text-cyan-300">
              {unlockedCount}/{achievements.length}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {achievements.map((ach) => (
              <div
                key={ach.id}
                className={`flex items-start gap-3 p-3 rounded-xl border transition ${
                  ach.unlocked
                    ? 'bg-cyan-400/10 border-cyan-400/40 shadow-[0_0_20px_rgba(34,211,238,0.1)]'
                    : 'bg-white/[0.02] border-white/[0.07] opacity-55'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-white/[0.06] border border-white/10 flex items-center justify-center shrink-0">
                  <EmoteGlyph code={ach.icon} size={17} />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white">{ach.title}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                    {ach.desc}
                  </div>
                  <div className="font-mono text-[10px] text-cyan-300 mt-1">
                    {ach.progressText}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="p-5 rounded-2xl bg-white/[0.035] border border-white/[0.09] backdrop-blur-2xl flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <History size={17} className="text-cyan-300" />
              <h3
                className="text-base font-bold text-white"
                style={{ fontFamily: "'Space Grotesk', sans-serif" }}
              >
                Recent Session Hands
              </h3>
            </div>
            {stats.handsPlayed > 0 && (
              <button
                type="button"
                onClick={onResetStats}
                className="px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-white/10 text-xs text-slate-300 flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw size={12} />
                <span>Reset</span>
              </button>
            )}
          </div>

          <div className="flex flex-col gap-2 max-h-80 overflow-y-auto pr-1">
            {stats.recentHands.length === 0 ? (
              <div className="py-10 flex flex-col items-center text-center gap-2.5 text-slate-400">
                <BarChart3 size={24} className="text-cyan-300" />
                <p className="text-xs max-w-xs">
                  Complete hands at any live table to build your career telemetry and unlock VIP badges.
                </p>
              </div>
            ) : (
              stats.recentHands.map((h) => {
                const vName = POKER_VARIANTS[h.variant]?.shortName ?? "Hold'em";
                return (
                  <div
                    key={h.id}
                    className={`flex items-center justify-between gap-2 p-3 rounded-xl border ${
                      h.won
                        ? 'bg-emerald-400/10 border-emerald-400/30'
                        : 'bg-white/[0.03] border-white/[0.07]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] text-cyan-300">
                        {vName} · Hand #{h.handNumber}
                      </div>
                      <div className="text-xs font-semibold text-white truncate mt-0.5">
                        {h.handDescription}
                      </div>
                    </div>
                    <span
                      className={`font-mono text-xs font-bold shrink-0 flex items-center gap-1 ${
                        h.won ? 'text-emerald-300' : 'text-slate-500'
                      }`}
                    >
                      {h.won ? (
                        <>
                          <Flame size={12} /> +${h.amountWon.toLocaleString()}
                        </>
                      ) : (
                        'Played'
                      )}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
