import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Crown, Sparkles } from 'lucide-react';

export interface WinCelebrationEvent {
  id: string;
  headline: string;
  subline: string;
  tier: 'gold' | 'cyan';
}

const SPARKS = Array.from({ length: 16 }, (_, i) => {
  const angle = (i / 16) * Math.PI * 2;
  const dist = 70 + (i % 3) * 34;
  return {
    id: i,
    tx: Math.cos(angle) * dist,
    ty: Math.sin(angle) * dist * 0.72,
    color: i % 3 === 0 ? '#fbbf24' : i % 3 === 1 ? '#22d3ee' : '#34d399',
  };
});

export const WinCelebrationOverlay: React.FC<{
  event: WinCelebrationEvent | null;
}> = ({ event }) => {
  return (
    <div className="absolute inset-0 pointer-events-none z-45 flex items-center justify-center overflow-visible">
      <AnimatePresence>
        {event && (
          <motion.div
            key={event.id}
            initial={{ opacity: 0, scale: 0.72, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: -36 }}
            exit={{ opacity: 0, scale: 1.08, y: -52 }}
            transition={{ type: 'spring', stiffness: 320, damping: 22 }}
            className="relative flex flex-col items-center"
          >
            {/* Radial Confetti Sparks */}
            {SPARKS.map((sp) => (
              <motion.span
                key={sp.id}
                initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                animate={{ x: sp.tx, y: sp.ty, opacity: 0, scale: 0.25 }}
                transition={{ duration: 1.05, ease: 'easeOut' }}
                className="absolute w-2 h-2 rounded-full"
                style={{
                  backgroundColor: sp.color,
                  boxShadow: `0 0 12px ${sp.color}`,
                }}
              />
            ))}

            {/* Broadcast Celebration Pill */}
            <div
              className={`px-5 py-2.5 rounded-2xl border backdrop-blur-xl shadow-[0_18px_50px_rgba(0,0,0,0.85)] flex items-center gap-2.5 ${
                event.tier === 'gold'
                  ? 'bg-amber-950/88 border-amber-300/80 text-amber-100 shadow-[0_0_32px_rgba(251,191,36,0.4)]'
                  : 'bg-cyan-950/88 border-cyan-300/75 text-cyan-100 shadow-[0_0_28px_rgba(34,211,238,0.35)]'
              }`}
            >
              {event.tier === 'gold' ? (
                <Crown size={18} className="text-amber-300 shrink-0" />
              ) : (
                <Sparkles size={17} className="text-cyan-300 shrink-0" />
              )}
              <div className="text-left">
                <div className="font-mono text-xs font-black tracking-widest uppercase">
                  {event.headline}
                </div>
                <div className="text-[11px] opacity-90">{event.subline}</div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
