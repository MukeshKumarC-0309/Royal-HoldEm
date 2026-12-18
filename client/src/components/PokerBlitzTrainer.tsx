import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Flame,
  RefreshCw,
  Swords,
  Timer,
  Trophy,
  XCircle,
  Zap,
} from 'lucide-react';
import type { Card, Rank, Suit } from '@shared/types';
import { soundEngine } from '../utils/soundEngine';
import { PlayingCard } from './PlayingCard';

function mk(rank: Rank, suit: Suit): Card {
  const r =
    rank === 14 ? 'A' : rank === 13 ? 'K' : rank === 12 ? 'Q' : rank === 11 ? 'J' : String(rank);
  return { rank, suit, id: `${r}${suit[0]}` };
}

interface BlitzSpot {
  cards: [Card, Card];
  position: 'UTG' | 'MP' | 'CO' | 'BTN';
  facing: 'Unopened' | 'Facing 2.5× Raise';
  correct: 'RAISE' | 'CALL' | 'FOLD';
  reason: string;
}

const BLITZ_DECK: BlitzSpot[] = [
  {
    cards: [mk(14, 'spades'), mk(14, 'hearts')],
    position: 'UTG',
    facing: 'Unopened',
    correct: 'RAISE',
    reason: 'Pocket Aces are an automatic open-raise from every seat.',
  },
  {
    cards: [mk(13, 'diamonds'), mk(4, 'clubs')],
    position: 'UTG',
    facing: 'Unopened',
    correct: 'FOLD',
    reason: 'K4o is far too weak and easily dominated from Early Position.',
  },
  {
    cards: [mk(9, 'hearts'), mk(8, 'hearts')],
    position: 'BTN',
    facing: 'Unopened',
    correct: 'RAISE',
    reason: 'Suited connectors play superbly on the Button to steal blinds & realize equity.',
  },
  {
    cards: [mk(11, 'spades'), mk(11, 'diamonds')],
    position: 'CO',
    facing: 'Facing 2.5× Raise',
    correct: 'RAISE',
    reason: 'Pocket Jacks are a strong 3-bet for value in late position.',
  },
  {
    cards: [mk(12, 'clubs'), mk(7, 'spades')],
    position: 'MP',
    facing: 'Facing 2.5× Raise',
    correct: 'FOLD',
    reason: 'Q7o has severe reverse implied odds facing an open raise.',
  },
  {
    cards: [mk(7, 'hearts'), mk(7, 'clubs')],
    position: 'BTN',
    facing: 'Facing 2.5× Raise',
    correct: 'CALL',
    reason: 'Mid pocket pairs set-mine profitably in position against a single raise.',
  },
  {
    cards: [mk(14, 'clubs'), mk(13, 'clubs')],
    position: 'MP',
    facing: 'Facing 2.5× Raise',
    correct: 'RAISE',
    reason: 'AKs is a premium 3-bet with top equity and Ace/King blockers.',
  },
  {
    cards: [mk(10, 'diamonds'), mk(9, 'diamonds')],
    position: 'BTN',
    facing: 'Facing 2.5× Raise',
    correct: 'CALL',
    reason: 'T9s realizes high playability in position with strong flush/straight equity.',
  },
  {
    cards: [mk(8, 'spades'), mk(3, 'hearts')],
    position: 'CO',
    facing: 'Unopened',
    correct: 'FOLD',
    reason: '83o lacks high-card strength, suitedness, or connectivity — easy fold.',
  },
  {
    cards: [mk(14, 'hearts'), mk(5, 'hearts')],
    position: 'CO',
    facing: 'Unopened',
    correct: 'RAISE',
    reason: 'Suited wheel aces make nut flushes, wheel straights, and block AA.',
  },
];

interface ClassicDuel {
  id: string;
  label: string;
  handA: [Card, Card];
  handB: [Card, Card];
  note: string;
}

