import type { Card, DeckType, PokerVariant, Rank, Suit } from '@shared/types';

export interface LiveEquitySnapshot {
  winPct: number;
  tiePct: number;
  equityPct: number;
  outsLabel: string | null;
  opponents: number;
}

const SUITS: Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];

function ranksForDeck(deckType: DeckType): Rank[] {
  if (deckType === 'royal_20') return [10, 11, 12, 13, 14];
  if (deckType === 'short_deck') return [6, 7, 8, 9, 10, 11, 12, 13, 14];
  return [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
}

function buildRemainingDeck(known: Card[], deckType: DeckType): Card[] {
  const seen = new Set(known.map((c) => c.id));
  const ranks = ranksForDeck(deckType);
  const rankStr = (r: Rank) =>
    r === 14 ? 'A' : r === 13 ? 'K' : r === 12 ? 'Q' : r === 11 ? 'J' : String(r);
  const deck: Card[] = [];
  for (const suit of SUITS) {
    const sChar = suit[0];
    for (const rank of ranks) {
      const id = `${rankStr(rank)}${sChar}`;
      if (!seen.has(id)) {
        deck.push({ suit, rank, id });
      }
    }
  }
  return deck;
}

/**
 * Fast numeric 5-card evaluator (higher integer = stronger hand).
 * Handles standard & short_deck (Flush > Full House, A-6-7-8-9 low straight).
 */
function scoreFiveCards(cards: Card[], shortDeck: boolean): number {
  let s0 = 0;
  let s1 = 0;
  let s2 = 0;
  let s3 = 0;
  const counts = new Int8Array(15);

  for (let i = 0; i < 5; i++) {
    const c = cards[i];
    counts[c.rank]++;
    if (c.suit === 'spades') s0++;
    else if (c.suit === 'hearts') s1++;
    else if (c.suit === 'diamonds') s2++;
    else s3++;
  }

  const isFlush = s0 === 5 || s1 === 5 || s2 === 5 || s3 === 5;

  // Group ranks by frequency descending, then rank descending
  let r4 = 0;
  let r3 = 0;
  const pairs: number[] = [];
  const singles: number[] = [];

  for (let r = 14; r >= 2; r--) {
    const cnt = counts[r];
    if (cnt === 4) r4 = r;
    else if (cnt === 3) r3 = r;
    else if (cnt === 2) pairs.push(r);
    else if (cnt === 1) singles.push(r);
  }

  // Straight check (only possible when 5 distinct singles)
  let straightHigh = 0;
  if (singles.length === 5) {
    if (singles[0] - singles[4] === 4) {
      straightHigh = singles[0];
    } else if (!shortDeck && singles[0] === 14 && singles[1] === 5) {
      straightHigh = 5; // Wheel A-2-3-4-5
    } else if (shortDeck && singles[0] === 14 && singles[1] === 9 && singles[4] === 6) {
      straightHigh = 9; // Short-deck A-6-7-8-9
    }
  }

  const flushCat = shortDeck ? 6 : 5;
  const fullHouseCat = shortDeck ? 5 : 6;

  if (isFlush && straightHigh > 0) {
    return (8 << 20) | (straightHigh << 16);
  }
  if (r4 > 0) {
    return (7 << 20) | (r4 << 16) | ((singles[0] || 0) << 12);
  }
  if (r3 > 0 && pairs.length > 0) {
    return (fullHouseCat << 20) | (r3 << 16) | (pairs[0] << 12);
  }
  if (isFlush) {
    return (
      (flushCat << 20) |
      (singles[0] << 16) |
      (singles[1] << 12) |
      (singles[2] << 8) |
      (singles[3] << 4) |
      singles[4]
    );
  }
  if (straightHigh > 0) {
    return (4 << 20) | (straightHigh << 16);
  }
  if (r3 > 0) {
    return (3 << 20) | (r3 << 16) | ((singles[0] || 0) << 12) | ((singles[1] || 0) << 8);
  }
  if (pairs.length >= 2) {
    return (2 << 20) | (pairs[0] << 16) | (pairs[1] << 12) | ((singles[0] || 0) << 8);
  }
  if (pairs.length === 1) {
    return (
      (1 << 20) |
      (pairs[0] << 16) |
      ((singles[0] || 0) << 12) |
      ((singles[1] || 0) << 8) |
      ((singles[2] || 0) << 4)
    );
  }
  return (
    (singles[0] << 16) |
    (singles[1] << 12) |
    (singles[2] << 8) |
    (singles[3] << 4) |
    singles[4]
  );
}

function bestFiveScoreFromPool(pool: Card[], shortDeck: boolean): number {
  const n = pool.length;
  if (n < 5) return 0;
  let best = -1;
  const hand: Card[] = [pool[0], pool[1], pool[2], pool[3], pool[4]];
  for (let a = 0; a < n - 4; a++) {
    hand[0] = pool[a];
    for (let b = a + 1; b < n - 3; b++) {
      hand[1] = pool[b];
      for (let c = b + 1; c < n - 2; c++) {
        hand[2] = pool[c];
        for (let d = c + 1; d < n - 1; d++) {
          hand[3] = pool[d];
          for (let e = d + 1; e < n; e++) {
            hand[4] = pool[e];
            const sc = scoreFiveCards(hand, shortDeck);
            if (sc > best) best = sc;
          }
        }
      }
    }
  }
  return best;
}

function bestOmahaScore(hole: Card[], board: Card[], shortDeck: boolean): number {
  let best = -1;
  const hand: Card[] = [hole[0], hole[1], board[0], board[1], board[2]];
  for (let h1 = 0; h1 < hole.length - 1; h1++) {
    hand[0] = hole[h1];
    for (let h2 = h1 + 1; h2 < hole.length; h2++) {
      hand[1] = hole[h2];
      for (let b1 = 0; b1 < board.length - 2; b1++) {
        hand[2] = board[b1];
        for (let b2 = b1 + 1; b2 < board.length - 1; b2++) {
          hand[3] = board[b2];
          for (let b3 = b2 + 1; b3 < board.length; b3++) {
            hand[4] = board[b3];
            const sc = scoreFiveCards(hand, shortDeck);
            if (sc > best) best = sc;
          }
        }
      }
    }
  }
  return best;
}

export function detectDetailedDraw(hole: Card[], board: Card[]): string | null {
  if (board.length < 3 || board.length >= 5) return null;
  const known = [...hole, ...board];
  const suitCounts = new Map<Suit, Card[]>();
  for (const c of known) {
    const arr = suitCounts.get(c.suit) ?? [];
    arr.push(c);
    suitCounts.set(c.suit, arr);
  }
  let hasFlushDraw = false;
  let nutFlushDraw = false;
  for (const [, cards] of suitCounts) {
    if (cards.length === 4) {
      hasFlushDraw = true;
      if (cards.some((c) => c.rank === 14 && hole.some((h) => h.id === c.id))) {
        nutFlushDraw = true;
      }
    }
  }

  const rankSet = new Set(known.map((c) => c.rank));
  if (rankSet.has(14)) rankSet.add(1 as Rank);
  let openEnded = false;
  let gutshot = false;
  for (let low = 1; low <= 10; low++) {
    let hit = 0;
    for (let k = 0; k < 5; k++) {
      if (rankSet.has((low + k) as Rank)) hit++;
    }
    if (hit === 4) {
      if (!rankSet.has(low as Rank) && !rankSet.has((low + 4) as Rank)) {
        // impossible with 4 hits
      } else if (!rankSet.has(low as Rank) || !rankSet.has((low + 4) as Rank)) {
        if (low > 1 && low + 4 < 14) openEnded = true;
        else gutshot = true;
      } else {
        gutshot = true;
      }
    }
  }

  if (hasFlushDraw && openEnded) return 'Monster Combo Draw (~15 outs)';
  if (hasFlushDraw && gutshot) return 'Flush + Gutshot (~12 outs)';
  if (nutFlushDraw) return 'Nut Flush Draw (9 outs)';
  if (hasFlushDraw) return 'Flush Draw (9 outs)';
  if (openEnded) return 'Open-Ended Straight (8 outs)';
  if (gutshot) return 'Gutshot Straight Draw (4 outs)';

  const maxBoardRank = Math.max(...board.map((b) => b.rank));
  const overcards = hole.filter((h) => h.rank > maxBoardRank).length;
  if (overcards >= 2) return 'Two Overcards (~6 outs)';
  return null;
}

/**
 * Computes Hero's live Monte Carlo win/tie equity against `opponentCount` unknown hands.
 * Completes in ~3-6ms for 220 samples (smooth at 60fps).
 */
export function estimateLiveHeroEquity(params: {
  heroHole: Card[];
  board: Card[];
  opponentCount: number;
  variant: PokerVariant;
  deckType: DeckType;
  iterations?: number;
}): LiveEquitySnapshot | null {
  const { heroHole, board, variant, deckType } = params;
  const opponents = Math.max(1, Math.min(5, params.opponentCount));
  if (heroHole.length < 2) return null;

  const isOmaha = variant === 'omaha_plo' || variant === 'big_o' || heroHole.length >= 4;
  const shortDeck = deckType === 'short_deck';
  const oppHoleSize = isOmaha ? (variant === 'big_o' ? 5 : 4) : 2;
  const remaining = buildRemainingDeck([...heroHole, ...board], deckType);
  const boardNeeded = Math.max(0, 5 - board.length);
  const cardsNeededPerRun = boardNeeded + opponents * oppHoleSize;

  if (remaining.length < cardsNeededPerRun) return null;

  const iterations = params.iterations ?? (isOmaha ? 120 : 220);
  let wins = 0;
  let ties = 0;

  // Reusable shuffled buffer via partial Fisher-Yates (only shuffles cardsNeededPerRun)
  const buf = [...remaining];
  const n = buf.length;

  for (let iter = 0; iter < iterations; iter++) {
    for (let i = 0; i < cardsNeededPerRun; i++) {
      const j = i + Math.floor(Math.random() * (n - i));
      const tmp = buf[i];
      buf[i] = buf[j];
      buf[j] = tmp;
    }

    const fullBoard: Card[] = [...board];
    let cursor = 0;
    for (let b = 0; b < boardNeeded; b++) {
      fullBoard.push(buf[cursor++]);
    }

    const heroScore = isOmaha
      ? bestOmahaScore(heroHole, fullBoard, shortDeck)
      : bestFiveScoreFromPool([...heroHole, ...fullBoard], shortDeck);

    let beaten = false;
    let tied = false;

    for (let opp = 0; opp < opponents; opp++) {
      const oppHole = buf.slice(cursor, cursor + oppHoleSize);
      cursor += oppHoleSize;
      const oppScore = isOmaha
        ? bestOmahaScore(oppHole, fullBoard, shortDeck)
        : bestFiveScoreFromPool([...oppHole, ...fullBoard], shortDeck);
      if (oppScore > heroScore) {
        beaten = true;
        break;
      } else if (oppScore === heroScore) {
        tied = true;
      }
    }

    if (!beaten) {
      if (tied) ties++;
      else wins++;
    }
  }

  const winPct = Math.round((wins / iterations) * 100);
  const tiePct = Math.round((ties / iterations) * 100);
  const equityPct = Math.min(100, Math.round(((wins + ties * 0.5) / iterations) * 100));

  return {
    winPct,
    tiePct,
    equityPct,
    outsLabel: detectDetailedDraw(heroHole, board),
    opponents,
  };
}
