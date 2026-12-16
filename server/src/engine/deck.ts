import crypto from 'node:crypto';
import {
  POKER_VARIANTS,
  type Card,
  type DeckType,
  type PokerVariant,
  type Rank,
  type Suit,
} from '../../../shared/types.js';

const SUITS: Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];
const FULL_RANKS: Rank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
const SHORT_DECK_RANKS: Rank[] = [6, 7, 8, 9, 10, 11, 12, 13, 14];
const ROYAL_20_RANKS: Rank[] = [10, 11, 12, 13, 14];

const RANK_CODES: Record<Rank, string> = {
  2: '2',
  3: '3',
  4: '4',
  5: '5',
  6: '6',
  7: '7',
  8: '8',
  9: '9',
  10: '10',
  11: 'J',
  12: 'Q',
  13: 'K',
  14: 'A',
};

const SUIT_CODES: Record<Suit, string> = {
  spades: 's',
  hearts: 'h',
  diamonds: 'd',
  clubs: 'c',
};

export function createDeck(
  variant: PokerVariant = 'texas_holdem',
  deckTypeOverride?: DeckType
): Card[] {
  const effectiveType = deckTypeOverride ?? POKER_VARIANTS[variant]?.deckType ?? 'standard';
  const ranks =
    effectiveType === 'royal_20'
      ? ROYAL_20_RANKS
      : effectiveType === 'short_deck'
      ? SHORT_DECK_RANKS
      : FULL_RANKS;

  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of ranks) {
      deck.push({
        suit,
        rank,
        id: `${RANK_CODES[rank]}${SUIT_CODES[suit]}`,
      });
    }
  }
  return deck;
}

export function shuffleDeck(cards: Card[]): Card[] {
  const deck = [...cards];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    const temp = deck[i];
    deck[i] = deck[j];
    deck[j] = temp;
  }
  return deck;
}