const CLASSIC_DUELS: ClassicDuel[] = [
  {
    id: 'aa-kk',
    label: 'A♠A♥ vs K♦K♣ (Classic Cooler)',
    handA: [mk(14, 'spades'), mk(14, 'hearts')],
    handB: [mk(13, 'diamonds'), mk(13, 'clubs')],
    note: 'Aces crush Kings ~82% to ~18% preflop.',
  },
  {
    id: 'aks-qq',
    label: 'A♠K♠ vs Q♥Q♦ (Big Flip)',
    handA: [mk(14, 'spades'), mk(13, 'spades')],
    handB: [mk(12, 'hearts'), mk(12, 'diamonds')],
    note: 'The classic race — Pocket Queens hold a slim ~54% vs ~46% edge.',
  },
  {
    id: 'jts-ako',
    label: 'J♥10♥ vs A♣K♦ (Suited Live Cards)',
    handA: [mk(11, 'hearts'), mk(10, 'hearts')],
    handB: [mk(14, 'clubs'), mk(13, 'diamonds')],
    note: 'Live suited connectors hold ~40% equity even against Big Slick!',
  },
  {
    id: 'ak-aq',
    label: 'A♠K♦ vs A♥Q♣ (Domination)',
    handA: [mk(14, 'spades'), mk(13, 'diamonds')],
    handB: [mk(14, 'hearts'), mk(12, 'clubs')],
    note: 'Classic 3-outer domination (~74% vs ~26%). Never stack off lightly dominated!',
  },
  {
    id: '22-ak',
    label: '2♠2♣ vs A♥K♦ (Snowmen Race)',
    handA: [mk(2, 'spades'), mk(2, 'clubs')],
    handB: [mk(14, 'hearts'), mk(13, 'diamonds')],
    note: 'Even Pocket Deuces are a slight ~52.5% favorite preflop over AKo!',
  },
];

// Fast 7-card evaluator for head-to-head Monte Carlo duel
function score7(cards: Card[]): number {
  const n = cards.length;
  let best = -1;
  const counts = new Int8Array(15);
  for (let a = 0; a < n - 4; a++) {
    for (let b = a + 1; b < n - 3; b++) {
      for (let c = b + 1; c < n - 2; c++) {
        for (let d = c + 1; d < n - 1; d++) {
          for (let e = d + 1; e < n; e++) {
            const h = [cards[a], cards[b], cards[c], cards[d], cards[e]];
            counts.fill(0);
            let s0 = 0;
            let s1 = 0;
            let s2 = 0;
            let s3 = 0;
            for (let i = 0; i < 5; i++) {
              counts[h[i].rank]++;
              if (h[i].suit === 'spades') s0++;
              else if (h[i].suit === 'hearts') s1++;
              else if (h[i].suit === 'diamonds') s2++;
              else s3++;
            }
            const flush = s0 === 5 || s1 === 5 || s2 === 5 || s3 === 5;
            let r4 = 0;
            let r3 = 0;
            const pairs: number[] = [];
            const singles: number[] = [];
            for (let r = 14; r >= 2; r--) {
              const cnt = counts[r];
              if (cnt === 4) r4 = r;
              else if (cnt === 3) r3 = r;
              else if (cnt === 2) pairs.push(r);
              else if (cnt === 1) singles.push(r);
            }
            let st = 0;
            if (singles.length === 5) {
              if (singles[0] - singles[4] === 4) st = singles[0];
              else if (singles[0] === 14 && singles[1] === 5) st = 5;
            }
            let sc = 0;
            if (flush && st) sc = (8 << 20) | (st << 16);
            else if (r4) sc = (7 << 20) | (r4 << 16) | ((singles[0] || 0) << 12);
            else if (r3 && pairs.length) sc = (6 << 20) | (r3 << 16) | (pairs[0] << 12);
            else if (flush)
              sc =
                (5 << 20) |
                (singles[0] << 16) |
                (singles[1] << 12) |
                (singles[2] << 8) |
                (singles[3] << 4) |
                singles[4];
            else if (st) sc = (4 << 20) | (st << 16);
            else if (r3) sc = (3 << 20) | (r3 << 16) | ((singles[0] || 0) << 12);
            else if (pairs.length >= 2)
              sc = (2 << 20) | (pairs[0] << 16) | (pairs[1] << 12) | ((singles[0] || 0) << 8);
            else if (pairs.length === 1)
              sc =
                (1 << 20) |
                (pairs[0] << 16) |
                ((singles[0] || 0) << 12) |
                ((singles[1] || 0) << 8);
            else
              sc =
                (singles[0] << 16) |
                (singles[1] << 12) |
                (singles[2] << 8) |
                (singles[3] << 4) |
                singles[4];
            if (sc > best) best = sc;
          }
        }
      }
    }
  }
  return best;
}

function runHeadsUpSim(handA: Card[], handB: Card[], iterations = 360) {
  const used = new Set([...handA, ...handB].map((c) => c.id));
  const suits: Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];
  const ranks: Rank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
  const deck: Card[] = [];
  for (const s of suits) {
    for (const r of ranks) {
      const c = mk(r, s);
      if (!used.has(c.id)) deck.push(c);
    }
  }

  let winsA = 0;
  let winsB = 0;
  let ties = 0;
  const n = deck.length;

  for (let i = 0; i < iterations; i++) {
    for (let k = 0; k < 5; k++) {
      const j = k + Math.floor(Math.random() * (n - k));
      [deck[k], deck[j]] = [deck[j], deck[k]];
    }
    const board = deck.slice(0, 5);
    const sA = score7([...handA, ...board]);
    const sB = score7([...handB, ...board]);
    if (sA > sB) winsA++;
    else if (sB > sA) winsB++;
    else ties++;
  }

  return {
    pctA: Math.round(((winsA + ties * 0.5) / iterations) * 100),
    pctB: Math.round(((winsB + ties * 0.5) / iterations) * 100),
    tiePct: Math.round((ties / iterations) * 100),
  };
}

