import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles, Trophy } from 'lucide-react';
import { SuitIcon } from './PlayingCard';

export interface EggBannerEvent {
  id: number;
  title: string;
  subtitle: string;
  count: number;
  total: number;
}

export interface CoinFlipEvent {
  id: number;
  result: 'HEADS' | 'TAILS';
  oracle?: string;
}

interface EasterEggOverlayProps {
  matrixActive: boolean;
  confettiSeq: number;
  mirageSeq: number;
  coinEvent: CoinFlipEvent | null;
  eggBanner: EggBannerEvent | null;
}

const CONFETTI_PIECES = Array.from({ length: 44 }, (_, i) => ({
  id: i,
  leftPct: (i * 23.7) % 100,
  delay: (i % 9) * 0.065,
  duration: 2.1 + (i % 5) * 0.35,
  rot: (i * 73) % 360,
  kind: i % 4 === 0 ? 'chip' : i % 4 === 1 ? 'spade' : i % 4 === 2 ? 'gold' : 'cyan',
}));

const MIRAGE_CARDS = [
  { rank: '10', x: -160, rot: -16 },
  { rank: 'J', x: -80, rot: -8 },
  { rank: 'Q', x: 0, rot: 0 },
  { rank: 'K', x: 80, rot: 8 },
  { rank: 'A', x: 160, rot: 16 },
];

