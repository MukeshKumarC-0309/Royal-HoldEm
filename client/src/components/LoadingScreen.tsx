import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  ChevronRight,
  Cpu,
  Crown,
  Lock,
  Palette,
  Pause,
  Play,
  Radio,
  Sparkles,
  Volume2,
  Zap,
} from 'lucide-react';
import { soundEngine } from '../utils/soundEngine';
import type { FeltTheme } from './LoungeExplorer';
import { SuitIcon } from './PlayingCard';

interface LoadingScreenProps {
  message?: string;
  feltTheme?: FeltTheme;
  isFounder?: boolean;
  onChangeFelt?: (felt: FeltTheme) => void;
  onDiscoverEgg?: (eggId: string) => void;
  onComplete?: () => void;
  durationMs?: number;
}

const LOADING_STEPS = [
  'Seeding cryptographic 52-card shuffle & anti-cheat RNG',
  'Calibrating 3D spatial shaders & dual side-wing optics',
  'Booting Monte Carlo equity core & 15 arcade modules',
  'Synchronizing 6-max APEX ROYALE dealer WebSocket uplink',
];

const ROYAL_FLUSH = [
  { rank: '10', suit: 'spades' as const, x: -96, y: 16, rot: -18, flipAt: 10 },
  { rank: 'J', suit: 'spades' as const, x: -48, y: 6, rot: -9, flipAt: 24 },
  { rank: 'Q', suit: 'spades' as const, x: 0, y: 0, rot: 0, flipAt: 38 },
  { rank: 'K', suit: 'spades' as const, x: 48, y: 6, rot: 9, flipAt: 54 },
  { rank: 'A', suit: 'spades' as const, x: 96, y: 16, rot: 18, flipAt: 70 },
];

const PRO_TIPS = [
  'Rule of 4 & 2: Multiply Flop outs by 4% (Turn outs by 2%) to gauge draw equity instantly.',
  'Short Deck 6+: Flush beats Full House because flushes are rarer in a 36-card deck!',
  'Host Control: Toggle RIT 2× in any live table header to Run It Twice on All-Ins.',
  'Press Ctrl+K anywhere in the lobby to jump straight into any poker mode or tool.',
  'Click any opponent’s seat pod at a live table to scout VPIP/PFR stats or throw items!',
  'GTO MDF Formula: Defend Pot ÷ (Pot + Bet) against river bets to prevent auto-profit bluffs.',
];

const FELT_ACCENTS: Record<
  FeltTheme,
  { label: string; swatch: string; primaryRgb: string; secondaryRgb: string; hex: string }
> = {
  emerald: {
    label: 'Emerald',
    swatch: '#10b981',
    primaryRgb: '16, 185, 129',
    secondaryRgb: '34, 211, 238',
    hex: '#34d399',
  },
  sapphire: {
    label: 'Sapphire',
    swatch: '#38bdf8',
    primaryRgb: '34, 211, 238',
    secondaryRgb: '99, 102, 241',
    hex: '#22d3ee',
  },
  crimson: {
    label: 'Crimson',
    swatch: '#f43f5e',
    primaryRgb: '244, 63, 94',
    secondaryRgb: '251, 191, 36',
    hex: '#fb7185',
  },
  obsidian: {
    label: 'Obsidian',
    swatch: '#94a3b8',
    primaryRgb: '148, 163, 184',
    secondaryRgb: '56, 189, 248',
    hex: '#cbd5e1',
  },
};

interface FloatingChipTarget {
  id: number;
  side: 'left' | 'right';
  xPct: number;
  yPct: number;
  value: 100 | 500;
  label: string;
}

interface BurstPopup {
  id: number;
  x: number;
  y: number;
  text: string;
  gold: boolean;
}

function makeChipTarget(id: number, side: 'left' | 'right'): FloatingChipTarget {
  const isGold = id % 3 === 0;
  return {
    id,
    side,
    xPct: side === 'left' ? 5 + ((id * 7) % 13) : 82 + ((id * 7) % 13),
    yPct: 16 + ((id * 17) % 38),
    value: isGold ? 500 : 100,
    label: isGold ? '$500' : '$100',
  };
}

function randomHexSeed(): string {
  const chars = '0123456789ABCDEF';
  let out = '0x';
  for (let i = 0; i < 8; i++) out += chars[Math.floor(Math.random() * 16)];
  return out;
}

const SYNTH_KEYS = [
  { suit: 'spades' as const, label: '♠', note: 'C5', freq: 523.25, color: '#22d3ee' },
  { suit: 'hearts' as const, label: '♥', note: 'E5', freq: 659.25, color: '#fb7185' },
  { suit: 'diamonds' as const, label: '♦', note: 'G5', freq: 783.99, color: '#fbbf24' },
  { suit: 'clubs' as const, label: '♣', note: 'C6', freq: 1046.5, color: '#34d399' },
] as const;

const POCKET_RANKS = ['A', 'K', 'Q', 'J', '10', '9', '8', '7', '6', '5', '4', '3', '2'] as const;
const POCKET_SUITS = ['spades', 'hearts', 'diamonds', 'clubs'] as const;

