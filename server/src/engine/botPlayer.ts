import type { Card, PlayerActionType } from '../../../shared/types.js';
import { evaluateHand } from './handEvaluator.js';
import type { InternalPlayer, PokerTable } from './pokerTable.js';

export interface BotPersona {
  name: string;
  avatar: string;
  aggression: number; // 0.3..0.85
  tightness: number;  // 0.3..0.8
}

export const BOT_PERSONAS: BotPersona[] = [
  { name: 'Elena V.', avatar: '♠️', aggression: 0.65, tightness: 0.52 },
  { name: 'Marcus K.', avatar: '🎩', aggression: 0.75, tightness: 0.45 },
  { name: 'Viktor R.', avatar: '🦅', aggression: 0.52, tightness: 0.62 },
  { name: 'Sora T.', avatar: '💎', aggression: 0.60, tightness: 0.48 },
  { name: 'Dante M.', avatar: '🔥', aggression: 0.80, tightness: 0.38 },
  { name: 'Claire B.', avatar: '👑', aggression: 0.48, tightness: 0.58 },
];

function scorePreflop(cards: Card[]): number {
  if (cards.length < 2) return 0.3;
  const [a, b] = [...cards].sort((x, y) => y.rank - x.rank);
  const suited = a.suit === b.suit;
  const pair = a.rank === b.rank;
  const gap = a.rank - b.rank;

  let score = (a.rank / 14) * 0.45 + (b.rank / 14) * 0.25;
  if (pair) score += 0.28 + (a.rank / 14) * 0.12;
  if (suited) score += 0.08;
  if (gap === 1) score += 0.06;
  else if (gap === 2) score += 0.03;
  else if (gap >= 5) score -= 0.08;

  return Math.max(0.05, Math.min(0.99, score));
}

function scorePostflop(holeCards: Card[], communityCards: Card[]): number {
  const hand = evaluateHand([...holeCards, ...communityCards]);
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

export function decideBotAction(
  table: PokerTable,
  bot: InternalPlayer
): { action: PlayerActionType; amount?: number } {
  const toCall = Math.max(0, table.currentBet - bot.currentBet);
  const totalPot = Math.max(
    table.settings.bigBlind * 2,
    table.pots.reduce((sum, p) => sum + p.amount, 0)
  );
  const maxTotalBet = bot.currentBet + bot.chips;
  const minRaiseTarget =
    table.currentBet === 0
      ? Math.min(table.settings.bigBlind, maxTotalBet)
      : Math.min(table.currentBet + table.minRaise, maxTotalBet);

  const canRaise = maxTotalBet > table.currentBet && bot.chips > toCall;

  // Helper to produce a guaranteed-valid bet/raise/all-in
  const makeBetOrRaise = (desiredTotal: number): { action: PlayerActionType; amount?: number } => {
    const target = Math.max(minRaiseTarget, Math.min(maxTotalBet, Math.floor(desiredTotal)));
    if (target >= maxTotalBet) {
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

  const strength =
    table.communityCards.length === 0
      ? scorePreflop(bot.holeCards)
      : scorePostflop(bot.holeCards, table.communityCards);

  const noise = (Math.random() - 0.5) * 0.18;
  const effectiveStrength = Math.max(0, Math.min(1, strength + noise));
  const potOdds = toCall > 0 ? toCall / (totalPot + toCall) : 0;

  // Can check for free
  if (toCall === 0) {
    if (canRaise && effectiveStrength > 0.64) {
      return makeBetOrRaise(
        table.currentBet + totalPot * (0.45 + Math.random() * 0.4)
      );
    }
    // Occasional semi-bluff / stab at pot
    if (canRaise && Math.random() < 0.14) {
      return makeBetOrRaise(table.currentBet + totalPot * 0.5);
    }
    return { action: 'check' };
  }

  // Facing a bet or raise
  if (canRaise && effectiveStrength > 0.78 && Math.random() < 0.62) {
    return makeBetOrRaise(
      table.currentBet + totalPot * (0.55 + Math.random() * 0.35)
    );
  }

  // Short-stack shove with decent hand
  if (bot.chips <= table.settings.bigBlind * 5 && effectiveStrength > 0.55) {
    return { action: 'all-in' };
  }

  // Call if hand strength justifies pot odds (or small blind completion)
  const callThreshold = Math.max(0.26, potOdds * 1.12);
  if (effectiveStrength >= callThreshold || toCall <= table.settings.bigBlind * 0.5) {
    return { action: 'call' };
  }

  // Occasional bluff raise
  if (canRaise && Math.random() < 0.06 && toCall < totalPot * 0.5) {
    return makeBetOrRaise(minRaiseTarget);
  }

  return { action: 'fold' };
}
