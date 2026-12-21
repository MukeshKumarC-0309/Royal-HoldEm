import React, { useMemo, useState } from 'react';
import { Brain, Cpu, Layers, Sparkles, Target } from 'lucide-react';
import type { Card, Rank, Suit } from '@shared/types';
import { soundEngine } from '../utils/soundEngine';
import { PlayingCard } from './PlayingCard';

const RANKS_DESC = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2'] as const;
const RANK_VAL: Record<string, Rank> = {
  A: 14,
  K: 13,
  Q: 12,
  J: 11,
  T: 10,
  '9': 9,
  '8': 8,
  '7': 7,
  '6': 6,
  '5': 5,
  '4': 4,
  '3': 3,
  '2': 2,
};

const mk = (rank: Rank, suit: Suit): Card => ({
  rank,
  suit,
  id: `${rank === 14 ? 'A' : rank === 13 ? 'K' : rank === 12 ? 'Q' : rank === 11 ? 'J' : rank}${suit[0]}`,
});

interface CuratedTexture {
  id: string;
  label: string;
  tag: string;
  cards: Card[];
}

const CURATED_TEXTURES: CuratedTexture[] = [
  {
    id: 'dry-k',
    label: 'K♠ 7♦ 2♣ Dry Rainbow',
    tag: 'DRY',
    cards: [mk(13, 'spades'), mk(7, 'diamonds'), mk(2, 'clubs')],
  },
  {
    id: 'mono-a',
    label: 'A♠ J♠ 6♠ Monotone',
    tag: 'MONO',
    cards: [mk(14, 'spades'), mk(11, 'spades'), mk(6, 'spades')],
  },
  {
    id: 'wet-broad',
    label: 'Q♥ J♥ 9♦ Wet Broadway',
    tag: 'WET',
    cards: [mk(12, 'hearts'), mk(11, 'hearts'), mk(9, 'diamonds')],
  },
  {
    id: 'paired-low',
    label: '8♣ 8♦ 4♠ Paired Low',
    tag: 'PAIRED',
    cards: [mk(8, 'clubs'), mk(8, 'diamonds'), mk(4, 'spades')],
  },
  {
    id: 'low-conn',
    label: '7♥ 6♣ 5♥ Low Connected',
    tag: 'COORD',
    cards: [mk(7, 'hearts'), mk(6, 'clubs'), mk(5, 'hearts')],
  },
  {
    id: 'ace-wheel',
    label: 'A♦ 5♣ 3♦ Ace-Wheel',
    tag: 'A-HIGH',
    cards: [mk(14, 'diamonds'), mk(5, 'clubs'), mk(3, 'diamonds')],
  },
];

type MatchupId = 'btn_bb' | 'co_btn_3bp' | 'utg_bb' | 'sb_bb';

const MATCHUPS: { id: MatchupId; label: string; heroAdvBias: number; nutBias: number }[] = [
  { id: 'btn_bb', label: 'BTN Open vs BB Call (SRP)', heroAdvBias: 8, nutBias: 6 },
  { id: 'co_btn_3bp', label: 'BTN 3-Bet vs CO Call (3BP)', heroAdvBias: 14, nutBias: 12 },
  { id: 'utg_bb', label: 'UTG Open vs BB Call (Tight)', heroAdvBias: 16, nutBias: 15 },
  { id: 'sb_bb', label: 'SB Open vs BB Call (Wide)', heroAdvBias: 3, nutBias: 2 },
];

type GtoCellAction = 'bet_big' | 'bet_small' | 'mixed' | 'check';

