import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Crown, Sparkles, Zap } from 'lucide-react';
import { SuitIcon } from '../components/PlayingCard';
import type { PortalTransitionStyle } from './types';

interface BlackjackPortalTransitionProps {
  active: boolean;
  direction: 'enter' | 'exit';
  style: PortalTransitionStyle;
  reducedMotion?: boolean;
  onMidpointSwap: () => void;
  onComplete: () => void;
}

const TELEMETRY_ENTER = [
  'OPENING QUANTUM VAULT IRIS...',
  'SYNCHRONIZING 8-DECK PROVABLY FAIR SHOE...',
  'CALIBRATING 14 VARIANTS · 12 SIDE BETS · 6 COUNTING SYSTEMS...',
  'LOCKING HIGH-LIMIT SALON 21 // READY',
];

const TELEMETRY_EXIT = [
  'RECONCILING SALON 21 BANKROLL VAULT...',
  'CLOSING HIGH-LIMIT SHOE CHANNEL...',
  'RETURNING TO APEX ROYALE HOLD’EM ARENA...',
];

const WARP_PARTICLES = Array.from({ length: 24 }, (_, idx) => {
  const angle = (idx / 24) * Math.PI * 2;
  const dist = 340 + (idx % 4) * 110;
  return {
    id: idx,
    angleDeg: (idx / 24) * 360,
    tx: Math.cos(angle) * dist,
    ty: Math.sin(angle) * dist,
    size: idx % 3 === 0 ? 18 : 10,
    isGold: idx % 2 === 0,
    delay: (idx % 6) * 0.04,
  };
});

