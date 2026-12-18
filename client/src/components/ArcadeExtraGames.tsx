import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bomb,
  Diamond,
  Flame,
  Rocket,
  ShieldAlert,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';
import type { Card, Rank, Suit } from '@shared/types';
import { soundEngine } from '../utils/soundEngine';
import { MagneticButton, SpotlightBentoCard } from './DynamicUI';
import { PlayingCard } from './PlayingCard';

interface ExtraGameProps {
  bankroll: number;
  bet: number;
  onBalanceDelta: (delta: number, xpGain: number) => void;
}

const SUITS: Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];
const RANKS: Rank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
const RANK_CHAR: Record<Rank, string> = {
  2: '2',
  3: '3',
  4: '4',
  5: '5',
  6: '6',
  7: '7',
  8: '8',
  9: '9',
  10: '10',
  11: 'J',
  12: 'Q',
  13: 'K',
  14: 'A',
};

function drawRandomCard(excludeId?: string): Card {
  for (let i = 0; i < 20; i++) {
    const suit = SUITS[Math.floor(Math.random() * SUITS.length)];
    const rank = RANKS[Math.floor(Math.random() * RANKS.length)];
    const id = `${RANK_CHAR[rank]}${suit[0]}`;
    if (id !== excludeId) return { suit, rank, id };
  }
  return { suit: 'spades', rank: 14, id: 'As' };
}

/* ==========================================================================
   GAME 7: ROYAL CRASH (LIVE EXPONENTIAL MULTIPLIER CURVE)
   ========================================================================== */

function generateCrashPoint(): number {
  const u = Math.random();
  if (u < 0.05) return 1.0; // instant bust risk
  const raw = 0.96 / (1 - u);
  return Math.min(25, Math.max(1.05, Math.round(raw * 100) / 100));
}

