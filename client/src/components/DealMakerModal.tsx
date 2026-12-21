import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Handshake, Scale, Trophy, X } from 'lucide-react';
import type { TableState } from '@shared/types';
import { soundEngine } from '../utils/soundEngine';

interface DealMakerModalProps {
  open: boolean;
  state: TableState;
  onClose: () => void;
  onExecuteDeal: (payouts: { playerId: string; amount: number }[]) => void;
}

/**
 * Exact recursive Malmuth-Harville ICM equity solver for 2..6 remaining stacks.
 */
function computeIcmPayouts(stacks: number[], prizes: number[]): number[] {
  const n = stacks.length;
  const total = stacks.reduce((s, v) => s + v, 0);
  if (n === 0 || total <= 0) return stacks.map(() => 0);

  const equities = new Array<number>(n).fill(0);

  const recurse = (
    remainingIdx: number[],
    remTotal: number,
    place: number,
    prob: number
  ) => {
    if (place >= prizes.length || remainingIdx.length === 0 || remTotal <= 0) return;
    const prize = prizes[place];
    for (let i = 0; i < remainingIdx.length; i++) {
      const pIdx = remainingIdx[i];
      const pStack = stacks[pIdx];
      if (pStack <= 0) continue;
      const pWin = pStack / remTotal;
      equities[pIdx] += prob * pWin * prize;
      if (place + 1 < prizes.length && remainingIdx.length > 1) {
        const nextRem = remainingIdx.filter((_, k) => k !== i);
        recurse(nextRem, remTotal - pStack, place + 1, prob * pWin);
      }
    }
  };

  recurse(
    stacks.map((_, i) => i),
    total,
    0,
    1
  );
  return equities;
}

export const DealMakerModal: React.FC<DealMakerModalProps> = ({
  open,
  state,
  onClose,
  onExecuteDeal,
}) => {
  const [mode, setMode] = useState<'icm' | 'chip' | 'even'>('icm');

  const contenders = useMemo(
    () =>
      state.seats
        .filter((s): s is NonNullable<typeof s> => Boolean(s && !s.eliminated && s.chips > 0))
        .sort((a, b) => b.chips - a.chips),
    [state.seats]
  );

  const totalChips = useMemo(
    () => contenders.reduce((s, p) => s + p.chips, 0),
    [contenders]
  );

  const proposed = useMemo(() => {
    const n = contenders.length;
    if (n < 2 || totalChips <= 0) return [];
    const stacks = contenders.map((p) => p.chips);

    if (mode === 'even') {
      const each = Math.floor(totalChips / n);
      let rem = totalChips % n;
      return contenders.map((p) => {
        const amt = each + (rem > 0 ? 1 : 0);
        if (rem > 0) rem--;
        return { player: p, amount: amt };
      });
    }

    if (mode === 'chip') {
      return contenders.map((p) => ({
        player: p,
        amount: p.chips,
      }));
    }

    // ICM Prize Structure: 50% / 30% / 20% (or 65%/35% HU)
    const pcts =
      n === 2
        ? [0.65, 0.35]
        : n === 3
        ? [0.5, 0.3, 0.2]
        : [0.45, 0.27, 0.18, 0.1];
    const prizes = pcts.slice(0, n).map((pct) => totalChips * pct);
    const icm = computeIcmPayouts(stacks, prizes);
    const rounded = icm.map((v) => Math.round(v));
    const diff = totalChips - rounded.reduce((s, v) => s + v, 0);
    if (rounded.length > 0) rounded[0] += diff;
    return contenders.map((p, idx) => ({
      player: p,
      amount: Math.max(0, rounded[idx] ?? p.chips),
    }));
  }, [contenders, totalChips, mode]);

  const canSettle =
    state.isHost &&
    contenders.length >= 2 &&
    (state.phase === 'WAITING' || state.phase === 'SHOWDOWN');

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[96] bg-black/78 backdrop-blur-md flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Live Table ICM Deal Maker"
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="w-[min(560px,95vw)] rounded-2xl p-5 bg-[#070b15]/97 border border-amber-400/40 shadow-[0_30px_90px_rgba(0,0,0,0.92)] flex flex-col gap-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-400/15 border border-amber-400/45 flex items-center justify-center">
                  <Handshake size={16} className="text-amber-300" />
                </div>
                <div>
                  <h2
                    className="text-base font-bold text-white"
                    style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                  >
                    Live Table Deal Maker (ICM &amp; Chip Chop)
                  </h2>
                  <p className="text-[11px] font-mono text-slate-400">
                    Total Pool in Play: ${totalChips.toLocaleString()} across {contenders.length} players
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-lg bg-white/[0.06] hover:bg-white/12 flex items-center justify-center text-slate-300 cursor-pointer"
                aria-label="Close Deal Maker"
              >
                <X size={15} />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'icm', label: 'Exact ICM Chop', sub: 'Malmuth-Harville' },
                  { id: 'chip', label: 'Chip Count Chop', sub: '1:1 Stack Value' },
                  { id: 'even', label: 'Equal Split', sub: 'Even Share' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    soundEngine.play('click');
                    setMode(m.id);
                  }}
                  className={`p-2.5 rounded-xl border text-center transition cursor-pointer ${
                    mode === m.id
                      ? 'bg-amber-400/20 border-amber-400 text-white'
                      : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  <div className="text-xs font-bold">{m.label}</div>
                  <div className="text-[10px] font-mono text-slate-400 mt-0.5">{m.sub}</div>
                </button>
              ))}
            </div>

            {contenders.length < 2 ? (
              <div className="p-6 text-center text-xs text-slate-400 bg-black/40 rounded-xl border border-white/10">
                At least 2 active players with chips are required to negotiate a deal.
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {proposed.map(({ player, amount }, idx) => {
                  const delta = amount - player.chips;
                  const pct = ((amount / Math.max(1, totalChips)) * 100).toFixed(1);
                  return (
                    <div
                      key={player.id}
                      className="px-3.5 py-2.5 rounded-xl bg-black/45 border border-white/10 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono text-xs font-black text-amber-300 w-5">
                          #{idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">{player.name}</div>
                          <div className="text-[10px] font-mono text-slate-400">
                            Current Stack: ${player.chips.toLocaleString()}
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono text-sm font-black text-emerald-300">
                          ${amount.toLocaleString()}{' '}
                          <span className="text-[10px] text-slate-400 font-normal">({pct}%)</span>
                        </div>
                        <div
                          className={`text-[10px] font-mono ${
                            delta > 0
                              ? 'text-cyan-300'
                              : delta < 0
                              ? 'text-rose-300'
                              : 'text-slate-500'
                          }`}
                        >
                          {delta >= 0 ? '+' : ''}${delta.toLocaleString()} vs stack
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/10">
              <span className="text-[11px] text-slate-400 flex items-center gap-1.5">
                <Scale size={12} className="text-cyan-300 shrink-0" />
                {canSettle
                  ? 'Ready to finalize & lock stacks.'
                  : 'Complete active hand (Showdown/Waiting) to execute deal.'}
              </span>
              <button
                type="button"
                disabled={!canSettle}
                onClick={() => {
                  soundEngine.play('fanfare');
                  onExecuteDeal(
                    proposed.map((x) => ({ playerId: x.player.id, amount: x.amount }))
                  );
                  onClose();
                }}
                className="cyber-btn-primary cyber-btn-sm disabled:opacity-40"
              >
                <CheckCircle2 size={14} />
                <span>Settle Chop Deal</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
