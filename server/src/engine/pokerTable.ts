import crypto from 'node:crypto';
import {
  POKER_VARIANTS,
  type ActionLogEntry,
  type BadBeatJackpotEvent,
  type BettingStructure,
  type BotDifficulty,
  type BountyEvent,
  type Card,
  type DeckType,
  type EvCashoutOffer,
  type EvaluatedHand,
  type GamePhase,
  type PlayerActionType,
  type PlayerHudStats,
  type PlayerProfileMeta,
  type PlayerPublicState,
  type Pot,
  type RoomSettings,
  type SevenDeuceEvent,
  type ShowdownWinner,
  type SquidRoundEvent,
  type TableState,
  type TransactionRecord,
  type TransactionType,
} from '../../../shared/types.js';
import { createDeck, shuffleDeck } from './deck.js';
import { compareScores, evaluateHandForVariant } from './handEvaluator.js';

export interface InternalPlayer {
  id: string;
  socketId: string | null;
  name: string;
  avatar: string;
  profile?: PlayerProfileMeta;
  seatIndex: number;
  chips: number;
  startingChips: number;
  currentBet: number;
  totalContribution: number;
  folded: boolean;
  allIn: boolean;
  eliminated: boolean;
  eliminatedAtHand?: number;
  isBot: boolean;
  connected: boolean;
  sittingOut: boolean;
  hasActed: boolean;
  needsDiscard: boolean;
  needsDiscardCount: number;
  hudStats: PlayerHudStats;
  lastAction?: {
    type: PlayerActionType | 'blind' | 'ante' | 'discard' | 'straddle' | 'cashout';
    amount?: number;
    timestamp: number;
  };
  holeCards: Card[];
  revealedHand?: EvaluatedHand;
  evCashoutOffer?: EvCashoutOffer;
  evCashedOut: boolean;
  straddled: boolean;
  hasSquid: boolean;
  sitOutNextHand: boolean;
  unlimitedBankroll: boolean;
  winStreak: number;
  timeBankSec: number;
  shownCards: boolean;
}

export interface PokerTableCallbacks {
  onStateChange: () => void;
  onSoundEvent?: (
    sound: 'deal' | 'chip' | 'check' | 'fold' | 'turn' | 'win' | 'allin' | 'eliminate'
  ) => void;
}

const MAX_SEATS = 6;
const SHOWDOWN_DELAY_MS = 5600;
const RUNOUT_STEP_MS = 1150;
export const FOUNDER_UNLIMITED_STACK = 10_000_000;

export class PokerTable {
  public readonly roomId: string;
  public readonly settings: RoomSettings;
  public phase: GamePhase = 'WAITING';
  public handNumber = 0;
  public seats: (InternalPlayer | null)[] = Array(MAX_SEATS).fill(null);
  public communityCards: Card[] = [];
  public secondBoardCards: Card[] = [];
  public thirdBoardCards: Card[] = [];
  public runItTwiceEnabled = false;
  public runItCount: 1 | 2 | 3 = 1;
  public isDoubleBoard = false;
  public pots: Pot[] = [];
  public dealerSeatIndex = -1;
  public smallBlindSeatIndex = -1;
  public bigBlindSeatIndex = -1;
  public activeSeatIndex = -1;
  public currentBet = 0;
  public minRaise = 0;
  public turnDeadline: number | null = null;
  public winners: ShowdownWinner[] = [];
  public winningCardIds: string[] = [];
  public rabbitCards: Card[] = [];
  public isBombPotHand = false;
  public isAllInRunout = false;
  public isPaused = false;
  public botDifficulty: BotDifficulty = 'balanced';
  public straddleEnabled = false;
  public straddleSeatIndex = -1;
  public sevenDeuceBounty = false;
  public sevenDeuceEvent: SevenDeuceEvent | null = null;
  public squidGameEnabled = false;
  public squidEvent: SquidRoundEvent | null = null;
  public badBeatJackpot = 25000;
  public badBeatEvent: BadBeatJackpotEvent | null = null;
  public evInsuranceEnabled = true;
  public spinMultiplier = 1;
  public bountyEvent: BountyEvent | null = null;
  public champion: TableState['champion'] = null;
  public actionLog: ActionLogEntry[] = [];
  public transactions: TransactionRecord[] = [];

  private deck: Card[] = [];
  private txSeq = 0;
  private runoutEquities = new Map<string, number>();
  private pausedRemainingTurnMs: number | null = null;
  private dealtInHandIds = new Set<string>();
  private vpipRecordedThisHand = new Set<string>();
  private pfrRecordedThisHand = new Set<string>();
  private callbacks: PokerTableCallbacks;
  private turnTimer: ReturnType<typeof setTimeout> | null = null;
  private discardTimer: ReturnType<typeof setTimeout> | null = null;
  private nextHandTimer: ReturnType<typeof setTimeout> | null = null;
  private runoutTimer: ReturnType<typeof setTimeout> | null = null;
  private manualTiming: boolean;

  constructor(
    roomId: string,
    settings: RoomSettings,
    callbacks: PokerTableCallbacks,
    options?: { manualTiming?: boolean }
  ) {
    this.roomId = roomId;
    this.settings = {
      ...settings,
      variant: settings.variant ?? 'texas_holdem',
      maxPlayers: 6,
    };
    this.callbacks = callbacks;
    this.manualTiming = options?.manualTiming ?? false;
    this.straddleEnabled = Boolean(settings.customRules?.straddleEnabled);
    this.sevenDeuceBounty = Boolean(settings.customRules?.sevenDeuceBounty);
    this.evInsuranceEnabled = settings.customRules?.evInsuranceEnabled ?? true;
    this.isDoubleBoard =
      settings.variant === 'double_board' || Boolean(settings.customRules?.doubleBoardEnabled);
    this.squidGameEnabled = Boolean(settings.customRules?.squidGameEnabled);
  }

  public destroy(): void {
    this.clearAllTimers();
  }

  private clearAllTimers(): void {
    if (this.turnTimer) {
      clearTimeout(this.turnTimer);
      this.turnTimer = null;
    }
    if (this.discardTimer) {
      clearTimeout(this.discardTimer);
      this.discardTimer = null;
    }
    if (this.nextHandTimer) {
      clearTimeout(this.nextHandTimer);
      this.nextHandTimer = null;
    }
    if (this.runoutTimer) {
      clearTimeout(this.runoutTimer);
      this.runoutTimer = null;
    }
  }

  private addLog(text: string, type: ActionLogEntry['type'] = 'system'): void {
    this.actionLog.push({
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      text,
      type,
    });
    if (this.actionLog.length > 80) {
      this.actionLog = this.actionLog.slice(-80);
    }
  }

  private recordTransaction(params: {
    player: InternalPlayer;
    type: TransactionType;
    delta: number;
    balanceBefore: number;
    balanceAfter: number;
    note: string;
    street?: GamePhase | 'SYSTEM';
  }): void {
    this.txSeq += 1;
    const potAfter = this.pots.reduce((acc, p) => acc + p.amount, 0);
    this.transactions.push({
      id: crypto.randomUUID(),
      seq: this.txSeq,
      timestamp: Date.now(),
      handNumber: this.handNumber,
      street: params.street ?? (this.phase === 'WAITING' ? 'SYSTEM' : this.phase),
      playerId: params.player.id,
      playerName: params.player.name,
      seatIndex: params.player.seatIndex,
      type: params.type,
      delta: params.delta,
      balanceBefore: params.balanceBefore,
      balanceAfter: params.balanceAfter,
      potAfter,
      note: params.note,
    });
    if (this.transactions.length > 400) {
      this.transactions = this.transactions.slice(-400);
    }
  }

  public getSeatedPlayers(): InternalPlayer[] {
    return this.seats.filter((p): p is InternalPlayer => p !== null);
  }

  public getPlayerById(playerId: string): InternalPlayer | null {
    return this.seats.find((p) => p?.id === playerId) ?? null;
  }

  public getPlayerBySocketId(socketId: string): InternalPlayer | null {
    return this.seats.find((p) => p?.socketId === socketId) ?? null;
  }

  public getEligibleForNextHand(): InternalPlayer[] {
    return this.getSeatedPlayers().filter(
      (p) => !p.eliminated && !p.sittingOut && p.chips > 0
    );
  }

  /**
   * Resolves effective rules from base variant + custom mode overrides.
   */
  public getEffectiveRules(): {
    holeCards: number;
    deckType: DeckType;
    bettingStructure: BettingStructure;
    bombPotEveryNHands: number;
    anteMultiplierBB: number;
    mysteryBountyAmount: number;
    turboBlindStepHands: number;
    rabbitHuntEnabled: boolean;
    spinMultiplierEnabled: boolean;
    straddleEnabled: boolean;
    sevenDeuceBounty: boolean;
    evInsuranceEnabled: boolean;
  } {
    const v = POKER_VARIANTS[this.settings.variant] ?? POKER_VARIANTS.texas_holdem;
    const c = this.settings.customRules;
    const mode = this.settings.gameMode ?? 'standard';
    return {
      holeCards: c?.holeCardsOverride ?? v.holeCards,
      deckType: c?.deckType ?? v.deckType,
      bettingStructure: c?.bettingStructure ?? v.bettingStructure,
      bombPotEveryNHands:
        c?.bombPotEveryNHands ?? (this.settings.variant === 'bomb_pot' || mode === 'bomb_pot' ? 1 : 0),
      anteMultiplierBB:
        c?.anteMultiplierBB ?? (this.settings.variant === 'short_deck' ? 0.5 : 0),
      mysteryBountyAmount:
        c?.mysteryBountyAmount ?? (mode === 'bounty' ? Math.max(100, this.settings.bigBlind * 5) : 0),
      turboBlindStepHands:
        c?.turboBlindStepHands ?? (mode === 'turbo' ? 4 : 0),
      rabbitHuntEnabled: c?.rabbitHuntEnabled ?? true,
      spinMultiplierEnabled: c?.spinMultiplierEnabled ?? (mode === 'spin'),
      straddleEnabled: this.straddleEnabled,
      sevenDeuceBounty: this.sevenDeuceBounty,
      evInsuranceEnabled: this.evInsuranceEnabled,
    };
  }

  private getDiscardTargetCount(): number {
    const rules = this.getEffectiveRules();
    if (this.settings.variant === 'irish_poker') return 2;
    if (this.settings.variant === 'three_card_omaha') return 0;
    if (this.settings.variant === 'pineapple' || rules.holeCards === 3) return 1;
    return 0;
  }

  public getEffectiveSmallBlind(): number {
    const { turboBlindStepHands } = this.getEffectiveRules();
    if (!turboBlindStepHands || this.handNumber <= 1) return this.settings.smallBlind;
    const level = Math.floor((this.handNumber - 1) / turboBlindStepHands);
    const mult = Math.min(8, Math.pow(1.5, level));
    return Math.max(5, Math.round((this.settings.smallBlind * mult) / 5) * 5);
  }

  public getEffectiveBigBlind(): number {
    return this.getEffectiveSmallBlind() * 2;
  }

  /**
   * Returns the maximum legal total bet for a player on the current street.
   * Enforces Pot-Limit cap in Omaha PLO / Big-O; full stack in No-Limit / AoF variants.
   */
  public getMaxTotalBetForPlayer(player: InternalPlayer): number {
    const stackMax = player.currentBet + player.chips;
    if (this.getEffectiveRules().bettingStructure !== 'pot_limit') {
      return stackMax;
    }
    const toCall = Math.max(0, this.currentBet - player.currentBet);
    const totalPot = this.pots.reduce((acc, p) => acc + p.amount, 0);
    const potRaiseIncrement = Math.max(this.getEffectiveBigBlind(), totalPot + toCall);
    const potLimitCap = this.currentBet + potRaiseIncrement;
    return Math.min(stackMax, potLimitCap);
  }

  public sitPlayer(params: {
    id: string;
    socketId: string | null;
    name: string;
    avatar: string;
    profile?: PlayerProfileMeta;
    seatIndex?: number;
    isBot?: boolean;
    chips?: number;
    unlimitedBankroll?: boolean;
  }): { ok: boolean; error?: string; player?: InternalPlayer } {
    const existing = this.getPlayerById(params.id);
    if (existing) {
      existing.socketId = params.socketId;
      existing.connected = true;
      this.callbacks.onStateChange();
      return { ok: true, player: existing };
    }

    let targetSeat = params.seatIndex;
    if (targetSeat !== undefined) {
      if (targetSeat < 0 || targetSeat >= MAX_SEATS || this.seats[targetSeat] !== null) {
        return { ok: false, error: 'That seat is already taken.' };
      }
    } else {
      targetSeat = this.seats.findIndex((s) => s === null);
      if (targetSeat === -1) {
        return { ok: false, error: 'Table is full (6/6 players).' };
      }
    }

    const isUnlimited = Boolean(params.unlimitedBankroll && !params.isBot);
    const buyIn = isUnlimited
      ? FOUNDER_UNLIMITED_STACK
      : params.chips ?? this.settings.startingChips;
    const inActiveHand = this.phase !== 'WAITING' && this.phase !== 'SHOWDOWN';
    const player: InternalPlayer = {
      id: params.id,
      socketId: params.socketId,
      name: params.name,
      avatar: params.avatar,
      profile: params.profile,
      seatIndex: targetSeat,
      chips: buyIn,
      startingChips: buyIn,
      currentBet: 0,
      totalContribution: 0,
      folded: inActiveHand,
      allIn: false,
      eliminated: false,
      isBot: params.isBot ?? false,
      connected: true,
      sittingOut: false,
      hasActed: inActiveHand,
      needsDiscard: false,
      needsDiscardCount: 0,
      hudStats: {
        handsPlayed: 0,
        vpipCount: 0,
        pfrCount: 0,
        aggressionActions: 0,
        knockouts: 0,
        bountiesWon: 0,
      },
      holeCards: [],
      evCashedOut: false,
      straddled: false,
      hasSquid: this.squidGameEnabled,
      sitOutNextHand: false,
      unlimitedBankroll: isUnlimited,
      winStreak: 0,
      timeBankSec: 30,
      shownCards: false,
    };

    this.seats[targetSeat] = player;
    this.champion = null;
    this.addLog(
      `${player.name} bought in for $${buyIn.toLocaleString()} at Seat ${targetSeat + 1}.`,
      'system'
    );
    this.recordTransaction({
      player,
      type: 'BUY_IN',
      delta: buyIn,
      balanceBefore: 0,
      balanceAfter: buyIn,
      note: `Seated at Seat ${targetSeat + 1}`,
      street: 'SYSTEM',
    });

    this.callbacks.onStateChange();

    if (
      this.phase === 'WAITING' &&
      this.getEligibleForNextHand().length >= 2 &&
      !this.manualTiming
    ) {
      const tableFull = this.getSeatedPlayers().length >= MAX_SEATS;
      this.scheduleNextHand(tableFull ? 1800 : 8000);
    }

    return { ok: true, player };
  }

