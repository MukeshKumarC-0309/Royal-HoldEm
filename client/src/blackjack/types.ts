import type { Card, Rank, Suit } from '@shared/types';

export type BlackjackVariantId =
  | 'vegas_classic'
  | 'european_enhc'
  | 'atlantic_city'
  | 'spanish_21'
  | 'blackjack_switch'
  | 'double_exposure'
  | 'free_bet_21'
  | 'pontoon_uk'
  | 'super_fun_21'
  | 'zappit_21'
  | 'lightning_21'
  | 'turbo_speed_21'
  | 'salon_prive'
  | 'tournament_21';

export type SideBetId =
  | 'perfect_pairs'
  | 'twenty_one_plus_3'
  | 'buster_bj'
  | 'lucky_ladies'
  | 'royal_match'
  | 'hot_3'
  | 'top_3'
  | 'over_under_13'
  | 'super_sevens'
  | 'match_dealer'
  | 'progressive_jackpot'
  | 'lucky_lucky';

export type CountingSystemId =
  | 'hi_lo'
  | 'ko'
  | 'omega_2'
  | 'zen'
  | 'wong_halves'
  | 'red_7';

export type BettingStrategyId =
  | 'flat'
  | 'martingale'
  | 'paroli'
  | '1_3_2_6'
  | 'fibonacci'
  | 'dalembert'
  | 'labouchere'
  | 'oscars_grind'
  | 'kelly_tc'
  | 'hilo_spread';

export type PortalTransitionStyle =
  | 'vault_rift'
  | 'card_flip_3d'
  | 'laser_shatter'
  | 'chip_vortex';

export type BlackjackFeltTheme =
  | 'monte_carlo_emerald'
  | 'midnight_obsidian'
  | 'vegas_crimson'
  | 'sapphire_cyber'
  | 'royal_gold'
  | 'tokyo_neon'
  | 'monaco_ivory'
  | 'emerald_carbon';

export type DealerPersonaId =
  | 'victoria'
  | 'kenji'
  | 'elena'
  | 'marcus'
  | 'aria'
  | 'don'
  | 'thorp'
  | 'fortuna';

export type BlackjackAction =
  | 'hit'
  | 'stand'
  | 'double'
  | 'split'
  | 'surrender'
  | 'insurance'
  | 'even_money'
  | 'switch'
  | 'zap';

export type HandOutcome =
  | 'pending'
  | 'blackjack'
  | 'win'
  | 'charlie'
  | 'lose'
  | 'bust'
  | 'push'
  | 'surrender'
  | 'push_22';

export interface BlackjackRules {
  decks: 1 | 2 | 4 | 6 | 8;
  blackjackPayout: 1.5 | 1.2 | 1.0; // 3:2, 6:5, 1:1
  dealerHitsSoft17: boolean; // H17 vs S17
  doubleAfterSplit: boolean; // DAS
  doubleRestriction: 'any' | '9_11' | '10_11';
  surrender: 'none' | 'late' | 'early';
  dealerPeeks: boolean; // false = ENHC
  resplitAces: boolean;
  hitSplitAces: boolean;
  maxSplitHands: 2 | 3 | 4;
  fiveCardCharlie: boolean;
  sixCardCharlie: boolean;
  removeTens: boolean; // Spanish 21
  dealerPush22: boolean; // Free Bet / Switch
  dealerBothFaceUp: boolean; // Double Exposure
  dealerWinsTies: boolean; // Double Exposure / Pontoon
  allowSwitch: boolean; // Blackjack Switch
  allowZap: boolean; // Zappit 15-18
  freeDoublesSplits: boolean; // Free Bet BJ
  lightningMultipliers: boolean; // Lightning 21
  penetrationPct: number; // 50..90
  minBet: number;
  maxBet: number;
  csmMode: boolean; // Continuous Shuffle Machine
}

export interface BlackjackVariantSpec {
  id: BlackjackVariantId;
  name: string;
  shortName: string;
  badge: string;
  tagline: string;
  accent: string;
  rules: BlackjackRules;
  specialNotes: string[];
}

export interface SideBetSpec {
  id: SideBetId;
  name: string;
  shortName: string;
  maxPayoutLabel: string;
  description: string;
  accent: string;
  houseEdgePct: number;
  paytable: { label: string; payout: string }[];
}

export interface DealerPersonaSpec {
  id: DealerPersonaId;
  name: string;
  title: string;
  venue: string;
  accent: string;
  avatar: string;
  greeting: string;
  winQuote: string;
  bjQuote: string;
  bustQuote: string;
  tipQuote: string;
}

export interface ShoeCard extends Card {
  shoeIndex: number;
  hidden?: boolean;
  isFreeChip?: boolean;
  zappedFrom?: string;
}

