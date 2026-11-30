import type { Card, EvaluatedHand, HandCategory, Rank } from '../../../shared/types.js';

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

function evaluateFiveCards(cards: Card[]): EvaluatedHand {
  const sorted = [...cards].sort((a, b) => b.rank - a.rank);
  const ranks = sorted.map((c) => c.rank);

  const isFlush = sorted.every((c) => c.suit === sorted[0].suit);

  // Check straight
  let isStraight = false;
  let straightHigh = ranks[0];
  let orderedCards = sorted;

  const uniqueRanks = Array.from(new Set(ranks));
  if (uniqueRanks.length === 5) {
    if (ranks[0] - ranks[4] === 4) {
      isStraight = true;
      straightHigh = ranks[0];
    } else if (
      ranks[0] === 14 &&
      ranks[1] === 5 &&
      ranks[2] === 4 &&
      ranks[3] === 3 &&
      ranks[4] === 2
    ) {
      // Wheel straight A-2-3-4-5
      isStraight = true;
      straightHigh = 5;
      orderedCards = [sorted[1], sorted[2], sorted[3], sorted[4], sorted[0]];
    }
  }

  // Group by rank frequency
  const freqMap = new Map<Rank, Card[]>();
  for (const card of sorted) {
    const list = freqMap.get(card.rank) ?? [];
    list.push(card);
    freqMap.set(card.rank, list);
  }

  // Sort groups by count descending, then rank descending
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

  if (groups[0][1].length === 3 && groups[1][1].length === 2) {
    const tripsRank = groups[0][0];
    const pairRank = groups[1][0];
    return makeResult(
      6,
      'Full House',
      `Full House, ${RANK_NAMES_PLURAL[tripsRank]} full of ${RANK_NAMES_PLURAL[pairRank]}`,
      [...groups[0][1], ...groups[1][1]],
      [tripsRank, pairRank]
    );
  }

  if (isFlush) {
    return makeResult(
      5,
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

/**
 * Evaluates the best 5-card poker hand from 5, 6, or 7 cards.
 * Also supports 2-4 cards (e.g. pre-flop preview) for HUD hand indicator.
 */
export function evaluateHand(cards: Card[]): EvaluatedHand | null {
  if (cards.length < 2) return null;

  if (cards.length < 5) {
    // Pre-flop / partial hand preview
    const sorted = [...cards].sort((a, b) => b.rank - a.rank);
    if (sorted.length === 2 && sorted[0].rank === sorted[1].rank) {
      return {
        rankValue: 1,
        category: 'One Pair',
        description: `Pocket ${RANK_NAMES_PLURAL[sorted[0].rank]}`,
        bestFive: sorted,
        score: [1, sorted[0].rank],
      };
    }
    return {
      rankValue: 0,
      category: 'High Card',
      description: `${RANK_NAMES_SINGULAR[sorted[0].rank]} High`,
      bestFive: sorted,
      score: [0, ...sorted.map((c) => c.rank)],
    };
  }

  if (cards.length === 5) {
    return evaluateFiveCards(cards);
  }

  let best: EvaluatedHand | null = null;
  const n = cards.length;
  for (let i = 0; i < n - 4; i++) {
    for (let j = i + 1; j < n - 3; j++) {
      for (let k = j + 1; k < n - 2; k++) {
        for (let l = k + 1; l < n - 1; l++) {
          for (let m = l + 1; m < n; m++) {
            const hand = evaluateFiveCards([
              cards[i],
              cards[j],
              cards[k],
              cards[l],
              cards[m],
            ]);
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