  public standPlayer(playerId: string): boolean {
    const player = this.getPlayerById(playerId);
    if (!player) return false;

    const wasActive = this.activeSeatIndex === player.seatIndex;
    const seatIdx = player.seatIndex;

    if (
      this.phase !== 'WAITING' &&
      this.phase !== 'SHOWDOWN' &&
      !player.folded &&
      !player.eliminated
    ) {
      player.folded = true;
      player.hasActed = true;
      player.needsDiscard = false;
      this.addLog(`${player.name} stood up and folded.`, 'action');
    } else {
      this.addLog(`${player.name} left Seat ${seatIdx + 1}.`, 'system');
    }

    this.seats[seatIdx] = null;

    if (this.phase !== 'WAITING' && this.phase !== 'SHOWDOWN') {
      const remaining = this.getContendingPlayers();
      if (remaining.length <= 1) {
        this.clearTurnTimer();
        this.clearDiscardTimer();
        this.resolveUncontestedWin();
        return true;
      }
      if (this.phase === 'DISCARD') {
        this.checkDiscardPhaseComplete();
        return true;
      }
      if (wasActive) {
        this.clearTurnTimer();
        this.advanceTurnOrStreet();
        return true;
      }
    }

    if (this.getEligibleForNextHand().length < 2 && this.phase === 'WAITING') {
      if (this.nextHandTimer) {
        clearTimeout(this.nextHandTimer);
        this.nextHandTimer = null;
      }
    }

    this.callbacks.onStateChange();
    return true;
  }

  public resetTournament(): { ok: boolean; error?: string } {
    this.clearAllTimers();
    const seated = this.getSeatedPlayers();
    if (seated.length < 2) {
      return { ok: false, error: 'Need at least 2 seated players to start a new game.' };
    }

    this.phase = 'WAITING';
    this.champion = null;
    this.winners = [];
    this.winningCardIds = [];
    this.rabbitCards = [];
    this.bountyEvent = null;
    this.isBombPotHand = false;
    this.isAllInRunout = false;
    this.runoutEquities.clear();
    this.spinMultiplier = 1;
    this.communityCards = [];
    this.secondBoardCards = [];
    this.pots = [];
    this.currentBet = 0;
    this.activeSeatIndex = -1;
    this.turnDeadline = null;

    for (const p of seated) {
      const before = p.chips;
      p.chips = this.settings.startingChips;
      p.startingChips = this.settings.startingChips;
      p.eliminated = false;
      p.eliminatedAtHand = undefined;
      p.sittingOut = false;
      p.folded = false;
      p.allIn = false;
      p.needsDiscard = false;
      p.currentBet = 0;
      p.totalContribution = 0;
      p.holeCards = [];
      p.lastAction = undefined;
      p.revealedHand = undefined;
      p.timeBankSec = 30;
      p.shownCards = false;
      p.hudStats = {
        handsPlayed: 0,
        vpipCount: 0,
        pfrCount: 0,
        aggressionActions: 0,
        knockouts: 0,
        bountiesWon: 0,
      };

      this.recordTransaction({
        player: p,
        type: 'BUY_IN',
        delta: this.settings.startingChips - before,
        balanceBefore: before,
        balanceAfter: this.settings.startingChips,
        note: 'New Tournament Stack Reset',
        street: 'SYSTEM',
      });
    }

    this.addLog(
      `━━ New Tournament Started • All stacks reset to $${this.settings.startingChips.toLocaleString()} ━━`,
      'system'
    );
    this.callbacks.onStateChange();

    if (!this.manualTiming) {
      this.scheduleNextHand(1200);
    }
    return { ok: true };
  }

  public startNewHand(): { ok: boolean; error?: string } {
    this.clearAllTimers();
    this.processEliminations();

    // Apply pending Sit-Out Next Hand requests before selecting eligible seats
    for (const p of this.getSeatedPlayers()) {
      if (p.sitOutNextHand) {
        p.sittingOut = true;
        p.sitOutNextHand = false;
        this.addLog(`☕ ${p.name} is now sitting out.`, 'system');
      }
    }

    const eligible = this.getEligibleForNextHand();
    if (eligible.length < 2) {
      this.phase = 'WAITING';
      this.activeSeatIndex = -1;
      this.turnDeadline = null;
      this.checkForChampion();
      this.callbacks.onStateChange();
      return { ok: false, error: 'At least 2 non-eliminated players with chips are required.' };
    }

    const variantInfo = POKER_VARIANTS[this.settings.variant] ?? POKER_VARIANTS.texas_holdem;
    const rules = this.getEffectiveRules();

    this.champion = null;
    this.handNumber += 1;
    this.communityCards = [];
    this.secondBoardCards = [];
    this.thirdBoardCards = [];
    this.rabbitCards = [];
    this.bountyEvent = null;
    this.sevenDeuceEvent = null;
    this.squidEvent = null;
    this.badBeatEvent = null;
    this.straddleSeatIndex = -1;
    this.isAllInRunout = false;
    this.runoutEquities.clear();
    this.dealtInHandIds.clear();
    this.pots = [];
    this.winners = [];
    this.winningCardIds = [];
    this.currentBet = 0;
    this.vpipRecordedThisHand.clear();
    this.pfrRecordedThisHand.clear();

    const effSmallBlind = this.getEffectiveSmallBlind();
    const effBigBlind = this.getEffectiveBigBlind();
    this.minRaise = effBigBlind;
    this.deck = shuffleDeck(createDeck(this.settings.variant, rules.deckType));

    if (rules.spinMultiplierEnabled && (this.handNumber === 1 || this.spinMultiplier === 1)) {
      const pool = [2, 2, 2, 3, 3, 5, 10, 25];
      this.spinMultiplier = pool[crypto.randomInt(0, pool.length)];
      this.addLog(
        `⚡ SPIN & GOLD MULTIPLIER ACTIVATED: ${this.spinMultiplier}× JACKPOT BOOST!`,
        'system'
      );
    }

    for (const p of this.getSeatedPlayers()) {
      const canPlay = !p.eliminated && !p.sittingOut && p.chips > 0;
      p.currentBet = 0;
      p.totalContribution = 0;
      p.folded = !canPlay;
      p.allIn = false;
      p.hasActed = !canPlay;
      p.needsDiscard = false;
      p.needsDiscardCount = 0;
      p.lastAction = undefined;
      p.holeCards = [];
      p.revealedHand = undefined;
      p.evCashoutOffer = undefined;
      p.evCashedOut = false;
      p.straddled = false;
      p.shownCards = false;
      if (canPlay) {
        p.hudStats.handsPlayed += 1;
        this.dealtInHandIds.add(p.id);
      }
    }

    const eligibleSeats = eligible.map((p) => p.seatIndex).sort((a, b) => a - b);
    this.dealerSeatIndex = this.findNextSeatFrom(this.dealerSeatIndex, eligibleSeats);

    if (eligibleSeats.length === 2) {
      this.smallBlindSeatIndex = this.dealerSeatIndex;
      this.bigBlindSeatIndex = this.findNextSeatFrom(this.dealerSeatIndex, eligibleSeats);
    } else {
      this.smallBlindSeatIndex = this.findNextSeatFrom(this.dealerSeatIndex, eligibleSeats);
      this.bigBlindSeatIndex = this.findNextSeatFrom(this.smallBlindSeatIndex, eligibleSeats);
    }

    // Deal hole cards according to effective variant/custom rule (2..5)
    for (let round = 0; round < rules.holeCards; round++) {
      for (const seatIdx of eligibleSeats) {
        const player = this.seats[seatIdx]!;
        player.holeCards.push(this.deck.pop()!);
      }
    }

    this.isBombPotHand =
      rules.bombPotEveryNHands > 0 && this.handNumber % rules.bombPotEveryNHands === 0;

    this.addLog(
      `━━ Hand #${this.handNumber} (${variantInfo.shortName}${
        this.isBombPotHand ? ' • BOMB POT' : ''
      } • Blinds $${effSmallBlind}/$${effBigBlind} • ${eligibleSeats.length} players) ━━`,
      'deal'
    );

    if (this.isBombPotHand) {
      this.phase = 'FLOP';
      const bombAnte = Math.max(effBigBlind, effBigBlind * 4);
      for (const seatIdx of eligibleSeats) {
        const p = this.seats[seatIdx]!;
        const before = p.chips;
        const posted = this.postAnte(p, bombAnte);
        if (posted > 0) {
          this.recomputePots();
          this.recordTransaction({
            player: p,
            type: 'ANTE',
            delta: -posted,
            balanceBefore: before,
            balanceAfter: p.chips,
            note: `Bomb Pot Ante ($${bombAnte.toLocaleString()})`,
            street: 'FLOP',
          });
        }
      }

      // Deal Flop immediately, skipping Preflop
      this.deck.pop();
      this.communityCards.push(this.deck.pop()!, this.deck.pop()!, this.deck.pop()!);
      if (this.isDoubleBoard && this.deck.length >= 4) {
        this.deck.pop();
        this.secondBoardCards.push(this.deck.pop()!, this.deck.pop()!, this.deck.pop()!);
      }
      this.addLog(
        `💣 BOMB POT FLOP: ${this.communityCards.map((c) => c.id).join(' ')}${
          this.secondBoardCards.length > 0
            ? ` | Board 2: ${this.secondBoardCards.map((c) => c.id).join(' ')}`
            : ''
        }`,
        'deal'
      );
      this.callbacks.onSoundEvent?.('deal');

      if (this.getDiscardTargetCount() > 0) {
        this.enterPineappleDiscardPhase();
        return { ok: true };
      }

      if (this.shouldRunOutBoard()) {
        this.activeSeatIndex = -1;
        this.turnDeadline = null;
        this.callbacks.onStateChange();
        this.runOutBoard();
        return { ok: true };
      }

      const postBombSeat = this.findNextActionableSeat(this.dealerSeatIndex);
      if (postBombSeat === -1) {
        this.resolveShowdown();
        return { ok: true };
      }
      this.setActiveSeat(postBombSeat);
      this.callbacks.onStateChange();
      return { ok: true };
    }

    this.phase = 'PREFLOP';

    // Mandatory Ante (Short Deck 6+ or custom ante rule)
    if (rules.anteMultiplierBB > 0) {
      const anteAmount = Math.max(5, Math.floor(effBigBlind * rules.anteMultiplierBB));
      for (const seatIdx of eligibleSeats) {
        const p = this.seats[seatIdx]!;
        const before = p.chips;
        const posted = this.postAnte(p, anteAmount);
        if (posted > 0) {
          this.recomputePots();
          this.recordTransaction({
            player: p,
            type: 'ANTE',
            delta: -posted,
            balanceBefore: before,
            balanceAfter: p.chips,
            note: `${variantInfo.shortName} Ante`,
            street: 'PREFLOP',
          });
        }
      }
      this.addLog(`All players posted $${anteAmount.toLocaleString()} ante.`, 'action');
    }

    const sbPlayer = this.seats[this.smallBlindSeatIndex]!;
    const bbPlayer = this.seats[this.bigBlindSeatIndex]!;

    const sbBefore = sbPlayer.chips;
    const sbPosted = this.postChips(sbPlayer, effSmallBlind);
    this.recomputePots();
    sbPlayer.lastAction = { type: 'blind', amount: sbPosted, timestamp: Date.now() };
    this.addLog(`${sbPlayer.name} posts Small Blind $${sbPosted.toLocaleString()}`, 'action');
    this.recordTransaction({
      player: sbPlayer,
      type: 'SMALL_BLIND',
      delta: -sbPosted,
      balanceBefore: sbBefore,
      balanceAfter: sbPlayer.chips,
      note: sbPlayer.allIn ? 'Small Blind (All-In)' : 'Small Blind',
      street: 'PREFLOP',
    });

    const bbBefore = bbPlayer.chips;
    const bbPosted = this.postChips(bbPlayer, effBigBlind);
    this.recomputePots();
    bbPlayer.lastAction = { type: 'blind', amount: bbPosted, timestamp: Date.now() };
    this.addLog(`${bbPlayer.name} posts Big Blind $${bbPosted.toLocaleString()}`, 'action');
    this.recordTransaction({
      player: bbPlayer,
      type: 'BIG_BLIND',
      delta: -bbPosted,
      balanceBefore: bbBefore,
      balanceAfter: bbPlayer.chips,
      note: bbPlayer.allIn ? 'Big Blind (All-In)' : 'Big Blind',
      street: 'PREFLOP',
    });

    this.currentBet = Math.max(sbPosted, bbPosted);
    this.minRaise = effBigBlind;

    // Courchevel: reveal 1st Flop "Spit Card" face-up PREFLOP before preflop betting!
    if (this.settings.variant === 'courchevel' && this.deck.length >= 2) {
      this.deck.pop(); // burn
      const spitCard = this.deck.pop()!;
      this.communityCards.push(spitCard);
      this.addLog(
        `⚡ Courchevel Spit Card revealed preflop: ${spitCard.id}`,
        'deal'
      );
    }

    // Optional Live 2×BB UTG Straddle (with last preflop action)
    let actionAnchorSeat = this.bigBlindSeatIndex;
    if (this.straddleEnabled && eligibleSeats.length >= 3) {
      const utgSeat = this.findNextSeatFrom(this.bigBlindSeatIndex, eligibleSeats);
      const utgPlayer = this.seats[utgSeat];
      const straddleAmt = effBigBlind * 2;
      if (utgPlayer && !utgPlayer.eliminated && utgPlayer.chips > effBigBlind) {
        const beforeStraddle = utgPlayer.chips;
        const postedStraddle = this.postChips(utgPlayer, straddleAmt);
        this.recomputePots();
        utgPlayer.straddled = true;
        utgPlayer.lastAction = {
          type: 'straddle',
          amount: postedStraddle,
          timestamp: Date.now(),
        };
        this.straddleSeatIndex = utgSeat;
        this.currentBet = Math.max(this.currentBet, postedStraddle);
        this.minRaise = effBigBlind * 2;
        actionAnchorSeat = utgSeat;
        this.addLog(
          `⚡ ${utgPlayer.name} posts LIVE UTG STRADDLE $${postedStraddle.toLocaleString()}!`,
          'action'
        );
        this.recordTransaction({
          player: utgPlayer,
          type: 'STRADDLE',
          delta: -postedStraddle,
          balanceBefore: beforeStraddle,
          balanceAfter: utgPlayer.chips,
          note: utgPlayer.allIn ? 'UTG Live Straddle (All-In)' : 'UTG Live 2× Straddle',
          street: 'PREFLOP',
        });
      }
    }

    this.callbacks.onSoundEvent?.('deal');

    const firstSeat = this.findNextActionableSeat(actionAnchorSeat);
    if (firstSeat === -1 || this.shouldRunOutBoard()) {
      this.activeSeatIndex = -1;
      this.turnDeadline = null;
      this.callbacks.onStateChange();
      this.runOutBoard();
      return { ok: true };
    }

    this.setActiveSeat(firstSeat);
    this.callbacks.onStateChange();
    return { ok: true };
  }

