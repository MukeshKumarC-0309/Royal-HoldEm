import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { CircleDot, Disc, Sparkles, Triangle, Trophy } from 'lucide-react';
import { soundEngine } from '../utils/soundEngine';
import { MagneticButton, SpotlightBentoCard } from './DynamicUI';

interface ApexGameProps {
  bankroll: number;
  bet: number;
  onBalanceDelta: (delta: number, xpGain: number) => void;
}

/* ==========================================================================
   GAME 10: CYBER PLINKO (8-ROW ANIMATED PEG PYRAMID)
   ========================================================================== */

type PlinkoRisk = 'low' | 'medium' | 'high';

const PLINKO_BUCKETS: Record<PlinkoRisk, number[]> = {
  low: [5.6, 2.1, 1.1, 1.0, 0.5, 1.0, 1.1, 2.1, 5.6],
  medium: [13, 3.0, 1.3, 0.7, 0.4, 0.7, 1.3, 3.0, 13],
  high: [29, 4.0, 1.5, 0.3, 0.2, 0.3, 1.5, 4.0, 29],
};

export const CyberPlinkoGame: React.FC<ApexGameProps> = ({
  bankroll,
  bet,
  onBalanceDelta,
}) => {
  const [risk, setRisk] = useState<PlinkoRisk>('medium');
  const [dropping, setDropping] = useState(false);
  const [ballPath, setBallPath] = useState<{ x: number; y: number }[]>([]);
  const [landedBucket, setLandedBucket] = useState<number | null>(null);
  const [lastResult, setLastResult] = useState<string>(
    'Select Risk Tier & drop plasma balls down the 8-row quantum peg board!'
  );
  const [history, setHistory] = useState<number[]>([3.0, 0.7, 1.3, 13, 0.4]);

  const buckets = PLINKO_BUCKETS[risk];

  const dropBall = () => {
    if (dropping || bankroll < bet) return;
    soundEngine.play('chip');
    onBalanceDelta(-bet, 15);
    setDropping(true);
    setLandedBucket(null);

    // Simulate 8 independent left/right peg bounces -> slot 0..8 aligned to centered 9-bucket width
    const rows = 8;
    let rightCount = 0;
    const path: { x: number; y: number }[] = [{ x: 50, y: 8 }];

    for (let r = 1; r <= rows; r++) {
      const goRight = Math.random() < 0.5;
      if (goRight) rightCount++;
      const offsetCols = rightCount - r / 2;
      path.push({
        x: 50 + offsetCols * (100 / 9),
        y: 8 + (r / rows) * 82,
      });
    }

    setBallPath(path);
    const slot = rightCount;
    const mult = buckets[slot];
    const payout = Math.round(bet * mult);

    setTimeout(() => {
      setLandedBucket(slot);
      setHistory((prev) => [mult, ...prev].slice(0, 8));
      setDropping(false);
      if (mult >= 1) {
        soundEngine.play(mult >= 5 ? 'fanfare' : 'win');
      } else {
        soundEngine.play('fold');
      }
      onBalanceDelta(payout, Math.min(180, Math.round(mult * 18) + 10));
      setLastResult(
        `Landed in ${mult}× bucket — Payout $${payout.toLocaleString()} (${
          payout >= bet ? '+' : '-'
        }$${Math.abs(payout - bet).toLocaleString()})`
      );
    }, 950);
  };

  return (
    <SpotlightBentoCard tilt={false} className="p-6 flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-cyan-300">
            Arcade #10 · 8-Row Quantum Pyramid
          </span>
          <h3 className="text-xl font-bold text-white mt-0.5 flex items-center gap-2">
            <Triangle size={18} className="text-cyan-300" />
            <span>Cyber Plinko</span>
          </h3>
        </div>

        <div className="flex items-center gap-1.5">
          {(['low', 'medium', 'high'] as PlinkoRisk[]).map((r) => (
            <button
              key={r}
              type="button"
              disabled={dropping}
              onClick={() => {
                soundEngine.play('click');
                setRisk(r);
                setLandedBucket(null);
              }}
              className={`px-3 py-1.5 rounded-lg border font-mono text-xs font-bold uppercase cursor-pointer disabled:opacity-45 ${
                risk === r
                  ? r === 'high'
                    ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                    : r === 'medium'
                    ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                    : 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                  : 'bg-white/[0.04] border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Plinko Peg Pyramid Stage (Aligned Pyramid + 9 Buckets inside Shared Max-Width Column) */}
      <div className="rounded-2xl bg-[#040710] border border-white/10 p-4 overflow-hidden">
        <div className="relative w-full max-w-[460px] mx-auto h-[265px] flex flex-col justify-between">
          {/* 8 Rows of Glowing Pegs */}
          <div className="relative flex-1 flex flex-col justify-around items-center py-2">
            {Array.from({ length: 8 }).map((_, rowIdx) => (
              <div
                key={rowIdx}
                className="flex items-center justify-center"
                style={{ gap: '40px' }}
              >
                {Array.from({ length: rowIdx + 2 }).map((__, pegIdx) => (
                  <span
                    key={pegIdx}
                    className="w-2 h-2 rounded-full bg-cyan-300/80 shadow-[0_0_8px_rgba(34,211,238,0.65)]"
                  />
                ))}
              </div>
            ))}

            {/* Animated Falling Plasma Ball */}
            {ballPath.length > 0 && (
              <motion.div
                key={ballPath.map((p) => p.x.toFixed(1)).join('-')}
                initial={{
                  left: `${ballPath[0].x}%`,
                  top: `${ballPath[0].y}%`,
                  scale: 0.8,
                }}
                animate={{
                  left: ballPath.map((p) => `${p.x}%`),
                  top: ballPath.map((p) => `${p.y}%`),
                  scale: [0.9, 1.15, 1],
                }}
                transition={{ duration: 0.92, ease: 'easeInOut' }}
                className="absolute -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-amber-300 border-2 border-white shadow-[0_0_20px_#fbbf24]"
              />
            )}
          </div>

          {/* 9 Multiplier Landing Buckets Directly Beneath the 8th Peg Row */}
          <div className="grid grid-cols-9 gap-1.5 pt-2">
            {buckets.map((m, i) => {
              const hit = landedBucket === i;
              const hot = m >= 3;
              return (
                <div
                  key={i}
                  className={`py-1.5 rounded-lg text-center font-mono text-[10.5px] font-black border transition-all ${
                    hit
                      ? 'scale-110 bg-amber-400 text-slate-950 border-white shadow-[0_0_20px_#fbbf24]'
                      : hot
                      ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                      : m >= 1
                      ? 'bg-cyan-400/15 border-cyan-400/40 text-cyan-200'
                      : 'bg-white/[0.04] border-white/10 text-slate-400'
                  }`}
                >
                  {m}×
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <div className="text-xs font-semibold text-slate-200">{lastResult}</div>
          <div className="flex items-center gap-1 flex-wrap">
            {history.map((h, idx) => (
              <span
                key={`${h}-${idx}`}
                className={`px-1.5 py-0.5 rounded font-mono text-[9.5px] font-bold border ${
                  h >= 2
                    ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                    : 'bg-white/[0.04] border-white/10 text-slate-400'
                }`}
              >
                {h}×
              </span>
            ))}
          </div>
        </div>

        <MagneticButton>
          <div className="cyber-btn-wrap">
            <button
              type="button"
              disabled={dropping || bankroll < bet}
              onClick={dropBall}
              className="cyber-btn-primary"
            >
              <CircleDot size={15} />
              <span>{dropping ? 'Dropping...' : `Drop Plasma Ball ($${bet.toLocaleString()})`}</span>
            </button>
          </div>
        </MagneticButton>
      </div>
    </SpotlightBentoCard>
  );
};

/* ==========================================================================
   GAME 11: ROYAL EUROPEAN ROULETTE (SINGLE-ZERO 0..36)
   ========================================================================== */

const RED_NUMS = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

type RouletteBetType = 'red' | 'black' | 'even' | 'odd' | 'd1' | 'd2' | 'd3' | 'zero';

const ROULETTE_BETS: { id: RouletteBetType; label: string; mult: number; style: string }[] = [
  { id: 'red', label: 'RED (2×)', mult: 2, style: 'bg-rose-600/25 border-rose-400/55 text-rose-200' },
  { id: 'black', label: 'BLACK (2×)', mult: 2, style: 'bg-slate-800/80 border-slate-500/60 text-slate-100' },
  { id: 'even', label: 'EVEN (2×)', mult: 2, style: 'bg-cyan-500/15 border-cyan-400/45 text-cyan-200' },
  { id: 'odd', label: 'ODD (2×)', mult: 2, style: 'bg-indigo-500/15 border-indigo-400/45 text-indigo-200' },
  { id: 'd1', label: '1–12 (3×)', mult: 3, style: 'bg-white/[0.05] border-white/15 text-slate-200' },
  { id: 'd2', label: '13–24 (3×)', mult: 3, style: 'bg-white/[0.05] border-white/15 text-slate-200' },
  { id: 'd3', label: '25–36 (3×)', mult: 3, style: 'bg-white/[0.05] border-white/15 text-slate-200' },
  { id: 'zero', label: 'ZERO 0 (35×)', mult: 35, style: 'bg-emerald-500/25 border-emerald-400/65 text-emerald-200' },
];

export const RoyalRouletteGame: React.FC<ApexGameProps> = ({
  bankroll,
  bet,
  onBalanceDelta,
}) => {
  const [selectedBet, setSelectedBet] = useState<RouletteBetType>('red');
  const [spinning, setSpinning] = useState(false);
  const [wheelAngle, setWheelAngle] = useState(0);
  const [landedNum, setLandedNum] = useState<number | null>(null);
  const [recentNums, setRecentNums] = useState<number[]>([17, 32, 0, 8, 23, 14]);
  const [message, setMessage] = useState('Pick a Roulette market & spin the European 0–36 wheel!');

  const spinRoulette = () => {
    if (spinning || bankroll < bet) return;
    soundEngine.play('allin');
    onBalanceDelta(-bet, 15);
    setSpinning(true);

    const outcome = Math.floor(Math.random() * 37); // 0..36
    const nextAngle = wheelAngle + 1440 + Math.floor(Math.random() * 360);
    setWheelAngle(nextAngle);

    setTimeout(() => {
      setLandedNum(outcome);
      setRecentNums((prev) => [outcome, ...prev].slice(0, 10));
      setSpinning(false);

      const isRed = RED_NUMS.has(outcome);
      const isBlack = outcome !== 0 && !isRed;
      let won = false;
      if (selectedBet === 'red') won = isRed;
      else if (selectedBet === 'black') won = isBlack;
      else if (selectedBet === 'even') won = outcome !== 0 && outcome % 2 === 0;
      else if (selectedBet === 'odd') won = outcome % 2 === 1;
      else if (selectedBet === 'd1') won = outcome >= 1 && outcome <= 12;
      else if (selectedBet === 'd2') won = outcome >= 13 && outcome <= 24;
      else if (selectedBet === 'd3') won = outcome >= 25 && outcome <= 36;
      else if (selectedBet === 'zero') won = outcome === 0;

      const colorName = outcome === 0 ? 'GREEN' : isRed ? 'RED' : 'BLACK';
      const spec = ROULETTE_BETS.find((b) => b.id === selectedBet)!;

      if (won) {
        const payout = bet * spec.mult;
        soundEngine.play(spec.mult >= 3 ? 'fanfare' : 'win');
        onBalanceDelta(payout, spec.mult >= 35 ? 250 : spec.mult * 25);
        setMessage(`Ball landed on ${outcome} ${colorName}! YOU WIN $${payout.toLocaleString()}!`);
      } else {
        soundEngine.play('fold');
        setMessage(`Ball landed on ${outcome} ${colorName}. Spin again!`);
      }
    }, 2100);
  };

  return (
    <SpotlightBentoCard tilt={false} className="p-6 flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-emerald-300">
            Arcade #11 · European Single-Zero Wheel
          </span>
          <h3 className="text-xl font-bold text-white mt-0.5 flex items-center gap-2">
            <Disc size={18} className="text-amber-300" />
            <span>Royal Cyber Roulette</span>
          </h3>
        </div>

        <div className="flex items-center gap-1 flex-wrap">
          {recentNums.map((n, i) => (
            <span
              key={`${n}-${i}`}
              className={`w-7 h-7 rounded-lg font-mono text-[11px] font-black flex items-center justify-center border ${
                n === 0
                  ? 'bg-emerald-500/30 border-emerald-400 text-emerald-200'
                  : RED_NUMS.has(n)
                  ? 'bg-rose-600/35 border-rose-400/60 text-rose-100'
                  : 'bg-slate-900 border-white/20 text-slate-200'
              }`}
            >
              {n}
            </span>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[220px_1fr] gap-5 items-center">
        {/* Holographic Spinning Roulette Wheel */}
        <div className="flex flex-col items-center gap-3">
          <div className="relative w-48 h-48 flex items-center justify-center">
            <div className="absolute -top-2 z-20 w-0 h-0 border-l-[8px] border-r-[8px] border-t-[13px] border-l-transparent border-r-transparent border-t-amber-300 drop-shadow-[0_0_8px_#fbbf24]" />
            <div
              className="w-full h-full rounded-full border-4 border-amber-300/60 shadow-[0_0_40px_rgba(251,191,36,0.22)] relative flex items-center justify-center"
              style={{
                transform: `rotate(${wheelAngle}deg)`,
                transition: 'transform 2.05s cubic-bezier(0.14, 0.85, 0.18, 1)',
                background:
                  'conic-gradient(#10b981 0% 3%, #e11d48 3% 8%, #0f172a 8% 13%, #e11d48 13% 19%, #0f172a 19% 25%, #e11d48 25% 31%, #0f172a 31% 37%, #e11d48 37% 43%, #0f172a 43% 49%, #e11d48 49% 55%, #0f172a 55% 61%, #e11d48 61% 67%, #0f172a 67% 73%, #e11d48 73% 79%, #0f172a 79% 85%, #e11d48 85% 92%, #0f172a 92% 100%)',
              }}
            >
              <div className="w-24 h-24 rounded-full bg-[#060913] border-2 border-amber-300/50 flex flex-col items-center justify-center shadow-inner">
                {spinning ? (
                  <Sparkles size={22} className="text-cyan-300 animate-spin" />
                ) : landedNum !== null ? (
                  <>
                    <span className="font-mono text-2xl font-black text-white">
                      {landedNum}
                    </span>
                    <span className="font-mono text-[9px] font-bold uppercase text-amber-300">
                      {landedNum === 0 ? 'GREEN' : RED_NUMS.has(landedNum) ? 'RED' : 'BLACK'}
                    </span>
                  </>
                ) : (
                  <Trophy size={20} className="text-amber-300" />
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Betting Board + Spin CTA */}
        <div className="flex flex-col gap-3.5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {ROULETTE_BETS.map((b) => {
              const active = selectedBet === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  disabled={spinning}
                  onClick={() => {
                    soundEngine.play('click');
                    setSelectedBet(b.id);
                  }}
                  className={`py-3 px-2.5 rounded-xl border font-mono text-xs font-black transition cursor-pointer disabled:opacity-45 ${
                    b.style
                  } ${
                    active
                      ? 'ring-2 ring-cyan-300 scale-[1.03] shadow-[0_0_18px_rgba(34,211,238,0.28)]'
                      : 'opacity-75 hover:opacity-100'
                  }`}
                >
                  {b.label}
                </button>
              );
            })}
          </div>

          <div className="p-3 rounded-xl bg-black/45 border border-white/10 text-xs font-semibold text-slate-200">
            {message}
          </div>

          <div className="flex justify-end">
            <MagneticButton>
              <div className="cyber-btn-wrap">
                <button
                  type="button"
                  disabled={spinning || bankroll < bet}
                  onClick={spinRoulette}
                  className="cyber-btn-primary"
                >
                  <Disc size={15} />
                  <span>{spinning ? 'Spinning Wheel...' : `Spin Roulette ($${bet.toLocaleString()})`}</span>
                </button>
              </div>
            </MagneticButton>
          </div>
        </div>
      </div>
    </SpotlightBentoCard>
  );
};
