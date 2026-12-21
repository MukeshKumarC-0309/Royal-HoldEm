import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Bot,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Coins,
  Copy,
  Crown,
  EyeOff,
  Film,
  Flame,
  HelpCircle,
  Keyboard,
  Layers,
  Link2,
  LogOut,
  Maximize2,
  MessageSquare,
  Minimize2,
  Palette,
  Pause,
  ReceiptText,
  Settings,
  Shield,
  Shuffle,
  Spade,
  Trophy,
  UserMinus,
  VolumeX,
  Wifi,
} from 'lucide-react';
import {
  POKER_VARIANTS,
  type BotDifficulty,
  type Card,
  type ChatMessage,
  type PlayerActionType,
  type RoomSummary,
  type ShowdownWinner,
  type TableEmoteEvent,
  type TableState,
  type TableThrowableEvent,
  type ThrowableKind,
} from '@shared/types';
import { ActionBar } from './ActionBar';
import { BankrollHUD } from './BankrollHUD';
import { ChipStack } from './ChipStack';
import { DealMakerModal } from './DealMakerModal';
import { EmoteBar } from './EmoteBar';
import {
  HostControlModal,
  HotkeyLegendModal,
  QuickHopModal,
} from './HostControlModal';
import type { FeltTheme } from './LoungeExplorer';
import { PlayerSeat } from './PlayerSeat';
import { PlayingCard } from './PlayingCard';
import { QuickTableVisualsPopover } from './QuickTableVisualsPopover';
import { SpatialBackdrop } from './SpatialBackdrop';
import { TableChipFlights } from './TableChipFlights';
import { TableDrawer, type DrawerTab, type HandReplayRecord } from './TableDrawer';
import { TableInsightsHUD } from './TableInsightsHUD';
import { TableThrowablesOverlay } from './TableThrowablesOverlay';
import {
  WinCelebrationOverlay,
  type WinCelebrationEvent,
} from './WinCelebrationOverlay';
import { upsertVaultHand } from '../utils/handVault';
import { soundEngine } from '../utils/soundEngine';
import type { UserPreferences } from '../types/preferences';

interface PokerTableViewProps {
  state: TableState;
  rooms: RoomSummary[];
  pingMs: number | null;
  chat: ChatMessage[];
  activeEmotes: Record<number, TableEmoteEvent>;
  activeThrowables: TableThrowableEvent[];
  prefs: UserPreferences;
  signatureMotto?: string;
  isFounderUnlimited?: boolean;
  tableBarrelSeq?: number;
  tableDiscoActive?: boolean;
  onOpenFounderVault?: () => void;
  onDiscoverEgg?: (eggId: string) => void;
  onTriggerEggFx?: (
    kind: 'matrix' | 'confetti' | 'mirage' | 'coin' | 'disco' | 'barrel' | 'loader'
  ) => void;
  onUpdatePrefs: (patch: Partial<UserPreferences>) => void;
  onFeltThemeChange: (t: FeltTheme) => void;
  onToggleMute: () => void;
  onOpenSettings: () => void;
  onOpenHelp: () => void;
  onOpenBot: () => void;
  onTakeSeat: (seatIndex: number) => void;
  onStandUp: () => void;
  onAddBot: (seatIndex?: number) => void;
  onRemoveBot: (seatIndex: number) => void;
  onAction: (action: PlayerActionType, amount?: number) => void;
  onDiscard: (cardId: string) => void;
  onStartHand: () => void;
  onResetTournament: () => void;
  onRabbitHunt: () => void;
  onRebuy: () => void;
  onTopUp: () => void;
  onToggleSitOut: () => void;
  onClaimEvCashout: () => void;
  onUseTimeBank: () => void;
  onToggleRunItTwice: () => void;
  onSetRunItCount: (count: 1 | 2 | 3) => void;
  onToggleStraddle: () => void;
  onToggleSevenDeuce: () => void;
  onToggleSquidGame: () => void;
  onToggleEvInsurance: () => void;
  onExecuteChopDeal: (payouts: { playerId: string; amount: number }[]) => void;
  onTogglePause: () => void;
  onUpdateBlinds: (sb: number, bb: number) => void;
  onSetBotDifficulty: (difficulty: BotDifficulty) => void;
  onKickSeat: (seatIndex: number) => void;
  onTransferHost: (seatIndex: number) => void;
  onHopRoom: (roomId: string) => void;
  onArcadeDelta: (delta: number, label?: string) => void;
  onShowCards: () => void;
  onThrowItem: (targetSeatIndex: number, item: ThrowableKind) => void;
  onSendChat: (text: string, isEmote?: boolean) => void;
  onSendEmote: (emoji: string, label: string) => void;
  onLeaveRoom: () => void;
}

