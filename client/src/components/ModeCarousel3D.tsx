import React, { useCallback, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  Gauge,
  Layers,
  Shield,
  Sparkles,
} from 'lucide-react';
import { POKER_VARIANTS, type Card, type PokerVariant } from '@shared/types';
import { soundEngine } from '../utils/soundEngine';
import { PlayingCard } from './PlayingCard';

export interface ModeVisualMeta {
  variant: PokerVariant;
  accentHex: string;
  accentGlow: string;
  badgeText: string;
  speed: number; // 1..100
  action: number; // 1..100
  skill: number; // 1..100
  cards: Card[];
}

export const MODE_SHOWCASE_LIST: ModeVisualMeta[] = [
  {
    variant: 'texas_holdem',
    accentHex: '#22d3ee',
    accentGlow: 'rgba(34, 211, 238, 0.28)',
    badgeText: 'FLAGSHIP · 6-MAX',
    speed: 74,
    action: 76,
    skill: 95,
    cards: [
      { rank: 14, suit: 'spades', id: 'As' },
      { rank: 13, suit: 'hearts', id: 'Kh' },
    ],
  },
  {
    variant: 'omaha_plo',
    accentHex: '#38bdf8',
    accentGlow: 'rgba(56, 189, 248, 0.28)',
    badgeText: '4 HOLE · POT-LIMIT',
    speed: 70,
    action: 88,
    skill: 92,
    cards: [
      { rank: 14, suit: 'spades', id: 'As' },
      { rank: 13, suit: 'hearts', id: 'Kh' },
      { rank: 12, suit: 'clubs', id: 'Qc' },
      { rank: 11, suit: 'diamonds', id: 'Jd' },
    ],
  },
  {
    variant: 'short_deck',
    accentHex: '#fb7185',
    accentGlow: 'rgba(251, 113, 133, 0.28)',
    badgeText: '36-CARD · ANTE',
    speed: 86,
    action: 91,
    skill: 84,
    cards: [
      { rank: 14, suit: 'spades', id: 'As' },
      { rank: 6, suit: 'hearts', id: '6h' },
    ],
  },
  {
    variant: 'pineapple',
    accentHex: '#fbbf24',
    accentGlow: 'rgba(251, 191, 36, 0.28)',
    badgeText: '3 HOLE · FLOP DISCARD',
    speed: 80,
    action: 85,
    skill: 86,
    cards: [
      { rank: 14, suit: 'spades', id: 'As' },
      { rank: 13, suit: 'hearts', id: 'Kh' },
      { rank: 12, suit: 'spades', id: 'Qs' },
    ],
  },
  {
    variant: 'big_o',
    accentHex: '#c084fc',
    accentGlow: 'rgba(192, 132, 252, 0.30)',
    badgeText: '5 HOLE · MEGA DRAWS',
    speed: 68,
    action: 96,
    skill: 90,
    cards: [
      { rank: 14, suit: 'spades', id: 'As' },
      { rank: 14, suit: 'hearts', id: 'Ah' },
      { rank: 13, suit: 'clubs', id: 'Kc' },
      { rank: 12, suit: 'diamonds', id: 'Qd' },
      { rank: 11, suit: 'spades', id: 'Js' },
    ],
  },
  {
    variant: 'allin_or_fold',
    accentHex: '#f43f5e',
    accentGlow: 'rgba(244, 63, 94, 0.32)',
    badgeText: 'HYPER · PUSH OR FOLD',
    speed: 100,
    action: 98,
    skill: 72,
    cards: [
      { rank: 14, suit: 'spades', id: 'As' },
      { rank: 14, suit: 'diamonds', id: 'Ad' },
    ],
  },
  {
    variant: 'bomb_pot',
    accentHex: '#f59e0b',
    accentGlow: 'rgba(245, 158, 11, 0.30)',
    badgeText: '4×BB ANTE · INSTANT FLOP',
    speed: 92,
    action: 100,
    skill: 80,
    cards: [
      { rank: 13, suit: 'spades', id: 'Ks' },
      { rank: 12, suit: 'hearts', id: 'Qh' },
    ],
  },
  {
    variant: 'royal_holdem',
    accentHex: '#34d399',
    accentGlow: 'rgba(52, 211, 153, 0.30)',
    badgeText: '20-CARD · 10-A MONSTERS',
    speed: 95,
    action: 97,
    skill: 82,
    cards: [
      { rank: 14, suit: 'spades', id: 'As' },
      { rank: 10, suit: 'spades', id: '10s' },
    ],
  },
  {
    variant: 'courchevel',
    accentHex: '#a78bfa',
    accentGlow: 'rgba(167, 139, 250, 0.30)',
    badgeText: '5-CARD PLO · SPIT FLOP',
    speed: 78,
    action: 98,
    skill: 94,
    cards: [
      { rank: 14, suit: 'hearts', id: 'Ah' },
      { rank: 13, suit: 'hearts', id: 'Kh' },
      { rank: 12, suit: 'diamonds', id: 'Qd' },
      { rank: 11, suit: 'clubs', id: 'Jc' },
      { rank: 10, suit: 'spades', id: '10s' },
    ],
  },
  {
    variant: 'irish_poker',
    accentHex: '#10b981',
    accentGlow: 'rgba(16, 185, 129, 0.30)',
    badgeText: '4→2 CARDS · DOUBLE DISCARD',
    speed: 82,
    action: 92,
    skill: 89,
    cards: [
      { rank: 14, suit: 'spades', id: 'As' },
      { rank: 14, suit: 'clubs', id: 'Ac' },
      { rank: 13, suit: 'hearts', id: 'Kh' },
      { rank: 12, suit: 'hearts', id: 'Qh' },
    ],
  },
  {
    variant: 'double_board',
    accentHex: '#fbbf24',
    accentGlow: 'rgba(251, 191, 36, 0.32)',
    badgeText: '2 LIVE BOARDS · 50/50 SPLIT',
    speed: 80,
    action: 99,
    skill: 93,
    cards: [
      { rank: 14, suit: 'spades', id: 'As' },
      { rank: 13, suit: 'spades', id: 'Ks' },
    ],
  },
  {
    variant: 'three_card_omaha',
    accentHex: '#e879f9',
    accentGlow: 'rgba(232, 121, 249, 0.30)',
    badgeText: '3 HOLE · EXACT 2+3 PLO',
    speed: 84,
    action: 90,
    skill: 91,
    cards: [
      { rank: 14, suit: 'hearts', id: 'Ah' },
      { rank: 14, suit: 'diamonds', id: 'Ad' },
      { rank: 13, suit: 'hearts', id: 'Kh' },
    ],
  },
];

