import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Bot,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  Coins,
  Cpu,
  Crown,
  Dices,
  ExternalLink,
  Eye,
  EyeOff,
  Flame,
  Gift,
  HeartHandshake,
  Layers,
  Maximize2,
  Minimize2,
  Play,
  RefreshCw,
  RotateCcw,
  Shield,
  Sliders,
  Sparkles,
  Swords,
  Undo2,
  Volume2,
  VolumeX,
  Wand2,
  Zap,
} from 'lucide-react';
import { ChipStack } from '../components/ChipStack';
import { CyberAvatar } from '../components/CyberAvatar';
import { PlayingCard } from '../components/PlayingCard';
import type { UserPreferences } from '../types/preferences';
import { soundEngine } from '../utils/soundEngine';
import {
  DEFAULT_BLACKJACK_QOL,
  DEFAULT_BLACKJACK_STATS,
  loadBlackjackHistory,
  loadBlackjackQoL,
  loadBlackjackStats,
  saveBlackjackHistory,
  saveBlackjackQoL,
  saveBlackjackStats,
} from './catalog';
import { BlackjackDrawers, type BlackjackDrawerId } from './BlackjackDrawers';
import {
  ALL_RANKS,
  BETTING_STRATEGIES,
  BLACKJACK_ACHIEVEMENTS,
  BLACKJACK_FELT_THEMES,
  BLACKJACK_VARIANTS,
  buildShoe,
  calculateHouseEdgePct,
  cardPointValue,
  computeCountingTelemetry,
  computeNextProgressionBet,
  COUNTING_SYSTEM_LABELS,
  DEALER_PERSONAS,
  evaluateHand,
  evaluateSideBets,
  formatShoeCardShort,
  generateProvablyFairSeed,
  getOptimalStrategyAdvice,
  RANK_LABEL,
  SIDE_BET_SPECS,
} from './engine';
import type {
  BettingStrategyId,
  BlackjackAction,
  BlackjackHandHistoryEntry,
  BlackjackQoLSettings,
  BlackjackRules,
  BlackjackSessionStats,
  BlackjackVariantId,
  CompanionSeat,
  CountingSystemId,
  DecisionRecord,
  HandOutcome,
  PlayerBoxHand,
  PortalTransitionStyle,
  ShoeCard,
  SideBetId,
  SideBetOutcome,
  TournamentState,
} from './types';
import {
  createWindowSyncBridge,
  isPopoutWindowUrl,
  openBlackjackPopoutWindow,
} from './windowSync';

interface BlackjackSuiteViewProps {
  bankroll: number;
  isFounderUnlimited: boolean;
  playerName: string;
  prefs: UserPreferences;
  onBankrollDelta: (delta: number, xpGain: number) => void;
  onTopUpBankroll: () => void;
  onToggleMute: () => void;
  onReturnToHoldem: (style: PortalTransitionStyle) => void;
  onPreviewPortal: (style: PortalTransitionStyle) => void;
  onNotify?: (msg: string) => void;
}

type RoundPhase = 'BETTING' | 'INSURANCE' | 'PLAYING' | 'DEALER_TURN' | 'SETTLED';

const CHIP_DENOMS = [
  { value: 1, label: '$1', bg: 'from-slate-200 to-slate-400', ring: 'border-slate-500', text: 'text-slate-900' },
  { value: 5, label: '$5', bg: 'from-rose-500 to-rose-700', ring: 'border-rose-300', text: 'text-white' },
  { value: 25, label: '$25', bg: 'from-emerald-500 to-emerald-700', ring: 'border-emerald-300', text: 'text-white' },
  { value: 100, label: '$100', bg: 'from-zinc-700 to-zinc-950', ring: 'border-amber-300', text: 'text-amber-200' },
  { value: 500, label: '$500', bg: 'from-violet-500 to-purple-800', ring: 'border-fuchsia-300', text: 'text-white' },
  { value: 1000, label: '$1K', bg: 'from-amber-400 to-orange-600', ring: 'border-yellow-200', text: 'text-black' },
  { value: 5000, label: '$5K', bg: 'from-cyan-400 to-blue-700', ring: 'border-cyan-200', text: 'text-white' },
  { value: 25000, label: '$25K', bg: 'from-fuchsia-500 to-rose-700', ring: 'border-amber-300', text: 'text-white' },
];

const AI_COMPANION_ROSTER: Omit<CompanionSeat, 'cards' | 'outcome' | 'netDelta' | 'lastQuip' | 'betBehindWager'>[] = [
  { id: 'ai_marcus', name: 'Marcus V.', style: 'Counter', avatar: 'crest-wolf', bankroll: 18500, bet: 100 },
  { id: 'ai_sophia', name: 'Sophia L.', style: 'Basic Pro', avatar: 'crest-diamond', bankroll: 24200, bet: 150 },
  { id: 'ai_viktor', name: 'Viktor K.', style: 'High Roller', avatar: 'crest-crown', bankroll: 82000, bet: 500 },
  { id: 'ai_zara', name: 'Zara N.', style: 'Wildcard', avatar: 'crest-phoenix', bankroll: 11400, bet: 75 },
];

const INITIAL_TOURNAMENT: TournamentState = {
  active: false,
  round: 1,
  maxRounds: 5,
  eliminationRounds: [3, 4],
  players: [],
  buttonIndex: 0,
  prizePool: 15000,
  secretBetArmed: false,
  statusMessage: 'Ready to launch bracket',
};