  /**
   * Crazy Pineapple post-flop discard action: each remaining player with 3 cards discards 1.
   */
  public handleDiscard(playerId: string, cardId: string): { ok: boolean; error?: string } {
    if (this.phase !== 'DISCARD') {
      return { ok: false, error: 'Not currently in the discard phase.' };
    }
    const player = this.getPlayerById(playerId);
    if (!player || !player.needsDiscard || player.folded || player.eliminated) {
      return { ok: false, error: 'You do not need to discard right now.' };
    }
    const cardIdx = player.holeCards.findIndex((c) => c.id === cardId);
    if (cardIdx === -1) {
      return { ok: false, error: 'Card not found in your hand.' };
    }

    player.holeCards.splice(cardIdx, 1);
    player.needsDiscardCount = Math.max(0, player.needsDiscardCount - 1);
    player.needsDiscard = player.needsDiscardCount > 0;
    player.lastAction = { type: 'discard', timestamp: Date.now() };
    this.addLog(
      `${player.name} discarded 1 card${player.needsDiscardCount > 0 ? ` (${player.needsDiscardCount} more to drop)` : ''}.`,
      'action'
    );
    this.callbacks.onSoundEvent?.('fold');

    this.checkDiscardPhaseComplete();
    return { ok: true };
  }

  private checkDiscardPhaseComplete(): void {
    const stillPending = this.getContendingPlayers().some((p) => p.needsDiscard);
    if (stillPending) {
      this.callbacks.onStateChange();
      return;
    }

    this.clearDiscardTimer();
    this.phase = 'FLOP';

    if (this.shouldRunOutBoard()) {
      this.activeSeatIndex = -1;
      this.turnDeadline = null;
      this.callbacks.onStateChange();
      this.runOutBoard();
      return;
    }

    const firstSeat = this.findNextActionableSeat(this.dealerSeatIndex);
    if (firstSeat === -1) {
      this.resolveShowdown();
      return;
    }
    this.setActiveSeat(firstSeat);
    this.callbacks.onStateChange();
  }

  public handleAction(
    playerId: string,
    action: PlayerActionType,
    amount?: number
  ): { ok: boolean; error?: string } {
    if (this.isPaused) {
      return { ok: false, error: 'Table is paused by the Host.' };
    }
    if (this.phase === 'WAITING' || this.phase === 'SHOWDOWN' || this.phase === 'DISCARD') {
      return { ok: false, error: 'Betting action is not allowed right now.' };
    }

    const player = this.getPlayerById(playerId);
    if (!player) return { ok: false, error: 'Player not found at table.' };
    if (player.seatIndex !== this.activeSeatIndex) {
      return { ok: false, error: 'It is not your turn.' };
    }
    if (player.folded || player.allIn || player.eliminated) {
      return { ok: false, error: 'You cannot act right now.' };
    }

    const rules = this.getEffectiveRules();
    const effBigBlind = this.getEffectiveBigBlind();
    const toCall = Math.max(0, this.currentBet - player.currentBet);
    const maxTotalBet = this.getMaxTotalBetForPlayer(player);
    const stackMax = player.currentBet + player.chips;

    if (
      rules.bettingStructure === 'all_in_fold' &&
      action !== 'fold' &&
      action !== 'all-in'
    ) {
      return { ok: false, error: 'All-In or Fold mode: only ALL-IN or FOLD allowed.' };
    }

    const markVpip = () => {
      if (this.phase === 'PREFLOP' && !this.vpipRecordedThisHand.has(player.id)) {
        this.vpipRecordedThisHand.add(player.id);
        player.hudStats.vpipCount += 1;
      }
    };
    const markPfr = () => {
      if (this.phase === 'PREFLOP' && !this.pfrRecordedThisHand.has(player.id)) {
        this.pfrRecordedThisHand.add(player.id);
        player.hudStats.pfrCount += 1;
      }
    };

    switch (action) {
      case 'fold': {
        player.folded = true;
        player.hasActed = true;
        player.lastAction = { type: 'fold', timestamp: Date.now() };
        this.addLog(`${player.name} folds.`, 'action');
        this.callbacks.onSoundEvent?.('fold');
        break;
      }

      case 'check': {
        if (toCall > 0) {
          return { ok: false, error: `Cannot check; must call $${toCall}.` };
        }
        player.hasActed = true;
        player.lastAction = { type: 'check', timestamp: Date.now() };
        this.addLog(`${player.name} checks.`, 'action');
        this.callbacks.onSoundEvent?.('check');
        break;
      }

      case 'call': {
        if (toCall <= 0) {
          player.hasActed = true;
          player.lastAction = { type: 'check', timestamp: Date.now() };
          this.addLog(`${player.name} checks.`, 'action');
          this.callbacks.onSoundEvent?.('check');
          break;
        }
        markVpip();
        const before = player.chips;
        const paid = this.postChips(player, toCall);
        this.recomputePots();
        player.hasActed = true;
        player.lastAction = {
          type: player.allIn ? 'all-in' : 'call',
          amount: paid,
          timestamp: Date.now(),
        };
        this.addLog(
          player.allIn
            ? `${player.name} calls $${paid.toLocaleString()} (ALL-IN!)`
            : `${player.name} calls $${paid.toLocaleString()}.`,
          'action'
        );
        this.recordTransaction({
          player,
          type: player.allIn ? 'ALL_IN' : 'CALL',
          delta: -paid,
          balanceBefore: before,
          balanceAfter: player.chips,
          note: player.allIn ? `Called all-in ($${paid.toLocaleString()})` : `Called $${paid.toLocaleString()}`,
        });
        this.callbacks.onSoundEvent?.(player.allIn ? 'allin' : 'chip');
        break;
      }

      case 'bet':
      case 'raise': {
        if (typeof amount !== 'number' || !Number.isFinite(amount)) {
          return { ok: false, error: 'Invalid bet amount.' };
        }
        const targetTotal = Math.floor(amount);
        const minTarget =
          this.currentBet === 0
            ? Math.min(effBigBlind, maxTotalBet)
            : Math.min(this.currentBet + this.minRaise, maxTotalBet);

        if (targetTotal < minTarget && targetTotal < stackMax) {
          return { ok: false, error: `Minimum bet/raise is $${minTarget}.` };
        }
        if (rules.bettingStructure === 'pot_limit' && targetTotal > maxTotalBet) {
          return {
            ok: false,
            error: `Pot-Limit maximum bet/raise is $${maxTotalBet.toLocaleString()}.`,
          };
        }

        const clampedTotal = Math.min(targetTotal, maxTotalBet);
        if (clampedTotal <= player.currentBet) {
          return { ok: false, error: 'Raise must increase your bet.' };
        }

        markVpip();
        markPfr();
        player.hudStats.aggressionActions += 1;

        const delta = clampedTotal - player.currentBet;
        const previousCurrentBet = this.currentBet;
        const before = player.chips;
        const paid = this.postChips(player, delta);
        this.recomputePots();
        player.hasActed = true;

        if (player.currentBet > previousCurrentBet) {
          const raiseDiff = player.currentBet - previousCurrentBet;
          const isFullRaise = raiseDiff >= this.minRaise || previousCurrentBet === 0;
          this.currentBet = player.currentBet;
          if (isFullRaise) {
            this.minRaise = Math.max(this.minRaise, raiseDiff);
            for (const other of this.getSeatedPlayers()) {
              if (other.id !== player.id && !other.folded && !other.allIn && !other.eliminated) {
                other.hasActed = false;
              }
            }
          }
        }

        const isOpeningBet = previousCurrentBet === 0;
        const actionLabel: PlayerActionType = player.allIn
          ? 'all-in'
          : isOpeningBet
          ? 'bet'
          : 'raise';
        player.lastAction = {
          type: actionLabel,
          amount: player.currentBet,
          timestamp: Date.now(),
        };
        this.addLog(
          player.allIn
            ? `${player.name} goes ALL-IN to $${player.currentBet.toLocaleString()}!`
            : isOpeningBet
            ? `${player.name} bets $${player.currentBet.toLocaleString()}.`
            : `${player.name} raises to $${player.currentBet.toLocaleString()}.`,
          'action'
        );
        this.recordTransaction({
          player,
          type: player.allIn ? 'ALL_IN' : isOpeningBet ? 'BET' : 'RAISE',
          delta: -paid,
          balanceBefore: before,
          balanceAfter: player.chips,
          note: player.allIn
            ? `All-in to $${player.currentBet.toLocaleString()}`
            : isOpeningBet
            ? `Bet $${player.currentBet.toLocaleString()}`
            : `Raised to $${player.currentBet.toLocaleString()}`,
        });
        this.callbacks.onSoundEvent?.(player.allIn ? 'allin' : 'chip');
        break;
      }

      case 'all-in': {
        markVpip();
        player.hudStats.aggressionActions += 1;
        const previousCurrentBet = this.currentBet;
        const before = player.chips;
        const maxDelta = maxTotalBet - player.currentBet;
        const paid = this.postChips(player, maxDelta);
        this.recomputePots();
        player.hasActed = true;
        if (player.currentBet > previousCurrentBet) {
          markPfr();
          const raiseDiff = player.currentBet - previousCurrentBet;
          this.currentBet = player.currentBet;
          if (raiseDiff >= this.minRaise || previousCurrentBet === 0) {
            this.minRaise = Math.max(this.minRaise, raiseDiff);
            for (const other of this.getSeatedPlayers()) {
              if (other.id !== player.id && !other.folded && !other.allIn && !other.eliminated) {
                other.hasActed = false;
              }
            }
          }
        }
        const isActualAllIn = player.allIn;
        player.lastAction = {
          type: isActualAllIn ? 'all-in' : 'raise',
          amount: player.currentBet,
          timestamp: Date.now(),
        };
        this.addLog(
          isActualAllIn
            ? `${player.name} shoves ALL-IN (+$${paid.toLocaleString()}, total $${player.currentBet.toLocaleString()})!`
            : `${player.name} bets MAX POT to $${player.currentBet.toLocaleString()}!`,
          'action'
        );
        this.recordTransaction({
          player,
          type: isActualAllIn ? 'ALL_IN' : 'RAISE',
          delta: -paid,
          balanceBefore: before,
          balanceAfter: player.chips,
          note: isActualAllIn
            ? `Shoved all-in for $${paid.toLocaleString()}`
            : `Pot-Limit max bet to $${player.currentBet.toLocaleString()}`,
        });
        this.callbacks.onSoundEvent?.(isActualAllIn ? 'allin' : 'chip');
        break;
      }

      default:
        return { ok: false, error: 'Unknown action.' };
    }

    this.clearTurnTimer();
    this.recomputePots();

    const contending = this.getContendingPlayers();
    if (contending.length === 1) {
      this.resolveUncontestedWin();
      return { ok: true };
    }

    this.advanceTurnOrStreet();
    return { ok: true };
  }

