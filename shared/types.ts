export type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs';
export type Rank = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14; // 11=J, 12=Q, 13=K, 14=A

export type PokerVariant =
  | 'texas_holdem'
  | 'omaha_plo'
  | 'short_deck'
  | 'pineapple'
  | 'big_o'
  | 'allin_or_fold'
  | 'bomb_pot'
  | 'royal_holdem'
  | 'courchevel'
  | 'irish_poker'
  | 'double_board'
  | 'three_card_omaha';

export type DeckType = 'standard' | 'short_deck' | 'royal_20';
export type BettingStructure = 'no_limit' | 'pot_limit' | 'all_in_fold';
export type TableGameMode = 'standard' | 'turbo' | 'bounty' | 'bomb_pot' | 'spin' | 'custom';
export type BotDifficulty = 'rookie' | 'balanced' | 'shark';

export interface CustomGameRules {
  holeCardsOverride?: 2 | 3 | 4 | 5;
  deckType?: DeckType;
  bettingStructure?: BettingStructure;
  bombPotEveryNHands?: number; // 0 = off, 1 = every hand, 3 = every 3 hands
  anteMultiplierBB?: number; // e.g., 0, 0.25, 0.5, 1
  mysteryBountyAmount?: number; // bonus award when knocking out a player
  turboBlindStepHands?: number; // blinds increase 1.5x every N hands (0 = off)
  rabbitHuntEnabled?: boolean;
  spinMultiplierEnabled?: boolean;
  straddleEnabled?: boolean; // Live 2xBB UTG straddle with last preflop action
  sevenDeuceBounty?: boolean; // Winning any pot with 7-2 pays 2xBB from every opponent
  evInsuranceEnabled?: boolean; // All-In EV Cash-Out insurance offers before the River
  doubleBoardEnabled?: boolean; // Deals 2 simultaneous community boards every hand (50/50 split)
  squidGameEnabled?: boolean; // Stand-Up Squid side-game: last player without a pot win pays 3xBB
}

export interface VariantInfo {
  id: PokerVariant;
  name: string;
  shortName: string;
  houseCode: string;
  holeCards: number;
  deckSize: number;
  deckType: DeckType;
  bettingStructure: BettingStructure;
  bettingLabel: string;
  tagline: string;
  keyRule: string;
}

