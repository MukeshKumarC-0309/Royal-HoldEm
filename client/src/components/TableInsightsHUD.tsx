import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BarChart3,
  ChevronDown,
  ChevronUp,
  Dices,
  Palette,
  Sparkles,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { POKER_VARIANTS, type Card, type TableState } from '@shared/types';
import { estimateLiveHeroEquity } from '../utils/equityEngine';
import type { FeltTheme } from './LoungeExplorer';

interface TableInsightsHUDProps {
  state: TableState;
  feltTheme: FeltTheme;
  onFeltThemeChange: (t: FeltTheme) => void;
}

const FELT_SWATCHES: { id: FeltTheme; color: string; label: string }[] = [
  { id: 'emerald', color: '#11583a', label: 'Emerald' },
  { id: 'sapphire', color: '#133e6e', label: 'Sapphire' },
  { id: 'crimson', color: '#6b1526', label: 'Burgundy' },
  { id: 'obsidian', color: '#1e2430', label: 'Obsidian' },
];

export const TableInsightsHUD: React.FC<TableInsightsHUDProps> = ({
  state,
  feltTheme,
  onFeltThemeChange,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [propPick, setPropPick] = useState<null | 'red' | 'pair' | 'ace'>(null);
  const [propResult, setPropResult] = useState<string | null>(null);
  const [propHits, setPropHits] = useState(0);
  const evaluatedFlopHandRef = useRef<number>(0);

  // Next-Flop Prop Side-Game resolver (fun engagement even while folded or spectating!)
  useEffect(() => {
    if (!propPick || state.communityCards.length < 3 || state.handNumber <= 0) return;
    if (evaluatedFlopHandRef.current === state.handNumber) return;
    evaluatedFlopHandRef.current = state.handNumber;

    const flop = state.communityCards.slice(0, 3);
    const isAllRed = flop.every((c) => c.suit === 'hearts' || c.suit === 'diamonds');
    const isPaired =
      flop[0].rank === flop[1].rank ||
      flop[1].rank === flop[2].rank ||
      flop[0].rank === flop[2].rank;
    const hasAce = flop.some((c) => c.rank === 14);

    const hit =
      (propPick === 'red' && isAllRed) ||
      (propPick === 'pair' && isPaired) ||
      (propPick === 'ace' && hasAce);

    if (hit) {
      setPropHits((n) => n + 1);
      setPropResult('HIT! Nice call!');
    } else {
      setPropResult('Missed — call next flop');
    }
    setPropPick(null);
  }, [state.communityCards, state.handNumber, propPick]);

  const hero = state.yourSeatIndex >= 0 ? state.seats[state.yourSeatIndex] : null;
  const toCall = hero ? Math.max(0, state.currentBet - hero.currentBet) : 0;
  const potOddsPct =
    toCall > 0 ? Math.round((toCall / (state.totalPot + toCall)) * 100) : 0;

  const spr =
    hero && state.totalPot > 0
      ? (hero.chips / state.totalPot).toFixed(1)
      : '—';

  const activeOpponents = useMemo(() => {
    return state.seats.filter(
      (s) =>
        s &&
        s.id !== state.yourPlayerId &&
        !s.folded &&
        !s.eliminated &&
        !s.sittingOut
    ).length;
  }, [state.seats, state.yourPlayerId]);

  const heroHoleKey = hero
    ? hero.holeCards.map((c) => c?.id ?? '').join(',')
    : '';
  const boardKey = state.communityCards.map((c) => c.id).join(',');

  const liveEquity = useMemo(() => {
    if (
      !hero ||
      hero.folded ||
      hero.eliminated ||
      state.phase === 'WAITING'
    ) {
      return null;
    }
    const validHole = hero.holeCards.filter((c): c is Card => c !== null);
    if (validHole.length < 2 || activeOpponents === 0) return null;

    const variantInfo =
      POKER_VARIANTS[state.settings.variant] ?? POKER_VARIANTS.texas_holdem;
    const deckType = state.settings.customRules?.deckType ?? variantInfo.deckType;

    return estimateLiveHeroEquity({
      heroHole: validHole,
      board: state.communityCards,
      opponentCount: activeOpponents,
      variant: state.settings.variant,
      deckType,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    heroHoleKey,
    boardKey,
    activeOpponents,
    state.phase,
    state.settings.variant,
    state.settings.customRules?.deckType,
    hero?.folded,
    hero?.eliminated,
  ]);

  const evBadge = useMemo(() => {
    if (!liveEquity || toCall <= 0) return null;
    const edge = liveEquity.equityPct - potOddsPct;
    if (edge >= 18) {
      return {
        label: `+${edge}% EDGE · VALUE RAISE`,
        tone: 'bg-emerald-500/20 border-emerald-400/55 text-emerald-200',
      };
    }
    if (edge >= 2) {
      return {
        label: `+${edge}% EDGE · +EV CALL`,
        tone: 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200',
      };
    }
    if (edge >= -5) {
      return {
        label: `CLOSE SPOT (${edge >= 0 ? '+' : ''}${edge}%)`,
        tone: 'bg-amber-500/20 border-amber-400/50 text-amber-200',
      };
    }
    return {
      label: `${edge}% EDGE · -EV FOLD`,
      tone: 'bg-rose-500/20 border-rose-400/50 text-rose-200',
    };
  }, [liveEquity, toCall, potOddsPct]);

  const biggestPotWon = useMemo(() => {
    let max = 0;
    for (const tx of state.transactions) {
      if ((tx.type === 'POT_WIN' || tx.type === 'SIDE_POT_WIN') && tx.delta > max) {
        max = tx.delta;
      }
    }
    return max;
  }, [state.transactions]);

  const eliminatedCount = state.seats.filter((s) => s?.eliminated).length;

  return (
    <div className="w-full rounded-2xl bg-[#0a0e17]/86 border border-white/12 shadow-[0_16px_40px_rgba(0,0,0,0.65)] backdrop-blur-2xl overflow-hidden max-h-[62vh] overflow-y-auto">
      <button
        className="w-full flex items-center justify-between px-3 py-2.5 bg-white/[0.04] border-b border-white/[0.08] text-[10.5px] font-mono font-bold tracking-[0.14em] text-cyan-300 cursor-pointer"
        onClick={() => setCollapsed((v) => !v)}
        title="Toggle Live Equity & Telemetry Advisor"
      >
        <div className="flex items-center gap-2">
          <BarChart3 size={13} className="text-cyan-300" />
          <span>EQUITY HUD</span>
        </div>
        {collapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
      </button>

      {!collapsed && (
        <div className="p-2.5 flex flex-col gap-2">
          {/* Live Monte Carlo Win Equity Meter */}
          {liveEquity && (
            <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 font-mono text-[9px] font-bold tracking-wider text-slate-400 uppercase">
                  <Activity size={10} className="text-cyan-300" />
                  WIN EQUITY ({liveEquity.opponents} OPP)
                </span>
                <span
                  className={`font-mono text-sm font-black ${
                    liveEquity.equityPct >= 55
                      ? 'text-emerald-300'
                      : liveEquity.equityPct >= 32
                      ? 'text-amber-300'
                      : 'text-rose-300'
                  }`}
                >
                  {liveEquity.equityPct}%
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-black/60 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.max(4, liveEquity.equityPct)}%`,
                    background:
                      liveEquity.equityPct >= 55
                        ? 'linear-gradient(90deg, #10b981, #34d399)'
                        : liveEquity.equityPct >= 32
                        ? 'linear-gradient(90deg, #f59e0b, #fbbf24)'
                        : 'linear-gradient(90deg, #e11d48, #fb7185)',
                  }}
                />
              </div>
              <div className="flex items-center justify-between text-[9.5px] font-mono text-slate-400">
                <span>Win {liveEquity.winPct}%</span>
                <span>Tie {liveEquity.tiePct}%</span>
              </div>
            </div>
          )}

          {/* Smart +EV Decision Callout when Facing a Bet */}
          {evBadge && (
            <div
              className={`px-2.5 py-1.5 rounded-xl border font-mono text-[10px] font-extrabold tracking-wide flex items-center gap-1.5 ${evBadge.tone}`}
            >
              <TrendingUp size={11} className="shrink-0" />
              <span className="truncate">{evBadge.label}</span>
            </div>
          )}

          {hero && !hero.folded && !hero.eliminated && toCall > 0 ? (
            <div className="p-2.5 rounded-xl bg-cyan-400/10 border border-cyan-400/35">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[9.5px] font-bold tracking-wider text-cyan-300">
                  POT ODDS
                </span>
                <span className="font-mono text-sm font-extrabold text-cyan-200">
                  {potOddsPct}%
                </span>
              </div>
              <div className="text-[11px] text-slate-200 mt-0.5">
                Call ${toCall.toLocaleString()} for ${(state.totalPot + toCall).toLocaleString()}
              </div>
            </div>
          ) : (
            <div className="px-2.5 py-2 rounded-xl bg-white/[0.04] border border-white/[0.06] flex items-center justify-between">
              <span className="font-mono text-[9.5px] font-bold tracking-wider text-slate-400">
                SPR / STREET
              </span>
              <span className="font-mono text-xs font-bold text-cyan-300">
                {spr}× · {state.phase}
              </span>
            </div>
          )}

          {liveEquity?.outsLabel && (
            <div className="px-2.5 py-1.5 rounded-xl bg-indigo-500/15 border border-indigo-400/35 flex items-center gap-1.5 text-[10.5px] font-semibold text-indigo-200">
              <Sparkles size={12} className="text-indigo-300 shrink-0" />
              <span className="truncate">{liveEquity.outsLabel}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-1.5">
            <div className="p-2 rounded-xl bg-white/[0.04] border border-white/[0.06]">
              <div className="text-[9px] font-mono tracking-wider text-slate-400">MAX POT</div>
              <div className="font-mono text-xs font-bold text-white mt-0.5 flex items-center gap-1">
                <Trophy size={10} className="text-amber-300" />
                ${biggestPotWon.toLocaleString()}
              </div>
            </div>
            <div className="p-2 rounded-xl bg-white/[0.04] border border-white/[0.06]">
              <div className="text-[9px] font-mono tracking-wider text-slate-400">BUSTED</div>
              <div className="font-mono text-xs font-bold text-white mt-0.5">
                {eliminatedCount}
              </div>
            </div>
          </div>

          {/* Next-Flop Prop Side-Game */}
          <div className="p-2 rounded-xl bg-white/[0.03] border border-white/[0.08] flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-[9px] font-mono">
              <span className="inline-flex items-center gap-1 text-amber-300 font-bold tracking-wider">
                <Dices size={10} /> FLOP PROP
              </span>
              <span className="text-emerald-300 font-bold">{propHits} HITS</span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: 'red', label: 'All Red' },
                  { id: 'pair', label: 'Paired' },
                  { id: 'ace', label: 'Ace+' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setPropPick(propPick === opt.id ? null : opt.id);
                    setPropResult(null);
                  }}
                  className={`py-1 rounded text-[9px] font-mono font-bold border cursor-pointer transition ${
                    propPick === opt.id
                      ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                      : 'bg-black/40 border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {propResult && (
              <div className="text-[9.5px] font-mono text-center text-cyan-200">
                {propResult}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between pt-1.5 border-t border-white/[0.08]">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider text-slate-400">
              <Palette size={11} className="text-cyan-300" />
              <span>FELT</span>
            </span>
            <div className="flex gap-1.5">
              {FELT_SWATCHES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  title={`${s.label} Felt`}
                  className={`w-4 h-4 rounded-full border transition cursor-pointer ${
                    feltTheme === s.id
                      ? 'border-cyan-300 scale-115 shadow-[0_0_8px_rgba(34,211,238,0.65)]'
                      : 'border-white/35 hover:scale-110'
                  }`}
                  style={{ background: s.color }}
                  onClick={() => onFeltThemeChange(s.id)}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
