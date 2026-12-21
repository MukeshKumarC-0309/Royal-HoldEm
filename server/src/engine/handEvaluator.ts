import type {
  Card,
  EvaluatedHand,
  HandCategory,
  PokerVariant,
  Rank,
} from '../../../shared/types.js';

const RANK_NAMES_SINGULAR: Record<Rank, string> = {
  2: 'Two',
  3: 'Three',
  4: 'Four',
  5: 'Five',
  6: 'Six',
  7: 'Seven',
  8: 'Eight',
  9: 'Nine',
  10: 'Ten',
  11: 'Jack',
  12: 'Queen',
  13: 'King',
  14: 'Ace',
};

const RANK_NAMES_PLURAL: Record<Rank, string> = {
  2: 'Twos',
  3: 'Threes',
  4: 'Fours',
  5: 'Fives',
  6: 'Sixes',
  7: 'Sevens',
  8: 'Eights',
  9: 'Nines',
  10: 'Tens',
  11: 'Jacks',
  12: 'Queens',
  13: 'Kings',
  14: 'Aces',
};

export function compareScores(a: number[], b: number[]): number {
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const va = a[i] ?? 0;
    const vb = b[i] ?? 0;
    if (va !== vb) return va - vb;
  }
  return 0;
}

function evaluateFiveCards(cards: Card[], shortDeck = false): EvaluatedHand {
  const sorted = [...cards].sort((a, b) => b.rank - a.rank);
  const ranks = sorted.map((c) => c.rank);

  const isFlush = sorted.every((c) => c.suit === sorted[0].suit);

  // Check straight (standard A-2-3-4-5 wheel OR Short Deck A-6-7-8-9 low straight)
  let isStraight = false;
  let straightHigh = ranks[0];
  let orderedCards = sorted;

  const uniqueRanks = Array.from(new Set(ranks));
  if (uniqueRanks.length === 5) {
    if (ranks[0] - ranks[4] === 4) {
      isStraight = true;
      straightHigh = ranks[0];
    } else if (
      !shortDeck &&
      ranks[0] === 14 &&
      ranks[1] === 5 &&
      ranks[2] === 4 &&
      ranks[3] === 3 &&
      ranks[4] === 2
    ) {
      isStraight = true;
      straightHigh = 5;
      orderedCards = [sorted[1], sorted[2], sorted[3], sorted[4], sorted[0]];
    } else if (
      shortDeck &&
      ranks[0] === 14 &&
      ranks[1] === 9 &&
      ranks[2] === 8 &&
      ranks[3] === 7 &&
      ranks[4] === 6
    ) {
      // Short Deck 6+ low straight: A-6-7-8-9
      isStraight = true;
      straightHigh = 9;
      orderedCards = [sorted[1], sorted[2], sorted[3], sorted[4], sorted[0]];
    }
  }

  const freqMap = new Map<Rank, Card[]>();
  for (const card of sorted) {
    const list = freqMap.get(card.rank) ?? [];
    list.push(card);
    freqMap.set(card.rank, list);
  }

  const groups = Array.from(freqMap.entries()).sort((a, b) => {
    if (b[1].length !== a[1].length) return b[1].length - a[1].length;
    return b[0] - a[0];
  });

  const makeResult = (
    rankValue: number,
    category: HandCategory,
    description: string,
    bestFive: Card[],
    tieBreakers: number[]
  ): EvaluatedHand => ({
    rankValue,
    category,
    description,
    bestFive,
    score: [rankValue, ...tieBreakers],
  });

  if (isFlush && isStraight) {
    if (straightHigh === 14) {
      return makeResult(9, 'Royal Flush', 'Royal Flush', orderedCards, [14]);
    }
    return makeResult(
      8,
      'Straight Flush',
      `Straight Flush, ${RANK_NAMES_SINGULAR[straightHigh as Rank]} High`,
      orderedCards,
      [straightHigh]
    );
  }

  if (groups[0][1].length === 4) {
    const quadRank = groups[0][0];
    const kickerRank = groups[1][0];
    return makeResult(
      7,
      'Four of a Kind',
      `Four of a Kind, ${RANK_NAMES_PLURAL[quadRank]}`,
      [...groups[0][1], ...groups[1][1]],
      [quadRank, kickerRank]
    );
  }

  // In Short Deck 6+, Flush (6) beats Full House (5)!
  const flushRankVal = shortDeck ? 6 : 5;
  const fullHouseRankVal = shortDeck ? 5 : 6;

  if (shortDeck && isFlush) {
    return makeResult(
      flushRankVal,
      'Flush',
      `Flush, ${RANK_NAMES_SINGULAR[ranks[0]]} High`,
      sorted,
      ranks
    );
  }

  if (groups[0][1].length === 3 && groups[1][1].length === 2) {
    const tripsRank = groups[0][0];
    const pairRank = groups[1][0];
    return makeResult(
      fullHouseRankVal,
      'Full House',
      `Full House, ${RANK_NAMES_PLURAL[tripsRank]} full of ${RANK_NAMES_PLURAL[pairRank]}`,
      [...groups[0][1], ...groups[1][1]],
      [tripsRank, pairRank]
    );
  }

  if (isFlush) {
    return makeResult(
      flushRankVal,
      'Flush',
      `Flush, ${RANK_NAMES_SINGULAR[ranks[0]]} High`,
      sorted,
      ranks
    );
  }

  if (isStraight) {
    return makeResult(
      4,
      'Straight',
      `Straight, ${RANK_NAMES_SINGULAR[straightHigh as Rank]} High`,
      orderedCards,
      [straightHigh]
    );
  }

  if (groups[0][1].length === 3) {
    const tripsRank = groups[0][0];
    const kickers = groups.slice(1).map((g) => g[0]);
    return makeResult(
      3,
      'Three of a Kind',
      `Three of a Kind, ${RANK_NAMES_PLURAL[tripsRank]}`,
      [...groups[0][1], ...groups[1][1], ...groups[2][1]],
      [tripsRank, ...kickers]
    );
  }

  if (groups[0][1].length === 2 && groups[1][1].length === 2) {
    const highPair = groups[0][0];
    const lowPair = groups[1][0];
    const kicker = groups[2][0];
    return makeResult(
      2,
      'Two Pair',
      `Two Pair, ${RANK_NAMES_PLURAL[highPair]} & ${RANK_NAMES_PLURAL[lowPair]}`,
      [...groups[0][1], ...groups[1][1], ...groups[2][1]],
      [highPair, lowPair, kicker]
    );
  }

  if (groups[0][1].length === 2) {
    const pairRank = groups[0][0];
    const kickers = groups.slice(1).map((g) => g[0]);
    return makeResult(
      1,
      'One Pair',
      `Pair of ${RANK_NAMES_PLURAL[pairRank]}`,
      [...groups[0][1], ...groups[1][1], ...groups[2][1], ...groups[3][1]],
      [pairRank, ...kickers]
    );
  }

  return makeResult(
    0,
    'High Card',
    `${RANK_NAMES_SINGULAR[ranks[0]]} High`,
    sorted,
    ranks
  );
}