export const PokerTableView: React.FC<PokerTableViewProps> = ({
  state,
  rooms,
  pingMs,
  chat,
  activeEmotes,
  activeThrowables,
  prefs,
  signatureMotto,
  isFounderUnlimited = false,
  tableBarrelSeq = 0,
  tableDiscoActive = false,
  onOpenFounderVault,
  onDiscoverEgg,
  onTriggerEggFx,
  onUpdatePrefs,
  onFeltThemeChange,
  onToggleMute,
  onOpenSettings,
  onOpenHelp,
  onOpenBot,
  onTakeSeat,
  onStandUp,
  onAddBot,
  onRemoveBot,
  onAction,
  onDiscard,
  onStartHand,
  onResetTournament,
  onRabbitHunt,
  onRebuy,
  onTopUp,
  onToggleSitOut,
  onClaimEvCashout,
  onUseTimeBank,
  onToggleRunItTwice,
  onSetRunItCount,
  onToggleStraddle,
  onToggleSevenDeuce,
  onToggleSquidGame,
  onToggleEvInsurance,
  onExecuteChopDeal,
  onTogglePause,
  onUpdateBlinds,
  onSetBotDifficulty,
  onKickSeat,
  onTransferHost,
  onHopRoom,
  onArcadeDelta,
  onShowCards,
  onThrowItem,
  onSendChat,
  onSendEmote,
  onLeaveRoom,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('ledger');
  const [streetBanner, setStreetBanner] = useState<string | null>(null);
  const [dealerQuip, setDealerQuip] = useState<string | null>(null);
  const [barrelRolling, setBarrelRolling] = useState(false);
  const prevPhaseRef = useRef(state.phase);
  const shoeTapsRef = useRef<{ count: number; last: number }>({ count: 0, last: 0 });

  // Live holographic street-transition sweep banner
  useEffect(() => {
    if (prevPhaseRef.current === state.phase) return;
    prevPhaseRef.current = state.phase;
    const labels: Partial<Record<typeof state.phase, string>> = {
      FLOP: '⚡ FLOP DEALT',
      TURN: '⚡ THE TURN',
      RIVER: '🔥 THE RIVER',
      SHOWDOWN: '👑 SHOWDOWN',
    };
    const msg = labels[state.phase];
    if (!msg) return;
    setStreetBanner(msg);
    const t = window.setTimeout(() => setStreetBanner(null), 1150);
    return () => window.clearTimeout(t);
  }, [state.phase]);

  // 360° Barrel Roll Easter Egg animation trigger
  useEffect(() => {
    if (tableBarrelSeq <= 0) return;
    setBarrelRolling(true);
    const t = window.setTimeout(() => setBarrelRolling(false), 1250);
    return () => window.clearTimeout(t);
  }, [tableBarrelSeq]);

  const handleShoeTap = () => {
    const now = Date.now();
    if (now - shoeTapsRef.current.last > 2000) {
      shoeTapsRef.current = { count: 1, last: now };
    } else {
      shoeTapsRef.current = { count: shoeTapsRef.current.count + 1, last: now };
    }
    soundEngine.play('deal');
    if (shoeTapsRef.current.count >= 5) {
      shoeTapsRef.current.count = 0;
      setDealerQuip('Dealer: Hey! Hands off the burn deck! 👀');
      setTimeout(() => setDealerQuip(null), 3200);
      onDiscoverEgg?.('shoe_peek_caught');
      onTriggerEggFx?.('mirage');
    }
  };
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [hostModalOpen, setHostModalOpen] = useState(false);
  const [dealMakerOpen, setDealMakerOpen] = useState(false);
  const [hopModalOpen, setHopModalOpen] = useState(false);
  const [hotkeysOpen, setHotkeysOpen] = useState(false);
  const [visualsOpen, setVisualsOpen] = useState(false);
  const [zenTheater, setZenTheater] = useState(false);
  const [leftHudOpen, setLeftHudOpen] = useState(true);
  const [rightHudOpen, setRightHudOpen] = useState(true);
  const [handHistory, setHandHistory] = useState<HandReplayRecord[]>([]);
  const [celebration, setCelebration] = useState<WinCelebrationEvent | null>(null);
  const recordedReplayRef = useRef<string>('');
  const celebratedHandRef = useRef<string>('');
  const autoRebuyHandRef = useRef<number>(-1);

  // Phase 12 QoL: Dynamic Browser Tab Title Turn Flash when it's Hero's turn
  useEffect(() => {
    const isHeroTurn =
      state.yourSeatIndex >= 0 &&
      state.activeSeatIndex === state.yourSeatIndex &&
      state.phase !== 'WAITING' &&
      state.phase !== 'SHOWDOWN' &&
      !state.isPaused;
    if (!isHeroTurn) {
      document.title = `${state.settings.name} — APEX ROYALE`;
      return;
    }
    let flip = true;
    const hero = state.seats[state.yourSeatIndex];
    const toCall = hero ? Math.max(0, state.currentBet - hero.currentBet) : 0;
    const alertTitle = toCall > 0 ? `⚡ CALL $${toCall} — YOUR TURN!` : '⚡ YOUR TURN — APEX ROYALE';
    document.title = alertTitle;
    const t = window.setInterval(() => {
      flip = !flip;
      document.title = flip ? alertTitle : `APEX ROYALE · ${state.settings.name}`;
    }, 1100);
    return () => {
      window.clearInterval(t);
      document.title = 'APEX ROYALE — Live Multiplayer Poker';
    };
  }, [state.activeSeatIndex, state.yourSeatIndex, state.phase, state.isPaused, state.currentBet, state.seats, state.settings.name]);

  // Phase 13 QoL: Live table shortcuts 'H' (Quick Table Hop) & 'Shift+?' (Hotkey Legend)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        (e.target instanceof HTMLElement && e.target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'Escape') {
        setHostModalOpen(false);
        setDealMakerOpen(false);
        setHopModalOpen(false);
        setHotkeysOpen(false);
        setRulesOpen(false);
        setDrawerOpen(false);
        setVisualsOpen(false);
        return;
      }
      if (e.key.toLowerCase() === 'z' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        soundEngine.play('click');
        setZenTheater((v) => !v);
      } else if (e.key.toLowerCase() === 'w' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        soundEngine.play('click');
        setZenTheater((v) => !v);
      } else if (e.key.toLowerCase() === 'h' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        soundEngine.play('click');
        setHopModalOpen((v) => !v);
      } else if (e.shiftKey && e.key === '?') {
        e.preventDefault();
        soundEngine.play('click');
        setHotkeysOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Auto-Rebuy preference: automatically reloads stack on bust when enabled
  useEffect(() => {
    if (!prefs.autoRebuy) return;
    const hero = state.yourSeatIndex >= 0 ? state.seats[state.yourSeatIndex] : null;
    if (hero?.eliminated && autoRebuyHandRef.current !== state.handNumber) {
      autoRebuyHandRef.current = state.handNumber;
      const t = window.setTimeout(() => onRebuy(), 900);
      return () => window.clearTimeout(t);
    }
  }, [prefs.autoRebuy, state.seats, state.yourSeatIndex, state.handNumber, onRebuy]);

  // Capture each completed hand snapshot for the Hand Replay Theater
  useEffect(() => {
    if (state.phase !== 'SHOWDOWN' || state.handNumber <= 0) return;
    const key = `${state.roomId}-${state.handNumber}`;
    if (recordedReplayRef.current === key) return;
    recordedReplayRef.current = key;

    const hero = state.yourSeatIndex >= 0 ? state.seats[state.yourSeatIndex] : null;
    const heroCards = hero
      ? hero.holeCards.filter((c): c is Card => c !== null)
      : [];
    const handTx = state.transactions.filter((t) => t.handNumber === state.handNumber);
    const potAwarded = state.winners.reduce((s, w) => s + w.amountWon, 0);

    const record: HandReplayRecord = {
      id: key,
      handNumber: state.handNumber,
      variant: state.settings.variant,
      timestamp: Date.now(),
      totalPot: Math.max(state.totalPot, potAwarded),
      communityCards: [...state.communityCards],
      heroCards,
      winners: [...state.winners],
      transactions: handTx,
    };

    setHandHistory((prev) => [record, ...prev.filter((r) => r.id !== key)].slice(0, 15));

    // Phase 9: Persist into cross-session Career Hand Vault
    const heroWinAmt = state.yourPlayerId
      ? state.winners
          .filter((w) => w.playerId === state.yourPlayerId)
          .reduce((sum, w) => sum + w.amountWon, 0)
      : 0;
    const heroContrib = hero?.totalContribution ?? 0;
    upsertVaultHand({
      id: key,
      roomId: state.roomId,
      roomName: state.settings.name,
      handNumber: state.handNumber,
      variant: state.settings.variant,
      timestamp: Date.now(),
      smallBlind: state.effectiveSmallBlind,
      bigBlind: state.effectiveBigBlind,
      communityCards: [...state.communityCards],
      heroCards,
      totalPot: Math.max(state.totalPot, potAwarded),
      winners: [...state.winners],
      heroWon: heroWinAmt > 0,
      heroDelta: heroWinAmt - heroContrib,
      transactions: handTx,
      bookmarked: false,
      tag: potAwarded >= state.effectiveBigBlind * 12 ? 'big_pot' : 'none',
      note: '',
    });

    // Trigger broadcast celebration FX when Hero wins a pot or hits a monster hand
    if (celebratedHandRef.current !== key && state.yourPlayerId) {
      const heroWins = state.winners.filter((w) => w.playerId === state.yourPlayerId);
      const totalWon = heroWins.reduce((acc, w) => acc + w.amountWon, 0);
      if (totalWon > 0) {
        celebratedHandRef.current = key;
        const bestRank = heroWins[0]?.hand?.rankValue ?? 0;
        const isMonster = bestRank >= 4 || totalWon >= state.effectiveBigBlind * 6;
        if (isMonster) soundEngine.play('fanfare');
        const ev: WinCelebrationEvent = {
          id: `${key}-${Date.now()}`,
          headline:
            bestRank >= 5
              ? `${heroWins[0]?.hand?.category.toUpperCase()} VICTORY!`
              : isMonster
              ? 'MONSTER POT TAKEN!'
              : 'POT WON!',
          subline: `+$${totalWon.toLocaleString()}${
            heroWins[0]?.hand ? ` · ${heroWins[0].hand.description}` : ''
          }`,
          tier: isMonster ? 'gold' : 'cyan',
        };
        setCelebration(ev);
        setTimeout(() => {
          setCelebration((cur) => (cur?.id === ev.id ? null : cur));
        }, 2600);
      }
    }
  }, [
    state.phase,
    state.handNumber,
    state.roomId,
    state.settings.variant,
    state.totalPot,
    state.communityCards,
    state.seats,
    state.yourSeatIndex,
    state.yourPlayerId,
    state.effectiveBigBlind,
    state.winners,
    state.transactions,
  ]);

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

  // Phase 5: Compute exact TV-broadcast position tags (BTN / SB / BB / UTG / HJ / CO)
  const seatPositionMap = useMemo(() => {
    const map = new Map<number, string>();
    const alive = state.seats
      .map((p, idx) => (p && !p.eliminated ? idx : -1))
      .filter((idx) => idx >= 0);
    if (alive.length < 2 || state.dealerSeatIndex < 0) return map;

    map.set(state.dealerSeatIndex, 'BTN');
    if (state.smallBlindSeatIndex >= 0 && state.smallBlindSeatIndex !== state.dealerSeatIndex) {
      map.set(state.smallBlindSeatIndex, 'SB');
    }
    if (state.bigBlindSeatIndex >= 0) {
      map.set(state.bigBlindSeatIndex, 'BB');
    }
    // Order remaining seats clockwise starting after BB
    const startAfterBB = state.bigBlindSeatIndex >= 0 ? state.bigBlindSeatIndex : state.dealerSeatIndex;
    const remaining: number[] = [];
    for (let offset = 1; offset <= 6; offset++) {
      const idx = (startAfterBB + offset) % 6;
      if (alive.includes(idx) && !map.has(idx)) remaining.push(idx);
    }
    const labelsByCount: Record<number, string[]> = {
      1: ['UTG'],
      2: ['UTG', 'CO'],
      3: ['UTG', 'HJ', 'CO'],
    };
    const labels = labelsByCount[remaining.length] ?? remaining.map((_, i) => `MP${i + 1}`);
    remaining.forEach((seatIdx, i) => {
      if (labels[i]) map.set(seatIdx, labels[i]);
    });
    return map;
  }, [state.seats, state.dealerSeatIndex, state.smallBlindSeatIndex, state.bigBlindSeatIndex]);

  // Phase 2: Dynamic LED Rail Tension Tier (Normal Cyan / Hot Gold / All-In Crimson Pulse)
  const tensionTier: 'normal' | 'hot' | 'allin' = useMemo(() => {
    if (state.isAllInRunout || state.seats.some((s) => s && s.allIn && !s.folded && !s.eliminated)) {
      return 'allin';
    }
    if (state.totalPot >= Math.max(1, state.effectiveBigBlind) * 14) {
      return 'hot';
    }
    return 'normal';
  }, [state.isAllInRunout, state.seats, state.totalPot, state.effectiveBigBlind]);

  const showLeftBlade = prefs.showBankrollHud && !zenTheater && leftHudOpen;
  const showRightBlade = prefs.showIntelHud && !zenTheater && rightHudOpen;
  const isCinemaExpanded = zenTheater || (!showLeftBlade && !showRightBlade);
  const recentFeed = state.actionLog.slice(-3);

  const copyRoomCode = () => {
    navigator.clipboard?.writeText(state.roomId).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const copyInviteLink = () => {
    const url = `${window.location.origin}/?join=${state.roomId}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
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
        .join('  ·  '),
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
      className={`relative w-full h-full flex flex-col overflow-hidden theme-felt--${prefs.feltTheme} theme-cardback--${prefs.cardBackTheme} table-tension--${tensionTier} ${
        isCinemaExpanded ? 'table-cinema-xl' : ''
      }`}
    >
      <SpatialBackdrop
        accent={prefs.uiAccent !== 'cyan' ? prefs.uiAccent : prefs.feltTheme}
        showParticles={prefs.showBackdropParticles}
      />

      {/* Slim High-Efficiency Top Glass Header (52px for Maximum Playing Table Height) */}
      <header className="relative z-30 h-[52px] px-3.5 flex items-center justify-between gap-2 bg-black/50 border-b border-white/[0.08] backdrop-blur-2xl overflow-hidden shrink-0">
        <div className="flex items-center gap-2.5 min-w-0 shrink">
          <div className="w-8 h-8 rounded-lg bg-white/[0.07] border border-white/15 flex items-center justify-center shrink-0 shadow-[0_0_20px_rgba(34,211,238,0.18)]">
            <Spade size={15} className="text-cyan-300" />
          </div>
          <div className="min-w-0">
            <h1
              className="text-xs sm:text-sm font-bold text-white tracking-wide leading-tight truncate"
              style={{ fontFamily: "'Space Grotesk', sans-serif" }}
            >
              {state.settings.name}
            </h1>
            <div className="flex items-center gap-1.5 text-[10.5px] text-slate-400 whitespace-nowrap">
              <span className="font-semibold text-cyan-300">{variantInfo.shortName}</span>
              <span className="hidden 2xl:inline">· {variantInfo.bettingLabel}</span>
              <span>·</span>
              <span className="font-mono text-emerald-300">
                ${state.effectiveSmallBlind}/${state.effectiveBigBlind}
              </span>
              <span>·</span>
              <span className="font-mono">H#{state.handNumber}</span>
              {pingMs !== null && (
                <span
                  title="Live WebSocket round-trip latency"
                  className="hidden sm:inline-flex items-center gap-0.5 font-mono text-[9.5px] text-emerald-300/85"
                >
                  <Wifi size={9} />
                  {pingMs}ms
                </span>
              )}
              {state.isPaused && (
                <span className="ml-1 px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-400/60 text-amber-200 font-mono text-[9.5px] font-bold">
                  PAUSED
                </span>
              )}
              {state.straddleEnabled && (
                <span className="hidden 2xl:inline-block ml-1 px-1.5 py-0.5 rounded bg-cyan-400/15 border border-cyan-400/45 text-cyan-200 font-mono text-[9px] font-bold">
                  STRADDLE
                </span>
              )}
              {state.sevenDeuceBounty && (
                <span className="hidden 2xl:inline-block ml-1 px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-400/50 text-rose-200 font-mono text-[9px] font-bold">
                  7-2
                </span>
              )}
              {state.badBeatJackpot > 0 && (
                <span
                  title="Progressive Table Bad Beat Jackpot — lose with Aces Full of Tens+ to explode the pool!"
                  className="hidden 2xl:inline-block ml-1 px-1.5 py-0.5 rounded bg-amber-400/15 border border-amber-400/45 text-amber-200 font-mono text-[9px] font-bold"
                >
                  BBJ ${(state.badBeatJackpot / 1000).toFixed(1)}k
                </span>
              )}
              {state.squidGameEnabled && (
                <span className="hidden 2xl:inline-block ml-1 px-1.5 py-0.5 rounded bg-fuchsia-500/20 border border-fuchsia-400/50 text-fuchsia-200 font-mono text-[9px] font-bold">
                  🦑 SQUID
                </span>
              )}
              {state.spinMultiplier > 1 && (
                <span className="ml-1 px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-400/50 text-amber-300 font-mono text-[9.5px] font-bold">
                  {state.spinMultiplier}×
                </span>
              )}
              {state.isBombPotHand && (
                <span className="ml-1 px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-400/50 text-rose-300 font-mono text-[9.5px] font-bold">
                  BOMB
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-1.5 shrink-0">
          <button
            className="inline-flex cyber-btn-ghost cyber-btn-xs"
            onClick={copyRoomCode}
            title="Copy Access Code to invite up to 5 friends"
          >
            <span className="text-[9.5px] font-mono font-bold tracking-[0.12em] text-slate-400">
              CODE
            </span>
            <span className="font-mono text-[11px] font-bold tracking-[0.14em] text-cyan-300">
              {prefs.streamPrivacyMode ? '••••••' : state.roomId}
            </span>
            {copied ? (
              <Check size={12} className="text-emerald-400" />
            ) : (
              <Copy size={12} className="text-slate-400" />
            )}
          </button>

          <button
            className="!hidden 2xl:!inline-flex cyber-btn-ghost cyber-btn-xs"
            onClick={copyInviteLink}
            title="Copy direct shareable invite URL (?join=CODE)"
          >
            {copiedLink ? (
              <Check size={12} className="text-emerald-400" />
            ) : (
              <Link2 size={12} className="text-cyan-300" />
            )}
            <span className="font-mono text-[10px]">
              {copiedLink ? 'LINKED' : 'INVITE'}
            </span>
          </button>

          {state.isHost && (
            <button
              className={`!hidden 2xl:!inline-flex cyber-btn-ghost cyber-btn-xs ${
                state.runItTwiceEnabled
                  ? 'border-amber-400/70 text-amber-200 bg-amber-400/15'
                  : ''
              }`}
              onClick={onToggleRunItTwice}
              title="Toggle Run It Twice (deals 2 boards on All-In runouts for 50/50 pot splits)"
            >
              <Layers size={12} className={state.runItTwiceEnabled ? 'text-amber-300' : 'text-slate-400'} />
              <span className="font-mono text-[10px]">
                RIT {state.runItTwiceEnabled ? '2×' : '1×'}
              </span>
            </button>
          )}

          <button
            className="!hidden xl:!inline-flex cyber-btn-ghost cyber-btn-xs"
            onClick={() => {
              const order = ['classic', 'broadcast', 'cinematic'] as const;
              const next = order[(order.indexOf(prefs.tableCameraPov) + 1) % order.length];
              onUpdatePrefs({ tableCameraPov: next });
            }}
            title="Switch Table Camera POV (Overhead / 3D Broadcast / First-Person)"
          >
            <Camera size={12} className="text-cyan-300" />
            <span className="font-mono text-[10px]">
              {prefs.tableCameraPov === 'cinematic'
                ? '15°'
                : prefs.tableCameraPov === 'broadcast'
                ? '9°'
                : '0°'}
            </span>
          </button>

          <button
            className="!hidden xl:!inline-flex cyber-btn-ghost cyber-btn-xs"
            onClick={() => {
              const order = ['chips', 'bb', 'both'] as const;
              const next = order[(order.indexOf(prefs.stackDisplayMode) + 1) % order.length];
              onUpdatePrefs({ stackDisplayMode: next });
            }}
            title="Toggle Stack Display ($ Chips / Big Blinds / Both)"
          >
            <Coins size={12} className="text-emerald-300" />
            <span className="font-mono text-[10px] uppercase">
              {prefs.stackDisplayMode === 'bb' ? 'BB' : prefs.stackDisplayMode === 'both' ? '$/BB' : '$'}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {state.isHost && seatedCount < 6 && (
            <button
              className="cyber-btn-ghost cyber-btn-xs"
              onClick={() => onAddBot()}
              title="Add an AI player to an empty seat (Host only)"
            >
              <Bot size={13} className="text-cyan-300" />
              <span className="hidden 2xl:inline">Add Bot</span>
            </button>
          )}

          {isSeated && (
            <button
              className="cyber-btn-ghost cyber-btn-xs"
              onClick={onStandUp}
              title="Stand up to spectate"
            >
              <UserMinus size={13} />
              <span className="hidden 2xl:inline">Stand</span>
            </button>
          )}

          <button
            className={`cyber-btn-ghost cyber-btn-xs ${
              drawerOpen && drawerTab === 'ledger'
                ? 'border-cyan-400/60 text-cyan-200'
                : ''
            }`}
            onClick={() => openDrawer('ledger')}
            title="Open Audited Transaction Ledger"
          >
            <ReceiptText size={13} />
            <span className="hidden sm:inline">Ledger</span>
            <span className="hidden 2xl:inline">({state.transactions.length})</span>
          </button>

          <button
            className={`cyber-btn-ghost cyber-btn-xs ${
              drawerOpen && drawerTab === 'replay'
                ? 'border-cyan-400/60 text-cyan-200'
                : ''
            }`}
            onClick={() => openDrawer('replay')}
            title="Open Hand Replay Theater"
          >
            <Film size={13} className="text-amber-300" />
            <span className="hidden xl:inline">Replay</span>
          </button>

          <button
            className={`cyber-btn-ghost cyber-btn-xs ${
              drawerOpen && drawerTab === 'chat'
                ? 'border-cyan-400/60 text-cyan-200'
                : ''
            }`}
            onClick={() => openDrawer('chat')}
          >
            <MessageSquare size={13} />
            <span className="hidden sm:inline">Chat</span>
          </button>

          <div className="cyber-hud-shell">
            <div className="cyber-hud-inner flex items-center h-8 px-1 gap-0.5 bg-[#070c17]/95">
              {isFounderUnlimited && onOpenFounderVault && (
                <button
                  className="cyber-hud-icon-btn w-7 h-7 rounded-md flex items-center justify-center bg-amber-400/20 text-amber-200 hover:bg-amber-400/35 cursor-pointer"
                  onClick={() => {
                    soundEngine.play('chip');
                    onOpenFounderVault();
                  }}
                  title="∞ Founder Unlimited Vault & Secret Codex (Owner Only)"
                >
                  <Crown size={13} className="text-amber-300" />
                </button>
              )}

              {state.isHost && (
                <button
                  className={`cyber-hud-icon-btn w-7 h-7 rounded-md flex items-center justify-center cursor-pointer ${
                    state.isPaused || hostModalOpen
                      ? 'bg-amber-400/25 text-amber-200'
                      : 'text-amber-300 hover:bg-amber-400/15'
                  }`}
                  onClick={() => {
                    soundEngine.play('click');
                    setHostModalOpen(true);
                  }}
                  title="Host Admin Control Center (Pause, Blinds, Straddle, 7-2, Bot AI)"
                >
                  <Shield size={13} />
                </button>
              )}

              <button
                className="cyber-hud-icon-btn w-7 h-7 rounded-md flex items-center justify-center text-cyan-300 hover:bg-cyan-400/15 cursor-pointer"
                onClick={() => {
                  soundEngine.play('click');
                  setHopModalOpen(true);
                }}
                title="Quick Table Hop — jump to any of the 12 live salons (Hotkey: H)"
              >
                <Shuffle size={13} />
              </button>

              <button
                className={`cyber-hud-icon-btn w-7 h-7 rounded-md flex items-center justify-center cursor-pointer ${
                  visualsOpen
                    ? 'bg-cyan-400/25 text-cyan-200'
                    : 'text-cyan-300 hover:bg-cyan-400/15'
                }`}
                onClick={() => {
                  soundEngine.play('click');
                  setVisualsOpen((v) => !v);
                }}
                title="Live Table Visuals & Cinema XL Zoom (Felt, Camera, Card Size, Peel)"
              >
                <Palette size={13} />
              </button>

              <button
                className={`cyber-hud-icon-btn w-7 h-7 rounded-md flex items-center justify-center cursor-pointer ${
                  zenTheater
                    ? 'bg-amber-400/25 text-amber-200'
                    : 'text-slate-300 hover:bg-white/10 hover:text-cyan-200'
                }`}
                onClick={() => {
                  soundEngine.play('click');
                  setZenTheater((v) => !v);
                }}
                title={zenTheater ? 'Exit Cinema XL Focus Mode (W / Z)' : 'Cinema XL Focus Mode — Maximize Table (W / Z)'}
              >
                <EyeOff size={13} />
              </button>

              <button
                className={`cyber-hud-icon-btn w-7 h-7 rounded-md flex items-center justify-center cursor-pointer ${
                  rulesOpen
                    ? 'bg-amber-400/25 text-amber-200'
                    : 'text-amber-300 hover:bg-amber-400/15'
                }`}
                onClick={() => setRulesOpen((v) => !v)}
                title={`${variantInfo.name} Rules, Hotkeys, Help & FAQ Bot`}
              >
                <HelpCircle size={13} />
              </button>

              <button
                className="cyber-hud-icon-btn w-7 h-7 rounded-md flex items-center justify-center text-slate-200 hover:bg-white/10 hover:text-cyan-200 cursor-pointer"
                onClick={toggleFullscreen}
                title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
              >
                {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
              </button>

              <button
                className="cyber-hud-icon-btn w-7 h-7 rounded-md flex items-center justify-center text-cyan-200 hover:bg-white/10 cursor-pointer"
                onClick={onToggleMute}
                title={prefs.muted ? 'Unmute sounds' : 'Mute sounds'}
              >
                {prefs.muted ? (
                  <VolumeX size={13} className="text-rose-300" />
                ) : (
                  <span className="eq-bars" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </span>
                )}
              </button>

              <button
                className="cyber-hud-icon-btn group w-7 h-7 rounded-md flex items-center justify-center bg-cyan-400/15 text-cyan-200 hover:bg-cyan-400/30 cursor-pointer"
                onClick={onOpenSettings}
                title="Table & UI Settings"
              >
                <Settings
                  size={13}
                  className="group-hover:rotate-90 transition-transform duration-300"
                />
              </button>
            </div>
          </div>

          <button
            className="cyber-btn-ghost cyber-btn-xs border-rose-500/45 text-rose-200 hover:border-rose-400"
            onClick={onLeaveRoom}
            title="Return to Arena"
          >
            <LogOut size={13} />
            <span className="hidden sm:inline">Exit</span>
          </button>
        </div>
      </header>

      {/* Variant Rules Popover */}
      {rulesOpen && (
        <div className="fixed top-[68px] right-64 z-42 w-80 p-4 rounded-2xl bg-[#0b0f18]/95 border border-cyan-400/35 shadow-[0_20px_50px_rgba(0,0,0,0.85)] backdrop-blur-2xl flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className={`variant-chip variant-chip--${variantInfo.id}`}>
              {variantInfo.name}
            </span>
            <span className="font-mono text-[10.5px] text-slate-400">
              {variantInfo.holeCards} Hole · {variantInfo.deckSize}-Card Deck
            </span>
          </div>
          <p className="text-xs font-semibold text-white leading-relaxed">
            {variantInfo.keyRule}
          </p>
          <p className="text-[11px] text-slate-400">{variantInfo.tagline}</p>
          <div className="grid grid-cols-2 gap-1.5 mt-1.5">
            <button
              type="button"
              onClick={() => {
                setRulesOpen(false);
                onOpenHelp();
              }}
              className="py-2 px-2.5 rounded-xl bg-cyan-400/15 border border-cyan-400/40 text-cyan-200 hover:bg-cyan-400/25 text-[10.5px] font-bold flex items-center justify-center gap-1 transition cursor-pointer"
            >
              <BookOpen size={12} />
              <span>Help Guide</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setRulesOpen(false);
                onOpenBot();
              }}
              className="py-2 px-2.5 rounded-xl bg-amber-400/15 border border-amber-400/40 text-amber-200 hover:bg-amber-400/25 text-[10.5px] font-bold flex items-center justify-center gap-1 transition cursor-pointer"
            >
              <Bot size={12} />
              <span>Ask FAQ Bot</span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              setRulesOpen(false);
              setHotkeysOpen(true);
            }}
            className="py-1.5 px-2.5 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/12 text-slate-200 text-[10.5px] font-mono font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <Keyboard size={12} className="text-cyan-300" />
            <span>Keyboard Hotkeys (Shift+?)</span>
          </button>
        </div>
      )}

      {/* Main 3-Zone Table Stage: Collapsible Telemetry Wings + Expanded Widescreen Poker Oval */}
      <main className="table-stage">
        {prefs.showBankrollHud && !zenTheater && (
          showLeftBlade ? (
            <aside className="hidden lg:flex flex-col gap-1.5 w-[190px] shrink-0 self-start pt-1 z-20">
              <div className="relative">
                <BankrollHUD state={state} />
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.play('click');
                    setLeftHudOpen(false);
                  }}
                  title="Collapse Left Bankroll Wing to expand table"
                  className="absolute -right-2.5 top-2.5 w-5 h-7 rounded-r-md bg-[#0a101d] border border-l-0 border-cyan-400/35 text-slate-300 hover:text-cyan-200 flex items-center justify-center cursor-pointer shadow"
                >
                  <ChevronLeft size={11} />
                </button>
              </div>
              {/* Phase 7: Non-Obstructive Live 3-Action Telemetry Feed Ribbon */}
              {recentFeed.length > 0 && (
                <button
                  type="button"
                  onClick={() => openDrawer('log')}
                  title="Open full Action Log & Ledger"
                  className="w-full text-left p-2 rounded-xl bg-[#070b15]/82 border border-white/10 hover:border-cyan-400/40 backdrop-blur-xl flex flex-col gap-1 cursor-pointer transition"
                >
                  <span className="font-mono text-[8.5px] font-bold tracking-[0.16em] text-cyan-300/80 uppercase">
                    LIVE ACTION FEED
                  </span>
                  {recentFeed.map((entry) => (
                    <div
                      key={entry.id}
                      className="text-[9.5px] font-mono text-slate-300/90 leading-snug line-clamp-2 break-words"
                    >
                      {entry.text}
                    </div>
                  ))}
                </button>
              )}
            </aside>
          ) : (
            <button
              type="button"
              onClick={() => {
                soundEngine.play('click');
                setLeftHudOpen(true);
              }}
              title="Expand Bankrolls & Action Feed"
              className="hidden lg:flex flex-col items-center justify-center gap-1.5 w-7 py-3 rounded-r-xl bg-[#080d19]/90 border border-l-0 border-cyan-400/35 text-cyan-300 hover:bg-cyan-400/15 self-start mt-2 z-20 cursor-pointer transition shrink-0"
            >
              <ChevronRight size={13} />
              <Coins size={12} />
            </button>
          )
        )}

        <div className="table-stage-center">
          <div
            className={`poker-table-container pov-cam--${prefs.tableCameraPov} ${
              barrelRolling ? 'table-barrel-roll' : ''
            }`}
          >
          <div className="poker-table-outer-shadow" />
          <div
            className={`poker-table-rail theme-rail--${prefs.railTheme} ${
              tableDiscoActive ? 'rail-disco-rave' : ''
            }`}
          >
            <div className="cupholder cupholder--tl" />
            <div className="cupholder cupholder--tr" />
            <div className="cupholder cupholder--bl" />
            <div className="cupholder cupholder--br" />

            <div className="poker-table-racetrack">
              <div className="poker-table-brass-rim">
                <div className="poker-table-felt">
                  <div className="felt-texture" />
                  <div className="felt-spotlight" />
                  <div className="felt-betting-line" />

                  {/* Dealer Deck Shoe + Chip Tray + Burn Pile */}
                  <div className="dealer-station">
                    <div className="dealer-chip-rack" title="House Chip Tray">
                      <span className="rack-tube rack-tube--red" />
                      <span className="rack-tube rack-tube--green" />
                      <span className="rack-tube rack-tube--black" />
                      <span className="rack-tube rack-tube--purple" />
                      <span className="rack-tube rack-tube--gold" />
                    </div>
                    <div
                      className="dealer-shoe cursor-pointer"
                      onClick={handleShoeTap}
                      title="52-Card Linen Deck"
                    >
                      <div className="shoe-card shoe-card--3" />
                      <div className="shoe-card shoe-card--2" />
                      <div className="shoe-card shoe-card--1" />
                    </div>
                    {dealerQuip && (
                      <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 z-40 px-2.5 py-1 rounded-full bg-[#090d18]/95 border border-amber-400/65 text-[10px] font-mono font-bold text-amber-200 whitespace-nowrap shadow-xl">
                        {dealerQuip}
                      </div>
                    )}
                    {burnCount > 0 && (
                      <div className="burn-pile" title={`${burnCount} Burn Card(s)`}>
                        {Array.from({ length: burnCount }).map((_, i) => (
                          <div
                            key={i}
                            className="burn-card"
                            style={{
                              transform: `translate(${i * 3}px, ${-i * 2}px) rotate(${
                                -10 + i * 6
                              }deg)`,
                            }}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Live Dealer Action Telemetry Ticker (shown when open felt bottom is unobstructed) */}
                  {state.actionLog.length > 0 &&
                    !showdownSummary &&
                    !state.champion &&
                    (!isSeated || state.phase === 'WAITING') && (
                      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 max-w-[72%] px-3 py-0.5 rounded-full bg-black/55 border border-white/10 text-[10px] font-mono text-cyan-200/85 truncate pointer-events-none">
                        {state.actionLog[state.actionLog.length - 1]?.text}
                      </div>
                    )}

                  {/* Embossed Center Felt Watermark */}
                  <div className="felt-watermark">
                    <span className="watermark-brand">APEX // ROYALE</span>
                    <span className="watermark-sub">
                      {variantInfo.name.toUpperCase()} · {variantInfo.bettingLabel.toUpperCase()} · $
                      {state.settings.smallBlind}/${state.settings.bigBlind}
                    </span>
                  </div>

                  {/* Street Sweep Transition Banner */}
                  {streetBanner && (
                    <div className="street-sweep-pill pointer-events-none">
                      {streetBanner}
                    </div>
                  )}

                  {/* Center Pot & Board Area */}
                  <div
                    className={`table-center-stage ${
                      state.isDoubleBoard ||
                      state.secondBoardCards.length > 0 ||
                      state.thirdBoardCards.length > 0
                        ? 'table-center-stage--dual'
                        : ''
                    }`}
                  >
                    <div
                      className={`pot-header-row ${
                        state.champion || showdownSummary ? 'opacity-0 pointer-events-none' : ''
                      }`}
                    >
                      {/* Phase 6: Micro Street Progression Timeline */}
                      {state.phase !== 'WAITING' && (
                        <div className="flex items-center gap-1 font-mono text-[8.5px] font-bold tracking-[0.14em] px-2 py-0.5 rounded-full bg-black/45 border border-white/10">
                          {(['PREFLOP', 'FLOP', 'TURN', 'RIVER'] as const).map((st, idx) => {
                            const phaseRank: Record<string, number> = {
                              PREFLOP: 0,
                              FLOP: 1,
                              DISCARD: 1,
                              TURN: 2,
                              RIVER: 3,
                              SHOWDOWN: 4,
                            };
                            const cur = phaseRank[state.phase] ?? 0;
                            const isCurrent = cur === idx;
                            const isDone = cur > idx;
                            return (
                              <React.Fragment key={st}>
                                <span
                                  className={
                                    isCurrent
                                      ? 'text-cyan-300 drop-shadow-[0_0_6px_rgba(34,211,238,0.8)]'
                                      : isDone
                                      ? 'text-emerald-300/80'
                                      : 'text-slate-500'
                                  }
                                >
                                  {st === 'PREFLOP' ? 'PRE' : st}
                                </span>
                                {idx < 3 && <span className="text-slate-600">›</span>}
                              </React.Fragment>
                            );
                          })}
                        </div>
                      )}
                      <div className="pot-header-inline">
                        <span className="phase-badge">{phaseLabel[state.phase]}</span>
                        {state.totalPot > 0 && (
                          <div
                            onDoubleClick={() => {
                              soundEngine.playEasterEggChime();
                              onDiscoverEgg?.('pot_magnet_click');
                              onTriggerEggFx?.('confetti');
                            }}
                            title="Double-click pot chips for a lucky surprise"
                            className="cursor-pointer flex items-center gap-1.5"
                          >
                            <ChipStack
                              amount={state.totalPot}
                              size="md"
                              label="POT"
                              className="center-pot-chips"
                            />
                            <span className="px-2 py-0.5 rounded-full bg-black/60 border border-amber-400/40 font-mono text-[10px] font-bold text-amber-200">
                              {(state.totalPot / Math.max(1, state.effectiveBigBlind)).toFixed(1)} BB
                            </span>
                          </div>
                        )}
                      </div>
                      {state.totalPot > 0 &&
                        state.pots.length > 1 &&
                        state.seats.some((s) => s && s.allIn && !s.folded && !s.eliminated) && (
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

                    {/* 5 Community Card Slots + Rabbit Hunt Ghosts */}
                    <div className="community-board">
                      {[0, 1, 2, 3, 4].map((slotIdx) => {
                        const card = state.communityCards[slotIdx] ?? null;
                        const rabbitIdx = slotIdx - state.communityCards.length;
                        const rabbitCard =
                          !card && rabbitIdx >= 0 ? state.rabbitCards[rabbitIdx] ?? null : null;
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

                        const isMultiBoard =
                          state.isDoubleBoard ||
                          state.secondBoardCards.length > 0 ||
                          state.thirdBoardCards.length > 0;
                        const boardCardSize = isMultiBoard ? 'sm' : 'lg';

                        return (
                          <div key={slotIdx} className="board-slot relative">
                            {card ? (
                              <PlayingCard
                                key={`${state.handNumber}-${card.id}`}
                                card={card}
                                size={boardCardSize}
                                highlighted={isHighlighted}
                                dimmed={isDimmed}
                                dealFrom="shoe"
                                dealDelayMs={slotIdx < 3 ? slotIdx * 130 : 0}
                              />
                            ) : rabbitCard ? (
                              <div className="relative opacity-75 ring-1 ring-cyan-400/60 rounded-lg">
                                <PlayingCard card={rabbitCard} size={boardCardSize} />
                                <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-cyan-950/90 border border-cyan-400/50 text-[8.5px] font-mono font-bold text-cyan-200 tracking-widest">
                                  RABBIT
                                </span>
                              </div>
                            ) : (
                              <div className="board-slot-placeholder" />
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Double Board / Run It 2x / 3x Additional Boards */}
                    {(state.isDoubleBoard ||
                      state.secondBoardCards.length > 0 ||
                      state.thirdBoardCards.length > 0) && (
                      <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
                        {state.secondBoardCards.length > 0 ? (
                          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-950/80 border border-amber-400/55 shadow-[0_8px_24px_rgba(0,0,0,0.7)]">
                            <span className="font-mono text-[9px] font-black tracking-widest text-amber-300 uppercase">
                              {state.isDoubleBoard ? 'BOARD 2' : 'RUN 2'}
                            </span>
                            <div className="flex items-center gap-1">
                              {state.secondBoardCards.map((c) => (
                                <PlayingCard key={`rit2-${c.id}`} card={c} size="xs" />
                              ))}
                            </div>
                          </div>
                        ) : state.isDoubleBoard ? (
                          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-950/45 border border-dashed border-amber-400/35">
                            <span className="font-mono text-[9px] font-black tracking-widest text-amber-300/80 uppercase">
                              BOARD 2
                            </span>
                            <div className="flex items-center gap-1">
                              {[0, 1, 2, 3, 4].map((slot) => (
                                <div
                                  key={`b2-ph-${slot}`}
                                  className="w-[42px] h-[58px] rounded-md border border-dashed border-amber-300/20 bg-black/20"
                                />
                              ))}
                            </div>
                          </div>
                        ) : null}
                        {state.thirdBoardCards.length > 0 && (
                          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-fuchsia-950/80 border border-fuchsia-400/55 shadow-[0_8px_24px_rgba(0,0,0,0.7)]">
                            <span className="font-mono text-[9px] font-black tracking-widest text-fuchsia-300 uppercase">
                              RUN 3
                            </span>
                            <div className="flex items-center gap-1">
                              {state.thirdBoardCards.map((c) => (
                                <PlayingCard key={`rit3-${c.id}`} card={c} size="xs" />
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {state.badBeatEvent && (
                      <div className="px-3 py-1 rounded-xl bg-amber-500/25 border border-amber-300 text-amber-100 font-mono text-[10.5px] font-black shadow-[0_0_26px_rgba(251,191,36,0.45)]">
                        💥 BAD BEAT JACKPOT ${state.badBeatEvent.totalPool.toLocaleString()}! {state.badBeatEvent.loserName} (+${state.badBeatEvent.loserShare.toLocaleString()})
                      </div>
                    )}

                    {state.squidEvent && (
                      <div className="px-3 py-1 rounded-xl bg-fuchsia-500/25 border border-fuchsia-400/65 text-fuchsia-100 font-mono text-[10.5px] font-bold">
                        🦑 SQUID PENALTY! {state.squidEvent.loserName} paid ${state.squidEvent.penaltyPaid.toLocaleString()} to {state.squidEvent.safeWinnersCount} Safe players!
                      </div>
                    )}

                    {state.isPaused && (
                      <div className="px-3.5 py-1 rounded-full bg-amber-500/25 border border-amber-400/70 text-amber-100 font-mono text-[11px] font-black tracking-widest flex items-center gap-1.5 shadow-[0_0_24px_rgba(251,191,36,0.3)]">
                        <Pause size={12} /> TABLE PAUSED BY HOST
                      </div>
                    )}

                    {state.sevenDeuceEvent && (
                      <div className="px-3 py-1 rounded-xl bg-rose-500/25 border border-rose-400/65 text-rose-100 font-mono text-[10.5px] font-bold flex items-center gap-1.5 shadow-[0_8px_22px_rgba(0,0,0,0.75)]">
                        <Flame size={12} className="text-rose-300 shrink-0" />
                        <span>
                          7-2 BOUNTY! {state.sevenDeuceEvent.winnerName} collected +$
                          {state.sevenDeuceEvent.totalBounty.toLocaleString()} ($
                          {state.sevenDeuceEvent.perPlayer.toLocaleString()}/player)!
                        </span>
                      </div>
                    )}

                    {state.bountyEvent && (
                      <div className="mt-1 px-3 py-1 rounded bg-amber-400/20 border border-amber-300/60 text-amber-200 font-mono text-[11px] font-bold">
                        💎 {state.bountyEvent.tier} BOUNTY CHEST: {state.bountyEvent.winnerName} KO&apos;d{' '}
                        {state.bountyEvent.victimName} (+${state.bountyEvent.amount.toLocaleString()})
                      </div>
                    )}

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
                        <div className="showdown-banner__title flex items-center justify-center gap-2">
                          <Crown size={15} className="text-amber-300" />
                          <span>{state.champion.playerName} WINS THE TABLE</span>
                        </div>
                        <div className="showdown-banner__sub">
                          All opponents eliminated · Final Stack $
                          {state.champion.chips.toLocaleString()}
                        </div>
                      </div>
                    ) : (
                      showdownSummary && (
                        <div className="showdown-banner">
                          <div className="showdown-banner__title flex items-center justify-center gap-2">
                            <Trophy size={14} className="text-cyan-300" />
                            <span>{showdownSummary.title}</span>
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
              positionLabel={seatPositionMap.get(serverSeatIndex)}
              turnDeadline={state.turnDeadline}
              turnTimeoutSec={state.settings.turnTimeoutSec}
              winningCardIds={winningCardSet}
              isShowdown={state.phase === 'SHOWDOWN'}
              handNumber={state.handNumber}
              effectiveBigBlind={state.effectiveBigBlind}
              heroCardScale={prefs.heroCardScale}
              stackDisplayMode={prefs.stackDisplayMode}
              cardPeelMode={prefs.cardPeelMode}
              winnerInfo={player ? winnerByPlayerId.get(player.id) : undefined}
              activeEmote={prefs.muteEmotes ? undefined : activeEmotes[serverSeatIndex]}
              canSitHere={!isSeated}
              canManageBots={state.isHost}
              isTableHost={Boolean(player && player.id === state.hostPlayerId)}
              onHeroAvatarEgg={() => {
                onDiscoverEgg?.('hero_ice_veins');
                onTriggerEggFx?.('mirage');
              }}
              onTakeSeat={onTakeSeat}
              onAddBot={onAddBot}
              onRemoveBot={onRemoveBot}
              onDiscardCard={onDiscard}
              onThrowItem={onThrowItem}
              canThrow={isSeated}
            />
          ))}

          {/* Phase 3: Live Animated Chip-to-Pot & Pot-to-Winner Flights */}
          <TableChipFlights state={state} rotationOffset={rotationOffset} />

          {/* Animated Multiplayer Table Throwables Overlay */}
          <TableThrowablesOverlay
            events={prefs.muteEmotes ? [] : activeThrowables}
            rotationOffset={rotationOffset}
          />

          {/* Broadcast Pot-Win Celebration FX */}
          <WinCelebrationOverlay event={celebration} />
          </div>
        </div>

        {prefs.showIntelHud && !zenTheater && (
          showRightBlade ? (
            <aside className="hidden lg:flex w-[190px] shrink-0 self-start pt-1 z-20 relative">
              <button
                type="button"
                onClick={() => {
                  soundEngine.play('click');
                  setRightHudOpen(false);
                }}
                title="Collapse Right Equity Wing to expand table"
                className="absolute -left-2.5 top-2.5 w-5 h-7 rounded-l-md bg-[#0a101d] border border-r-0 border-cyan-400/35 text-slate-300 hover:text-cyan-200 flex items-center justify-center cursor-pointer shadow z-30"
              >
                <ChevronRight size={11} />
              </button>
              <TableInsightsHUD
                state={state}
                feltTheme={prefs.feltTheme}
                onFeltThemeChange={onFeltThemeChange}
                onArcadeDelta={onArcadeDelta}
              />
            </aside>
          ) : (
            <button
              type="button"
              onClick={() => {
                soundEngine.play('click');
                setRightHudOpen(true);
              }}
              title="Expand Equity & Board Texture HUD"
              className="hidden lg:flex flex-col items-center justify-center gap-1.5 w-7 py-3 rounded-l-xl bg-[#080d19]/90 border border-r-0 border-cyan-400/35 text-cyan-300 hover:bg-cyan-400/15 self-start mt-2 z-20 cursor-pointer transition shrink-0"
            >
              <ChevronLeft size={13} />
              <Flame size={12} className="text-amber-300" />
            </button>
          )
        )}
      </main>

      {/* Bottom Live Broadcast Action Cockpit + Docked Emote Reaction Strip */}
      <footer className="table-footer">
        <ActionBar
          state={state}
          customBetPresets={prefs.customBetPresets}
          confirmAllIn={prefs.confirmAllIn}
          showHandStrength={prefs.showHandStrength}
          autoTopUp={prefs.autoTopUp}
          turnSoundAlert={prefs.turnSoundAlert}
          onAction={onAction}
          onStartHand={onStartHand}
          onResetTournament={onResetTournament}
          onRabbitHunt={onRabbitHunt}
          onRebuy={onRebuy}
          onTopUp={onTopUp}
          onToggleSitOut={onToggleSitOut}
          onClaimEvCashout={onClaimEvCashout}
          onUseTimeBank={onUseTimeBank}
          onShowCards={onShowCards}
        />
        <EmoteBar
          disabled={!isSeated}
          docked
          signatureMotto={signatureMotto}
          onSendEmote={onSendEmote}
        />
      </footer>

      {/* Phase 10: In-Match Live Table Visuals & Cinema Zoom Popover */}
      <QuickTableVisualsPopover
        open={visualsOpen}
        prefs={prefs}
        cinemaMode={zenTheater}
        onToggleCinema={() => setZenTheater((v) => !v)}
        onUpdatePrefs={onUpdatePrefs}
        onClose={() => setVisualsOpen(false)}
      />

      {/* Host Control Center, Deal Maker, Quick Table Hop & Hotkey Legend Modals */}
      <HostControlModal
        open={hostModalOpen}
        state={state}
        onClose={() => setHostModalOpen(false)}
        onTogglePause={onTogglePause}
        onToggleRunItTwice={onToggleRunItTwice}
        onSetRunItCount={onSetRunItCount}
        onToggleStraddle={onToggleStraddle}
        onToggleSevenDeuce={onToggleSevenDeuce}
        onToggleSquidGame={onToggleSquidGame}
        onToggleEvInsurance={onToggleEvInsurance}
        onOpenDealMaker={() => setDealMakerOpen(true)}
        onUpdateBlinds={onUpdateBlinds}
        onSetBotDifficulty={onSetBotDifficulty}
        onKickSeat={onKickSeat}
        onTransferHost={onTransferHost}
      />

      <DealMakerModal
        open={dealMakerOpen}
        state={state}
        onClose={() => setDealMakerOpen(false)}
        onExecuteDeal={onExecuteChopDeal}
      />

      <QuickHopModal
        open={hopModalOpen}
        currentRoomId={state.roomId}
        rooms={rooms}
        onClose={() => setHopModalOpen(false)}
        onHopRoom={onHopRoom}
      />

      <HotkeyLegendModal open={hotkeysOpen} onClose={() => setHotkeysOpen(false)} />

      {/* Slide-Over Ledger, Replay, Chat & Hand Log Drawer */}
      <TableDrawer
        open={drawerOpen}
        activeTab={drawerTab}
        onTabChange={setDrawerTab}
        onClose={() => setDrawerOpen(false)}
        chat={chat}
        actionLog={state.actionLog}
        transactions={state.transactions}
        handHistory={handHistory}
        onSendChat={onSendChat}
      />
    </div>
  );
};