function drawLuckyPocket(): {
  cards: { rank: string; suit: 'spades' | 'hearts' | 'diamonds' | 'clubs' }[];
  grade: string;
  gold: boolean;
} {
  const c1 = {
    rank: POCKET_RANKS[Math.floor(Math.random() * POCKET_RANKS.length)],
    suit: POCKET_SUITS[Math.floor(Math.random() * POCKET_SUITS.length)],
  };
  let c2 = {
    rank: POCKET_RANKS[Math.floor(Math.random() * POCKET_RANKS.length)],
    suit: POCKET_SUITS[Math.floor(Math.random() * POCKET_SUITS.length)],
  };
  while (c2.rank === c1.rank && c2.suit === c1.suit) {
    c2 = {
      rank: POCKET_RANKS[Math.floor(Math.random() * POCKET_RANKS.length)],
      suit: POCKET_SUITS[Math.floor(Math.random() * POCKET_SUITS.length)],
    };
  }
  const suited = c1.suit === c2.suit;
  const pair = c1.rank === c2.rank;
  const ranksSet = new Set([c1.rank, c2.rank]);
  if (pair && c1.rank === 'A') return { cards: [c1, c2], grade: '👑 POCKET ROCKETS!', gold: true };
  if (pair && ['K', 'Q', 'J'].includes(c1.rank))
    return { cards: [c1, c2], grade: '🔥 PREMIUM MONSTER PAIR!', gold: true };
  if (ranksSet.has('A') && ranksSet.has('K'))
    return { cards: [c1, c2], grade: suited ? '💎 BIG SLICK SUITED!' : '⚡ BIG SLICK (AK)', gold: true };
  if (ranksSet.has('7') && ranksSet.has('2'))
    return { cards: [c1, c2], grade: '🃏 7-2 BLUFF LEGEND!', gold: true };
  if (pair) return { cards: [c1, c2], grade: `✦ POCKET ${c1.rank}s`, gold: false };
  if (suited) return { cards: [c1, c2], grade: '✦ SUITED VIP HAND', gold: false };
  return { cards: [c1, c2], grade: '✦ LIVE PLAYABLE HAND', gold: false };
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  message,
  feltTheme = 'sapphire',
  isFounder = false,
  onChangeFelt,
  onDiscoverEgg,
  onComplete,
  durationMs = 3600,
}) => {
  const [progress, setProgress] = useState(0);
  const [fading, setFading] = useState(false);
  const [paused, setPaused] = useState(false);
  const [activeFelt, setActiveFelt] = useState<FeltTheme>(feltTheme);
  const [tipIdx, setTipIdx] = useState(0);
  const [seedHex, setSeedHex] = useState(() => randomHexSeed());

  // Interactive Mini-Game, Lucky Pocket, Suit Synth & Secret Overdrive State
  const [chipsPopped, setChipsPopped] = useState(0);
  const [miniScore, setMiniScore] = useState(0);
  const [cardSpins, setCardSpins] = useState<number[]>([0, 0, 0, 0, 0]);
  const [crownTaps, setCrownTaps] = useState(0);
  const [goldOverdrive, setGoldOverdrive] = useState(false);
  const [synthSeq, setSynthSeq] = useState<string[]>([]);
  const [luckyPocket, setLuckyPocket] = useState<ReturnType<typeof drawLuckyPocket> | null>(null);
  const [pocketFlipSeq, setPocketFlipSeq] = useState(0);
  const [floatingChips, setFloatingChips] = useState<FloatingChipTarget[]>(() => [
    makeChipTarget(1, 'left'),
    makeChipTarget(2, 'right'),
    makeChipTarget(3, 'left'),
    makeChipTarget(4, 'right'),
  ]);
  const [popups, setPopups] = useState<BurstPopup[]>([]);
  const milestoneTriggeredRef = useRef<Set<number>>(new Set());

  const barRef = useRef<HTMLDivElement | null>(null);
  const glowTipRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });
  const shockwavesRef = useRef<
    Array<{ x: number; y: number; r: number; alpha: number; gold: boolean }>
  >([]);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const progressValRef = useRef(0);
  const pausedRef = useRef(false);
  pausedRef.current = paused;
  const completedRef = useRef(false);
  const nextChipIdRef = useRef(5);
  const feltSpec = goldOverdrive
    ? {
        label: 'Solar Gold',
        swatch: '#fbbf24',
        primaryRgb: '251, 191, 36',
        secondaryRgb: '245, 158, 11',
        hex: '#fbbf24',
      }
    : FELT_ACCENTS[activeFelt] ?? FELT_ACCENTS.sapphire;

  // Automatic center shockwave pulses at 25 / 50 / 75 / 100% progress milestones
  useEffect(() => {
    for (const ms of [25, 50, 75, 100]) {
      if (progress >= ms && !milestoneTriggeredRef.current.has(ms)) {
        milestoneTriggeredRef.current.add(ms);
        shockwavesRef.current.push({
          x: window.innerWidth / 2,
          y: window.innerHeight / 2,
          r: 22,
          alpha: ms === 100 ? 0.95 : 0.65,
          gold: ms >= 75 || goldOverdrive,
        });
      }
    }
  }, [progress, goldOverdrive]);

  // Live hex seed telemetry ticker
  useEffect(() => {
    const id = window.setInterval(() => setSeedHex(randomHexSeed()), 240);
    return () => window.clearInterval(id);
  }, []);

  // Interactive 60fps Canvas: Side Suit Streams + Magnetic Cursor + Click Shockwaves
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

    const suits = ['♠', '♥', '♦', '♣'];
    const particles = Array.from({ length: 58 }, (_, idx) => {
      // Concentrate 65% of glyphs on the left & right wings for dramatic side effects!
      const isSide = idx % 3 !== 0;
      const onLeft = idx % 2 === 0;
      const x = isSide
        ? onLeft
          ? Math.random() * canvas.width * 0.28
          : canvas.width * (0.72 + Math.random() * 0.28)
        : Math.random() * canvas.width;
      return {
        x,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.35,
        vy: -0.35 - Math.random() * 0.85,
        size: isSide ? 11 + Math.random() * 14 : 7 + Math.random() * 7,
        alpha: isSide ? 0.14 + Math.random() * 0.3 : 0.08 + Math.random() * 0.14,
        suit: suits[idx % 4],
        gold: idx % 4 === 0,
      };
    });

    const onMove = (e: PointerEvent) => {
      pointerRef.current = { x: e.clientX, y: e.clientY, active: true };
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    let raf = 0;
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Cursor Volumetric Spotlight
      if (pointerRef.current.active) {
        const { x, y } = pointerRef.current;
        const grad = ctx.createRadialGradient(x, y, 6, x, y, 220);
        grad.addColorStop(0, `rgba(${feltSpec.primaryRgb}, 0.2)`);
        grad.addColorStop(0.5, `rgba(${feltSpec.secondaryRgb}, 0.07)`);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      // Draw & update flanking suit matrix streams
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;

        if (pointerRef.current.active) {
          const dx = p.x - pointerRef.current.x;
          const dy = p.y - pointerRef.current.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 140 && dist > 1) {
            const push = (1 - dist / 140) * 1.4;
            p.x += (dx / dist) * push;
            p.y += (dy / dist) * push;
          }
        }

        if (p.y < -20) {
          p.y = canvas.height + 20;
        }
        if (p.x < -20) p.x = canvas.width + 20;
        if (p.x > canvas.width + 20) p.x = -20;

        ctx.font = `700 ${Math.round(p.size)}px "Space Grotesk", sans-serif`;
        ctx.fillStyle = p.gold
          ? `rgba(251, 191, 36, ${p.alpha})`
          : `rgba(${feltSpec.primaryRgb}, ${p.alpha})`;
        ctx.fillText(p.suit, p.x, p.y);
      }

      // Expanding Interactive Click Shockwave Rings
      for (let i = shockwavesRef.current.length - 1; i >= 0; i--) {
        const sw = shockwavesRef.current[i];
        sw.r += 4.2;
        sw.alpha *= 0.93;
        if (sw.alpha < 0.02) {
          shockwavesRef.current.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.strokeStyle = sw.gold
          ? `rgba(251, 191, 36, ${sw.alpha})`
          : `rgba(${feltSpec.primaryRgb}, ${sw.alpha})`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
    };
  }, [feltSpec.primaryRgb, feltSpec.secondaryRgb]);

  const enterArenaNow = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    progressValRef.current = 1;
    setProgress(100);
    if (barRef.current) barRef.current.style.transform = 'scaleX(1)';
    setFading(true);
    setTimeout(() => {
      onCompleteRef.current?.();
    }, 460);
  };

  // Smooth 60fps 0->100 progress engine (supports interactive Pause & Chip Turbo Boosts!)
  useEffect(() => {
    let lastTime = performance.now();
    let frameId = 0;
    let autoExitTimer: ReturnType<typeof setTimeout> | null = null;
    let lastInt = -1;

    const tick = (now: number) => {
      const dt = Math.min(80, now - lastTime);
      lastTime = now;

      if (!pausedRef.current && !completedRef.current) {
        progressValRef.current = Math.min(1, progressValRef.current + dt / durationMs);
      }

      const val = progressValRef.current;
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${val})`;
      }
      if (glowTipRef.current) {
        glowTipRef.current.style.left = `${val * 100}%`;
      }

      const pct = Math.min(100, Math.round(val * 100));
      if (pct !== lastInt) {
        lastInt = pct;
        setProgress(pct);
      }

      if (val >= 1) {
        if (!pausedRef.current && !completedRef.current && !autoExitTimer) {
          autoExitTimer = setTimeout(() => {
            if (!pausedRef.current) enterArenaNow();
          }, 340);
        }
      }

      if (!completedRef.current) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frameId);
      if (autoExitTimer) clearTimeout(autoExitTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [durationMs]);

  const spawnPopup = (x: number, y: number, text: string, gold = false, clearPrev = false) => {
    const id = Date.now() + Math.random();
    const clampedX = Math.max(150, Math.min(window.innerWidth - 150, x));
    setPopups((prev) => (clearPrev ? [{ id, x: clampedX, y, text, gold }] : [...prev.slice(-4), { id, x: clampedX, y, text, gold }]));
    setTimeout(() => {
      setPopups((prev) => prev.filter((p) => p.id !== id));
    }, 850);
  };

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    shockwavesRef.current.push({
      x: e.clientX,
      y: e.clientY,
      r: 10,
      alpha: 0.75,
      gold: Math.random() > 0.5,
    });
  };

  const handlePopChip = (
    chip: FloatingChipTarget,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    e.stopPropagation();
    soundEngine.play(chip.value === 500 ? 'claim' : 'chip');
    shockwavesRef.current.push({
      x: e.clientX,
      y: e.clientY,
      r: 14,
      alpha: 0.95,
      gold: chip.value === 500,
    });

    setChipsPopped((c) => c + 1);
    setMiniScore((s) => s + chip.value);
    // Turbo-boost loading bar by +8% per chip caught!
    progressValRef.current = Math.min(1, progressValRef.current + 0.08);
    spawnPopup(
      e.clientX,
      e.clientY - 12,
      `+${chip.label} · TURBO +8%`,
      chip.value === 500
    );

    // Respawn a fresh chip on the same side after a brief pop
    const newId = nextChipIdRef.current++;
    setFloatingChips((prev) =>
      prev.map((c) => (c.id === chip.id ? makeChipTarget(newId, chip.side) : c))
    );
  };

  const handleCardSpin = (idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    soundEngine.play('deal');
    setCardSpins((prev) => prev.map((v, i) => (i === idx ? v + 360 : v)));
    shockwavesRef.current.push({
      x: e.clientX,
      y: e.clientY,
      r: 12,
      alpha: 0.85,
      gold: true,
    });
  };

  const handleSelectFelt = (felt: FeltTheme, e: React.MouseEvent) => {
    e.stopPropagation();
    soundEngine.play('click');
    setGoldOverdrive(false);
    setActiveFelt(felt);
    onChangeFelt?.(felt);
  };

  const handleCrownClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const next = crownTaps + 1;
    setCrownTaps(next);
    soundEngine.playSynthNote(440 + next * 75);
    shockwavesRef.current.push({
      x: e.clientX,
      y: e.clientY,
      r: 12,
      alpha: 0.9,
      gold: true,
    });
    if (next >= 7 && !goldOverdrive) {
      setGoldOverdrive(true);
      setMiniScore((s) => s + 2500);
      soundEngine.playEasterEggChime();
      spawnPopup(e.clientX, e.clientY - 28, '👑 SOLAR GOLD OVERDRIVE! +$2,500', true, true);
      onDiscoverEgg?.('loader_crown_overdrive');
    } else if (!goldOverdrive && next >= 3) {
      spawnPopup(e.clientX, e.clientY - 18, `${7 - next} more taps...`, true, true);
    }
  };

  const handleSynthKey = (
    key: (typeof SYNTH_KEYS)[number],
    e: React.MouseEvent
  ) => {
    e.stopPropagation();
    soundEngine.playSynthNote(key.freq);
    shockwavesRef.current.push({
      x: e.clientX,
      y: e.clientY,
      r: 10,
      alpha: 0.85,
      gold: key.suit === 'diamonds',
    });
    const nextSeq = [...synthSeq, key.suit].slice(-4);
    setSynthSeq(nextSeq);
    if (
      nextSeq.length === 4 &&
      nextSeq[0] === 'spades' &&
      nextSeq[1] === 'hearts' &&
      nextSeq[2] === 'diamonds' &&
      nextSeq[3] === 'clubs'
    ) {
      soundEngine.playEasterEggChime();
      setMiniScore((s) => s + 1000);
      spawnPopup(e.clientX, e.clientY - 42, '🎵 ROYAL SUIT SYMPHONY! +$1,000', true, true);
      onDiscoverEgg?.('loader_suit_symphony');
      setSynthSeq([]);
    }
  };

  const handleDealLuckyPocket = (e: React.MouseEvent) => {
    e.stopPropagation();
    soundEngine.play('deal');
    const hand = drawLuckyPocket();
    setLuckyPocket(hand);
    setPocketFlipSeq((n) => n + 1);
    if (hand.gold) {
      soundEngine.play('claim');
      setMiniScore((s) => s + 300);
      spawnPopup(e.clientX, e.clientY - 14, `${hand.grade} +$300`, true);
    }
  };

  const stepIndex = Math.min(
    LOADING_STEPS.length - 1,
    Math.floor((progress / 100) * LOADING_STEPS.length)
  );
  const royalComplete = progress >= 76;

  return (
    <motion.div
      initial={{ opacity: 1, scale: 1 }}
      animate={{
        opacity: fading ? 0 : 1,
        scale: fading ? 1.035 : 1,
        filter: fading ? 'blur(10px)' : 'blur(0px)',
      }}
      transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
      onClick={handleStageClick}
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-[#02040a] overflow-hidden select-none ${
        fading ? 'pointer-events-none' : ''
      }`}
    >
      {/* Interactive Full-Screen Suit Streams, Cursor Halo & Click Shockwaves */}
      <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none opacity-90" />

      {/* Cinematic Horizontal Holographic Laser Scanner Sweep */}
      <motion.div
        animate={{ y: ['-12vh', '112vh'] }}
        transition={{ duration: 4.2, repeat: Infinity, ease: 'linear' }}
        className="absolute inset-x-0 h-[2px] pointer-events-none opacity-35"
        style={{
          background: `linear-gradient(90deg, transparent 5%, ${feltSpec.hex} 50%, transparent 95%)`,
          boxShadow: `0 0 22px ${feltSpec.hex}`,
        }}
      />

      {/* Dual-Shutter Cyber Iris Exit Transition Curtains */}
      <motion.div
        initial={{ y: '-100%' }}
        animate={{ y: fading ? '0%' : '-100%' }}
        transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
        className="fixed inset-x-0 top-0 h-1/2 z-[120] bg-gradient-to-b from-[#02040a] to-[#060d1e] border-b border-cyan-400/55 pointer-events-none"
      />
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: fading ? '0%' : '100%' }}
        transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
        className="fixed inset-x-0 bottom-0 h-1/2 z-[120] bg-gradient-to-t from-[#02040a] to-[#060d1e] border-t border-amber-400/55 pointer-events-none"
      />

      {/* Top Founder / Status Telemetry Pill */}
      {isFounder && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-30 px-3.5 py-1 rounded-full bg-amber-400/15 border border-amber-400/55 text-amber-200 font-mono text-[10px] font-black tracking-[0.22em] uppercase shadow-[0_0_24px_rgba(251,191,36,0.28)] pointer-events-none">
          ∞ FOUNDER CLEARANCE · UNLIMITED VAULT ARMED
        </div>
      )}

      {/* Dual Spatial Atmospheric Halo (Reacts live to selected Felt Theme!) */}
      <div
        className="absolute inset-0 pointer-events-none transition-all duration-500"
        style={{
          background: `
            radial-gradient(50% 42% at 50% 38%, rgba(${feltSpec.primaryRgb}, 0.2) 0%, rgba(${feltSpec.secondaryRgb}, 0.08) 44%, transparent 78%),
            radial-gradient(28% 58% at 4% 50%, rgba(${feltSpec.primaryRgb}, 0.16) 0%, transparent 72%),
            radial-gradient(28% 58% at 96% 50%, rgba(251, 191, 36, 0.13) 0%, transparent 72%)
          `,
        }}
      />

      {/* Left & Right Vertical Cyber Plasma Edge Rails */}
      <div className="absolute left-3 sm:left-5 inset-y-8 w-[2px] pointer-events-none overflow-hidden rounded-full bg-white/[0.06]">
        <motion.div
          animate={{ y: ['-100%', '220%'] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: 'linear' }}
          className="w-full h-36 rounded-full"
          style={{
            background: `linear-gradient(180deg, transparent, ${feltSpec.hex}, #ffffff, transparent)`,
            boxShadow: `0 0 18px ${feltSpec.hex}`,
          }}
        />
      </div>
      <div className="absolute right-3 sm:right-5 inset-y-8 w-[2px] pointer-events-none overflow-hidden rounded-full bg-white/[0.06]">
        <motion.div
          animate={{ y: ['220%', '-100%'] }}
          transition={{ duration: 3.1, repeat: Infinity, ease: 'linear' }}
          className="w-full h-36 rounded-full"
          style={{
            background: 'linear-gradient(180deg, transparent, #fbbf24, #ffffff, transparent)',
            boxShadow: '0 0 18px #fbbf24',
          }}
        />
      </div>

      {/* 4 Architectural Corner HUD Brackets */}
      <div className="absolute top-4 left-7 w-7 h-7 border-t-2 border-l-2 border-cyan-400/45 pointer-events-none" />
      <div className="absolute top-4 right-7 w-7 h-7 border-t-2 border-r-2 border-amber-400/45 pointer-events-none" />
      <div className="absolute bottom-4 left-7 w-7 h-7 border-b-2 border-l-2 border-cyan-400/45 pointer-events-none" />
      <div className="absolute bottom-4 right-7 w-7 h-7 border-b-2 border-r-2 border-amber-400/45 pointer-events-none" />

      {/* 3D Perspective Cyber Arena Floor */}
      <div
        className="absolute inset-x-[-20%] bottom-[-8%] h-[48vh] opacity-45 pointer-events-none"
        style={{
          transform: 'perspective(820px) rotateX(68deg)',
          transformOrigin: '50% 100%',
          backgroundImage: `linear-gradient(to right, rgba(${feltSpec.primaryRgb}, 0.24) 1px, transparent 1px), linear-gradient(to bottom, rgba(${feltSpec.primaryRgb}, 0.24) 1px, transparent 1px)`,
          backgroundSize: '84px 64px',
          maskImage: 'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.95) 55%, black 100%)',
          WebkitMaskImage:
            'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.95) 55%, black 100%)',
          animation: 'cyberFloorDrift 14s linear infinite',
        }}
      />

      {/* Interactive Floating Holo-Chips Mini-Game (Left & Right Flanks) */}
      {floatingChips.map((chip) => (
        <motion.button
          key={chip.id}
          type="button"
          initial={{ opacity: 0, scale: 0.4 }}
          animate={{
            opacity: 0.95,
            scale: 1,
            y: [0, -14, 0],
          }}
          transition={{
            opacity: { duration: 0.3 },
            scale: { type: 'spring', stiffness: 320, damping: 20 },
            y: { duration: 2.6 + (chip.id % 3) * 0.4, repeat: Infinity, ease: 'easeInOut' },
          }}
          whileHover={{ scale: 1.18 }}
          whileTap={{ scale: 0.85 }}
          onClick={(e) => handlePopChip(chip, e)}
          title="Pop Holo-Chip for +Score & +8% Load Turbo Boost!"
          style={{ left: `${chip.xPct}%`, top: `${chip.yPct}%` }}
          className={`hidden md:flex absolute z-30 -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full border-2 border-dashed items-center justify-center font-mono text-[10px] font-black cursor-pointer backdrop-blur-md transition-shadow ${
            chip.value === 500
              ? 'bg-amber-500/25 border-amber-300 text-amber-100 shadow-[0_0_24px_rgba(251,191,36,0.55)]'
              : 'bg-cyan-500/20 border-cyan-300 text-cyan-100 shadow-[0_0_22px_rgba(34,211,238,0.45)]'
          }`}
        >
          {chip.label}
        </motion.button>
      ))}

      {/* Floating +Score Burst Popups */}
      <AnimatePresence>
        {popups.map((p) => (
          <motion.div
            key={p.id}
            initial={{ opacity: 1, y: 0, scale: 0.9 }}
            animate={{ opacity: 0, y: -36, scale: 1.12 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8 }}
            style={{ left: p.x, top: p.y }}
            className={`fixed z-50 -translate-x-1/2 pointer-events-none font-mono text-xs font-black tracking-wider whitespace-nowrap ${
              p.gold
                ? 'text-amber-300 drop-shadow-[0_0_10px_#fbbf24]'
                : 'text-cyan-200 drop-shadow-[0_0_10px_#22d3ee]'
            }`}
          >
            {p.text}
          </motion.div>
        ))}
      </AnimatePresence>

      {/* LEFT SIDE HOLOGRAPHIC TELEMETRY & LIVE THEME WING */}
      <aside
        onClick={(e) => e.stopPropagation()}
        className="hidden xl:flex fixed left-9 bottom-10 z-20 w-[236px] flex-col gap-3 p-3.5 rounded-2xl bg-[#070c18]/85 border border-cyan-400/25 backdrop-blur-2xl shadow-[0_18px_45px_rgba(0,0,0,0.75)]"
      >
        <div className="flex items-center justify-between text-[9.5px] font-mono font-bold tracking-widest text-cyan-300 uppercase">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
            RNG ENTROPY
          </span>
          <span className="text-slate-300">{seedHex}</span>
        </div>

        {/* Live Animated 12-Bar Cyber Waveform */}
        <div className="h-7 flex items-end justify-between gap-1 px-1">
          {[35, 70, 50, 92, 60, 84, 42, 96, 58, 76, 48, 86].map((h, i) => (
            <motion.span
              key={i}
              animate={{ scaleY: [0.35, 1, 0.45] }}
              transition={{
                duration: 0.9 + (i % 4) * 0.22,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: i * 0.06,
              }}
              style={{
                height: `${h}%`,
                backgroundColor: i % 3 === 0 ? '#fbbf24' : feltSpec.hex,
              }}
              className="w-1.5 rounded-full origin-bottom opacity-85"
            />
          ))}
        </div>

        <div className="pt-2 border-t border-white/10">
          <div className="flex items-center justify-between text-[9.5px] font-mono uppercase tracking-widest text-slate-400 mb-1.5">
            <span>Cyber Suit Synth Pad</span>
            <span className="text-amber-300/80">♠ ♥ ♦ ♣</span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {SYNTH_KEYS.map((k) => (
              <motion.button
                key={k.suit}
                type="button"
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.88 }}
                onClick={(e) => handleSynthKey(k, e)}
                title={`Play ${k.note} synth chime`}
                className="py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/12 border border-white/12 flex flex-col items-center justify-center cursor-pointer transition"
              >
                <span className="text-sm leading-none" style={{ color: k.color }}>
                  {k.label}
                </span>
                <span className="text-[8px] font-mono text-slate-400 mt-0.5">{k.note}</span>
              </motion.button>
            ))}
          </div>
        </div>

        <div className="pt-2 border-t border-white/10">
          <div className="flex items-center gap-1.5 text-[9.5px] font-mono uppercase tracking-widest text-slate-400 mb-2">
            <Palette size={11} className="text-cyan-300" />
            <span>Preview Table Felt Live</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {(Object.keys(FELT_ACCENTS) as FeltTheme[]).map((fId) => {
              const spec = FELT_ACCENTS[fId];
              const isSel = activeFelt === fId;
              return (
                <button
                  key={fId}
                  type="button"
                  onClick={(e) => handleSelectFelt(fId, e)}
                  className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-[10.5px] font-bold transition cursor-pointer ${
                    isSel
                      ? 'bg-white/12 border-cyan-300 text-white'
                      : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: spec.swatch }}
                  />
                  <span>{spec.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      {/* RIGHT SIDE INTERACTIVE CHIP-POPPER & PRO TIP WING */}
      <aside
        onClick={(e) => e.stopPropagation()}
        className="hidden xl:flex fixed right-9 bottom-10 z-20 w-[248px] flex-col gap-3 p-3.5 rounded-2xl bg-[#070c18]/85 border border-amber-400/25 backdrop-blur-2xl shadow-[0_18px_45px_rgba(0,0,0,0.75)]"
      >
        <div className="flex items-center justify-between text-[9.5px] font-mono font-bold tracking-widest text-amber-300 uppercase">
          <span className="inline-flex items-center gap-1">
            <Zap size={11} /> HOLO-CHIP POPPER
          </span>
          <span className="text-emerald-300">${miniScore.toLocaleString()}</span>
        </div>

        <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-black/50 border border-white/10 font-mono text-[10px]">
          <span className="text-slate-400">Popped: {chipsPopped}</span>
          <span className="text-cyan-300 font-bold">
            Click floating chips!
          </span>
        </div>

        {/* Interactive Mini Pocket Hand Dealer */}
        <div className="pt-2 border-t border-white/10 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[9.5px] font-mono uppercase tracking-widest text-amber-300 font-bold">
              Lucky Pocket Deal
            </span>
            <button
              type="button"
              onClick={handleDealLuckyPocket}
              className="px-2 py-0.5 rounded-md bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/50 font-mono text-[9.5px] font-bold text-amber-200 cursor-pointer transition"
            >
              Deal 2 Cards
            </button>
          </div>
          {luckyPocket ? (
            <motion.div
              key={pocketFlipSeq}
              initial={{ opacity: 0, rotateY: 90, scale: 0.9 }}
              animate={{ opacity: 1, rotateY: 0, scale: 1 }}
              transition={{ type: 'spring', stiffness: 320, damping: 22 }}
              className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-black/55 border border-white/12"
            >
              <div className="flex items-center gap-1.5">
                {luckyPocket.cards.map((c, idx) => {
                  const isRed = c.suit === 'hearts' || c.suit === 'diamonds';
                  return (
                    <div
                      key={`${c.rank}-${c.suit}-${idx}`}
                      className={`w-8 h-10 rounded-md bg-white flex flex-col items-center justify-center font-mono text-[11px] font-black shadow ${
                        isRed ? 'text-rose-600' : 'text-slate-900'
                      }`}
                    >
                      <span className="leading-none">{c.rank}</span>
                      <SuitIcon suit={c.suit} className="w-2.5 h-2.5 mt-0.5" />
                    </div>
                  );
                })}
              </div>
              <span
                className={`font-mono text-[9.5px] font-bold text-right leading-tight ${
                  luckyPocket.gold ? 'text-amber-300' : 'text-cyan-200'
                }`}
              >
                {luckyPocket.grade}
              </span>
            </motion.div>
          ) : (
            <div className="text-[10px] font-mono text-slate-400 px-2 py-1 rounded-lg bg-black/35 border border-white/5 text-center">
              Test your luck before entering!
            </div>
          )}
        </div>

        <div className="pt-2 border-t border-white/10 flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-[9.5px] font-mono uppercase tracking-widest text-cyan-300">
            <span>Pro Tip #{tipIdx + 1}</span>
            <button
              type="button"
              onClick={() => {
                soundEngine.play('click');
                setTipIdx((i) => (i + 1) % PRO_TIPS.length);
              }}
              className="inline-flex items-center gap-0.5 text-amber-300 hover:text-white cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight size={11} />
            </button>
          </div>
          <p className="text-[11px] text-slate-300 leading-relaxed min-h-[48px]">
            {PRO_TIPS[tipIdx]}
          </p>
        </div>
      </aside>

      {/* Triple Counter-Rotating Orbital Telemetry Rings */}
      <div className="absolute w-[520px] h-[520px] rounded-full border border-cyan-400/12 animate-[spin_28s_linear_infinite] pointer-events-none">
        <div className="absolute -top-1 left-1/2 w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_16px_#22d3ee]" />
        <div className="absolute -bottom-1 left-1/2 w-1.5 h-1.5 rounded-full bg-amber-400 shadow-[0_0_12px_#fbbf24]" />
      </div>
      <div className="absolute w-[380px] h-[380px] rounded-full border border-dashed border-white/[0.09] animate-[spin_19s_linear_infinite_reverse] pointer-events-none" />
      <div className="absolute w-[240px] h-[240px] rounded-full border border-indigo-400/12 animate-[spin_13s_linear_infinite] pointer-events-none" />

      {/* CENTER HERO STAGE */}
      <div className="relative z-10 flex flex-col items-center gap-6 w-[min(520px,92vw)]">
        {/* Interactive 5-Card Royal Flush (Click any card to 360° spin!) */}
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
                  whileHover={{ y: c.y - 18, scale: 1.12 }}
                  transition={{
                    type: 'spring',
                    stiffness: 240,
                    damping: 20,
                    delay: idx * 0.055,
                  }}
                  onClick={(e) => handleCardSpin(idx, e)}
                  title="Click card to spin!"
                  className="absolute w-[76px] h-[110px] cursor-pointer"
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  <motion.div
                    animate={{ rotateY: (isFlipped ? 0 : 180) + cardSpins[idx] }}
                    transition={{ type: 'spring', stiffness: 220, damping: 20 }}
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

                    {/* Card Front */}
                    <div
                      className={`absolute inset-0 rounded-xl bg-gradient-to-br from-[#ffffff] via-[#f8fafc] to-[#e2e8f0] border flex items-center justify-center text-[#090d16] overflow-hidden transition-all duration-300 ${
                        royalComplete
                          ? 'border-amber-300/90 shadow-[0_18px_44px_rgba(0,0,0,0.9),0_0_28px_rgba(251,191,36,0.4)]'
                          : isFlipped
                          ? 'border-cyan-300/75 shadow-[0_18px_40px_rgba(0,0,0,0.85),0_0_24px_rgba(34,211,238,0.3)]'
                          : 'border-white/20'
                      }`}
                      style={{ backfaceVisibility: 'hidden' }}
                    >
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
            animate={{ opacity: 1, y: 0 }}
            className="mt-2 inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-amber-400/12 border border-amber-400/40 text-[10px] font-mono font-bold tracking-[0.18em] text-amber-200 uppercase"
          >
            <Sparkles size={11} className="text-amber-300" />
            <span>
              {royalComplete
                ? 'ROYAL FLUSH LOCKED · CLICK CARDS TO SPIN'
                : 'INTERACTIVE BOOT · CLICK CARDS OR POP CHIPS'}
            </span>
          </motion.div>
        </div>

        {/* APEX ROYALE Brand Lockup (Tap Crown 7× for Solar Gold Overdrive Easter Egg!) */}
        <div className="flex flex-col items-center text-center gap-1.5">
          <motion.button
            type="button"
            whileHover={{ scale: 1.12, rotate: 6 }}
            whileTap={{ scale: 0.9 }}
            onClick={handleCrownClick}
            title="APEX ROYALE Sovereign Crest"
            className={`w-11 h-11 rounded-2xl border backdrop-blur-xl flex items-center justify-center cursor-pointer transition-all ${
              goldOverdrive
                ? 'bg-gradient-to-br from-amber-300/45 via-yellow-400/35 to-amber-600/40 border-amber-300 shadow-[0_0_42px_rgba(251,191,36,0.75)]'
                : 'bg-gradient-to-br from-cyan-400/20 via-amber-400/15 to-indigo-500/20 border-cyan-400/45 shadow-[0_0_34px_rgba(34,211,238,0.3)]'
            }`}
          >
            <Crown size={20} className="text-amber-300" />
          </motion.button>
          <h1
            className="text-3xl sm:text-4xl font-extrabold tracking-[0.22em] bg-gradient-to-r from-white via-cyan-100 to-amber-200 bg-clip-text text-transparent"
            style={{ fontFamily: "'Space Grotesk', sans-serif" }}
          >
            APEX ROYALE
          </h1>
          <p className="text-[11px] font-mono font-semibold tracking-[0.26em] text-cyan-300/85 uppercase">
            {goldOverdrive
              ? 'SOLAR GOLD OVERDRIVE · QUANTUM ALCHEMIST ACTIVE'
              : 'Spatial Poker Syndicate · 12 Modes · 15 Arcade Games'}
          </p>
        </div>

        {/* 60fps Hardware Progress Bar + Subsystem Telemetry */}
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

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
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

          {/* Interactive Boot Controls: Hold/Play Mini-Game or Enter Arena Immediately */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex items-center justify-center gap-2.5 pt-1"
          >
            <button
              type="button"
              onClick={() => {
                soundEngine.play('click');
                setPaused((v) => !v);
              }}
              className={`cyber-btn-ghost cyber-btn-xs ${
                paused ? 'border-amber-400/65 text-amber-200 bg-amber-400/15' : ''
              }`}
            >
              {paused ? <Play size={11} /> : <Pause size={11} />}
              <span>{paused ? 'Resume Auto-Enter' : 'Pause & Play'}</span>
            </button>

            <div className="cyber-btn-wrap">
              <button
                type="button"
                onClick={() => {
                  soundEngine.play('click');
                  enterArenaNow();
                }}
                className="cyber-btn-primary cyber-btn-xs px-4"
              >
                <span>Enter Arena</span>
                <ArrowRight size={12} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