export const BoardSolverLab: React.FC = () => {
  const [selectedTextureId, setSelectedTextureId] = useState<string>(CURATED_TEXTURES[0].id);
  const [board, setBoard] = useState<Card[]>(CURATED_TEXTURES[0].cards);
  const [matchup, setMatchup] = useState<MatchupId>('btn_bb');
  const [selectedCell, setSelectedCell] = useState<string>('AKs');

  const analysis = useMemo(() => {
    const ranks = board.map((c) => c.rank).sort((a, b) => b - a);
    const suits = board.map((c) => c.suit);
    const suitCounts = new Map<Suit, number>();
    for (const s of suits) suitCounts.set(s, (suitCounts.get(s) ?? 0) + 1);
    const maxSuit = Math.max(...suitCounts.values());

    const rankCounts = new Map<number, number>();
    for (const r of ranks) rankCounts.set(r, (rankCounts.get(r) ?? 0) + 1);
    const isPaired = Math.max(...rankCounts.values()) >= 2;
    const isMonotone = maxSuit >= 3;
    const isTwoTone = maxSuit === 2;

    // Straight connectedness
    const uniq = Array.from(new Set(ranks)).sort((a, b) => b - a);
    let closeGaps = 0;
    for (let i = 0; i < uniq.length - 1; i++) {
      if (uniq[i] - uniq[i + 1] <= 2) closeGaps++;
    }
    const highCard = ranks[0] ?? 10;
    const broadwayCount = ranks.filter((r) => r >= 10).length;

    const wetness = Math.min(
      100,
      Math.max(
        8,
        (isMonotone ? 44 : isTwoTone ? 22 : 5) +
          closeGaps * 24 +
          (isPaired ? -16 : 6) +
          (broadwayCount >= 2 ? 12 : 0)
      )
    );

    const m = MATCHUPS.find((x) => x.id === matchup) ?? MATCHUPS[0];
    const highCardBonus = highCard >= 13 ? 11 : highCard >= 11 ? 5 : -8;
    const lowConnPenalty = highCard <= 8 && closeGaps >= 2 ? -14 : 0;

    const rangeAdv = Math.max(
      34,
      Math.min(72, Math.round(50 + m.heroAdvBias + highCardBonus + lowConnPenalty - (isMonotone ? 4 : 0)))
    );
    const nutAdv = Math.max(
      30,
      Math.min(78, Math.round(50 + m.nutBias + (highCard >= 13 ? 10 : -6) + (isPaired ? 6 : 0) + lowConnPenalty))
    );

    const cbetFreq = Math.max(
      24,
      Math.min(
        88,
        Math.round(
          rangeAdv * 1.15 -
            (wetness > 65 ? 18 : wetness < 30 ? -12 : 0) -
            (isMonotone ? 14 : 0)
        )
      )
    );

    let sizingStrategy = '33% Pot Range C-Bet';
    let explanation =
      'Dry high-card texture strongly favors the preflop aggressor. Fire a high-frequency small 33% pot bet with most of your range to deny equity cheaply.';
    if (isMonotone) {
      sizingStrategy = '25%–33% Small / High Check';
      explanation =
        'Monotone boards equalize nut flushes across both ranges. Use small 25%–33% bets with flush blockers & strong made hands while checking medium pairs.';
    } else if (wetness >= 65) {
      sizingStrategy = '66%–75% Polarized Bet';
      explanation =
        'Highly dynamic, draw-heavy texture demands polarized larger sizing (66%–75% pot) to charge draws and protect top pairs while checking back weak bluff-catchers.';
    } else if (rangeAdv < 48) {
      sizingStrategy = 'Check-Heavy / Delayed C-Bet';
      explanation =
        'Low connected boards heavily hit the Big Blind defending range (two pairs, straights, sets). Check back frequently IP and protect your checking range.';
    } else if (isPaired) {
      sizingStrategy = '33% Pot Frequent Stab';
      explanation =
        'Paired boards make it hard for Villain to connect. Attack with a 33% pot sizing across overcards, pocket pairs, and backdoor draws.';
    }

    return {
      wetness,
      rangeAdv,
      nutAdv,
      cbetFreq,
      sizingStrategy,
      explanation,
      isMonotone,
      isPaired,
      highCard,
      boardRanks: new Set(ranks),
    };
  }, [board, matchup]);

  const matrixStrategy = useMemo(() => {
    const map: Record<
      string,
      { action: GtoCellAction; betBigPct: number; betSmallPct: number; checkPct: number; note: string }
    > = {};

    for (let r = 0; r < 13; r++) {
      for (let c = 0; c < 13; c++) {
        const r1 = RANKS_DESC[r];
        const r2 = RANKS_DESC[c];
        const isPair = r === c;
        const isSuited = c > r;
        const label = isPair ? `${r1}${r2}` : isSuited ? `${r1}${r2}s` : `${r2}${r1}o`;
        const v1 = RANK_VAL[isSuited || isPair ? r1 : r2];
        const v2 = RANK_VAL[isSuited || isPair ? r2 : r1];

        const hitsTop = v1 === analysis.highCard || v2 === analysis.highCard;
        const hitsBoard = analysis.boardRanks.has(v1) || analysis.boardRanks.has(v2);
        const isSet = isPair && analysis.boardRanks.has(v1);
        const isOverpair = isPair && v1 > analysis.highCard;
        const isPremiumDraw = isSuited && Math.abs(v1 - v2) <= 2 && v1 >= 8;

        let betBigPct = 10;
        let betSmallPct = 35;
        let checkPct = 55;
        let note = 'Check back / mix frequency to protect checking range.';

        if (isSet || isOverpair) {
          betBigPct = analysis.wetness >= 55 ? 78 : 35;
          betSmallPct = analysis.wetness >= 55 ? 17 : 60;
          checkPct = 5;
          note = isSet
            ? 'Monster Set — fast-play for value & build pot for stacks.'
            : 'Overpair — clear value bet; size up on wet textures.';
        } else if (hitsTop && Math.max(v1, v2) >= 11) {
          betBigPct = analysis.wetness >= 55 ? 65 : 25;
          betSmallPct = analysis.wetness >= 55 ? 25 : 68;
          checkPct = 10;
          note = 'Top Pair Good Kicker — high-EV value C-bet across streets.';
        } else if (hitsBoard) {
          betBigPct = 12;
          betSmallPct = analysis.cbetFreq >= 65 ? 56 : 26;
          checkPct = 100 - betBigPct - betSmallPct;
          note = 'Middle/Bottom Pair — mix small C-bet & pot-control check.';
        } else if (isPremiumDraw) {
          betBigPct = analysis.wetness >= 55 ? 58 : 22;
          betSmallPct = 30;
          checkPct = 100 - betBigPct - betSmallPct;
          note = 'High-equity backdoor / combo draw — ideal GTO semi-bluff candidate.';
        } else if (v1 >= 13 && v2 >= 10) {
          betBigPct = 15;
          betSmallPct = Math.min(72, analysis.cbetFreq);
          checkPct = Math.max(10, 100 - betBigPct - betSmallPct);
          note = 'Two overcards + blockers — profitable small C-bet with equity.';
        } else if (isPair) {
          betBigPct = 5;
          betSmallPct = analysis.isPaired ? 62 : 20;
          checkPct = 100 - betBigPct - betSmallPct;
          note = 'Underpair bluff-catcher — mostly check to realize showdown equity.';
        } else {
          betBigPct = 8;
          betSmallPct = Math.max(12, Math.round(analysis.cbetFreq * 0.45));
          checkPct = 100 - betBigPct - betSmallPct;
          note = 'Air / Low equity — give up frequently unless blocking Villain continues.';
        }

        const action: GtoCellAction =
          betBigPct >= 50
            ? 'bet_big'
            : betSmallPct >= 48
            ? 'bet_small'
            : checkPct >= 55
            ? 'check'
            : 'mixed';

        map[label] = { action, betBigPct, betSmallPct, checkPct, note };
      }
    }
    return map;
  }, [analysis]);

  const activeCellInfo = matrixStrategy[selectedCell] ?? matrixStrategy['AKs'];

  return (
    <div className="flex flex-col gap-5">
      {/* Header + Board Preset Strip */}
      <div className="p-5 rounded-2xl bg-[#080c16]/90 border border-cyan-400/25 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[10.5px] font-mono uppercase tracking-[0.2em] text-cyan-300 font-bold inline-flex items-center gap-1.5">
              <Cpu size={12} /> Interactive Post-Flop GTO Texture &amp; Strategy Engine
            </span>
            <h3
              className="text-xl font-bold text-white mt-0.5"
              style={{ fontFamily: "'Space Grotesk', sans-serif" }}
            >
              Post-Flop Range &amp; Board Texture Solver Lab
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {MATCHUPS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  soundEngine.play('click');
                  setMatchup(m.id);
                }}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                  matchup === m.id
                    ? 'bg-cyan-400/20 border-cyan-400 text-cyan-100'
                    : 'bg-black/45 border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Curated Board Selector + Visual Cards */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-white/10">
          <div className="flex items-center gap-2.5 min-h-[82px] shrink-0">
            {board.map((c) => (
              <div key={c.id} className="shrink-0">
                <PlayingCard card={c} size="sm" />
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5 flex-1 justify-end">
            {CURATED_TEXTURES.map((tex) => {
              const active = selectedTextureId === tex.id;
              return (
                <button
                  key={tex.id}
                  type="button"
                  onClick={() => {
                    soundEngine.play('deal');
                    setSelectedTextureId(tex.id);
                    setBoard(tex.cards);
                  }}
                  className={`px-2 py-1 rounded-xl border text-[11px] font-mono whitespace-nowrap transition cursor-pointer ${
                    active
                      ? 'bg-amber-400/20 border-amber-400 text-amber-200 font-bold'
                      : 'bg-white/[0.03] border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  {tex.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Solver Telemetry + 13x13 Post-Flop GTO Strategy Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] gap-5">
        {/* 13x13 GTO Action Matrix */}
        <div className="p-4 rounded-2xl bg-[#080c16]/90 border border-white/12 flex flex-col gap-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs font-mono uppercase tracking-wider text-cyan-300 font-bold flex items-center gap-1.5">
              <Layers size={13} /> 13×13 Hero Flop C-Bet Strategy Matrix
            </span>
            <div className="flex items-center gap-2 text-[10px] font-mono">
              <span className="inline-flex items-center gap-1 text-rose-300">
                <span className="w-2.5 h-2.5 rounded-sm bg-rose-500/75" /> Bet 75%
              </span>
              <span className="inline-flex items-center gap-1 text-cyan-300">
                <span className="w-2.5 h-2.5 rounded-sm bg-cyan-500/70" /> Bet 33%
              </span>
              <span className="inline-flex items-center gap-1 text-amber-300">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-500/60" /> Mix
              </span>
              <span className="inline-flex items-center gap-1 text-slate-400">
                <span className="w-2.5 h-2.5 rounded-sm bg-slate-700" /> Check
              </span>
            </div>
          </div>

          <div className="grid grid-cols-[repeat(13,minmax(0,1fr))] gap-0.5">
            {RANKS_DESC.map((r1, rIdx) =>
              RANKS_DESC.map((r2, cIdx) => {
                const label =
                  rIdx === cIdx
                    ? `${r1}${r2}`
                    : cIdx > rIdx
                    ? `${r1}${r2}s`
                    : `${r2}${r1}o`;
                const cell = matrixStrategy[label];
                const isSel = selectedCell === label;
                const bg =
                  cell?.action === 'bet_big'
                    ? 'bg-rose-500/70 text-white'
                    : cell?.action === 'bet_small'
                    ? 'bg-cyan-500/60 text-white'
                    : cell?.action === 'mixed'
                    ? 'bg-amber-500/50 text-amber-50'
                    : 'bg-slate-800/80 text-slate-400';
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setSelectedCell(label)}
                    onMouseEnter={() => setSelectedCell(label)}
                    className={`h-7 rounded text-[9px] font-mono font-bold transition cursor-pointer ${bg} ${
                      isSel ? 'ring-2 ring-white scale-105 z-10' : 'hover:brightness-115'
                    }`}
                  >
                    {label}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Telemetry Metrics & Hand Breakdown */}
        <div className="flex flex-col gap-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-2xl bg-[#080c16]/90 border border-white/12">
              <div className="text-[10px] font-mono text-slate-400 uppercase">
                Range Advantage
              </div>
              <div className="text-2xl font-mono font-black text-cyan-300 mt-1">
                {analysis.rangeAdv}%
              </div>
              <div className="h-1.5 rounded-full bg-white/10 mt-2 overflow-hidden">
                <div
                  className="h-full bg-cyan-400 rounded-full"
                  style={{ width: `${analysis.rangeAdv}%` }}
                />
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#080c16]/90 border border-white/12">
              <div className="text-[10px] font-mono text-slate-400 uppercase">
                Nut Advantage
              </div>
              <div className="text-2xl font-mono font-black text-amber-300 mt-1">
                {analysis.nutAdv}%
              </div>
              <div className="h-1.5 rounded-full bg-white/10 mt-2 overflow-hidden">
                <div
                  className="h-full bg-amber-400 rounded-full"
                  style={{ width: `${analysis.nutAdv}%` }}
                />
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#080c16]/90 border border-white/12">
              <div className="text-[10px] font-mono text-slate-400 uppercase">
                Board Wetness
              </div>
              <div className="text-2xl font-mono font-black text-rose-300 mt-1">
                {analysis.wetness}/100
              </div>
              <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                {analysis.wetness >= 65 ? 'Dynamic / Draw Heavy' : analysis.wetness <= 30 ? 'Static / Dry' : 'Medium Texture'}
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#080c16]/90 border border-white/12">
              <div className="text-[10px] font-mono text-slate-400 uppercase">
                Optimal C-Bet Freq
              </div>
              <div className="text-2xl font-mono font-black text-emerald-300 mt-1">
                {analysis.cbetFreq}%
              </div>
              <div className="text-[10px] font-mono text-emerald-200/80 mt-0.5 truncate">
                {analysis.sizingStrategy}
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-cyan-400/10 border border-cyan-400/30 flex flex-col gap-1.5">
            <div className="text-xs font-bold text-cyan-200 flex items-center gap-1.5">
              <Brain size={14} /> Macro GTO Gameplan — {analysis.sizingStrategy}
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">{analysis.explanation}</p>
          </div>

          {/* Selected Hand Cell Breakdown */}
          {activeCellInfo && (
            <div className="p-4 rounded-2xl bg-[#080c16]/90 border border-white/12 flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-white flex items-center gap-1.5">
                  <Target size={13} className="text-amber-300" /> Hand Inspector: {selectedCell}
                </span>
                <span className="px-2 py-0.5 rounded bg-white/10 font-mono text-[10px] font-bold text-cyan-200 uppercase">
                  {activeCellInfo.action.replace('_', ' ')}
                </span>
              </div>
              <div className="h-3 rounded-full overflow-hidden flex bg-slate-800">
                <div
                  className="bg-rose-500 h-full"
                  style={{ width: `${activeCellInfo.betBigPct}%` }}
                  title={`Bet 75%: ${activeCellInfo.betBigPct}%`}
                />
                <div
                  className="bg-cyan-400 h-full"
                  style={{ width: `${activeCellInfo.betSmallPct}%` }}
                  title={`Bet 33%: ${activeCellInfo.betSmallPct}%`}
                />
                <div
                  className="bg-slate-600 h-full"
                  style={{ width: `${activeCellInfo.checkPct}%` }}
                  title={`Check: ${activeCellInfo.checkPct}%`}
                />
              </div>
              <div className="grid grid-cols-3 gap-2 font-mono text-[10.5px] text-center">
                <div className="text-rose-300">Bet 75%: {activeCellInfo.betBigPct}%</div>
                <div className="text-cyan-300">Bet 33%: {activeCellInfo.betSmallPct}%</div>
                <div className="text-slate-300">Check: {activeCellInfo.checkPct}%</div>
              </div>
              <p className="text-xs text-slate-300 flex items-start gap-1.5 pt-1 border-t border-white/10">
                <Sparkles size={12} className="text-amber-300 shrink-0 mt-0.5" />
                <span>{activeCellInfo.note}</span>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
