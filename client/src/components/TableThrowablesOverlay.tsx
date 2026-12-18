import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { TableThrowableEvent, ThrowableKind } from '@shared/types';

export interface ThrowableSpec {
  id: ThrowableKind;
  emoji: string;
  label: string;
  impactText: string;
  color: string;
}

export const THROWABLE_ITEMS: ThrowableSpec[] = [
  { id: 'tomato', emoji: '🍅', label: 'Tomato', impactText: 'SPLAT!', color: '#fb7185' },
  { id: 'champagne', emoji: '🥂', label: 'Toast', impactText: 'CHEERS!', color: '#fbbf24' },
  { id: 'ice', emoji: '🧊', label: 'Ice Cube', impactText: 'ICE COLD!', color: '#38bdf8' },
  { id: 'bomb', emoji: '💣', label: 'Bomb', impactText: 'BOOM!', color: '#f97316' },
  { id: 'cash', emoji: '💰', label: 'Cash Rain', impactText: 'SHIP IT!', color: '#34d399' },
  { id: 'crown', emoji: '👑', label: 'Crown', impactText: 'ROYALTY!', color: '#c084fc' },
];

const SPEC_MAP = Object.fromEntries(
  THROWABLE_ITEMS.map((t) => [t.id, t])
) as Record<ThrowableKind, ThrowableSpec>;

const SLOT_COORDS: Record<number, { x: number; y: number }> = {
  0: { x: 50, y: 90 },
  1: { x: 10, y: 72 },
  2: { x: 12, y: 20 },
  3: { x: 50, y: 9 },
  4: { x: 88, y: 20 },
  5: { x: 90, y: 72 },
};

interface TableThrowablesOverlayProps {
  events: TableThrowableEvent[];
  rotationOffset: number;
}

export const TableThrowablesOverlay: React.FC<TableThrowablesOverlayProps> = ({
  events,
  rotationOffset,
}) => {
  return (
    <div className="absolute inset-0 pointer-events-none z-40 overflow-visible">
      <AnimatePresence>
        {events.map((ev) => {
          const fromSlot = (ev.fromSeatIndex - rotationOffset + 6) % 6;
          const toSlot = (ev.toSeatIndex - rotationOffset + 6) % 6;
          const start = SLOT_COORDS[fromSlot] ?? SLOT_COORDS[0];
          const end = SLOT_COORDS[toSlot] ?? SLOT_COORDS[3];
          const midX = (start.x + end.x) / 2;
          const midY = Math.min(start.y, end.y) - 14;
          const spec = SPEC_MAP[ev.item] ?? THROWABLE_ITEMS[0];

          return (
            <React.Fragment key={ev.id}>
              {/* Flying Projectile Arc */}
              <motion.div
                initial={{
                  left: `${start.x}%`,
                  top: `${start.y}%`,
                  scale: 0.65,
                  rotate: 0,
                  opacity: 1,
                }}
                animate={{
                  left: [`${start.x}%`, `${midX}%`, `${end.x}%`],
                  top: [`${start.y}%`, `${midY}%`, `${end.y}%`],
                  scale: [0.7, 1.45, 1.15, 0],
                  rotate: [0, 260, 520, 560],
                  opacity: [1, 1, 1, 0],
                }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
                className="absolute -translate-x-1/2 -translate-y-1/2 text-3xl select-none"
                style={{
                  filter: `drop-shadow(0 0 14px ${spec.color})`,
                }}
              >
                {spec.emoji}
              </motion.div>

              {/* Target Impact Ring + Label */}
              <motion.div
                initial={{ opacity: 0, scale: 0.3 }}
                animate={{ opacity: [0, 1, 1, 0], scale: [0.4, 1.15, 1.05, 1.3] }}
                exit={{ opacity: 0 }}
                transition={{ delay: 0.56, duration: 0.95, ease: 'easeOut' }}
                className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-0.5"
                style={{ left: `${end.x}%`, top: `${end.y}%` }}
              >
                <div
                  className="w-16 h-16 rounded-full border-2"
                  style={{
                    borderColor: spec.color,
                    boxShadow: `0 0 28px ${spec.color}`,
                    background: `radial-gradient(circle, ${spec.color}44 0%, transparent 72%)`,
                  }}
                />
                <span
                  className="-mt-11 px-2.5 py-0.5 rounded-full font-mono text-[10px] font-black tracking-widest text-white border shadow-xl whitespace-nowrap"
                  style={{
                    backgroundColor: 'rgba(6, 10, 20, 0.92)',
                    borderColor: spec.color,
                    textShadow: `0 0 8px ${spec.color}`,
                  }}
                >
                  {spec.emoji} {spec.impactText}
                </span>
              </motion.div>
            </React.Fragment>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