  private postAnte(player: InternalPlayer, amount: number): number {
    const actual = Math.min(Math.max(0, amount), player.chips);
    player.chips -= actual;
    player.totalContribution += actual;
    if (player.chips === 0) {
      player.allIn = true;
    }
    return actual;
  }

  private postChips(player: InternalPlayer, amount: number): number {
    const actual = Math.min(Math.max(0, amount), player.chips);
    player.chips -= actual;
    player.currentBet += actual;
    player.totalContribution += actual;
    if (player.chips === 0) {
      player.allIn = true;
    }
    return actual;
  }

  private getContendingPlayers(): InternalPlayer[] {
    return this.getSeatedPlayers().filter((p) => !p.folded && !p.eliminated);
  }

  private getActionablePlayers(): InternalPlayer[] {
    return this.getSeatedPlayers().filter((p) => !p.folded && !p.allIn && !p.eliminated);
  }

  private isBettingRoundComplete(): boolean {
    const actionable = this.getActionablePlayers();
    if (actionable.length === 0) return true;
    return actionable.every((p) => p.hasActed && p.currentBet === this.currentBet);
  }

  private shouldRunOutBoard(): boolean {
    const contending = this.getContendingPlayers();
    const actionable = this.getActionablePlayers();
    if (contending.length < 2) return false;
    if (actionable.length <= 1 && this.isBettingRoundComplete()) {
      return true;
    }
    return false;
  }

  private advanceTurnOrStreet(): void {
    if (this.isBettingRoundComplete()) {
      const needsPostFlopDiscard =
        this.phase === 'PREFLOP' && this.getDiscardTargetCount() > 0;
      if (this.shouldRunOutBoard() && !needsPostFlopDiscard) {
        this.activeSeatIndex = -1;
        this.turnDeadline = null;
        this.callbacks.onStateChange();
        this.runOutBoard();
        return;
      }
      this.advanceStreet();
      return;
    }

    const nextSeat = this.findNextActionableSeat(this.activeSeatIndex);
    if (nextSeat === -1) {
      this.advanceStreet();
      return;
    }

    this.setActiveSeat(nextSeat);
    this.callbacks.onStateChange();
  }

  private enterPineappleDiscardPhase(): void {
    const pending = this.getContendingPlayers().filter((p) => p.holeCards.length > 2);
    if (pending.length === 0) return;

    const dropCount = this.getDiscardTargetCount();
    for (const p of pending) {
      p.needsDiscardCount = Math.max(1, p.holeCards.length - 2);
      p.needsDiscard = p.needsDiscardCount > 0;
    }
    this.phase = 'DISCARD';
    this.activeSeatIndex = -1;
    this.clearTurnTimer();

    const modeName = this.settings.variant === 'irish_poker' ? 'Irish Poker' : 'Crazy Pineapple';
    this.addLog(
      `${modeName}: Each player must discard ${dropCount} hole ${dropCount > 1 ? 'cards' : 'card'}!`,
      'system'
    );

    if (!this.manualTiming) {
      const timeoutMs = this.settings.turnTimeoutSec * 1000;
      this.turnDeadline = Date.now() + timeoutMs;
      this.discardTimer = setTimeout(() => {
        this.discardTimer = null;
        if (this.phase !== 'DISCARD') return;
        for (const p of this.getContendingPlayers()) {
          while (p.needsDiscard && p.holeCards.length > 2) {
            const lowest = [...p.holeCards].sort((a, b) => a.rank - b.rank)[0];
            this.handleDiscard(p.id, lowest.id);
          }
        }
      }, timeoutMs);
    }

    this.callbacks.onStateChange();
  }

  private advanceStreet(): void {
    for (const p of this.getSeatedPlayers()) {
      p.currentBet = 0;
      p.hasActed = p.folded || p.allIn || p.eliminated;
      if (!p.folded && !p.allIn && !p.eliminated) {
        p.lastAction = undefined;
      }
    }
    this.currentBet = 0;
    this.minRaise = this.getEffectiveBigBlind();

    if (this.phase === 'PREFLOP') {
      this.phase = 'FLOP';
      this.deck.pop();
      const cardsNeededForFlop = Math.max(0, 3 - this.communityCards.length);
      for (let i = 0; i < cardsNeededForFlop; i++) {
        const nextCard = this.deck.pop();
        if (nextCard) this.communityCards.push(nextCard);
      }
      if (this.isDoubleBoard && this.secondBoardCards.length === 0 && this.deck.length >= 4) {
        this.deck.pop();
        this.secondBoardCards.push(this.deck.pop()!, this.deck.pop()!, this.deck.pop()!);
      }
      this.addLog(
        `Flop: ${this.communityCards.map((c) => c.id).join(' ')}${
          this.secondBoardCards.length > 0
            ? ` | B2: ${this.secondBoardCards.map((c) => c.id).join(' ')}`
            : ''
        }`,
        'deal'
      );
      this.callbacks.onSoundEvent?.('deal');

      // Crazy Pineapple (3→2) or Irish Poker (4→2) post-flop discard before Flop betting
      if (this.getDiscardTargetCount() > 0) {
        this.enterPineappleDiscardPhase();
        return;
      }
    } else if (this.phase === 'FLOP') {
      this.phase = 'TURN';
      this.deck.pop();
      const card = this.deck.pop()!;
      this.communityCards.push(card);
      let b2Txt = '';
      if (this.isDoubleBoard && this.secondBoardCards.length === 3 && this.deck.length >= 2) {
        this.deck.pop();
        const c2 = this.deck.pop()!;
        this.secondBoardCards.push(c2);
        b2Txt = ` | B2: ${c2.id}`;
      }
      this.addLog(`Turn: ${card.id}${b2Txt}`, 'deal');
      this.callbacks.onSoundEvent?.('deal');
    } else if (this.phase === 'TURN') {
      this.phase = 'RIVER';
      this.deck.pop();
      const card = this.deck.pop()!;
      this.communityCards.push(card);
      let b2Txt = '';
      if (this.isDoubleBoard && this.secondBoardCards.length === 4 && this.deck.length >= 2) {
        this.deck.pop();
        const c2 = this.deck.pop()!;
        this.secondBoardCards.push(c2);
        b2Txt = ` | B2: ${c2.id}`;
      }
      this.addLog(`River: ${card.id}${b2Txt}`, 'deal');
      this.callbacks.onSoundEvent?.('deal');
    } else if (this.phase === 'RIVER') {
      this.resolveShowdown();
      return;
    }

    if (this.shouldRunOutBoard()) {
      this.activeSeatIndex = -1;
      this.turnDeadline = null;
      this.callbacks.onStateChange();
      this.runOutBoard();
      return;
    }

    const firstSeat = this.findNextActionableSeat(this.dealerSeatIndex);
    if (firstSeat === -1) {
      this.resolveShowdown();
      return;
    }

    this.setActiveSeat(firstSeat);
    this.callbacks.onStateChange();
  }

  private computeRunoutEquities(): void {
    this.runoutEquities.clear();
    const contending = this.getContendingPlayers();
    if (contending.length < 2) return;

    const rules = this.getEffectiveRules();
    const needed = Math.max(0, 5 - this.communityCards.length);
    const wins = new Map<string, number>();
    for (const p of contending) wins.set(p.id, 0);

    const trials = needed === 0 ? 1 : 160;
    const pool = [...this.deck];

    for (let t = 0; t < trials; t++) {
      const simBoard = [...this.communityCards];
      if (needed > 0 && pool.length >= needed) {
        // Partial Fisher-Yates pick
        for (let k = 0; k < needed; k++) {
          const rIdx = k + Math.floor(Math.random() * (pool.length - k));
          const tmp = pool[k];
          pool[k] = pool[rIdx];
          pool[rIdx] = tmp;
          simBoard.push(pool[k]);
        }
      }

      let bestScore: number[] | null = null;
      let trialWinners: string[] = [];
      for (const p of contending) {
        const hand = evaluateHandForVariant(p.holeCards, simBoard, this.settings.variant, {
          holeCardsCount: rules.holeCards,
          deckType: rules.deckType,
        });
        if (!hand) continue;
        if (!bestScore) {
          bestScore = hand.score;
          trialWinners = [p.id];
        } else {
          const cmp = compareScores(hand.score, bestScore);
          if (cmp > 0) {
            bestScore = hand.score;
            trialWinners = [p.id];
          } else if (cmp === 0) {
            trialWinners.push(p.id);
          }
        }
      }

      if (trialWinners.length > 0) {
        const share = 1 / trialWinners.length;
        for (const wid of trialWinners) {
          wins.set(wid, (wins.get(wid) ?? 0) + share);
        }
      }
    }

    for (const p of contending) {
      const pct = Math.round(((wins.get(p.id) ?? 0) / trials) * 100);
      this.runoutEquities.set(p.id, pct);
    }

    // Update All-In EV Insurance Cash-Out offers when pre-river and enabled
    const mainPot = this.pots[0]?.amount ?? 0;
    const minPotForInsurance = this.getEffectiveBigBlind() * 4;
    for (const p of this.getSeatedPlayers()) {
      if (
        this.evInsuranceEnabled &&
        this.communityCards.length < 5 &&
        !p.folded &&
        !p.eliminated &&
        !p.evCashedOut &&
        mainPot >= minPotForInsurance
      ) {
        const eq = this.runoutEquities.get(p.id) ?? 0;
        const eligiblePot = this.pots
          .filter((pot) => pot.eligiblePlayerIds.includes(p.id))
          .reduce((sum, pot) => sum + pot.amount, 0);
        if (eq >= 50 && eq < 100 && eligiblePot >= minPotForInsurance) {
          p.evCashoutOffer = {
            amount: Math.max(1, Math.floor(eligiblePot * (eq / 100) * 0.96)),
            equityPct: eq,
            potShare: eligiblePot,
            accepted: false,
          };
        } else {
          p.evCashoutOffer = undefined;
        }
      } else if (!p.evCashedOut) {
        p.evCashoutOffer = undefined;
      }
    }
  }

  private runOutBoard(): void {
    this.isAllInRunout = true;
    const effectiveRunCount = this.isDoubleBoard ? 1 : this.runItCount;
    const ritPrefix =
      effectiveRunCount >= 2 && this.communityCards.length < 5
        ? [...this.communityCards]
        : null;
    this.computeRunoutEquities();
    this.callbacks.onStateChange();

    const getStepDelay = () => {
      const humanHasOffer = this.getSeatedPlayers().some(
        (p) => !p.isBot && p.evCashoutOffer && !p.evCashedOut
      );
      return humanHasOffer ? 2200 : RUNOUT_STEP_MS;
    };

    const dealNext = () => {
      if (this.isPaused) return;
      if (this.phase === 'RIVER') {
        if (ritPrefix && ritPrefix.length < 5) {
          const needed = 5 - ritPrefix.length;
          if (this.deck.length >= needed) {
            const extra: Card[] = [];
            for (let i = 0; i < needed; i++) {
              if (this.deck.length > needed - i) this.deck.pop();
              const c = this.deck.pop();
              if (c) extra.push(c);
            }
            if (extra.length === needed) {
              this.secondBoardCards = [...ritPrefix, ...extra];
              this.addLog(
                `⚡ RUN IT ${effectiveRunCount}× — Board 2: ${this.secondBoardCards.map((c) => c.id).join(' ')}`,
                'deal'
              );
            }
          }
          if (effectiveRunCount === 3 && this.deck.length >= needed) {
            const extra3: Card[] = [];
            for (let i = 0; i < needed; i++) {
              if (this.deck.length > needed - i) this.deck.pop();
              const c = this.deck.pop();
              if (c) extra3.push(c);
            }
            if (extra3.length === needed) {
              this.thirdBoardCards = [...ritPrefix, ...extra3];
              this.addLog(
                `⚡ RUN IT 3× — Board 3: ${this.thirdBoardCards.map((c) => c.id).join(' ')}`,
                'deal'
              );
            }
          }
        }
        this.isAllInRunout = false;
        this.runoutEquities.clear();
        this.resolveShowdown();
        return;
      }

      for (const p of this.getSeatedPlayers()) {
        p.currentBet = 0;
      }
      this.currentBet = 0;

      if (this.phase === 'PREFLOP') {
        this.phase = 'FLOP';
        this.deck.pop();
        const cardsNeededForFlop = Math.max(0, 3 - this.communityCards.length);
        for (let i = 0; i < cardsNeededForFlop; i++) {
          const nextCard = this.deck.pop();
          if (nextCard) this.communityCards.push(nextCard);
        }
        if (this.isDoubleBoard && this.secondBoardCards.length === 0 && this.deck.length >= 4) {
          this.deck.pop();
          this.secondBoardCards.push(this.deck.pop()!, this.deck.pop()!, this.deck.pop()!);
        }
        this.addLog(`Flop: ${this.communityCards.map((c) => c.id).join(' ')}`, 'deal');
        if (this.getDiscardTargetCount() > 0) {
          this.callbacks.onSoundEvent?.('deal');
          this.enterPineappleDiscardPhase();
          return;
        }
      } else if (this.phase === 'FLOP') {
        this.phase = 'TURN';
        this.deck.pop();
        const c = this.deck.pop()!;
        this.communityCards.push(c);
        if (this.isDoubleBoard && this.secondBoardCards.length === 3 && this.deck.length >= 2) {
          this.deck.pop();
          this.secondBoardCards.push(this.deck.pop()!);
        }
        this.addLog(`Turn: ${c.id}`, 'deal');
      } else if (this.phase === 'TURN') {
        this.phase = 'RIVER';
        this.deck.pop();
        const c = this.deck.pop()!;
        this.communityCards.push(c);
        if (this.isDoubleBoard && this.secondBoardCards.length === 4 && this.deck.length >= 2) {
          this.deck.pop();
          this.secondBoardCards.push(this.deck.pop()!);
        }
        this.addLog(`River: ${c.id}`, 'deal');
      }

      this.computeRunoutEquities();
      this.callbacks.onSoundEvent?.('deal');
      this.callbacks.onStateChange();

      if (this.manualTiming) {
        dealNext();
      } else {
        this.runoutTimer = setTimeout(dealNext, getStepDelay());
      }
    };

    if (this.manualTiming) {
      dealNext();
    } else {
      this.runoutTimer = setTimeout(dealNext, getStepDelay());
    }
  }

