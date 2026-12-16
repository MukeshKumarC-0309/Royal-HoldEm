import React, { useEffect, useState } from 'react';
import { Bot, Plus, Skull, UserPlus, X } from 'lucide-react';
import type {
  PlayerPublicState,
  ShowdownWinner,
  TableEmoteEvent,
} from '@shared/types';
import { ChipStack } from './ChipStack';
import { CyberAvatar } from './CyberAvatar';
import { EmoteGlyph } from './EmoteBar';
import { PlayingCard } from './PlayingCard';

interface PlayerSeatProps {
  seatIndex: number; // Server seat index 0..5
  visualSlot: number; // 0=bottom-center(Hero), 1=bottom-left, 2=top-left, 3=top-center, 4=top-right, 5=bottom-right
  player: PlayerPublicState | null;
  isHero: boolean;
  isActive: boolean;
  isDealer: boolean;
  isSmallBlind: boolean;
  isBigBlind: boolean;
  turnDeadline: number | null;
  turnTimeoutSec: number;
  winningCardIds: Set<string>;
  isShowdown: boolean;
  handNumber: number;
  winnerInfo?: ShowdownWinner;
  activeEmote?: TableEmoteEvent;
  canSitHere: boolean;
  canManageBots: boolean;
  isTableHost: boolean;
  onTakeSeat: (seatIndex: number) => void;
  onAddBot: (seatIndex: number) => void;
  onRemoveBot: (seatIndex: number) => void;
  onDiscardCard?: (cardId: string) => void;
}

