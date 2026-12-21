import React, { useEffect, useState } from 'react';
import { Bot, Plus, Skull, UserPlus, X } from 'lucide-react';
import type {
  PlayerPublicState,
  ShowdownWinner,
  TableEmoteEvent,
  ThrowableKind,
} from '@shared/types';
import { ChipStack } from './ChipStack';
import { CyberAvatar } from './CyberAvatar';
import { EmoteGlyph } from './EmoteBar';
import { PlayingCard } from './PlayingCard';
import { THROWABLE_ITEMS } from './TableThrowablesOverlay';
import { getBannerSpec } from '../types/playerProfile';
import type { HeroCardScale, StackDisplayMode } from '../types/preferences';
import {
  OPPONENT_TAG_META,
  getOpponentNote,
  saveOpponentNote,
  type OpponentColorTag,
} from '../utils/playerNotes';

interface PlayerSeatProps {
  seatIndex: number; // Server seat index 0..5
  visualSlot: number; // 0=bottom-center(Hero), 1=bottom-left, 2=top-left, 3=top-center, 4=top-right, 5=bottom-right
  player: PlayerPublicState | null;
  isHero: boolean;
  isActive: boolean;
  isDealer: boolean;
  isSmallBlind: boolean;
  isBigBlind: boolean;
  positionLabel?: string;
  turnDeadline: number | null;
  turnTimeoutSec: number;
  winningCardIds: Set<string>;
  isShowdown: boolean;
  handNumber: number;
  effectiveBigBlind: number;
  heroCardScale: HeroCardScale;
  stackDisplayMode: StackDisplayMode;
  cardPeelMode?: boolean;
  winnerInfo?: ShowdownWinner;
  activeEmote?: TableEmoteEvent;
  canSitHere: boolean;
  canManageBots: boolean;
  isTableHost: boolean;
  onHeroAvatarEgg?: () => void;
  onTakeSeat: (seatIndex: number) => void;
  onAddBot: (seatIndex: number) => void;
  onRemoveBot: (seatIndex: number) => void;
  onDiscardCard?: (cardId: string) => void;
  onThrowItem?: (targetSeatIndex: number, item: ThrowableKind) => void;
  canThrow?: boolean;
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
  positionLabel,
  turnDeadline,
  turnTimeoutSec,
  winningCardIds,
  isShowdown,
  handNumber,
  effectiveBigBlind,
  heroCardScale,
  stackDisplayMode,
  cardPeelMode = false,
  winnerInfo,
  activeEmote,
  canSitHere,
  canManageBots,
  isTableHost,
  onHeroAvatarEgg,
  onTakeSeat,
  onAddBot,
  onRemoveBot,
  onDiscardCard,
  onThrowItem,
  canThrow,
}) => {
  const [remainingRatio, setRemainingRatio] = useState(1);
  const [hudOpen, setHudOpen] = useState(false);
  const [scoutTag, setScoutTag] = useState<OpponentColorTag>('none');
  const [scoutNote, setScoutNote] = useState('');
  const [peelRevealed, setPeelRevealed] = useState(false);
  const [iceVeinsFlex, setIceVeinsFlex] = useState(false);
  const heroPokesRef = React.useRef<{ count: number; last: number }>({ count: 0, last: 0 });

  useEffect(() => {
    setPeelRevealed(false);
  }, [handNumber]);

  useEffect(() => {
    if (!player || isHero) return;
    const saved = getOpponentNote(player.name);
    setScoutTag(saved.tag);
    setScoutNote(saved.note);
  }, [player?.name, isHero]);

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
  const bannerSpec = player.profile?.banner ? getBannerSpec(player.profile.banner) : null;
  const isHotStreak = Boolean((player.winStreak ?? 0) >= 2 && !player.eliminated);
  const isUnlimited = Boolean(player.unlimitedBankroll);
  const showPeelShield = Boolean(
    cardPeelMode &&
      isHero &&
      !peelRevealed &&
      !isShowdown &&
      !player.folded &&
      !player.needsDiscard &&
      hasCards
  );
  const bbCount = (player.chips / Math.max(1, effectiveBigBlind)).toFixed(1);
  const stackLabel = isUnlimited
    ? '∞ UNLIMITED'
    : stackDisplayMode === 'bb'
    ? `${bbCount} BB`
    : stackDisplayMode === 'both'
    ? `$${player.chips.toLocaleString()} · ${bbCount}BB`
    : `$${player.chips.toLocaleString()}`;
  const heroCardSize =
    player.holeCards.length >= 4
      ? heroCardScale === 'jumbo'
        ? 'md'
        : 'sm'
      : heroCardScale === 'jumbo'
      ? 'lg'
      : heroCardScale === 'compact'
      ? 'sm'
      : 'md';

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
      case 'straddle':
        return `STRADDLE $${(amount ?? 0).toLocaleString()}`;
      case 'cashout':
        return `EV $${(amount ?? 0).toLocaleString()}`;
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
      } ${isWinner ? 'is-winner-seat' : ''} ${isHotStreak ? 'is-hot-streak' : ''} ${
        hudOpen ? 'is-hud-open' : ''
      }`}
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
          onMouseEnter={showPeelShield ? () => setPeelRevealed(true) : undefined}
          onMouseLeave={cardPeelMode && isHero ? () => setPeelRevealed(false) : undefined}
          onClick={showPeelShield ? () => setPeelRevealed(true) : undefined}
          className={`seat-cards relative seat-cards--count-${player.holeCards.length} ${
            isHero ? 'seat-cards--hero' : 'seat-cards--opponent'
          } ${player.folded ? 'seat-cards--folded' : ''} ${
            isHero && player.needsDiscard ? 'seat-cards--discard-mode' : ''
          }`}
        >
          {showPeelShield && (
            <div className="card-peel-shield" title="Hover or tap to squeeze-peel your hole cards">
              <span>HOVER TO PEEL</span>
            </div>
          )}
          {player.winEquityPct !== undefined && !player.folded && !player.eliminated && (
            <div
              className="absolute -top-6 left-1/2 -translate-x-1/2 z-30 px-2 py-0.5 rounded font-mono text-[10px] font-black tracking-wider whitespace-nowrap border shadow-[0_6px_16px_rgba(0,0,0,0.8)]"
              style={{
                background:
                  player.winEquityPct >= 55
                    ? 'rgba(6, 78, 59, 0.95)'
                    : player.winEquityPct >= 30
                    ? 'rgba(120, 53, 15, 0.95)'
                    : 'rgba(136, 19, 55, 0.95)',
                borderColor:
                  player.winEquityPct >= 55
                    ? '#34d399'
                    : player.winEquityPct >= 30
                    ? '#fbbf24'
                    : '#fb7185',
                color: '#ffffff',
              }}
            >
              {player.winEquityPct}% WIN
            </div>
          )}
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
                  size={isHero ? heroCardSize : 'xs'}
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
      {(activeEmote || iceVeinsFlex) && (
        <div key={activeEmote?.id ?? 'ice-veins'} className="seat-emote-bubble">
          {iceVeinsFlex ? (
            <span className="seat-emote-label text-cyan-200">😎 ICE IN MY VEINS</span>
          ) : activeEmote ? (
            <>
              <EmoteGlyph code={activeEmote.emoji} size={15} />
              {activeEmote.label && (
                <span className="seat-emote-label">{activeEmote.label}</span>
              )}
            </>
          ) : null}
        </div>
      )}

      {/* Main Player Pod (Styled with Player Banner + Click for Rich Smart HUD) */}
      <div
        className="player-pod cursor-pointer"
        style={
          bannerSpec && !player.eliminated
            ? {
                background: bannerSpec.gradient,
                borderColor: isActive ? '#22d3ee' : bannerSpec.borderColor,
              }
            : undefined
        }
        onClick={() => setHudOpen((v) => !v)}
        title="Click to inspect live Player Card, Smart HUD & Scout Notes"
      >
        {hudOpen && hud && (
          <div
            onClick={(e) => e.stopPropagation()}
            className={`absolute z-[95] w-60 p-3 rounded-xl bg-[#070b15] border border-cyan-400/65 shadow-[0_24px_56px_rgba(0,0,0,0.98),0_0_0_1px_rgba(34,211,238,0.18)] flex flex-col gap-2 text-left ${
              visualSlot === 1
                ? 'left-[calc(100%+10px)] bottom-0'
                : visualSlot === 2
                ? 'left-[calc(100%+10px)] top-0'
                : visualSlot === 4
                ? 'right-[calc(100%+10px)] top-0'
                : visualSlot === 5
                ? 'right-[calc(100%+10px)] bottom-0'
                : visualSlot === 3
                ? 'top-[calc(100%+10px)] left-1/2 -translate-x-1/2'
                : 'bottom-[calc(100%+10px)] left-1/2 -translate-x-1/2'
            }`}
          >
            <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-1.5">
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-white truncate">
                  {player.profile?.clubTag ? `[${player.profile.clubTag}] ` : ''}
                  {player.name}
                </div>
                {player.profile?.title && (
                  <div
                    className="text-[9.5px] font-mono uppercase tracking-wider truncate"
                    style={{ color: bannerSpec?.accentText ?? '#67e8f9' }}
                  >
                    {player.profile.title}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {player.profile?.region && (
                  <span className="px-1.5 py-0.5 rounded bg-white/[0.06] font-mono text-[9px] text-slate-300">
                    {player.profile.region}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setHudOpen(false)}
                  aria-label="Close HUD"
                  className="p-0.5 rounded text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X size={11} />
                </button>
              </div>
            </div>

            {player.profile?.bio && (
              <div className="text-[10px] italic text-slate-300 leading-snug">
                &ldquo;{player.profile.bio}&rdquo;
              </div>
            )}

            <div className="grid grid-cols-4 gap-1.5 text-center font-mono text-[9.5px]">
              <div className="p-1 rounded bg-white/[0.04]">
                <div className="text-slate-400">HDS</div>
                <strong className="text-white">{hud.handsPlayed}</strong>
              </div>
              <div className="p-1 rounded bg-white/[0.04]">
                <div className="text-slate-400">VPIP</div>
                <strong className="text-cyan-300">{vpipPct}%</strong>
              </div>
              <div className="p-1 rounded bg-white/[0.04]">
                <div className="text-slate-400">PFR</div>
                <strong className="text-amber-300">{pfrPct}%</strong>
              </div>
              <div className="p-1 rounded bg-white/[0.04]">
                <div className="text-slate-400">KO</div>
                <strong className="text-emerald-300">{hud.knockouts}</strong>
              </div>
            </div>

            {!isHero && (
              <div className="pt-1.5 border-t border-white/10 flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-1">
                  {(['none', 'shark', 'whale', 'maniac', 'nit', 'reg'] as OpponentColorTag[]).map(
                    (tagKey) => (
                      <button
                        key={tagKey}
                        type="button"
                        title={`Tag as ${OPPONENT_TAG_META[tagKey].label}`}
                        onClick={() => {
                          setScoutTag(tagKey);
                          saveOpponentNote(player.name, { tag: tagKey });
                        }}
                        className={`w-5 h-5 rounded-full border cursor-pointer transition ${
                          scoutTag === tagKey ? 'scale-115 ring-2 ring-white' : 'opacity-65 hover:opacity-100'
                        }`}
                        style={{
                          backgroundColor: OPPONENT_TAG_META[tagKey].color,
                          borderColor: 'rgba(255,255,255,0.4)',
                        }}
                      />
                    )
                  )}
                </div>
                <input
                  type="text"
                  maxLength={70}
                  value={scoutNote}
                  onChange={(e) => {
                    setScoutNote(e.target.value);
                    saveOpponentNote(player.name, { note: e.target.value });
                  }}
                  placeholder="Private scout note (auto-saved)..."
                  className="w-full px-2 py-1 rounded bg-black/60 border border-white/15 text-[10px] text-slate-200 placeholder:text-slate-500 outline-none focus:border-cyan-400"
                />

                {canThrow && onThrowItem && (
                  <div className="pt-1 border-t border-white/10">
                    <div className="text-[9px] font-mono uppercase tracking-widest text-slate-400 mb-1">
                      Throw Table Item
                    </div>
                    <div className="grid grid-cols-6 gap-1">
                      {THROWABLE_ITEMS.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          title={`Throw ${t.label} at ${player.name}`}
                          onClick={() => {
                            onThrowItem(seatIndex, t.id);
                            setHudOpen(false);
                          }}
                          className="h-7 rounded-lg bg-white/[0.05] hover:bg-cyan-400/20 border border-white/10 hover:border-cyan-400/50 flex items-center justify-center text-sm transition hover:scale-110 cursor-pointer"
                        >
                          {t.emoji}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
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

        {/* Vector Emblem Medallion + Countdown Ring (6× tap on Hero avatar -> Ice In My Veins Egg!) */}
        <div
          className="avatar-medallion"
          onClick={(e) => {
            if (!isHero) return;
            e.stopPropagation();
            const now = Date.now();
            if (now - heroPokesRef.current.last > 2000) {
              heroPokesRef.current = { count: 1, last: now };
            } else {
              heroPokesRef.current = { count: heroPokesRef.current.count + 1, last: now };
            }
            if (heroPokesRef.current.count >= 6) {
              heroPokesRef.current.count = 0;
              setIceVeinsFlex(true);
              setTimeout(() => setIceVeinsFlex(false), 3200);
              onHeroAvatarEgg?.();
            } else {
              setHudOpen((v) => !v);
            }
          }}
        >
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
            <CyberAvatar
              avatar={player.avatar}
              frame={player.profile?.frame}
              size="md"
              className="border-none bg-transparent shadow-none"
            />
          )}
          {player.isBot && !player.eliminated && (
            <span className="bot-badge" title="AI Opponent">
              <Bot size={9} />
            </span>
          )}
        </div>

        {/* Name, Club Tag, Title & Stack */}
        <div className="player-info">
          <div className="player-name-row">
            {player.profile?.clubTag && (
              <span
                className="text-[9.5px] font-mono font-black tracking-tight shrink-0"
                style={{ color: bannerSpec?.accentText ?? '#67e8f9' }}
              >
                [{player.profile.clubTag}]
              </span>
            )}
            <span className="player-name">{player.name}</span>
            {positionLabel && !player.eliminated && (
              <span
                title={`Table Position: ${positionLabel}`}
                className={`px-1 py-0.2 rounded font-mono text-[8.5px] font-black tracking-wider shrink-0 border ${
                  positionLabel === 'BTN'
                    ? 'bg-amber-400/20 border-amber-300/60 text-amber-200'
                    : positionLabel === 'SB' || positionLabel === 'BB'
                    ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                    : 'bg-white/[0.08] border-white/20 text-slate-200'
                }`}
              >
                {positionLabel}
              </span>
            )}
            {isTableHost && <span className="host-tag">HOST</span>}
            {isHero && <span className="you-tag">YOU</span>}
          </div>
          {player.profile?.title && !player.eliminated && (
            <div
              className="text-[9px] font-mono uppercase tracking-wider truncate leading-tight opacity-90"
              style={{ color: bannerSpec?.accentText ?? '#94a3b8' }}
            >
              {player.profile.title}
            </div>
          )}
          <div className="flex items-center gap-1.5 mt-0.5">
            <div
              className={`player-stack !mt-0 ${player.chips === 0 ? 'is-zero' : ''} ${
                isUnlimited ? '!text-amber-300 tracking-wider drop-shadow-[0_0_8px_rgba(251,191,36,0.55)]' : ''
              }`}
            >
              {stackLabel}
            </div>
            {!isHero && scoutTag !== 'none' && !player.eliminated && (
              <span
                title={`Tagged: ${OPPONENT_TAG_META[scoutTag].label}`}
                className="px-1 rounded font-mono text-[7.5px] font-black uppercase tracking-wider border shrink-0 leading-[14px]"
                style={{
                  backgroundColor: OPPONENT_TAG_META[scoutTag].bg,
                  borderColor: OPPONENT_TAG_META[scoutTag].color,
                  color: '#fff',
                }}
              >
                {OPPONENT_TAG_META[scoutTag].label}
              </span>
            )}
            {isHotStreak && (
              <span
                title={`On Fire — ${player.winStreak} consecutive hands won!`}
                className="px-1 rounded text-[8.5px] font-mono font-black bg-orange-500/25 text-orange-200 border border-orange-400/60 shrink-0 leading-[14px]"
              >
                🔥{player.winStreak}×
              </span>
            )}
            {player.hasSquid !== undefined && !player.eliminated && (
              <span
                title={
                  player.hasSquid
                    ? 'Squid Holder — win a pot to become Safe!'
                    : 'Safe from Squid Penalty this round!'
                }
                className={`px-1 rounded text-[8.5px] font-mono font-bold shrink-0 leading-[14px] ${
                  player.hasSquid
                    ? 'bg-fuchsia-500/25 text-fuchsia-200 border border-fuchsia-400/50'
                    : 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/45'
                }`}
              >
                {player.hasSquid ? '🦑' : '🛡️'}
              </span>
            )}
          </div>
        </div>

        {/* Floating Action / Winner / Eliminated Badge */}
        {player.eliminated ? (
          <div className="status-pill status-pill--eliminated">
            ELIMINATED {player.eliminatedAtHand ? `• H#${player.eliminatedAtHand}` : ''}
          </div>
        ) : player.sittingOut ? (
          <div className="status-pill status-pill--fold">SITTING OUT</div>
        ) : player.needsDiscard ? (
          <div className="status-pill status-pill--raise">
            DROP {Math.max(1, player.needsDiscardCount || 1)}
          </div>
        ) : player.evCashedOut ? (
          <div className="status-pill status-pill--winner">EV LOCKED</div>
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
