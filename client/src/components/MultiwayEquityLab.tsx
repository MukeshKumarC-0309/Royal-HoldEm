import React, { useMemo, useState } from 'react';
import { Calculator, Play, RefreshCw, Sparkles, Users } from 'lucide-react';
import type { Card, Rank, Suit } from '@shared/types';
import { soundEngine } from '../utils/soundEngine';
import { PlayingCard } from './PlayingCard';

const SUITS: Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];
const RANKS: Rank[] = [14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2];
const RANK_CHAR: Record<Rank, string> = {
  14: 'A',
  13: 'K',
  12: 'Q',
  11: 'J',
  10: '10',
  9: '9',
  8: '8',
  7: '7',
  6: '6',
  5: '5',
  4: '4',
  3: '3',
  2: '2',
};

const mk = (rank: Rank, suit: Suit): Card => ({
  rank,
  suit,
  id: `${RANK_CHAR[rank]}${suit[0]}`,
});

function evalFive(cards: Card[]): number[] {
  const ranks = cards.map((c) => c.rank).sort((a, b) => b - a);
  const isFlush = cards.every((c) => c.suit === cards[0].suit);
  const counts = new Map<number, number>();
  for (const r of ranks) counts.set(r, (counts.get(r) ?? 0) + 1);
  const groups = Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || b[0] - a[0]);

  const uniq = Array.from(new Set(ranks));
  let straightHigh = 0;
  if (uniq.length === 5) {
    if (uniq[0] - uniq[4] === 4) straightHigh = uniq[0];
    else if (uniq[0] === 14 && uniq[1] === 5 && uniq[4] === 2) straightHigh = 5;
  }

  if (isFlush && straightHigh === 14) return [9, 14];
  if (isFlush && straightHigh > 0) return [8, straightHigh];
  if (groups[0][1] === 4) return [7, groups[0][0], groups[1][0]];
  if (groups[0][1] === 3 && groups[1][1] === 2) return [6, groups[0][0], groups[1][0]];
  if (isFlush) return [5, ...ranks];
  if (straightHigh > 0) return [4, straightHigh];
  if (groups[0][1] === 3) return [3, groups[0][0], groups[1][0], groups[2][0]];
  if (groups[0][1] === 2 && groups[1][1] === 2) return [2, groups[0][0], groups[1][0], groups[2][0]];
  if (groups[0][1] === 2) return [1, groups[0][0], groups[1][0], groups[2][0], groups[3][0]];
  return [0, ...ranks];
}

