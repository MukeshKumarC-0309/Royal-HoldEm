import React, { useMemo, useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  HelpCircle,
  LogOut,
  Maximize2,
  MessageSquare,
  Minimize2,
  ReceiptText,
  Settings,
  UserMinus,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  POKER_VARIANTS,
  type ChatMessage,
  type PlayerActionType,
  type ShowdownWinner,
  type TableEmoteEvent,
  type TableState,
} from '@shared/types';
import { ActionBar } from './ActionBar';
import { BankrollHUD } from './BankrollHUD';
import { ChipStack } from './ChipStack';
import { EmoteBar } from './EmoteBar';
import type { FeltTheme } from './LoungeExplorer';
import { PlayerSeat } from './PlayerSeat';
import { PlayingCard } from './PlayingCard';
import { TableDrawer, type DrawerTab } from './TableDrawer';
import { TableInsightsHUD } from './TableInsightsHUD';
import type { UserPreferences } from '../types/preferences';

interface PokerTableViewProps {
  state: TableState;
  chat: ChatMessage[];
  activeEmotes: Record<number, TableEmoteEvent>;
  prefs: UserPreferences;
  onFeltThemeChange: (t: FeltTheme) => void;
  onToggleMute: () => void;
  onOpenSettings: () => void;
  onTakeSeat: (seatIndex: number) => void;
  onStandUp: () => void;
  onAddBot: (seatIndex?: number) => void;
  onRemoveBot: (seatIndex: number) => void;
  onAction: (action: PlayerActionType, amount?: number) => void;
  onDiscard: (cardId: string) => void;
  onStartHand: () => void;
  onResetTournament: () => void;
  onSendChat: (text: string, isEmote?: boolean) => void;
  onSendEmote: (emoji: string, label: string) => void;
  onLeaveRoom: () => void;
}

