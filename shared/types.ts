export type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs';
export type Rank = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14; // 11=J, 12=Q, 13=K, 14=A

export type PokerVariant =
  | 'texas_holdem'
  | 'omaha_plo'
  | 'short_deck'
  | 'pineapple';

export interface VariantInfo {
  id: PokerVariant;
  name: string;
  shortName: string;
  houseCode: string;
  holeCards: number;
  deckSize: number;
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
    bettingLabel: 'No-Limit • Discard',
    tagline: 'Dealt 3 hole cards — discard 1 after seeing the Flop',
    keyRule: 'Choose 1 card to discard face-down after the Flop before betting',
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
}

export type TransactionType =
  | 'BUY_IN'
  | 'ANTE'
  | 'SMALL_BLIND'
  | 'BIG_BLIND'
  | 'CALL'
  | 'BET'
  | 'RAISE'
  | 'ALL_IN'
  | 'POT_WIN'
  | 'SIDE_POT_WIN'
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

export interface PlayerPublicState {
  id: string;
  name: string;
  avatar: string;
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
  lastAction?: {
    type: PlayerActionType | 'blind' | 'ante' | 'discard';
    amount?: number;
    timestamp: number;
  };
  holeCards: (Card | null)[]; // null for hidden cards of other players
  revealedHand?: EvaluatedHand;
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

export interface RoomSettings {
  name: string;
  variant: PokerVariant;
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
  playerCount: number;
  maxPlayers: number;
  smallBlind: number;
  bigBlind: number;
  startingChips: number;
  phase: GamePhase;
}

export interface TableState {
  roomId: string;
  settings: RoomSettings;
  phase: GamePhase;
  handNumber: number;
  seats: (PlayerPublicState | null)[]; // Length 6
  communityCards: Card[];
  pots: Pot[];
  totalPot: number;
  totalChipsInPlay: number;
  dealerSeatIndex: number;
  smallBlindSeatIndex: number;
  bigBlindSeatIndex: number;
  activeSeatIndex: number; // -1 if nobody's turn
  currentBet: number;
  minRaise: number;
  maxBetForActive: number | null; // Enforces Pot-Limit cap in PLO
  turnDeadline: number | null; // epoch ms
  winners: ShowdownWinner[];
  winningCardIds: string[];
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
}

export interface CreateRoomPayload {
  playerName: string;
  avatar: string;
  roomName: string;
  variant: PokerVariant;
  smallBlind: number;
  bigBlind: number;
  startingChips: number;
  turnTimeoutSec: number;
  botCount?: number;
}

export interface JoinRoomPayload {
  roomId: string;
  playerName: string;
  avatar: string;
}

export interface PlayerActionPayload {
  action: PlayerActionType;
  amount?: number;
}