export const POKER_VARIANTS: Record<PokerVariant, VariantInfo> = {
  texas_holdem: {
    id: 'texas_holdem',
    name: "Texas Hold'em",
    shortName: "Hold'em",
    houseCode: 'ROYALE',
    holeCards: 2,
    deckSize: 52,
    deckType: 'standard',
    bettingStructure: 'no_limit',
    bettingLabel: 'No-Limit',
    tagline: 'Classic 2-card No-Limit strategy & bluffs',
    keyRule: 'Best 5 cards using any combination of 2 hole + 5 board cards',
  },
  omaha_plo: {
    id: 'omaha_plo',
    name: 'Pot-Limit Omaha',
    shortName: 'Omaha PLO',
    houseCode: 'OMAHA4',
    holeCards: 4,
    deckSize: 52,
    deckType: 'standard',
    bettingStructure: 'pot_limit',
    bettingLabel: 'Pot-Limit',
    tagline: '4 hole cards, massive draws & pot-sized raises',
    keyRule: 'Must use EXACTLY 2 hole cards + 3 board cards • Raises capped at pot',
  },
  short_deck: {
    id: 'short_deck',
    name: 'Short Deck 6+',
    shortName: 'Short Deck',
    houseCode: 'DECK6P',
    holeCards: 2,
    deckSize: 36,
    deckType: 'short_deck',
    bettingStructure: 'no_limit',
    bettingLabel: 'No-Limit + Ante',
    tagline: '36-card stripped deck (6–A) with explosive equities',
    keyRule: 'Flush beats Full House • A-6-7-8-9 low straight • Every hand has Antes',
  },
  pineapple: {
    id: 'pineapple',
    name: 'Crazy Pineapple',
    shortName: 'Pineapple',
    houseCode: 'PINE3C',
    holeCards: 3,
    deckSize: 52,
    deckType: 'standard',
    bettingStructure: 'no_limit',
    bettingLabel: 'No-Limit • Discard',
    tagline: 'Dealt 3 hole cards — discard 1 after seeing the Flop',
    keyRule: 'Choose 1 card to discard face-down after the Flop before betting',
  },
  big_o: {
    id: 'big_o',
    name: 'Big O (5-Card PLO)',
    shortName: 'Big O 5-Card',
    houseCode: 'BIGO5C',
    holeCards: 5,
    deckSize: 52,
    deckType: 'standard',
    bettingStructure: 'pot_limit',
    bettingLabel: 'Pot-Limit 5-Card',
    tagline: '5 hole cards per player for colossal wrap draws & coolers',
    keyRule: 'Must use EXACTLY 2 of your 5 hole cards + 3 board cards • Pot-Limit',
  },
  allin_or_fold: {
    id: 'allin_or_fold',
    name: 'All-In or Fold',
    shortName: 'All-In / Fold',
    houseCode: 'AOFVIP',
    holeCards: 2,
    deckSize: 52,
    deckType: 'standard',
    bettingStructure: 'all_in_fold',
    bettingLabel: 'Push or Fold',
    tagline: 'Hyper-adrenaline format — only two buttons: ALL-IN or FOLD',
    keyRule: 'Zero min-betting: shove your entire stack or surrender the pot immediately',
  },
  bomb_pot: {
    id: 'bomb_pot',
    name: 'Bomb Pot Arena',
    shortName: 'Bomb Pot',
    houseCode: 'BOMBPOT',
    holeCards: 2,
    deckSize: 52,
    deckType: 'standard',
    bettingStructure: 'no_limit',
    bettingLabel: '4×BB Ante • Instant Flop',
    tagline: 'Every player posts 4×BB ante & skips straight to a multi-way Flop',
    keyRule: 'No preflop betting — guaranteed multi-way action straight onto the Flop',
  },
  royal_holdem: {
    id: 'royal_holdem',
    name: 'Royal Flush 20',
    shortName: 'Royal 20',
    houseCode: 'ROYAL20',
    holeCards: 2,
    deckSize: 20,
    deckType: 'royal_20',
    bettingStructure: 'no_limit',
    bettingLabel: '20-Card VIP Deck',
    tagline: 'Pure 10-J-Q-K-A Broadway deck where monsters clash every hand',
    keyRule: 'Only 10 through Ace exist (20 cards) • Straight Flush & Quads hit constantly',
  },
  courchevel: {
    id: 'courchevel',
    name: 'Courchevel (Spit-Flop)',
    shortName: 'Courchevel',
    houseCode: 'COURCH',
    holeCards: 5,
    deckSize: 52,
    deckType: 'standard',
    bettingStructure: 'pot_limit',
    bettingLabel: '5-Card PLO • Spit Card',
    tagline: '5-Card Pot-Limit Omaha where the 1st Flop card is revealed PREFLOP!',
    keyRule: '1st Flop card is dealt face-up preflop • Must use EXACTLY 2 hole + 3 board cards',
  },
  irish_poker: {
    id: 'irish_poker',
    name: 'Irish Poker (4→2)',
    shortName: 'Irish Poker',
    houseCode: 'IRISH4',
    holeCards: 4,
    deckSize: 52,
    deckType: 'standard',
    bettingStructure: 'no_limit',
    bettingLabel: '4-Card • 2-Discard',
    tagline: 'Dealt 4 hole cards preflop — discard 2 after seeing the Flop into Hold’em!',
    keyRule: 'Start with 4 cards like Omaha, discard 2 on the Flop, then play No-Limit Hold’em',
  },
  double_board: {
    id: 'double_board',
    name: 'Double Board Hold’em',
    shortName: 'Double Board',
    houseCode: 'DBLBRD',
    holeCards: 2,
    deckSize: 52,
    deckType: 'standard',
    bettingStructure: 'no_limit',
    bettingLabel: '2 Live Boards • 50/50 Split',
    tagline: 'Two full 5-card boards run simultaneously — win half on each or SCOOP both!',
    keyRule: 'Board 1 & Board 2 deal together on Flop, Turn & River • Best hand on each wins 50%',
  },
  three_card_omaha: {
    id: 'three_card_omaha',
    name: '3-Card Omaha (PLO-3)',
    shortName: '3-Card PLO',
    houseCode: 'PLO3CR',
    holeCards: 3,
    deckSize: 52,
    deckType: 'standard',
    bettingStructure: 'pot_limit',
    bettingLabel: '3 Hole • Exact 2+3 PLO',
    tagline: 'Ultra-sharp 3-card Pot-Limit Omaha with zero discard & pure 2+3 reads',
    keyRule: 'Dealt 3 hole cards (no discard) • Must use EXACTLY 2 hole + 3 board cards • Pot-Limit',
  },
};

export interface Card {
  suit: Suit;
  rank: Rank;
  id: string; // e.g., "As", "Kh", "10d", "2c"
}

export type GamePhase =
  | 'WAITING'
  | 'PREFLOP'
  | 'FLOP'
  | 'DISCARD'
  | 'TURN'
  | 'RIVER'
  | 'SHOWDOWN';

export type PlayerActionType = 'fold' | 'check' | 'call' | 'bet' | 'raise' | 'all-in';