export interface PlayerBoxHand {
  id: string;
  boxIndex: number;
  cards: ShoeCard[];
  bet: number;
  originalBet: number;
  doubled: boolean;
  isFreeDouble: boolean;
  isSplitHand: boolean;
  isFreeSplit: boolean;
  splitFromAces: boolean;
  surrendered: boolean;
  insured: boolean;
  insuranceBet: number;
  evenMoneyTaken: boolean;
  zapped: boolean;
  switched: boolean;
  completed: boolean;
  outcome: HandOutcome;
  payout: number; // total returned to bankroll
  netProfit: number;
  lightningMultiplier: number;
  resultBadge?: string;
  sideBetResults?: SideBetOutcome[];
  decisions?: DecisionRecord[];
}

export interface SideBetOutcome {
  id: SideBetId;
  name: string;
  wager: number;
  won: boolean;
  multiplier: number;
  payout: number;
  patternLabel: string;
}

export interface DecisionRecord {
  playerTotal: number;
  isSoft: boolean;
  isPair: boolean;
  dealerUpRank: Rank;
  chosen: BlackjackAction;
  optimal: BlackjackAction;
  deviationNote?: string;
  isCorrect: boolean;
  evLossPct: number;
}

export interface CompanionSeat {
  id: string;
  name: string;
  style: 'Counter' | 'Basic Pro' | 'High Roller' | 'Wildcard';
  avatar: string;
  bankroll: number;
  bet: number;
  betBehindWager: number;
  cards: ShoeCard[];
  outcome: HandOutcome;
  netDelta: number;
  lastQuip: string;
}

export interface CountingTelemetry {
  system: CountingSystemId;
  runningCount: number;
  trueCount: number;
  decksRemaining: number;
  cardsRemaining: number;
  totalShoeCards: number;
  penetrationPct: number;
  cutCardReached: boolean;
  aceCountRemaining: number;
  aceSurplus: number;
  tenRatioPct: number;
  playerAdvantagePct: number;
  recommendedUnits: number;
  kellyFractionPct: number;
  rankCounts: Record<Rank, number>;
  suitCounts: Record<Suit, number>;
}

export interface ActionEVBreakdown {
  action: BlackjackAction;
  ev: number; // per 1 unit wagered
  available: boolean;
}

export interface StrategyAdvice {
  optimal: BlackjackAction;
  reason: string;
  deviationApplied?: string;
  dealerBustPct: number;
  playerBustOnHitPct: number;
  evList: ActionEVBreakdown[];
}

export interface BlackjackHandHistoryEntry {
  id: string;
  handNumber: number;
  timestamp: number;
  variantId: BlackjackVariantId;
  dealerCards: string[];
  dealerTotal: number;
  playerHands: {
    cards: string[];
    total: number;
    bet: number;
    outcome: HandOutcome;
    net: number;
  }[];
  sideBetNet: number;
  totalNet: number;
  grade: 'S+' | 'A' | 'B' | 'C' | 'F';
  trueCountAtDeal: number;
  shoeSeedShort: string;
}

export interface BlackjackAchievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  rewardChips: number;
  unlockedAt?: number;
}

export interface BlackjackSessionStats {
  handsPlayed: number;
  handsWon: number;
  handsLost: number;
  handsPushed: number;
  blackjacksHit: number;
  charliesHit: number;
  doublesWon: number;
  splitsWon: number;
  surrendersUsed: number;
  sideBetWins: number;
  sideBetProfit: number;
  totalWagered: number;
  totalNetProfit: number;
  biggestWin: number;
  currentStreak: number;
  bestStreak: number;
  correctDecisions: number;
  totalDecisions: number;
  dealerTipsTotal: number;
  compPoints: number;
  rebateAccrued: number;
  bankrollHistory: number[];
  unlockedAchievements: string[];
}

export interface TournamentPlayer {
  id: string;
  name: string;
  isHero: boolean;
  chips: number;
  eliminated: boolean;
  secretBetUsed: boolean;
  lastBet: number;
  lastDelta: number;
}

export interface TournamentState {
  active: boolean;
  round: number;
  maxRounds: number;
  eliminationRounds: number[];
  players: TournamentPlayer[];
  buttonIndex: number;
  prizePool: number;
  secretBetArmed: boolean;
  statusMessage: string;
}

export interface MonteCarloSimResult {
  handsSimulated: number;
  startBankroll: number;
  endBankroll: number;
  peakBankroll: number;
  minBankroll: number;
  netProfit: number;
  evPer100Hands: number;
  winRatePct: number;
  blackjackRatePct: number;
  riskOfRuinPct: number;
  stdDeviation: number;
  trajectory: number[];
}

