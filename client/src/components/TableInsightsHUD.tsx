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
  onArcadeDelta?: (delta: number, gameLabel?: string) => void;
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
  onArcadeDelta,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [propMode, setPropMode] = useState<'flop' | 'rail'>('flop');
  const [propPick, setPropPick] = useState<null | 'red' | 'pair' | 'ace' | 'mono'>(null);
  const [railPickId, setRailPickId] = useState<string | null>(null);
  const [railResult, setRailResult] = useState<string | null>(null);
  const [propResult, setPropResult] = useState<string | null>(null);
  const [propHits, setPropHits] = useState(0);
  const evaluatedFlopHandRef = useRef<number>(0);
  const evaluatedRailHandRef = useRef<number>(0);

  // Phase 8: Next-Flop Prop Side-Game resolver with Arcade chip payouts!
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
    const isMono = flop[0].suit === flop[1].suit && flop[1].suit === flop[2].suit;

    const hitMap = {
      red: { hit: isAllRed, mult: 7 },
      pair: { hit: isPaired, mult: 5 },
      ace: { hit: hasAce, mult: 4 },
      mono: { hit: isMono, mult: 16 },
    } as const;
    const res = hitMap[propPick];

    if (res.hit) {
      const winAmt = 100 * res.mult;
      setPropHits((n) => n + 1);
      setPropResult(`HIT ${res.mult}× (+$${winAmt})!`);
      onArcadeDelta?.(winAmt - 100, 'Live Flop Prop');
    } else {
      setPropResult('Missed (-$100)');
      onArcadeDelta?.(-100, 'Live Flop Prop');
    }
    setPropPick(null);
  }, [state.communityCards, state.handNumber, propPick, onArcadeDelta]);

  // Phase 8: Live Rail Winner Prediction settlement at Showdown
  useEffect(() => {
    if (!railPickId || state.phase !== 'SHOWDOWN' || state.winners.length === 0) return;
    if (evaluatedRailHandRef.current === state.handNumber) return;
    evaluatedRailHandRef.current = state.handNumber;

    const won = state.winners.some((w) => w.playerId === railPickId);
    const contenders = Math.max(
      2,
      state.seats.filter((s) => s && !s.eliminated).length
    );
    const payout = Math.round(100 * (contenders * 0.85));
    if (won) {
      setPropHits((n) => n + 1);
      setRailResult(`RAIL HIT! +$${payout}`);
      onArcadeDelta?.(payout - 100, 'Live Rail Pick');
    } else {
      setRailResult('Rail missed (-$100)');
      onArcadeDelta?.(-100, 'Live Rail Pick');
    }
    setRailPickId(null);
  }, [state.phase, state.winners, state.handNumber, state.seats, railPickId, onArcadeDelta]);

  const hero = state.yourSeatIndex >= 0 ? state.seats[state.yourSeatIndex] : null;
  const toCall = hero ? Math.max(0, state.currentBet - hero.currentBet) : 0;
  const potOddsPct =
    toCall > 0 ? Math.round((toCall / (state.totalPot + toCall)) * 100) : 0;

  const spr = hero?.unlimitedBankroll
    ? '∞'
    : hero && state.totalPot > 0
    ? (hero.chips / state.totalPot).toFixed(1)
    : '—';
  const shortPhase =
    state.phase === 'WAITING'
      ? 'WAIT'
      : state.phase === 'PREFLOP'
      ? 'PRE'
      : state.phase === 'SHOWDOWN'
      ? 'SHOW'
      : state.phase;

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
        label: `+${edge}% · VALUE RAISE`,
        tone: 'bg-emerald-500/20 border-emerald-400/55 text-emerald-200',
      };
    }
    if (edge >= 2) {
      return {
        label: `+${edge}% · +EV CALL`,
        tone: 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200',
      };
    }
    if (edge >= -5) {
      return {
        label: `CLOSE (${edge >= 0 ? '+' : ''}${edge}%)`,
        tone: 'bg-amber-500/20 border-amber-400/50 text-amber-200',
      };
    }
    return {
      label: `${edge}% · -EV FOLD`,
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

  // Phase 9: Real-time Board Texture Analyzer (Flop / Turn / River)
  const boardTextures = useMemo(() => {
    const board = state.communityCards;
    if (board.length < 3) return [];
    const tags: { label: string; tone: string }[] = [];

    const suitCounts = new Map<string, number>();
    const rankCounts = new Map<number, number>();
    for (const c of board) {
      suitCounts.set(c.suit, (suitCounts.get(c.suit) ?? 0) + 1);
      rankCounts.set(c.rank, (rankCounts.get(c.rank) ?? 0) + 1);
    }
    const maxSuit = Math.max(...suitCounts.values());
    const maxRank = Math.max(...rankCounts.values());
    const pairCount = Array.from(rankCounts.values()).filter((v) => v >= 2).length;

    if (maxSuit >= 3 && board.length === 3) {
      tags.push({ label: 'MONOTONE', tone: 'bg-fuchsia-500/20 border-fuchsia-400/50 text-fuchsia-200' });
    } else if (maxSuit >= 4) {
      tags.push({ label: '4-FLUSH', tone: 'bg-rose-500/20 border-rose-400/50 text-rose-200' });
    } else if (maxSuit === 3) {
      tags.push({ label: 'FLUSH POSSIBLE', tone: 'bg-amber-400/20 border-amber-400/50 text-amber-200' });
    } else if (maxSuit === 2) {
      tags.push({ label: 'FLUSH DRAW', tone: 'bg-cyan-400/15 border-cyan-400/45 text-cyan-200' });
    } else {
      tags.push({ label: 'RAINBOW', tone: 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200' });
    }

    if (maxRank >= 3) {
      tags.push({ label: 'TRIPS BOARD', tone: 'bg-rose-500/20 border-rose-400/50 text-rose-200' });
    } else if (pairCount >= 2) {
      tags.push({ label: 'TWO-PAIR BD', tone: 'bg-amber-400/20 border-amber-400/50 text-amber-200' });
    } else if (maxRank === 2) {
      tags.push({ label: 'PAIRED', tone: 'bg-amber-400/15 border-amber-400/45 text-amber-200' });
    }

    const uniqRanks = Array.from(rankCounts.keys()).sort((a, b) => a - b);
    let connected = false;
    for (let i = 0; i <= uniqRanks.length - 3; i++) {
      if (uniqRanks[i + 2] - uniqRanks[i] <= 3) connected = true;
    }
    if (connected) {
      tags.push({ label: 'WET / STR8', tone: 'bg-orange-500/20 border-orange-400/50 text-orange-200' });
    } else if (uniqRanks.every((r) => r >= 10)) {
      tags.push({ label: 'BROADWAY', tone: 'bg-indigo-500/20 border-indigo-400/50 text-indigo-200' });
    }

    return tags.slice(0, 3);
  }, [state.communityCards]);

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
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 font-mono text-[8.5px] font-bold tracking-wider text-slate-400 uppercase whitespace-nowrap">
                  <Activity size={10} className="text-cyan-300 shrink-0" />
                  EQUITY ({liveEquity.opponents} OPP)
                </span>
                <span
                  className={`font-mono text-sm font-black shrink-0 ${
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
            <div className="px-2.5 py-2 rounded-xl bg-white/[0.04] border border-white/[0.06] flex items-center justify-between gap-1.5">
              <span className="font-mono text-[9px] font-bold tracking-wider text-slate-400 shrink-0">
                SPR · ST
              </span>
              <span className="font-mono text-[10.5px] font-bold text-cyan-300 text-right whitespace-nowrap">
                {spr === '∞' ? '∞' : `${spr}×`} · {shortPhase}
              </span>
            </div>
          )}

          {liveEquity?.outsLabel && (
            <div className="px-2 py-1.5 rounded-xl bg-indigo-500/15 border border-indigo-400/35 flex items-start gap-1.5 text-[10px] font-semibold text-indigo-200 leading-snug">
              <Sparkles size={11} className="text-indigo-300 shrink-0 mt-0.5" />
              <span>{liveEquity.outsLabel}</span>
            </div>
          )}

          {/* Phase 9: Live Board Texture Tags */}
          {boardTextures.length > 0 && (
            <div className="flex flex-wrap items-center gap-1">
              {boardTextures.map((tag) => (
                <span
                  key={tag.label}
                  className={`px-1.5 py-0.5 rounded border font-mono text-[8.5px] font-black tracking-wider ${tag.tone}`}
                >
                  {tag.label}
                </span>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-1.5">
            <div className="p-2 rounded-xl bg-white/[0.04] border border-white/[0.06] min-w-0">
              <div className="text-[9px] font-mono tracking-wider text-slate-400">MAX POT</div>
              <div className="font-mono text-xs font-bold text-white mt-0.5 flex items-center gap-1 truncate">
                <Trophy size={10} className="text-amber-300 shrink-0" />
                <span className="truncate">
                  {biggestPotWon >= 1_000_000
                    ? `$${(biggestPotWon / 1_000_000).toFixed(1)}M`
                    : biggestPotWon >= 10_000
                    ? `$${(biggestPotWon / 1_000).toFixed(1)}k`
                    : `$${biggestPotWon.toLocaleString()}`}
                </span>
              </div>
            </div>
            <div className="p-2 rounded-xl bg-white/[0.04] border border-white/[0.06] min-w-0">
              <div className="text-[9px] font-mono tracking-wider text-slate-400">BUSTED</div>
              <div className="font-mono text-xs font-bold text-white mt-0.5">
                {eliminatedCount}
              </div>
            </div>
          </div>

          {/* Phase 8: Live Side-Bet & Rail Predictions ($100 Arcade Stakes) */}
          <div className="p-2 rounded-xl bg-white/[0.03] border border-white/[0.08] flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-[9px] font-mono">
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPropMode('flop')}
                  className={`px-1.5 py-0.5 rounded font-bold cursor-pointer ${
                    propMode === 'flop'
                      ? 'bg-amber-400/20 text-amber-200'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Dices size={9} className="inline mr-0.5" />
                  FLOP
                </button>
                <button
                  type="button"
                  onClick={() => setPropMode('rail')}
                  className={`px-1.5 py-0.5 rounded font-bold cursor-pointer ${
                    propMode === 'rail'
                      ? 'bg-cyan-400/20 text-cyan-200'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  RAIL
                </button>
              </div>
              <span className="text-emerald-300 font-bold">{propHits} HITS</span>
            </div>

            {propMode === 'flop' ? (
              <>
                <div className="grid grid-cols-2 gap-1">
                  {(
                    [
                      { id: 'red', label: 'Red 7×' },
                      { id: 'pair', label: 'Pair 5×' },
                      { id: 'ace', label: 'Ace+ 4×' },
                      { id: 'mono', label: 'Mono 16×' },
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
              </>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-1">
                  {state.seats
                    .filter((s): s is NonNullable<typeof s> => Boolean(s && !s.eliminated && !s.folded))
                    .slice(0, 4)
                    .map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setRailPickId(railPickId === s.id ? null : s.id);
                          setRailResult(null);
                        }}
                        className={`py-1 px-1.5 rounded text-[9px] font-mono font-bold border truncate cursor-pointer transition ${
                          railPickId === s.id
                            ? 'bg-cyan-400/20 border-cyan-400 text-cyan-200'
                            : 'bg-black/40 border-white/10 text-slate-400 hover:text-white'
                        }`}
                      >
                        {s.name}
                      </button>
                    ))}
                </div>
                {railResult && (
                  <div className="text-[9.5px] font-mono text-center text-emerald-200">
                    {railResult}
                  </div>
                )}
              </>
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
