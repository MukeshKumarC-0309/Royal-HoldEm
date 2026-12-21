import React from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Crown,
  Flame,
  Gift,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import {
  buildLeaderboard,
  computeVipRank,
  evaluateDailyMissions,
  type CareerStats,
} from '../types/careerStats';
import { CyberAvatar } from './CyberAvatar';

interface LeaderboardTabProps {
  playerName: string;
  avatar: string;
  stats: CareerStats;
  onClaimMission: (missionId: string, rewardXp: number) => void;
}

export const LeaderboardTab: React.FC<LeaderboardTabProps> = ({
  playerName,
  avatar,
  stats,
  onClaimMission,
}) => {
  const rank = computeVipRank(stats);
  const missions = evaluateDailyMissions(stats);
  const leaderboard = buildLeaderboard(playerName, avatar, stats);
  const heroPosition = leaderboard.findIndex((e) => e.isYou) + 1;
  const claimableCount = missions.filter((m) => m.completed && !m.claimed).length;

  return (
    <div className="w-[min(1280px,100%)] mx-auto flex flex-col gap-5">
      {/* Season 01 Championship Banner */}
      <section className="p-5 sm:p-6 rounded-2xl bg-gradient-to-r from-cyan-950/50 via-[#0d1424]/90 to-indigo-950/50 border border-cyan-400/25 backdrop-blur-2xl shadow-[0_20px_50px_rgba(0,0,0,0.6)] flex items-center justify-between gap-6 flex-wrap">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-cyan-400/15 border border-cyan-400/45 flex items-center justify-center shadow-[0_0_24px_rgba(34,211,238,0.25)]">
            <Trophy size={26} className="text-cyan-300" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] font-bold tracking-[0.2em] text-cyan-300 uppercase">
                Season 01 · Global Circuit
              </span>
              {claimableCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-400/20 border border-emerald-400/45 text-emerald-300">
                  {claimableCount} {claimableCount === 1 ? 'REWARD' : 'REWARDS'} READY
                </span>
              )}
            </div>
            <h2
              className="text-2xl sm:text-3xl font-bold text-white mt-0.5"
              style={{ fontFamily: "'Space Grotesk', sans-serif" }}
            >
              Rankings &amp; Daily Missions
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Your Standing: <strong className="text-cyan-300">#{heroPosition}</strong> of {leaderboard.length} Club Sharks · {rank.title}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="px-4 py-2.5 rounded-xl bg-black/40 border border-white/10 text-right">
            <div className="font-mono text-[10px] text-slate-400 uppercase">Season XP</div>
            <div className="font-mono text-xl font-extrabold text-cyan-300">
              {rank.xp.toLocaleString()}
            </div>
          </div>
          <div className="px-4 py-2.5 rounded-xl bg-black/40 border border-white/10 text-right">
            <div className="font-mono text-[10px] text-slate-400 uppercase">Crowns</div>
            <div className="font-mono text-xl font-extrabold text-amber-300 flex items-center justify-end gap-1.5">
              <Crown size={16} />
              {stats.tablesWon}
            </div>
          </div>
        </div>
      </section>

      {/* Two-Column Split: Daily Missions + Global Circuit Leaderboard */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.35fr] gap-5 items-start">
        {/* Daily Missions Deck */}
        <section className="p-5 rounded-2xl bg-white/[0.03] border border-white/[0.09] backdrop-blur-2xl flex flex-col gap-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Target size={17} className="text-cyan-300" />
              <h3
                className="text-base font-bold text-white"
                style={{ fontFamily: "'Space Grotesk', sans-serif" }}
              >
                Daily Missions
              </h3>
            </div>
            <span className="font-mono text-[11px] text-slate-400">
              Bonus VIP XP
            </span>
          </div>

          <div className="flex flex-col gap-3">
            {missions.map((m) => {
              const pct = Math.round((m.current / m.target) * 100);
              const canClaim = m.completed && !m.claimed;
              return (
                <div
                  key={m.id}
                  className={`p-3.5 rounded-xl border transition ${
                    m.claimed
                      ? 'bg-emerald-400/[0.06] border-emerald-400/25 opacity-75'
                      : canClaim
                      ? 'bg-cyan-400/12 border-cyan-400/60 shadow-[0_0_24px_rgba(34,211,238,0.18)]'
                      : 'bg-white/[0.03] border-white/[0.08]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold text-white flex items-center gap-1.5">
                        <span>{m.title}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{m.desc}</div>
                    </div>
                    <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-cyan-400/15 text-cyan-300 shrink-0">
                      +{m.rewardXp} XP
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-3">
                    <div className="flex-1 flex flex-col gap-1">
                      <div className="w-full h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            m.completed
                              ? 'bg-emerald-400 shadow-[0_0_10px_#34d399]'
                              : 'bg-cyan-400'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="font-mono text-[10px] text-slate-400">
                        {m.current.toLocaleString()} / {m.target.toLocaleString()}
                      </span>
                    </div>

                    {m.claimed ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-emerald-300">
                        <CheckCircle2 size={13} /> CLAIMED
                      </span>
                    ) : canClaim ? (
                      <button
                        type="button"
                        onClick={() => onClaimMission(m.id, m.rewardXp)}
                        className="cyber-btn-wrap"
                      >
                        <span className="cyber-btn-primary cyber-btn-sm">
                          <Gift size={12} /> Claim
                        </span>
                      </button>
                    ) : (
                      <span className="font-mono text-[10px] text-slate-500">
                        IN PROGRESS
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Global Circuit Leaderboard */}
        <section className="p-5 rounded-2xl bg-white/[0.03] border border-white/[0.09] backdrop-blur-2xl flex flex-col gap-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Flame size={17} className="text-cyan-300" />
              <h3
                className="text-base font-bold text-white"
                style={{ fontFamily: "'Space Grotesk', sans-serif" }}
              >
                Global Season Standings
              </h3>
            </div>
            <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-cyan-300">
              <Sparkles size={12} /> LIVE SYNC
            </span>
          </div>

          <div className="flex flex-col gap-2">
            {leaderboard.map((row, idx) => {
              const pos = idx + 1;
              const isTop3 = pos <= 3;
              return (
                <motion.div
                  key={row.id}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.04 }}
                  className={`flex items-center gap-3 p-3 rounded-xl border transition ${
                    row.isYou
                      ? 'bg-cyan-400/12 border-cyan-400/55 shadow-[0_0_24px_rgba(34,211,238,0.16)]'
                      : 'bg-white/[0.025] border-white/[0.07]'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-lg font-mono text-xs font-extrabold flex items-center justify-center shrink-0 ${
                      pos === 1
                        ? 'bg-amber-400/20 text-amber-300 border border-amber-400/50'
                        : pos === 2
                        ? 'bg-slate-300/20 text-slate-200 border border-slate-300/40'
                        : pos === 3
                        ? 'bg-orange-400/20 text-orange-300 border border-orange-400/40'
                        : 'bg-white/[0.05] text-slate-400'
                    }`}
                  >
                    #{pos}
                  </div>

                  <CyberAvatar avatar={row.avatar} size="sm" />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white truncate">
                        {row.name}
                      </span>
                      {row.isYou && (
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-cyan-400/25 text-cyan-200">
                          YOU
                        </span>
                      )}
                      {isTop3 && (
                        <Crown size={12} className="text-amber-300 shrink-0" />
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400">{row.rankTitle}</div>
                  </div>

                  <div className="hidden sm:block text-right px-2 w-24 shrink-0">
                    <div className="font-mono text-[9.5px] text-slate-500 uppercase">
                      Best Pot
                    </div>
                    <div className="font-mono text-xs font-bold text-slate-200 tabular-nums">
                      {row.biggestPot >= 1_000_000
                        ? `$${(row.biggestPot / 1_000_000).toFixed(1)}M`
                        : row.biggestPot >= 100_000
                        ? `$${Math.round(row.biggestPot / 1_000)}K`
                        : `$${row.biggestPot.toLocaleString()}`}
                    </div>
                  </div>

                  <div className="text-right shrink-0 min-w-[78px]">
                    <div className="font-mono text-[9.5px] text-slate-500 uppercase">
                      Season XP
                    </div>
                    <div className="font-mono text-sm font-extrabold text-cyan-300">
                      {row.xp.toLocaleString()}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