export const PlayerSeat: React.FC<PlayerSeatProps> = ({
  seatIndex,
  visualSlot,
  player,
  isHero,
  isActive,
  isDealer,
  isSmallBlind,
  isBigBlind,
  turnDeadline,
  turnTimeoutSec,
  winningCardIds,
  isShowdown,
  handNumber,
  winnerInfo,
  activeEmote,
  canSitHere,
  canManageBots,
  isTableHost,
  onTakeSeat,
  onAddBot,
  onRemoveBot,
  onDiscardCard,
}) => {
  const [remainingRatio, setRemainingRatio] = useState(1);
  const [hudOpen, setHudOpen] = useState(false);

  const hud = player?.hudStats;
  const vpipPct = hud && hud.handsPlayed > 0 ? Math.round((hud.vpipCount / hud.handsPlayed) * 100) : 0;
  const pfrPct = hud && hud.handsPlayed > 0 ? Math.round((hud.pfrCount / hud.handsPlayed) * 100) : 0;

  useEffect(() => {
    if (!isActive || !turnDeadline) {
      setRemainingRatio(1);
      return;
    }
    const totalMs = turnTimeoutSec * 1000;
    const tick = () => {
      const left = Math.max(0, turnDeadline - Date.now());
      setRemainingRatio(Math.min(1, left / totalMs));
    };
    tick();
    const interval = setInterval(tick, 100);
    return () => clearInterval(interval);
  }, [isActive, turnDeadline, turnTimeoutSec]);

  if (!player) {
    return (
      <div className={`seat-anchor seat-slot--${visualSlot}`}>
        <div className="empty-seat-pod">
          <span className="empty-seat-number">SEAT {seatIndex + 1}</span>
          <div className="empty-seat-actions">
            {canSitHere && (
              <button
                className="empty-seat-btn empty-seat-btn--sit"
                onClick={() => onTakeSeat(seatIndex)}
                title="Take this seat"
              >
                <UserPlus size={13} />
                <span>Sit</span>
              </button>
            )}
            {canManageBots && (
              <button
                className="empty-seat-btn empty-seat-btn--bot"
                onClick={() => onAddBot(seatIndex)}
                title="Add AI opponent (Host only)"
              >
                <Plus size={13} />
                <span>Bot</span>
              </button>
            )}
            {!canSitHere && !canManageBots && (
              <span className="empty-seat-open">OPEN</span>
            )}
          </div>
        </div>
      </div>
    );
  }

  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - remainingRatio);
  const timerColor =
    remainingRatio > 0.45 ? '#22d3ee' : remainingRatio > 0.22 ? '#f59e0b' : '#f43f5e';

  const isWinner = Boolean(winnerInfo);
  const hasCards = player.holeCards.length > 0 && !player.eliminated;

  const actionLabel = (() => {
    if (player.eliminated) return null;
    if (!player.lastAction) return null;
    const { type, amount } = player.lastAction;
    switch (type) {
      case 'fold':
        return 'FOLD';
      case 'check':
        return 'CHECK';
      case 'call':
        return `CALL $${(amount ?? 0).toLocaleString()}`;
      case 'bet':
        return `BET $${(amount ?? 0).toLocaleString()}`;
      case 'raise':
        return `RAISE $${(amount ?? 0).toLocaleString()}`;
      case 'all-in':
        return 'ALL-IN';
      case 'blind':
        return isSmallBlind ? 'SB' : 'BB';
      case 'discard':
        return 'DISCARDED';
      default:
        return null;
    }
  })();

  const dealOrigin = `seat-${visualSlot}` as
    | 'seat-0'
    | 'seat-1'
    | 'seat-2'
    | 'seat-3'
    | 'seat-4'
    | 'seat-5';

  return (
    <div
      className={`seat-anchor seat-slot--${visualSlot} ${isHero ? 'is-hero-seat' : ''} ${
        isActive ? 'is-active-turn' : ''
      } ${player.folded && !player.eliminated ? 'is-folded' : ''} ${
        player.eliminated ? 'is-eliminated' : ''
      } ${isWinner ? 'is-winner-seat' : ''}`}
    >
      {/* Bet chips & Dealer puck placed inward toward the felt */}
      <div className={`seat-felt-zone seat-felt-zone--slot-${visualSlot}`}>
        {isDealer && !player.eliminated && (
          <div className="dealer-puck" title="Dealer Button">
            D
          </div>
        )}
        {player.currentBet > 0 && (
          <ChipStack amount={player.currentBet} size="sm" className="seat-bet-chips" />
        )}
      </div>

      {/* Hole Cards */}
      {hasCards && (
        <div
          className={`seat-cards seat-cards--count-${player.holeCards.length} ${
            isHero ? 'seat-cards--hero' : 'seat-cards--opponent'
          } ${player.folded ? 'seat-cards--folded' : ''} ${
            isHero && player.needsDiscard ? 'seat-cards--discard-mode' : ''
          }`}
        >
          {isHero && player.needsDiscard && (
            <div className="discard-prompt-pill">CLICK 1 CARD TO DISCARD</div>
          )}
          {player.holeCards.map((card, idx) => {
            const isHighlighted = Boolean(card && isShowdown && winningCardIds.has(card.id));
            const isDimmed = Boolean(
              isShowdown && winningCardIds.size > 0 && card && !winningCardIds.has(card.id)
            );
            const canClickDiscard = Boolean(isHero && player.needsDiscard && card && onDiscardCard);
            return (
              <div
                key={`${handNumber}-${card ? card.id : `hidden-${idx}`}`}
                className={`seat-card-wrapper seat-card-wrapper--${idx} ${
                  canClickDiscard ? 'is-discardable' : ''
                }`}
                onClick={canClickDiscard && card ? () => onDiscardCard?.(card.id) : undefined}
                title={canClickDiscard ? 'Click to discard this card' : undefined}
              >
                <PlayingCard
                  card={card}
                  size={isHero ? (player.holeCards.length >= 4 ? 'sm' : 'md') : 'xs'}
                  highlighted={isHighlighted}
                  dimmed={isDimmed}
                  dealFrom={dealOrigin}
                  dealDelayMs={visualSlot * 75 + idx * 140}
                />
              </div>
            );
          })}
        </div>
      )}

      {/* Floating Live Table Emote Bubble */}
      {activeEmote && (
        <div key={activeEmote.id} className="seat-emote-bubble">
          <EmoteGlyph code={activeEmote.emoji} size={15} />
          {activeEmote.label && (
            <span className="seat-emote-label">{activeEmote.label}</span>
          )}
        </div>
      )}

      {/* Main Player Pod (Click for Live Smart HUD Stats) */}
      <div
        className="player-pod cursor-pointer"
        onClick={() => setHudOpen((v) => !v)}
        title="Click to inspect live Smart HUD stats"
      >
        {hudOpen && hud && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute -top-16 left-1/2 -translate-x-1/2 z-50 px-3 py-2 rounded-lg bg-[#050812]/95 border border-cyan-400/50 shadow-[0_12px_30px_rgba(0,0,0,0.85)] backdrop-blur-xl flex items-center gap-3 whitespace-nowrap text-[10px] font-mono"
          >
            <div>
              <span className="text-slate-400">HDS </span>
              <strong className="text-white">{hud.handsPlayed}</strong>
            </div>
            <div>
              <span className="text-slate-400">VPIP </span>
              <strong className="text-cyan-300">{vpipPct}%</strong>
            </div>
            <div>
              <span className="text-slate-400">PFR </span>
              <strong className="text-amber-300">{pfrPct}%</strong>
            </div>
            {hud.knockouts > 0 && (
              <div>
                <span className="text-slate-400">KO </span>
                <strong className="text-emerald-300">{hud.knockouts}</strong>
              </div>
            )}
          </div>
        )}
        {player.isBot && canManageBots && (
          <button
            className="bot-remove-btn"
            onClick={() => onRemoveBot(seatIndex)}
            title="Remove bot from table (Host only)"
          >
            <X size={11} />
          </button>
        )}

        {/* Vector Emblem Medallion + Countdown Ring */}
        <div className="avatar-medallion">
          {isActive && turnDeadline && (
            <svg className="timer-ring" viewBox="0 0 60 60">
              <circle
                cx="30"
                cy="30"
                r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="3.5"
              />
              <circle
                cx="30"
                cy="30"
                r={radius}
                fill="none"
                stroke={timerColor}
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                transform="rotate(-90 30 30)"
                style={{ transition: 'stroke-dashoffset 0.1s linear, stroke 0.25s ease' }}
              />
            </svg>
          )}
          {player.eliminated ? (
            <Skull size={18} className="text-rose-400" />
          ) : (
            <CyberAvatar avatar={player.avatar} size="md" className="border-none bg-transparent shadow-none" />
          )}
          {player.isBot && !player.eliminated && (
            <span className="bot-badge" title="AI Opponent">
              <Bot size={9} />
            </span>
          )}
        </div>

        {/* Name & Stack */}
        <div className="player-info">
          <div className="player-name-row">
            <span className="player-name">{player.name}</span>
            {isTableHost && <span className="host-tag">HOST</span>}
            {isHero && <span className="you-tag">YOU</span>}
          </div>
          <div className={`player-stack ${player.chips === 0 ? 'is-zero' : ''}`}>
            ${player.chips.toLocaleString()}
          </div>
        </div>

        {/* Floating Action / Winner / Eliminated Badge */}
        {player.eliminated ? (
          <div className="status-pill status-pill--eliminated">
            ELIMINATED {player.eliminatedAtHand ? `• H#${player.eliminatedAtHand}` : ''}
          </div>
        ) : player.needsDiscard ? (
          <div className="status-pill status-pill--raise">DISCARDING...</div>
        ) : isWinner && winnerInfo ? (
          <div className="status-pill status-pill--winner">
            WIN +${winnerInfo.amountWon.toLocaleString()}
          </div>
        ) : player.allIn ? (
          <div className="status-pill status-pill--allin">ALL-IN</div>
        ) : actionLabel ? (
          <div className={`status-pill status-pill--${player.lastAction?.type}`}>
            {actionLabel}
          </div>
        ) : null}

        {/* Revealed Hand Category at Showdown */}
        {isShowdown && player.revealedHand && !player.folded && !player.eliminated && (
          <div className="showdown-hand-tag">{player.revealedHand.category}</div>
        )}
      </div>
    </div>
  );
};