export const BlackjackPortalTransition: React.FC<BlackjackPortalTransitionProps> = ({
  active,
  direction,
  style,
  reducedMotion = false,
  onMidpointSwap,
  onComplete,
}) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [phase, setPhase] = useState<'in' | 'peak' | 'out'>('in');

  useEffect(() => {
    if (!active) return;
    setStepIdx(0);
    setPhase('in');

    const totalMs = reducedMotion ? 480 : 1420;
    const midpointMs = reducedMotion ? 220 : 720;
    const lines = direction === 'enter' ? TELEMETRY_ENTER : TELEMETRY_EXIT;

    const lineInterval = setInterval(() => {
      setStepIdx((prev) => Math.min(lines.length - 1, prev + 1));
    }, Math.round(totalMs / (lines.length + 0.5)));

    const peakTimer = setTimeout(() => {
      setPhase('peak');
      onMidpointSwap();
    }, midpointMs);

    const outTimer = setTimeout(() => {
      setPhase('out');
    }, Math.round(totalMs * 0.74));

    const doneTimer = setTimeout(() => {
      onComplete();
    }, totalMs);

    return () => {
      clearInterval(lineInterval);
      clearTimeout(peakTimer);
      clearTimeout(outTimer);
      clearTimeout(doneTimer);
    };
  }, [active, direction, reducedMotion, onMidpointSwap, onComplete]);

  const lines = direction === 'enter' ? TELEMETRY_ENTER : TELEMETRY_EXIT;
  const isEnter = direction === 'enter';

  return (
    <AnimatePresence>
      {active && (
        <motion.div
          key="bj-portal-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-[220] overflow-hidden select-none flex items-center justify-center bg-[#03050a]"
          style={{ perspective: '1600px' }}
        >
          {/* Animated Ambient Portal Field */}
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{
              scale: phase === 'out' ? 1.65 : 1.05,
              opacity: phase === 'out' ? 0 : 1,
            }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 pointer-events-none"
            style={{
              background: isEnter
                ? 'radial-gradient(circle at 50% 50%, rgba(16,185,129,0.28) 0%, rgba(251,191,36,0.16) 28%, rgba(6,182,212,0.14) 52%, #03050a 82%)'
                : 'radial-gradient(circle at 50% 50%, rgba(34,211,238,0.28) 0%, rgba(129,140,248,0.18) 32%, rgba(251,191,36,0.1) 56%, #03050a 84%)',
            }}
          />

          {/* ENGINE 1: VAULT RIFT — Twin Obsidian Shutters + Spinning Reticle Iris */}
          {style === 'vault_rift' && !reducedMotion && (
            <>
              <motion.div
                initial={{ x: '-100%' }}
                animate={{
                  x: phase === 'in' ? '0%' : phase === 'peak' ? '0%' : '-105%',
                }}
                transition={{ duration: 0.44, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-[#020408] via-[#070c17] to-[#0a1322] border-r-2 border-amber-400/75 shadow-[20px_0_60px_rgba(251,191,36,0.35)]"
              />
              <motion.div
                initial={{ x: '100%' }}
                animate={{
                  x: phase === 'in' ? '0%' : phase === 'peak' ? '0%' : '105%',
                }}
                transition={{ duration: 0.44, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-y-0 right-0 w-1/2 bg-gradient-to-l from-[#020408] via-[#070c17] to-[#0a1322] border-l-2 border-cyan-400/75 shadow-[-20px_0_60px_rgba(34,211,238,0.35)]"
              />
              {/* Spinning Concentric Orbital Vault Rings */}
              <motion.div
                initial={{ scale: 0.25, rotate: -90, opacity: 0 }}
                animate={{
                  scale: phase === 'out' ? 3.2 : 1,
                  rotate: phase === 'out' ? 240 : 120,
                  opacity: phase === 'out' ? 0 : 0.9,
                }}
                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                className="absolute w-[460px] h-[460px] rounded-full border-2 border-dashed border-amber-300/45 shadow-[0_0_80px_rgba(251,191,36,0.22),inset_0_0_60px_rgba(16,185,129,0.22)] pointer-events-none"
              />
              <motion.div
                initial={{ scale: 0.4, rotate: 90, opacity: 0 }}
                animate={{
                  scale: phase === 'out' ? 2.6 : 1,
                  rotate: phase === 'out' ? -220 : -90,
                  opacity: phase === 'out' ? 0 : 0.85,
                }}
                transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
                className="absolute w-[350px] h-[350px] rounded-full border border-cyan-400/55 shadow-[0_0_50px_rgba(34,211,238,0.3)] pointer-events-none"
              />
            </>
          )}

          {/* ENGINE 2: 3D CARD-FLIP DIMENSION — Sweeping Perspective Spine */}
          {style === 'card_flip_3d' && !reducedMotion && (
            <motion.div
              initial={{ rotateY: isEnter ? -105 : 105, scale: 0.72, opacity: 0 }}
              animate={{
                rotateY: phase === 'out' ? (isEnter ? 105 : -105) : 0,
                scale: phase === 'out' ? 1.35 : 1,
                opacity: phase === 'out' ? 0 : 1,
              }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformStyle: 'preserve-3d' }}
              className="absolute inset-8 rounded-[32px] border-2 border-amber-400/55 bg-gradient-to-br from-[#071512]/90 via-[#070b15]/95 to-[#0b1024]/90 shadow-[0_0_120px_rgba(251,191,36,0.28)] pointer-events-none"
            />
          )}

          {/* ENGINE 3: CYBER LASER SHATTER — Diagonal Plasma Beams */}
          {style === 'laser_shatter' && !reducedMotion && (
            <>
              <motion.div
                initial={{ scaleX: 0, opacity: 0 }}
                animate={{ scaleX: phase === 'out' ? 0 : 1.5, opacity: phase === 'out' ? 0 : 1 }}
                transition={{ duration: 0.38 }}
                className="absolute w-[160vw] h-[3px] rotate-[24deg] bg-gradient-to-r from-transparent via-amber-300 to-transparent shadow-[0_0_32px_#fbbf24,0_0_64px_#10b981] pointer-events-none"
              />
              <motion.div
                initial={{ scaleX: 0, opacity: 0 }}
                animate={{ scaleX: phase === 'out' ? 0 : 1.5, opacity: phase === 'out' ? 0 : 1 }}
                transition={{ duration: 0.38, delay: 0.08 }}
                className="absolute w-[160vw] h-[3px] -rotate-[24deg] bg-gradient-to-r from-transparent via-cyan-300 to-transparent shadow-[0_0_32px_#22d3ee,0_0_64px_#3b82f6] pointer-events-none"
              />
            </>
          )}

          {/* ENGINE 4: HOLOGRAPHIC CHIP VORTEX — Concentric Tunnel Rings */}
          {style === 'chip_vortex' && !reducedMotion && (
            <>
              {[0, 1, 2, 3, 4].map((ring) => (
                <motion.div
                  key={ring}
                  initial={{ scale: 0.15, opacity: 0, rotate: ring * 30 }}
                  animate={{
                    scale: phase === 'out' ? 4.2 : 0.7 + ring * 0.42,
                    opacity: phase === 'out' ? 0 : 0.55 - ring * 0.08,
                    rotate: ring * 30 + (ring % 2 === 0 ? 180 : -180),
                  }}
                  transition={{
                    duration: 0.85,
                    delay: ring * 0.05,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="absolute w-64 h-64 rounded-full border-[5px] border-dashed pointer-events-none"
                  style={{
                    borderColor: ring % 2 === 0 ? 'rgba(251,191,36,0.55)' : 'rgba(34,211,238,0.55)',
                  }}
                />
              ))}
            </>
          )}

          {/* Radial Depth-Flying Gold Chips & Neon Light Shards */}
          {!reducedMotion && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              {WARP_PARTICLES.map((p) => (
                <motion.div
                  key={p.id}
                  initial={{ x: 0, y: 0, scale: 0.15, opacity: 0 }}
                  animate={{
                    x: phase === 'in' ? p.tx * 0.55 : p.tx * 1.4,
                    y: phase === 'in' ? p.ty * 0.55 : p.ty * 1.4,
                    scale: phase === 'out' ? 1.8 : 1,
                    opacity: phase === 'out' ? 0 : [0, 1, 0.7],
                    rotate: p.angleDeg + 180,
                  }}
                  transition={{ duration: 0.88, delay: p.delay, ease: 'easeOut' }}
                  className="absolute rounded-full"
                  style={{
                    width: p.size,
                    height: p.size,
                    border: `2px dashed ${p.isGold ? '#fbbf24' : '#22d3ee'}`,
                    background: p.isGold
                      ? 'radial-gradient(circle, rgba(251,191,36,0.85), rgba(180,83,9,0.2))'
                      : 'radial-gradient(circle, rgba(34,211,238,0.85), rgba(14,116,144,0.2))',
                    boxShadow: p.isGold
                      ? '0 0 18px rgba(251,191,36,0.75)'
                      : '0 0 18px rgba(34,211,238,0.75)',
                  }}
                />
              ))}
            </div>
          )}

          {/* CENTERPIECE: 3D Spinning Golden Obsidian Ace♠ + Jack♦ Monolith */}
          <motion.div
            initial={{ scale: 0.55, opacity: 0, rotateX: 25 }}
            animate={{
              scale: phase === 'out' ? 1.55 : 1,
              opacity: phase === 'out' ? 0 : 1,
              rotateX: 0,
            }}
            transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex flex-col items-center gap-5 px-6 text-center"
            style={{ transformStyle: 'preserve-3d' }}
          >
            {/* Expanding Shockwave Halo at Midpoint */}
            {phase !== 'in' && !reducedMotion && (
              <motion.div
                initial={{ scale: 0.4, opacity: 0.95 }}
                animate={{ scale: 3.1, opacity: 0 }}
                transition={{ duration: 0.65, ease: 'easeOut' }}
                className="absolute top-12 w-44 h-44 rounded-full border-2 border-amber-300 shadow-[0_0_60px_rgba(251,191,36,0.8)] pointer-events-none"
              />
            )}

            {/* Dual 3D Hero Cards: A♠ + J♦ (Entering Blackjack) or A♠ + K♥ (Returning to Hold'em) */}
            <div className="relative flex items-center justify-center h-40 w-56">
              <motion.div
                initial={{ x: -90, rotate: -34, rotateY: -75, opacity: 0 }}
                animate={{ x: -24, rotate: -11, rotateY: -8, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 210, damping: 18 }}
                className="w-24 h-36 rounded-2xl bg-gradient-to-br from-[#141a29] via-[#0b0f1b] to-[#060912] border-2 border-amber-300/80 shadow-[0_24px_60px_rgba(0,0,0,0.9),0_0_36px_rgba(251,191,36,0.35)] p-2.5 flex flex-col justify-between"
              >
                <div className="flex items-center justify-between text-amber-200 font-mono font-black text-lg leading-none">
                  <span>A</span>
                  <SuitIcon suit="spades" className="w-4 h-4 text-cyan-300" />
                </div>
                <div className="flex items-center justify-center">
                  <SuitIcon suit="spades" className="w-11 h-11 text-amber-300 drop-shadow-[0_0_16px_rgba(251,191,36,0.65)]" />
                </div>
                <div className="text-[9px] font-mono tracking-widest text-amber-300/80 text-right">
                  APEX
                </div>
              </motion.div>

              <motion.div
                initial={{ x: 90, rotate: 34, rotateY: 75, opacity: 0 }}
                animate={{ x: 24, rotate: 11, rotateY: 8, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 210, damping: 18, delay: 0.08 }}
                className="w-24 h-36 rounded-2xl bg-gradient-to-br from-[#1b1422] via-[#110c19] to-[#07060d] border-2 border-cyan-300/80 shadow-[0_24px_60px_rgba(0,0,0,0.9),0_0_36px_rgba(34,211,238,0.35)] p-2.5 flex flex-col justify-between -ml-7"
              >
                <div className="flex items-center justify-between text-rose-300 font-mono font-black text-lg leading-none">
                  <span>{isEnter ? 'J' : 'K'}</span>
                  <SuitIcon suit={isEnter ? 'diamonds' : 'hearts'} className="w-4 h-4 text-rose-400" />
                </div>
                <div className="flex items-center justify-center">
                  <SuitIcon
                    suit={isEnter ? 'diamonds' : 'hearts'}
                    className="w-11 h-11 text-rose-400 drop-shadow-[0_0_16px_rgba(251,113,133,0.65)]"
                  />
                </div>
                <div className="text-[9px] font-mono tracking-widest text-cyan-300/80 text-right">
                  {isEnter ? '21' : 'HOLDEM'}
                </div>
              </motion.div>
            </div>

            {/* Neon Brand Header */}
            <div className="flex flex-col items-center gap-1.5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/[0.06] border border-amber-300/45 text-[10px] font-mono font-black tracking-[0.26em] text-amber-200 uppercase shadow-[0_0_24px_rgba(251,191,36,0.22)]">
                {isEnter ? (
                  <>
                    <Crown size={12} className="text-amber-300" />
                    <span>QUANTUM HIGH-LIMIT SALON</span>
                    <Sparkles size={12} className="text-cyan-300" />
                  </>
                ) : (
                  <>
                    <Zap size={12} className="text-cyan-300" />
                    <span>RETURNING TO CHAMPIONSHIP ARENA</span>
                  </>
                )}
              </div>

              <h2
                className="text-4xl sm:text-5xl font-black tracking-[0.14em] uppercase"
                style={{
                  background: isEnter
                    ? 'linear-gradient(120deg, #fef08a 0%, #fbbf24 38%, #34d399 72%, #22d3ee 100%)'
                    : 'linear-gradient(120deg, #e0f2fe 0%, #22d3ee 45%, #818cf8 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  filter: 'drop-shadow(0 0 28px rgba(251,191,36,0.32))',
                }}
              >
                {isEnter ? 'APEX // BLACKJACK 21' : 'APEX // ROYALE'}
              </h2>

              <div className="font-mono text-[11px] tracking-[0.18em] text-cyan-200/90 h-5">
                {lines[stepIdx]}
              </div>
            </div>

            {/* High-Velocity Laser Warp Bar */}
            <div className="w-72 sm:w-96 h-1.5 rounded-full bg-white/10 overflow-hidden border border-white/15">
              <motion.div
                initial={{ width: '0%' }}
                animate={{ width: '100%' }}
                transition={{ duration: reducedMotion ? 0.42 : 1.28, ease: [0.22, 1, 0.36, 1] }}
                className="h-full rounded-full"
                style={{
                  background: isEnter
                    ? 'linear-gradient(90deg, #10b981, #fbbf24, #22d3ee)'
                    : 'linear-gradient(90deg, #22d3ee, #818cf8, #fbbf24)',
                  boxShadow: '0 0 18px rgba(251,191,36,0.75)',
                }}
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
