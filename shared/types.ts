export type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs';
export type Rank = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14; // 11=J, 12=Q, 13=K, 14=A

export interface Card {
  suit: Suit;
  rank: Rank;
  id: string; // e.g., "As", "Kh", "10d", "2c"
}

export type GamePhase =
  | 'WAITING'
  | 'PREFLOP'
  | 'FLOP'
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
  rankValue: number; // 0..9 (0=High Card, 9=Royal Flush)
  category: HandCategory;
  description: string; // e.g. "Full House, Kings full of Tens"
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
  delta: number; // Negative for chips wagered, positive for chips won/bought-in, 0 for elimination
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
  lastAction?: {
    type: PlayerActionType | 'blind' | 'ante';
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
  smallBlind: number;
  bigBlind: number;
  startingChips: number;
  turnTimeoutSec: number;
  maxPlayers: 6;
}

export interface RoomSummary {
  roomId: string;
  name: string;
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
  smallBlind: number;
  bigBlind: number;
  startingChips: number;
  turnTimeoutSec: number;
}

export interface JoinRoomPayload {
  roomId: string;
  playerName: string;
  avatar: string;
}

export interface PlayerActionPayload {
  action: PlayerActionType;
  amount?: number; // Total bet amount for bet/raise
}
