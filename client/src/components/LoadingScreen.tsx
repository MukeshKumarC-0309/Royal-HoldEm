import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Spade } from 'lucide-react';
import { SuitIcon } from './PlayingCard';

interface LoadingScreenProps {
  message?: string;
  onComplete?: () => void;
  durationMs?: number;
}

const LOADING_STEPS = [
  'Initializing cryptographic 52-card engine',
  'Calibrating spatial felt & glass shaders',
  'Syncing real-time ledger & elimination protocol',
  'Establishing live dealer uplink',
];

const ROYAL_FLUSH = [
  { rank: '10', suit: 'spades' as const, x: -74, y: 12, rot: -16 },
  { rank: 'J', suit: 'spades' as const, x: -38, y: 4, rot: -8 },
  { rank: 'Q', suit: 'spades' as const, x: 0, y: 0, rot: 0 },
  { rank: 'K', suit: 'spades' as const, x: 38, y: 4, rot: 8 },
  { rank: 'A', suit: 'spades' as const, x: 74, y: 12, rot: 16 },
];

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  message,
  onComplete,
  durationMs = 1950,
}) => {
  const [progress, setProgress] = useState(0);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const start = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const ratio = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - ratio, 2.3);
      setProgress(Math.round(eased * 100));

      if (ratio < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        setFading(true);
        setTimeout(() => {
          onComplete?.();
        }, 420);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [durationMs, onComplete]);

  const stepIndex = Math.min(
    LOADING_STEPS.length - 1,
    Math.floor((progress / 100) * LOADING_STEPS.length)
  );

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: fading ? 0 : 1 }}
      transition={{ duration: 0.42, ease: 'easeOut' }}
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-[#040509] ${
        fading ? 'pointer-events-none' : ''
      }`}
    >
      {/* Spatial Cyan + Indigo Aura */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(50% 45% at 50% 42%, rgba(34,211,238,0.13) 0%, rgba(99,102,241,0.08) 45%, transparent 78%)',
        }}
      />

      {/* Concentric Cyber Orbital Rings */}
      <div className="absolute w-[420px] h-[420px] rounded-full border border-cyan-400/10 animate-[spin_28s_linear_infinite] pointer-events-none">
        <div className="absolute -top-1 left-1/2 w-2 h-2 rounded-full bg-cyan-400/70 shadow-[0_0_12px_#22d3ee]" />
      </div>
      <div className="absolute w-[310px] h-[310px] rounded-full border border-white/[0.06] animate-[spin_18s_linear_infinite_reverse] pointer-events-none" />

      <div className="relative z-10 flex flex-col items-center gap-8 w-[min(440px,88vw)]">
        {/* 5-Card Royal Flush Spatial Fan */}
        <div className="relative h-32 w-64 flex items-center justify-center">
          {ROYAL_FLUSH.map((c, idx) => (
            <motion.div
              key={c.rank}
              initial={{ opacity: 0, y: 28, scale: 0.75, rotate: 0, x: 0 }}
              animate={{
                opacity: 1,
                y: c.y,
                x: c.x,
                rotate: c.rot,
                scale: 1,
              }}
              transition={{
                type: 'spring',
                stiffness: 220,
                damping: 20,
                delay: idx * 0.08,
              }}
              className="absolute w-[72px] h-[102px] rounded-xl bg-gradient-to-br from-[#ffffff] via-[#f8fafc] to-[#e2e8f0] border border-cyan-300/40 shadow-[0_18px_40px_rgba(0,0,0,0.85),0_0_20px_rgba(34,211,238,0.16)] flex items-center justify-center text-[#090d16]"
            >
              <div className="absolute top-1.5 left-1.5 flex flex-col items-center leading-none">
                <span className="text-[12px] font-extrabold tracking-tight font-mono">
                  {c.rank}
                </span>
                <SuitIcon suit={c.suit} className="w-2.5 h-2.5 mt-0.5" />
              </div>

              <div
                className={`flex items-center justify-center ${
                  c.rank === 'A'
                    ? 'w-9 h-9 rounded-full border border-cyan-500/40 bg-cyan-500/10'
                    : ''
                }`}
              >
                <SuitIcon suit={c.suit} className="w-6 h-6" />
              </div>

              <div className="absolute bottom-1.5 right-1.5 flex flex-col items-center leading-none rotate-180">
                <span className="text-[12px] font-extrabold tracking-tight font-mono">
                  {c.rank}
                </span>
                <SuitIcon suit={c.suit} className="w-2.5 h-2.5 mt-0.5" />
              </div>
            </motion.div>
          ))}
        </div>

        {/* Sleek Brand Lockup */}
        <div className="flex flex-col items-center text-center gap-2">
          <div className="w-11 h-11 rounded-2xl bg-white/[0.06] border border-white/15 backdrop-blur-xl flex items-center justify-center shadow-[0_0_24px_rgba(34,211,238,0.22)]">
            <Spade size={20} className="text-cyan-300" />
          </div>
          <h1
            className="text-3xl sm:text-4xl font-bold tracking-[0.22em] text-white"
            style={{ fontFamily: "'Space Grotesk', sans-serif" }}
          >
            ROYAL<span className="text-cyan-400">//</span>HOLD&apos;EM
          </h1>
          <p className="text-[11px] font-semibold tracking-[0.28em] text-slate-400 uppercase">
            Spatial Multiplayer Poker Engine
          </p>
        </div>

        {/* Minimal Apple-Style Progress Capsule */}
        <div className="w-full flex flex-col gap-2.5">
          <div className="w-full h-1.5 rounded-full bg-white/[0.07] overflow-hidden border border-white/[0.08]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-sky-300 to-indigo-400 shadow-[0_0_16px_rgba(34,211,238,0.8)] transition-[width] duration-75"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="truncate">{message || LOADING_STEPS[stepIndex]}</span>
            <span className="font-mono font-bold text-cyan-300">{progress}%</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
