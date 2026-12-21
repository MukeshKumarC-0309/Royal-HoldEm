import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { POKER_VARIANTS, type PokerVariant } from '@shared/types';
import type { CareerStats } from '../types/careerStats';

interface SessionAnalyticsTabProps {
  stats: CareerStats;
}

interface LeakCard {
  id: string;
  metric: string;
  value: string;
  grade: 'S' | 'A' | 'B' | 'C';
  diagnosis: string;
  fix: string;
}

export const SessionAnalyticsTab: React.FC<SessionAnalyticsTabProps> = ({ stats }) => {
  // Interactive Bankroll Management (BRM) Risk-of-Ruin Calculator
  const [brmBankroll, setBrmBankroll] = useState(5000);
  const [brmBuyIn, setBrmBuyIn] = useState(200);
  const [brmWinRateBB, setBrmWinRateBB] = useState(5);

  const winRate =
    stats.handsPlayed > 0 ? Math.round((stats.handsWon / stats.handsPlayed) * 100) : 0;
  const showdownShare =
    stats.handsWon > 0 ? Math.round((stats.showdownsWon / stats.handsWon) * 100) : 0;

  // Per-variant breakdown from recentHands
  const variantRows = useMemo(() => {
    const map = new Map<
      PokerVariant,
      { hands: number; wins: number; profit: number }
    >();
    for (const h of stats.recentHands) {
      const cur = map.get(h.variant) ?? { hands: 0, wins: 0, profit: 0 };
      cur.hands += 1;
      if (h.won) {
        cur.wins += 1;
        cur.profit += h.amountWon;
      }
      map.set(h.variant, cur);
    }
    return (Object.keys(POKER_VARIANTS) as PokerVariant[]).map((vid) => {
      const entry = map.get(vid);
      const playedEver = stats.variantsPlayed.includes(vid);
      return {
        id: vid,
        name: POKER_VARIANTS[vid].shortName,
        hands: entry?.hands ?? 0,
        wins: entry?.wins ?? 0,
        winPct: entry && entry.hands > 0 ? Math.round((entry.wins / entry.hands) * 100) : 0,
        profit: entry?.profit ?? 0,
        playedEver,
      };
    });
  }, [stats.recentHands, stats.variantsPlayed]);

  // Pro Leak-Finder Diagnostics
  const leaks: LeakCard[] = useMemo(() => {
    const aggGrade: LeakCard['grade'] =
      stats.handsPlayed < 3
        ? 'B'
        : winRate >= 42
        ? 'S'
        : winRate >= 30
        ? 'A'
        : winRate >= 20
        ? 'B'
        : 'C';

    const sdGrade: LeakCard['grade'] =
      stats.handsWon < 2
        ? 'B'
        : showdownShare >= 35 && showdownShare <= 70
        ? 'S'
        : showdownShare > 70
        ? 'B'
        : 'A';

    const diversity = stats.variantsPlayed.length;
    const divGrade: LeakCard['grade'] =
      diversity >= 5 ? 'S' : diversity >= 3 ? 'A' : diversity >= 2 ? 'B' : 'C';

    return [
      {
        id: 'winrate',
        metric: 'Overall Pot Win Rate',
        value: stats.handsPlayed > 0 ? `${winRate}% (${stats.handsWon}/${stats.handsPlayed})` : 'Baseline',
        grade: aggGrade,
        diagnosis:
          stats.handsPlayed < 3
            ? 'Play 5+ live hands so the engine can profile your aggression & steal rate.'
            : winRate >= 35
            ? 'Elite pot capture! You are winning both showdowns and uncontested pots.'
            : 'Pot capture is tight — you may be folding too many Button/Cutoff steals.',
        fix: 'Open wider from Cutoff/Button (~35%–45%) and C-bet 33% pot on dry K/A-high flops.',
      },
      {
        id: 'redline',
        metric: 'Showdown vs. Non-Showdown Mix',
        value: stats.handsWon > 0 ? `${showdownShare}% Showdown` : 'Balanced',
        grade: sdGrade,
        diagnosis:
          showdownShare > 72
            ? 'Heavy blue-line reliance — you rarely force opponents off medium hands before River.'
            : 'Healthy balance of value showdowns and fold-equity pressure.',
        fix: 'Mix in semi-bluff raises with Nut Flush Draws & Combo Draws (12–15 outs).',
      },
      {
        id: 'diversity',
        metric: 'Multi-Variant Mastery',
        value: `${diversity} / 12 Modes`,
        grade: divGrade,
        diagnosis:
          diversity >= 4
            ? 'True mixed-game specialist across Hold’em, Omaha, Short Deck & specialty arenas!'
            : 'Try Short Deck 6+, Omaha PLO, and Bomb Pots to sharpen post-flop hand reading.',
        fix: 'Use keys 1–0 or 2-finger swipe in the Arena to rotate into a fresh variant.',
      },
    ];
  }, [stats, winRate, showdownShare]);

  // BRM Risk-of-Ruin estimate: RoR = exp(-2 * WR * Bankroll_in_BB / StdDev^2)
  const brmStats = useMemo(() => {
    const buyIns = brmBankroll / Math.max(10, brmBuyIn);
    const bankrollBB = buyIns * 100; // assume 100BB standard buy-in
    const stdDevPer100 = 85; // typical 6-max NLH std dev in BB/100
    const rorRaw =
      brmWinRateBB <= 0
        ? 100
        : Math.exp(
            (-2 * (brmWinRateBB / 100) * bankrollBB) /
              Math.pow(stdDevPer100 / 10, 2)
          ) * 100;
    const rorPct = Math.min(99.9, Math.max(0.1, rorRaw));
    const safeMaxBuyIn = Math.max(20, Math.round(brmBankroll / 25));
    const status =
      buyIns >= 30
        ? { label: 'FORTRESS BRM', color: 'text-emerald-300 border-emerald-400/50 bg-emerald-500/15' }
        : buyIns >= 15
        ? { label: 'MODERATE RISK', color: 'text-amber-300 border-amber-400/50 bg-amber-500/15' }
        : { label: 'HIGH BUST RISK', color: 'text-rose-300 border-rose-400/50 bg-rose-500/15' };
    return {
      buyIns: buyIns.toFixed(1),
      rorPct: rorPct < 1 ? '<1.0%' : `${rorPct.toFixed(1)}%`,
      safeMaxBuyIn,
      status,
    };
  }, [brmBankroll, brmBuyIn, brmWinRateBB]);

  return (
    <div className="flex flex-col gap-5">
      {/* Pro Leak-Finder Diagnostics */}
      <section className="p-5 rounded-2xl bg-[#070b15]/92 border border-cyan-400/25 flex flex-col gap-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Target size={16} className="text-cyan-300" />
            <h3
              className="text-base font-bold text-white"
              style={{ fontFamily: "'Space Grotesk', sans-serif" }}
            >
              Pro Leak-Finder &amp; Coaching Grades
            </h3>
          </div>
          <span className="font-mono text-[10px] text-cyan-300 px-2.5 py-0.5 rounded bg-cyan-400/10 border border-cyan-400/30">
            LIVE TELEMETRY ENGINE
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
          {leaks.map((l) => (
            <div
              key={l.id}
              className="p-4 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    {l.metric}
                  </span>
                  <span
                    className={`w-7 h-7 rounded-lg font-mono text-xs font-black flex items-center justify-center border ${
                      l.grade === 'S'
                        ? 'bg-amber-400/20 border-amber-300 text-amber-200'
                        : l.grade === 'A'
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                        : l.grade === 'B'
                        ? 'bg-cyan-400/15 border-cyan-400 text-cyan-200'
                        : 'bg-rose-500/20 border-rose-400 text-rose-200'
                    }`}
                  >
                    {l.grade}
                  </span>
                </div>
                <div className="font-mono text-lg font-bold text-white mt-1">{l.value}</div>
                <p className="text-xs text-slate-300 mt-2 leading-relaxed">{l.diagnosis}</p>
              </div>
              <div className="p-2.5 rounded-lg bg-cyan-400/10 border border-cyan-400/25 text-[11px] text-cyan-100 flex items-start gap-1.5">
                <Sparkles size={12} className="text-cyan-300 shrink-0 mt-0.5" />
                <span>{l.fix}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom 2-Column: Variant Breakdown + Bankroll Risk-of-Ruin Lab */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-5">
        {/* 12-Variant Telemetry Matrix */}
        <section className="p-5 rounded-2xl bg-[#070b15]/92 border border-white/10 flex flex-col gap-3.5">
          <div className="flex items-center gap-2">
            <BarChart3 size={16} className="text-emerald-300" />
            <h3 className="text-base font-bold text-white">12-Variant Performance Matrix</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {variantRows.map((v) => (
              <div
                key={v.id}
                className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.08] flex flex-col gap-1.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-white">{v.name}</span>
                  <span
                    className={`font-mono text-[10px] font-bold ${
                      v.playedEver ? 'text-emerald-300' : 'text-slate-500'
                    }`}
                  >
                    {v.hands > 0 ? `${v.winPct}% WIN` : v.playedEver ? 'PLAYED' : 'UNEXPLORED'}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400"
                    style={{ width: `${Math.max(v.playedEver ? 14 : 3, v.winPct)}%` }}
                  />
                </div>
                <div className="flex justify-between font-mono text-[10px] text-slate-400">
                  <span>{v.hands} recent hands</span>
                  <span className="text-cyan-200">+${v.profit.toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Interactive Bankroll Management (BRM) & Risk-of-Ruin Calculator */}
        <section className="p-5 rounded-2xl bg-[#070b15]/92 border border-amber-400/25 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck size={16} className="text-amber-300" />
              <h3 className="text-base font-bold text-white">Bankroll Risk-of-Ruin Lab</h3>
            </div>
            <span
              className={`px-2 py-0.5 rounded font-mono text-[9.5px] font-bold border ${brmStats.status.color}`}
            >
              {brmStats.status.label}
            </span>
          </div>

          <div className="flex flex-col gap-3 text-xs">
            <label className="flex flex-col gap-1">
              <span className="flex justify-between font-mono text-[11px] text-slate-400">
                <span>Total Poker Bankroll</span>
                <strong className="text-white">${brmBankroll.toLocaleString()}</strong>
              </span>
              <input
                type="range"
                min={500}
                max={25000}
                step={250}
                value={brmBankroll}
                onChange={(e) => setBrmBankroll(Number(e.target.value))}
                className="accent-cyan-400 cursor-pointer"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="flex justify-between font-mono text-[11px] text-slate-400">
                <span>Table Buy-In (100 BB)</span>
                <strong className="text-white">${brmBuyIn.toLocaleString()}</strong>
              </span>
              <input
                type="range"
                min={50}
                max={2500}
                step={50}
                value={brmBuyIn}
                onChange={(e) => setBrmBuyIn(Number(e.target.value))}
                className="accent-amber-400 cursor-pointer"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="flex justify-between font-mono text-[11px] text-slate-400">
                <span>Estimated Win Rate</span>
                <strong className="text-emerald-300">{brmWinRateBB} BB / 100</strong>
              </span>
              <input
                type="range"
                min={1}
                max={15}
                step={1}
                value={brmWinRateBB}
                onChange={(e) => setBrmWinRateBB(Number(e.target.value))}
                className="accent-emerald-400 cursor-pointer"
              />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="p-2.5 rounded-xl bg-black/50 border border-white/10 text-center">
              <div className="text-[9px] font-mono text-slate-400">BUY-INS</div>
              <div className="font-mono text-base font-black text-cyan-300 mt-0.5">
                {brmStats.buyIns}×
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-black/50 border border-white/10 text-center">
              <div className="text-[9px] font-mono text-slate-400">RISK OF RUIN</div>
              <div className="font-mono text-base font-black text-amber-300 mt-0.5">
                {brmStats.rorPct}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-black/50 border border-white/10 text-center">
              <div className="text-[9px] font-mono text-slate-400">SAFE BUY-IN</div>
              <div className="font-mono text-base font-black text-emerald-300 mt-0.5">
                ${brmStats.safeMaxBuyIn}
              </div>
            </div>
          </div>

          <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
            {Number(brmStats.buyIns) >= 25 ? (
              <CheckCircle2 size={13} className="text-emerald-300 shrink-0" />
            ) : (
              <AlertTriangle size={13} className="text-amber-300 shrink-0" />
            )}
            <span>
              Pro rule: keep at least <strong>25–30 buy-ins</strong> for your stake to survive variance cleanly.
            </span>
          </div>
        </section>
      </div>
    </div>
  );
};
