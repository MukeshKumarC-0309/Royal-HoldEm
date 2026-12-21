import {
  POKER_VARIANTS,
  type Card,
  type PlayerActionType,
  type PlayerProfileMeta,
  type PokerVariant,
} from '../../../shared/types.js';
import { compareScores, evaluateHandForVariant } from './handEvaluator.js';
import type { InternalPlayer, PokerTable } from './pokerTable.js';

export interface BotPersona {
  name: string;
  avatar: string;
  profile: PlayerProfileMeta;
  aggression: number; // 0.3..0.85
  tightness: number; // 0.3..0.8
}

export const BOT_PERSONAS: BotPersona[] = [
  {
    name: 'Elena V.',
    avatar: 'crest-apex',
    profile: {
      clubTag: 'GTO',
      title: 'GTO Architect',
      frame: 'neon_cyan',
      banner: 'cyberwave',
      archetype: 'TAG Shark',
      region: 'EU',
      bio: 'Balanced ranges, zero tells.',
    },
    aggression: 0.65,
    tightness: 0.52,
  },
  {
    name: 'Marcus K.',
    avatar: 'crest-crown',
    profile: {
      clubTag: 'VIP',
      title: 'High Roller',
      frame: 'solar_gold',
      banner: 'gold_foil',
      archetype: 'LAG Aggro',
      region: 'US',
      bio: 'Pressure creates diamonds.',
    },
    aggression: 0.75,
    tightness: 0.45,
  },
  {
    name: 'Viktor R.',
    avatar: 'crest-cyber',
    profile: {
      clubTag: 'PRO',
      title: 'Ice Cold Solver',
      frame: 'emerald_matrix',
      banner: 'emerald_grid',
      archetype: 'Balanced Pro',
      region: 'DE',
      bio: 'Math over emotion.',
    },
    aggression: 0.52,
    tightness: 0.62,
  },
  {
    name: 'Sora T.',
    avatar: 'crest-prism',
    profile: {
      clubTag: 'ACE',
      title: 'River Assassin',
      frame: 'royal_prism',
      banner: 'aurora',
      archetype: 'Tricky Floater',
      region: 'JP',
      bio: 'Wait for the river.',
    },
    aggression: 0.60,
    tightness: 0.48,
  },
  {
    name: 'Dante M.',
    avatar: 'crest-nova',
    profile: {
      clubTag: 'ALL',
      title: 'Action Junkie',
      frame: 'crimson_pulse',
      banner: 'inferno',
      archetype: 'Hyper LAG',
      region: 'BR',
      bio: 'Any two cards can win.',
    },
    aggression: 0.80,
    tightness: 0.38,
  },
  {
    name: 'Claire B.',
    avatar: 'crest-orbit',
    profile: {
      clubTag: 'RYL',
      title: 'Bounty Hunter',
      frame: 'titanium',
      banner: 'obsidian',
      archetype: 'Precision TAG',
      region: 'UK',
      bio: 'Collecting stacks quietly.',
    },
    aggression: 0.48,
    tightness: 0.58,
  },
];

function scorePreflop(cards: Card[], variant: PokerVariant): number {
  if (cards.length < 2) return 0.3;
  const sorted = [...cards].sort((x, y) => y.rank - x.rank);

  let bestPairScore = 0;
  for (let i = 0; i < sorted.length - 1; i++) {
    for (let j = i + 1; j < sorted.length; j++) {
      const a = sorted[i];
      const b = sorted[j];
      const suited = a.suit === b.suit;
      const pair = a.rank === b.rank;
      const gap = a.rank - b.rank;

      let s = (a.rank / 14) * 0.45 + (b.rank / 14) * 0.25;
      if (pair) s += 0.28 + (a.rank / 14) * 0.12;
      if (suited) s += 0.08;
      if (gap === 1) s += 0.06;
      else if (gap === 2) s += 0.03;
      else if (gap >= 5) s -= 0.07;

      if (s > bestPairScore) bestPairScore = s;
    }
  }

  if (variant === 'short_deck' || variant === 'royal_holdem') {
    bestPairScore += 0.05;
  }

  return Math.max(0.05, Math.min(0.99, bestPairScore));
}

function scorePostflop(
  holeCards: Card[],
  communityCards: Card[],
  table: PokerTable
): number {
  const rules = table.getEffectiveRules();
  const hand = evaluateHandForVariant(holeCards, communityCards, table.settings.variant, {
    holeCardsCount: rules.holeCards,
    deckType: rules.deckType,
  });
  if (!hand) return 0.2;

  const baseByCategory = [0.22, 0.50, 0.74, 0.82, 0.87, 0.91, 0.96, 0.98, 0.99, 1.0];
  let strength = baseByCategory[hand.rankValue] ?? 0.25;

  if (hand.rankValue === 1 && hand.score[1]) {
    strength = 0.40 + (hand.score[1] / 14) * 0.24;
  }
  if (hand.rankValue === 0 && hand.score[1]) {
    strength = 0.14 + (hand.score[1] / 14) * 0.18;
  }

  return Math.max(0.05, Math.min(0.99, strength));
}

/**
 * Crazy Pineapple (3→2) & Irish Poker (4→3→2) AI:
 * Picks which hole card to discard after the Flop so the remaining cards
 * maximize hand strength with the Flop.
 */
