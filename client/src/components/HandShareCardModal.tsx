import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Download, Image as ImageIcon, X } from 'lucide-react';
import { POKER_VARIANTS, type Card, type PokerVariant, type ShowdownWinner } from '@shared/types';
import { soundEngine } from '../utils/soundEngine';

export interface ShareCardHandData {
  handNumber: number;
  roomName: string;
  roomId: string;
  variant: PokerVariant;
  totalPot: number;
  heroCards: Card[];
  communityCards: Card[];
  winners: ShowdownWinner[];
}

interface HandShareCardModalProps {
  hand: ShareCardHandData | null;
  onClose: () => void;
}

const RANK_STR: Record<number, string> = {
  2: '2',
  3: '3',
  4: '4',
  5: '5',
  6: '6',
  7: '7',
  8: '8',
  9: '9',
  10: '10',
  11: 'J',
  12: 'Q',
  13: 'K',
  14: 'A',
};

const SUIT_SYM: Record<string, { sym: string; color: string }> = {
  spades: { sym: '♠', color: '#e2e8f0' },
  hearts: { sym: '♥', color: '#fb7185' },
  diamonds: { sym: '♦', color: '#38bdf8' },
  clubs: { sym: '♣', color: '#34d399' },
};

function drawCard(
  ctx: CanvasRenderingContext2D,
  card: Card,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.save();
  ctx.fillStyle = '#0c1324';
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.65)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();

  const s = SUIT_SYM[card.suit] ?? SUIT_SYM.spades;
  const r = RANK_STR[card.rank] ?? String(card.rank);
  ctx.fillStyle = s.color;
  ctx.font = '800 26px "Space Grotesk", sans-serif';
  ctx.fillText(r, x + 12, y + 32);

  ctx.font = '700 44px serif';
  ctx.textAlign = 'center';
  ctx.fillText(s.sym, x + w / 2, y + h / 2 + 24);
  ctx.restore();
}

export const HandShareCardModal: React.FC<HandShareCardModalProps> = ({ hand, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!hand || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1200;
    const H = 630;
    canvas.width = W;
    canvas.height = H;

    // Deep futuristic radial gradient background
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#040814');
    bg.addColorStop(0.5, '#091529');
    bg.addColorStop(1, '#050b18');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Glowing cyan/gold accent border
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.55)';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, W - 48, H - 48);

    // Header
    ctx.fillStyle = '#22d3ee';
    ctx.font = '700 18px monospace';
    ctx.fillText('APEX ROYALE · BROADCAST HAND SNAPSHOT', 64, 82);

    const vName = POKER_VARIANTS[hand.variant]?.name ?? hand.variant;
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 38px "Space Grotesk", sans-serif';
    ctx.fillText(`Hand #${hand.handNumber} — ${vName}`, 64, 132);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 20px monospace';
    ctx.fillText(`${hand.roomName} [${hand.roomId}]`, 64, 166);

    // Pot pill top-right
    ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(W - 340, 62, 276, 86, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fbbf24';
    ctx.font = '700 16px monospace';
    ctx.fillText('TOTAL POT', W - 314, 96);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 34px monospace';
    ctx.fillText(`$${hand.totalPot.toLocaleString()}`, W - 314, 134);

    // Community Board section
    ctx.fillStyle = '#67e8f9';
    ctx.font = '700 16px monospace';
    ctx.fillText('COMMUNITY BOARD', 64, 236);

    if (hand.communityCards.length > 0) {
      hand.communityCards.slice(0, 5).forEach((c, idx) => {
        drawCard(ctx, c, 64 + idx * 114, 256, 98, 138);
      });
    } else {
      ctx.fillStyle = '#64748b';
      ctx.font = '600 22px sans-serif';
      ctx.fillText('Won Preflop (No Community Cards Dealt)', 64, 324);
    }

    // Hero Hole Cards on right side
    ctx.fillStyle = '#34d399';
    ctx.font = '700 16px monospace';
    ctx.fillText('HERO HAND', 690, 236);
    if (hand.heroCards.length > 0) {
      const gap = hand.heroCards.length >= 4 ? 86 : 110;
      hand.heroCards.slice(0, 5).forEach((c, idx) => {
        drawCard(ctx, c, 690 + idx * gap, 256, 88, 128);
      });
    } else {
      ctx.fillStyle = '#64748b';
      ctx.font = '600 20px sans-serif';
      ctx.fillText('Spectated Hand', 690, 324);
    }

    // Winner Banner Footer
    ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(64, 456, W - 128, 108, 18);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#34d399';
    ctx.font = '700 15px monospace';
    ctx.fillText('SHOWDOWN RESULT', 94, 492);

    const winLine =
      hand.winners
        .slice(0, 2)
        .map(
          (w) =>
            `${w.playerName} +$${w.amountWon.toLocaleString()}${
              w.hand ? ` (${w.hand.description})` : ''
            }`
        )
        .join('  ·  ') || 'Hand Completed';

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 26px "Space Grotesk", sans-serif';
    ctx.fillText(winLine.slice(0, 74), 94, 536);
  }, [hand]);

  const handleDownload = () => {
    if (!canvasRef.current || !hand) return;
    soundEngine.play('claim');
    const url = canvasRef.current.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `apex-royale-hand-${hand.handNumber}-${hand.roomId}.png`;
    a.click();
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  };

  return (
    <AnimatePresence>
      {hand && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[98] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Broadcast PNG Hand Share Card"
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            onClick={(e) => e.stopPropagation()}
            className="w-[min(760px,95vw)] rounded-2xl p-5 bg-[#070b15]/97 border border-cyan-400/40 shadow-[0_32px_95px_rgba(0,0,0,0.92)] flex flex-col gap-4"
          >
            <div className="flex items-center justify-between pb-2.5 border-b border-white/10">
              <div className="flex items-center gap-2 text-white font-bold text-sm">
                <ImageIcon size={16} className="text-cyan-300" />
                <span>Broadcast Hand Share Card (1200×630 PNG)</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-lg bg-white/[0.06] flex items-center justify-center text-slate-300 cursor-pointer"
                aria-label="Close Share Card Studio"
              >
                <X size={15} />
              </button>
            </div>

            <div className="rounded-xl overflow-hidden border border-white/15 bg-black">
              <canvas ref={canvasRef} className="w-full h-auto block" />
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-slate-400">
                High-resolution PNG ready for Discord, X, or group chats.
              </span>
              <button
                type="button"
                onClick={handleDownload}
                className="cyber-btn-primary cyber-btn-sm"
              >
                {saved ? <Check size={14} /> : <Download size={14} />}
                <span>{saved ? 'Downloaded PNG!' : 'Download .PNG Card'}</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