function previewHoleCards(holeCards: Card[]): EvaluatedHand | null {
  if (holeCards.length < 2) return null;
  const sorted = [...holeCards].sort((a, b) => b.rank - a.rank);
  const counts = new Map<Rank, Card[]>();
  for (const c of sorted) {
    const list = counts.get(c.rank) ?? [];
    list.push(c);
    counts.set(c.rank, list);
  }
  const pairs = Array.from(counts.entries())
    .filter(([, list]) => list.length >= 2)
    .sort((a, b) => b[0] - a[0]);

  if (pairs.length >= 2) {
    return {
      rankValue: 2,
      category: 'Two Pair',
      description: `Double Pocket ${RANK_NAMES_PLURAL[pairs[0][0]]} & ${RANK_NAMES_PLURAL[pairs[1][0]]}`,
      bestFive: [...pairs[0][1].slice(0, 2), ...pairs[1][1].slice(0, 2)],
      score: [2, pairs[0][0], pairs[1][0]],
    };
  }
  if (pairs.length === 1) {
    return {
      rankValue: 1,
      category: 'One Pair',
      description: `Pocket ${RANK_NAMES_PLURAL[pairs[0][0]]}`,
      bestFive: pairs[0][1].slice(0, 2),
      score: [1, pairs[0][0]],
    };
  }
  return {
    rankValue: 0,
    category: 'High Card',
    description: `${RANK_NAMES_SINGULAR[sorted[0].rank]} High`,
    bestFive: sorted.slice(0, 2),
    score: [0, ...sorted.map((c) => c.rank)],
  };
}