  public recomputePots(): void {
    const contributors = this.getSeatedPlayers().filter((p) => p.totalContribution > 0);
    if (contributors.length === 0) {
      this.pots = [];
      return;
    }

    const levels = Array.from(new Set(contributors.map((p) => p.totalContribution))).sort(
      (a, b) => a - b
    );

    const rawPots: Pot[] = [];
    let prevLevel = 0;

    for (const level of levels) {
      let sliceAmount = 0;
      const eligibleIds: string[] = [];

      for (const p of contributors) {
        const contribInSlice =
          Math.min(p.totalContribution, level) - Math.min(p.totalContribution, prevLevel);
        if (contribInSlice > 0) {
          sliceAmount += contribInSlice;
        }
        if (!p.folded && !p.eliminated && p.totalContribution >= level) {
          eligibleIds.push(p.id);
        }
      }

      if (sliceAmount > 0) {
        const last = rawPots[rawPots.length - 1];
        if (
          last &&
          last.eligiblePlayerIds.length === eligibleIds.length &&
          last.eligiblePlayerIds.every((id, idx) => id === eligibleIds[idx])
        ) {
          last.amount += sliceAmount;
        } else {
          rawPots.push({
            amount: sliceAmount,
            eligiblePlayerIds: eligibleIds,
          });
        }
      }
      prevLevel = level;
    }

    this.pots = rawPots;
  }

  private processEliminations(knockoutHunter?: InternalPlayer | null): void {
    let anyEliminated = false;
    const { mysteryBountyAmount } = this.getEffectiveRules();
    const spinBoost = this.spinMultiplier > 1 ? this.spinMultiplier : 1;

    for (const p of this.getSeatedPlayers()) {
      // Auto-replenish exclusive Founder Unlimited Bankroll so Founder never busts out
      if (p.unlimitedBankroll && !p.isBot && p.chips < FOUNDER_UNLIMITED_STACK) {
        p.chips = FOUNDER_UNLIMITED_STACK;
        p.eliminated = false;
        p.eliminatedAtHand = undefined;
        continue;
      }
      if (!p.eliminated && p.chips <= 0) {
        p.chips = 0;
        p.eliminated = true;
        p.eliminatedAtHand = this.handNumber;
        p.sittingOut = true;
        p.folded = true;
        p.allIn = false;
        p.needsDiscard = false;
        anyEliminated = true;
        this.addLog(`☠ ${p.name} has $0 remaining and is ELIMINATED!`, 'elimination');
        this.recordTransaction({
          player: p,
          type: 'ELIMINATED',
          delta: 0,
          balanceBefore: 0,
          balanceAfter: 0,
          note: `Busted out on Hand #${this.handNumber}`,
          street: 'SHOWDOWN',
        });

        // Award Mystery Bounty Chest when enabled
        if (mysteryBountyAmount > 0 && knockoutHunter && knockoutHunter.id !== p.id) {
          const tiers = [
            { tier: 'SILVER' as const, mult: 0.5 },
            { tier: 'SILVER' as const, mult: 0.5 },
            { tier: 'GOLD' as const, mult: 1 },
            { tier: 'GOLD' as const, mult: 1.5 },
            { tier: 'ROYAL' as const, mult: 2.5 },
          ];
          const drawn = tiers[crypto.randomInt(0, tiers.length)];
          const bonus = Math.round(mysteryBountyAmount * drawn.mult * spinBoost);
          const before = knockoutHunter.chips;
          knockoutHunter.chips += bonus;
          knockoutHunter.hudStats.knockouts += 1;
          knockoutHunter.hudStats.bountiesWon += bonus;

          this.bountyEvent = {
            id: crypto.randomUUID(),
            winnerId: knockoutHunter.id,
            winnerName: knockoutHunter.name,
            victimName: p.name,
            amount: bonus,
            tier: drawn.tier,
          };
          this.addLog(
            `💎 MYSTERY BOUNTY (${drawn.tier}): ${knockoutHunter.name} knocked out ${p.name} for +$${bonus.toLocaleString()}!`,
            'win'
          );
          this.recordTransaction({
            player: knockoutHunter,
            type: 'BOUNTY_WIN',
            delta: bonus,
            balanceBefore: before,
            balanceAfter: knockoutHunter.chips,
            note: `${drawn.tier} Bounty Chest (KO ${p.name})`,
            street: 'SHOWDOWN',
          });
        }
      }
    }
    if (anyEliminated) {
      this.callbacks.onSoundEvent?.('eliminate');
    }
  }

  /**
   * Rabbit Hunt: exposes remaining undealt board cards up to 5 during Showdown
   * so players can see what would have come on Turn/River.
   */
  public rabbitHunt(): { ok: boolean; error?: string; cards?: Card[] } {
    if (!this.getEffectiveRules().rabbitHuntEnabled) {
      return { ok: false, error: 'Rabbit Hunt is disabled on this table.' };
    }
    if (this.phase !== 'SHOWDOWN') {
      return { ok: false, error: 'Rabbit Hunt is only available after a hand finishes.' };
    }
    if (this.communityCards.length >= 5) {
      return { ok: false, error: 'Full 5-card board was already dealt.' };
    }
    if (this.rabbitCards.length > 0) {
      return { ok: true, cards: this.rabbitCards };
    }

    const needed = 5 - this.communityCards.length;
    const revealed: Card[] = [];
    for (let i = 0; i < needed; i++) {
      if (this.deck.length > 1) this.deck.pop(); // simulate burn
      const card = this.deck.pop();
      if (card) revealed.push(card);
    }
    this.rabbitCards = revealed;
    if (revealed.length > 0) {
      this.addLog(`🐇 Rabbit Hunt revealed: ${revealed.map((c) => c.id).join(' ')}`, 'deal');
      this.callbacks.onSoundEvent?.('deal');
      this.callbacks.onStateChange();
    }
    return { ok: true, cards: revealed };
  }

  /**
   * Rebuy: lets an eliminated player reload a fresh starting stack and rejoin next hand.
   */
  public rebuyPlayer(playerId: string): { ok: boolean; error?: string } {
    const player = this.getPlayerById(playerId);
    if (!player) return { ok: false, error: 'You are not seated at this table.' };
    if (!player.eliminated && player.chips > 0) {
      return { ok: false, error: 'Rebuy is only available when your stack reaches $0.' };
    }

    const amount = this.settings.startingChips;
    player.chips = amount;
    player.startingChips += amount;
    player.eliminated = false;
    player.eliminatedAtHand = undefined;
    player.sittingOut = false;
    player.folded = this.phase !== 'WAITING' && this.phase !== 'SHOWDOWN';
    player.allIn = false;
    player.timeBankSec = 30;
    this.champion = null;

    this.addLog(`♻ ${player.name} rebought for $${amount.toLocaleString()}!`, 'system');
    this.recordTransaction({
      player,
      type: 'REBUY',
      delta: amount,
      balanceBefore: 0,
      balanceAfter: amount,
      note: 'Stack Rebuy — Rejoining Next Hand',
      street: 'SYSTEM',
    });
    this.callbacks.onSoundEvent?.('chip');
    this.callbacks.onStateChange();

    if (
      (this.phase === 'WAITING' || this.phase === 'SHOWDOWN') &&
      this.getEligibleForNextHand().length >= 2 &&
      !this.manualTiming &&
      !this.nextHandTimer
    ) {
      this.scheduleNextHand(2200);
    }
    return { ok: true };
  }

  private checkForChampion(): void {
    const seated = this.getSeatedPlayers();
    const survivors = seated.filter((p) => !p.eliminated && p.chips > 0);
    const eliminatedCount = seated.filter((p) => p.eliminated).length;

    if (this.handNumber > 0 && eliminatedCount > 0 && survivors.length === 1) {
      const champ = survivors[0];
      this.champion = {
        playerId: champ.id,
        playerName: champ.name,
        avatar: champ.avatar,
        chips: champ.chips,
      };
      this.addLog(
        `👑 ${champ.name} is the TABLE CHAMPION with $${champ.chips.toLocaleString()}!`,
        'win'
      );
    }
  }

  private resolveUncontestedWin(): void {
    this.phase = 'SHOWDOWN';
    this.activeSeatIndex = -1;
    this.turnDeadline = null;
    this.recomputePots();

    const winner = this.getContendingPlayers()[0];
    const totalPot = this.pots.reduce((acc, pot) => acc + pot.amount, 0);

    if (winner && totalPot > 0) {
      const before = winner.chips;
      winner.chips += totalPot;
      this.winners = [
        {
          playerId: winner.id,
          seatIndex: winner.seatIndex,
          playerName: winner.name,
          amountWon: totalPot,
          potIndex: 0,
        },
      ];
      this.addLog(
        `${winner.name} wins $${totalPot.toLocaleString()} (all others folded).`,
        'win'
      );
      this.recordTransaction({
        player: winner,
        type: 'POT_WIN',
        delta: totalPot,
        balanceBefore: before,
        balanceAfter: winner.chips,
        note: 'Uncontested pot (all opponents folded)',
        street: 'SHOWDOWN',
      });
      this.callbacks.onSoundEvent?.('win');
      this.badBeatJackpot += Math.max(5, Math.floor(totalPot * 0.02));
      this.maybeAwardSevenDeuceBounty(winner);
      this.processSquidProgress([winner.id]);
      this.updateWinStreaks([winner.id]);
    }

    this.processEliminations(winner);
    this.checkForChampion();
    this.callbacks.onStateChange();

    if (!this.manualTiming && !this.champion && !this.isPaused) {
      this.scheduleNextHand(SHOWDOWN_DELAY_MS - 1400);
    }
  }

