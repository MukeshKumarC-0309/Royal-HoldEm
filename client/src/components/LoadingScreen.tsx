import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Cpu, Lock, Radio, Spade } from 'lucide-react';
import { SuitIcon } from './PlayingCard';

interface LoadingScreenProps {
  message?: string;
  onComplete?: () => void;
  durationMs?: number;
}

const LOADING_STEPS = [
  'Seeding cryptographic 52-card shuffle',
  'Rendering 3D spatial arena & glass shaders',
  'Loading 8 poker modes & custom rule engine',
  'Opening 6-max real-time dealer uplink',
];

const ROYAL_FLUSH = [
  { rank: '10', suit: 'spades' as const, x: -84, y: 14, rot: -16, flipAt: 14 },
  { rank: 'J', suit: 'spades' as const, x: -42, y: 5, rot: -8, flipAt: 30 },
  { rank: 'Q', suit: 'spades' as const, x: 0, y: 0, rot: 0, flipAt: 46 },
  { rank: 'K', suit: 'spades' as const, x: 42, y: 5, rot: 8, flipAt: 64 },
  { rank: 'A', suit: 'spades' as const, x: 84, y: 14, rot: 16, flipAt: 82 },
];

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  message,
  onComplete,
  durationMs = 2100,
}) => {
  const [progress, setProgress] = useState(0);
  const [fading, setFading] = useState(false);

  const barRef = useRef<HTMLDivElement | null>(null);
  const glowTipRef = useRef<HTMLDivElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const start = performance.now();
    let frameId = 0;
    let holdTimer: ReturnType<typeof setTimeout> | null = null;
    let doneTimer: ReturnType<typeof setTimeout> | null = null;
    let lastInt = -1;

    const tick = (now: number) => {
      const elapsed = now - start;
      const raw = Math.min(1, elapsed / durationMs);
      const eased = easeInOutCubic(raw);

      // Update bar fill at full native display refresh rate (GPU transform, zero transition lag)
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${eased})`;
      }
      if (glowTipRef.current) {
        glowTipRef.current.style.left = `${eased * 100}%`;
      }

      const pct = Math.min(100, Math.round(eased * 100));
      if (pct !== lastInt) {
        lastInt = pct;
        setProgress(pct);
      }

      if (raw < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        setProgress(100);
        if (barRef.current) barRef.current.style.transform = 'scaleX(1)';
        holdTimer = setTimeout(() => {
          setFading(true);
          doneTimer = setTimeout(() => {
            onCompleteRef.current?.();
          }, 420);
        }, 160);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frameId);
      if (holdTimer) clearTimeout(holdTimer);
      if (doneTimer) clearTimeout(doneTimer);
    };
  }, [durationMs]);

  const stepIndex = Math.min(
    LOADING_STEPS.length - 1,
    Math.floor((progress / 100) * LOADING_STEPS.length)
  );

  return (
    <motion.div
      initial={{ opacity: 1, scale: 1 }}
      animate={{
        opacity: fading ? 0 : 1,
        scale: fading ? 1.035 : 1,
        filter: fading ? 'blur(8px)' : 'blur(0px)',
      }}
      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-[#03050a] overflow-hidden ${
        fading ? 'pointer-events-none' : ''
      }`}
    >
      {/* Spatial Cyan + Indigo Atmospheric Glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(55% 48% at 50% 42%, rgba(34,211,238,0.16) 0%, rgba(99,102,241,0.09) 45%, transparent 78%)',
        }}
      />

      {/* 3D Perspective Cyber Horizon Floor */}
      <div
        className="absolute inset-x-[-20%] bottom-[-8%] h-[48vh] opacity-40 pointer-events-none"
        style={{
          transform: 'perspective(820px) rotateX(68deg)',
          transformOrigin: '50% 100%',
          backgroundImage:
            'linear-gradient(to right, rgba(34,211,238,0.2) 1px, transparent 1px), linear-gradient(to bottom, rgba(34,211,238,0.2) 1px, transparent 1px)',
          backgroundSize: '84px 64px',
          maskImage: 'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.95) 55%, black 100%)',
          WebkitMaskImage:
            'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.95) 55%, black 100%)',
        }}
      />

      {/* Dual Counter-Rotating Orbital Telemetry Rings */}
      <div className="absolute w-[460px] h-[460px] rounded-full border border-cyan-400/12 animate-[spin_26s_linear_infinite] pointer-events-none">
        <div className="absolute -top-1 left-1/2 w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_14px_#22d3ee]" />
        <div className="absolute -bottom-1 left-1/2 w-1.5 h-1.5 rounded-full bg-indigo-400 shadow-[0_0_10px_#818cf8]" />
      </div>
      <div className="absolute w-[330px] h-[330px] rounded-full border border-dashed border-white/[0.08] animate-[spin_18s_linear_infinite_reverse] pointer-events-none" />

      <div className="relative z-10 flex flex-col items-center gap-8 w-[min(480px,90vw)]">
        {/* 5-Card Royal Flush Sequential 3D Deal & Flip Choreography */}
        <div
          className="relative h-36 w-72 flex items-center justify-center"
          style={{ perspective: '1100px' }}
        >
          {ROYAL_FLUSH.map((c, idx) => {
            const isFlipped = progress >= c.flipAt;
            return (
              <motion.div
                key={c.rank}
                initial={{ opacity: 0, y: -40, scale: 0.6, x: 0, rotate: 0 }}
                animate={{
                  opacity: 1,
                  y: isFlipped ? c.y - 4 : c.y + 4,
                  x: c.x,
                  rotate: c.rot,
                  scale: 1,
                }}
                transition={{
                  type: 'spring',
                  stiffness: 240,
                  damping: 20,
                  delay: idx * 0.06,
                }}
                className="absolute w-[74px] h-[106px]"
                style={{ transformStyle: 'preserve-3d' }}
              >
                <motion.div
                  animate={{ rotateY: isFlipped ? 0 : 180 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                  className="relative w-full h-full"
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  {/* Card Back (Visible before sequential flip) */}
                  <div
                    className="absolute inset-0 rounded-xl p-1 bg-slate-100 shadow-[0_14px_34px_rgba(0,0,0,0.8)]"
                    style={{
                      backfaceVisibility: 'hidden',
                      transform: 'rotateY(180deg)',
                    }}
                  >
                    <div className="w-full h-full rounded-lg bg-gradient-to-br from-[#121a2d] to-[#060911] border border-cyan-400/50 flex items-center justify-center">
                      <div className="w-6 h-6 rounded-full border border-cyan-400/60 flex items-center justify-center">
                        <SuitIcon suit="spades" className="w-3 h-3 text-cyan-300" />
                      </div>
                    </div>
                  </div>

                  {/* Card Front (Reveals with cyan aura when flipped) */}
                  <div
                    className={`absolute inset-0 rounded-xl bg-gradient-to-br from-[#ffffff] via-[#f8fafc] to-[#e2e8f0] border flex items-center justify-center text-[#090d16] transition-shadow duration-300 ${
                      isFlipped
                        ? 'border-cyan-300/65 shadow-[0_18px_40px_rgba(0,0,0,0.85),0_0_24px_rgba(34,211,238,0.28)]'
                        : 'border-white/20'
                    }`}
                    style={{ backfaceVisibility: 'hidden' }}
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
                          ? 'w-10 h-10 rounded-full border border-cyan-500/45 bg-cyan-500/10'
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
                  </div>
                </motion.div>
              </motion.div>
            );
          })}
        </div>

        {/* Sleek Brand Lockup */}
        <div className="flex flex-col items-center text-center gap-2">
          <div className="w-11 h-11 rounded-2xl bg-white/[0.06] border border-cyan-400/30 backdrop-blur-xl flex items-center justify-center shadow-[0_0_28px_rgba(34,211,238,0.25)]">
            <Spade size={20} className="text-cyan-300" />
          </div>
          <h1
            className="text-3xl sm:text-4xl font-bold tracking-[0.22em] text-white"
            style={{ fontFamily: "'Space Grotesk', sans-serif" }}
          >
            ROYAL CLUB
          </h1>
          <p className="text-[11px] font-mono font-semibold tracking-[0.26em] text-cyan-300/80 uppercase">
            Spatial Poker Arena · 6-Max
          </p>
        </div>

        {/* Smooth 60fps Hardware Telemetry Progress Bar */}
        <div className="w-full flex flex-col gap-3">
          <div className="relative w-full h-2 rounded-full bg-white/[0.07] overflow-hidden border border-white/[0.09]">
            <div
              ref={barRef}
              className="h-full w-full origin-left rounded-full bg-gradient-to-r from-cyan-400 via-sky-300 to-indigo-400 shadow-[0_0_18px_rgba(34,211,238,0.85)] will-change-transform"
              style={{ transform: 'scaleX(0)' }}
            />
            <div
              ref={glowTipRef}
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-white blur-[2px] opacity-90 pointer-events-none"
              style={{ left: '0%' }}
            />
          </div>

          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="truncate">{message || LOADING_STEPS[stepIndex]}</span>
            <span className="font-mono font-bold text-cyan-300 tabular-nums w-10 text-right">
              {progress}%
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1">
            {[
              { icon: <Lock size={11} />, label: 'RNG SHUFFLE', active: progress >= 18 },
              { icon: <Cpu size={11} />, label: '8 VARIANTS', active: progress >= 52 },
              { icon: <Radio size={11} />, label: 'LIVE UPLINK', active: progress >= 85 },
            ].map((pill) => (
              <div
                key={pill.label}
                className={`flex items-center justify-center gap-1.5 py-1.5 rounded-xl border text-[10px] font-mono font-semibold transition-all duration-300 ${
                  pill.active
                    ? 'bg-cyan-400/10 border-cyan-400/35 text-cyan-200'
                    : 'bg-white/[0.02] border-white/[0.06] text-slate-600'
                }`}
              >
                {pill.icon}
                <span>{pill.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
};