const BEST_SCORE_KEY = 'royal_club_blitz_best_v1';

interface PokerBlitzTrainerProps {
  onAwardXp?: (xp: number) => void;
}

export const PokerBlitzTrainer: React.FC<PokerBlitzTrainerProps> = ({ onAwardXp }) => {
  // 60s Pre-Flop Speed Blitz State
  const [running, setRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [spotIdx, setSpotIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestScore, setBestScore] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(BEST_SCORE_KEY) || 0);
    } catch {
      return 0;
    }
  });
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  // Hand vs Hand Dueler State
  const [duelIdx, setDuelIdx] = useState(1);
  const [simNonce, setSimNonce] = useState(0);

  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          soundEngine.play('fanfare');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [running]);

  const startBlitz = () => {
    soundEngine.play('deal');
    setRunning(true);
    setSecondsLeft(60);
    setScore(0);
    setStreak(0);
    setFeedback(null);
    setSpotIdx(Math.floor(Math.random() * BLITZ_DECK.length));
  };

  const currentSpot = BLITZ_DECK[spotIdx];

  const answerBlitz = (choice: 'RAISE' | 'CALL' | 'FOLD') => {
    if (!running) return;
    const isRight = choice === currentSpot.correct;
    if (isRight) {
      soundEngine.play('chip');
      const nextStreak = streak + 1;
      const pts = 100 + nextStreak * 25;
      const nextScore = score + pts;
      setStreak(nextStreak);
      setScore(nextScore);
      setFeedback({ ok: true, text: `+${pts} pts! ${currentSpot.reason}` });
      onAwardXp?.(12);
      if (nextScore > bestScore) {
        setBestScore(nextScore);
        try {
          localStorage.setItem(BEST_SCORE_KEY, String(nextScore));
        } catch {
          // ignore
        }
      }
    } else {
      soundEngine.play('fold');
      setStreak(0);
      setFeedback({
        ok: false,
        text: `Best play: ${currentSpot.correct} — ${currentSpot.reason}`,
      });
    }
    setSpotIdx((prev) => (prev + 1 + Math.floor(Math.random() * 3)) % BLITZ_DECK.length);
  };

  const activeDuel = CLASSIC_DUELS[duelIdx];
  const duelOdds = useMemo(
    () => runHeadsUpSim(activeDuel.handA, activeDuel.handB, 360),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [duelIdx, simNonce]
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* LEFT: 60-Second Pre-Flop GTO Speed Blitz */}
      <div className="p-5 rounded-2xl bg-[#070b15]/92 border border-cyan-400/30 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-cyan-300">
              60-Second GTO Reflex Drill
            </span>
            <h3 className="text-lg font-bold text-white mt-0.5 flex items-center gap-2">
              <Zap size={16} className="text-amber-300" />
              <span>Pre-Flop Speed Blitz</span>
            </h3>
          </div>
          <div className="flex items-center gap-2 font-mono text-xs">
            <span className="px-2.5 py-1 rounded-lg bg-white/[0.05] border border-white/10 text-amber-300 font-bold flex items-center gap-1">
              <Trophy size={12} /> Best {bestScore}
            </span>
            <span
              className={`px-2.5 py-1 rounded-lg border font-bold flex items-center gap-1 ${
                running && secondsLeft <= 10
                  ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                  : 'bg-cyan-400/15 border-cyan-400/40 text-cyan-200'
              }`}
            >
              <Timer size={12} /> {secondsLeft}s
            </span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-black/50 border border-white/10 flex flex-col items-center gap-3">
          <div className="w-full flex items-center justify-between text-[11px] font-mono">
            <span className="px-2.5 py-0.5 rounded bg-cyan-400/15 border border-cyan-400/35 text-cyan-200 font-bold">
              SEAT: {currentSpot.position} · {currentSpot.facing}
            </span>
            <span className="text-emerald-300 font-bold flex items-center gap-1">
              {streak > 1 && <Flame size={12} className="text-amber-300" />}
              Score: {score}
            </span>
          </div>

          <div className="flex items-center gap-2.5 py-2">
            {currentSpot.cards.map((c) => (
              <PlayingCard key={c.id} card={c} size="md" />
            ))}
          </div>

          {running ? (
            <div className="grid grid-cols-3 gap-2 w-full">
              <button
                type="button"
                onClick={() => answerBlitz('FOLD')}
                className="py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/50 text-rose-100 font-extrabold text-xs tracking-wider cursor-pointer"
              >
                FOLD
              </button>
              <button
                type="button"
                onClick={() => answerBlitz('CALL')}
                className="py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-emerald-100 font-extrabold text-xs tracking-wider cursor-pointer"
              >
                CALL
              </button>
              <button
                type="button"
                onClick={() => answerBlitz('RAISE')}
                className="py-2.5 rounded-xl bg-cyan-400/25 hover:bg-cyan-400/40 border border-cyan-300/60 text-white font-extrabold text-xs tracking-wider cursor-pointer"
              >
                RAISE / 3-BET
              </button>
            </div>
          ) : (
            <div className="cyber-btn-wrap">
              <button
                type="button"
                onClick={startBlitz}
                className="cyber-btn-primary cyber-btn-sm"
              >
                <Zap size={14} />
                <span>{secondsLeft === 0 ? 'Play Again (60s)' : 'Start 60s Speed Blitz'}</span>
              </button>
            </div>
          )}
        </div>

        {feedback && (
          <div
            className={`p-3 rounded-xl border text-xs font-medium flex items-start gap-2 ${
              feedback.ok
                ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-100'
                : 'bg-rose-500/15 border-rose-400/45 text-rose-100'
            }`}
          >
            {feedback.ok ? (
              <CheckCircle2 size={14} className="text-emerald-300 shrink-0 mt-0.5" />
            ) : (
              <XCircle size={14} className="text-rose-300 shrink-0 mt-0.5" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}
      </div>

      {/* RIGHT: Live Head-to-Head Monte Carlo Hand Dueler */}
      <div className="p-5 rounded-2xl bg-[#070b15]/92 border border-amber-400/30 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-amber-300">
              WSOP Broadcast Monte Carlo Simulator
            </span>
            <h3 className="text-lg font-bold text-white mt-0.5 flex items-center gap-2">
              <Swords size={16} className="text-cyan-300" />
              <span>Head-to-Head Odds Dueler</span>
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.play('click');
              setSimNonce((n) => n + 1);
            }}
            className="cyber-btn-ghost cyber-btn-xs"
            title="Re-run 360 Monte Carlo rollouts"
          >
            <RefreshCw size={12} />
            <span>Re-Sim</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CLASSIC_DUELS.map((d, idx) => (
            <button
              key={d.id}
              type="button"
              onClick={() => {
                soundEngine.play('click');
                setDuelIdx(idx);
              }}
              className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition cursor-pointer ${
                duelIdx === idx
                  ? 'bg-amber-400/20 border-amber-400 text-amber-100'
                  : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>

        <div className="p-4 rounded-2xl bg-black/50 border border-white/10 flex flex-col gap-4">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
            <div className="flex flex-col items-center gap-2">
              <span className="font-mono text-[10px] text-cyan-300 uppercase">Hand A</span>
              <div className="flex gap-1.5">
                {activeDuel.handA.map((c) => (
                  <PlayingCard key={c.id} card={c} size="sm" />
                ))}
              </div>
              <span className="font-mono text-2xl font-black text-cyan-300">
                {duelOdds.pctA}%
              </span>
            </div>

            <span className="font-mono text-xs font-black text-slate-500">VS</span>

            <div className="flex flex-col items-center gap-2">
              <span className="font-mono text-[10px] text-amber-300 uppercase">Hand B</span>
              <div className="flex gap-1.5">
                {activeDuel.handB.map((c) => (
                  <PlayingCard key={c.id} card={c} size="sm" />
                ))}
              </div>
              <span className="font-mono text-2xl font-black text-amber-300">
                {duelOdds.pctB}%
              </span>
            </div>
          </div>

          {/* Tug-of-War Equity Bar */}
          <div className="h-2.5 w-full rounded-full overflow-hidden bg-white/10 flex">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 to-sky-300 transition-all duration-500"
              style={{ width: `${duelOdds.pctA}%` }}
            />
            <div
              className="h-full bg-gradient-to-r from-amber-400 to-orange-400 transition-all duration-500"
              style={{ width: `${duelOdds.pctB}%` }}
            />
          </div>

          <div className="text-[11px] text-slate-300 text-center">
            {activeDuel.note}{' '}
            <span className="font-mono text-slate-500">(Chop {duelOdds.tiePct}%)</span>
          </div>
        </div>
      </div>
    </div>
  );
};
