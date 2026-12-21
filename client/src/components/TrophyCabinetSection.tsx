import React, { useState } from 'react';
import { Award, CheckCircle2, Crown, Flame, Shield, Sparkles, Target, Trophy, Zap } from 'lucide-react';
import { computeVipRank, type CareerStats } from '../types/careerStats';
import { loadHandVault } from '../utils/handVault';
import { soundEngine } from '../utils/soundEngine';

interface TrophyCabinetSectionProps {
  stats: CareerStats;
}

const GOAL_STORAGE = 'apex_session_goal_hands_v1';

export const TrophyCabinetSection: React.FC<TrophyCabinetSectionProps> = ({ stats }) => {
  const [goalHands, setGoalHands] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(GOAL_STORAGE) || 20);
    } catch {
      return 20;
    }
  });

  const vip = computeVipRank(stats);
  const vaultCount = loadHandVault().length;

  const trophies = [
    { id: 't1', title: 'First Blood', desc: 'Win your first live pot', unlocked: stats.handsWon >= 1, icon: <Trophy size={16} /> },
    { id: 't2', title: 'Mixed-Game Pro', desc: 'Play 3+ poker variants', unlocked: stats.variantsPlayed.length >= 3, icon: <Sparkles size={16} /> },
    { id: 't3', title: 'High Roller', desc: 'Win a $1,000+ pot', unlocked: stats.biggestPotWon >= 1000, icon: <Crown size={16} /> },
    { id: 't4', title: 'Showdown Surgeon', desc: 'Win 3+ showdowns', unlocked: stats.showdownsWon >= 3, icon: <Shield size={16} /> },
    { id: 't5', title: 'Arcade VIP', desc: 'Grow bankroll past $12,000', unlocked: (stats.arcadeBankroll ?? 0) >= 12000, icon: <Flame size={16} /> },
    { id: 't6', title: 'Streak Master', desc: 'Claim Daily Check-In', unlocked: (stats.dailyStreakDays ?? 0) >= 1, icon: <Zap size={16} /> },
    { id: 't7', title: 'GTO Archivist', desc: 'Save hands to Hand Vault', unlocked: vaultCount >= 1, icon: <Award size={16} /> },
    { id: 't8', title: 'Silver Circuit', desc: 'Reach 250+ VIP XP', unlocked: vip.xp >= 250, icon: <CheckCircle2 size={16} /> },
  ];

  const unlockedCount = trophies.filter((t) => t.unlocked).length;
  const goalPct = Math.min(100, Math.round((stats.handsPlayed / Math.max(1, goalHands)) * 100));

  return (
    <div className="p-5 rounded-2xl bg-[#080c16]/90 border border-white/12 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-amber-300 font-bold inline-flex items-center gap-1.5">
            <Trophy size={12} /> Career Milestones &amp; Session Goal Tracker
          </span>
          <h3
            className="text-lg font-bold text-white mt-0.5"
            style={{ fontFamily: "'Space Grotesk', sans-serif" }}
          >
            3D Trophy Cabinet ({unlockedCount}/{trophies.length} Unlocked)
          </h3>
        </div>

        {/* Interactive Session Hands Goal Tracker */}
        <div className="flex items-center gap-3 px-3.5 py-2 rounded-xl bg-black/50 border border-cyan-400/35">
          <Target size={15} className="text-cyan-300 shrink-0" />
          <div className="flex flex-col gap-1 min-w-[180px]">
            <div className="flex items-center justify-between gap-3 font-mono text-[10px]">
              <span className="text-cyan-200 font-bold whitespace-nowrap">
                SESSION GOAL: {stats.handsPlayed}/{goalHands} Hands
              </span>
              <span className="text-emerald-300 font-black shrink-0">{goalPct}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 rounded-full transition-all"
                style={{ width: `${goalPct}%` }}
              />
            </div>
          </div>
          <div className="flex items-center gap-1">
            {[10, 20, 50].map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => {
                  soundEngine.play('click');
                  setGoalHands(g);
                  try {
                    localStorage.setItem(GOAL_STORAGE, String(g));
                  } catch {
                    // ignore
                  }
                }}
                className={`px-1.5 py-0.5 rounded font-mono text-[9.5px] font-bold cursor-pointer ${
                  goalHands === g
                    ? 'bg-cyan-400/25 text-cyan-200 border border-cyan-400/50'
                    : 'bg-white/5 text-slate-400 hover:text-white'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {trophies.map((t) => (
          <div
            key={t.id}
            className={`p-3 rounded-xl border flex items-center gap-2.5 transition ${
              t.unlocked
                ? 'bg-gradient-to-br from-amber-400/15 to-cyan-400/10 border-amber-400/45 text-white shadow-[0_8px_22px_rgba(0,0,0,0.4)]'
                : 'bg-black/40 border-white/10 text-slate-500 opacity-65'
            }`}
          >
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${
                t.unlocked
                  ? 'bg-amber-400/20 border-amber-400/60 text-amber-300'
                  : 'bg-white/5 border-white/10 text-slate-500'
              }`}
            >
              {t.icon}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold truncate">{t.title}</div>
              <div className="text-[10px] text-slate-400 truncate">{t.desc}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
