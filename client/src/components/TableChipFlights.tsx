import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { TableState } from '@shared/types';

interface ChipFlight {
  id: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  gold: boolean;
  amount: number;
}

// Percentage coordinates matching the 6 visual seat slots around the oval
const SLOT_COORDS: Record<number, { x: number; y: number }> = {
  0: { x: 50, y: 88 },
  1: { x: 14, y: 74 },
  2: { x: 16, y: 24 },
  3: { x: 50, y: 12 },
  4: { x: 84, y: 24 },
  5: { x: 86, y: 74 },
};

const POT_COORD = { x: 50, y: 36 };

interface TableChipFlightsProps {
  state: TableState;
  rotationOffset: number;
}

export const TableChipFlights: React.FC<TableChipFlightsProps> = ({
  state,
  rotationOffset,
}) => {
  const [flights, setFlights] = useState<ChipFlight[]>([]);
  const prevBetsRef = useRef<Record<string, number>>({});
  const lastWinKeyRef = useRef<string>('');

  // Spawn bet-to-pot chip flight whenever a seat increases currentBet
  useEffect(() => {
    const nextBets: Record<string, number> = {};
    const spawned: ChipFlight[] = [];

    for (let sIdx = 0; sIdx < 6; sIdx++) {
      const p = state.seats[sIdx];
      if (!p) continue;
      nextBets[p.id] = p.currentBet;
      const prev = prevBetsRef.current[p.id] ?? 0;
      const diff = p.currentBet - prev;
      if (diff > 0) {
        const visualSlot = (sIdx - rotationOffset + 6) % 6;
        const src = SLOT_COORDS[visualSlot] ?? SLOT_COORDS[0];
        spawned.push({
          id: `bet-${state.handNumber}-${p.id}-${p.currentBet}-${Date.now()}`,
          fromX: src.x,
          fromY: src.y,
          toX: POT_COORD.x,
          toY: POT_COORD.y,
          gold: diff >= state.effectiveBigBlind * 4 || p.allIn,
          amount: diff,
        });
      }
    }

    prevBetsRef.current = nextBets;
    if (spawned.length > 0) {
      setFlights((prev) => [...prev.slice(-8), ...spawned]);
      const ids = new Set(spawned.map((f) => f.id));
      const t = window.setTimeout(() => {
        setFlights((prev) => prev.filter((f) => !ids.has(f.id)));
      }, 720);
      return () => window.clearTimeout(t);
    }
  }, [state.seats, state.handNumber, state.effectiveBigBlind, rotationOffset]);

  // Spawn pot-to-winner golden chip sweep at Showdown
  useEffect(() => {
    if (state.phase !== 'SHOWDOWN' || state.winners.length === 0) return;
    const key = `${state.roomId}-${state.handNumber}-${state.winners.map((w) => w.playerId).join(',')}`;
    if (lastWinKeyRef.current === key) return;
    lastWinKeyRef.current = key;

    const uniqueSeats = Array.from(new Set(state.winners.map((w) => w.seatIndex)));
    const spawned: ChipFlight[] = [];
    uniqueSeats.forEach((sIdx) => {
      const visualSlot = (sIdx - rotationOffset + 6) % 6;
      const dst = SLOT_COORDS[visualSlot] ?? SLOT_COORDS[0];
      const wonAmt = state.winners
        .filter((w) => w.seatIndex === sIdx)
        .reduce((acc, w) => acc + w.amountWon, 0);
      for (let burst = 0; burst < 3; burst++) {
        spawned.push({
          id: `win-${key}-${sIdx}-${burst}`,
          fromX: POT_COORD.x + (burst - 1) * 3,
          fromY: POT_COORD.y,
          toX: dst.x,
          toY: dst.y,
          gold: true,
          amount: wonAmt,
        });
      }
    });

    if (spawned.length > 0) {
      setFlights((prev) => [...prev.slice(-6), ...spawned]);
      const ids = new Set(spawned.map((f) => f.id));
      const t = window.setTimeout(() => {
        setFlights((prev) => prev.filter((f) => !ids.has(f.id)));
      }, 950);
      return () => window.clearTimeout(t);
    }
  }, [state.phase, state.winners, state.roomId, state.handNumber, rotationOffset]);

  return (
    <div className="absolute inset-0 pointer-events-none z-[26] overflow-visible">
      <AnimatePresence>
        {flights.map((f, idx) => (
          <motion.div
            key={f.id}
            initial={{
              left: `${f.fromX}%`,
              top: `${f.fromY}%`,
              scale: 0.75,
              opacity: 0.95,
            }}
            animate={{
              left: `${f.toX}%`,
              top: `${f.toY}%`,
              scale: [0.95, 1.18, 0.78],
              opacity: [0.95, 1, 0],
            }}
            exit={{ opacity: 0 }}
            transition={{
              duration: f.gold ? 0.72 : 0.56,
              delay: (idx % 3) * 0.06,
              ease: [0.22, 1, 0.36, 1],
            }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full border-2 border-dashed flex items-center justify-center font-mono text-[8px] font-black shadow-lg ${
              f.gold
                ? 'bg-gradient-to-br from-amber-300 to-amber-500 border-amber-100 text-[#120d03] shadow-[0_0_18px_rgba(251,191,36,0.85)]'
                : 'bg-gradient-to-br from-cyan-400 to-sky-600 border-cyan-100 text-[#020b14] shadow-[0_0_14px_rgba(34,211,238,0.75)]'
            }`}
          >
            $
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