export const RoyalCrashGame: React.FC<ExtraGameProps> = ({
  bankroll,
  bet,
  onBalanceDelta,
}) => {
  const [stage, setStage] = useState<'idle' | 'flying' | 'cashed' | 'crashed'>('idle');
  const [mult, setMult] = useState(1.0);
  const [lockedStake, setLockedStake] = useState(bet);
  const [cashedAt, setCashedAt] = useState<number | null>(null);
  const [crashHistory, setCrashHistory] = useState<number[]>([2.41, 1.32, 6.85, 1.88, 3.14]);
  const [points, setPoints] = useState<{ t: number; m: number }[]>([{ t: 0, m: 1 }]);
  const rafRef = useRef<number>(0);
  const crashAtRef = useRef<number>(2.0);
  const startMsRef = useRef<number>(0);

  useEffect(() => {
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  const launchCrash = () => {
    if (stage === 'flying' || bankroll < bet) return;
    soundEngine.play('allin');
    onBalanceDelta(-bet, 15);
    setLockedStake(bet);
    setCashedAt(null);
    setMult(1.0);
    setPoints([{ t: 0, m: 1 }]);
    crashAtRef.current = generateCrashPoint();
    startMsRef.current = performance.now();
    setStage('flying');

    const tick = (now: number) => {
      const elapsedSec = (now - startMsRef.current) / 1000;
      const cur = Math.round(Math.exp(elapsedSec * 0.28) * 100) / 100;

      if (cur >= crashAtRef.current) {
        const finalCrash = crashAtRef.current;
        setMult(finalCrash);
        setPoints((prev) => [...prev.slice(-60), { t: elapsedSec, m: finalCrash }]);
        setStage('crashed');
        setCrashHistory((prev) => [finalCrash, ...prev].slice(0, 8));
        soundEngine.play('eliminate');
        return;
      }

      setMult(cur);
      setPoints((prev) => [...prev.slice(-60), { t: elapsedSec, m: cur }]);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const cashOutCrash = () => {
    if (stage !== 'flying') return;
    cancelAnimationFrame(rafRef.current);
    const payout = Math.round(lockedStake * mult);
    setCashedAt(mult);
    setStage('cashed');
    setCrashHistory((prev) => [mult, ...prev].slice(0, 8));
    soundEngine.play('win');
    onBalanceDelta(payout, Math.min(180, Math.round(mult * 25)));
  };

  const svgCurve = useMemo(() => {
    const w = 440;
    const h = 150;
    const maxT = Math.max(4, points[points.length - 1]?.t ?? 4);
    const maxM = Math.max(2.5, (points[points.length - 1]?.m ?? 1) * 1.15);
    const coords = points.map((p) => {
      const x = (p.t / maxT) * (w - 24) + 12;
      const y = h - 14 - ((p.m - 1) / (maxM - 1)) * (h - 28);
      return { x, y };
    });
    const line = coords
      .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');
    const last = coords[coords.length - 1] ?? { x: 12, y: h - 14 };
    const area = `${line} L ${last.x.toFixed(1)} ${h - 14} L 12 ${h - 14} Z`;
    return { w, h, line, area, last };
  }, [points]);

  return (
    <SpotlightBentoCard className="p-6 flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-cyan-300">
            Arcade #07 · Real-Time Multiplier Curve
          </span>
          <h3 className="text-xl font-bold text-white mt-0.5">Royal Crash Rocket</h3>
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          {crashHistory.map((h, i) => (
            <span
              key={`${h}-${i}`}
              className={`px-2 py-0.5 rounded font-mono text-[10.5px] font-bold border ${
                h >= 2
                  ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                  : 'bg-rose-500/15 border-rose-400/40 text-rose-300'
              }`}
            >
              {h.toFixed(2)}×
            </span>
          ))}
        </div>
      </div>

      {/* Live SVG Trajectory Canvas */}
      <div className="relative rounded-2xl bg-[#04070f] border border-white/10 p-4 overflow-hidden">
        <div className="absolute top-4 left-5 z-10 flex flex-col">
          <span
            className={`font-mono text-4xl sm:text-5xl font-black tracking-tight tabular-nums ${
              stage === 'crashed'
                ? 'text-rose-400'
                : stage === 'cashed'
                ? 'text-emerald-300'
                : 'text-cyan-200'
            }`}
          >
            {mult.toFixed(2)}×
          </span>
          <span className="text-[11px] font-mono uppercase tracking-widest text-slate-400 mt-1">
            {stage === 'flying'
              ? `Live Payout: $${Math.round(lockedStake * mult).toLocaleString()}`
              : stage === 'cashed' && cashedAt
              ? `Cashed Out at ${cashedAt.toFixed(2)}× (+$${Math.round(lockedStake * cashedAt).toLocaleString()})`
              : stage === 'crashed'
              ? `CRASHED AT ${mult.toFixed(2)}×`
              : 'Launch & Cash Out before the curve explodes'}
          </span>
        </div>

        <svg
          viewBox={`0 0 ${svgCurve.w} ${svgCurve.h}`}
          className="w-full h-[180px] overflow-visible"
        >
          <defs>
            <linearGradient id="crashGrad" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor={stage === 'crashed' ? '#f43f5e' : '#22d3ee'}
                stopOpacity="0.35"
              />
              <stop offset="100%" stopColor="#04070f" stopOpacity="0" />
            </linearGradient>
          </defs>
          <line
            x1="12"
            y1={svgCurve.h - 14}
            x2={svgCurve.w - 12}
            y2={svgCurve.h - 14}
            stroke="rgba(255,255,255,0.12)"
            strokeDasharray="4 4"
          />
          <path d={svgCurve.area} fill="url(#crashGrad)" />
          <path
            d={svgCurve.line}
            fill="none"
            stroke={stage === 'crashed' ? '#fb7185' : stage === 'cashed' ? '#34d399' : '#22d3ee'}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle
            cx={svgCurve.last.x}
            cy={svgCurve.last.y}
            r="6"
            fill={stage === 'crashed' ? '#fb7185' : '#67e8f9'}
          />
        </svg>
      </div>

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="text-xs text-slate-400">
          {stage === 'flying'
            ? 'Hit Cash Out before the crash point to bank your multiplier!'
            : `Stake $${bet.toLocaleString()} to launch next flight.`}
        </div>

        {stage === 'flying' ? (
          <MagneticButton>
            <button
              type="button"
              onClick={cashOutCrash}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 text-slate-950 font-extrabold text-sm tracking-wider uppercase shadow-[0_0_28px_rgba(52,211,153,0.45)] cursor-pointer flex items-center gap-2"
            >
              <Trophy size={16} />
              <span>Cash Out ${Math.round(lockedStake * mult).toLocaleString()}</span>
            </button>
          </MagneticButton>
        ) : (
          <MagneticButton>
            <div className="cyber-btn-wrap">
              <button
                type="button"
                disabled={bankroll < bet}
                onClick={launchCrash}
                className="cyber-btn-primary"
              >
                <Rocket size={15} />
                <span>Launch Flight (${bet.toLocaleString()})</span>
              </button>
            </div>
          </MagneticButton>
        )}
      </div>
    </SpotlightBentoCard>
  );
};

/* ==========================================================================
   GAME 8: CYBER MINES 5×5 (HOLOGRAPHIC DIAMOND FIELD)
   ========================================================================== */

function minesMultiplier(mineCount: number, gemsFound: number): number {
  if (gemsFound <= 0) return 1;
  let prob = 1;
  for (let i = 0; i < gemsFound; i++) {
    prob *= (25 - mineCount - i) / (25 - i);
  }
  return Math.max(1.05, Math.round((0.97 / prob) * 100) / 100);
}

export const CyberMinesGame: React.FC<ExtraGameProps> = ({
  bankroll,
  bet,
  onBalanceDelta,
}) => {
  const [mineCount, setMineCount] = useState<3 | 5 | 7>(5);
  const [stage, setStage] = useState<'idle' | 'playing' | 'won' | 'busted'>('idle');
  const [mineSet, setMineSet] = useState<Set<number>>(new Set());
  const [revealed, setRevealed] = useState<Set<number>>(new Set());
  const [hitBombIdx, setHitBombIdx] = useState<number | null>(null);
  const [lockedStake, setLockedStake] = useState(bet);

  const gemsFound = stage === 'busted' ? Math.max(0, revealed.size - 1) : revealed.size;
  const currentMult = minesMultiplier(mineCount, gemsFound);
  const nextMult = minesMultiplier(mineCount, gemsFound + 1);

  const startMines = () => {
    if (bankroll < bet) return;
    soundEngine.play('deal');
    onBalanceDelta(-bet, 15);
    setLockedStake(bet);
    const mines = new Set<number>();
    while (mines.size < mineCount) {
      mines.add(Math.floor(Math.random() * 25));
    }
    setMineSet(mines);
    setRevealed(new Set());
    setHitBombIdx(null);
    setStage('playing');
  };

  const revealTile = (idx: number) => {
    if (stage !== 'playing' || revealed.has(idx)) return;
    const nextRev = new Set(revealed);
    nextRev.add(idx);
    setRevealed(nextRev);

    if (mineSet.has(idx)) {
      setHitBombIdx(idx);
      setStage('busted');
      soundEngine.play('eliminate');
      return;
    }

    soundEngine.play('chip');
    if (nextRev.size >= 25 - mineCount) {
      const m = minesMultiplier(mineCount, nextRev.size);
      const payout = Math.round(lockedStake * m);
      setStage('won');
      soundEngine.play('win');
      onBalanceDelta(payout, 120);
    }
  };

  const cashOutMines = () => {
    if (stage !== 'playing' || revealed.size === 0) return;
    const payout = Math.round(lockedStake * currentMult);
    setStage('won');
    soundEngine.play('win');
    onBalanceDelta(payout, Math.min(160, revealed.size * 22));
  };

  return (
    <SpotlightBentoCard className="p-6 flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-emerald-300">
            Arcade #08 · 5×5 Risk-Reward Grid
          </span>
          <h3 className="text-xl font-bold text-white mt-0.5">Cyber Mines 5×5</h3>
        </div>

        <div className="flex items-center gap-1.5">
          {([3, 5, 7] as const).map((cnt) => (
            <button
              key={cnt}
              type="button"
              disabled={stage === 'playing'}
              onClick={() => {
                soundEngine.play('click');
                setMineCount(cnt);
              }}
              className={`px-3 py-1.5 rounded-lg border font-mono text-xs font-bold cursor-pointer disabled:opacity-45 ${
                mineCount === cnt
                  ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                  : 'bg-white/[0.04] border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              {cnt} Mines
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[290px_1fr] gap-5 items-center">
        {/* 5x5 Tile Grid */}
        <div className="grid grid-cols-5 gap-2 p-3 rounded-2xl bg-[#04070f] border border-white/10">
          {Array.from({ length: 25 }).map((_, idx) => {
            const isRev = revealed.has(idx);
            const isBomb = mineSet.has(idx);
            const showEnd = stage === 'busted' || stage === 'won';
            const showGem = isRev && !isBomb;
            const showMine = (isRev && isBomb) || (showEnd && isBomb);

            return (
              <motion.button
                key={idx}
                type="button"
                whileHover={stage === 'playing' && !isRev ? { scale: 1.06 } : undefined}
                whileTap={stage === 'playing' && !isRev ? { scale: 0.94 } : undefined}
                disabled={stage !== 'playing' || isRev}
                onClick={() => revealTile(idx)}
                className={`h-12 rounded-xl border flex items-center justify-center transition cursor-pointer ${
                  idx === hitBombIdx
                    ? 'bg-rose-500/35 border-rose-400 shadow-[0_0_20px_rgba(244,63,94,0.65)]'
                    : showMine
                    ? 'bg-rose-950/50 border-rose-500/35 opacity-70'
                    : showGem
                    ? 'bg-emerald-500/20 border-emerald-400/70 shadow-[0_0_16px_rgba(52,211,153,0.3)]'
                    : 'bg-white/[0.05] border-white/12 hover:border-cyan-400/55 hover:bg-cyan-400/10'
                }`}
              >
                {showMine ? (
                  <Bomb size={18} className="text-rose-300" />
                ) : showGem ? (
                  <Diamond size={18} className="text-emerald-300" />
                ) : (
                  <span className="w-1.5 h-1.5 rounded-full bg-white/20" />
                )}
              </motion.button>
            );
          })}
        </div>

        {/* Status & Cash Out Panel */}
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
              <div className="text-[10px] font-mono text-slate-400 uppercase">Current Mult</div>
              <div className="font-mono text-2xl font-black text-emerald-300 mt-0.5">
                {currentMult.toFixed(2)}×
              </div>
            </div>
            <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
              <div className="text-[10px] font-mono text-slate-400 uppercase">Next Diamond</div>
              <div className="font-mono text-2xl font-black text-cyan-300 mt-0.5">
                {nextMult.toFixed(2)}×
              </div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-black/40 border border-white/10 text-xs text-slate-300">
            {stage === 'playing'
              ? `Found ${gemsFound} Diamond(s). Click another tile or Cash Out $${Math.round(
                  lockedStake * currentMult
                ).toLocaleString()} now!`
              : stage === 'won'
              ? `Cashed out $${Math.round(lockedStake * currentMult).toLocaleString()} at ${currentMult.toFixed(
                  2
                )}×!`
              : stage === 'busted'
              ? 'Detonated a Cyber Mine! Mine locations revealed on the grid.'
              : 'Select 3, 5, or 7 mines and uncover Diamonds to multiply your stake.'}
          </div>

          {stage === 'playing' ? (
            <button
              type="button"
              disabled={gemsFound === 0}
              onClick={cashOutMines}
              className="py-3 px-5 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-300 text-slate-950 font-extrabold text-sm tracking-wider uppercase disabled:opacity-40 cursor-pointer flex items-center justify-center gap-2"
            >
              <Sparkles size={15} />
              <span>
                Cash Out ${Math.round(lockedStake * currentMult).toLocaleString()}
              </span>
            </button>
          ) : (
            <div className="cyber-btn-wrap w-full">
              <button
                type="button"
                disabled={bankroll < bet}
                onClick={startMines}
                className="cyber-btn-primary w-full"
              >
                <Diamond size={15} />
                <span>Start Minefield (${bet.toLocaleString()})</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </SpotlightBentoCard>
  );
};

/* ==========================================================================
   GAME 9: CASINO WAR (HIGH-CARD DUEL WITH GO-TO-WAR TIE BREAKER)
   ========================================================================== */

export const CasinoWarGame: React.FC<ExtraGameProps> = ({
  bankroll,
  bet,
  onBalanceDelta,
}) => {
  const [stage, setStage] = useState<'idle' | 'tie' | 'done'>('idle');
  const [playerCard, setPlayerCard] = useState<Card | null>(null);
  const [dealerCard, setDealerCard] = useState<Card | null>(null);
  const [lockedStake, setLockedStake] = useState(bet);
  const [streak, setStreak] = useState(0);
  const [message, setMessage] = useState('Highest card wins 2× instantly. Ties trigger GO TO WAR!');

  const dealWar = () => {
    if (bankroll < bet) return;
    soundEngine.play('deal');
    onBalanceDelta(-bet, 15);
    setLockedStake(bet);

    const p = drawRandomCard();
    const d = drawRandomCard(p.id);
    setPlayerCard(p);
    setDealerCard(d);

    if (p.rank > d.rank) {
      const nextStreak = streak + 1;
      const bonus = nextStreak >= 3 ? Math.round(bet * 0.25) : 0;
      const payout = bet * 2 + bonus;
      setStreak(nextStreak);
      setStage('done');
      soundEngine.play('win');
      onBalanceDelta(payout, 35);
      setMessage(
        `YOU WIN $${payout.toLocaleString()}!${
          bonus > 0 ? ` (🔥 ${nextStreak}× Streak Bonus +$${bonus})` : ''
        }`
      );
    } else if (p.rank < d.rank) {
      setStreak(0);
      setStage('done');
      soundEngine.play('fold');
      setMessage('Dealer takes the duel. Deal again to strike back!');
    } else {
      setStage('tie');
      soundEngine.play('allin');
      setMessage('IT’S A TIE! Surrender half your bet, or GO TO WAR for 4× payout!');
    }
  };

  const goToWar = () => {
    if (stage !== 'tie' || bankroll < lockedStake) return;
    soundEngine.play('allin');
    onBalanceDelta(-lockedStake, 25);
    const p = drawRandomCard();
    const d = drawRandomCard(p.id);
    setPlayerCard(p);
    setDealerCard(d);

    if (p.rank >= d.rank) {
      const payout = lockedStake * 4;
      setStreak((s) => s + 1);
      setStage('done');
      soundEngine.play('win');
      onBalanceDelta(payout, 80);
      setMessage(`WAR VICTORY! Won $${payout.toLocaleString()}!`);
    } else {
      setStreak(0);
      setStage('done');
      soundEngine.play('eliminate');
      setMessage('Dealer won the War tie-breaker!');
    }
  };

  const surrenderTie = () => {
    if (stage !== 'tie') return;
    const half = Math.round(lockedStake / 2);
    onBalanceDelta(half, 10);
    setStage('done');
    soundEngine.play('check');
    setMessage(`Surrendered tie — $${half.toLocaleString()} returned.`);
  };

  return (
    <SpotlightBentoCard className="p-6 flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-amber-300">
            Arcade #09 · Instant High-Card Duel
          </span>
          <h3 className="text-xl font-bold text-white mt-0.5">Royal Casino War</h3>
        </div>
        {streak > 0 && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/45 font-mono text-xs font-bold text-amber-200">
            <Flame size={13} />
            <span>{streak} Win Streak</span>
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 py-4 px-4 rounded-2xl bg-[#050812] border border-white/10">
        <div className="flex flex-col items-center gap-2">
          <span className="text-[10px] font-mono uppercase tracking-widest text-cyan-300">
            Your Card
          </span>
          {playerCard ? (
            <PlayingCard card={playerCard} size="lg" />
          ) : (
            <div className="w-[74px] h-[106px] rounded-xl border border-dashed border-white/20 bg-white/[0.03]" />
          )}
        </div>
        <div className="flex flex-col items-center gap-2">
          <span className="text-[10px] font-mono uppercase tracking-widest text-rose-300">
            House Dealer
          </span>
          {dealerCard ? (
            <PlayingCard card={dealerCard} size="lg" />
          ) : (
            <div className="w-[74px] h-[106px] rounded-xl border border-dashed border-white/20 bg-white/[0.03]" />
          )}
        </div>
      </div>

      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 text-center text-xs font-semibold text-slate-200">
        {message}
      </div>

      <div className="flex items-center justify-center gap-3 flex-wrap">
        {stage === 'tie' ? (
          <>
            <button
              type="button"
              onClick={surrenderTie}
              className="cyber-btn-ghost cyber-btn-sm"
            >
              <ShieldAlert size={14} />
              <span>Surrender (+${Math.round(lockedStake / 2)})</span>
            </button>
            <div className="cyber-btn-wrap">
              <button
                type="button"
                disabled={bankroll < lockedStake}
                onClick={goToWar}
                className="cyber-btn-primary"
              >
                <Swords size={15} />
                <span>Go To War (+${lockedStake.toLocaleString()})</span>
              </button>
            </div>
          </>
        ) : (
          <MagneticButton>
            <div className="cyber-btn-wrap">
              <button
                type="button"
                disabled={bankroll < bet}
                onClick={dealWar}
                className="cyber-btn-primary"
              >
                <Swords size={15} />
                <span>Deal War Duel (${bet.toLocaleString()})</span>
              </button>
            </div>
          </MagneticButton>
        )}
      </div>
    </SpotlightBentoCard>
  );
};
