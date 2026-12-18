import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Calculator,
  Dices,
  Grid3X3,
  Palette,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import type { Card, Rank, Suit } from '@shared/types';
import { PlayingCard } from './PlayingCard';

export type FeltTheme = 'emerald' | 'sapphire' | 'crimson' | 'obsidian';
export type CardBackTheme = 'crimson' | 'midnight' | 'emerald';
export type LoungeTab = 'practice' | 'rankings' | 'matrix' | 'themes' | 'odds';

interface LoungeExplorerProps {
  feltTheme: FeltTheme;
  cardBackTheme: CardBackTheme;
  initialTab?: LoungeTab;
  onFeltThemeChange: (t: FeltTheme) => void;
  onCardBackThemeChange: (t: CardBackTheme) => void;
}

interface HandExample {
  name: string;
  odds: string;
  desc: string;
  cards: Card[];
}

function mk(rank: Rank, suit: Suit): Card {
  const r =
    rank === 14 ? 'A' : rank === 13 ? 'K' : rank === 12 ? 'Q' : rank === 11 ? 'J' : String(rank);
  return { rank, suit, id: `${r}${suit[0]}` };
}

const HAND_RANKINGS: HandExample[] = [
  {
    name: 'Royal Flush',
    odds: '0.0032%',
    desc: 'A-K-Q-J-10 all of the same suit. The highest possible hand.',
    cards: [mk(14, 'spades'), mk(13, 'spades'), mk(12, 'spades'), mk(11, 'spades'), mk(10, 'spades')],
  },
  {
    name: 'Straight Flush',
    odds: '0.0279%',
    desc: 'Five sequential cards of the same suit.',
    cards: [mk(9, 'hearts'), mk(8, 'hearts'), mk(7, 'hearts'), mk(6, 'hearts'), mk(5, 'hearts')],
  },
  {
    name: 'Four of a Kind',
    odds: '0.168%',
    desc: 'All four cards of the same rank plus one kicker.',
    cards: [mk(14, 'spades'), mk(14, 'hearts'), mk(14, 'diamonds'), mk(14, 'clubs'), mk(13, 'spades')],
  },
  {
    name: 'Full House',
    odds: '2.60%',
    desc: 'Three of a kind paired with a separate pair.',
    cards: [mk(13, 'spades'), mk(13, 'hearts'), mk(13, 'diamonds'), mk(10, 'clubs'), mk(10, 'spades')],
  },
  {
    name: 'Flush',
    odds: '3.03%',
    desc: 'Any five cards of the same suit, not in sequence.',
    cards: [mk(14, 'diamonds'), mk(11, 'diamonds'), mk(9, 'diamonds'), mk(6, 'diamonds'), mk(2, 'diamonds')],
  },
  {
    name: 'Straight',
    odds: '4.62%',
    desc: 'Five sequential cards of mixed suits (A-2-3-4-5 wheel counts).',
    cards: [mk(10, 'clubs'), mk(9, 'diamonds'), mk(8, 'hearts'), mk(7, 'spades'), mk(6, 'clubs')],
  },
  {
    name: 'Three of a Kind',
    odds: '4.83%',
    desc: 'Three cards of matching rank plus two kickers.',
    cards: [mk(12, 'spades'), mk(12, 'hearts'), mk(12, 'clubs'), mk(9, 'diamonds'), mk(4, 'spades')],
  },
  {
    name: 'Two Pair',
    odds: '23.5%',
    desc: 'Two different pairs plus the highest kicker.',
    cards: [mk(11, 'spades'), mk(11, 'hearts'), mk(8, 'diamonds'), mk(8, 'clubs'), mk(14, 'hearts')],
  },
  {
    name: 'One Pair',
    odds: '43.8%',
    desc: 'Two cards of the same rank plus three kickers.',
    cards: [mk(14, 'clubs'), mk(14, 'diamonds'), mk(12, 'spades'), mk(7, 'hearts'), mk(3, 'clubs')],
  },
  {
    name: 'High Card',
    odds: '17.4%',
    desc: 'When no hand is made, the highest card plays.',
    cards: [mk(14, 'spades'), mk(12, 'diamonds'), mk(9, 'clubs'), mk(6, 'hearts'), mk(2, 'spades')],
  },
];