  private resolveShowdown(): void {
    this.phase = 'SHOWDOWN';
    this.activeSeatIndex = -1;
    this.turnDeadline = null;
    this.recomputePots();

    const contending = this.getContendingPlayers();

    const rules = this.getEffectiveRules();
    const isRunItTwice = this.secondBoardCards.length === 5;
    const isRunItThrice = isRunItTwice && this.thirdBoardCards.length === 5;
    const evalMap1 = new Map<string, EvaluatedHand>();
    const evalMap2 = new Map<string, EvaluatedHand>();
    const evalMap3 = new Map<string, EvaluatedHand>();

    for (const p of contending) {
      const evaluated1 = evaluateHandForVariant(
        p.holeCards,
        this.communityCards,
        this.settings.variant,
        { holeCardsCount: rules.holeCards, deckType: rules.deckType }
      );
      if (evaluated1) {
        p.revealedHand = evaluated1;
        evalMap1.set(p.id, evaluated1);
      }
      if (isRunItTwice) {
        const evaluated2 = evaluateHandForVariant(
          p.holeCards,
          this.secondBoardCards,
          this.settings.variant,
          { holeCardsCount: rules.holeCards, deckType: rules.deckType }
        );
        if (evaluated2) {
          evalMap2.set(p.id, evaluated2);
        }
      }
      if (isRunItThrice) {
        const evaluated3 = evaluateHandForVariant(
          p.holeCards,
          this.thirdBoardCards,
          this.settings.variant,
          { holeCardsCount: rules.holeCards, deckType: rules.deckType }
        );
        if (evaluated3) {
          evalMap3.set(p.id, evaluated3);
        }
      }
    }

    const winnersList: ShowdownWinner[] = [];
    const highlightCardSet = new Set<string>();

    const awardBoardSlice = (
      sliceAmount: number,
      eligiblePlayers: InternalPlayer[],
      evalMap: Map<string, EvaluatedHand>,
      potIdx: number,
      boardIdx?: 1 | 2 | 3
    ) => {
      if (sliceAmount <= 0 || eligiblePlayers.length === 0) return;

      let bestScore: number[] | null = null;
      let potWinners: InternalPlayer[] = [];

      for (const p of eligiblePlayers) {
        const hand = evalMap.get(p.id);
        if (!hand) continue;
        if (!bestScore) {
          bestScore = hand.score;
          potWinners = [p];
        } else {
          const cmp = compareScores(hand.score, bestScore);
          if (cmp > 0) {
            bestScore = hand.score;
            potWinners = [p];
          } else if (cmp === 0) {
            potWinners.push(p);
          }
        }
      }

      if (potWinners.length === 0) return;

      potWinners.sort((a, b) => {
        const distA = (a.seatIndex - this.dealerSeatIndex + MAX_SEATS) % MAX_SEATS || MAX_SEATS;
        const distB = (b.seatIndex - this.dealerSeatIndex + MAX_SEATS) % MAX_SEATS || MAX_SEATS;
        return distA - distB;
      });

      const share = Math.floor(sliceAmount / potWinners.length);
      let remainder = sliceAmount % potWinners.length;

      for (const w of potWinners) {
        const award = share + (remainder > 0 ? 1 : 0);
        if (remainder > 0) remainder--;
        const hand = evalMap.get(w.id);
        if (hand && (!boardIdx || boardIdx === 1)) {
          for (const c of hand.bestFive) {
            highlightCardSet.add(c.id);
          }
        }
        // If player already locked EV Insurance Cash-Out during the runout, they keep their cash-out payout instead of double-collecting
        if (w.evCashedOut) {
          winnersList.push({
            playerId: w.id,
            seatIndex: w.seatIndex,
            playerName: w.name,
            amountWon: w.evCashoutOffer?.amount ?? 0,
            hand,
            potIndex: potIdx,
            boardIndex: boardIdx,
          });
          this.addLog(
            `🛡️ ${w.name} won board with ${hand?.description ?? 'best hand'} (already settled via EV Cash-Out).`,
            'win'
          );
          continue;
        }
        const before = w.chips;
        w.chips += award;
        winnersList.push({
          playerId: w.id,
          seatIndex: w.seatIndex,
          playerName: w.name,
          amountWon: award,
          hand,
          potIndex: potIdx,
          boardIndex: boardIdx,
        });

        const potLabel = potIdx === 0 ? 'main pot' : `side pot #${potIdx}`;
        const runTag = boardIdx ? ` [Run ${boardIdx}]` : '';
        this.addLog(
          `${w.name} wins $${award.toLocaleString()} (${potLabel}${runTag}) with ${hand?.description ?? 'best hand'}!`,
          'win'
        );
        this.recordTransaction({
          player: w,
          type: potIdx === 0 ? 'POT_WIN' : 'SIDE_POT_WIN',
          delta: award,
          balanceBefore: before,
          balanceAfter: w.chips,
          note: `Won ${potLabel}${runTag} — ${hand?.description ?? 'Best Hand'}`,
          street: 'SHOWDOWN',
        });
      }
    };

    this.pots.forEach((pot, potIdx) => {
      const eligiblePlayers = pot.eligiblePlayerIds
        .map((id) => this.getPlayerById(id))
        .filter((p): p is InternalPlayer => p !== null && !p.folded && !p.eliminated);

      if (eligiblePlayers.length === 0) return;

      if (eligiblePlayers.length === 1) {
        const sole = eligiblePlayers[0];
        const before = sole.chips;
        sole.chips += pot.amount;
        winnersList.push({
          playerId: sole.id,
          seatIndex: sole.seatIndex,
          playerName: sole.name,
          amountWon: pot.amount,
          hand: evalMap1.get(sole.id),
          potIndex: potIdx,
        });
        this.recordTransaction({
          player: sole,
          type: 'UNCALLED_RETURN',
          delta: pot.amount,
          balanceBefore: before,
          balanceAfter: sole.chips,
          note: 'Uncalled excess bet returned',
          street: 'SHOWDOWN',
        });
        return;
      }

      if (isRunItThrice) {
        const part1 = Math.ceil(pot.amount / 3);
        const rem = pot.amount - part1;
        const part2 = Math.ceil(rem / 2);
        const part3 = rem - part2;
        awardBoardSlice(part1, eligiblePlayers, evalMap1, potIdx, 1);
        awardBoardSlice(part2, eligiblePlayers, evalMap2, potIdx, 2);
        awardBoardSlice(part3, eligiblePlayers, evalMap3, potIdx, 3);
      } else if (isRunItTwice) {
        const half1 = Math.ceil(pot.amount / 2);
        const half2 = pot.amount - half1;
        awardBoardSlice(half1, eligiblePlayers, evalMap1, potIdx, 1);
        awardBoardSlice(half2, eligiblePlayers, evalMap2, potIdx, 2);
      } else {
        awardBoardSlice(pot.amount, eligiblePlayers, evalMap1, potIdx);
      }
    });

    this.winners = winnersList;
    this.winningCardIds = Array.from(highlightCardSet);
    this.callbacks.onSoundEvent?.('win');

    const totalHandPot = this.pots.reduce((sum, p) => sum + p.amount, 0);
    this.badBeatJackpot += Math.max(5, Math.floor(totalHandPot * 0.02));
    this.maybeTriggerBadBeatJackpot(contending, evalMap1);

    const mainWinner = winnersList[0] ? this.getPlayerById(winnersList[0].playerId) : null;
    if (mainWinner) {
      this.maybeAwardSevenDeuceBounty(mainWinner);
    }
    const uniqueWinnerIds = Array.from(new Set(winnersList.map((w) => w.playerId)));
    this.processSquidProgress(uniqueWinnerIds);
    this.updateWinStreaks(uniqueWinnerIds);
    this.processEliminations(mainWinner);
    this.checkForChampion();
    this.callbacks.onStateChange();

    if (!this.manualTiming && !this.champion && !this.isPaused) {
      this.scheduleNextHand(SHOWDOWN_DELAY_MS);
    }
  }

  /**
   * Progressive Table Bad Beat Jackpot:
   * Triggers when a losing showdown hand is Aces Full of Tens (or stronger: Quads / Straight Flush)
   * beaten by an even stronger hand on Board 1. Splits 50% Loser / 25% Winner / 25% Table Share!
   */
  private maybeTriggerBadBeatJackpot(
    contending: InternalPlayer[],
    evalMap: Map<string, EvaluatedHand>
  ): void {
    if (contending.length < 2 || this.badBeatJackpot < 1000) return;
    const ranked = contending
      .map((p) => ({ player: p, hand: evalMap.get(p.id) }))
      .filter((x): x is { player: InternalPlayer; hand: EvaluatedHand } => Boolean(x.hand))
      .sort((a, b) => compareScores(b.hand.score, a.hand.score));

    if (ranked.length < 2) return;
    const top = ranked[0];
    // Find the strongest strictly-losing hand (not tied with top)
    const runnerUp = ranked.find((r) => compareScores(top.hand.score, r.hand.score) > 0);
    if (!runnerUp) return;

    const qualifies =
      runnerUp.hand.rankValue >= 7 ||
      (runnerUp.hand.rankValue === 6 &&
        runnerUp.hand.score[1] === 14 &&
        (runnerUp.hand.score[2] ?? 0) >= 10);

    if (!qualifies) return;

    const pool = this.badBeatJackpot;
    const loserShare = Math.floor(pool * 0.5);
    const winnerShare = Math.floor(pool * 0.25);
    const others = this.getSeatedPlayers().filter(
      (p) => !p.eliminated && p.id !== runnerUp.player.id && p.id !== top.player.id
    );
    const tablePool = pool - loserShare - winnerShare;
    const tableShareEach = others.length > 0 ? Math.floor(tablePool / others.length) : 0;

    const lBefore = runnerUp.player.chips;
    runnerUp.player.chips += loserShare;
    this.recordTransaction({
      player: runnerUp.player,
      type: 'BAD_BEAT_JACKPOT',
      delta: loserShare,
      balanceBefore: lBefore,
      balanceAfter: runnerUp.player.chips,
      note: `BAD BEAT JACKPOT (50% Loser Share — ${runnerUp.hand.description})`,
      street: 'SHOWDOWN',
    });

    const wBefore = top.player.chips;
    top.player.chips += winnerShare;
    this.recordTransaction({
      player: top.player,
      type: 'BAD_BEAT_JACKPOT',
      delta: winnerShare,
      balanceBefore: wBefore,
      balanceAfter: top.player.chips,
      note: `BAD BEAT JACKPOT (25% Winner Share — ${top.hand.description})`,
      street: 'SHOWDOWN',
    });

    for (const o of others) {
      if (tableShareEach <= 0) continue;
      const oBefore = o.chips;
      o.chips += tableShareEach;
      this.recordTransaction({
        player: o,
        type: 'BAD_BEAT_JACKPOT',
        delta: tableShareEach,
        balanceBefore: oBefore,
        balanceAfter: o.chips,
        note: 'BAD BEAT JACKPOT Table Share',
        street: 'SHOWDOWN',
      });
    }

    this.badBeatEvent = {
      id: crypto.randomUUID(),
      loserId: runnerUp.player.id,
      loserName: runnerUp.player.name,
      loserHandDesc: runnerUp.hand.description,
      winnerId: top.player.id,
      winnerName: top.player.name,
      winnerHandDesc: top.hand.description,
      totalPool: pool,
      loserShare,
      winnerShare,
      tableShareEach,
    };
    this.badBeatJackpot = 10000;
    this.addLog(
      `💥 BAD BEAT JACKPOT ($${pool.toLocaleString()})! ${runnerUp.player.name}'s ${runnerUp.hand.description} beaten by ${top.player.name}'s ${top.hand.description}!`,
      'win'
    );
  }

  /**
   * High-Stakes Stand-Up / Squid Game Side-Game:
   * Winners drop their Squid and become Safe. When only 1 active player still holds a Squid,
   * they pay a 3×BB Squid Penalty split among all Safe players, then a fresh Squid Round begins!
   */
  private processSquidProgress(winnerIds: string[]): void {
    if (!this.squidGameEnabled || winnerIds.length === 0) return;
    for (const wid of winnerIds) {
      const p = this.getPlayerById(wid);
      if (p) p.hasSquid = false;
    }

    const active = this.getSeatedPlayers().filter((p) => !p.eliminated && !p.sittingOut && p.chips > 0);
    if (active.length < 2) return;

    const remainingSquids = active.filter((p) => p.hasSquid);
    const safePlayers = active.filter((p) => !p.hasSquid);
    if (remainingSquids.length === 1 && safePlayers.length >= 1) {
      const loser = remainingSquids[0];
      const penaltyTarget = this.getEffectiveBigBlind() * 3;
      const paid = Math.min(loser.chips, penaltyTarget);
      if (paid > 0) {
        const lBefore = loser.chips;
        loser.chips -= paid;
        this.recordTransaction({
          player: loser,
          type: 'SQUID_PENALTY',
          delta: -paid,
          balanceBefore: lBefore,
          balanceAfter: loser.chips,
          note: `Last Squid Penalty (${safePlayers.length} Safe players)`,
          street: 'SHOWDOWN',
        });

        const share = Math.floor(paid / safePlayers.length);
        let rem = paid % safePlayers.length;
        for (const s of safePlayers) {
          const bonus = share + (rem > 0 ? 1 : 0);
          if (rem > 0) rem--;
          const sBefore = s.chips;
          s.chips += bonus;
          this.recordTransaction({
            player: s,
            type: 'SQUID_PENALTY',
            delta: bonus,
            balanceBefore: sBefore,
            balanceAfter: s.chips,
            note: `Squid Game Safe Share (from ${loser.name})`,
            street: 'SHOWDOWN',
          });
        }

        this.squidEvent = {
          id: crypto.randomUUID(),
          loserId: loser.id,
          loserName: loser.name,
          penaltyPaid: paid,
          safeWinnersCount: safePlayers.length,
        };
        this.addLog(
          `🦑 SQUID GAME! ${loser.name} was last standing — paid $${paid.toLocaleString()} split across ${safePlayers.length} Safe players!`,
          'win'
        );
      }
      // Reset all active players for a fresh Squid Round
      for (const p of active) {
        p.hasSquid = true;
      }
    }
  }

  private isSevenDeuceHand(cards: Card[]): boolean {
    if (cards.length !== 2) return false;
    const r0 = cards[0].rank;
    const r1 = cards[1].rank;
    return (r0 === 7 && r1 === 2) || (r0 === 2 && r1 === 7);
  }

  /**
   * High-Stakes 7-2 Bounty Side-Game:
   * If enabled and the pot winner holds 7-2 (even via uncontested bluff!),
   * automatically reveals 7-2 and collects 2×BB from every other active player in the hand.
   */
  private maybeAwardSevenDeuceBounty(winner: InternalPlayer): void {
    if (!this.sevenDeuceBounty || !this.isSevenDeuceHand(winner.holeCards)) return;

    const bountyPerPlayer = this.getEffectiveBigBlind() * 2;
    let totalCollected = 0;

    for (const p of this.getSeatedPlayers()) {
      if (p.id === winner.id || p.eliminated || !this.dealtInHandIds.has(p.id) || p.chips <= 0) {
        continue;
      }
      const paid = Math.min(p.chips, bountyPerPlayer);
      if (paid <= 0) continue;
      const payerBefore = p.chips;
      p.chips -= paid;
      totalCollected += paid;
      this.recordTransaction({
        player: p,
        type: 'SEVEN_DEUCE_BOUNTY',
        delta: -paid,
        balanceBefore: payerBefore,
        balanceAfter: p.chips,
        note: `Paid 7-2 Bounty to ${winner.name}`,
        street: 'SHOWDOWN',
      });
    }

    if (totalCollected > 0) {
      winner.shownCards = true;
      const winBefore = winner.chips;
      winner.chips += totalCollected;
      winner.hudStats.bountiesWon += totalCollected;
      this.sevenDeuceEvent = {
        id: crypto.randomUUID(),
        winnerId: winner.id,
        winnerName: winner.name,
        totalBounty: totalCollected,
        perPlayer: bountyPerPlayer,
        handCards: [...winner.holeCards],
      };
      this.recordTransaction({
        player: winner,
        type: 'SEVEN_DEUCE_BOUNTY',
        delta: totalCollected,
        balanceBefore: winBefore,
        balanceAfter: winner.chips,
        note: `7-2 Game Bounty Collected ($${bountyPerPlayer.toLocaleString()}/player)`,
        street: 'SHOWDOWN',
      });
      this.addLog(
        `🔥 7-2 BOUNTY! ${winner.name} flashed ${winner.holeCards.map((c) => c.id).join(' ')} and collected $${totalCollected.toLocaleString()}!`,
        'win'
      );
    }
  }

