import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Cpu, Lock, Radio, Sparkles, Spade, Volume2 } from 'lucide-react';
import { SuitIcon } from './PlayingCard';

interface LoadingScreenProps {
  message?: string;
  onComplete?: () => void;
  durationMs?: number;
}

const LOADING_STEPS = [
  'Seeding cryptographic 52-card shuffle & anti-cheat RNG',
  'Compiling 3D spatial shaders & glass refraction pipeline',
  'Booting Monte Carlo equity engine & 9 arcade modules',
  'Synchronizing 6-max real-time dealer WebSocket uplink',
];

const ROYAL_FLUSH = [
  { rank: '10', suit: 'spades' as const, x: -96, y: 16, rot: -18, flipAt: 12 },
  { rank: 'J', suit: 'spades' as const, x: -48, y: 6, rot: -9, flipAt: 28 },
  { rank: 'Q', suit: 'spades' as const, x: 0, y: 0, rot: 0, flipAt: 45 },
  { rank: 'K', suit: 'spades' as const, x: 48, y: 6, rot: 9, flipAt: 62 },
  { rank: 'A', suit: 'spades' as const, x: 96, y: 16, rot: 18, flipAt: 78 },
];

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  message,
  onComplete,
  durationMs = 2300,
}) => {
  const [progress, setProgress] = useState(0);
  const [fading, setFading] = useState(false);

  const barRef = useRef<HTMLDivElement | null>(null);
  const glowTipRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const skippedRef = useRef(false);

  // Subtle ambient drifting gold/cyan embers canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const embers = Array.from({ length: 42 }, (_, idx) => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 0.8 + Math.random() * 2.1,
      vy: -0.25 - Math.random() * 0.65,
      vx: (Math.random() - 0.5) * 0.25,
      alpha: 0.18 + Math.random() * 0.45,
      gold: idx % 3 === 0,
    }));

    let raf = 0;
    const loop = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const e of embers) {
        e.x += e.vx;
        e.y += e.vy;
        if (e.y < -10) {
          e.y = canvas.height + 10;
          e.x = Math.random() * canvas.width;
        }
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
        ctx.fillStyle = e.gold
          ? `rgba(251, 191, 36, ${e.alpha})`
          : `rgba(34, 211, 238, ${e.alpha})`;
        ctx.fill();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  // Smooth 60fps 0->100 progress animation
  useEffect(() => {
    const start = performance.now();
    let frameId = 0;
    let holdTimer: ReturnType<typeof setTimeout> | null = null;
    let doneTimer: ReturnType<typeof setTimeout> | null = null;
    let lastInt = -1;

    const finishOut = () => {
      setFading(true);
      doneTimer = setTimeout(() => {
        onCompleteRef.current?.();
      }, 420);
    };

    const tick = (now: number) => {
      if (skippedRef.current) return;
      const elapsed = now - start;
      const raw = Math.min(1, elapsed / durationMs);
      const eased = easeInOutCubic(raw);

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
        holdTimer = setTimeout(finishOut, 220);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frameId);
      if (holdTimer) clearTimeout(holdTimer);
      if (doneTimer) clearTimeout(doneTimer);
    };
  }, [durationMs]);

  const handleSkip = () => {
    if (progress < 25 || skippedRef.current || fading) return;
    skippedRef.current = true;
    setProgress(100);
    if (barRef.current) barRef.current.style.transform = 'scaleX(1)';
    setFading(true);
    setTimeout(() => onCompleteRef.current?.(), 320);
  };

  const stepIndex = Math.min(
    LOADING_STEPS.length - 1,
    Math.floor((progress / 100) * LOADING_STEPS.length)
  );
  const royalComplete = progress >= 82;

  return (
    <motion.div
      initial={{ opacity: 1, scale: 1 }}
      animate={{
        opacity: fading ? 0 : 1,
        scale: fading ? 1.04 : 1,
        filter: fading ? 'blur(10px)' : 'blur(0px)',
      }}
      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
      onClick={handleSkip}
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-[#02040a] overflow-hidden select-none ${
        fading ? 'pointer-events-none' : progress >= 25 ? 'cursor-pointer' : ''
      }`}
    >
      {/* Live Particle Ember Field */}
      <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none opacity-80" />

      {/* Dual Spatial Atmospheric Halo */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `
            radial-gradient(50% 42% at 50% 38%, rgba(34,211,238,0.18) 0%, rgba(99,102,241,0.09) 42%, transparent 76%),
            radial-gradient(35% 30% at 50% 62%, rgba(251,191,36,0.08) 0%, transparent 72%)
          `,
        }}
      />

      {/* 3D Perspective Cyber Arena Floor */}
      <div
        className="absolute inset-x-[-20%] bottom-[-8%] h-[48vh] opacity-45 pointer-events-none"
        style={{
          transform: 'perspective(820px) rotateX(68deg)',
          transformOrigin: '50% 100%',
          backgroundImage:
            'linear-gradient(to right, rgba(34,211,238,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(34,211,238,0.22) 1px, transparent 1px)',
          backgroundSize: '84px 64px',
          maskImage: 'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.95) 55%, black 100%)',
          WebkitMaskImage:
            'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.95) 55%, black 100%)',
          animation: 'cyberFloorDrift 14s linear infinite',
        }}
      />

      {/* Triple Counter-Rotating Orbital Telemetry Rings */}
      <div className="absolute w-[520px] h-[520px] rounded-full border border-cyan-400/12 animate-[spin_28s_linear_infinite] pointer-events-none">
        <div className="absolute -top-1 left-1/2 w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_16px_#22d3ee]" />
        <div className="absolute -bottom-1 left-1/2 w-1.5 h-1.5 rounded-full bg-amber-400 shadow-[0_0_12px_#fbbf24]" />
      </div>
      <div className="absolute w-[380px] h-[380px] rounded-full border border-dashed border-white/[0.09] animate-[spin_19s_linear_infinite_reverse] pointer-events-none" />
      <div className="absolute w-[240px] h-[240px] rounded-full border border-indigo-400/12 animate-[spin_13s_linear_infinite] pointer-events-none" />

      <div className="relative z-10 flex flex-col items-center gap-7 w-[min(520px,92vw)]">
        {/* 5-Card Royal Flush Sequential 3D Deal & Holographic Flip */}
        <div className="relative flex flex-col items-center">
          <div
            className="relative h-36 w-80 flex items-center justify-center"
            style={{ perspective: '1200px' }}
          >
            {ROYAL_FLUSH.map((c, idx) => {
              const isFlipped = progress >= c.flipAt;
              return (
                <motion.div
                  key={c.rank}
                  initial={{ opacity: 0, y: -48, scale: 0.55, x: 0, rotate: 0 }}
                  animate={{
                    opacity: 1,
                    y: isFlipped ? c.y - 6 : c.y + 4,
                    x: c.x,
                    rotate: c.rot,
                    scale: royalComplete ? 1.04 : 1,
                  }}
                  transition={{
                    type: 'spring',
                    stiffness: 240,
                    damping: 20,
                    delay: idx * 0.055,
                  }}
                  className="absolute w-[76px] h-[110px]"
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  <motion.div
                    animate={{ rotateY: isFlipped ? 0 : 180 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                    className="relative w-full h-full"
                    style={{ transformStyle: 'preserve-3d' }}
                  >
                    {/* Card Back */}
                    <div
                      className="absolute inset-0 rounded-xl p-1 bg-slate-100 shadow-[0_14px_34px_rgba(0,0,0,0.85)]"
                      style={{
                        backfaceVisibility: 'hidden',
                        transform: 'rotateY(180deg)',
                      }}
                    >
                      <div className="w-full h-full rounded-lg bg-gradient-to-br from-[#141e36] to-[#050811] border border-cyan-400/55 flex items-center justify-center">
                        <div className="w-7 h-7 rounded-full border border-cyan-400/65 flex items-center justify-center shadow-[0_0_12px_rgba(34,211,238,0.3)]">
                          <SuitIcon suit="spades" className="w-3.5 h-3.5 text-cyan-300" />
                        </div>
                      </div>
                    </div>

                    {/* Card Front with Holographic Foil Border */}
                    <div
                      className={`absolute inset-0 rounded-xl bg-gradient-to-br from-[#ffffff] via-[#f8fafc] to-[#e2e8f0] border flex items-center justify-center text-[#090d16] overflow-hidden transition-all duration-300 ${
                        royalComplete
                          ? 'border-amber-300/90 shadow-[0_18px_44px_rgba(0,0,0,0.9),0_0_28px_rgba(251,191,36,0.38)]'
                          : isFlipped
                          ? 'border-cyan-300/75 shadow-[0_18px_40px_rgba(0,0,0,0.85),0_0_24px_rgba(34,211,238,0.3)]'
                          : 'border-white/20'
                      }`}
                      style={{ backfaceVisibility: 'hidden' }}
                    >
                      {/* Diagonal Metallic Sheen */}
                      {isFlipped && (
                        <div
                          className="absolute inset-0 pointer-events-none opacity-45"
                          style={{
                            background:
                              'linear-gradient(125deg, transparent 30%, rgba(255,255,255,0.85) 48%, rgba(34,211,238,0.25) 54%, transparent 70%)',
                          }}
                        />
                      )}

                      <div className="absolute top-1.5 left-1.5 flex flex-col items-center leading-none">
                        <span className="text-[12px] font-extrabold tracking-tight font-mono">
                          {c.rank}
                        </span>
                        <SuitIcon suit={c.suit} className="w-2.5 h-2.5 mt-0.5" />
                      </div>

                      <div
                        className={`flex items-center justify-center ${
                          c.rank === 'A'
                            ? 'w-10 h-10 rounded-full border border-amber-500/55 bg-amber-400/10'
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

          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: royalComplete ? 1 : 0, y: royalComplete ? 0 : 6 }}
            className="mt-2 inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/45 text-[10px] font-mono font-bold tracking-[0.2em] text-amber-200 uppercase"
          >
            <Sparkles size={11} className="text-amber-300" />
            <span>ROYAL FLUSH · ARENA READY</span>
          </motion.div>
        </div>

        {/* Brand Lockup */}
        <div className="flex flex-col items-center text-center gap-1.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-cyan-400/20 to-indigo-500/15 border border-cyan-400/40 backdrop-blur-xl flex items-center justify-center shadow-[0_0_32px_rgba(34,211,238,0.28)]">
            <Spade size={20} className="text-cyan-300" />
          </div>
          <h1
            className="text-3xl sm:text-4xl font-bold tracking-[0.22em] text-white"
            style={{ fontFamily: "'Space Grotesk', sans-serif" }}
          >
            ROYAL CLUB
          </h1>
          <p className="text-[11px] font-mono font-semibold tracking-[0.26em] text-cyan-300/80 uppercase">
            Spatial Poker · Pro Academy · 9 Arcade Modes
          </p>
        </div>

        {/* 60fps Hardware Progress Bar + Live Subsystem Checklist */}
        <div className="w-full flex flex-col gap-3">
          <div className="relative w-full h-2.5 rounded-full bg-white/[0.06] overflow-hidden border border-white/[0.1] p-[1px]">
            <div
              ref={barRef}
              className="h-full w-full origin-left rounded-full bg-gradient-to-r from-cyan-400 via-sky-300 to-amber-300 shadow-[0_0_20px_rgba(34,211,238,0.9)] will-change-transform"
              style={{ transform: 'scaleX(0)' }}
            />
            <div
              ref={glowTipRef}
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-white blur-[2px] opacity-95 pointer-events-none"
              style={{ left: '0%' }}
            />
          </div>

          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="truncate font-medium">{message || LOADING_STEPS[stepIndex]}</span>
            <span className="font-mono font-black text-cyan-300 tabular-nums text-sm w-12 text-right">
              {progress}%
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-0.5">
            {[
              { icon: <Lock size={11} />, label: 'RNG SHUFFLE', active: progress >= 15 },
              { icon: <Cpu size={11} />, label: 'EQUITY CORE', active: progress >= 42 },
              { icon: <Volume2 size={11} />, label: 'AUDIO SYNTH', active: progress >= 68 },
              { icon: <Radio size={11} />, label: '6-MAX UPLINK', active: progress >= 88 },
            ].map((pill) => (
              <div
                key={pill.label}
                className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-xl border text-[9.5px] font-mono font-bold transition-all duration-300 ${
                  pill.active
                    ? 'bg-cyan-400/12 border-cyan-400/40 text-cyan-200 shadow-[0_0_14px_rgba(34,211,238,0.12)]'
                    : 'bg-white/[0.02] border-white/[0.06] text-slate-600'
                }`}
              >
                {pill.active ? <Check size={10} className="text-emerald-300" /> : pill.icon}
                <span>{pill.label}</span>
              </div>
            ))}
          </div>

          <div className="text-center text-[10px] font-mono text-slate-500 h-4">
            {progress >= 25 && progress < 100 ? 'Click anywhere to enter immediately' : ''}
          </div>
        </div>
      </div>
    </motion.div>
  );
};