const MATRIX_RANKS = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2'];
const PREMIUM_SET = new Set(['AA', 'KK', 'QQ', 'JJ', 'AKs', 'AKo', 'AQs']);
const STRONG_SET = new Set([
  'TT', '99', '88', 'AQo', 'AJs', 'ATs', 'KQs', 'KJs', 'QJs', 'JTs', 'KQo',
]);
const PLAYABLE_SET = new Set([
  '77', '66', '55', '44', '33', '22', 'AJo', 'ATo', 'A9s', 'A8s', 'A7s', 'A6s', 'A5s', 'A4s', 'A3s', 'A2s',
  'KTs', 'K9s', 'QTs', 'Q9s', 'J9s', 'T9s', '98s', '87s', '76s', '65s', '54s', 'KJo', 'QJo',
]);
const STEAL_SET = new Set([
  'KTo', 'QTo', 'JTo', 'A9o', 'A8o', 'K8s', 'K7s', 'K6s', 'K5s', 'Q8s', 'J8s', 'T8s', '97s', '86s', '75s',
]);

function getMatrixCellInfo(row: number, col: number): {
  label: string;
  tier: 'premium' | 'strong' | 'playable' | 'steal' | 'fold';
  advice: string;
  equity: string;
} {
  const r1 = MATRIX_RANKS[row];
  const r2 = MATRIX_RANKS[col];
  const isPair = row === col;
  const isSuited = col > row;
  const label = isPair ? `${r1}${r2}` : isSuited ? `${r1}${r2}s` : `${r2}${r1}o`;

  if (PREMIUM_SET.has(label)) {
    return {
      label,
      tier: 'premium',
      advice: 'Raise / 3-Bet for value from any position (UTG to Button).',
      equity: '66%–85%',
    };
  }
  if (STRONG_SET.has(label)) {
    return {
      label,
      tier: 'strong',
      advice: 'Open-raise standard from early/middle seat; call 3-bets in position.',
      equity: '57%–65%',
    };
  }
  if (PLAYABLE_SET.has(label)) {
    return {
      label,
      tier: 'playable',
      advice: 'Strong implied-odds hand. Open from Middle, Cutoff, or Button.',
      equity: '49%–56%',
    };
  }
  if (STEAL_SET.has(label)) {
    return {
      label,
      tier: 'steal',
      advice: 'Steal blinds from Cutoff / Button when folded to you.',
      equity: '44%–50%',
    };
  }
  return {
    label,
    tier: 'fold',
    advice: 'Disciplined fold pre-flop in most 6-max configurations.',
    equity: '32%–43%',
  };
}

const SUITS: Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];
const RANKS: Rank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