  /**
   * Lock All-In EV Equity Cash-Out during an active pre-river All-In runout.
   */
  public claimEvCashout(playerId: string): { ok: boolean; amount?: number; error?: string } {
    if (!this.isAllInRunout || !this.evInsuranceEnabled) {
      return { ok: false, error: 'EV Cash-Out is only available during an eligible All-In runout.' };
    }
    const player = this.getPlayerById(playerId);
    if (!player || !player.evCashoutOffer || player.evCashedOut) {
      return { ok: false, error: 'No active EV Cash-Out offer available.' };
    }
    const amount = player.evCashoutOffer.amount;
    const eq = player.evCashoutOffer.equityPct;
    const before = player.chips;
    player.chips += amount;
    player.evCashedOut = true;
    player.evCashoutOffer = { ...player.evCashoutOffer, accepted: true };
    player.lastAction = { type: 'cashout', amount, timestamp: Date.now() };

    this.recordTransaction({
      player,
      type: 'EV_CASHOUT',
      delta: amount,
      balanceBefore: before,
      balanceAfter: player.chips,
      note: `Locked All-In EV Cash-Out (${eq}% equity)`,
      street: this.phase,
    });
    this.addLog(
      `🛡️ ${player.name} locked All-In EV Cash-Out for $${amount.toLocaleString()} (${eq}% equity)!`,
      'win'
    );
    this.callbacks.onSoundEvent?.('chip');
    this.callbacks.onStateChange();
    return { ok: true, amount };
  }

  /**
   * QoL Top-Up: reloads a short-stacked seated player back to startingChips between hands.
   */
  public topUpPlayer(playerId: string): { ok: boolean; added?: number; error?: string } {
    const player = this.getPlayerById(playerId);
    if (!player) return { ok: false, error: 'Seat not found.' };
    const inLivePot =
      this.phase !== 'WAITING' &&
      this.phase !== 'SHOWDOWN' &&
      !player.folded &&
      !player.eliminated;
    if (inLivePot) {
      return { ok: false, error: 'Top-up is available between hands or after folding.' };
    }
    const target = this.settings.startingChips;
    if (player.chips >= target) {
      return { ok: false, error: 'Stack is already at or above starting chips.' };
    }
    const before = player.chips;
    const added = target - before;
    player.chips = target;
    player.eliminated = false;
    player.eliminatedAtHand = undefined;
    player.timeBankSec = 30;
    this.recordTransaction({
      player,
      type: 'TOP_UP',
      delta: added,
      balanceBefore: before,
      balanceAfter: player.chips,
      note: `Auto / Instant Top-Up to $${target.toLocaleString()}`,
      street: 'SYSTEM',
    });
    this.addLog(
      `💎 ${player.name} topped up +$${added.toLocaleString()} (stack $${target.toLocaleString()}).`,
      'system'
    );
    this.callbacks.onSoundEvent?.('chip');
    this.callbacks.onStateChange();
    return { ok: true, added };
  }

  private updateWinStreaks(winnerIds: string[]): void {
    const winnerSet = new Set(winnerIds);
    for (const p of this.getSeatedPlayers()) {
      if (!this.dealtInHandIds.has(p.id)) continue;
      if (winnerSet.has(p.id)) {
        p.winStreak = (p.winStreak ?? 0) + 1;
      } else {
        p.winStreak = 0;
      }
    }
  }

  /**
   * Exclusive Founder Unlimited Bankroll activation / toggle for the owner alone.
   */
  public setFounderUnlimited(
    playerId: string,
    enabled: boolean
  ): { ok: boolean; unlimited?: boolean; error?: string } {
    const player = this.getPlayerById(playerId);
    if (!player || player.isBot) {
      return { ok: false, error: 'You must be seated at the table.' };
    }
    const before = player.chips;
    player.unlimitedBankroll = enabled;
    if (enabled) {
      player.chips = Math.max(player.chips, FOUNDER_UNLIMITED_STACK);
      player.eliminated = false;
      player.eliminatedAtHand = undefined;
      player.sittingOut = false;
      player.timeBankSec = 30;
      this.champion = null;
      this.recordTransaction({
        player,
        type: 'FOUNDER_MINT',
        delta: Math.max(0, player.chips - before),
        balanceBefore: before,
        balanceAfter: player.chips,
        note: '∞ Founder Unlimited Bankroll Activated',
        street: 'SYSTEM',
      });
      this.addLog(`∞ ${player.name} unlocked Founder Unlimited Vault!`, 'system');
    } else if (this.phase === 'WAITING' || this.phase === 'SHOWDOWN') {
      player.chips = this.settings.startingChips;
      this.addLog(`${player.name} switched to standard $${this.settings.startingChips.toLocaleString()} stack.`, 'system');
    }
    this.callbacks.onSoundEvent?.('chip');
    this.callbacks.onStateChange();
    return { ok: true, unlimited: enabled };
  }

  /**
   * Exclusive Founder Instant Chip Mint (+custom amount into seated stack).
   */
  public founderMintChips(
    playerId: string,
    amount: number
  ): { ok: boolean; chips?: number; error?: string } {
    const player = this.getPlayerById(playerId);
    if (!player || player.isBot) {
      return { ok: false, error: 'You must be seated at the table.' };
    }
    const safeAdd = Math.max(1000, Math.min(50_000_000, Math.floor(amount)));
    const before = player.chips;
    player.chips += safeAdd;
    player.unlimitedBankroll = true;
    player.eliminated = false;
    player.eliminatedAtHand = undefined;
    this.recordTransaction({
      player,
      type: 'FOUNDER_MINT',
      delta: safeAdd,
      balanceBefore: before,
      balanceAfter: player.chips,
      note: `∞ Founder Vault Mint (+$${safeAdd.toLocaleString()})`,
      street: 'SYSTEM',
    });
    this.addLog(`∞ ${player.name} minted +$${safeAdd.toLocaleString()} from Founder Vault.`, 'system');
    this.callbacks.onSoundEvent?.('chip');
    this.callbacks.onStateChange();
    return { ok: true, chips: player.chips };
  }

  public setStraddleEnabled(enabled: boolean): void {
    this.straddleEnabled = enabled;
    this.addLog(
      `⚡ Live 2×BB UTG Straddle ${enabled ? 'ENABLED' : 'DISABLED'} (takes effect next hand).`,
      'system'
    );
    this.callbacks.onStateChange();
  }

  public setSevenDeuceBounty(enabled: boolean): void {
    this.sevenDeuceBounty = enabled;
    this.addLog(
      `🔥 7-2 Bounty Side-Game ${enabled ? 'ENABLED (2×BB per opponent!)' : 'DISABLED'}.`,
      'system'
    );
    this.callbacks.onStateChange();
  }

  public setEvInsuranceEnabled(enabled: boolean): void {
    this.evInsuranceEnabled = enabled;
    this.addLog(
      `🛡️ All-In EV Cash-Out Insurance ${enabled ? 'ENABLED' : 'DISABLED'}.`,
      'system'
    );
    this.callbacks.onStateChange();
  }

  public setBotDifficulty(level: BotDifficulty): void {
    this.botDifficulty = level;
    const label = level === 'rookie' ? 'Rookie' : level === 'shark' ? 'Apex GTO Shark' : 'Balanced TAG';
    this.addLog(`🤖 Bot AI Difficulty set to ${label}.`, 'system');
    this.callbacks.onStateChange();
  }

  public updateBlinds(smallBlind: number, bigBlind: number): { ok: boolean; error?: string } {
    const sb = Math.max(5, Math.min(5000, Math.floor(smallBlind)));
    const bb = Math.max(sb * 2, Math.min(10000, Math.floor(bigBlind)));
    this.settings.smallBlind = sb;
    this.settings.bigBlind = bb;
    this.addLog(
      `📈 Host updated table blinds to $${sb.toLocaleString()}/$${bb.toLocaleString()} (next hand).`,
      'system'
    );
    this.callbacks.onStateChange();
    return { ok: true };
  }

  public setPaused(paused: boolean): void {
    if (this.isPaused === paused) return;
    this.isPaused = paused;
    if (paused) {
      if (this.turnDeadline) {
        this.pausedRemainingTurnMs = Math.max(3000, this.turnDeadline - Date.now());
      } else {
        this.pausedRemainingTurnMs = null;
      }
      this.clearAllTimers();
      this.turnDeadline = null;
      this.addLog('⏸️ Table PAUSED by Host.', 'system');
      this.callbacks.onStateChange();
      return;
    }

    this.addLog('▶️ Table RESUMED by Host.', 'system');
    if (this.phase === 'SHOWDOWN' && !this.manualTiming && !this.champion) {
      this.scheduleNextHand(1800);
    } else if (this.isAllInRunout) {
      this.runOutBoard();
    } else if (this.activeSeatIndex >= 0 && !this.manualTiming) {
      const seatIdx = this.activeSeatIndex;
      const resumeMs = this.pausedRemainingTurnMs ?? this.settings.turnTimeoutSec * 1000;
      this.pausedRemainingTurnMs = null;
      this.turnDeadline = Date.now() + resumeMs;
      this.turnTimer = setTimeout(() => {
        if (this.activeSeatIndex !== seatIdx || this.isPaused) return;
        const current = this.seats[seatIdx];
        if (!current || current.folded || current.allIn || current.eliminated) return;
        const toCall = Math.max(0, this.currentBet - current.currentBet);
        this.handleAction(current.id, toCall === 0 ? 'check' : 'fold');
      }, resumeMs);
    } else if (this.phase === 'WAITING' && this.getEligibleForNextHand().length >= 2 && !this.manualTiming) {
      this.scheduleNextHand(1500);
    }
    this.callbacks.onStateChange();
  }

  /**
   * Toggle Run It Twice (Dual-Board All-In Splits) for this table.
   */
  public setRunItTwice(enabled: boolean): void {
    this.setRunItCount(enabled ? 2 : 1);
  }

  public setRunItCount(count: 1 | 2 | 3): void {
    this.runItCount = count;
    this.runItTwiceEnabled = count >= 2;
    this.addLog(
      `⚡ Run It ${count}× ACTIVE — All-In runouts deal ${count} independent ${
        count === 1 ? 'board' : 'boards'
      }.`,
      'system'
    );
    this.callbacks.onStateChange();
  }

  public setSquidGameEnabled(enabled: boolean): void {
    this.squidGameEnabled = enabled;
    for (const p of this.getSeatedPlayers()) {
      p.hasSquid = enabled && !p.eliminated;
    }
    this.addLog(
      `🦑 Stand-Up Squid Game ${enabled ? 'ENABLED (Last Squid pays 3×BB!)' : 'DISABLED'}.`,
      'system'
    );
    this.callbacks.onStateChange();
  }

  public toggleSitOut(playerId: string): { ok: boolean; sittingOut?: boolean; pending?: boolean; error?: string } {
    const player = this.getPlayerById(playerId);
    if (!player) return { ok: false, error: 'You are not seated.' };
    if (player.eliminated) return { ok: false, error: 'Eliminated players must rebuy first.' };

    // If already sitting out or queued to sit out -> resume immediately ("I'm Back")
    if (player.sittingOut || player.sitOutNextHand) {
      player.sittingOut = false;
      player.sitOutNextHand = false;
      this.addLog(`✅ ${player.name} is back in action!`, 'system');
      this.callbacks.onStateChange();
      if (this.phase === 'WAITING' && this.getEligibleForNextHand().length >= 2 && !this.manualTiming) {
        this.scheduleNextHand(1500);
      }
      return { ok: true, sittingOut: false, pending: false };
    }

    const inLiveHand =
      this.phase !== 'WAITING' &&
      this.phase !== 'SHOWDOWN' &&
      !player.folded;

    if (inLiveHand) {
      player.sitOutNextHand = true;
      this.addLog(`☕ ${player.name} will sit out next hand.`, 'system');
      this.callbacks.onStateChange();
      return { ok: true, sittingOut: false, pending: true };
    }

    player.sittingOut = true;
    player.sitOutNextHand = false;
    this.addLog(`☕ ${player.name} is sitting out.`, 'system');
    this.callbacks.onStateChange();
    return { ok: true, sittingOut: true, pending: false };
  }

