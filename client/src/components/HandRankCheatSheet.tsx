import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Crown, X } from 'lucide-react';
import type { HandCategory } from '@shared/types';

interface HandRankCheatSheetProps {
  open: boolean;
  currentCategory?: HandCategory;
  isShortDeck?: boolean;
  onClose: () => void;
}

const STANDARD_RANKS: { rank: number; name: HandCategory; example: string }[] = [
  { rank: 1, name: 'Royal Flush', example: 'A♠ K♠ Q♠ J♠ 10♠' },
  { rank: 2, name: 'Straight Flush', example: '9♥ 8♥ 7♥ 6♥ 5♥' },
  { rank: 3, name: 'Four of a Kind', example: 'A♠ A♥ A♦ A♣ K♠' },
  { rank: 4, name: 'Full House', example: 'K♠ K♥ K♦ Q♣ Q♠' },
  { rank: 5, name: 'Flush', example: 'A♦ J♦ 8♦ 5♦ 2♦' },
  { rank: 6, name: 'Straight', example: '10♠ 9♦ 8♣ 7♥ 6♠' },
  { rank: 7, name: 'Three of a Kind', example: 'Q♠ Q♥ Q♦ 9♣ 4♠' },
  { rank: 8, name: 'Two Pair', example: 'J♠ J♥ 8♦ 8♣ A♠' },
  { rank: 9, name: 'One Pair', example: '10♠ 10♦ A♥ K♣ 7♠' },
  { rank: 10, name: 'High Card', example: 'A♠ Q♦ 9♣ 6♥ 2♠' },
];

export const HandRankCheatSheet: React.FC<HandRankCheatSheetProps> = ({
  open,
  currentCategory,
  isShortDeck = false,
  onClose,
}) => {
  const ordered = isShortDeck
    ? [
        STANDARD_RANKS[0],
        STANDARD_RANKS[1],
        STANDARD_RANKS[2],
        { ...STANDARD_RANKS[4], rank: 4 }, // Flush beats Full House in Short Deck 6+!
        { ...STANDARD_RANKS[3], rank: 5 },
        ...STANDARD_RANKS.slice(5),
      ]
    : STANDARD_RANKS;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: 12, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.96 }}
          transition={{ duration: 0.16 }}
          className="fixed bottom-[112px] left-4 sm:left-8 z-[55] w-[274px] p-3 rounded-2xl bg-[#070b15]/96 border border-cyan-400/45 shadow-[0_24px_60px_rgba(0,0,0,0.92)] backdrop-blur-2xl"
        >
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/10">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-black tracking-[0.16em] text-amber-300 uppercase">
              <Crown size={11} />
              {isShortDeck ? 'Short Deck 6+ Ranks' : 'Poker Hand Rankings'}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="p-0.5 rounded text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
              aria-label="Close hand rankings"
            >
              <X size={13} />
            </button>
          </div>
          <div className="flex flex-col gap-1">
            {ordered.map((item) => {
              const isMine = currentCategory === item.name;
              return (
                <div
                  key={item.name}
                  className={`flex items-center justify-between gap-2 px-2 py-1 rounded-lg border text-[10.5px] transition ${
                    isMine
                      ? 'bg-emerald-500/22 border-emerald-400 text-emerald-100 font-bold shadow-[0_0_12px_rgba(52,211,153,0.22)]'
                      : 'bg-white/[0.025] border-transparent text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-mono text-[9.5px] text-slate-500 w-4">#{item.rank}</span>
                    <span className="truncate">{item.name}</span>
                  </div>
                  <span className="font-mono text-[9.5px] text-cyan-200/85 shrink-0">
                    {item.example}
                  </span>
                </div>
              );
            })}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