/**
 * Standard Hold'em evaluator (best 5 from any 5..7 cards).
 */
export function evaluateHand(cards: Card[], shortDeck = false): EvaluatedHand | null {
  if (cards.length < 2) return null;
  if (cards.length < 5) return previewHoleCards(cards);
  if (cards.length === 5) return evaluateFiveCards(cards, shortDeck);

  let best: EvaluatedHand | null = null;
  const n = cards.length;
  for (let i = 0; i < n - 4; i++) {
    for (let j = i + 1; j < n - 3; j++) {
      for (let k = j + 1; k < n - 2; k++) {
        for (let l = k + 1; l < n - 1; l++) {
          for (let m = l + 1; m < n; m++) {
            const hand = evaluateFiveCards(
              [cards[i], cards[j], cards[k], cards[l], cards[m]],
              shortDeck
            );
            if (!best || compareScores(hand.score, best.score) > 0) {
              best = hand;
            }
          }
        }
      }
    }
  }
  return best;
}

/**
 * Variant-aware evaluator:
 * - omaha_plo: STRICTLY uses EXACTLY 2 hole cards + EXACTLY 3 community cards.
 * - short_deck: 6+ rules (Flush > Full House, A-6-7-8-9 low straight).
 * - texas_holdem & pineapple: standard best 5 of all cards.
 */
export function evaluateHandForVariant(
  holeCards: Card[],
  communityCards: Card[],
  variant: PokerVariant,
  options?: { holeCardsCount?: number; deckType?: 'standard' | 'short_deck' | 'royal_20' }
): EvaluatedHand | null {
  if (holeCards.length < 2) return null;

  const isOmahaFamily =
    variant === 'omaha_plo' ||
    variant === 'big_o' ||
    variant === 'courchevel' ||
    variant === 'three_card_omaha' ||
    (variant !== 'irish_poker' &&
      options?.holeCardsCount !== undefined &&
      options.holeCardsCount >= 4);
  const isShortDeck =
    variant === 'short_deck' || options?.deckType === 'short_deck';

  if (isOmahaFamily) {
    if (communityCards.length < 3) {
      return previewHoleCards(holeCards);
    }
    let best: EvaluatedHand | null = null;
    const hLen = holeCards.length;
    const bLen = communityCards.length;

    for (let h1 = 0; h1 < hLen - 1; h1++) {
      for (let h2 = h1 + 1; h2 < hLen; h2++) {
        for (let b1 = 0; b1 < bLen - 2; b1++) {
          for (let b2 = b1 + 1; b2 < bLen - 1; b2++) {
            for (let b3 = b2 + 1; b3 < bLen; b3++) {
              const hand = evaluateFiveCards(
                [
                  holeCards[h1],
                  holeCards[h2],
                  communityCards[b1],
                  communityCards[b2],
                  communityCards[b3],
                ],
                isShortDeck
              );
              if (!best || compareScores(hand.score, best.score) > 0) {
                best = hand;
              }
            }
          }
        }
      }
    }
    return best;
  }

  return evaluateHand([...holeCards, ...communityCards], isShortDeck);
}