  /**
   * Live Table Deal Maker / ICM Chip Chop Settlement (Host Admin).
   */
  public executeChopDeal(
    payouts: { playerId: string; amount: number }[]
  ): { ok: boolean; error?: string } {
    if (this.phase !== 'WAITING' && this.phase !== 'SHOWDOWN') {
      return { ok: false, error: 'Finish the current hand before settling a Chop Deal.' };
    }
    if (payouts.length < 2) {
      return { ok: false, error: 'At least 2 players are needed for a Chop Deal.' };
    }
    this.clearAllTimers();
    this.phase = 'WAITING';

    let topPlayer: InternalPlayer | null = null;
    for (const item of payouts) {
      const p = this.getPlayerById(item.playerId);
      if (!p) continue;
      const before = p.chips;
      const target = Math.max(0, Math.round(item.amount));
      p.chips = target;
      p.eliminated = target <= 0;
      this.recordTransaction({
        player: p,
        type: 'CHOP_DEAL',
        delta: target - before,
        balanceBefore: before,
        balanceAfter: target,
        note: 'Agreed ICM / Chip-Chop Deal Settlement',
        street: 'SYSTEM',
      });
      if (!topPlayer || p.chips > topPlayer.chips) {
        topPlayer = p;
      }
    }

    if (topPlayer) {
      this.champion = {
        playerId: topPlayer.id,
        playerName: `${topPlayer.name} (Chop Deal)`,
        avatar: topPlayer.avatar,
        chips: topPlayer.chips,
      };
    }
    this.addLog(
      `🤝 TABLE CHOP DEAL AGREED across ${payouts.length} players — stacks settled!`,
      'win'
    );
    this.callbacks.onSoundEvent?.('win');
    this.callbacks.onStateChange();
    return { ok: true };
  }

  /**
   * Voluntary Show / Flash Bluff: lets a seated player flip their hole cards
   * face-up at Showdown even after winning uncontested (all others folded).
   */
  public showPlayerCards(playerId: string): { ok: boolean; error?: string } {
    if (this.phase !== 'SHOWDOWN') {
      return { ok: false, error: 'You can only flash cards at Showdown.' };
    }
    const player = this.getPlayerById(playerId);
    if (!player || player.holeCards.length === 0) {
      return { ok: false, error: 'No hole cards to show.' };
    }
    if (player.shownCards) {
      return { ok: true };
    }
    player.shownCards = true;
    const rules = this.getEffectiveRules();
    const evalHand = evaluateHandForVariant(
      player.holeCards,
      this.communityCards,
      this.settings.variant,
      { holeCardsCount: rules.holeCards, deckType: rules.deckType }
    );
    if (evalHand) player.revealedHand = evalHand;
    this.addLog(
      `🃏 ${player.name} flashed ${player.holeCards.map((c) => c.id).join(' ')}${
        evalHand ? ` (${evalHand.description})` : ''
      }!`,
      'deal'
    );
    this.callbacks.onSoundEvent?.('deal');
    this.callbacks.onStateChange();
    return { ok: true };
  }

  /**
   * Pro Time Bank: extends active player's turn deadline by +15 seconds
   * using their personal 30s Time Bank reserve.
   */
  public activateTimeBank(playerId: string): { ok: boolean; error?: string } {
    if (this.phase === 'WAITING' || this.phase === 'SHOWDOWN' || this.activeSeatIndex < 0) {
      return { ok: false, error: 'Time Bank can only be used during an active betting turn.' };
    }
    const active = this.seats[this.activeSeatIndex];
    if (!active || active.id !== playerId) {
      return { ok: false, error: 'You can only activate Time Bank on your own turn.' };
    }
    if (active.timeBankSec < 15) {
      return { ok: false, error: 'No Time Bank seconds remaining.' };
    }

    active.timeBankSec = Math.max(0, active.timeBankSec - 15);
    const seatIdx = this.activeSeatIndex;

    if (!this.manualTiming) {
      const base = this.turnDeadline ? Math.max(Date.now(), this.turnDeadline) : Date.now();
      this.turnDeadline = base + 15000;
      if (this.turnTimer) {
        clearTimeout(this.turnTimer);
      }
      const remainingMs = Math.max(1000, this.turnDeadline - Date.now());
      this.turnTimer = setTimeout(() => {
        if (this.activeSeatIndex !== seatIdx) return;
        const current = this.seats[seatIdx];
        if (!current || current.folded || current.allIn || current.eliminated) return;
        const toCall = Math.max(0, this.currentBet - current.currentBet);
        if (toCall === 0) {
          this.handleAction(current.id, 'check');
        } else {
          this.handleAction(current.id, 'fold');
        }
      }, remainingMs);
    }

    this.addLog(
      `⏱ ${active.name} activated +15s Time Bank (${active.timeBankSec}s left).`,
      'system'
    );
    this.callbacks.onSoundEvent?.('turn');
    this.callbacks.onStateChange();
    return { ok: true };
  }

  private setActiveSeat(seatIndex: number): void {
    this.activeSeatIndex = seatIndex;
    this.clearTurnTimer();

    const player = this.seats[seatIndex];
    if (!player) return;

    this.callbacks.onSoundEvent?.('turn');

    if (this.manualTiming) {
      this.turnDeadline = null;
      return;
    }

    const timeoutMs = this.settings.turnTimeoutSec * 1000;
    this.turnDeadline = Date.now() + timeoutMs;

    this.turnTimer = setTimeout(() => {
      if (this.activeSeatIndex !== seatIndex) return;
      const current = this.seats[seatIndex];
      if (!current || current.folded || current.allIn || current.eliminated) return;
      const toCall = Math.max(0, this.currentBet - current.currentBet);
      if (toCall === 0) {
        this.handleAction(current.id, 'check');
      } else {
        this.handleAction(current.id, 'fold');
      }
    }, timeoutMs);
  }

  private clearTurnTimer(): void {
    if (this.turnTimer) {
      clearTimeout(this.turnTimer);
      this.turnTimer = null;
    }
    this.turnDeadline = null;
  }

  private clearDiscardTimer(): void {
    if (this.discardTimer) {
      clearTimeout(this.discardTimer);
      this.discardTimer = null;
    }
    this.turnDeadline = null;
  }

  private scheduleNextHand(delayMs: number): void {
    if (this.nextHandTimer) {
      clearTimeout(this.nextHandTimer);
    }
    this.nextHandTimer = setTimeout(() => {
      this.nextHandTimer = null;
      if (this.getEligibleForNextHand().length >= 2) {
        this.startNewHand();
      } else {
        this.phase = 'WAITING';
        this.checkForChampion();
        this.callbacks.onStateChange();
      }
    }, delayMs);
  }

  private findNextSeatFrom(startSeat: number, validSeats: number[]): number {
    if (validSeats.length === 0) return -1;
    for (let offset = 1; offset <= MAX_SEATS; offset++) {
      const candidate = (startSeat + offset + MAX_SEATS) % MAX_SEATS;
      if (validSeats.includes(candidate)) {
        return candidate;
      }
    }
    return validSeats[0];
  }

  private findNextActionableSeat(startSeat: number): number {
    for (let offset = 1; offset <= MAX_SEATS; offset++) {
      const idx = (startSeat + offset + MAX_SEATS) % MAX_SEATS;
      const p = this.seats[idx];
      if (p && !p.folded && !p.allIn && !p.eliminated) {
        return idx;
      }
    }
    return -1;
  }

  public getStateForPlayer(
    viewerPlayerId: string | null,
    hostPlayerId: string | null = null
  ): TableState {
    const isShowdownReveal =
      this.phase === 'SHOWDOWN' && this.getContendingPlayers().length > 1;

    const viewer = viewerPlayerId ? this.getPlayerById(viewerPlayerId) : null;

    const publicSeats: (PlayerPublicState | null)[] = this.seats.map((p) => {
      if (!p) return null;
      const isViewer = p.id === viewerPlayerId;
      const revealCards =
        isViewer ||
        p.shownCards ||
        ((isShowdownReveal || this.isAllInRunout) && !p.folded && !p.eliminated);

      return {
        id: p.id,
        name: p.name,
        avatar: p.avatar,
        profile: p.profile,
        seatIndex: p.seatIndex,
        chips: p.chips,
        startingChips: p.startingChips,
        currentBet: p.currentBet,
        totalContribution: p.totalContribution,
        folded: p.folded,
        allIn: p.allIn,
        eliminated: p.eliminated,
        eliminatedAtHand: p.eliminatedAtHand,
        isBot: p.isBot,
        connected: p.connected,
        sittingOut: p.sittingOut,
        hasActed: p.hasActed,
        needsDiscard: p.needsDiscard,
        needsDiscardCount: p.needsDiscardCount,
        hudStats: p.hudStats,
        lastAction: p.lastAction,
        holeCards: revealCards ? p.holeCards : p.holeCards.map(() => null),
        revealedHand: revealCards ? p.revealedHand : undefined,
        winEquityPct: this.isAllInRunout ? this.runoutEquities.get(p.id) : undefined,
        evCashoutOffer: isViewer ? p.evCashoutOffer : undefined,
        evCashedOut: p.evCashedOut,
        straddled: p.straddled,
        hasSquid: this.squidGameEnabled ? p.hasSquid : undefined,
        sitOutNextHand: p.sitOutNextHand,
        unlimitedBankroll: p.unlimitedBankroll || undefined,
        winStreak: p.winStreak > 0 ? p.winStreak : undefined,
        timeBankSec: p.timeBankSec,
        shownCards: p.shownCards,
      };
    });

    const rules = this.getEffectiveRules();
    const totalPot = this.pots.reduce((acc, pot) => acc + pot.amount, 0);
    const totalStacks = this.getSeatedPlayers().reduce((acc, p) => acc + p.chips, 0);
    const totalChipsInPlay =
      this.phase === 'SHOWDOWN' ? totalStacks : totalStacks + totalPot;

    let yourBestHand: EvaluatedHand | null = null;
    if (viewer && !viewer.folded && !viewer.eliminated && viewer.holeCards.length >= 2) {
      yourBestHand = evaluateHandForVariant(
        viewer.holeCards,
        this.communityCards,
        this.settings.variant,
        { holeCardsCount: rules.holeCards, deckType: rules.deckType }
      );
    }

    const activePlayer =
      this.activeSeatIndex >= 0 ? this.seats[this.activeSeatIndex] : null;
    const maxBetForActive = activePlayer
      ? this.getMaxTotalBetForPlayer(activePlayer)
      : null;

    return {
      roomId: this.roomId,
      settings: this.settings,
      phase: this.phase,
      handNumber: this.handNumber,
      effectiveSmallBlind: this.getEffectiveSmallBlind(),
      effectiveBigBlind: this.getEffectiveBigBlind(),
      effectiveBettingStructure: rules.bettingStructure,
      isBombPotHand: this.isBombPotHand,
      isDoubleBoard: this.isDoubleBoard,
      isAllInRunout: this.isAllInRunout,
      isPaused: this.isPaused,
      botDifficulty: this.botDifficulty,
      straddleEnabled: this.straddleEnabled,
      straddleSeatIndex: this.straddleSeatIndex,
      sevenDeuceBounty: this.sevenDeuceBounty,
      sevenDeuceEvent: this.sevenDeuceEvent,
      squidGameEnabled: this.squidGameEnabled,
      squidEvent: this.squidEvent,
      badBeatJackpot: this.badBeatJackpot,
      badBeatEvent: this.badBeatEvent,
      evInsuranceEnabled: this.evInsuranceEnabled,
      spinMultiplier: this.spinMultiplier,
      seats: publicSeats,
      communityCards: this.communityCards,
      secondBoardCards: this.secondBoardCards,
      thirdBoardCards: this.thirdBoardCards,
      rabbitCards: this.rabbitCards,
      runItTwiceEnabled: this.runItTwiceEnabled,
      runItCount: this.runItCount,
      pots: this.pots,
      totalPot,
      totalChipsInPlay,
      dealerSeatIndex: this.dealerSeatIndex,
      smallBlindSeatIndex: this.smallBlindSeatIndex,
      bigBlindSeatIndex: this.bigBlindSeatIndex,
      activeSeatIndex: this.activeSeatIndex,
      currentBet: this.currentBet,
      minRaise: this.minRaise,
      maxBetForActive,
      turnDeadline: this.turnDeadline,
      winners: this.winners,
      winningCardIds: this.winningCardIds,
      bountyEvent: this.bountyEvent,
      champion: this.champion,
      actionLog: this.actionLog,
      transactions: this.transactions,
      yourPlayerId: viewerPlayerId,
      yourSeatIndex: viewer ? viewer.seatIndex : -1,
      hostPlayerId,
      isHost: Boolean(viewerPlayerId && hostPlayerId && viewerPlayerId === hostPlayerId),
      yourBestHand,
      canStart:
        this.phase === 'WAITING' &&
        !this.champion &&
        this.getEligibleForNextHand().length >= 2,
      canRabbitHunt:
        this.phase === 'SHOWDOWN' &&
        rules.rabbitHuntEnabled &&
        this.communityCards.length < 5 &&
        this.rabbitCards.length === 0,
      canShowCards: Boolean(
        this.phase === 'SHOWDOWN' &&
          viewer &&
          !viewer.shownCards &&
          viewer.holeCards.length >= 2 &&
          !isShowdownReveal
      ),
      canTopUp: Boolean(
        viewer &&
          !viewer.eliminated &&
          viewer.chips < this.settings.startingChips &&
          (this.phase === 'WAITING' || this.phase === 'SHOWDOWN' || viewer.folded)
      ),
    };
  }
}