export const EasterEggOverlay: React.FC<EasterEggOverlayProps> = ({
  matrixActive,
  confettiSeq,
  mirageSeq,
  coinEvent,
  eggBanner,
}) => {
  const matrixCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Live 60fps Cyber Matrix Poker Rain Canvas (Konami Code Easter Egg!)
  useEffect(() => {
    if (!matrixActive) return;
    const canvas = matrixCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const fontSize = 15;
    const cols = Math.max(10, Math.floor(canvas.width / fontSize));
    const drops = Array.from({ length: cols }, () => Math.random() * -40);
    const glyphs = '♠♥♦♣AKQJ10APEX∞01$';

    let raf = 0;
    let last = 0;
    const draw = (now: number) => {
      if (now - last > 48) {
        last = now;
        ctx.fillStyle = 'rgba(2, 6, 14, 0.14)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.font = `700 ${fontSize}px "JetBrains Mono", monospace`;

        for (let i = 0; i < drops.length; i++) {
          const ch = glyphs[Math.floor(Math.random() * glyphs.length)];
          const x = i * fontSize;
          const y = drops[i] * fontSize;
          ctx.fillStyle =
            Math.random() > 0.88 ? 'rgba(251, 191, 36, 0.88)' : 'rgba(52, 211, 153, 0.65)';
          ctx.fillText(ch, x, y);
          if (y > canvas.height && Math.random() > 0.975) {
            drops[i] = 0;
          }
          drops[i] += 0.85;
        }
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [matrixActive]);

  return (
    <>
      {/* Konami Cyber Matrix Poker Rain Layer */}
      <AnimatePresence>
        {matrixActive && (
          <motion.canvas
            ref={matrixCanvasRef}
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.42 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="fixed inset-0 z-[5] pointer-events-none mix-blend-screen"
          />
        )}
      </AnimatePresence>

      {/* High-Roller Gold Chip & Confetti Rain Burst */}
      <AnimatePresence>
        {confettiSeq > 0 && (
          <div key={confettiSeq} className="fixed inset-0 z-[105] pointer-events-none overflow-hidden">
            {CONFETTI_PIECES.map((p) => (
              <motion.div
                key={`${confettiSeq}-${p.id}`}
                initial={{ y: -40, opacity: 1, rotate: p.rot, scale: 0.8 }}
                animate={{
                  y: '112vh',
                  opacity: [1, 1, 0.85, 0],
                  rotate: p.rot + 540,
                  scale: [0.85, 1.15, 0.95],
                }}
                transition={{ duration: p.duration, delay: p.delay, ease: 'easeIn' }}
                style={{ left: `${p.leftPct}%` }}
                className="absolute top-0"
              >
                {p.kind === 'chip' ? (
                  <div className="w-7 h-7 rounded-full border-2 border-dashed border-amber-300 bg-amber-500/80 text-[#090d16] font-mono text-[9px] font-black flex items-center justify-center shadow-[0_0_14px_rgba(251,191,36,0.7)]">
                    ∞
                  </div>
                ) : p.kind === 'spade' ? (
                  <span className="text-xl text-cyan-300 drop-shadow-[0_0_10px_#22d3ee]">♠</span>
                ) : p.kind === 'gold' ? (
                  <div className="w-3 h-5 rounded-sm bg-gradient-to-b from-amber-200 to-amber-500 shadow-[0_0_10px_#fbbf24]" />
                ) : (
                  <div className="w-3 h-5 rounded-sm bg-gradient-to-b from-cyan-200 to-indigo-400 shadow-[0_0_10px_#22d3ee]" />
                )}
              </motion.div>
            ))}
          </div>
        )}
      </AnimatePresence>

      {/* Phantom Holographic Royal Flush Mirage */}
      <AnimatePresence>
        {mirageSeq > 0 && (
          <motion.div
            key={mirageSeq}
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: [0, 1, 1, 0], scale: [0.75, 1.05, 1.08, 1.2] }}
            transition={{ duration: 2.2, times: [0, 0.16, 0.75, 1] }}
            className="fixed inset-0 z-[104] pointer-events-none flex items-center justify-center"
          >
            <div className="relative flex items-center justify-center">
              {MIRAGE_CARDS.map((c, idx) => (
                <motion.div
                  key={c.rank}
                  initial={{ x: 0, y: 40, rotate: 0 }}
                  animate={{ x: c.x, y: Math.abs(c.rot) * 1.1, rotate: c.rot }}
                  transition={{ type: 'spring', stiffness: 220, damping: 18, delay: idx * 0.05 }}
                  className="absolute w-20 h-28 rounded-xl bg-gradient-to-br from-amber-200/95 via-white to-cyan-100/95 border-2 border-amber-300 shadow-[0_0_36px_rgba(251,191,36,0.65)] flex flex-col items-center justify-center text-[#070b14]"
                >
                  <span className="font-mono text-base font-black">{c.rank}</span>
                  <SuitIcon suit="spades" className="w-6 h-6 mt-1" />
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3D Spinning Gold Casino Coin Flip & Dealer Oracle */}
      <AnimatePresence>
        {coinEvent && (
          <motion.div
            key={coinEvent.id}
            initial={{ opacity: 0, y: 30, scale: 0.75 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -24, scale: 0.85 }}
            transition={{ type: 'spring', stiffness: 320, damping: 22 }}
            className="fixed top-20 left-1/2 -translate-x-1/2 z-[108] pointer-events-none flex flex-col items-center gap-2 px-6 py-4 rounded-2xl bg-[#070b16]/95 border border-amber-400/60 shadow-[0_20px_60px_rgba(0,0,0,0.9),0_0_32px_rgba(251,191,36,0.3)] backdrop-blur-2xl"
          >
            <motion.div
              initial={{ rotateY: 0 }}
              animate={{ rotateY: 1080 }}
              transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
              className="w-16 h-16 rounded-full bg-gradient-to-br from-amber-200 via-amber-400 to-yellow-600 border-2 border-amber-100 shadow-[0_0_28px_rgba(251,191,36,0.75)] flex flex-col items-center justify-center text-[#120d03] font-mono font-black"
            >
              <span className="text-lg leading-none">
                {coinEvent.result === 'HEADS' ? '👑' : '♠'}
              </span>
              <span className="text-[9px] tracking-widest mt-0.5">{coinEvent.result}</span>
            </motion.div>
            {coinEvent.oracle && (
              <div className="text-xs font-semibold text-amber-100 text-center max-w-[260px]">
                {coinEvent.oracle}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Secret Easter Egg Discovered Trophy Toast */}
      <AnimatePresence>
        {eggBanner && (
          <motion.div
            key={eggBanner.id}
            initial={{ opacity: 0, y: -42, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -28, scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 380, damping: 26 }}
            className="fixed top-5 left-1/2 -translate-x-1/2 z-[115] px-5 py-3 rounded-2xl bg-gradient-to-r from-[#0c1222]/96 via-[#1a1308]/96 to-[#0c1222]/96 border border-amber-400/70 shadow-[0_22px_58px_rgba(0,0,0,0.92),0_0_32px_rgba(251,191,36,0.35)] backdrop-blur-2xl flex items-center gap-3 pointer-events-none"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-300/60 flex items-center justify-center text-amber-300 shrink-0">
              <Trophy size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2 font-mono text-[10px] font-black tracking-[0.2em] text-amber-300 uppercase">
                <Sparkles size={11} />
                <span>
                  SECRET EASTER EGG UNLOCKED ({eggBanner.count}/{eggBanner.total})
                </span>
              </div>
              <div className="text-sm font-bold text-white leading-tight mt-0.5">
                {eggBanner.title}
              </div>
              <div className="text-[11px] text-slate-300">{eggBanner.subtitle}</div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