function cmp(a: number[], b: number[]): number {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

function best7(cards: Card[]): number[] {
  let best: number[] | null = null;
  const n = cards.length;
  for (let i = 0; i < n - 4; i++)
    for (let j = i + 1; j < n - 3; j++)
      for (let k = j + 1; k < n - 2; k++)
        for (let l = k + 1; l < n - 1; l++)
          for (let m = l + 1; m < n; m++) {
            const s = evalFive([cards[i], cards[j], cards[k], cards[l], cards[m]]);
            if (!best || cmp(s, best) > 0) best = s;
          }
  return best ?? [0];
}

interface PresetScenario {
  id: string;
  label: string;
  players: [Card, Card][];
  board: Card[];
}

const PRESETS: PresetScenario[] = [
  {
    id: 'aa-kk-qq',
    label: 'AA vs KK vs QQ Cooler',
    players: [
      [mk(14, 'spades'), mk(14, 'hearts')],
      [mk(13, 'diamonds'), mk(13, 'clubs')],
      [mk(12, 'spades'), mk(12, 'hearts')],
    ],
    board: [],
  },
  {
    id: '4way-madness',
    label: '4-Way All-In: AA vs AKs vs JTs vs 77',
    players: [
      [mk(14, 'spades'), mk(14, 'clubs')],
      [mk(14, 'hearts'), mk(13, 'hearts')],
      [mk(11, 'diamonds'), mk(10, 'diamonds')],
      [mk(7, 'spades'), mk(7, 'hearts')],
    ],
    board: [],
  },
  {
    id: 'flop-set-vs-draws',
    label: 'Flop Set vs Nut Flush Draw vs OESD',
    players: [
      [mk(9, 'spades'), mk(9, 'clubs')],
      [mk(14, 'hearts'), mk(12, 'hearts')],
      [mk(11, 'diamonds'), mk(10, 'spades')],
    ],
    board: [mk(9, 'hearts'), mk(8, 'hearts'), mk(2, 'clubs')],
  },
  {
    id: 'turn-sweat',
    label: 'Turn Sweat: Top Two vs Combo Draw vs Overpair',
    players: [
      [mk(13, 'clubs'), mk(10, 'clubs')],
      [mk(12, 'spades'), mk(11, 'spades')],
      [mk(14, 'diamonds'), mk(14, 'hearts')],
    ],
    board: [mk(13, 'spades'), mk(10, 'spades'), mk(4, 'diamonds'), mk(2, 'hearts')],
  },
];

const PLAYER_COLORS = ['#22d3ee', '#fbbf24', '#fb7185', '#34d399'];

export const MultiwayEquityLab: React.FC = () => {
  const [players, setPlayers] = useState<[Card, Card][]>(PRESETS[1].players);
  const [board, setBoard] = useState<Card[]>(PRESETS[1].board);
  const [simSeed, setSimSeed] = useState(1);

  const results = useMemo(() => {
    const usedIds = new Set<string>();
    for (const h of players) {
      usedIds.add(h[0].id);
      usedIds.add(h[1].id);
    }
    for (const c of board) usedIds.add(c.id);

    const deck: Card[] = [];
    for (const s of SUITS) {
      for (const r of RANKS) {
        const card = mk(r, s);
        if (!usedIds.has(card.id)) deck.push(card);
      }
    }

    const trials = board.length === 5 ? 1 : 500;
    const needed = Math.max(0, 5 - board.length);
    const wins = players.map(() => 0);
    const ties = players.map(() => 0);
    const equity = players.map(() => 0);

    for (let t = 0; t < trials; t++) {
      const simBoard = [...board];
      for (let k = 0; k < needed; k++) {
        const rIdx = k + Math.floor(Math.random() * (deck.length - k));
        const tmp = deck[k];
        deck[k] = deck[rIdx];
        deck[rIdx] = tmp;
        simBoard.push(deck[k]);
      }

      let best: number[] | null = null;
      let winnersIdx: number[] = [];
      for (let p = 0; p < players.length; p++) {
        const sc = best7([players[p][0], players[p][1], ...simBoard]);
        if (!best) {
          best = sc;
          winnersIdx = [p];
        } else {
          const d = cmp(sc, best);
          if (d > 0) {
            best = sc;
            winnersIdx = [p];
          } else if (d === 0) {
            winnersIdx.push(p);
          }
        }
      }

      if (winnersIdx.length === 1) {
        wins[winnersIdx[0]] += 1;
        equity[winnersIdx[0]] += 1;
      } else {
        const share = 1 / winnersIdx.length;
        for (const wi of winnersIdx) {
          ties[wi] += 1;
          equity[wi] += share;
        }
      }
    }

    return players.map((_, idx) => ({
      winPct: Number(((wins[idx] / trials) * 100).toFixed(1)),
      tiePct: Number(((ties[idx] / trials) * 100).toFixed(1)),
      eqPct: Number(((equity[idx] / trials) * 100).toFixed(1)),
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [players, board, simSeed]);

  const dealRandom4Way = () => {
    soundEngine.play('deal');
    const deck: Card[] = [];
    for (const s of SUITS) for (const r of RANKS) deck.push(mk(r, s));
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    setPlayers([
      [deck[0], deck[1]],
      [deck[2], deck[3]],
      [deck[4], deck[5]],
      [deck[6], deck[7]],
    ]);
    setBoard(deck.slice(8, 11)); // Random Flop!
    setSimSeed((s) => s + 1);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="p-5 rounded-2xl bg-[#080c16]/90 border border-cyan-400/25 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[10.5px] font-mono uppercase tracking-[0.2em] text-cyan-300 font-bold inline-flex items-center gap-1.5">
            <Calculator size={13} /> 500-Trial Real-Time Monte Carlo Multi-Way Engine
          </span>
          <h3
            className="text-xl font-bold text-white mt-0.5"
            style={{ fontFamily: "'Space Grotesk', sans-serif" }}
          >
            4-Player Multi-Way Equity Calculator
          </h3>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={dealRandom4Way}
            className="cyber-btn-ghost cyber-btn-sm"
          >
            <RefreshCw size={13} />
            <span>Random 4-Way Flop</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.play('click');
              setSimSeed((s) => s + 1);
            }}
            className="cyber-btn-primary cyber-btn-sm"
          >
            <Play size={13} />
            <span>Re-Run 500 Trials</span>
          </button>
        </div>
      </div>

      {/* Classic Cooler Presets */}
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => {
              soundEngine.play('deal');
              setPlayers(p.players);
              setBoard(p.board);
              setSimSeed((s) => s + 1);
            }}
            className="px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-cyan-400/15 border border-white/12 hover:border-cyan-400/50 text-xs font-semibold text-slate-200 cursor-pointer transition inline-flex items-center gap-1.5"
          >
            <Sparkles size={12} className="text-amber-300" />
            <span>{p.label}</span>
          </button>
        ))}
      </div>

      {/* Community Board Strip */}
      <div className="p-4 rounded-2xl bg-[#07161a]/90 border border-emerald-400/25 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs uppercase tracking-widest text-emerald-300 font-bold">
            Board ({board.length}/5):
          </span>
          {board.length === 0 ? (
            <span className="text-xs text-slate-400">Preflop (All 5 board cards simulated)</span>
          ) : (
            <div className="flex items-center gap-2">
              {board.map((c) => (
                <PlayingCard key={c.id} card={c} size="xs" />
              ))}
            </div>
          )}
        </div>
        {board.length > 0 && (
          <button
            type="button"
            onClick={() => {
              soundEngine.play('click');
              setBoard([]);
            }}
            className="text-xs font-mono text-slate-400 hover:text-white cursor-pointer"
          >
            Clear Board → Preflop
          </button>
        )}
      </div>

      {/* 2..4 Player Live Equity Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {players.map((hand, idx) => {
          const r = results[idx] ?? { winPct: 0, tiePct: 0, eqPct: 0 };
          const color = PLAYER_COLORS[idx % PLAYER_COLORS.length];
          return (
            <div
              key={idx}
              className="p-4 rounded-2xl bg-[#080c16]/90 border border-white/12 flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <PlayingCard card={hand[0]} size="sm" />
                  <PlayingCard card={hand[1]} size="sm" />
                </div>
                <div>
                  <div
                    className="font-mono text-xs font-black flex items-center gap-1.5"
                    style={{ color }}
                  >
                    <Users size={12} /> SEAT {idx + 1}
                  </div>
                  <div className="text-xs text-slate-400 mt-1 font-mono">
                    Win {r.winPct}% · Tie {r.tiePct}%
                  </div>
                </div>
              </div>

              <div className="text-right min-w-[110px]">
                <div className="text-2xl font-mono font-black text-white">{r.eqPct}%</div>
                <div className="h-2 rounded-full bg-white/10 mt-1.5 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${r.eqPct}%`, backgroundColor: color }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
