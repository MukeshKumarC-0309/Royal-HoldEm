import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  CalendarCheck2,
  Check,
  Crown,
  Flame,
  Gift,
  History,
  Lock,
  RotateCcw,
  Sparkles,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { POKER_VARIANTS } from '@shared/types';
import {
  DAILY_STREAK_REWARDS,
  computeVipRank,
  evaluateAchievements,
  getTodayDateKey,
  type CareerStats,
} from '../types/careerStats';
import { getBannerSpec, type StoredPlayerProfile } from '../types/playerProfile';
import { soundEngine } from '../utils/soundEngine';
import { CyberAvatar } from './CyberAvatar';
import { EmoteGlyph } from './EmoteBar';

interface CareerProfileTabProps {
  playerName: string;
  avatar: string;
  profile: StoredPlayerProfile;
  stats: CareerStats;
  onClaimDailyCheckIn: () => void;
  onClaimVaultChest?: (chips: number, xp: number) => void;
  onResetStats: () => void;
}

const VIP_CHESTS = [
  { id: 'chest-starter', name: 'Cyber Welcome Chest', minXp: 0, minChips: 750, maxChips: 1500, color: 'from-cyan-500/20 to-sky-950/60 border-cyan-400/50 text-cyan-200' },
  { id: 'chest-gold', name: 'High-Roller Gold Chest', minXp: 250, minChips: 2000, maxChips: 4000, color: 'from-amber-500/20 to-amber-950/60 border-amber-400/50 text-amber-200' },
  { id: 'chest-quantum', name: 'Quantum Crown Vault', minXp: 750, minChips: 5000, maxChips: 9000, color: 'from-purple-500/20 to-indigo-950/60 border-purple-400/50 text-purple-200' },
];

const CLAIMED_CHESTS_KEY = 'royal_club_claimed_chests_v1';