function makeEmptyBox(boxIndex: number, bet: number): PlayerBoxHand {
  return {
    id: `box-${boxIndex}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    boxIndex,
    cards: [],
    bet,
    originalBet: bet,
    doubled: false,
    isFreeDouble: false,
    isSplitHand: false,
    isFreeSplit: false,
    splitFromAces: false,
    surrendered: false,
    insured: false,
    insuranceBet: 0,
    evenMoneyTaken: false,
    zapped: false,
    switched: false,
    completed: false,
    outcome: 'pending',
    payout: 0,
    netProfit: 0,
    lightningMultiplier: 1,
    decisions: [],
  };
}

function speakDealer(text: string, enabled: boolean, muted: boolean): void {
  if (!enabled || muted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1.06;
    u.pitch = 1.0;
    u.volume = 0.65;
    window.speechSynthesis.speak(u);
  } catch {
    // ignore speech errors
  }
}

export const BlackjackSuiteView: React.FC<BlackjackSuiteViewProps> = ({
  bankroll,
  isFounderUnlimited,
  playerName,
  prefs,
  onBankrollDelta,
  onTopUpBankroll,
  onToggleMute,
  onReturnToHoldem,
  onPreviewPortal,
  onNotify,
}) => {
  const [qol, setQol] = useState<BlackjackQoLSettings>(() => loadBlackjackQoL());
  const [stats, setStats] = useState<BlackjackSessionStats>(() => loadBlackjackStats());
  const [history, setHistory] = useState<BlackjackHandHistoryEntry[]>(() => loadBlackjackHistory());
  const [activeDrawer, setActiveDrawer] = useState<BlackjackDrawerId>(null);

  const [variantId, setVariantId] = useState<BlackjackVariantId>('vegas_classic');
  const [rules, setRules] = useState<BlackjackRules>(() => ({
    ...BLACKJACK_VARIANTS.vegas_classic.rules,
  }));
  const [variantsTried, setVariantsTried] = useState<string[]>(['vegas_classic']);

  // Shoe & Counting
  const [shoeSeed, setShoeSeed] = useState<string>(() => generateProvablyFairSeed());
  const initialShoe = useMemo(
    () => buildShoe(BLACKJACK_VARIANTS.vegas_classic.rules, shoeSeed),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const shoeRef = useRef<ShoeCard[]>(initialShoe.cards);
  const [remainingCount, setRemainingCount] = useState<number>(initialShoe.cards.length);
  const [totalShoeCards, setTotalShoeCards] = useState<number>(initialShoe.cards.length);
  const [cutCardIndex, setCutCardIndex] = useState<number>(initialShoe.cutCardIndex);
  const [burnCard, setBurnCard] = useState<ShoeCard | null>(initialShoe.burnCard);
  const [shoeHash, setShoeHash] = useState<string>(initialShoe.verificationHash);
  const [dealtVisible, setDealtVisible] = useState<ShoeCard[]>([]);
  const [countingSystem, setCountingSystem] = useState<CountingSystemId>('hi_lo');
  const [bettingStrategy, setBettingStrategy] = useState<BettingStrategyId>('flat');

  // Betting & Multi-Hand
  const [boxCount, setBoxCount] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [boxBets, setBoxBets] = useState<number[]>([100]);
  const [lastBoxBets, setLastBoxBets] = useState<number[]>([100]);
  const [betUndoStack, setBetUndoStack] = useState<{ boxIndex: number; amount: number }[]>([]);
  const [selectedChip, setSelectedChip] = useState<number>(100);
  const [sideBetWagers, setSideBetWagers] = useState<Partial<Record<SideBetId, number>>>({
    perfect_pairs: 25,
    twenty_one_plus_3: 25,
  });

  // Active Round State
  const [phase, setPhase] = useState<RoundPhase>('BETTING');
  const [dealerCards, setDealerCards] = useState<ShoeCard[]>([]);
  const [hands, setHands] = useState<PlayerBoxHand[]>([]);
  const [activeHandIdx, setActiveHandIdx] = useState<number>(0);
  const [roundBanner, setRoundBanner] = useState<string | null>(null);
  const [dealerQuote, setDealerQuote] = useState<string>(
    DEALER_PERSONAS[loadBlackjackQoL().dealerPersona]?.greeting ?? 'Place your wagers.'
  );
  const [dealerPeeking, setDealerPeeking] = useState(false);
  const [sideBetBanner, setSideBetBanner] = useState<SideBetOutcome[]>([]);
  const [winBurstSeq, setWinBurstSeq] = useState(0);
  const [dealerKarma, setDealerKarma] = useState(50);
  const [jackpotPool, setJackpotPool] = useState(148250);
  const [lightningCharge, setLightningCharge] = useState<number>(1);
  const [lightningBoard, setLightningBoard] = useState<Record<string, number>>({
    '17': 2,
    '18': 3,
    '19': 4,
    '20': 6,
    '21': 8,
    BJ: 15,
  });

  // AI Table Companions
  const [companions, setCompanions] = useState<CompanionSeat[]>(() =>
    AI_COMPANION_ROSTER.slice(0, loadBlackjackQoL().companionCount).map((c) => ({
      ...c,
      betBehindWager: 0,
      cards: [],
      outcome: 'pending',
      netDelta: 0,
      lastQuip: 'Ready for the cut.',
    }))
  );

  // QoL HUD & Safety state
  const [leftWingOpen, setLeftWingOpen] = useState(true);
  const [rightWingOpen, setRightWingOpen] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [misclickWarning, setMisclickWarning] = useState<{
    action: BlackjackAction;
    message: string;
  } | null>(null);
  const [gradeToast, setGradeToast] = useState<{ label: string; good: boolean } | null>(null);
  const [autoPlayRemaining, setAutoPlayRemaining] = useState(0);
  const [consecutiveOptimal, setConsecutiveOptimal] = useState(0);
  const [lastRoundOutcome, setLastRoundOutcome] = useState<'win' | 'lose' | 'push'>('push');
  const [lossStreak, setLossStreak] = useState(0);
  const [tournament, setTournament] = useState<TournamentState>(INITIAL_TOURNAMENT);
  const [isPopout] = useState<boolean>(() => isPopoutWindowUrl());

  const syncBridgeRef = useRef<ReturnType<typeof createWindowSyncBridge> | null>(null);
  const cardPitchCounterRef = useRef(0);

  const notify = useCallback(
    (msg: string) => {
      setRoundBanner(msg);
      onNotify?.(msg);
    },
    [onNotify]
  );

  // Sync companion count with QoL setting
  useEffect(() => {
    const target = qol.showAiCompanions ? qol.companionCount : 0;
    setCompanions((prev) =>
      AI_COMPANION_ROSTER.slice(0, target).map((base) => {
        const existing = prev.find((p) => p.id === base.id);
        return (
          existing ?? {
            ...base,
            betBehindWager: 0,
            cards: [],
            outcome: 'pending',
            netDelta: 0,
            lastQuip: 'Watching the shoe.',
          }
        );
      })
    );
  }, [qol.showAiCompanions, qol.companionCount]);

  // Cross-window BroadcastChannel synchronization
  useEffect(() => {
    const bridge = createWindowSyncBridge((msg) => {
      if (!qol.crossWindowSyncEnabled) return;
      if (msg.type === 'BJ_QOL_SYNC') {
        setQol(msg.settings);
      } else if (msg.type === 'BJ_STATS_SYNC') {
        setStats(msg.stats);
      }
    });
    syncBridgeRef.current = bridge;
    return () => bridge.close();
  }, [qol.crossWindowSyncEnabled]);

  // Session timer & break reminder
  useEffect(() => {
    const t = setInterval(() => {
      setSessionSeconds((s) => {
        const next = s + 1;
        if (qol.breakReminderMinutes > 0 && next % (qol.breakReminderMinutes * 60) === 0) {
          notify(`Wellness Check: ${qol.breakReminderMinutes}m elapsed — stretch & hydrate!`);
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [qol.breakReminderMinutes, notify]);

  // Fullscreen listener
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const updateQoL = useCallback((patch: Partial<BlackjackQoLSettings>) => {
    setQol((prev) => {
      const next = { ...prev, ...patch };
      saveBlackjackQoL(next);
      syncBridgeRef.current?.broadcast({ type: 'BJ_QOL_SYNC', settings: next });
      return next;
    });
    if (patch.dealerPersona) {
      setDealerQuote(DEALER_PERSONAS[patch.dealerPersona].greeting);
    }
  }, []);

  const unlockAchievement = useCallback(
    (achId: string) => {
      const spec = BLACKJACK_ACHIEVEMENTS.find((a) => a.id === achId);
      if (!spec) return;
      setStats((prev) => {
        if (prev.unlockedAchievements.includes(achId)) return prev;
        const next: BlackjackSessionStats = {
          ...prev,
          unlockedAchievements: [...prev.unlockedAchievements, achId],
        };
        saveBlackjackStats(next);
        soundEngine.play('claim');
        onBankrollDelta(spec.rewardChips, 50);
        notify(`🏆 Achievement Unlocked: ${spec.title} (+$${spec.rewardChips.toLocaleString()})`);
        return next;
      });
    },
    [onBankrollDelta, notify]
  );

  const reshuffleShoe = useCallback(
    (nextRules: BlackjackRules = rules, customSeed?: string) => {
      const newSeed = customSeed || generateProvablyFairSeed();
      const built = buildShoe(nextRules, newSeed);
      shoeRef.current = built.cards;
      setShoeSeed(newSeed);
      setRemainingCount(built.cards.length);
      setTotalShoeCards(built.cards.length);
      setCutCardIndex(built.cutCardIndex);
      setBurnCard(built.burnCard);
      setShoeHash(built.verificationHash);
      setDealtVisible([]);
      soundEngine.play('deal');
      if (qol.shoeAutoReshufflePrompt) {
        notify(`Fresh ${nextRules.decks}-Deck Verified Shoe Shuffled (Burn Card Set)`);
      }
    },
    [rules, qol.shoeAutoReshufflePrompt, notify]
  );

  const drawCard = useCallback(
    (hidden = false): ShoeCard => {
      if (shoeRef.current.length < 10) {
        const fresh = buildShoe(rules, generateProvablyFairSeed());
        shoeRef.current = fresh.cards;
        setTotalShoeCards(fresh.cards.length);
        setCutCardIndex(fresh.cutCardIndex);
        setBurnCard(fresh.burnCard);
        setShoeHash(fresh.verificationHash);
        setDealtVisible([]);
      }
      const next = shoeRef.current.shift()!;
      const card: ShoeCard = { ...next, hidden };
      setRemainingCount(shoeRef.current.length);
      if (!hidden) {
        setDealtVisible((prev) => [...prev, card]);
      }
      cardPitchCounterRef.current += 1;
      if (qol.cardDealAudioPitch) {
        soundEngine.play('deal');
      }
      return card;
    },
    [rules, qol.cardDealAudioPitch]
  );

  const handleSelectVariant = useCallback(
    (vid: BlackjackVariantId) => {
      if (phase === 'PLAYING' || phase === 'INSURANCE') {
        notify('Finish the active hand before switching variants.');
        return;
      }
      const spec = BLACKJACK_VARIANTS[vid];
      setVariantId(vid);
      setRules({ ...spec.rules });
      if (vid === 'blackjack_switch') {
        setBoxCount(2);
        setBoxBets([100, 100]);
      } else if (vid === 'salon_prive') {
        setBoxBets((prev) => prev.map((b) => Math.max(100, b)));
      }
      if (vid === 'tournament_21') {
        setActiveDrawer('tournament');
      }
      reshuffleShoe(spec.rules);
      setPhase('BETTING');
      setDealerCards([]);
      setHands([]);
      setVariantsTried((prev) => {
        const next = prev.includes(vid) ? prev : [...prev, vid];
        if (next.length >= 3) unlockAchievement('all_variants');
        return next;
      });
      notify(`Switched Salon to ${spec.name}`);
    },
    [phase, reshuffleShoe, notify, unlockAchievement]
  );

  const handleUpdateRules = useCallback(
    (patch: Partial<BlackjackRules>) => {
      setRules((prev) => {
        const next = { ...prev, ...patch };
        if (patch.decks !== undefined || patch.removeTens !== undefined || patch.penetrationPct !== undefined) {
          reshuffleShoe(next);
        }
        return next;
      });
    },
    [reshuffleShoe]
  );

  const handleChangeBoxCount = (count: 1 | 2 | 3 | 4 | 5) => {
    if (phase !== 'BETTING' && phase !== 'SETTLED') return;
    if (rules.allowSwitch && count !== 2) {
      notify('Blackjack Switch requires exactly 2 simultaneous boxes.');
      return;
    }
    setPhase('BETTING');
    setDealerCards([]);
    setHands([]);
    setBoxCount(count);
    setBoxBets((prev) => {
      const base = prev[0] ?? Math.max(rules.minBet, qol.currencyUnitSize);
      return Array.from({ length: count }, (_, idx) => prev[idx] ?? base);
    });
    soundEngine.play('click');
  };

  // Telemetry & Strategy Calculations
  const houseEdgePct = useMemo(() => calculateHouseEdgePct(rules), [rules]);
  const telemetry = useMemo(
    () =>
      computeCountingTelemetry(
        dealtVisible,
        shoeRef.current,
        totalShoeCards,
        cutCardIndex,
        countingSystem,
        houseEdgePct
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dealtVisible, remainingCount, totalShoeCards, cutCardIndex, countingSystem, houseEdgePct]
  );

  const activeHand = hands[activeHandIdx] ?? null;
  const dealerUpCard = dealerCards[0] ?? null;

  const canSplitActive = useMemo(() => {
    if (phase !== 'PLAYING' || !activeHand || activeHand.completed) return false;
    if (activeHand.cards.length !== 2) return false;
    if (hands.length >= rules.maxSplitHands) return false;
    if (activeHand.splitFromAces && !rules.resplitAces) return false;
    const isPair =
      cardPointValue(activeHand.cards[0].rank) === cardPointValue(activeHand.cards[1].rank);
    if (!isPair) return false;
    const isFree =
      rules.freeDoublesSplits && cardPointValue(activeHand.cards[0].rank) !== 10;
    return isFree || isFounderUnlimited || bankroll >= activeHand.bet;
  }, [phase, activeHand, hands.length, rules, isFounderUnlimited, bankroll]);

  const canDoubleActive = useMemo(() => {
    if (phase !== 'PLAYING' || !activeHand || activeHand.completed) return false;
    if (activeHand.cards.length !== 2 && variantId !== 'super_fun_21') return false;
    if (activeHand.isSplitHand && !rules.doubleAfterSplit) return false;
    const ev = evaluateHand(activeHand.cards, activeHand.isSplitHand);
    if (rules.doubleRestriction === '9_11' && (ev.total < 9 || ev.total > 11)) return false;
    if (rules.doubleRestriction === '10_11' && (ev.total < 10 || ev.total > 11)) return false;
    const isFree =
      rules.freeDoublesSplits && !ev.isSoft && ev.total >= 9 && ev.total <= 11;
    return isFree || isFounderUnlimited || bankroll >= activeHand.bet;
  }, [phase, activeHand, variantId, rules, isFounderUnlimited, bankroll]);

  const canSurrenderActive = useMemo(() => {
    if (phase !== 'PLAYING' || !activeHand || activeHand.completed) return false;
    if (rules.surrender === 'none') return false;
    return activeHand.cards.length === 2 && !activeHand.isSplitHand;
  }, [phase, activeHand, rules.surrender]);

  const canZapActive = useMemo(() => {
    if (phase !== 'PLAYING' || !activeHand || activeHand.completed) return false;
    if (!rules.allowZap || activeHand.zapped || activeHand.cards.length !== 2) return false;
    const ev = evaluateHand(activeHand.cards, activeHand.isSplitHand);
    return !ev.isSoft && ev.total >= 15 && ev.total <= 18;
  }, [phase, activeHand, rules.allowZap]);

  const canSwitchNow = useMemo(() => {
    if (phase !== 'PLAYING' || !rules.allowSwitch || hands.length !== 2) return false;
    return (
      hands[0].cards.length === 2 &&
      hands[1].cards.length === 2 &&
      !hands[0].switched &&
      !hands[1].switched &&
      !hands[0].completed &&
      !hands[1].completed
    );
  }, [phase, rules.allowSwitch, hands]);

  const strategyAdvice = useMemo(() => {
    if (phase !== 'PLAYING' || !activeHand || !dealerUpCard) return null;
    return getOptimalStrategyAdvice(
      activeHand,
      dealerUpCard,
      rules,
      shoeRef.current,
      telemetry.trueCount,
      canSplitActive,
      canDoubleActive,
      canSurrenderActive,
      canZapActive
    );
  }, [
    phase,
    activeHand,
    dealerUpCard,
    rules,
    telemetry.trueCount,
    canSplitActive,
    canDoubleActive,
    canSurrenderActive,
    canZapActive,
  ]);

  const isFreeDoubleNow = useMemo(() => {
    if (!activeHand || !rules.freeDoublesSplits) return false;
    const ev = evaluateHand(activeHand.cards, activeHand.isSplitHand);
    return !ev.isSoft && ev.total >= 9 && ev.total <= 11;
  }, [activeHand, rules.freeDoublesSplits]);

  const isFreeSplitNow = useMemo(() => {
    if (!activeHand || !rules.freeDoublesSplits || activeHand.cards.length !== 2) return false;
    return cardPointValue(activeHand.cards[0].rank) !== 10;
  }, [activeHand, rules.freeDoublesSplits]);

  // =========================================================================
  // SETTLEMENT & DEALER TURN ENGINE
  // =========================================================================

  const runDealerAndSettle = useCallback(
    (finalHands: PlayerBoxHand[], currentDealerCards: ShoeCard[]) => {
      setPhase('DEALER_TURN');
      // Reveal dealer hole card
      const revealedDealer: ShoeCard[] = currentDealerCards.map((c) => {
        if (c.hidden) {
          setDealtVisible((prev) => [...prev, { ...c, hidden: false }]);
          return { ...c, hidden: false };
        }
        return c;
      });

      const anyLiveHand = finalHands.some((h) => {
        const ev = evaluateHand(h.cards, h.isSplitHand);
        return !ev.isBust && !h.surrendered && !h.evenMoneyTaken;
      });

      const dealerDraw = [...revealedDealer];
      if (anyLiveHand) {
        let dEval = evaluateHand(dealerDraw);
        while (
          !dEval.isBust &&
          (dEval.total < 17 || (dEval.total === 17 && dEval.isSoft && rules.dealerHitsSoft17))
        ) {
          dealerDraw.push(drawCard(false));
          dEval = evaluateHand(dealerDraw);
        }
      }
      setDealerCards(dealerDraw);
      const dEval = evaluateHand(dealerDraw);

      // Evaluate Side Bets on Box 0
      const box0 = finalHands[0];
      const sideOutcomes = box0
        ? evaluateSideBets(sideBetWagers, box0.cards, dealerDraw, dEval.isBust)
        : [];
      setSideBetBanner(sideOutcomes.filter((s) => s.won));

      let totalSideWager = 0;
      let totalSidePayout = 0;
      for (const so of sideOutcomes) {
        totalSideWager += so.wager;
        totalSidePayout += so.payout;
      }
      const sideNet = totalSidePayout - totalSideWager;

      // Resolve AI Companions & Bet-Behind
      let betBehindReturn = 0;
      let betBehindWagerTotal = 0;
      setCompanions((prev) =>
        prev.map((comp) => {
          if (comp.cards.length < 2) return comp;
          const cCards = [...comp.cards];
          let cEv = evaluateHand(cCards);
          while (!cEv.isBust && cEv.total < (comp.style === 'Wildcard' ? 16 : 17)) {
            cCards.push(drawCard(false));
            cEv = evaluateHand(cCards);
          }
          let out: HandOutcome = 'lose';
          let delta = -comp.bet;
          if (cEv.isBust) {
            out = 'bust';
          } else if (cEv.isBlackjack && !dEval.isBlackjack) {
            out = 'blackjack';
            delta = Math.round(comp.bet * 1.5);
          } else if (dEval.isBust || cEv.total > dEval.total) {
            out = 'win';
            delta = comp.bet;
          } else if (cEv.total === dEval.total) {
            out = 'push';
            delta = 0;
          }

          if (comp.betBehindWager > 0) {
            betBehindWagerTotal += comp.betBehindWager;
            if (out === 'blackjack') betBehindReturn += Math.round(comp.betBehindWager * 2.5);
            else if (out === 'win') betBehindReturn += comp.betBehindWager * 2;
            else if (out === 'push') betBehindReturn += comp.betBehindWager;
          }

          const quips: Record<HandOutcome, string> = {
            blackjack: 'BOOM! 21 right off the top!',
            win: 'Clean sweep on this shoe!',
            push: 'Live to fight the next cut.',
            bust: 'Ouch, stiff draw.',
            lose: 'Dealer got lucky there.',
            charlie: '5-Card magic!',
            surrender: 'Smart fold.',
            push_22: 'Push 22 saved it.',
            pending: 'Ready.',
          };

          return {
            ...comp,
            cards: cCards,
            bankroll: Math.max(500, comp.bankroll + delta),
            outcome: out,
            netDelta: delta,
            lastQuip: quips[out],
          };
        })
      );

      // Settle every player box hand
      let totalPayoutToCredit = totalSidePayout + betBehindReturn;
      let totalMainWagered = 0;
      let totalMainNet = 0;
      let wonCount = 0;
      let lostCount = 0;
      let pushCount = 0;
      let bjCount = 0;
      let charlieCount = 0;
      let doubleWins = 0;
      let splitWins = 0;
      let surrenderCount = 0;
      let anyLightningBoost = false;

      const settledHands: PlayerBoxHand[] = finalHands.map((h) => {
        const pEv = evaluateHand(h.cards, h.isSplitHand);
        const realCashStake =
          (h.isFreeSplit ? 0 : h.originalBet) +
          (h.doubled && !h.isFreeDouble ? h.originalBet : 0);
        totalMainWagered += realCashStake + h.insuranceBet;

        // Insurance settlement
        let insReturn = 0;
        if (h.insured && dEval.isBlackjack) {
          insReturn = h.insuranceBet * 3; // original + 2:1
        }

        let outcome: HandOutcome = 'lose';
        let winProfit = -realCashStake;
        let cashReturn = 0;
        let badge = 'LOSE';

        const activeMult =
          rules.lightningMultipliers && lightningCharge > 1 ? lightningCharge : 1;

        if (h.surrendered) {
          outcome = 'surrender';
          cashReturn = Math.round(h.originalBet * 0.5);
          winProfit = cashReturn - realCashStake;
          badge = 'SURRENDER';
          surrenderCount++;
          lostCount++;
        } else if (h.evenMoneyTaken) {
          outcome = 'blackjack';
          cashReturn = h.originalBet * 2;
          winProfit = h.originalBet;
          badge = 'EVEN MONEY 1:1';
          bjCount++;
          wonCount++;
        } else if (pEv.isBust) {
          outcome = 'bust';
          cashReturn = 0;
          winProfit = -realCashStake;
          badge = 'BUST';
          lostCount++;
        } else if (
          (rules.fiveCardCharlie && pEv.isFiveCardCharlie) ||
          (rules.sixCardCharlie && pEv.isSixCardCharlie)
        ) {
          outcome = 'charlie';
          const mult = variantId === 'pontoon_uk' ? 2 : 1.5;
          cashReturn = realCashStake + Math.round(h.bet * mult * activeMult);
          winProfit = cashReturn - realCashStake;
          badge = `${h.cards.length}-CARD CHARLIE!`;
          charlieCount++;
          wonCount++;
        } else if (pEv.isBlackjack) {
          const playerBeatsDealerBj =
            variantId === 'spanish_21' || variantId === 'double_exposure';
          if (dEval.isBlackjack && !playerBeatsDealerBj) {
            outcome = 'push';
            cashReturn = realCashStake;
            winProfit = 0;
            badge = 'PUSH 21';
            pushCount++;
          } else {
            outcome = 'blackjack';
            const bjRatio =
              variantId === 'super_fun_21' && pEv.isDiamondBlackjack
                ? 2.0
                : rules.blackjackPayout;
            const bonusMult = rules.lightningMultipliers
              ? Math.max(activeMult, lightningBoard.BJ > 1 && lightningCharge > 1 ? lightningBoard.BJ : 1)
              : 1;
            if (bonusMult > 1) anyLightningBoost = true;
            cashReturn = realCashStake + Math.round(h.bet * bjRatio * bonusMult);
            winProfit = cashReturn - realCashStake;
            badge = bonusMult > 1 ? `⚡ ${bonusMult}× BLACKJACK!` : 'BLACKJACK 21!';
            bjCount++;
            wonCount++;
          }
        } else if (dEval.isBlackjack) {
          if (variantId === 'spanish_21' && pEv.total === 21) {
            outcome = 'win';
            cashReturn = realCashStake + h.bet;
            winProfit = cashReturn - realCashStake;
            badge = 'SPANISH 21 AUTO-WIN!';
            wonCount++;
          } else {
            outcome = 'lose';
            cashReturn = 0;
            winProfit = -realCashStake;
            badge = 'DEALER BJ';
            lostCount++;
          }
        } else if (rules.dealerPush22 && dEval.total === 22) {
          outcome = 'push_22';
          cashReturn = realCashStake;
          winProfit = 0;
          badge = 'PUSH 22';
          pushCount++;
        } else if (dEval.isBust || pEv.total > dEval.total || (variantId === 'spanish_21' && pEv.total === 21)) {
          outcome = 'win';
          let spanishBonus = 1;
          if (variantId === 'spanish_21' && pEv.total === 21) {
            if (pEv.isSuited777) spanishBonus = 5;
            else if (pEv.is777 || pEv.isSuited678) spanishBonus = 3;
            else if (pEv.is678 || h.cards.length >= 5) spanishBonus = 1.5;
          }
          const lMult =
            rules.lightningMultipliers && lightningCharge > 1
              ? Math.max(activeMult, lightningBoard[String(pEv.total)] ?? 2)
              : 1;
          if (lMult > 1) anyLightningBoost = true;
          const paidBet = h.bet;
          cashReturn = realCashStake + Math.round(paidBet * spanishBonus * lMult);
          winProfit = cashReturn - realCashStake;
          badge =
            lMult > 1
              ? `⚡ ${lMult}× WIN!`
              : spanishBonus > 1
              ? `BONUS ${spanishBonus}:1 WIN!`
              : 'WIN';
          wonCount++;
          if (h.doubled) doubleWins++;
          if (h.isSplitHand) splitWins++;
        } else if (pEv.total === dEval.total) {
          if (rules.dealerWinsTies) {
            outcome = 'lose';
            cashReturn = 0;
            winProfit = -realCashStake;
            badge = 'DEALER TIE';
            lostCount++;
          } else {
            outcome = 'push';
            cashReturn = realCashStake;
            winProfit = 0;
            badge = 'PUSH';
            pushCount++;
          }
        } else {
          outcome = 'lose';
          cashReturn = 0;
          winProfit = -realCashStake;
          badge = 'DEALER WINS';
          lostCount++;
        }

        const fullReturn = cashReturn + insReturn;
        const fullNet = fullReturn - (realCashStake + h.insuranceBet);
        totalPayoutToCredit += fullReturn;
        totalMainNet += fullNet;

        return {
          ...h,
          completed: true,
          outcome,
          payout: fullReturn,
          netProfit: fullNet,
          lightningMultiplier: activeMult,
          resultBadge: badge,
        };
      });

      setHands(settledHands);
      setPhase('SETTLED');

      const totalNet = totalMainNet + sideNet + (betBehindReturn - betBehindWagerTotal);
      if (totalPayoutToCredit > 0) {
        onBankrollDelta(totalPayoutToCredit, wonCount > 0 ? 35 : 10);
      }

      // Update Lightning 21 Charge
      if (rules.lightningMultipliers) {
        if (wonCount > 0 && lostCount === 0) {
          const tiers = [2, 3, 4, 6, 8, 12, 25];
          const nextMult = tiers[Math.min(tiers.length - 1, Math.floor(Math.random() * 4) + 1)];
          setLightningCharge(nextMult);
          setLightningBoard({
            '17': 2,
            '18': 3,
            '19': 4,
            '20': 6,
            '21': 10,
            BJ: 25,
          });
        } else {
          setLightningCharge(1);
        }
      }

      // Dealer reaction & audio
      const persona = DEALER_PERSONAS[qol.dealerPersona];
      if (bjCount > 0) {
        soundEngine.playBlackjackFanfare();
        setWinBurstSeq((s) => s + 1);
        setDealerQuote(persona.bjQuote);
        speakDealer('Blackjack! Twenty one!', qol.soundVoiceCallouts, prefs.muted);
      } else if (dEval.isBust && wonCount > 0) {
        soundEngine.play('win');
        setWinBurstSeq((s) => s + 1);
        setDealerQuote(persona.bustQuote);
        speakDealer('Dealer busts! You win!', qol.soundVoiceCallouts, prefs.muted);
      } else if (totalNet > 0) {
        soundEngine.play('win');
        if (totalNet >= 500) setWinBurstSeq((s) => s + 1);
        setDealerQuote(persona.winQuote);
      } else if (totalNet === 0) {
        soundEngine.play('check');
        setDealerQuote('Push — chips stay on the felt.');
      } else {
        soundEngine.play('fold');
        setDealerQuote('House collects. Fresh cards coming right up.');
      }

      // Compute hand grade
      const allDecisions = settledHands.flatMap((h) => h.decisions ?? []);
      const decTotal = allDecisions.length;
      const decCorrect = allDecisions.filter((d) => d.isCorrect).length;
      const grade: BlackjackHandHistoryEntry['grade'] =
        decTotal === 0
          ? 'S+'
          : decCorrect === decTotal
          ? 'S+'
          : decCorrect / decTotal >= 0.75
          ? 'A'
          : decCorrect / decTotal >= 0.5
          ? 'B'
          : 'C';

      // Track last round outcome for betting progressions
      const roundOut: 'win' | 'lose' | 'push' =
        totalNet > 0 ? 'win' : totalNet < 0 ? 'lose' : 'push';
      setLastRoundOutcome(roundOut);
      if (roundOut === 'lose') setLossStreak((s) => s + 1);
      else if (roundOut === 'win') setLossStreak(0);

      // Update Session Stats & History
      const totalWageredRound = totalMainWagered + totalSideWager + betBehindWagerTotal;
      setStats((prev) => {
        const nextStreak =
          roundOut === 'win' ? prev.currentStreak + 1 : roundOut === 'lose' ? 0 : prev.currentStreak;
        const nextNet = prev.totalNetProfit + totalNet;
        const compEarned = Math.max(1, Math.round(totalWageredRound / 25));
        const rebateGain = Math.round(totalWageredRound * 0.012);
        const nextStats: BlackjackSessionStats = {
          ...prev,
          handsPlayed: prev.handsPlayed + settledHands.length,
          handsWon: prev.handsWon + wonCount,
          handsLost: prev.handsLost + lostCount,
          handsPushed: prev.handsPushed + pushCount,
          blackjacksHit: prev.blackjacksHit + bjCount,
          charliesHit: prev.charliesHit + charlieCount,
          doublesWon: prev.doublesWon + doubleWins,
          splitsWon: prev.splitsWon + splitWins,
          surrendersUsed: prev.surrendersUsed + surrenderCount,
          sideBetWins: prev.sideBetWins + sideOutcomes.filter((s) => s.won).length,
          sideBetProfit: prev.sideBetProfit + sideNet,
          totalWagered: prev.totalWagered + totalWageredRound,
          totalNetProfit: nextNet,
          biggestWin: Math.max(prev.biggestWin, totalNet),
          currentStreak: nextStreak,
          bestStreak: Math.max(prev.bestStreak, nextStreak),
          correctDecisions: prev.correctDecisions + decCorrect,
          totalDecisions: prev.totalDecisions + decTotal,
          compPoints: prev.compPoints + compEarned,
          rebateAccrued: prev.rebateAccrued + rebateGain,
          bankrollHistory: [...prev.bankrollHistory.slice(-49), nextNet],
        };
        saveBlackjackStats(nextStats);
        syncBridgeRef.current?.broadcast({ type: 'BJ_STATS_SYNC', stats: nextStats });

        // Stop-loss / Win-goal guardrails
        if (qol.stopLossEnabled && nextNet <= -qol.stopLossLimit) {
          setAutoPlayRemaining(0);
          notify(`🛑 Stop-Loss Triggered (-$${Math.abs(nextNet).toLocaleString()}). Auto-Play paused.`);
        } else if (qol.winGoalEnabled && nextNet >= qol.winGoalLimit) {
          setAutoPlayRemaining(0);
          notify(`🎯 Win-Goal Reached (+$${nextNet.toLocaleString()})! Great session!`);
        }

        return nextStats;
      });

      if (qol.autoSaveHandHistory) {
        const entry: BlackjackHandHistoryEntry = {
          id: `bjh-${Date.now()}`,
          handNumber: stats.handsPlayed + 1,
          timestamp: Date.now(),
          variantId,
          dealerCards: dealerDraw.map(formatShoeCardShort),
          dealerTotal: dEval.total,
          playerHands: settledHands.map((h) => ({
            cards: h.cards.map(formatShoeCardShort),
            total: evaluateHand(h.cards, h.isSplitHand).total,
            bet: h.bet,
            outcome: h.outcome,
            net: h.netProfit,
          })),
          sideBetNet: sideNet,
          totalNet,
          grade,
          trueCountAtDeal: telemetry.trueCount,
          shoeSeedShort: shoeSeed.slice(0, 12),
        };
        setHistory((prev) => {
          const next = [entry, ...prev].slice(0, qol.maxHistoryEntries);
          saveBlackjackHistory(next, qol.maxHistoryEntries);
          return next;
        });
      }

      // Check Achievements
      if (bjCount > 0) unlockAchievement('first_bj');
      if (stats.blackjacksHit + bjCount >= 5) unlockAchievement('bj_5');
      if (doubleWins > 0) unlockAchievement('double_win');
      if (splitWins > 0) unlockAchievement('split_win');
      if (charlieCount > 0) unlockAchievement('charlie_5');
      if (surrenderCount > 0) unlockAchievement('surrender_smart');
      if (sideOutcomes.some((s) => s.won)) unlockAchievement('sidebet_hit');
      if (sideOutcomes.some((s) => s.id === 'perfect_pairs' && s.won))
        unlockAchievement('perfect_pair_hit');
      if (totalNet >= 5000) unlockAchievement('big_win_5k');
      if (settledHands.length >= 3) unlockAchievement('multi_box_3');
      if (anyLightningBoost) unlockAchievement('lightning_boost');
      if (stats.handsPlayed + settledHands.length >= 25) unlockAchievement('hands_25');
      if (stats.handsPlayed + settledHands.length >= 100) unlockAchievement('hands_100');
      if (stats.currentStreak + (roundOut === 'win' ? 1 : 0) >= 5) unlockAchievement('streak_5');
      if (stats.currentStreak + (roundOut === 'win' ? 1 : 0) >= 10) unlockAchievement('streak_10');
    },
    [
      rules,
      drawCard,
      sideBetWagers,
      variantId,
      lightningCharge,
      lightningBoard,
      onBankrollDelta,
      qol,
      prefs.muted,
      stats.handsPlayed,
      stats.blackjacksHit,
      stats.currentStreak,
      telemetry.trueCount,
      shoeSeed,
      notify,
      unlockAchievement,
    ]
  );

  // Advance to next active player hand or dealer turn
  const advanceOrSettle = useCallback(
    (updatedHands: PlayerBoxHand[], currentIdx: number, currentDealer: ShoeCard[]) => {
      for (let i = currentIdx + 1; i < updatedHands.length; i++) {
        if (!updatedHands[i].completed) {
          setHands(updatedHands);
          setActiveHandIdx(i);
          return;
        }
      }
      // All player hands completed -> dealer turn
      setHands(updatedHands);
      runDealerAndSettle(updatedHands, currentDealer);
    },
    [runDealerAndSettle]
  );

  // =========================================================================
  // DEAL NEW ROUND
  // =========================================================================

  const handleDeal = useCallback(
    (overrideBets?: number[]) => {
      const betsToUse = overrideBets ?? boxBets;
      const activeBets = betsToUse.slice(0, boxCount);
      const totalMain = activeBets.reduce((a, b) => a + b, 0);
      if (totalMain <= 0) {
        notify('Place at least one chip on a betting box to deal!');
        return;
      }
      const totalSide = Object.values(sideBetWagers).reduce((a, b) => a + (b ?? 0), 0);
      const totalBetBehind = companions.reduce((a, c) => a + c.betBehindWager, 0);
      const totalUpfront = totalMain + totalSide + totalBetBehind;

      if (!isFounderUnlimited && totalUpfront > bankroll) {
        notify('Insufficient bankroll for active bets — reduce wagers or tap Vault Top-Up!');
        return;
      }

      // Cut card / CSM check before dealing
      if (rules.csmMode || telemetry.cutCardReached || shoeRef.current.length < 22) {
        reshuffleShoe(rules);
      }

      setMisclickWarning(null);
      setSideBetBanner([]);
      setLastBoxBets(activeBets);
      onBankrollDelta(-totalUpfront, 5);
      if (totalSide > 0) {
        setJackpotPool((p) => p + Math.max(5, Math.round(totalSide * 0.25)));
      }

      // Deal initial 2 cards to each player box + dealer + AI companions
      const initialHands: PlayerBoxHand[] = activeBets.map((bet, idx) => {
        const box = makeEmptyBox(idx, bet);
        box.cards = [drawCard(false), drawCard(false)];
        return box;
      });

      // Deal to AI Companions
      setCompanions((prev) =>
        prev.map((comp) => ({
          ...comp,
          cards: [drawCard(false), drawCard(false)],
          outcome: 'pending',
          netDelta: 0,
          lastQuip: comp.style === 'Counter' && telemetry.trueCount >= 2 ? 'Hot shoe — sizing up!' : 'Let’s see a 20.',
        }))
      );

      const dUp = drawCard(false);
      const dHole = drawCard(!rules.dealerBothFaceUp);
      const newDealer = [dUp, dHole];
      setDealerCards(newDealer);

      // Dealer peek flash
      const dUpVal = cardPointValue(dUp.rank);
      if (rules.dealerPeeks && (dUpVal === 10 || dUpVal === 11) && qol.animateDealerPeek) {
        setDealerPeeking(true);
        soundEngine.playDealerPeek();
        setTimeout(() => setDealerPeeking(false), 620);
      }

      // Check Insurance / Even Money prompt when Dealer shows Ace
      const dealerFullEval = evaluateHand(newDealer.map((c) => ({ ...c, hidden: false })));
      if (dUp.rank === 14 && !rules.dealerBothFaceUp && rules.dealerPeeks) {
        const box0Bj = evaluateHand(initialHands[0].cards).isBlackjack;
        if (box0Bj && qol.autoTakeEvenMoney) {
          initialHands[0].evenMoneyTaken = true;
          initialHands[0].completed = true;
          setHands(initialHands);
          advanceOrSettle(initialHands, 0, newDealer);
          return;
        }
        if (!qol.autoDeclineInsurance) {
          setHands(initialHands);
          setActiveHandIdx(0);
          setPhase('INSURANCE');
          setDealerQuote('Dealer shows an Ace. Insurance pays 2 to 1.');
          return;
        }
      }

      // If dealer peeks and has natural Blackjack -> settle immediately
      if (rules.dealerPeeks && dealerFullEval.isBlackjack) {
        const doneHands = initialHands.map((h) => ({ ...h, completed: true }));
        setHands(doneHands);
        runDealerAndSettle(doneHands, newDealer);
        return;
      }

      // Mark natural Blackjacks as auto-completed
      const markedHands = initialHands.map((h) => {
        const ev = evaluateHand(h.cards);
        if (ev.isBlackjack && !rules.allowSwitch) {
          return { ...h, completed: true };
        }
        return h;
      });

      const firstOpen = markedHands.findIndex((h) => !h.completed);
      if (firstOpen === -1) {
        setHands(markedHands);
        runDealerAndSettle(markedHands, newDealer);
        return;
      }

      setHands(markedHands);
      setActiveHandIdx(firstOpen);
      setPhase('PLAYING');
      setDealerQuote(DEALER_PERSONAS[qol.dealerPersona].greeting);
    },
    [
      boxBets,
      boxCount,
      sideBetWagers,
      companions,
      isFounderUnlimited,
      bankroll,
      rules,
      telemetry.cutCardReached,
      telemetry.trueCount,
      reshuffleShoe,
      onBankrollDelta,
      drawCard,
      qol,
      advanceOrSettle,
      runDealerAndSettle,
      notify,
    ]
  );

  // =========================================================================
  // INSURANCE / EVEN MONEY RESOLUTION
  // =========================================================================

  const handleInsuranceChoice = (choice: 'insure' | 'even_money' | 'decline') => {
    if (phase !== 'INSURANCE') return;
    let updated = [...hands];
    if (choice === 'even_money' && updated[0]) {
      updated[0] = { ...updated[0], evenMoneyTaken: true, completed: true };
      soundEngine.play('chip');
    } else if (choice === 'insure') {
      let insCost = 0;
      updated = updated.map((h) => {
        const cost = Math.round(h.bet * 0.5);
        insCost += cost;
        return { ...h, insured: true, insuranceBet: cost };
      });
      if (!isFounderUnlimited && insCost > bankroll) {
        notify('Insufficient chips for Insurance.');
        return;
      }
      onBankrollDelta(-insCost, 0);
      soundEngine.play('chip');
    }

    const dealerFullEval = evaluateHand(dealerCards.map((c) => ({ ...c, hidden: false })));
    if (dealerFullEval.isBlackjack) {
      const done = updated.map((h) => ({ ...h, completed: true }));
      setHands(done);
      runDealerAndSettle(done, dealerCards);
      return;
    }

    notify(choice === 'insure' ? 'Dealer does not have Blackjack — play continues.' : 'No Dealer Blackjack.');
    const marked = updated.map((h) =>
      evaluateHand(h.cards).isBlackjack && !rules.allowSwitch ? { ...h, completed: true } : h
    );
    const firstOpen = marked.findIndex((h) => !h.completed);
    if (firstOpen === -1) {
      setHands(marked);
      runDealerAndSettle(marked, dealerCards);
    } else {
      setHands(marked);
      setActiveHandIdx(firstOpen);
      setPhase('PLAYING');
    }
  };

  // =========================================================================
  // PLAYER ACTIONS (HIT / STAND / DOUBLE / SPLIT / SURRENDER / SWITCH / ZAP)
  // =========================================================================

  const recordDecision = useCallback(
    (chosen: BlackjackAction): DecisionRecord | null => {
      if (!strategyAdvice || !activeHand || !dealerUpCard) return null;
      const ev = evaluateHand(activeHand.cards, activeHand.isSplitHand);
      const isCorrect = chosen === strategyAdvice.optimal;
      const chosenEv = strategyAdvice.evList.find((e) => e.action === chosen)?.ev ?? 0;
      const bestEv = strategyAdvice.evList.find((e) => e.action === strategyAdvice.optimal)?.ev ?? 0;
      const evLossPct = Math.max(0, Number(((bestEv - chosenEv) * 100).toFixed(1)));

      if (isCorrect) {
        setConsecutiveOptimal((c) => {
          const next = c + 1;
          if (next >= 10) unlockAchievement('perfect_gto_10');
          return next;
        });
      } else {
        setConsecutiveOptimal(0);
      }

      if (qol.showDecisionGradeToast) {
        setGradeToast({
          label: isCorrect
            ? strategyAdvice.deviationApplied
              ? `S+ PRO DEVIATION (${strategyAdvice.deviationApplied})`
              : `S+ OPTIMAL (${chosen.toUpperCase()})`
            : `COACH: ${strategyAdvice.optimal.toUpperCase()} was +${evLossPct}% EV`,
          good: isCorrect,
        });
        setTimeout(() => setGradeToast(null), 2200);
      }

      return {
        playerTotal: ev.total,
        isSoft: ev.isSoft,
        isPair: ev.isPair,
        dealerUpRank: dealerUpCard.rank,
        chosen,
        optimal: strategyAdvice.optimal,
        deviationNote: strategyAdvice.deviationApplied,
        isCorrect,
        evLossPct,
      };
    },
    [strategyAdvice, activeHand, dealerUpCard, qol.showDecisionGradeToast, unlockAchievement]
  );

  const performPlayerAction = useCallback(
    (action: BlackjackAction, bypassGuard = false) => {
      if (phase !== 'PLAYING' || !activeHand || activeHand.completed) return;
      const ev = evaluateHand(activeHand.cards, activeHand.isSplitHand);

      // Misclick safety guards
      if (!bypassGuard) {
        if (action === 'hit' && qol.misclickShieldHard17 && !ev.isSoft && ev.total >= 17) {
          setMisclickWarning({
            action,
            message: `Misclick Shield: Really HIT Hard ${ev.total}? Click HIT again to confirm.`,
          });
          soundEngine.play('click');
          return;
        }
        if (action === 'stand' && qol.misclickShieldLowStand && ev.total <= 11) {
          setMisclickWarning({
            action,
            message: `Misclick Shield: Really STAND on ${ev.total} (0% bust risk)? Click STAND again.`,
          });
          soundEngine.play('click');
          return;
        }
        if (
          action === 'double' &&
          qol.misclickShieldDouble12Plus &&
          !ev.isSoft &&
          ev.total >= 12
        ) {
          setMisclickWarning({
            action,
            message: `Misclick Shield: Really DOUBLE Hard ${ev.total}? Click DOUBLE again.`,
          });
          soundEngine.play('click');
          return;
        }
        if (action === 'surrender' && qol.confirmSurrender) {
          setMisclickWarning({
            action,
            message: `Confirm SURRENDER to reclaim 50% ($${Math.round(activeHand.bet * 0.5)})? Click again.`,
          });
          soundEngine.play('click');
          return;
        }
      }
      setMisclickWarning(null);

      const decision = recordDecision(action);
      const updated = [...hands];
      const current = {
        ...activeHand,
        decisions: decision ? [...(activeHand.decisions ?? []), decision] : activeHand.decisions,
      };

      switch (action) {
        case 'hit': {
          const drawn = drawCard(false);
          current.cards = [...current.cards, drawn];
          const nextEv = evaluateHand(current.cards, current.isSplitHand);
          const autoDone =
            nextEv.isBust ||
            (nextEv.total === 21 && (qol.autoStandOn21 || (nextEv.isSoft && qol.autoStandOnSoft21))) ||
            (rules.fiveCardCharlie && nextEv.isFiveCardCharlie) ||
            (rules.sixCardCharlie && nextEv.isSixCardCharlie);
          if (autoDone) {
            current.completed = true;
            updated[activeHandIdx] = current;
            advanceOrSettle(updated, activeHandIdx, dealerCards);
          } else {
            updated[activeHandIdx] = current;
            setHands(updated);
          }
          break;
        }
        case 'stand': {
          soundEngine.play('check');
          current.completed = true;
          updated[activeHandIdx] = current;
          advanceOrSettle(updated, activeHandIdx, dealerCards);
          break;
        }
        case 'double': {
          if (!canDoubleActive) return;
          const isFree = isFreeDoubleNow;
          if (!isFree) {
            onBankrollDelta(-current.bet, 0);
          }
          soundEngine.play('chip');
          const drawn = drawCard(false);
          current.cards = [...current.cards, drawn];
          current.bet = current.bet * 2;
          current.doubled = true;
          current.isFreeDouble = isFree;
          current.completed = true;
          updated[activeHandIdx] = current;
          advanceOrSettle(updated, activeHandIdx, dealerCards);
          break;
        }
        case 'split': {
          if (!canSplitActive) return;
          const isFree = isFreeSplitNow;
          if (!isFree) {
            onBankrollDelta(-current.bet, 0);
          }
          soundEngine.play('chip');
          const isAces = current.cards[0].rank === 14;
          const h1: PlayerBoxHand = {
            ...current,
            id: `${current.id}-A`,
            cards: [current.cards[0], drawCard(false)],
            isSplitHand: true,
            splitFromAces: isAces,
            completed: isAces && !rules.hitSplitAces,
          };
          const h2: PlayerBoxHand = {
            ...makeEmptyBox(current.boxIndex, current.bet),
            id: `${current.id}-B`,
            cards: [current.cards[1], drawCard(false)],
            isSplitHand: true,
            isFreeSplit: isFree,
            splitFromAces: isAces,
            completed: isAces && !rules.hitSplitAces,
          };
          updated.splice(activeHandIdx, 1, h1, h2);
          if (isAces && !rules.hitSplitAces) {
            advanceOrSettle(updated, activeHandIdx + 1, dealerCards);
          } else {
            setHands(updated);
          }
          break;
        }
        case 'surrender': {
          if (!canSurrenderActive) return;
          soundEngine.play('fold');
          current.surrendered = true;
          current.completed = true;
          updated[activeHandIdx] = current;
          advanceOrSettle(updated, activeHandIdx, dealerCards);
          break;
        }
        case 'zap': {
          if (!canZapActive) return;
          soundEngine.playZapShock();
          const c1 = drawCard(false);
          const c2 = drawCard(false);
          current.cards = [c1, c2];
          current.zapped = true;
          unlockAchievement('zap_win');
          const nextEv = evaluateHand(current.cards, current.isSplitHand);
          if (nextEv.total === 21 && qol.autoStandOn21) {
            current.completed = true;
            updated[activeHandIdx] = current;
            advanceOrSettle(updated, activeHandIdx, dealerCards);
          } else {
            updated[activeHandIdx] = current;
            setHands(updated);
          }
          break;
        }
        case 'switch': {
          if (!canSwitchNow) return;
          soundEngine.playZapShock();
          const top0 = updated[0].cards[1];
          const top1 = updated[1].cards[1];
          updated[0] = {
            ...updated[0],
            cards: [updated[0].cards[0], top1],
            switched: true,
          };
          updated[1] = {
            ...updated[1],
            cards: [updated[1].cards[0], top0],
            switched: true,
          };
          unlockAchievement('switch_win');
          setHands(updated);
          notify('⇄ Top cards switched across Box 1 & Box 2!');
          break;
        }
      }
    },
    [
      phase,
      activeHand,
      qol,
      recordDecision,
      hands,
      drawCard,
      rules,
      activeHandIdx,
      advanceOrSettle,
      dealerCards,
      canDoubleActive,
      isFreeDoubleNow,
      onBankrollDelta,
      canSplitActive,
      isFreeSplitNow,
      canSurrenderActive,
      canZapActive,
      canSwitchNow,
      unlockAchievement,
      notify,
    ]
  );

  // Auto-Split Aces / 8s QoL
  useEffect(() => {
    if (phase !== 'PLAYING' || !activeHand || !canSplitActive) return;
    const r = activeHand.cards[0]?.rank;
    if ((r === 14 && qol.autoSplitAces) || (r === 8 && qol.autoSplitEights)) {
      const t = setTimeout(() => performPlayerAction('split', true), 260);
      return () => clearTimeout(t);
    }
  }, [phase, activeHand, canSplitActive, qol.autoSplitAces, qol.autoSplitEights, performPlayerAction]);

  // Auto-Play Bot & Auto-Rebet / Auto-Deal Loop
  useEffect(() => {
    if (autoPlayRemaining > 0) {
      if (phase === 'BETTING' || phase === 'SETTLED') {
        const delay = qol.dealSpeed === 'turbo' ? 350 : qol.dealSpeed === 'fast' ? 650 : 1050;
        const t = setTimeout(() => {
          const nextBet = computeNextProgressionBet({
            strategy: bettingStrategy,
            baseUnit: qol.currencyUnitSize,
            lastBet: lastBoxBets[0] ?? qol.currencyUnitSize,
            lastOutcome: lastRoundOutcome,
            winStreak: stats.currentStreak,
            lossStreak,
            trueCount: telemetry.trueCount,
            bankroll: isFounderUnlimited ? 100000 : bankroll,
            minBet: rules.minBet,
            maxBet: rules.maxBet,
          });
          const nextArr = Array.from({ length: boxCount }, () => nextBet);
          setBoxBets(nextArr);
          setAutoPlayRemaining((n) => Math.max(0, n - 1));
          handleDeal(nextArr);
        }, delay);
        return () => clearTimeout(t);
      }
      if (phase === 'INSURANCE') {
        const t = setTimeout(() => handleInsuranceChoice('decline'), 280);
        return () => clearTimeout(t);
      }
      if (phase === 'PLAYING' && strategyAdvice) {
        const delay = qol.dealSpeed === 'turbo' ? 220 : qol.dealSpeed === 'fast' ? 420 : 680;
        const t = setTimeout(() => performPlayerAction(strategyAdvice.optimal, true), delay);
        return () => clearTimeout(t);
      }
    } else if (phase === 'SETTLED' && qol.autoRebet && qol.autoDealAfterRebet) {
      const t = setTimeout(() => {
        handleDeal(lastBoxBets);
      }, qol.autoDealDelayMs);
      return () => clearTimeout(t);
    }
  }, [
    autoPlayRemaining,
    phase,
    strategyAdvice,
    bettingStrategy,
    qol,
    lastBoxBets,
    lastRoundOutcome,
    stats.currentStreak,
    lossStreak,
    telemetry.trueCount,
    isFounderUnlimited,
    bankroll,
    rules.minBet,
    rules.maxBet,
    boxCount,
    handleDeal,
    performPlayerAction,
  ]);

  // Keyboard Casino Hotkeys
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (activeDrawer) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const key = e.key.toLowerCase();

      if (qol.numberKeysSelectChip && key >= '1' && key <= '8') {
        const denom = CHIP_DENOMS[Number(key) - 1];
        if (denom) {
          setSelectedChip(denom.value);
          if (qol.chipClickTactile) soundEngine.play('click');
        }
        return;
      }

      if (phase === 'BETTING' || phase === 'SETTLED') {
        if ((key === ' ' && qol.spacebarSmartAction) || (key === 'enter' && qol.enterToDeal)) {
          e.preventDefault();
          handleDeal(phase === 'SETTLED' ? lastBoxBets : undefined);
        }
        return;
      }

      if (phase === 'INSURANCE') {
        if (key === 'i') handleInsuranceChoice('insure');
        else if (key === 'n' || key === 'escape') handleInsuranceChoice('decline');
        return;
      }

      if (phase === 'PLAYING') {
        const confirmBypass = Boolean(misclickWarning);
        if (key === 'h') performPlayerAction('hit', confirmBypass && misclickWarning?.action === 'hit');
        else if (key === 's') performPlayerAction('stand', confirmBypass && misclickWarning?.action === 'stand');
        else if (key === 'd' && canDoubleActive)
          performPlayerAction('double', confirmBypass && misclickWarning?.action === 'double');
        else if (key === 'p' && canSplitActive) performPlayerAction('split', true);
        else if (key === 'r' && canSurrenderActive)
          performPlayerAction('surrender', confirmBypass && misclickWarning?.action === 'surrender');
        else if (key === 'z' && canZapActive) performPlayerAction('zap', true);
        else if (key === 'w' && canSwitchNow) performPlayerAction('switch', true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    activeDrawer,
    qol,
    phase,
    lastBoxBets,
    handleDeal,
    misclickWarning,
    performPlayerAction,
    canDoubleActive,
    canSplitActive,
    canSurrenderActive,
    canZapActive,
    canSwitchNow,
  ]);

  // =========================================================================
  // BETTING RACK HELPERS & TOURNAMENT ENGINE
  // =========================================================================

  const addChipToBox = (boxIdx: number, amount: number) => {
    if (phase === 'SETTLED') {
      setPhase('BETTING');
      setDealerCards([]);
      setHands([]);
    } else if (phase !== 'BETTING') {
      return;
    }
    setBoxBets((prev) => {
      const next = [...prev];
      const currentTotal = next.reduce((a, b) => a + b, 0);
      const room = isFounderUnlimited ? rules.maxBet : Math.max(0, bankroll - currentTotal);
      const added = Math.min(amount, room, Math.max(0, rules.maxBet - (next[boxIdx] ?? 0)));
      if (added <= 0) return prev;
      next[boxIdx] = (next[boxIdx] ?? 0) + added;
      setBetUndoStack((u) => [...u, { boxIndex: boxIdx, amount: added }]);
      if (qol.chipClickTactile) soundEngine.play('chip');
      return next;
    });
  };

  const popLastChipOnBox = (boxIdx: number) => {
    if (phase !== 'BETTING' || !qol.rightClickUndoChip) return;
    setBetUndoStack((prev) => {
      const revIdx = [...prev].reverse().findIndex((u) => u.boxIndex === boxIdx);
      if (revIdx === -1) return prev;
      const realIdx = prev.length - 1 - revIdx;
      const item = prev[realIdx];
      setBoxBets((bets) =>
        bets.map((b, i) => (i === boxIdx ? Math.max(0, b - item.amount) : b))
      );
      soundEngine.play('click');
      return prev.filter((_, i) => i !== realIdx);
    });
  };

  const handleUndoChip = () => {
    if (phase !== 'BETTING' || betUndoStack.length === 0) return;
    const last = betUndoStack[betUndoStack.length - 1];
    setBetUndoStack((s) => s.slice(0, -1));
    setBoxBets((bets) =>
      bets.map((b, i) => (i === last.boxIndex ? Math.max(0, b - last.amount) : b))
    );
    soundEngine.play('click');
  };

  const handleClearBets = () => {
    if (phase !== 'BETTING' && phase !== 'SETTLED') return;
    setPhase('BETTING');
    setDealerCards([]);
    setHands([]);
    setBoxBets(Array.from({ length: boxCount }, () => 0));
    setBetUndoStack([]);
    soundEngine.play('click');
  };

  const handleAllInWager = () => {
    if (phase !== 'BETTING' && phase !== 'SETTLED') return;
    const cap = isFounderUnlimited
      ? rules.maxBet
      : Math.min(rules.maxBet, Math.floor(bankroll / boxCount));
    if (cap < rules.minBet) return;
    setPhase('BETTING');
    setDealerCards([]);
    setHands([]);
    setBoxBets(Array.from({ length: boxCount }, () => cap));
    soundEngine.play('allin');
    notify(`ALL-IN LOCKED: $${cap.toLocaleString()} per box!`);
  };

  const handleApplyStrategyBet = () => {
    const nextBet = computeNextProgressionBet({
      strategy: bettingStrategy,
      baseUnit: qol.currencyUnitSize,
      lastBet: lastBoxBets[0] ?? qol.currencyUnitSize,
      lastOutcome: lastRoundOutcome,
      winStreak: stats.currentStreak,
      lossStreak,
      trueCount: telemetry.trueCount,
      bankroll: isFounderUnlimited ? 100000 : bankroll,
      minBet: rules.minBet,
      maxBet: rules.maxBet,
    });
    setPhase('BETTING');
    setDealerCards([]);
    setHands([]);
    setBoxBets(Array.from({ length: boxCount }, () => nextBet));
    soundEngine.play('chip');
    notify(`${BETTING_STRATEGIES[bettingStrategy].name} applied: $${nextBet.toLocaleString()}/box`);
  };

  const handleTipDealer = () => {
    const tip = 25;
    if (!isFounderUnlimited && bankroll < tip) return;
    onBankrollDelta(-tip, 15);
    setDealerKarma((k) => Math.min(100, k + 12));
    setStats((prev) => {
      const next = { ...prev, dealerTipsTotal: prev.dealerTipsTotal + tip };
      saveBlackjackStats(next);
      return next;
    });
    setDealerQuote(DEALER_PERSONAS[qol.dealerPersona].tipQuote);
    soundEngine.play('claim');
    unlockAchievement('tip_dealer');
  };

  const handleClaimCashback = () => {
    if (stats.rebateAccrued < 10) return;
    const amt = stats.rebateAccrued;
    onBankrollDelta(amt, 25);
    setStats((prev) => {
      const next = { ...prev, rebateAccrued: 0 };
      saveBlackjackStats(next);
      return next;
    });
    soundEngine.play('claim');
    unlockAchievement('comp_redeem');
    notify(`💰 Claimed $${amt.toLocaleString()} VIP Cashback Rebate!`);
  };

  const handlePopoutWindow = () => {
    const win = openBlackjackPopoutWindow(isFounderUnlimited);
    if (win) {
      unlockAchievement('popout_window');
      notify('Opened synced APEX // BLACKJACK 21 standalone window ↗');
    } else {
      notify('Popup blocked by browser — allow popups for localhost:3001 to pop out!');
    }
  };

  const handleStartTournament = () => {
    setTournament({
      active: true,
      round: 1,
      maxRounds: 5,
      eliminationRounds: [3, 4],
      buttonIndex: 0,
      prizePool: 15000,
      secretBetArmed: false,
      statusMessage: 'Round 1 open — place your bracket wager!',
      players: [
        { id: 'hero', name: playerName || 'High Roller', isHero: true, chips: 2500, eliminated: false, secretBetUsed: false, lastBet: 0, lastDelta: 0 },
        { id: 't1', name: 'Elena V.', isHero: false, chips: 2500, eliminated: false, secretBetUsed: false, lastBet: 0, lastDelta: 0 },
        { id: 't2', name: 'Marcus K.', isHero: false, chips: 2500, eliminated: false, secretBetUsed: false, lastBet: 0, lastDelta: 0 },
        { id: 't3', name: 'Viktor R.', isHero: false, chips: 2500, eliminated: false, secretBetUsed: false, lastBet: 0, lastDelta: 0 },
        { id: 't4', name: 'Kenji T.', isHero: false, chips: 2500, eliminated: false, secretBetUsed: false, lastBet: 0, lastDelta: 0 },
        { id: 't5', name: 'Aria M.', isHero: false, chips: 2500, eliminated: false, secretBetUsed: false, lastBet: 0, lastDelta: 0 },
      ],
    });
    soundEngine.play('fanfare');
  };

  const handlePlayTournamentRound = (heroBet: number, useSecret: boolean) => {
    setTournament((prev) => {
      if (!prev.active || prev.round > prev.maxRounds) return prev;
      const updated = prev.players.map((p) => {
        if (p.eliminated) return p;
        const bet = p.isHero
          ? Math.min(p.chips, heroBet)
          : Math.min(p.chips, Math.max(50, Math.round((p.chips * (0.14 + Math.random() * 0.25)) / 25) * 25));
        const roll = Math.random();
        let delta = 0;
        if (roll < 0.05) delta = Math.round(bet * 1.5);
        else if (roll < 0.49) delta = bet;
        else if (roll < 0.57) delta = 0;
        else delta = -bet;
        const nextChips = Math.max(0, p.chips + delta);
        return {
          ...p,
          chips: nextChips,
          eliminated: nextChips <= 0,
          secretBetUsed: p.isHero && useSecret ? true : p.secretBetUsed,
          lastBet: bet,
          lastDelta: delta,
        };
      });

      let status = `Round ${prev.round} settled${useSecret ? ' (Secret Bet revealed!)' : ''}.`;
      if (prev.eliminationRounds.includes(prev.round)) {
        const alive = updated.filter((p) => !p.eliminated).sort((a, b) => a.chips - b.chips);
        if (alive.length > 2) {
          const cutPlayer = alive[0];
          const cutIdx = updated.findIndex((p) => p.id === cutPlayer.id);
          if (cutIdx >= 0) {
            updated[cutIdx] = { ...updated[cutIdx], eliminated: true };
            status = `CUT ROUND ${prev.round}: ${cutPlayer.name} eliminated!`;
          }
        }
      }

      const nextRound = prev.round + 1;
      if (nextRound > prev.maxRounds) {
        const winner = [...updated].filter((p) => !p.eliminated).sort((a, b) => b.chips - a.chips)[0];
        if (winner?.isHero) {
          status = `🏆 CHAMPION! You won the $${prev.prizePool.toLocaleString()} Elimination Bracket!`;
          onBankrollDelta(prev.prizePool, 200);
          unlockAchievement('tourney_win');
          soundEngine.playBlackjackFanfare();
        } else {
          status = `Bracket finished — ${winner?.name ?? 'AI Pro'} took the trophy.`;
          soundEngine.play('win');
        }
      } else {
        soundEngine.play('chip');
      }

      return {
        ...prev,
        round: nextRound,
        players: updated,
        buttonIndex: (prev.buttonIndex + 1) % updated.length,
        statusMessage: status,
      };
    });
  };

  // Visual theme helpers
  const feltSpec = BLACKJACK_FELT_THEMES[qol.feltTheme] ?? BLACKJACK_FELT_THEMES.monte_carlo_emerald;
  const dealerSpec = DEALER_PERSONAS[qol.dealerPersona] ?? DEALER_PERSONAS.victoria;
  const variantSpec = BLACKJACK_VARIANTS[variantId];
  const dealerEval = evaluateHand(dealerCards);
  const totalCurrentBet = boxBets.slice(0, boxCount).reduce((a, b) => a + b, 0);
  const totalSideBetAction = Object.values(sideBetWagers).reduce((a, b) => a + (b ?? 0), 0);
  const accuracyPct =
    stats.totalDecisions > 0
      ? Math.round((stats.correctDecisions / stats.totalDecisions) * 100)
      : 100;
  const cardSize: 'sm' | 'md' | 'lg' =
    boxCount >= 4
      ? 'sm'
      : qol.cardScale === 'jumbo'
      ? 'lg'
      : qol.cardScale === 'compact'
      ? 'sm'
      : 'md';

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const wongSignal =
    telemetry.trueCount >= 4
      ? { label: 'MAX SPREAD', color: 'text-amber-200 bg-amber-400/20 border-amber-300/60' }
      : telemetry.trueCount >= 1.5
      ? { label: 'HOT SHOE +EV', color: 'text-emerald-200 bg-emerald-500/20 border-emerald-400/60' }
      : telemetry.trueCount <= -2
      ? { label: 'WONG OUT', color: 'text-rose-200 bg-rose-500/20 border-rose-400/50' }
      : { label: 'NEUTRAL', color: 'text-slate-300 bg-white/[0.06] border-white/15' };

  const drinkIcon =
    qol.drinkServiceAmbiance === 'espresso'
      ? '☕ Espresso'
      : qol.drinkServiceAmbiance === 'champagne'
      ? '🥂 Champagne'
      : qol.drinkServiceAmbiance === 'whiskey'
      ? '🥃 Single Malt'
      : qol.drinkServiceAmbiance === 'matcha'
      ? '🍵 Matcha'
      : null;

  const railGlowClass =
    qol.tableRailGlowIntensity === 'hyper'
      ? 'shadow-[0_0_54px_rgba(251,191,36,0.34),inset_0_0_24px_rgba(34,211,238,0.22)]'
      : qol.tableRailGlowIntensity === 'vivid'
      ? 'shadow-[0_0_32px_rgba(251,191,36,0.2),inset_0_0_14px_rgba(34,211,238,0.14)]'
      : 'shadow-[0_20px_50px_rgba(0,0,0,0.8)]';

  const leftWingContent = !qol.zenFocusMode && leftWingOpen && (
    <aside className="hidden lg:flex flex-col gap-2 w-[212px] shrink-0 self-stretch min-h-0 overflow-y-auto pr-0.5 z-20">
      {/* CARD COUNTING & SHOE TELEMETRY */}
      {(qol.showTrueCountHud || qol.showRunningCount) && (
        <div className="p-2.5 rounded-2xl bg-[#070b15]/88 border border-white/12 backdrop-blur-xl flex flex-col gap-2">
          <div className="flex items-center justify-between gap-1">
            <span className="font-mono text-[9.5px] font-extrabold tracking-[0.14em] text-cyan-300 uppercase">
              COUNT TELEMETRY
            </span>
            <select
              value={countingSystem}
              onChange={(e) => setCountingSystem(e.target.value as CountingSystemId)}
              className="bg-black/60 border border-white/15 rounded px-1.5 py-0.5 font-mono text-[9.5px] text-amber-200 outline-none cursor-pointer"
              aria-label="Card counting system"
            >
              {(Object.keys(COUNTING_SYSTEM_LABELS) as CountingSystemId[]).map((sys) => (
                <option key={sys} value={sys}>
                  {sys.toUpperCase()}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-1.5 font-mono">
            {qol.showTrueCountHud && (
              <div className="p-2 rounded-xl bg-white/[0.04] border border-white/10">
                <div className="text-[8.5px] text-slate-400">TRUE COUNT</div>
                <div
                  className={`text-base font-black leading-tight ${
                    telemetry.trueCount >= 2
                      ? 'text-emerald-300'
                      : telemetry.trueCount <= -2
                      ? 'text-rose-300'
                      : 'text-white'
                  }`}
                >
                  {telemetry.trueCount >= 0 ? `+${telemetry.trueCount}` : telemetry.trueCount}
                </div>
              </div>
            )}
            {qol.showRunningCount && (
              <div className="p-2 rounded-xl bg-white/[0.04] border border-white/10">
                <div className="text-[8.5px] text-slate-400">RUNNING</div>
                <div className="text-base font-black text-cyan-200 leading-tight">
                  {telemetry.runningCount >= 0 ? `+${telemetry.runningCount}` : telemetry.runningCount}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-1 font-mono text-[9.5px]">
            <span className={`px-1.5 py-0.5 rounded border font-black ${wongSignal.color}`}>
              {wongSignal.label}
            </span>
            <span className={telemetry.playerAdvantagePct >= 0 ? 'text-emerald-300 font-bold' : 'text-slate-400'}>
              Edge {telemetry.playerAdvantagePct >= 0 ? `+${telemetry.playerAdvantagePct}%` : `${telemetry.playerAdvantagePct}%`}
            </span>
          </div>

          {/* Shoe Penetration Bar + Yellow Cut Card Line */}
          <div className="flex flex-col gap-1">
            <div className="flex justify-between font-mono text-[9px] text-slate-400">
              <span>SHOE ({telemetry.decksRemaining}D left)</span>
              <span>{telemetry.penetrationPct}% dealt</span>
            </div>
            <div className="relative h-2 rounded-full bg-black/60 overflow-hidden border border-white/10">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-300"
                style={{ width: `${telemetry.penetrationPct}%` }}
              />
              {qol.showCutCardLine && (
                <div
                  title={`Cut card at ${rules.penetrationPct}%`}
                  className="absolute inset-y-0 w-0.5 bg-amber-300 shadow-[0_0_6px_#fbbf24]"
                  style={{ left: `${rules.penetrationPct}%` }}
                />
              )}
            </div>
          </div>

          {(qol.showTenRatioGauge || qol.showAceSurplusMeter) && (
            <div className="grid grid-cols-2 gap-1.5 font-mono text-[9.5px]">
              {qol.showTenRatioGauge && (
                <div className="px-2 py-1 rounded-lg bg-white/[0.03] border border-white/10 flex justify-between">
                  <span className="text-slate-400">10s</span>
                  <span className="text-amber-200 font-bold">{telemetry.tenRatioPct}%</span>
                </div>
              )}
              {qol.showAceSurplusMeter && (
                <div className="px-2 py-1 rounded-lg bg-white/[0.03] border border-white/10 flex justify-between">
                  <span className="text-slate-400">ACE</span>
                  <span className={telemetry.aceSurplus >= 0 ? 'text-emerald-300 font-bold' : 'text-rose-300 font-bold'}>
                    {telemetry.aceSurplus >= 0 ? `+${telemetry.aceSurplus}` : telemetry.aceSurplus}
                  </span>
                </div>
              )}
            </div>
          )}

          {qol.showBetSpreadAdvisor && (
            <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-white/10 font-mono text-[10px]">
              <span className="text-slate-400">
                Spread: <strong className="text-amber-300">{telemetry.recommendedUnits}u</strong>
              </span>
              {qol.showKellyBetChip && (phase === 'BETTING' || phase === 'SETTLED') && (
                <button
                  type="button"
                  onClick={() => {
                    const spreadAmt = Math.min(
                      rules.maxBet,
                      Math.max(rules.minBet, telemetry.recommendedUnits * qol.currencyUnitSize)
                    );
                    setPhase('BETTING');
                    setDealerCards([]);
                    setHands([]);
                    setBoxBets(Array.from({ length: boxCount }, () => spreadAmt));
                    soundEngine.play('chip');
                  }}
                  className="px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-300/50 text-amber-200 font-bold cursor-pointer hover:bg-amber-400/30"
                >
                  Apply ${telemetry.recommendedUnits * qol.currencyUnitSize}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* LIVE STRATEGY COACH & EXACT EV ADVISOR */}
      {qol.showCoachHints && (
        <div className="p-2.5 rounded-2xl bg-[#070b15]/88 border border-white/12 backdrop-blur-xl flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[9.5px] font-extrabold tracking-[0.14em] text-emerald-300 uppercase">
              GTO COACH &amp; EV
            </span>
            {qol.showCoachAccuracyMeter && (
              <span className="font-mono text-[9.5px] font-bold text-cyan-200">
                {accuracyPct}% Acc
              </span>
            )}
          </div>

          {strategyAdvice ? (
            <>
              <div className="p-2 rounded-xl bg-emerald-500/15 border border-emerald-400/50 flex items-center justify-between gap-2">
                <div>
                  <div className="text-[9px] font-mono text-emerald-300 uppercase">OPTIMAL MOVE</div>
                  <div className="text-sm font-black text-white uppercase tracking-wider">
                    {strategyAdvice.optimal}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => performPlayerAction(strategyAdvice.optimal, true)}
                  title="Execute mathematically optimal move"
                  className="px-2 py-1 rounded-lg bg-emerald-400 text-black font-mono text-[10px] font-black cursor-pointer hover:brightness-110"
                >
                  AUTO →
                </button>
              </div>

              {strategyAdvice.deviationApplied && (
                <div className="px-2 py-1 rounded-lg bg-amber-400/20 border border-amber-300/60 font-mono text-[9.5px] font-bold text-amber-200">
                  ⚡ {strategyAdvice.deviationApplied}
                </div>
              )}

              <p className="text-[10px] text-slate-300 leading-snug">{strategyAdvice.reason}</p>

              {(qol.showDealerBustPct || qol.showPlayerBustPct) && (
                <div className="grid grid-cols-2 gap-1.5 font-mono text-[9.5px]">
                  {qol.showDealerBustPct && (
                    <div className="p-1.5 rounded-lg bg-black/40 border border-white/10">
                      <div className="text-[8.5px] text-slate-400">DLR BUST</div>
                      <div className="text-emerald-300 font-bold">{strategyAdvice.dealerBustPct}%</div>
                    </div>
                  )}
                  {qol.showPlayerBustPct && (
                    <div className="p-1.5 rounded-lg bg-black/40 border border-white/10">
                      <div className="text-[8.5px] text-slate-400">HIT BUST</div>
                      <div
                        className={`font-bold ${
                          strategyAdvice.playerBustOnHitPct >= 55 ? 'text-rose-300' : 'text-cyan-200'
                        }`}
                      >
                        {strategyAdvice.playerBustOnHitPct}%
                      </div>
                    </div>
                  )}
                </div>
              )}

              {qol.showEvTooltip && (
                <div className="flex flex-col gap-1 pt-1 border-t border-white/10 font-mono text-[9.5px]">
                  {strategyAdvice.evList
                    .filter((e) => e.available)
                    .sort((a, b) => b.ev - a.ev)
                    .slice(0, 4)
                    .map((row) => (
                      <div key={row.action} className="flex justify-between">
                        <span className={row.action === strategyAdvice.optimal ? 'text-emerald-300 font-bold uppercase' : 'text-slate-400 uppercase'}>
                          {row.action}
                        </span>
                        <span className={row.ev >= 0 ? 'text-emerald-300 font-bold' : 'text-rose-300'}>
                          {row.ev >= 0 ? `+${(row.ev * 100).toFixed(1)}%` : `${(row.ev * 100).toFixed(1)}%`}
                        </span>
                      </div>
                    ))}
                </div>
              )}
            </>
          ) : (
            <div className="text-[10.5px] text-slate-400 leading-snug">
              Deal a hand to unlock live Illustrious 18 &amp; Fab 4 deviations, exact EV comparisons, and shoe-aware bust odds.
            </div>
          )}
        </div>
      )}

      {/* COMPACT LIVE DECK COMPOSITION BAR */}
      {qol.showDeckComposition && (
        <div className="p-2 rounded-2xl bg-[#070b15]/88 border border-white/12 backdrop-blur-xl">
          <div className="flex justify-between items-center mb-1.5 font-mono text-[9px] text-slate-400">
            <span>REMAINING RANKS</span>
            <button
              type="button"
              onClick={() => setActiveDrawer('lab')}
              className="text-cyan-300 hover:underline cursor-pointer"
            >
              Lab →
            </button>
          </div>
          <div className="grid grid-cols-[repeat(13,minmax(0,1fr))] gap-0.5 text-center font-mono text-[8px]">
            {ALL_RANKS.map((r) => (
              <div key={r} className="flex flex-col items-center bg-white/[0.03] rounded py-0.5">
                <span className="text-slate-400">{RANK_LABEL[r]}</span>
                <span className={r >= 10 || r === 14 ? 'text-amber-300 font-bold' : 'text-slate-200'}>
                  {telemetry.rankCounts[r] ?? 0}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </aside>
  );

  const rightWingContent = !qol.zenFocusMode && rightWingOpen && (
    <aside className="hidden lg:flex flex-col gap-2 w-[212px] shrink-0 self-stretch min-h-0 overflow-y-auto pl-0.5 z-20">
      {/* SESSION P&L + SPARKLINE */}
      <div className="p-2.5 rounded-2xl bg-[#070b15]/88 border border-white/12 backdrop-blur-xl flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[9.5px] font-extrabold tracking-[0.14em] text-amber-300 uppercase">
            SALON TELEMETRY
          </span>
          {stats.currentStreak >= 2 && (
            <span className="px-1.5 py-0.5 rounded bg-orange-500/20 border border-orange-400/50 font-mono text-[9px] font-black text-orange-200">
              🔥 {stats.currentStreak}×
            </span>
          )}
        </div>

        <div className="flex items-baseline justify-between font-mono">
          <span className="text-[10px] text-slate-400">SESSION P&amp;L</span>
          <span
            className={`text-sm font-black ${
              stats.totalNetProfit >= 0 ? 'text-emerald-300' : 'text-rose-300'
            }`}
          >
            {stats.totalNetProfit >= 0 ? '+' : '-'}${Math.abs(stats.totalNetProfit).toLocaleString()}
            {qol.showNetProfitInBB && (
              <span className="text-[9.5px] text-slate-400 ml-1">
                ({(stats.totalNetProfit / Math.max(1, qol.currencyUnitSize)).toFixed(1)}u)
              </span>
            )}
          </span>
        </div>

        {qol.showProfitSparkline && stats.bankrollHistory.length > 1 && (
          <div className="h-10 w-full bg-black/45 rounded-lg p-1 border border-white/10">
            {(() => {
              const pts = stats.bankrollHistory;
              const maxV = Math.max(...pts, 1);
              const minV = Math.min(...pts, -1);
              const span = Math.max(1, maxV - minV);
              const path = pts
                .map((v, i) => {
                  const x = (i / Math.max(1, pts.length - 1)) * 180;
                  const y = 32 - ((v - minV) / span) * 28;
                  return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
                })
                .join(' ');
              return (
                <svg viewBox="0 0 180 34" className="w-full h-full">
                  <path
                    d={path}
                    fill="none"
                    stroke={stats.totalNetProfit >= 0 ? '#34d399' : '#fb7185'}
                    strokeWidth={2}
                  />
                </svg>
              );
            })()}
          </div>
        )}

        <div className="grid grid-cols-3 gap-1 text-center font-mono text-[9.5px]">
          <div className="p-1 rounded-lg bg-white/[0.03] border border-white/10">
            <div className="text-slate-400">WINS</div>
            <div className="text-emerald-300 font-bold">{stats.handsWon}</div>
          </div>
          <div className="p-1 rounded-lg bg-white/[0.03] border border-white/10">
            <div className="text-slate-400">BJ 21</div>
            <div className="text-amber-300 font-bold">{stats.blackjacksHit}</div>
          </div>
          <div className="p-1 rounded-lg bg-white/[0.03] border border-white/10">
            <div className="text-slate-400">HANDS</div>
            <div className="text-white font-bold">{stats.handsPlayed}</div>
          </div>
        </div>
      </div>

      {/* BETTING PROGRESSION & AUTOPILOT */}
      <div className="p-2.5 rounded-2xl bg-[#070b15]/88 border border-white/12 backdrop-blur-xl flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[9.5px] font-extrabold tracking-[0.14em] text-cyan-300 uppercase">
            BET ENGINE &amp; BOT
          </span>
          <button
            type="button"
            onClick={handleApplyStrategyBet}
            className="text-[9.5px] font-mono text-amber-300 hover:underline cursor-pointer"
          >
            Apply →
          </button>
        </div>
        <select
          value={bettingStrategy}
          onChange={(e) => setBettingStrategy(e.target.value as BettingStrategyId)}
          className="w-full bg-black/55 border border-white/15 rounded-lg px-2 py-1 font-mono text-[10px] text-white outline-none cursor-pointer"
          aria-label="Betting progression strategy"
        >
          {(Object.keys(BETTING_STRATEGIES) as BettingStrategyId[]).map((sid) => (
            <option key={sid} value={sid}>
              {BETTING_STRATEGIES[sid].name}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setAutoPlayRemaining((n) => (n > 0 ? 0 : 10))}
            className={`flex-1 py-1.5 rounded-lg font-mono text-[10px] font-bold border cursor-pointer transition ${
              autoPlayRemaining > 0
                ? 'bg-rose-500/25 border-rose-400 text-rose-100'
                : 'bg-cyan-400/15 border-cyan-400/45 text-cyan-200 hover:bg-cyan-400/25'
            }`}
          >
            {autoPlayRemaining > 0 ? `Stop Auto (${autoPlayRemaining})` : 'Auto-Play 10H'}
          </button>
          <button
            type="button"
            onClick={() =>
              updateQoL({
                dealSpeed: qol.dealSpeed === 'turbo' ? 'normal' : 'turbo',
              })
            }
            className={`px-2 py-1.5 rounded-lg font-mono text-[10px] font-bold border cursor-pointer ${
              qol.dealSpeed === 'turbo'
                ? 'bg-amber-400/25 border-amber-300 text-amber-100'
                : 'bg-white/[0.04] border-white/10 text-slate-300'
            }`}
            title="Toggle Turbo Speed"
          >
            ⚡
          </button>
        </div>
      </div>

      {/* QUICK SIDE-BET DOCK */}
      <div className="p-2.5 rounded-2xl bg-[#070b15]/88 border border-white/12 backdrop-blur-xl flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[9.5px] font-extrabold tracking-[0.14em] text-amber-300 uppercase">
            SIDE BETS (${totalSideBetAction})
          </span>
          <button
            type="button"
            onClick={() => setActiveDrawer('sidebets')}
            className="text-[9.5px] font-mono text-cyan-300 hover:underline cursor-pointer"
          >
            All 12 →
          </button>
        </div>
        <div className="grid grid-cols-2 gap-1">
          {(['perfect_pairs', 'twenty_one_plus_3', 'buster_bj', 'progressive_jackpot'] as SideBetId[]).map(
            (id) => {
              const w = sideBetWagers[id] ?? 0;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() =>
                    setSideBetWagers((prev) => ({ ...prev, [id]: w > 0 ? 0 : 25 }))
                  }
                  className={`px-1.5 py-1 rounded-lg border font-mono text-[9.5px] font-bold cursor-pointer transition flex items-center justify-between gap-1 ${
                    w > 0
                      ? 'bg-amber-400/20 border-amber-300/60 text-amber-100'
                      : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  <span className="truncate">
                    {id === 'perfect_pairs' ? 'Pairs' : SIDE_BET_SPECS[id].shortName}
                  </span>
                  {w > 0 && <span className="text-amber-300 shrink-0">${w}</span>}
                </button>
              );
            }
          )}
        </div>
      </div>

      {/* DEALER TIP JAR, VIP CASHBACK & DRINK SERVICE */}
      <div className="p-2.5 rounded-2xl bg-[#070b15]/88 border border-white/12 backdrop-blur-xl flex flex-col gap-1.5">
        <div className="flex items-center justify-between font-mono text-[9.5px]">
          <span className="text-slate-400">KARMA {dealerKarma}%</span>
          <span className="text-amber-300 font-bold">{stats.compPoints} PTS</span>
        </div>
        <div className="h-1.5 rounded-full bg-black/60 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all"
            style={{ width: `${dealerKarma}%` }}
          />
        </div>
        <div className="grid grid-cols-2 gap-1.5 pt-0.5">
          <button
            type="button"
            onClick={handleTipDealer}
            className="py-1.5 px-2 rounded-lg bg-white/[0.05] hover:bg-amber-400/20 border border-white/12 hover:border-amber-300/50 text-[10px] font-mono font-bold text-amber-200 cursor-pointer flex items-center justify-center gap-1"
          >
            <HeartHandshake size={11} /> Tip $25
          </button>
          <button
            type="button"
            onClick={handleClaimCashback}
            disabled={stats.rebateAccrued < 10}
            className="py-1.5 px-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 disabled:opacity-40 border border-emerald-400/45 text-[10px] font-mono font-bold text-emerald-200 cursor-pointer flex items-center justify-center gap-1"
          >
            <Gift size={11} /> ${stats.rebateAccrued}
          </button>
        </div>
        {drinkIcon && (
          <div className="flex items-center justify-between text-[9.5px] font-mono text-slate-400 pt-1 border-t border-white/10">
            <span>{drinkIcon}</span>
            <button
              type="button"
              onClick={() => setActiveDrawer('qol')}
              className="text-cyan-300/80 hover:underline cursor-pointer"
            >
              Change
            </button>
          </div>
        )}
      </div>
    </aside>
  );

  return (
    <div
      className={`h-screen w-screen overflow-hidden flex flex-col bg-[#04070e] text-white select-none relative ${
        qol.fourColorBlackjackDeck ? 'deck-4color' : ''
      } ${qol.highContrastFelt ? 'pref-high-contrast' : ''} ${
        qol.colorblindPipBadges ? 'pref-colorblind-suits' : ''
      }`}
    >
      {/* Subtle Background Ambient Vignette */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at 50% 25%, rgba(16,185,129,0.12) 0%, rgba(14,165,233,0.06) 45%, #04070e 85%)',
        }}
      />

      {/* TOP COMMAND HEADER */}
      <header
        className={`relative z-30 shrink-0 ${
          qol.compactTopBar ? 'h-10' : 'h-12'
        } px-3 flex items-center justify-between gap-2 bg-[#060a14]/92 border-b border-white/10 backdrop-blur-2xl`}
      >
        {/* Left: Return Portal + Pop-Out Window + Variant Picker */}
        <div className="flex items-center gap-1.5 min-w-0">
          {!isPopout && (
            <button
              type="button"
              onClick={() => {
                if (qol.confirmLeaveMidHand && phase === 'PLAYING') {
                  notify('Hand in progress — finish your play or disable Mid-Hand Guard in QoL.');
                  return;
                }
                onReturnToHoldem(qol.portalTransition);
              }}
              title="Warp back to APEX ROYALE Hold'em Arena"
              className="h-8 px-2.5 rounded-xl bg-white/[0.06] hover:bg-cyan-400/20 border border-white/15 hover:border-cyan-300/60 text-xs font-bold text-cyan-200 flex items-center gap-1.5 cursor-pointer transition shrink-0"
            >
              <ArrowLeft size={13} />
              <span className="hidden sm:inline">Hold&apos;em</span>
            </button>
          )}

          {!isPopout && (
            <button
              type="button"
              onClick={handlePopoutWindow}
              title="Launch APEX // BLACKJACK 21 in its own synced browser window"
              className="h-8 px-2 rounded-xl bg-amber-400/12 hover:bg-amber-400/25 border border-amber-300/45 text-amber-200 text-[11px] font-mono font-bold flex items-center gap-1 cursor-pointer transition shrink-0"
            >
              <ExternalLink size={12} />
              <span className="hidden xl:inline">Pop Out</span>
            </button>
          )}

          <div className="hidden md:flex items-center gap-1.5 px-2.5 h-8 rounded-xl bg-gradient-to-r from-emerald-500/18 to-amber-400/15 border border-amber-300/40 shrink-0">
            <Crown size={13} className="text-amber-300" />
            <span className="font-mono text-[11px] font-black tracking-[0.14em] text-amber-200">
              APEX // 21
            </span>
          </div>

          <button
            type="button"
            onClick={() => setActiveDrawer('variants')}
            className="h-8 px-2.5 rounded-xl bg-white/[0.05] hover:bg-white/12 border border-white/12 hover:border-emerald-400/50 flex items-center gap-1.5 text-xs font-bold text-white cursor-pointer transition min-w-0"
            title="Switch between 14 Blackjack Variants & Custom Rules Studio"
          >
            <Layers size={13} className="text-emerald-300 shrink-0" />
            <span className="truncate max-w-[130px]">{variantSpec.shortName}</span>
            {qol.showHouseEdgeBadge && (
              <span className="hidden xl:inline px-1.5 py-0.5 rounded bg-emerald-500/20 font-mono text-[9.5px] text-emerald-300 shrink-0">
                {houseEdgePct}%
              </span>
            )}
          </button>
        </div>

        {/* Center/Right: Feature Drawers, 300 Codex, Bankroll & Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setActiveDrawer('sidebets')}
            className="h-8 px-2.5 rounded-xl bg-white/[0.05] hover:bg-amber-400/18 border border-white/12 hover:border-amber-300/50 text-[11px] font-bold text-slate-200 hover:text-amber-100 flex items-center gap-1.5 cursor-pointer transition"
            title="12 Side Bets Arena"
          >
            <Dices size={13} className="text-amber-300" />
            <span className="hidden lg:inline">Side Bets</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveDrawer('lab')}
            className="h-8 px-2.5 rounded-xl bg-white/[0.05] hover:bg-cyan-400/18 border border-white/12 hover:border-cyan-300/50 text-[11px] font-bold text-slate-200 hover:text-cyan-100 flex items-center gap-1.5 cursor-pointer transition"
            title="Basic Strategy Matrix, 6-System Counting Drill, 10K Simulator & Provably Fair"
          >
            <Cpu size={13} className="text-cyan-300" />
            <span className="hidden lg:inline">Quant Lab</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveDrawer('tournament')}
            className={`h-8 px-2.5 rounded-xl border text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition ${
              tournament.active
                ? 'bg-rose-500/20 border-rose-400/60 text-rose-200'
                : 'bg-white/[0.05] hover:bg-rose-500/15 border-white/12 text-slate-200'
            }`}
            title="6-Player Elimination Blackjack Tournament"
          >
            <Swords size={13} className="text-rose-400" />
            <span className="hidden xl:inline">Bracket</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveDrawer('history')}
            className="h-8 px-2 rounded-xl bg-white/[0.05] hover:bg-white/12 border border-white/12 text-[11px] font-bold text-slate-200 flex items-center gap-1 cursor-pointer transition"
            title="Hand History, Analytics & 24 Achievements"
          >
            <BarChart3 size={13} className="text-emerald-300" />
            <span className="hidden 2xl:inline">Stats</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveDrawer('codex')}
            className="h-8 px-2.5 rounded-xl bg-gradient-to-r from-amber-400/20 to-cyan-400/20 border border-amber-300/55 text-amber-100 text-[11px] font-mono font-black flex items-center gap-1 cursor-pointer hover:brightness-115 transition shadow-[0_0_16px_rgba(251,191,36,0.2)]"
            title="Browse & toggle all 200 Blackjack Features + 100 QoL Upgrades (Wave 1 + Wave 2)"
          >
            <BookOpen size={12} className="text-amber-300" />
            <span>300 Codex</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveDrawer('qol')}
            className="h-8 w-8 rounded-xl bg-white/[0.05] hover:bg-cyan-400/20 border border-white/12 hover:border-cyan-300/50 text-cyan-200 flex items-center justify-center cursor-pointer transition"
            title="100 QoL Settings & Visual Customization"
          >
            <Sliders size={13} />
          </button>

          <button
            type="button"
            onClick={() => updateQoL({ zenFocusMode: !qol.zenFocusMode })}
            className={`h-8 w-8 rounded-xl border flex items-center justify-center cursor-pointer transition ${
              qol.zenFocusMode
                ? 'bg-cyan-400/20 border-cyan-300 text-cyan-200'
                : 'bg-white/[0.05] border-white/12 text-slate-300 hover:text-white'
            }`}
            title="Toggle Zen Focus Mode"
          >
            {qol.zenFocusMode ? <EyeOff size={13} /> : <Eye size={13} />}
          </button>

          <button
            type="button"
            onClick={() => onPreviewPortal(qol.portalTransition)}
            className="hidden xl:flex h-8 w-8 rounded-xl bg-white/[0.05] hover:bg-amber-400/20 border border-white/12 text-amber-300 items-center justify-center cursor-pointer transition"
            title="Replay COOL AF Portal Warp Animation"
          >
            <Wand2 size={13} />
          </button>

          {qol.sessionTimerVisible && (
            <span className="hidden 2xl:inline-flex items-center gap-1 px-2 h-8 rounded-xl bg-white/[0.04] border border-white/10 font-mono text-[10px] text-slate-300">
              <Clock size={11} className="text-cyan-300" />
              {formatTimer(sessionSeconds)}
            </span>
          )}

          {/* Live Bankroll / Founder ∞ Pill */}
          <button
            type="button"
            onClick={() => {
              if (!isFounderUnlimited && bankroll < 1000) {
                onTopUpBankroll();
                notify('Vault Reloaded: +$10,000 Salon Chips!');
              } else {
                setActiveDrawer('history');
              }
            }}
            className={`h-8 px-2.5 rounded-xl font-mono text-xs font-black flex items-center gap-1.5 border cursor-pointer transition ${
              isFounderUnlimited
                ? 'bg-gradient-to-r from-amber-400/25 to-cyan-400/20 border-amber-300/75 text-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.28)]'
                : 'bg-black/55 border-amber-400/45 text-amber-200'
            }`}
            title={
              isFounderUnlimited
                ? 'Founder Unlimited Vault Active'
                : 'Live Salon Bankroll (Click to reload when low)'
            }
          >
            {isFounderUnlimited ? <Crown size={12} className="text-amber-300" /> : <Coins size={12} className="text-amber-300" />}
            <span>
              {qol.privacyHideBankroll
                ? '•••••'
                : isFounderUnlimited
                ? '∞ VIP'
                : `$${bankroll.toLocaleString()}`}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="h-8 w-8 rounded-xl bg-white/[0.05] hover:bg-white/12 border border-white/12 text-slate-200 flex items-center justify-center cursor-pointer"
            title={prefs.muted ? 'Unmute Audio' : 'Mute Audio'}
          >
            {prefs.muted ? <VolumeX size={13} className="text-rose-300" /> : <Volume2 size={13} className="text-cyan-300" />}
          </button>

          <button
            type="button"
            onClick={() => {
              if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
              else document.exitFullscreen?.().catch(() => {});
            }}
            className="hidden sm:flex h-8 w-8 rounded-xl bg-white/[0.05] hover:bg-white/12 border border-white/12 text-slate-200 items-center justify-center cursor-pointer"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
          </button>
        </div>
      </header>

      {/* MAIN 3-ZONE BROADCAST CASINO STAGE */}
      <main className="relative z-10 flex-1 min-h-0 flex items-stretch gap-2.5 px-3 py-2 overflow-hidden">
        {qol.leftHandedLayout ? rightWingContent : leftWingContent}

        {/* CENTER WIDESCREEN SEMI-CIRCULAR BLACKJACK TABLE */}
        <section
          className="relative flex-1 min-w-0 flex flex-col items-center justify-center"
          style={{ perspective: '1600px' }}
        >
          {/* Collapse Left / Right Wing Micro-Handles */}
          {!qol.zenFocusMode && (
            <>
              <button
                type="button"
                onClick={() => setLeftWingOpen((v) => !v)}
                className="hidden lg:flex absolute left-0 top-3 z-30 w-5 h-7 rounded-r-md bg-[#0a101e] border border-l-0 border-cyan-400/35 text-slate-300 hover:text-cyan-200 items-center justify-center cursor-pointer"
                title="Toggle Left Telemetry Wing"
              >
                {leftWingOpen ? <ChevronLeft size={11} /> : <ChevronRight size={11} />}
              </button>
              <button
                type="button"
                onClick={() => setRightWingOpen((v) => !v)}
                className="hidden lg:flex absolute right-0 top-3 z-30 w-5 h-7 rounded-l-md bg-[#0a101e] border border-r-0 border-cyan-400/35 text-slate-300 hover:text-cyan-200 items-center justify-center cursor-pointer"
                title="Toggle Right Telemetry Wing"
              >
                {rightWingOpen ? <ChevronRight size={11} /> : <ChevronLeft size={11} />}
              </button>
            </>
          )}

          {/* LUXURY SEMI-CIRCULAR LEATHER RAIL + EMERALD/CYBER FELT */}
          <div
            className={`relative w-full h-full max-w-[1060px] rounded-[46px] rounded-b-[190px] p-3.5 transition-transform duration-500 ${railGlowClass}`}
            style={{
              background: feltSpec.railBg,
              border: `2px solid ${feltSpec.borderAccent}`,
              transform:
                qol.cameraAngle === 'immersive'
                  ? 'rotateX(12deg) scale(0.985)'
                  : qol.cameraAngle === 'broadcast'
                  ? 'rotateX(6deg) scale(0.992)'
                  : 'none',
              transformStyle: 'preserve-3d',
            }}
          >
            {/* Inner Recessed Brass / LED Felt Bowl */}
            <div
              className="relative w-full h-full rounded-[36px] rounded-b-[176px] border-2 overflow-hidden flex flex-col justify-between px-6 py-4"
              style={{
                background: feltSpec.feltBg,
                borderColor: feltSpec.borderAccent,
                boxShadow: 'inset 0 24px 64px rgba(0,0,0,0.55), inset 0 -18px 40px rgba(0,0,0,0.45)',
              }}
            >
              {/* Overhead Spotlight + Embossed Watermark */}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'radial-gradient(ellipse at 50% 28%, rgba(255,255,255,0.08) 0%, transparent 62%)',
                }}
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none select-none opacity-[0.09]">
                <span className="font-mono text-4xl sm:text-5xl font-black tracking-[0.26em] text-amber-200">
                  APEX // 21
                </span>
                <span className="font-mono text-[11px] tracking-[0.34em] text-white mt-1">
                  {variantSpec.name.toUpperCase()}
                </span>
              </div>

              {/* Celebratory Gold Particle Burst Overlay */}
              <AnimatePresence>
                {qol.showWinParticles && winBurstSeq > 0 && (
                  <motion.div
                    key={winBurstSeq}
                    initial={{ opacity: 1 }}
                    animate={{ opacity: 0 }}
                    transition={{ duration: 1.4 }}
                    className="absolute inset-0 pointer-events-none z-40 flex items-center justify-center"
                  >
                    {Array.from({ length: 18 }).map((_, i) => {
                      const ang = (i / 18) * Math.PI * 2;
                      return (
                        <motion.div
                          key={i}
                          initial={{ x: 0, y: 0, scale: 0.4, opacity: 1 }}
                          animate={{
                            x: Math.cos(ang) * (160 + (i % 3) * 60),
                            y: Math.sin(ang) * (120 + (i % 2) * 50),
                            scale: 0,
                            opacity: 0,
                          }}
                          transition={{ duration: 1.05, ease: 'easeOut' }}
                          className="absolute w-2.5 h-2.5 rounded-full"
                          style={{
                            backgroundColor: i % 2 === 0 ? '#fbbf24' : '#34d399',
                            boxShadow: '0 0 12px #fbbf24',
                          }}
                        />
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* UPPER-LEFT ACRYLIC DISCARD TRAY + BURN INDICATOR */}
              {qol.showDiscardTray && (
                <div className="absolute top-3.5 left-5 z-20 flex items-center gap-2">
                  <div className="w-10 h-14 rounded-lg bg-black/45 border border-white/20 flex flex-col justify-end p-1 overflow-hidden shadow-inner">
                    <div
                      className="w-full rounded-sm bg-gradient-to-t from-rose-600 via-amber-400 to-cyan-300 transition-all duration-300"
                      style={{ height: `${Math.max(8, telemetry.penetrationPct)}%` }}
                    />
                  </div>
                  <div className="font-mono text-[9px] text-slate-300/90 leading-tight">
                    <div className="font-bold text-white/90">DISCARD</div>
                    <div>{totalShoeCards - remainingCount} dealt</div>
                    {qol.showCardBurnIndicator && burnCard && (
                      <div className="text-amber-300/90">Burn: 1</div>
                    )}
                  </div>
                </div>
              )}

              {/* UPPER-RIGHT 8-DECK ACRYLIC SHOE + PROVABLY FAIR BADGE */}
              {qol.showShoeMeter && (
                <div className="absolute top-3.5 right-5 z-20 flex items-center gap-2">
                  <div className="font-mono text-[9px] text-right text-slate-300/90 leading-tight">
                    <div className="font-bold text-cyan-200">
                      {rules.decks}D {rules.csmMode ? 'CSM' : 'SHOE'}
                    </div>
                    <div>{remainingCount} cards</div>
                    {qol.provablyFairBadgeVisible && (
                      <button
                        type="button"
                        onClick={() => setActiveDrawer('lab')}
                        className="text-emerald-300 hover:underline cursor-pointer inline-flex items-center gap-0.5"
                      >
                        <Shield size={8} /> Verified
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => reshuffleShoe(rules)}
                    title="Click Shoe to reshuffle fresh provably fair deck"
                    className="w-12 h-14 rounded-lg bg-gradient-to-br from-slate-900/90 to-black/90 border border-cyan-400/45 flex flex-col justify-end p-1 overflow-hidden cursor-pointer hover:border-amber-300 transition shadow-lg"
                  >
                    <div
                      className="w-full rounded-sm bg-gradient-to-t from-cyan-500 to-amber-300 transition-all duration-300"
                      style={{
                        height: `${Math.max(10, Math.round((remainingCount / Math.max(1, totalShoeCards)) * 100))}%`,
                      }}
                    />
                  </button>
                </div>
              )}

              {/* TOP-CENTER DEALER STAGE */}
              <div className="relative z-20 flex flex-col items-center gap-2 pt-0.5">
                {/* Dealer Medallion + Live Speech Pill + Jackpot Ticker */}
                <div className="flex items-center gap-2.5 flex-wrap justify-center">
                  <button
                    type="button"
                    onClick={() => setActiveDrawer('qol')}
                    className="flex items-center gap-2 px-3 py-1 rounded-full bg-black/55 border border-white/15 hover:border-amber-300/50 cursor-pointer transition"
                    title="Click to switch among 8 Dealer Personas"
                  >
                    <CyberAvatar avatar={dealerSpec.avatar} size="xs" />
                    <div className="text-left">
                      <div className="text-[11px] font-extrabold text-white leading-none">
                        {dealerSpec.name}
                      </div>
                      <div className="text-[9px] font-mono text-amber-300/90 leading-tight">
                        {dealerSpec.venue}
                      </div>
                    </div>
                  </button>

                  {qol.showJackpotTicker && (
                    <button
                      type="button"
                      onClick={() => setActiveDrawer('sidebets')}
                      className="px-2.5 py-1 rounded-full bg-amber-400/15 border border-amber-300/50 font-mono text-[10px] font-black text-amber-200 cursor-pointer hover:bg-amber-400/25 flex items-center gap-1"
                    >
                      <Sparkles size={10} className="text-amber-300" />
                      <span>JACKPOT ${jackpotPool.toLocaleString()}</span>
                    </button>
                  )}

                  {dealerPeeking && (
                    <span className="px-2.5 py-1 rounded-full bg-cyan-400/25 border border-cyan-300 text-cyan-100 font-mono text-[10px] font-black animate-pulse">
                      👀 PEEKING HOLE CARD...
                    </span>
                  )}
                </div>

                {/* Lightning 21 Voltage Board */}
                {rules.lightningMultipliers && qol.showLightningBanner && (
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/20 border border-cyan-300/55 font-mono text-[10px]">
                    <Zap size={11} className="text-amber-300" />
                    <span className="text-cyan-200 font-bold">
                      {lightningCharge > 1 ? `CHARGED ${lightningCharge}× NEXT WIN!` : 'WIN TO CHARGE LIGHTNING:'}
                    </span>
                    {Object.entries(lightningBoard).map(([k, mult]) => (
                      <span key={k} className="px-1.5 py-0.2 rounded bg-black/50 text-amber-300 font-black">
                        {k}:{mult}×
                      </span>
                    ))}
                  </div>
                )}

                {/* Dealer Cards + Score Pill */}
                <div className="flex flex-col items-center gap-1.5 min-h-[118px] justify-center">
                  {dealerCards.length > 0 ? (
                    <>
                      <div className="flex items-center justify-center">
                        {dealerCards.map((c, idx) => (
                          <div
                            key={c.id}
                            className={idx > 0 ? '-ml-5' : ''}
                            style={{ zIndex: idx + 1 }}
                          >
                            <PlayingCard
                              card={c.hidden ? null : c}
                              size={cardSize}
                              dealFrom="shoe"
                              dealDelayMs={idx * 90}
                            />
                          </div>
                        ))}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-mono font-black border shadow ${
                            qol.largePrintScores ? 'text-xs' : 'text-[11px]'
                          } ${
                            dealerEval.isBust
                              ? 'bg-rose-500/30 border-rose-400 text-rose-100'
                              : dealerEval.isBlackjack
                              ? 'bg-amber-400/30 border-amber-300 text-amber-100'
                              : 'bg-black/70 border-white/25 text-white'
                          }`}
                        >
                          DEALER:{' '}
                          {dealerEval.isBust
                            ? `BUST (${dealerEval.total})`
                            : dealerEval.isBlackjack
                            ? 'BLACKJACK 21'
                            : dealerEval.isSoft
                            ? `Soft ${dealerEval.total}`
                            : dealerEval.total}
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="px-4 py-1.5 rounded-full bg-black/40 border border-white/12 text-xs text-slate-200/90 italic max-w-md text-center">
                      &ldquo;{dealerQuote}&rdquo;
                    </div>
                  )}
                </div>
              </div>

              {/* CURVED FELT RULE ARC + SIDE-BET / GRADE TOASTS */}
              <div className="relative z-10 flex flex-col items-center justify-center gap-1 my-auto">
                {qol.showTableArcText && (
                  <div
                    className="font-mono text-[10px] sm:text-[11px] font-black tracking-[0.28em] uppercase text-center"
                    style={{ color: feltSpec.arcText }}
                  >
                    BLACKJACK PAYS{' '}
                    {rules.blackjackPayout === 1.5
                      ? '3 TO 2'
                      : rules.blackjackPayout === 1.2
                      ? '6 TO 5'
                      : '1 TO 1'}{' '}
                    · DEALER {rules.dealerHitsSoft17 ? 'HITS' : 'STANDS ON ALL'} 17s ·{' '}
                    {rules.dealerPush22 ? 'DEALER 22 PUSHES' : 'INSURANCE PAYS 2 TO 1'}
                  </div>
                )}

                {/* Side-Bet Win Banners */}
                {sideBetBanner.length > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap justify-center">
                    {sideBetBanner.map((sb) => (
                      <span
                        key={sb.id}
                        className="px-2.5 py-0.5 rounded-full bg-amber-400/25 border border-amber-300 text-amber-100 font-mono text-[10.5px] font-black shadow-[0_0_16px_rgba(251,191,36,0.35)]"
                      >
                        ✦ {sb.name}: {sb.patternLabel} (+${(sb.payout - sb.wager).toLocaleString()})
                      </span>
                    ))}
                  </div>
                )}

                {/* Decision Grade Micro-Toast or Misclick Warning */}
                {misclickWarning ? (
                  <div className="px-3.5 py-1 rounded-full bg-rose-600/90 border border-rose-300 text-white font-mono text-[11px] font-bold shadow-lg">
                    ⚠️ {misclickWarning.message}
                  </div>
                ) : gradeToast ? (
                  <div
                    className={`px-3 py-0.5 rounded-full font-mono text-[10.5px] font-black border ${
                      gradeToast.good
                        ? 'bg-emerald-500/25 border-emerald-300 text-emerald-100'
                        : 'bg-amber-500/25 border-amber-300 text-amber-100'
                    }`}
                  >
                    {gradeToast.label}
                  </div>
                ) : roundBanner && phase === 'BETTING' ? (
                  <div className="px-3 py-0.5 rounded-full bg-black/55 border border-cyan-400/35 font-mono text-[10.5px] text-cyan-200">
                    {roundBanner}
                  </div>
                ) : null}
              </div>

              {/* FLANKING AI COMPANIONS (SYMMETRIC LEFT & RIGHT MINI-PODS CLEAR OF FELT ARC) */}
              {companions.length > 0 && (
                <div className="hidden xl:flex justify-between items-start pointer-events-none absolute inset-x-4 top-[23%] z-20">
                  <div className="flex flex-col gap-2 pointer-events-auto">
                    {companions
                      .filter((_, i) => i % 2 === 0)
                      .map((comp) => (
                      <div
                        key={comp.id}
                        className="w-36 p-2 rounded-xl bg-black/62 border border-white/15 backdrop-blur-md flex flex-col gap-1"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] font-bold text-white truncate">{comp.name}</span>
                          <span className="text-[8.5px] font-mono text-cyan-300">{comp.style}</span>
                        </div>
                        {comp.cards.length > 0 ? (
                          <div className="flex items-center justify-between font-mono text-[9.5px]">
                            <span className="text-slate-200">
                              {comp.cards.map(formatShoeCardShort).join(' ')} ({evaluateHand(comp.cards).total})
                            </span>
                            {comp.outcome !== 'pending' && (
                              <span className={comp.netDelta >= 0 ? 'text-emerald-300 font-bold' : 'text-rose-300'}>
                                {comp.outcome.toUpperCase()}
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="text-[9px] text-slate-400 truncate italic">{comp.lastQuip}</div>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setCompanions((prev) =>
                              prev.map((c) =>
                                c.id === comp.id
                                  ? { ...c, betBehindWager: c.betBehindWager > 0 ? 0 : 25 }
                                  : c
                              )
                            )
                          }
                          className={`py-0.5 rounded font-mono text-[9px] font-bold border cursor-pointer ${
                            comp.betBehindWager > 0
                              ? 'bg-amber-400/25 border-amber-300 text-amber-100'
                              : 'bg-white/[0.06] border-white/10 text-slate-300 hover:text-white'
                          }`}
                        >
                          {comp.betBehindWager > 0 ? 'Bet Behind: $25 ✓' : '+ Bet Behind $25'}
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-col gap-2 pointer-events-auto">
                    {companions
                      .filter((_, i) => i % 2 === 1)
                      .map((comp) => (
                      <div
                        key={comp.id}
                        className="w-36 p-2 rounded-xl bg-black/62 border border-white/15 backdrop-blur-md flex flex-col gap-1"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] font-bold text-white truncate">{comp.name}</span>
                          <span className="text-[8.5px] font-mono text-amber-300">{comp.style}</span>
                        </div>
                        {comp.cards.length > 0 ? (
                          <div className="flex items-center justify-between font-mono text-[9.5px]">
                            <span className="text-slate-200">
                              {comp.cards.map(formatShoeCardShort).join(' ')} ({evaluateHand(comp.cards).total})
                            </span>
                            {comp.outcome !== 'pending' && (
                              <span className={comp.netDelta >= 0 ? 'text-emerald-300 font-bold' : 'text-rose-300'}>
                                {comp.outcome.toUpperCase()}
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="text-[9px] text-slate-400 truncate italic">{comp.lastQuip}</div>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setCompanions((prev) =>
                              prev.map((c) =>
                                c.id === comp.id
                                  ? { ...c, betBehindWager: c.betBehindWager > 0 ? 0 : 25 }
                                  : c
                              )
                            )
                          }
                          className={`py-0.5 rounded font-mono text-[9px] font-bold border cursor-pointer ${
                            comp.betBehindWager > 0
                              ? 'bg-amber-400/25 border-amber-300 text-amber-100'
                              : 'bg-white/[0.06] border-white/10 text-slate-300 hover:text-white'
                          }`}
                        >
                          {comp.betBehindWager > 0 ? 'Bet Behind: $25 ✓' : '+ Bet Behind $25'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* BOTTOM PLAYER MULTI-HAND BOXES (1 TO 5 BOXES + SPLIT HANDS) */}
              <div className="relative z-20 flex items-end justify-center gap-3 sm:gap-5 pb-1">
                {hands.length > 0 ? (
                  <>
                    {hands.map((hand, idx) => {
                      const ev = evaluateHand(hand.cards, hand.isSplitHand);
                      const isActiveBox = phase === 'PLAYING' && idx === activeHandIdx;
                      const isDimmed =
                        phase === 'PLAYING' && qol.dimInactiveSplitBoxes && idx !== activeHandIdx;
                      return (
                        <React.Fragment key={hand.id}>
                          {canSwitchNow && idx === 1 && (
                            <button
                              type="button"
                              onClick={() => performPlayerAction('switch', true)}
                              className="self-center px-3 py-1.5 rounded-full bg-cyan-400/25 border-2 border-cyan-300 text-cyan-100 font-mono text-[11px] font-black shadow-[0_0_24px_rgba(34,211,238,0.5)] hover:scale-105 cursor-pointer transition"
                            >
                              ⇄ SWITCH [W]
                            </button>
                          )}
                          <div
                            className={`relative flex flex-col items-center gap-1.5 px-3 py-2 rounded-2xl transition-all ${
                              isActiveBox
                                ? `bg-cyan-400/12 border-2 border-cyan-300 ${
                                    qol.pulseActiveBoxLaser
                                      ? 'shadow-[0_0_32px_rgba(34,211,238,0.45)]'
                                      : ''
                                  }`
                                : 'bg-black/22 border border-white/10'
                            } ${isDimmed ? 'opacity-55 scale-95' : ''}`}
                          >
                            {/* Settlement Outcome Pill */}
                            {hand.outcome !== 'pending' && (
                              <div
                                className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] font-black border shadow-lg ${
                                  hand.outcome === 'blackjack' || hand.outcome === 'charlie'
                                    ? 'bg-amber-400 text-black border-yellow-200'
                                    : hand.outcome === 'win'
                                    ? 'bg-emerald-500 text-black border-emerald-200'
                                    : hand.outcome === 'push' || hand.outcome === 'push_22'
                                    ? 'bg-slate-600 text-white border-slate-300'
                                    : 'bg-rose-600/90 text-white border-rose-300'
                                }`}
                              >
                                {hand.resultBadge}{' '}
                                {hand.netProfit !== 0
                                  ? `${hand.netProfit > 0 ? '+' : '-'}$${Math.abs(hand.netProfit).toLocaleString()}`
                                  : ''}
                              </div>
                            )}

                            {/* Fanned Player Cards */}
                            <div className="flex items-center justify-center min-h-[112px]">
                              {hand.cards.map((c, cIdx) => (
                                <div
                                  key={c.id}
                                  className={cIdx > 0 ? '-ml-6' : ''}
                                  style={{ zIndex: cIdx + 1 }}
                                >
                                  <PlayingCard
                                    card={c}
                                    size={cardSize}
                                    highlighted={
                                      ev.isBlackjack ||
                                      (isActiveBox && qol.highlightSplitPairs && ev.isPair && canSplitActive)
                                    }
                                    dealFrom="shoe"
                                    dealDelayMs={cIdx * 80}
                                  />
                                </div>
                              ))}
                            </div>

                            {/* Score Pill + Chip Stack */}
                            <div className="flex items-center gap-2">
                              <span
                                className={`px-2.5 py-0.5 rounded-full font-mono font-black border ${
                                  qol.largePrintScores ? 'text-xs' : 'text-[11px]'
                                } ${
                                  ev.isBust
                                    ? 'bg-rose-600/80 border-rose-300 text-white'
                                    : ev.isBlackjack
                                    ? 'bg-amber-400/30 border-amber-300 text-amber-100'
                                    : ev.isSoft && qol.highlightSoftTotals
                                    ? 'bg-emerald-500/25 border-emerald-300 text-emerald-100'
                                    : 'bg-black/75 border-white/25 text-white'
                                }`}
                              >
                                {ev.isBust
                                  ? `BUST ${ev.total}`
                                  : ev.isBlackjack
                                  ? '21 BJ!'
                                  : ev.isSoft
                                  ? `Soft ${ev.total}`
                                  : ev.total}
                              </span>

                              <span className="px-2 py-0.5 rounded-full bg-black/65 border border-amber-400/45 font-mono text-[10.5px] font-bold text-amber-200">
                                ${hand.bet.toLocaleString()}
                                {hand.isFreeDouble || hand.isFreeSplit ? ' ★FREE' : ''}
                              </span>
                            </div>
                          </div>
                        </React.Fragment>
                      );
                    })}
                  </>
                ) : (
                  /* BETTING CIRCLES FOR 1 TO 5 BOXES */
                  Array.from({ length: boxCount }).map((_, idx) => {
                    const wager = boxBets[idx] ?? 0;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => addChipToBox(idx, selectedChip)}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          popLastChipOnBox(idx);
                        }}
                        title="Left-click to add chip · Right-click to undo last chip"
                        className={`group relative w-28 h-28 rounded-full border-2 border-dashed flex flex-col items-center justify-center gap-1 cursor-pointer transition-all hover:scale-105 ${
                          wager > 0
                            ? 'bg-amber-400/12 border-amber-300 shadow-[0_0_28px_rgba(251,191,36,0.28)]'
                            : 'bg-black/25 border-white/30 hover:border-cyan-300'
                        }`}
                      >
                        <span className="font-mono text-[9px] uppercase tracking-widest text-slate-300/80">
                          BOX {idx + 1}
                        </span>
                        {wager > 0 ? (
                          qol.showChipStacks3D ? (
                            <ChipStack amount={wager} size="sm" />
                          ) : (
                            <span className="font-mono text-sm font-black text-amber-200">
                              ${wager.toLocaleString()}
                            </span>
                          )
                        ) : (
                          <span className="font-mono text-[10px] text-cyan-200/80 font-bold">
                            + ${selectedChip}
                          </span>
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </section>

        {qol.leftHandedLayout ? leftWingContent : rightWingContent}
      </main>

      {/* BOTTOM BROADCAST ACTION COCKPIT */}
      <footer className="relative z-30 shrink-0 px-3 pb-2.5 pt-1 flex flex-col items-center gap-1">
        <div className="w-full max-w-[1140px] rounded-2xl bg-[#070b15]/95 border border-white/14 shadow-[0_-12px_40px_rgba(0,0,0,0.75)] px-3.5 py-2.5 flex items-center justify-between gap-3 flex-wrap">
          {phase === 'BETTING' || phase === 'SETTLED' ? (
            <>
              {/* Left: 8-Denomination Tactile Clay Chip Rack */}
              <div
                className="flex items-center gap-1.5 flex-wrap"
                onWheel={(e) => {
                  if (!qol.scrollWheelChipSizing) return;
                  const idx = CHIP_DENOMS.findIndex((c) => c.value === selectedChip);
                  const nextIdx =
                    e.deltaY < 0
                      ? Math.min(CHIP_DENOMS.length - 1, idx + 1)
                      : Math.max(0, idx - 1);
                  setSelectedChip(CHIP_DENOMS[nextIdx].value);
                }}
              >
                {CHIP_DENOMS.map((chip, idx) => {
                  const active = selectedChip === chip.value;
                  return (
                    <button
                      key={chip.value}
                      type="button"
                      onClick={() => {
                        setSelectedChip(chip.value);
                        if (qol.chipClickTactile) soundEngine.play('click');
                      }}
                      title={`Select ${chip.label} chip (Key ${idx + 1})`}
                      className={`w-10 h-10 rounded-full bg-gradient-to-br ${chip.bg} border-[3px] border-dashed ${chip.ring} ${chip.text} font-mono text-[10px] font-black flex items-center justify-center cursor-pointer transition-all shadow-md ${
                        active ? 'scale-115 ring-2 ring-cyan-300 shadow-[0_0_18px_rgba(34,211,238,0.65)]' : 'opacity-85 hover:opacity-100 hover:scale-105'
                      }`}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>

              {/* Center: Multi-Hand Box Selector + Quick Bet Actions */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <div className="flex items-center bg-black/50 border border-white/12 rounded-xl p-0.5">
                  {([1, 2, 3, 4, 5] as const).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => handleChangeBoxCount(n)}
                      className={`px-2 py-1 rounded-lg font-mono text-[10.5px] font-black cursor-pointer transition ${
                        boxCount === n
                          ? 'bg-cyan-400/25 text-cyan-100'
                          : 'text-slate-400 hover:text-white'
                      }`}
                      title={`Play ${n} simultaneous Blackjack hand${n > 1 ? 's' : ''}`}
                    >
                      {n}H
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleUndoChip}
                  disabled={betUndoStack.length === 0}
                  className="h-9 px-2.5 rounded-xl bg-white/[0.06] hover:bg-white/12 disabled:opacity-35 border border-white/12 text-xs font-bold text-slate-200 cursor-pointer flex items-center gap-1"
                  title="Undo last chip"
                >
                  <Undo2 size={13} />
                </button>

                <button
                  type="button"
                  onClick={handleClearBets}
                  className="h-9 px-2.5 rounded-xl bg-white/[0.06] hover:bg-rose-500/20 border border-white/12 text-xs font-bold text-slate-200 cursor-pointer"
                >
                  Clear
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPhase('BETTING');
                    setDealerCards([]);
                    setHands([]);
                    setBoxBets(lastBoxBets.slice(0, boxCount));
                    soundEngine.play('chip');
                  }}
                  className="h-9 px-2.5 rounded-xl bg-white/[0.06] hover:bg-cyan-400/20 border border-white/12 text-xs font-bold text-cyan-200 cursor-pointer"
                >
                  Rebet
                </button>

                {qol.quickBetMultiplier2x && (
                  <button
                    type="button"
                    onClick={() => {
                      const doubled = (phase === 'SETTLED' ? lastBoxBets : boxBets)
                        .slice(0, boxCount)
                        .map((b) => Math.min(rules.maxBet, Math.max(rules.minBet, b * 2)));
                      setPhase('BETTING');
                      setDealerCards([]);
                      setHands([]);
                      setBoxBets(doubled);
                      soundEngine.play('chip');
                    }}
                    className="h-9 px-2.5 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-300/45 text-xs font-mono font-black text-amber-200 cursor-pointer"
                  >
                    2×
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleAllInWager}
                  className="h-9 px-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/28 border border-rose-400/45 text-xs font-mono font-black text-rose-200 cursor-pointer"
                >
                  MAX
                </button>
              </div>

              {/* Right: Massive Primary DEAL / REBET & DEAL CTA */}
              <button
                type="button"
                onClick={() => handleDeal(phase === 'SETTLED' ? lastBoxBets : undefined)}
                className="h-10 px-6 rounded-xl bg-gradient-to-r from-emerald-400 via-cyan-400 to-amber-300 text-[#050812] font-black text-xs tracking-[0.16em] uppercase shadow-[0_0_28px_rgba(52,211,153,0.45)] hover:brightness-110 active:scale-97 cursor-pointer transition flex items-center gap-2 shrink-0"
              >
                <Play size={14} fill="currentColor" />
                <span>
                  {phase === 'SETTLED'
                    ? `REBET & DEAL ($${lastBoxBets.slice(0, boxCount).reduce((a, b) => a + b, 0).toLocaleString()})`
                    : `DEAL ($${totalCurrentBet.toLocaleString()})`}
                </span>
                {qol.showHotkeys && (
                  <span className="px-1.5 py-0.5 rounded bg-black/20 font-mono text-[9.5px]">
                    SPACE
                  </span>
                )}
              </button>
            </>
          ) : phase === 'INSURANCE' ? (
            <div className="w-full flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2.5">
                <Shield size={18} className="text-amber-300" />
                <div>
                  <div className="text-xs font-black text-white">
                    DEALER SHOWS ACE — INSURANCE AVAILABLE (PAYS 2:1)
                  </div>
                  <div className="text-[11px] font-mono text-slate-400">
                    Coach Note: Insurance is +EV only when True Count ≥ +3 (Current TC:{' '}
                    {telemetry.trueCount >= 0 ? `+${telemetry.trueCount}` : telemetry.trueCount})
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {hands[0] && evaluateHand(hands[0].cards).isBlackjack && (
                  <button
                    type="button"
                    onClick={() => handleInsuranceChoice('even_money')}
                    className="h-10 px-4 rounded-xl bg-amber-400 text-black font-black text-xs cursor-pointer"
                  >
                    EVEN MONEY (1:1)
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleInsuranceChoice('insure')}
                  className="h-10 px-4 rounded-xl bg-cyan-400/20 border border-cyan-300 text-cyan-100 font-black text-xs cursor-pointer"
                >
                  INSURE [I]
                </button>
                <button
                  type="button"
                  onClick={() => handleInsuranceChoice('decline')}
                  className="h-10 px-5 rounded-xl bg-emerald-500 text-black font-black text-xs cursor-pointer"
                >
                  NO INSURANCE [N]
                </button>
              </div>
            </div>
          ) : (
            /* PLAYING PHASE ACTION DECK */
            <div className="w-full flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 flex-1 min-w-0 flex-wrap">
                {(
                  [
                    {
                      id: 'hit' as BlackjackAction,
                      label: 'HIT',
                      key: 'H',
                      enabled: true,
                      cls: 'bg-emerald-500/22 border-emerald-400/70 text-emerald-100 hover:bg-emerald-500/35',
                    },
                    {
                      id: 'stand' as BlackjackAction,
                      label: 'STAND',
                      key: 'S',
                      enabled: true,
                      cls: 'bg-rose-500/22 border-rose-400/70 text-rose-100 hover:bg-rose-500/35',
                    },
                    {
                      id: 'double' as BlackjackAction,
                      label: isFreeDoubleNow ? 'FREE DOUBLE' : 'DOUBLE 2×',
                      key: 'D',
                      enabled: canDoubleActive,
                      cls: 'bg-amber-400/22 border-amber-300/75 text-amber-100 hover:bg-amber-400/35',
                    },
                    {
                      id: 'split' as BlackjackAction,
                      label: isFreeSplitNow ? 'FREE SPLIT' : 'SPLIT',
                      key: 'P',
                      enabled: canSplitActive,
                      cls: 'bg-cyan-400/22 border-cyan-300/75 text-cyan-100 hover:bg-cyan-400/35',
                    },
                    {
                      id: 'surrender' as BlackjackAction,
                      label: 'SURRENDER',
                      key: 'R',
                      enabled: canSurrenderActive,
                      cls: 'bg-violet-500/20 border-violet-400/60 text-violet-100 hover:bg-violet-500/35',
                    },
                  ] as const
                ).map((btn) => {
                  const isCoachBest =
                    qol.showCoachHints &&
                    qol.coachGlowOnButton &&
                    strategyAdvice?.optimal === btn.id;
                  return (
                    <button
                      key={btn.id}
                      type="button"
                      disabled={!btn.enabled || phase !== 'PLAYING'}
                      onClick={() =>
                        performPlayerAction(
                          btn.id,
                          misclickWarning?.action === btn.id
                        )
                      }
                      className={`flex-1 min-w-[104px] h-11 px-3 rounded-xl border font-black text-xs tracking-wider uppercase cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed transition flex items-center justify-center gap-1.5 ${
                        btn.cls
                      } ${
                        isCoachBest
                          ? 'ring-2 ring-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.45)]'
                          : ''
                      }`}
                    >
                      <span>{btn.label}</span>
                      {qol.showHotkeys && (
                        <span className="px-1.5 py-0.5 rounded bg-black/40 font-mono text-[9.5px]">
                          {btn.key}
                        </span>
                      )}
                    </button>
                  );
                })}

                {canZapActive && (
                  <button
                    type="button"
                    onClick={() => performPlayerAction('zap', true)}
                    className="h-11 px-4 rounded-xl bg-cyan-400 text-black font-black text-xs tracking-wider uppercase cursor-pointer shadow-[0_0_22px_rgba(34,211,238,0.65)] flex items-center gap-1"
                  >
                    <Zap size={13} /> ZAP [Z]
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Micro-Hotkey Ribbon */}
        {qol.keyboardShortcutsCheatbar && (
          <div className="hidden md:flex items-center gap-3 font-mono text-[9.5px] text-slate-400">
            <span>[1–8] Chips</span>
            <span>·</span>
            <span>[Space] Deal/Rebet</span>
            <span>·</span>
            <span>[H] Hit</span>
            <span>·</span>
            <span>[S] Stand</span>
            <span>·</span>
            <span>[D] Double</span>
            <span>·</span>
            <span>[P] Split</span>
            <span>·</span>
            <span>[R] Surrender</span>
            <span>·</span>
            <span>Right-Click Box: Undo Chip</span>
          </div>
        )}
      </footer>

      {/* ALL MODALS & DRAWERS */}
      <BlackjackDrawers
        activeDrawer={activeDrawer}
        onClose={() => setActiveDrawer(null)}
        variantId={variantId}
        rules={rules}
        onSelectVariant={handleSelectVariant}
        onUpdateRules={handleUpdateRules}
        sideBetWagers={sideBetWagers}
        onSetSideBetWager={(id, amt) => {
          setSideBetWagers((prev) => ({ ...prev, [id]: amt }));
          soundEngine.play('chip');
        }}
        onClearSideBets={() => setSideBetWagers({})}
        onApplySideBetPreset={(preset) => {
          if (preset === 'vegas') {
            setSideBetWagers({ perfect_pairs: 25, twenty_one_plus_3: 25 });
          } else if (preset === 'sniper') {
            setSideBetWagers({ top_3: 25, hot_3: 25, lucky_lucky: 25 });
          } else {
            setSideBetWagers({
              perfect_pairs: 100,
              twenty_one_plus_3: 100,
              buster_bj: 100,
              lucky_ladies: 100,
              super_sevens: 100,
              progressive_jackpot: 100,
            });
          }
          soundEngine.play('chip');
        }}
        countingSystem={countingSystem}
        onSelectCountingSystem={setCountingSystem}
        telemetry={telemetry}
        shoeSeed={shoeSeed}
        shoeHash={shoeHash}
        burnCard={burnCard}
        onReshuffleSeed={(seed) => reshuffleShoe(rules, seed)}
        bettingStrategy={bettingStrategy}
        onSelectBettingStrategy={setBettingStrategy}
        bankroll={bankroll}
        stats={stats}
        history={history}
        onResetSessionStats={() => {
          setStats((prev) => {
            const reset = {
              ...DEFAULT_BLACKJACK_STATS,
              unlockedAchievements: prev.unlockedAchievements,
            };
            saveBlackjackStats(reset);
            return reset;
          });
          setHistory([]);
          saveBlackjackHistory([]);
          notify('Session stats reset (Achievements preserved).');
        }}
        onSimCompleted={() => unlockAchievement('sim_run')}
        tournament={tournament}
        onStartTournament={handleStartTournament}
        onPlayTournamentRound={handlePlayTournamentRound}
        qol={qol}
        onUpdateQoL={updateQoL}
        onResetQoL={() => {
          setQol(DEFAULT_BLACKJACK_QOL);
          saveBlackjackQoL(DEFAULT_BLACKJACK_QOL);
          notify('All 100 QoL preferences restored to defaults.');
        }}
        onTriggerPortalPreview={(st) => onPreviewPortal(st)}
        onPopoutWindow={handlePopoutWindow}
        onOpenDrawer={(d) => setActiveDrawer(d)}
      />
    </div>
  );
};

export { Bot, Coffee, Flame, RefreshCw, RotateCcw };