export type HandCategory =
  | 'High Card'
  | 'One Pair'
  | 'Two Pair'
  | 'Three of a Kind'
  | 'Straight'
  | 'Flush'
  | 'Full House'
  | 'Four of a Kind'
  | 'Straight Flush'
  | 'Royal Flush';

export interface EvaluatedHand {
  rankValue: number; // 0..9
  category: HandCategory;
  description: string;
  bestFive: Card[];
  score: number[]; // Lexicographic tie-breaker tuple [rankValue, ...kickers]
}

export interface Pot {
  amount: number;
  eligiblePlayerIds: string[];
}

export interface ShowdownWinner {
  playerId: string;
  seatIndex: number;
  playerName: string;
  amountWon: number;
  hand?: EvaluatedHand;
  potIndex: number;
  boardIndex?: 1 | 2 | 3;
}

export type TransactionType =
  | 'BUY_IN'
  | 'ANTE'
  | 'SMALL_BLIND'
  | 'BIG_BLIND'
  | 'STRADDLE'
  | 'CALL'
  | 'BET'
  | 'RAISE'
  | 'ALL_IN'
  | 'POT_WIN'
  | 'SIDE_POT_WIN'
  | 'BOUNTY_WIN'
  | 'SEVEN_DEUCE_BOUNTY'
  | 'SQUID_PENALTY'
  | 'BAD_BEAT_JACKPOT'
  | 'CHOP_DEAL'
  | 'EV_CASHOUT'
  | 'TOP_UP'
  | 'REBUY'
  | 'FOUNDER_MINT'
  | 'UNCALLED_RETURN'
  | 'ELIMINATED';

export interface TransactionRecord {
  id: string;
  seq: number;
  timestamp: number;
  handNumber: number;
  street: GamePhase | 'SYSTEM';
  playerId: string;
  playerName: string;
  seatIndex: number;
  type: TransactionType;
  delta: number;
  balanceBefore: number;
  balanceAfter: number;
  potAfter: number;
  note: string;
}

export type AvatarFrameId =
  | 'titanium'
  | 'neon_cyan'
  | 'solar_gold'
  | 'crimson_pulse'
  | 'royal_prism'
  | 'emerald_matrix';

export type PlayerBannerId =
  | 'obsidian'
  | 'cyberwave'
  | 'gold_foil'
  | 'inferno'
  | 'aurora'
  | 'emerald_grid';

export interface PlayerProfileMeta {
  clubTag?: string; // e.g. "VIP", "GTO", "PRO" (2-4 chars)
  title?: string; // e.g. "River Assassin"
  frame?: AvatarFrameId;
  banner?: PlayerBannerId;
  archetype?: string; // e.g. "TAG Shark", "LAG Aggro"
  region?: string; // e.g. "GLOBAL", "IN", "US", "JP"
  bio?: string; // Short personal catchphrase
}

export interface PlayerHudStats {
  handsPlayed: number;
  vpipCount: number;
  pfrCount: number;
  aggressionActions: number;
  knockouts: number;
  bountiesWon: number;
}

export interface EvCashoutOffer {
  amount: number;
  equityPct: number;
  potShare: number;
  accepted: boolean;
}

export interface PlayerPublicState {
  id: string;
  name: string;
  avatar: string;
  profile?: PlayerProfileMeta;
  seatIndex: number; // 0..5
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
  holeCards: (Card | null)[]; // null for hidden cards of other players
  revealedHand?: EvaluatedHand;
  winEquityPct?: number; // Live TV-broadcast Monte Carlo win equity during all-in runouts
  evCashoutOffer?: EvCashoutOffer;
  evCashedOut?: boolean;
  straddled?: boolean;
  hasSquid?: boolean; // Squid Game: true = still needs a pot win to become Safe
  sitOutNextHand?: boolean;
  unlimitedBankroll?: boolean; // Exclusive Founder ∞ Unlimited Bankroll mode
  winStreak?: number; // Consecutive hands won (2+ ignites Hot-Streak Flame Aura)
  timeBankSec: number; // Remaining pro Time Bank reserve (e.g. 30s -> 15s -> 0s)
  shownCards?: boolean; // Player voluntarily flashed hole cards after uncontested win
}

export interface ActionLogEntry {
  id: string;
  timestamp: number;
  text: string;
  type: 'system' | 'action' | 'deal' | 'win' | 'elimination';
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  avatar: string;
  text: string;
  timestamp: number;
  isEmote?: boolean;
}

export interface TableEmoteEvent {
  id: string;
  seatIndex: number;
  playerId: string;
  playerName: string;
  emoji: string;
  label: string;
  timestamp: number;
}

export type ThrowableKind = 'tomato' | 'champagne' | 'ice' | 'bomb' | 'cash' | 'crown';