export const CareerProfileTab: React.FC<CareerProfileTabProps> = ({
  playerName,
  avatar,
  profile,
  stats,
  onClaimDailyCheckIn,
  onClaimVaultChest,
  onResetStats,
}) => {
  const [claimedChests, setClaimedChests] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(CLAIMED_CHESTS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [lastChestReward, setLastChestReward] = useState<string | null>(null);

  const openVaultChest = (chest: (typeof VIP_CHESTS)[number]) => {
    if (claimedChests.includes(chest.id)) return;
    const rewardChips =
      Math.round(
        (chest.minChips + Math.random() * (chest.maxChips - chest.minChips)) / 50
      ) * 50;
    soundEngine.play('fanfare');
    const next = [...claimedChests, chest.id];
    setClaimedChests(next);
    try {
      localStorage.setItem(CLAIMED_CHESTS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    setLastChestReward(`Opened ${chest.name}: +$${rewardChips.toLocaleString()} Arcade Chips & +75 VIP XP!`);
    onClaimVaultChest?.(rewardChips, 75);
  };
  const rank = computeVipRank(stats);
  const achievements = evaluateAchievements(stats);
  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const winRate =
    stats.handsPlayed > 0
      ? Math.round((stats.handsWon / stats.handsPlayed) * 100)
      : 0;

  const bannerSpec = getBannerSpec(profile.banner);
  const todayKey = getTodayDateKey();
  const claimedToday = stats.lastCheckInDate === todayKey;
  const currentStreak = stats.dailyStreakDays ?? 0;
  const nextDayIndex = claimedToday
    ? Math.max(0, (currentStreak - 1) % 7)
    : currentStreak % 7;

  // Build cumulative session winnings points for SVG Sparkline
  const sparkPoints = (() => {
    const chrono = [...stats.recentHands].reverse();
    if (chrono.length === 0) return [0, 250, 180, 620, 540, 1120];
    let acc = 0;
    const pts = [0];
    for (const h of chrono) {
      acc += h.won ? h.amountWon : -120;
      pts.push(acc);
    }
    return pts;
  })();
  const minY = Math.min(...sparkPoints);
  const maxY = Math.max(...sparkPoints);
  const spanY = Math.max(1, maxY - minY);
  const svgCoords = sparkPoints
    .map((val, idx) => {
      const x = (idx / Math.max(1, sparkPoints.length - 1)) * 320;
      const y = 58 - ((val - minY) / spanY) * 48;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="w-[min(1280px,100%)] mx-auto flex flex-col gap-5">
      {/* Top VIP Rank Hero Banner (Styled with Player's Selected Banner Skin & Frame) */}
      <section
        className="p-6 rounded-3xl border backdrop-blur-2xl shadow-[0_24px_60px_rgba(0,0,0,0.6)] flex items-center justify-between gap-6 flex-wrap"
        style={{
          background: bannerSpec.gradient,
          borderColor: bannerSpec.borderColor,
        }}
      >
        <div className="flex items-center gap-4">
          <CyberAvatar avatar={avatar} frame={profile.frame} size="lg" />
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold tracking-[0.16em] uppercase bg-black/45 border border-cyan-400/40 text-cyan-300">
                <Crown size={11} /> {rank.title}
              </span>
              {profile.title && (
                <span
                  className="text-[10.5px] font-mono uppercase tracking-wider font-bold"
                  style={{ color: bannerSpec.accentText }}
                >
                  {profile.title} · {profile.archetype}
                </span>
              )}
            </div>
            <h2
              className="text-2xl sm:text-3xl font-bold text-white mt-1.5"
              style={{ fontFamily: "'Space Grotesk', sans-serif" }}
            >
              {profile.clubTag ? `[${profile.clubTag}] ` : ''}
              {playerName || 'High Roller'}
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              {rank.xp.toLocaleString()} VIP XP · {unlockedCount}/{achievements.length} Badges · &ldquo;{profile.bio}&rdquo;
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

      {/* Holographic VIP Mystery Vault Chests */}
      <section className="p-5 rounded-2xl bg-white/[0.03] border border-cyan-400/20 backdrop-blur-2xl flex flex-col gap-3.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-amber-300" />
            <h3
              className="text-base font-bold text-white"
              style={{ fontFamily: "'Space Grotesk', sans-serif" }}
            >
              VIP Mystery Vault Chests
            </h3>
          </div>
          <span className="font-mono text-[10.5px] text-slate-400">
            Unlock &amp; crack chests as you earn VIP XP
          </span>
        </div>

        {lastChestReward && (
          <div className="px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/45 text-xs font-bold text-emerald-200 flex items-center gap-2">
            <Gift size={14} className="text-emerald-300 shrink-0" />
            <span>{lastChestReward}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {VIP_CHESTS.map((chest) => {
            const unlocked = rank.xp >= chest.minXp;
            const opened = claimedChests.includes(chest.id);
            return (
              <div
                key={chest.id}
                className={`p-4 rounded-2xl border bg-gradient-to-br flex flex-col justify-between gap-3 ${
                  unlocked ? chest.color : 'from-white/[0.02] to-black/50 border-white/10 opacity-65'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between text-[10px] font-mono font-bold uppercase">
                    <span>{chest.minXp === 0 ? 'INSTANT UNLOCK' : `${chest.minXp} VIP XP`}</span>
                    {opened ? (
                      <span className="text-emerald-300">CLAIMED</span>
                    ) : unlocked ? (
                      <span className="text-amber-300">READY!</span>
                    ) : (
                      <Lock size={11} className="text-slate-500" />
                    )}
                  </div>
                  <div className="text-sm font-bold text-white mt-1">{chest.name}</div>
                  <div className="text-[11px] font-mono text-slate-300 mt-0.5">
                    Drops ${chest.minChips.toLocaleString()}–${chest.maxChips.toLocaleString()} + 75 XP
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!unlocked || opened}
                  onClick={() => openVaultChest(chest)}
                  className={`py-2 px-3 rounded-xl text-xs font-bold border transition cursor-pointer disabled:opacity-45 ${
                    opened
                      ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                      : unlocked
                      ? 'bg-white/15 hover:bg-white/25 border-white/30 text-white'
                      : 'bg-black/40 border-white/10 text-slate-400'
                  }`}
                >
                  {opened
                    ? '✓ Chest Opened'
                    : unlocked
                    ? 'Crack Vault Chest'
                    : `Need ${chest.minXp - rank.xp} more XP`}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 7-Day Daily Check-In Streak + Session P&L Sparkline */}
      <section className="grid grid-cols-1 lg:grid-cols-[1.55fr_1fr] gap-4">
        <div className="p-5 rounded-2xl bg-white/[0.035] border border-white/[0.09] backdrop-blur-2xl flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <CalendarCheck2 size={17} className="text-cyan-300" />
              <h3
                className="text-base font-bold text-white"
                style={{ fontFamily: "'Space Grotesk', sans-serif" }}
              >
                7-Day VIP Check-In Streak
              </h3>
              <span className="px-2 py-0.5 rounded bg-amber-400/15 border border-amber-400/40 font-mono text-[10px] font-bold text-amber-300">
                {currentStreak} DAY STREAK
              </span>
            </div>

            {!claimedToday ? (
              <div className="cyber-btn-wrap">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.play('claim');
                    onClaimDailyCheckIn();
                  }}
                  className="cyber-btn-primary cyber-btn-sm"
                >
                  <Gift size={13} />
                  <span>
                    Claim Day {nextDayIndex + 1} (+$
                    {DAILY_STREAK_REWARDS[nextDayIndex].chips.toLocaleString()})
                  </span>
                </button>
              </div>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-400/15 border border-emerald-400/40 text-emerald-300 font-mono text-[11px] font-bold">
                <Check size={13} /> Checked In Today
              </span>
            )}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {DAILY_STREAK_REWARDS.map((r, idx) => {
              const completed = claimedToday ? idx <= nextDayIndex : idx < nextDayIndex;
              const isNext = !claimedToday && idx === nextDayIndex;
              return (
                <div
                  key={r.day}
                  className={`p-2 rounded-xl border text-center flex flex-col items-center gap-0.5 transition ${
                    isNext
                      ? 'bg-cyan-400/15 border-cyan-400 shadow-[0_0_18px_rgba(34,211,238,0.2)]'
                      : completed
                      ? 'bg-emerald-500/15 border-emerald-400/40'
                      : 'bg-white/[0.02] border-white/[0.07] opacity-65'
                  }`}
                >
                  <span className="font-mono text-[9px] uppercase text-slate-400">
                    Day {r.day}
                  </span>
                  <span className="font-mono text-[11px] font-extrabold text-white">
                    ${r.chips >= 1000 ? `${r.chips / 1000}k` : r.chips}
                  </span>
                  <span className="font-mono text-[9px] text-cyan-300">+{r.xp}XP</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white/[0.035] border border-white/[0.09] backdrop-blur-2xl flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp size={16} className="text-emerald-300" />
              <h3
                className="text-sm font-bold text-white"
                style={{ fontFamily: "'Space Grotesk', sans-serif" }}
              >
                Session Trajectory
              </h3>
            </div>
            <span className="font-mono text-[10px] text-slate-400">
              {stats.recentHands.length > 0
                ? `Last ${stats.recentHands.length} hands`
                : 'Projected trend'}
            </span>
          </div>

          <svg viewBox="0 0 320 66" className="w-full h-16 overflow-visible">
            <defs>
              <linearGradient id="sparkGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.4" />
                <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
              </linearGradient>
            </defs>
            <polygon
              points={`0,66 ${svgCoords} 320,66`}
              fill="url(#sparkGrad)"
            />
            <polyline
              fill="none"
              stroke="#22d3ee"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={svgCoords}
            />
          </svg>

          <div className="flex justify-between font-mono text-[10px] text-slate-400">
            <span>Arcade Bankroll: ${(stats.arcadeBankroll ?? 10000).toLocaleString()}</span>
            <span className="text-emerald-300 font-bold">Win Rate: {winRate}%</span>
          </div>
        </div>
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