export interface BlackjackQoLSettings {
  // Wave 1 QoL (1-50)
  portalTransition: PortalTransitionStyle;
  feltTheme: BlackjackFeltTheme;
  dealerPersona: DealerPersonaId;
  dealSpeed: 'cinematic' | 'normal' | 'fast' | 'turbo';
  cardScale: 'compact' | 'standard' | 'jumbo';
  cameraAngle: 'flat' | 'broadcast' | 'immersive';
  showCoachHints: boolean;
  coachGlowOnButton: boolean;
  showTrueCountHud: boolean;
  showRunningCount: boolean;
  showDeckComposition: boolean;
  showDealerBustPct: boolean;
  showPlayerBustPct: boolean;
  showEvTooltip: boolean;
  showHouseEdgeBadge: boolean;
  showBetSpreadAdvisor: boolean;
  showShoeMeter: boolean;
  showDiscardTray: boolean;
  showTableArcText: boolean;
  showChipStacks3D: boolean;
  showWinParticles: boolean;
  showHotkeys: boolean;
  showDecisionGradeToast: boolean;
  showProfitSparkline: boolean;
  showAiCompanions: boolean;
  companionCount: 0 | 1 | 2 | 3 | 4;
  autoStandOn21: boolean;
  autoStandOnSoft21: boolean;
  autoDeclineInsurance: boolean;
  autoTakeEvenMoney: boolean;
  autoRebet: boolean;
  autoDealAfterRebet: boolean;
  autoDealDelayMs: number;
  autoSplitAces: boolean;
  autoSplitEights: boolean;
  misclickShieldHard17: boolean;
  misclickShieldLowStand: boolean;
  misclickShieldDouble12Plus: boolean;
  confirmAllInBet: boolean;
  confirmSurrender: boolean;
  stopLossEnabled: boolean;
  stopLossLimit: number;
  winGoalEnabled: boolean;
  winGoalLimit: number;
  sessionTimerVisible: boolean;
  breakReminderMinutes: number;
  soundVoiceCallouts: boolean;
  cardDealAudioPitch: boolean;
  chipClickTactile: boolean;
  ambientCasinoMurmur: boolean;
  // Wave 2 QoL (51-100)
  leftHandedLayout: boolean;
  compactTopBar: boolean;
  zenFocusMode: boolean;
  highContrastFelt: boolean;
  colorblindPipBadges: boolean;
  fourColorBlackjackDeck: boolean;
  largePrintScores: boolean;
  reducedMotionPortal: boolean;
  highlightSoftTotals: boolean;
  highlightSplitPairs: boolean;
  animateDealerPeek: boolean;
  showCardBurnIndicator: boolean;
  showCutCardLine: boolean;
  showTenRatioGauge: boolean;
  showAceSurplusMeter: boolean;
  showKellyBetChip: boolean;
  autoApplyStrategyBet: boolean;
  rememberLastSideBets: boolean;
  autoClearLosingChips: boolean;
  quickBetMultiplier2x: boolean;
  scrollWheelChipSizing: boolean;
  rightClickUndoChip: boolean;
  spacebarSmartAction: boolean;
  enterToDeal: boolean;
  numberKeysSelectChip: boolean;
  autoAdvanceSplitBoxes: boolean;
  dimInactiveSplitBoxes: boolean;
  pulseActiveBoxLaser: boolean;
  showBoxSubtotals: boolean;
  showNetProfitInBB: boolean;
  currencyUnitSize: number;
  privacyHideBankroll: boolean;
  streamerDelayOverlay: boolean;
  autoSaveHandHistory: boolean;
  maxHistoryEntries: number;
  autoClaimComps: boolean;
  dealerKarmaMoodFx: boolean;
  drinkServiceAmbiance: 'espresso' | 'champagne' | 'whiskey' | 'matcha' | 'none';
  tableRailGlowIntensity: 'subtle' | 'vivid' | 'hyper';
  cardDealArcPhysics: 'crisp' | 'glide' | 'snap';
  shoeAutoReshufflePrompt: boolean;
  provablyFairBadgeVisible: boolean;
  crossWindowSyncEnabled: boolean;
  syncThemeWithHoldem: boolean;
  showLightningBanner: boolean;
  showJackpotTicker: boolean;
  compactSideBetDock: boolean;
  confirmLeaveMidHand: boolean;
  keyboardShortcutsCheatbar: boolean;
  showCoachAccuracyMeter: boolean;
}

export interface UpgradeCatalogItem {
  id: string;
  number: number;
  wave: 1 | 2;
  kind: 'feature' | 'qol';
  category: string;
  title: string;
  description: string;
  actionType:
    | 'drawer_variants'
    | 'drawer_sidebets'
    | 'drawer_lab'
    | 'drawer_tournament'
    | 'drawer_history'
    | 'drawer_qol'
    | 'toggle_qol'
    | 'set_variant'
    | 'portal_preview'
    | 'popout_window'
    | 'table_live';
  targetKey?: string;
}