export interface TableThrowableEvent {
  id: string;
  fromSeatIndex: number;
  toSeatIndex: number;
  senderId: string;
  senderName: string;
  targetName: string;
  item: ThrowableKind;
  timestamp: number;
}

export interface RoomSettings {
  name: string;
  variant: PokerVariant;
  gameMode?: TableGameMode;
  customRules?: CustomGameRules;
  smallBlind: number;
  bigBlind: number;
  startingChips: number;
  turnTimeoutSec: number;
  maxPlayers: 6;
}

export interface RoomSummary {
  roomId: string;
  name: string;
  variant: PokerVariant;
  gameMode: TableGameMode;
  customRules?: CustomGameRules;
  playerCount: number;
  maxPlayers: number;
  smallBlind: number;
  bigBlind: number;
  startingChips: number;
  phase: GamePhase;
}

export interface BountyEvent {
  id: string;
  winnerId: string;
  winnerName: string;
  victimName: string;
  amount: number;
  tier: 'SILVER' | 'GOLD' | 'ROYAL';
}

export interface SevenDeuceEvent {
  id: string;
  winnerId: string;
  winnerName: string;
  totalBounty: number;
  perPlayer: number;
  handCards: Card[];
}

export interface SquidRoundEvent {
  id: string;
  loserId: string;
  loserName: string;
  penaltyPaid: number;
  safeWinnersCount: number;
}

export interface BadBeatJackpotEvent {
  id: string;
  loserId: string;
  loserName: string;
  loserHandDesc: string;
  winnerId: string;
  winnerName: string;
  winnerHandDesc: string;
  totalPool: number;
  loserShare: number;
  winnerShare: number;
  tableShareEach: number;
}

export interface TableState {
  roomId: string;
  settings: RoomSettings;
  phase: GamePhase;
  handNumber: number;
  effectiveSmallBlind: number;
  effectiveBigBlind: number;
  effectiveBettingStructure: BettingStructure;
  isBombPotHand: boolean;
  isDoubleBoard: boolean;
  isAllInRunout: boolean;
  isPaused: boolean;
  botDifficulty: BotDifficulty;
  straddleEnabled: boolean;
  straddleSeatIndex: number;
  sevenDeuceBounty: boolean;
  sevenDeuceEvent: SevenDeuceEvent | null;
  squidGameEnabled: boolean;
  squidEvent: SquidRoundEvent | null;
  badBeatJackpot: number;
  badBeatEvent: BadBeatJackpotEvent | null;
  evInsuranceEnabled: boolean;
  spinMultiplier: number;
  seats: (PlayerPublicState | null)[]; // Length 6
  communityCards: Card[];
  secondBoardCards: Card[]; // Populated on Double Board OR Run It Twice/Thrice All-In runouts
  thirdBoardCards: Card[]; // Populated on Run It Thrice (3x) All-In runouts
  rabbitCards: Card[];
  runItTwiceEnabled: boolean;
  runItCount: 1 | 2 | 3;
  pots: Pot[];
  totalPot: number;
  totalChipsInPlay: number;
  dealerSeatIndex: number;
  smallBlindSeatIndex: number;
  bigBlindSeatIndex: number;
  activeSeatIndex: number; // -1 if nobody's turn
  currentBet: number;
  minRaise: number;
  maxBetForActive: number | null; // Enforces Pot-Limit cap in PLO/Big-O
  turnDeadline: number | null; // epoch ms
  winners: ShowdownWinner[];
  winningCardIds: string[];
  bountyEvent: BountyEvent | null;
  champion: {
    playerId: string;
    playerName: string;
    avatar: string;
    chips: number;
  } | null;
  actionLog: ActionLogEntry[];
  transactions: TransactionRecord[];
  yourPlayerId: string | null;
  yourSeatIndex: number; // -1 if spectator
  hostPlayerId: string | null;
  isHost: boolean;
  yourBestHand?: EvaluatedHand | null;
  canStart: boolean;
  canRabbitHunt: boolean;
  canShowCards: boolean;
  canTopUp: boolean;
}

export interface CreateRoomPayload {
  playerName: string;
  avatar: string;
  profile?: PlayerProfileMeta;
  roomName: string;
  variant: PokerVariant;
  gameMode?: TableGameMode;
  customRules?: CustomGameRules;
  smallBlind: number;
  bigBlind: number;
  startingChips: number;
  turnTimeoutSec: number;
  botCount?: number;
  founderKey?: string;
}

export interface JoinRoomPayload {
  roomId: string;
  playerName: string;
  avatar: string;
  profile?: PlayerProfileMeta;
  founderKey?: string;
}

export interface PlayerActionPayload {
  action: PlayerActionType;
  amount?: number;
}