export function chooseBotDiscardCard(holeCards: Card[], communityCards: Card[]): string {
  if (holeCards.length <= 2) return holeCards[0]?.id ?? '';

  let bestDiscardId = holeCards[0].id;
  let bestRemainingScore: number[] | null = null;

  for (let dropIdx = 0; dropIdx < holeCards.length; dropIdx++) {
    const remaining = holeCards.filter((_, idx) => idx !== dropIdx);
    // If 3 cards remain (Irish Poker first discard), evaluate best 2-card subset
    if (remaining.length > 2) {
      let bestPairForSubset: number[] | null = null;
      for (let i = 0; i < remaining.length - 1; i++) {
        for (let j = i + 1; j < remaining.length; j++) {
          const eval2 = evaluateHandForVariant(
            [remaining[i], remaining[j]],
            communityCards,
            'irish_poker'
          );
          if (eval2 && (!bestPairForSubset || compareScores(eval2.score, bestPairForSubset) > 0)) {
            bestPairForSubset = eval2.score;
          }
        }
      }
      if (bestPairForSubset && (!bestRemainingScore || compareScores(bestPairForSubset, bestRemainingScore) > 0)) {
        bestRemainingScore = bestPairForSubset;
        bestDiscardId = holeCards[dropIdx].id;
      }
    } else {
      const evaluated = evaluateHandForVariant(remaining, communityCards, 'pineapple');
      if (evaluated) {
        if (!bestRemainingScore || compareScores(evaluated.score, bestRemainingScore) > 0) {
          bestRemainingScore = evaluated.score;
          bestDiscardId = holeCards[dropIdx].id;
        }
      }
    }
  }

  return bestDiscardId;
}

export function decideBotAction(
  table: PokerTable,
  bot: InternalPlayer
): { action: PlayerActionType; amount?: number } {
  const variant = table.settings.variant;
  const rules = table.getEffectiveRules();
  const isPotLimit = rules.bettingStructure === 'pot_limit';
  const isAllInOrFold = rules.bettingStructure === 'all_in_fold';
  const bigBlind = table.getEffectiveBigBlind();
  const toCall = Math.max(0, table.currentBet - bot.currentBet);
  const totalPot = Math.max(
    bigBlind * 2,
    table.pots.reduce((sum, p) => sum + p.amount, 0)
  );
  const maxTotalBet = table.getMaxTotalBetForPlayer(bot);
  const stackMax = bot.currentBet + bot.chips;
  const minRaiseTarget =
    table.currentBet === 0
      ? Math.min(bigBlind, maxTotalBet)
      : Math.min(table.currentBet + table.minRaise, maxTotalBet);

  const canRaise = maxTotalBet > table.currentBet && bot.chips > toCall;

  const difficulty = table.botDifficulty ?? 'balanced';
  const noiseAmp = difficulty === 'rookie' ? 0.28 : difficulty === 'shark' ? 0.08 : 0.18;
  const bluffRate = difficulty === 'rookie' ? 0.08 : difficulty === 'shark' ? 0.22 : 0.14;
  const raiseRate = difficulty === 'rookie' ? 0.35 : difficulty === 'shark' ? 0.78 : 0.62;
  const callBias = difficulty === 'rookie' ? 0.88 : difficulty === 'shark' ? 1.18 : 1.12;

  const strength =
    table.communityCards.length < 3
      ? scorePreflop(bot.holeCards, variant ?? POKER_VARIANTS.texas_holdem.id)
      : scorePostflop(bot.holeCards, table.communityCards, table);

  const noise = (Math.random() - 0.5) * noiseAmp;
  const effectiveStrength = Math.max(0, Math.min(1, strength + noise));

  // Push-or-Fold mode: bots only shove All-In, Call All-In, or Fold
  if (isAllInOrFold) {
    if (toCall === 0) {
      return effectiveStrength > 0.42 ? { action: 'all-in' } : { action: 'fold' };
    }
    return effectiveStrength > 0.50 || bot.chips <= toCall
      ? { action: 'all-in' }
      : { action: 'fold' };
  }

  const makeBetOrRaise = (desiredTotal: number): { action: PlayerActionType; amount?: number } => {
    const target = Math.max(minRaiseTarget, Math.min(maxTotalBet, Math.floor(desiredTotal)));
    if (target >= stackMax && !isPotLimit) {
      return { action: 'all-in' };
    }
    if (target <= bot.currentBet) {
      return toCall === 0 ? { action: 'check' } : { action: 'call' };
    }
    return {
      action: table.currentBet === 0 ? 'bet' : 'raise',
      amount: target,
    };
  };

  const potOdds = toCall > 0 ? toCall / (totalPot + toCall) : 0;

  if (toCall === 0) {
    if (canRaise && effectiveStrength > (difficulty === 'shark' ? 0.60 : 0.64)) {
      return makeBetOrRaise(
        table.currentBet + totalPot * (0.45 + Math.random() * 0.4)
      );
    }
    if (canRaise && Math.random() < bluffRate) {
      return makeBetOrRaise(table.currentBet + totalPot * 0.5);
    }
    return { action: 'check' };
  }

  if (canRaise && effectiveStrength > (difficulty === 'shark' ? 0.74 : 0.78) && Math.random() < raiseRate) {
    return makeBetOrRaise(
      table.currentBet + totalPot * (0.55 + Math.random() * 0.35)
    );
  }

  if (bot.chips <= bigBlind * 5 && effectiveStrength > 0.55) {
    return isPotLimit ? makeBetOrRaise(maxTotalBet) : { action: 'all-in' };
  }

  const callThreshold = Math.max(difficulty === 'rookie' ? 0.20 : 0.26, potOdds * callBias);
  if (effectiveStrength >= callThreshold || toCall <= bigBlind * 0.5) {
    return { action: 'call' };
  }

  if (canRaise && Math.random() < 0.06 && toCall < totalPot * 0.5) {
    return makeBetOrRaise(minRaiseTarget);
  }

  return { action: 'fold' };
}