function dealPracticeCards(): { hole: Card[]; board: Card[] } {
  const deck: Card[] = [];
  for (const s of SUITS) {
    for (const r of RANKS) {
      deck.push(mk(r, s));
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return {
    hole: [deck[0], deck[1]],
    board: [deck[2], deck[3], deck[4], deck[5], deck[6]],
  };
}

function quickEvaluatePractice(cards: Card[]): { made: string; draw?: string } {
  const counts = new Map<number, number>();
  const suitCounts = new Map<Suit, number>();
  for (const c of cards) {
    counts.set(c.rank, (counts.get(c.rank) || 0) + 1);
    suitCounts.set(c.suit, (suitCounts.get(c.suit) || 0) + 1);
  }
  const freqs = Array.from(counts.values()).sort((a, b) => b - a);
  const maxSuit = Math.max(...Array.from(suitCounts.values()));
  const draw = cards.length < 7 && maxSuit === 4 ? 'Flush Draw (9 outs · ~35%)' : undefined;

  if (freqs[0] === 4) return { made: 'Four of a Kind!', draw };
  if (freqs[0] === 3 && freqs[1] >= 2) return { made: 'Full House!', draw };
  if (maxSuit >= 5) return { made: 'Flush!' };
  if (freqs[0] === 3) return { made: 'Three of a Kind', draw };
  if (freqs[0] === 2 && freqs[1] === 2) return { made: 'Two Pair', draw };
  if (freqs[0] === 2) return { made: 'One Pair', draw };
  const high = Math.max(...cards.map((c) => c.rank));
  const label =
    high === 14 ? 'Ace' : high === 13 ? 'King' : high === 12 ? 'Queen' : high === 11 ? 'Jack' : String(high);
  return { made: `${label} High`, draw };
}

export const LoungeExplorer: React.FC<LoungeExplorerProps> = ({
  feltTheme,
  cardBackTheme,
  initialTab = 'practice',
  onFeltThemeChange,
  onCardBackThemeChange,
}) => {
  const [subTab, setSubTab] = useState<LoungeTab>(initialTab);

  useEffect(() => {
    setSubTab(initialTab);
  }, [initialTab]);
  const [selectedHandIdx, setSelectedHandIdx] = useState(0);
  const [selectedMatrixCell, setSelectedMatrixCell] = useState(() => getMatrixCellInfo(0, 0));
  const [practice, setPractice] = useState(() => dealPracticeCards());
  const [revealedBoard, setRevealedBoard] = useState(3);
  const [handsDealt, setHandsDealt] = useState(1);
  const [outs, setOuts] = useState(9);

  const selectedHand = HAND_RANKINGS[selectedHandIdx];
  const visiblePracticeCards = [...practice.hole, ...practice.board.slice(0, revealedBoard)];
  const evaluation = quickEvaluatePractice(visiblePracticeCards);

  const handleDealNewPractice = () => {
    setPractice(dealPracticeCards());
    setRevealedBoard(3);
    setHandsDealt((n) => n + 1);
  };

  const flopToRiverPct = Math.min(99, Math.round((1 - ((47 - outs) / 47) * ((46 - outs) / 46)) * 100));
  const turnToRiverPct = Math.min(99, Math.round((outs / 46) * 100));

  return (
    <section className="p-5 sm:p-6 rounded-3xl bg-white/[0.035] border border-white/[0.09] backdrop-blur-2xl flex flex-col gap-5 shadow-[0_20px_60px_rgba(0,0,0,0.55)]">
      <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
        <div className="flex gap-2 flex-wrap">
          {[
            { id: 'practice' as const, label: 'Warm-Up Simulator', icon: <Dices size={14} /> },
            { id: 'matrix' as const, label: '13×13 Hand Matrix', icon: <Grid3X3 size={14} /> },
            { id: 'rankings' as const, label: 'Hand Rankings', icon: <BookOpen size={14} /> },
            { id: 'odds' as const, label: 'Odds & Strategy', icon: <Calculator size={14} /> },
            { id: 'themes' as const, label: 'Quick Studio', icon: <Palette size={14} /> },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                subTab === tab.id
                  ? 'bg-cyan-400/15 border-cyan-400/50 text-cyan-200 shadow-[0_0_16px_rgba(34,211,238,0.14)]'
                  : 'bg-white/[0.03] border-transparent text-slate-400 hover:text-white hover:bg-white/[0.07]'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {subTab === 'practice' && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <span className="font-mono text-[10px] font-bold tracking-[0.16em] text-cyan-300 uppercase">
                Practice Hand #{handsDealt} · Live Telemetry
              </span>
              <div className="flex items-center gap-3 flex-wrap mt-1">
                <span
                  className="text-xl font-bold text-white"
                  style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                >
                  {evaluation.made}
                </span>
                {evaluation.draw && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-400/15 border border-cyan-400/40 text-cyan-200">
                    <Sparkles size={12} /> {evaluation.draw}
                  </span>
                )}
              </div>
            </div>
            <div className="flex gap-2">
              {revealedBoard < 5 && (
                <button
                  type="button"
                  onClick={() => setRevealedBoard((v) => Math.min(5, v + 1))}
                  className="h-9 px-3.5 rounded-full bg-white/[0.08] hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition cursor-pointer"
                >
                  Deal {revealedBoard === 3 ? 'Turn' : 'River'}
                </button>
              )}
              <button
                type="button"
                onClick={handleDealNewPractice}
                className="h-9 px-4 rounded-full bg-gradient-to-r from-cyan-400 to-sky-300 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw size={13} />
                <span>Deal New Hand</span>
              </button>
            </div>
          </div>

          <div className={`practice-table-strip practice-table-strip--lg theme-felt--${feltTheme}`}>
            <div className="flex flex-col items-center gap-2.5">
              <span className="font-mono text-[10px] font-bold tracking-[0.16em] text-cyan-200/80 uppercase">
                Your Hole Cards
              </span>
              <div className="flex gap-2.5">
                {practice.hole.map((c, i) => (
                  <PlayingCard key={`h-${handsDealt}-${c.id}`} card={c} size="md" dealDelayMs={i * 70} />
                ))}
              </div>
            </div>
            <div className="hidden md:block w-px h-24 bg-white/15" />
            <div className="flex flex-col items-center gap-2.5">
              <span className="font-mono text-[10px] font-bold tracking-[0.16em] text-cyan-200/80 uppercase">
                Community Board ({revealedBoard === 3 ? 'Flop' : revealedBoard === 4 ? 'Turn' : 'River'})
              </span>
              <div className="flex gap-2.5 flex-wrap justify-center">
                {practice.board.map((c, i) => (
                  <PlayingCard
                    key={`b-${handsDealt}-${c.id}-${i < revealedBoard}`}
                    card={i < revealedBoard ? c : null}
                    size="md"
                    dealDelayMs={i * 60}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'matrix' && (
        <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-5 items-start">
          <div className="grid grid-cols-13 gap-1 p-2.5 rounded-2xl bg-black/45 border border-white/10">
            {MATRIX_RANKS.map((_, r) =>
              MATRIX_RANKS.map((__, c) => {
                const cell = getMatrixCellInfo(r, c);
                const isSelected = selectedMatrixCell.label === cell.label;
                const tierCls =
                  cell.tier === 'premium'
                    ? 'bg-cyan-400/30 border-cyan-300/60 text-white'
                    : cell.tier === 'strong'
                    ? 'bg-emerald-500/25 border-emerald-400/45 text-emerald-100'
                    : cell.tier === 'playable'
                    ? 'bg-indigo-500/20 border-indigo-400/35 text-indigo-100'
                    : cell.tier === 'steal'
                    ? 'bg-amber-500/15 border-amber-400/30 text-amber-200'
                    : 'bg-white/[0.03] border-white/[0.05] text-slate-500';
                return (
                  <button
                    key={cell.label}
                    type="button"
                    onClick={() => setSelectedMatrixCell(cell)}
                    onMouseEnter={() => setSelectedMatrixCell(cell)}
                    className={`aspect-square rounded-md border font-mono text-[10px] font-bold flex items-center justify-center transition cursor-pointer ${tierCls} ${
                      isSelected ? 'ring-2 ring-white scale-110 z-10' : 'hover:scale-105'
                    }`}
                  >
                    {cell.label}
                  </button>
                );
              })
            )}
          </div>

          <div className="p-5 rounded-2xl bg-white/[0.04] border border-white/10 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="font-mono text-[10px] text-cyan-300 uppercase tracking-widest">
                  Selected Combo
                </span>
                <h3
                  className="text-3xl font-bold text-white mt-0.5 font-mono"
                >
                  {selectedMatrixCell.label}
                </h3>
              </div>
              <span className="px-3 py-1 rounded-full font-mono text-xs font-bold uppercase bg-cyan-400/15 border border-cyan-400/40 text-cyan-200">
                {selectedMatrixCell.tier}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-black/40 border border-white/[0.07]">
              <div className="font-mono text-[10px] text-slate-400 uppercase">
                Pre-Flop Equity vs Random Hand
              </div>
              <div className="font-mono text-xl font-bold text-emerald-300 mt-0.5">
                {selectedMatrixCell.equity}
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              {selectedMatrixCell.advice}
            </p>

            <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10 text-[10px] font-mono">
              <span className="px-2 py-0.5 rounded bg-cyan-400/25 text-cyan-200">Premium</span>
              <span className="px-2 py-0.5 rounded bg-emerald-500/25 text-emerald-200">Strong</span>
              <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-200">Playable</span>
              <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-200">Steal</span>
              <span className="px-2 py-0.5 rounded bg-white/[0.04] text-slate-500">Fold</span>
            </div>
          </div>
        </div>
      )}

      {subTab === 'rankings' && (
        <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-4">
          <div className="grid grid-cols-2 lg:grid-cols-1 gap-1.5">
            {HAND_RANKINGS.map((h, idx) => (
              <button
                key={h.name}
                type="button"
                onClick={() => setSelectedHandIdx(idx)}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-left border transition cursor-pointer ${
                  selectedHandIdx === idx
                    ? 'bg-cyan-400/15 border-cyan-400/55 text-cyan-200'
                    : 'bg-white/[0.03] border-white/[0.07] text-slate-300 hover:border-white/25'
                }`}
              >
                <span className="font-mono text-[10px] text-slate-500">#{idx + 1}</span>
                <span>{h.name}</span>
              </button>
            ))}
          </div>

          <div className="p-6 rounded-2xl bg-gradient-to-br from-cyan-950/35 to-black/60 border border-white/10 flex flex-col justify-between gap-5">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <h3
                  className="text-xl font-bold text-white"
                  style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                >
                  {selectedHand.name}
                </h3>
                <p className="text-xs text-slate-300 mt-1">{selectedHand.desc}</p>
              </div>
              <span className="font-mono text-xs px-3 py-1 rounded-full bg-black/50 border border-cyan-400/35 text-cyan-300">
                7-Card Odds: {selectedHand.odds}
              </span>
            </div>
            <div className="flex items-center justify-center gap-2.5 flex-wrap">
              {selectedHand.cards.map((card, i) => (
                <PlayingCard
                  key={`${selectedHand.name}-${card.id}`}
                  card={card}
                  size="md"
                  dealDelayMs={i * 55}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === 'themes' && (
        <div className="grid grid-cols-1 md:grid-cols-[1.2fr_1fr] gap-5">
          <div className="flex flex-col gap-4">
            <div>
              <span className="block font-mono text-[10px] font-bold tracking-[0.16em] text-cyan-300 uppercase mb-2">
                Baize Felt Color
              </span>
              <div className="flex gap-2 flex-wrap">
                {(
                  [
                    { id: 'emerald', name: 'Quantum Emerald', color: '#11583a' },
                    { id: 'sapphire', name: 'Cyber Sapphire', color: '#133e6e' },
                    { id: 'crimson', name: 'VIP Burgundy', color: '#6b1526' },
                    { id: 'obsidian', name: 'Stealth Obsidian', color: '#1e2430' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onFeltThemeChange(t.id)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                      feltTheme === t.id
                        ? 'bg-cyan-400/15 border-cyan-400/60 text-cyan-200'
                        : 'bg-white/[0.04] border-white/10 text-slate-300'
                    }`}
                  >
                    <span className="w-4 h-4 rounded-full border border-white/50" style={{ background: t.color }} />
                    <span>{t.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block font-mono text-[10px] font-bold tracking-[0.16em] text-cyan-300 uppercase mb-2">
                Deck Card Back
              </span>
              <div className="flex gap-2 flex-wrap">
                {(
                  [
                    { id: 'crimson', name: 'Royal Crimson', color: '#8b1425' },
                    { id: 'midnight', name: 'Cyber Carbon', color: '#151b28' },
                    { id: 'emerald', name: 'Emerald Matrix', color: '#0f4c32' },
                  ] as const
                ).map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => onCardBackThemeChange(b.id)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                      cardBackTheme === b.id
                        ? 'bg-cyan-400/15 border-cyan-400/60 text-cyan-200'
                        : 'bg-white/[0.04] border-white/10 text-slate-300'
                    }`}
                  >
                    <span className="w-4 h-4 rounded-full border border-white/50" style={{ background: b.color }} />
                    <span>{b.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className={`theme-live-preview theme-felt--${feltTheme}`}>
            <span className="relative z-10 px-3 py-1 rounded-full bg-black/45 border border-cyan-400/35 font-mono text-[10px] font-bold tracking-[0.16em] text-cyan-200 uppercase">
              Live Table Preview
            </span>
            <div className="relative z-10 flex items-center justify-center gap-3">
              <PlayingCard card={null} size="sm" />
              <PlayingCard card={mk(14, 'spades')} size="sm" />
              <PlayingCard card={mk(13, 'hearts')} size="sm" />
            </div>
          </div>
        </div>
      )}

      {subTab === 'odds' && (
        <div className="flex flex-col gap-4">
          <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <span className="font-mono text-[10px] font-bold tracking-[0.16em] text-cyan-300 uppercase">
                  Interactive Outs Calculator
                </span>
                <div
                  className="text-xl font-bold text-white mt-0.5"
                  style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                >
                  {outs} Outs Remaining
                </div>
              </div>
              <div className="flex gap-1.5 flex-wrap">
                {[
                  { label: 'Gutshot (4)', v: 4 },
                  { label: 'OESD (8)', v: 8 },
                  { label: 'Flush Draw (9)', v: 9 },
                  { label: 'Combo (15)', v: 15 },
                ].map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => setOuts(p.v)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                      outs === p.v
                        ? 'bg-cyan-400/20 border-cyan-400/60 text-cyan-200'
                        : 'bg-white/[0.04] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <input
              type="range"
              className="w-full accent-cyan-400 cursor-pointer"
              min={1}
              max={20}
              value={outs}
              onChange={(e) => setOuts(Number(e.target.value))}
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-black/40 border border-white/[0.08]">
                <div className="font-mono text-[10px] text-slate-400 uppercase">
                  Flop → River (2 Cards)
                </div>
                <div className="font-mono text-xl font-bold text-cyan-300 mt-1">
                  {flopToRiverPct}%
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-black/40 border border-white/[0.08]">
                <div className="font-mono text-[10px] text-slate-400 uppercase">
                  Turn → River (1 Card)
                </div>
                <div className="font-mono text-xl font-bold text-white mt-1">
                  {turnToRiverPct}%
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-black/40 border border-white/[0.08]">
                <div className="font-mono text-[10px] text-slate-400 uppercase">
                  Rule of 4 / 2
                </div>
                <div className="font-mono text-xl font-bold text-emerald-300 mt-1">
                  ~{Math.min(99, outs * 4)}% / ~{outs * 2}%
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.08]">
              <span className="font-mono text-[10px] font-bold text-amber-300 uppercase">
                Tier 1 · Premium
              </span>
              <p className="text-xs text-slate-300 mt-1.5">
                AA, KK, QQ, JJ, AKs — Raise &amp; 3-bet for value from any seat.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.08]">
              <span className="font-mono text-[10px] font-bold text-emerald-300 uppercase">
                Tier 2 · Strong
              </span>
              <p className="text-xs text-slate-300 mt-1.5">
                TT, 99, AQs, AJs, KQs, AKo — Open-raise strong, leverage position.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.08]">
              <span className="font-mono text-[10px] font-bold text-cyan-300 uppercase">
                Tier 3 · Speculative
              </span>
              <p className="text-xs text-slate-300 mt-1.5">
                88–22, JTs, T9s, 98s — High implied odds on Button &amp; Cutoff.
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