interface ModeCarousel3DProps {
  selectedVariant: PokerVariant;
  onSelectVariant: (variant: PokerVariant) => void;
  onLaunchActive: () => void;
}

export const ModeCarousel3D: React.FC<ModeCarousel3DProps> = ({
  selectedVariant,
  onSelectVariant,
  onLaunchActive,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const wheelAccumRef = useRef<number>(0);
  const wheelLockUntilRef = useRef<number>(0);
  const wheelResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const count = MODE_SHOWCASE_LIST.length;
  const activeIdx = Math.max(
    0,
    MODE_SHOWCASE_LIST.findIndex((m) => m.variant === selectedVariant)
  );
  const activeMeta = MODE_SHOWCASE_LIST[activeIdx];

  const stepBy = useCallback(
    (delta: number) => {
      const next = (activeIdx + delta + count) % count;
      soundEngine.play('click');
      onSelectVariant(MODE_SHOWCASE_LIST[next].variant);
    },
    [activeIdx, count, onSelectVariant]
  );

  // Keyboard Left/Right Arrow + 1-8 instant mode jump
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey
      ) {
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepBy(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepBy(-1);
      } else if ((e.key >= '1' && e.key <= '9') || e.key === '0') {
        const idx = e.key === '0' ? 9 : Number(e.key) - 1;
        if (MODE_SHOWCASE_LIST[idx] && idx !== activeIdx) {
          soundEngine.play('click');
          onSelectVariant(MODE_SHOWCASE_LIST[idx].variant);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stepBy, activeIdx, onSelectVariant]);

  // Native non-passive touchpad two-finger horizontal swipe & mouse wheel handler
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const onNativeWheel = (e: WheelEvent) => {
      const absX = Math.abs(e.deltaX);
      const absY = Math.abs(e.deltaY);
      if (absX < 0.5 && absY < 0.5) return;

      // Prevent browser back/forward navigation when two-finger swiping horizontally on touchpad
      e.preventDefault();

      const now = Date.now();
      if (now < wheelLockUntilRef.current) {
        wheelAccumRef.current = 0;
        return;
      }

      // Prioritize horizontal touchpad deltaX; gracefully support vertical wheel too
      const delta = absX >= absY * 0.75 ? e.deltaX : e.deltaY;
      wheelAccumRef.current += delta;

      if (wheelResetTimerRef.current) clearTimeout(wheelResetTimerRef.current);
      wheelResetTimerRef.current = setTimeout(() => {
        wheelAccumRef.current = 0;
      }, 150);

      // Sensitive threshold tailored for Windows Precision Touchpad & MacBook Trackpad
      if (Math.abs(wheelAccumRef.current) >= 34) {
        const dir = wheelAccumRef.current > 0 ? 1 : -1;
        wheelAccumRef.current = 0;
        wheelLockUntilRef.current = now + 260;
        stepBy(dir);
      }
    };

    el.addEventListener('wheel', onNativeWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', onNativeWheel);
      if (wheelResetTimerRef.current) clearTimeout(wheelResetTimerRef.current);
    };
  }, [stepBy]);

  return (
    <div
      ref={stageRef}
      className="relative w-full max-w-[1160px] mx-auto flex flex-col items-center gap-2.5 select-none"
      style={{ overscrollBehaviorX: 'contain', touchAction: 'pan-y' }}
    >
      {/* Dynamic Mode-Reactive Ambient Halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[540px] h-[280px] rounded-full blur-[95px] transition-colors duration-500"
        style={{ background: activeMeta.accentGlow }}
      />

      {/* 3D Cylindrical Coverflow Stage */}
      <motion.div
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.14}
        onDragEnd={(_e, info) => {
          if (info.offset.x < -45 || info.velocity.x < -300) {
            stepBy(1);
          } else if (info.offset.x > 45 || info.velocity.x > 300) {
            stepBy(-1);
          }
        }}
        className="relative w-full h-[300px] sm:h-[324px] flex items-center justify-center overflow-visible cursor-grab active:cursor-grabbing"
        style={{ perspective: '1350px', transformStyle: 'preserve-3d' }}
        role="region"
        aria-label="3D Poker Mode Showcase"
      >
        {MODE_SHOWCASE_LIST.map((meta, idx) => {
          let offset = idx - activeIdx;
          if (offset > Math.floor(count / 2)) offset -= count;
          if (offset < -Math.floor(count / 2)) offset += count;

          const absOff = Math.abs(offset);
          const isActive = offset === 0;
          const isVisible = absOff <= 2;
          const vInfo = POKER_VARIANTS[meta.variant];

          const xPos =
            offset === 0
              ? 0
              : Math.sign(offset) * (absOff === 1 ? 268 : 458);
          const scale = isActive ? 1 : absOff === 1 ? 0.8 : 0.64;
          const rotateY = offset * -28;
          const zOffset = isActive ? 40 : absOff === 1 ? -90 : -200;
          const opacity = isActive ? 1 : absOff === 1 ? 0.68 : absOff === 2 ? 0.34 : 0;

          return (
            <motion.div
              key={meta.variant}
              initial={false}
              animate={{
                x: xPos,
                z: zOffset,
                scale,
                rotateY,
                opacity,
              }}
              transition={{
                type: 'spring',
                stiffness: 290,
                damping: 27,
                mass: 0.85,
              }}
              style={{
                zIndex: 20 - absOff * 4,
                pointerEvents: isVisible ? 'auto' : 'none',
                transformStyle: 'preserve-3d',
              }}
              onClick={() => {
                if (isActive) {
                  onLaunchActive();
                } else {
                  soundEngine.play('click');
                  onSelectVariant(meta.variant);
                }
              }}
              className="absolute w-[310px] sm:w-[374px] h-[284px] sm:h-[304px] cursor-pointer"
            >
              <div
                className="relative w-full h-full flex flex-col justify-between p-4 sm:p-5 overflow-hidden transition-all duration-300"
                style={{
                  clipPath:
                    'polygon(16px 0, 100% 0, 100% calc(100% - 16px), calc(100% - 16px) 100%, 0 100%, 0 16px)',
                  background: isActive
                    ? 'linear-gradient(155deg, rgba(16, 26, 46, 0.94) 0%, rgba(7, 11, 22, 0.97) 100%)'
                    : 'linear-gradient(160deg, rgba(11, 16, 30, 0.86) 0%, rgba(5, 8, 16, 0.92) 100%)',
                  border: isActive
                    ? `1.5px solid ${meta.accentHex}`
                    : '1px solid rgba(255, 255, 255, 0.1)',
                  boxShadow: isActive
                    ? `0 26px 60px rgba(0,0,0,0.75), 0 0 36px ${meta.accentGlow}, inset 0 1px 0 rgba(255,255,255,0.18)`
                    : '0 16px 36px rgba(0,0,0,0.6)',
                  filter: isActive ? 'none' : 'saturate(0.75)',
                }}
              >
                {/* Sci-Fi HUD Corner Brackets */}
                <span
                  className="pointer-events-none absolute top-2 left-2 w-2.5 h-2.5 border-t-2 border-l-2"
                  style={{ borderColor: isActive ? meta.accentHex : 'rgba(255,255,255,0.2)' }}
                />
                <span
                  className="pointer-events-none absolute bottom-2 right-2 w-2.5 h-2.5 border-b-2 border-r-2"
                  style={{ borderColor: isActive ? meta.accentHex : 'rgba(255,255,255,0.2)' }}
                />

                {/* Subtle Top Specular Accent Bar */}
                <div
                  className="pointer-events-none absolute top-0 inset-x-8 h-[2px] opacity-85"
                  style={{
                    background: `linear-gradient(90deg, transparent, ${meta.accentHex}, transparent)`,
                  }}
                />

                {/* Top Meta Row */}
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold tracking-[0.16em] uppercase"
                    style={{ color: meta.accentHex }}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{
                        backgroundColor: meta.accentHex,
                        boxShadow: `0 0 8px ${meta.accentHex}`,
                      }}
                    />
                    {String(idx + 1).padStart(2, '0')} // {meta.badgeText}
                  </span>

                  <span className="px-2 py-0.5 rounded bg-white/[0.06] border border-white/10 text-[9.5px] font-mono font-semibold text-slate-300">
                    {vInfo.deckSize}-CARD
                  </span>
                </div>

                {/* Embedded 3D Fanned Playing Cards Showcase */}
                <div className="flex items-center justify-center py-1">
                  <div
                    className={`flex items-center justify-center home-hero-cards--count-${meta.cards.length}`}
                  >
                    {meta.cards.map((card, cIdx) => (
                      <div
                        key={`${meta.variant}-${card.id}`}
                        className={`home-hero-card home-hero-card--idx-${cIdx}`}
                      >
                        <PlayingCard
                          card={card}
                          size={meta.cards.length >= 4 ? 'sm' : 'md'}
                          highlighted={isActive && cIdx === 0}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Title, Key Rule & Animated Tactical Stat Bars */}
                <div className="flex flex-col gap-2 text-left">
                  <div>
                    <h2
                      className="text-xl sm:text-2xl font-bold tracking-tight text-white leading-tight"
                      style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                    >
                      {vInfo.name}
                    </h2>
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">
                      {vInfo.keyRule}
                    </p>
                  </div>

                  {/* 3 Tactical Telemetry Meters */}
                  <div className="grid grid-cols-3 gap-2 pt-1.5 border-t border-white/[0.08]">
                    {[
                      { label: 'PACE', val: meta.speed, icon: <Gauge size={10} /> },
                      { label: 'ACTION', val: meta.action, icon: <Flame size={10} /> },
                      { label: 'DEPTH', val: meta.skill, icon: <Shield size={10} /> },
                    ].map((stat) => (
                      <div key={stat.label} className="flex flex-col gap-1">
                        <div className="flex items-center justify-between text-[9px] font-mono text-slate-400">
                          <span className="inline-flex items-center gap-1">
                            {stat.icon}
                            {stat.label}
                          </span>
                          <span className="text-slate-200 font-bold">{stat.val}</span>
                        </div>
                        <div className="w-full h-1 rounded-full bg-white/[0.08] overflow-hidden">
                          <motion.div
                            initial={false}
                            animate={{ width: `${isActive ? stat.val : 20}%` }}
                            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                            className="h-full rounded-full"
                            style={{ backgroundColor: meta.accentHex }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })}

        {/* Floating Left/Right Hardware Step Triggers */}
        <button
          type="button"
          onClick={() => stepBy(-1)}
          aria-label="Previous poker mode"
          className="hidden sm:flex absolute left-2 lg:left-6 z-30 w-10 h-10 items-center justify-center bg-[#080d1a]/85 hover:bg-[#101c34] border border-white/15 hover:border-cyan-400/70 text-slate-200 hover:text-cyan-200 backdrop-blur-xl transition cursor-pointer shadow-[0_10px_28px_rgba(0,0,0,0.65)]"
          style={{
            clipPath: 'polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px)',
          }}
        >
          <ChevronLeft size={18} />
        </button>

        <button
          type="button"
          onClick={() => stepBy(1)}
          aria-label="Next poker mode"
          className="hidden sm:flex absolute right-2 lg:right-6 z-30 w-10 h-10 items-center justify-center bg-[#080d1a]/85 hover:bg-[#101c34] border border-white/15 hover:border-cyan-400/70 text-slate-200 hover:text-cyan-200 backdrop-blur-xl transition cursor-pointer shadow-[0_10px_28px_rgba(0,0,0,0.65)]"
          style={{
            clipPath: 'polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px)',
          }}
        >
          <ChevronRight size={18} />
        </button>
      </motion.div>

      {/* Kinetic Orbital Index Strip (Clickable Dots + Mode Name Telemetry + Swipe Hint) */}
      <div className="flex items-center justify-center gap-3 flex-wrap">
        <span className="hidden md:inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.18em] text-slate-500">
          <Layers size={11} className="text-cyan-400/70" />
          2-Finger Swipe · Drag · ← → · 1–0
        </span>

        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/45 border border-white/[0.08] backdrop-blur-xl">
          {MODE_SHOWCASE_LIST.map((m, i) => {
            const isSel = i === activeIdx;
            const info = POKER_VARIANTS[m.variant];
            return (
              <button
                key={m.variant}
                type="button"
                title={info.name}
                aria-label={`Select ${info.name}`}
                onClick={() => {
                  soundEngine.play('click');
                  onSelectVariant(m.variant);
                }}
                className="group py-1 px-0.5 cursor-pointer flex items-center"
              >
                <span
                  className="block h-1.5 rounded-full transition-all duration-300"
                  style={{
                    width: isSel ? 26 : 8,
                    backgroundColor: isSel ? m.accentHex : 'rgba(148, 163, 184, 0.35)',
                    boxShadow: isSel ? `0 0 12px ${m.accentHex}` : 'none',
                  }}
                />
              </button>
            );
          })}
        </div>

        <span className="inline-flex items-center gap-1 text-[10.5px] font-mono font-bold tracking-widest text-slate-300">
          <Sparkles size={11} style={{ color: activeMeta.accentHex }} />
          {String(activeIdx + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
        </span>
      </div>
    </div>
  );
};