export const PokerTableView: React.FC<PokerTableViewProps> = ({
  state,
  chat,
  activeEmotes,
  prefs,
  onFeltThemeChange,
  onToggleMute,
  onOpenSettings,
  onTakeSeat,
  onStandUp,
  onAddBot,
  onRemoveBot,
  onAction,
  onDiscard,
  onStartHand,
  onResetTournament,
  onSendChat,
  onSendEmote,
  onLeaveRoom,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('ledger');
  const [copied, setCopied] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const openDrawer = (tab: DrawerTab) => {
    if (drawerOpen && drawerTab === tab) {
      setDrawerOpen(false);
    } else {
      setDrawerTab(tab);
      setDrawerOpen(true);
    }
  };

  const winningCardSet = useMemo(
    () => new Set(state.winningCardIds),
    [state.winningCardIds]
  );

  const winnerByPlayerId = useMemo(() => {
    const map = new Map<string, ShowdownWinner>();
    for (const w of state.winners) {
      const existing = map.get(w.playerId);
      if (existing) {
        map.set(w.playerId, {
          ...existing,
          amountWon: existing.amountWon + w.amountWon,
        });
      } else {
        map.set(w.playerId, w);
      }
    }
    return map;
  }, [state.winners]);

  const rotationOffset = state.yourSeatIndex >= 0 ? state.yourSeatIndex : 0;
  const visualSeats = useMemo(() => {
    return Array.from({ length: 6 }, (_, visualSlot) => {
      const serverSeatIndex = (visualSlot + rotationOffset) % 6;
      return {
        visualSlot,
        serverSeatIndex,
        player: state.seats[serverSeatIndex],
      };
    });
  }, [state.seats, rotationOffset]);

  const seatedCount = state.seats.filter(Boolean).length;
  const isSeated = state.yourSeatIndex >= 0;

  const copyRoomCode = () => {
    navigator.clipboard?.writeText(state.roomId).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const showdownSummary = useMemo(() => {
    if (state.phase !== 'SHOWDOWN' || state.winners.length === 0) return null;
    const unique = Array.from(winnerByPlayerId.values());
    if (unique.length === 1) {
      const w = unique[0];
      return {
        title: `${w.playerName} wins $${w.amountWon.toLocaleString()}`,
        subtitle: w.hand ? w.hand.description : 'Uncontested Pot',
      };
    }
    return {
      title: `Split / Side Pots Awarded`,
      subtitle: unique
        .map((w) => `${w.playerName} (+$${w.amountWon.toLocaleString()})`)
        .join('  •  '),
    };
  }, [state.phase, state.winners.length, winnerByPlayerId]);

  const variantInfo =
    POKER_VARIANTS[state.settings.variant] ?? POKER_VARIANTS.texas_holdem;

  const phaseLabel: Record<TableState['phase'], string> = {
    WAITING: 'WAITING',
    PREFLOP: 'PRE-FLOP',
    FLOP: 'THE FLOP',
    DISCARD: 'DISCARD 1 CARD',
    TURN: 'THE TURN',
    RIVER: 'THE RIVER',
    SHOWDOWN: 'SHOWDOWN',
  };

  const burnCount =
    state.phase === 'FLOP'
      ? 1
      : state.phase === 'TURN'
      ? 2
      : state.phase === 'RIVER' || state.phase === 'SHOWDOWN'
      ? Math.min(3, Math.max(0, state.communityCards.length - 2))
      : 0;

  return (
    <div
      className={`casino-room theme-felt--${prefs.feltTheme} theme-cardback--${prefs.cardBackTheme}`}
    >
      {/* Overhead Chandelier Lighting & Vignette */}
      <div className="room-spotlight" />
      <div className="room-vignette" />

      {/* Top Glass Header */}
      <header className="table-topbar">
        <div className="topbar-left">
          <div className="brand-crest">♠</div>
          <div className="table-meta">
            <h1 className="table-title">{state.settings.name}</h1>
            <div className="table-subtitle">
              <span className="variant-topbar-pill">{variantInfo.name}</span>
              <span className="dot">•</span>
              <span>{variantInfo.bettingLabel}</span>
              <span className="dot">•</span>
              <span>
                Blinds ${state.settings.smallBlind}/${state.settings.bigBlind}
              </span>
              <span className="dot">•</span>
              <span>Hand #{state.handNumber}</span>
            </div>
          </div>
        </div>

        <div className="topbar-center">
          <button
            className="room-code-pill"
            onClick={copyRoomCode}
            title="Copy Access Code to invite up to 5 friends"
          >
            <span className="room-code-label">ACCESS CODE</span>
            <span className="room-code-value">{state.roomId}</span>
            {copied ? <Check size={14} className="copied-icon" /> : <Copy size={14} />}
          </button>
        </div>

        <div className="topbar-right">
          {state.isHost && seatedCount < 6 && (
            <button
              className="topbar-btn"
              onClick={() => onAddBot()}
              title="Add an AI player to an empty seat (Host only)"
            >
              <Bot size={15} />
              <span>Add Bot</span>
            </button>
          )}

          {isSeated && (
            <button
              className="topbar-btn"
              onClick={onStandUp}
              title="Stand up to spectate"
            >
              <UserMinus size={15} />
              <span>Stand</span>
            </button>
          )}

          <button
            className={`topbar-btn ${
              drawerOpen && drawerTab === 'ledger' ? 'is-active' : ''
            }`}
            onClick={() => openDrawer('ledger')}
            title="Open Audited Transaction Ledger"
          >
            <ReceiptText size={15} />
            <span>Ledger ({state.transactions.length})</span>
          </button>

          <button
            className={`topbar-btn ${
              drawerOpen && drawerTab === 'chat' ? 'is-active' : ''
            }`}
            onClick={() => openDrawer('chat')}
          >
            <MessageSquare size={15} />
            <span>Chat</span>
          </button>

          <button
            className={`topbar-btn topbar-btn--icon ${rulesOpen ? 'is-active' : ''}`}
            onClick={() => setRulesOpen((v) => !v)}
            title={`${variantInfo.name} Rules`}
          >
            <HelpCircle size={16} />
          </button>

          <button
            className="topbar-btn topbar-btn--icon"
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
          >
            {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>

          <button
            className="topbar-btn topbar-btn--icon"
            onClick={onToggleMute}
            title={prefs.muted ? 'Unmute casino sounds' : 'Mute casino sounds'}
          >
            {prefs.muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>

          <button
            className="topbar-btn topbar-btn--icon"
            onClick={onOpenSettings}
            title="Table & UI Settings"
          >
            <Settings size={16} />
          </button>

          <button
            className="topbar-btn topbar-btn--danger"
            onClick={onLeaveRoom}
            title="Return to Lobby"
          >
            <LogOut size={15} />
            <span>Lobby</span>
          </button>
        </div>
      </header>

      {/* Live Bankroll & Chip Counter HUD (Top-Left) */}
      {prefs.showBankrollHud && <BankrollHUD state={state} />}

      {/* Live Table Intel, Pot Odds & Felt Switcher HUD (Top-Right) */}
      {prefs.showIntelHud && (
        <TableInsightsHUD
          state={state}
          feltTheme={prefs.feltTheme}
          onFeltThemeChange={onFeltThemeChange}
        />
      )}

      {/* Variant Rules Popover */}
      {rulesOpen && (
        <div className="variant-rules-popover">
          <div className="variant-rules-popover__top">
            <span className={`variant-chip variant-chip--${variantInfo.id}`}>
              {variantInfo.name}
            </span>
            <span className="variant-rules-meta">
              {variantInfo.holeCards} Hole Cards • {variantInfo.deckSize}-Card Deck
            </span>
          </div>
          <p className="variant-rules-text">{variantInfo.keyRule}</p>
          <p className="variant-rules-sub">{variantInfo.tagline}</p>
        </div>
      )}

      {/* Main Table Stage */}
      <main className="table-stage">
        <div className="poker-table-container">
          {/* Physical Oval Casino Table */}
          <div className="poker-table-outer-shadow" />
          <div className={`poker-table-rail theme-rail--${prefs.railTheme}`}>
            <div className="cupholder cupholder--tl" />
            <div className="cupholder cupholder--tr" />
            <div className="cupholder cupholder--bl" />
            <div className="cupholder cupholder--br" />

            {/* Mahogany Wood Racetrack */}
            <div className="poker-table-racetrack">
              {/* Brushed Brass Inner Trim */}
              <div className="poker-table-brass-rim">
                {/* Luxury Emerald Casino Baize Felt */}
                <div className="poker-table-felt">
                  <div className="felt-texture" />
                  <div className="felt-spotlight" />
                  <div className="felt-betting-line" />

                  {/* Realistic Dealer Deck Shoe + Chip Tray + Burn Pile at top of felt */}
                  <div className="dealer-station">
                    <div className="dealer-chip-rack" title="House Chip Tray">
                      <span className="rack-tube rack-tube--red" />
                      <span className="rack-tube rack-tube--green" />
                      <span className="rack-tube rack-tube--black" />
                      <span className="rack-tube rack-tube--purple" />
                      <span className="rack-tube rack-tube--gold" />
                    </div>
                    <div className="dealer-shoe" title="52-Card Linen Deck">
                      <div className="shoe-card shoe-card--3" />
                      <div className="shoe-card shoe-card--2" />
                      <div className="shoe-card shoe-card--1" />
                    </div>
                    {burnCount > 0 && (
                      <div className="burn-pile" title={`${burnCount} Burn Card(s)`}>
                        {Array.from({ length: burnCount }).map((_, i) => (
                          <div
                            key={i}
                            className="burn-card"
                            style={{ transform: `translate(${i * 3}px, ${-i * 2}px) rotate(${-10 + i * 6}deg)` }}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Embossed Center Felt Watermark */}
                  <div className="felt-watermark">
                    <span className="watermark-brand">ROYAL CLUB</span>
                    <span className="watermark-sub">
                      {variantInfo.name.toUpperCase()} • {variantInfo.bettingLabel.toUpperCase()} • ${state.settings.smallBlind}/${state.settings.bigBlind}
                    </span>
                  </div>

                  {/* Center Pot & Board Area */}
                  <div className="table-center-stage">
                    <div className="pot-header-row">
                      <span className="phase-badge">{phaseLabel[state.phase]}</span>
                      {state.totalPot > 0 && (
                        <div className="center-pot-cluster">
                          <ChipStack
                            amount={state.totalPot}
                            size="md"
                            label="POT"
                            className="center-pot-chips"
                          />
                          {state.pots.length > 1 && (
                            <div className="side-pots-row">
                              {state.pots.map((pot, idx) => (
                                <span key={idx} className="side-pot-pill">
                                  {idx === 0 ? 'Main' : `Side ${idx}`}: $
                                  {pot.amount.toLocaleString()}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* 5 Community Card Slots */}
                    <div className="community-board">
                      {[0, 1, 2, 3, 4].map((slotIdx) => {
                        const card = state.communityCards[slotIdx] ?? null;
                        const isHighlighted = Boolean(
                          card &&
                            state.phase === 'SHOWDOWN' &&
                            winningCardSet.has(card.id)
                        );
                        const isDimmed = Boolean(
                          card &&
                            state.phase === 'SHOWDOWN' &&
                            winningCardSet.size > 0 &&
                            !winningCardSet.has(card.id)
                        );

                        return (
                          <div key={slotIdx} className="board-slot">
                            {card ? (
                              <PlayingCard
                                key={`${state.handNumber}-${card.id}`}
                                card={card}
                                size="lg"
                                highlighted={isHighlighted}
                                dimmed={isDimmed}
                                dealFrom="shoe"
                                dealDelayMs={slotIdx < 3 ? slotIdx * 130 : 0}
                              />
                            ) : (
                              <div className="board-slot-placeholder" />
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Showdown Golden Sparkle Burst */}
                    {state.phase === 'SHOWDOWN' && state.winners.length > 0 && (
                      <div className="showdown-fx-burst" aria-hidden="true">
                        <span className="fx-spark fx-spark--1" />
                        <span className="fx-spark fx-spark--2" />
                        <span className="fx-spark fx-spark--3" />
                        <span className="fx-spark fx-spark--4" />
                        <span className="fx-spark fx-spark--5" />
                        <span className="fx-spark fx-spark--6" />
                      </div>
                    )}

                    {/* Showdown or Champion Banner */}
                    {state.champion ? (
                      <div className="showdown-banner showdown-banner--champion">
                        <div className="showdown-banner__title">
                          👑 {state.champion.playerName} WINS THE TABLE!
                        </div>
                        <div className="showdown-banner__sub">
                          All opponents eliminated • Final Stack $
                          {state.champion.chips.toLocaleString()}
                        </div>
                      </div>
                    ) : (
                      showdownSummary && (
                        <div className="showdown-banner">
                          <div className="showdown-banner__title">
                            🏆 {showdownSummary.title}
                          </div>
                          <div className="showdown-banner__sub">
                            {showdownSummary.subtitle}
                          </div>
                        </div>
                      )
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 6 Player Seats Around the Oval */}
          {visualSeats.map(({ visualSlot, serverSeatIndex, player }) => (
            <PlayerSeat
              key={serverSeatIndex}
              seatIndex={serverSeatIndex}
              visualSlot={visualSlot}
              player={player}
              isHero={player?.id === state.yourPlayerId}
              isActive={
                state.activeSeatIndex === serverSeatIndex &&
                state.phase !== 'WAITING' &&
                state.phase !== 'SHOWDOWN'
              }
              isDealer={state.dealerSeatIndex === serverSeatIndex}
              isSmallBlind={state.smallBlindSeatIndex === serverSeatIndex}
              isBigBlind={state.bigBlindSeatIndex === serverSeatIndex}
              turnDeadline={state.turnDeadline}
              turnTimeoutSec={state.settings.turnTimeoutSec}
              winningCardIds={winningCardSet}
              isShowdown={state.phase === 'SHOWDOWN'}
              handNumber={state.handNumber}
              winnerInfo={player ? winnerByPlayerId.get(player.id) : undefined}
              activeEmote={activeEmotes[serverSeatIndex]}
              canSitHere={!isSeated}
              canManageBots={state.isHost}
              isTableHost={Boolean(player && player.id === state.hostPlayerId)}
              onTakeSeat={onTakeSeat}
              onAddBot={onAddBot}
              onRemoveBot={onRemoveBot}
              onDiscardCard={onDiscard}
            />
          ))}
        </div>
      </main>

      {/* Floating Custom Emote Dock */}
      <EmoteBar disabled={!isSeated} onSendEmote={onSendEmote} />

      {/* Bottom Live Action Console */}
      <footer className="table-footer">
        <ActionBar
          state={state}
          onAction={onAction}
          onStartHand={onStartHand}
          onResetTournament={onResetTournament}
        />
      </footer>

      {/* Slide-Over Ledger, Chat & Hand Log Drawer */}
      <TableDrawer
        open={drawerOpen}
        activeTab={drawerTab}
        onTabChange={setDrawerTab}
        onClose={() => setDrawerOpen(false)}
        chat={chat}
        actionLog={state.actionLog}
        transactions={state.transactions}
        onSendChat={onSendChat}
      />
    </div>
  );
};
