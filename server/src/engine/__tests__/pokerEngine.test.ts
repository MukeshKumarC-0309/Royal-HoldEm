import { describe, expect, it } from 'vitest';
import type { Card, Rank, Suit } from '../../../../shared/types.js';
import { chooseBotDiscardCard, decideBotAction } from '../botPlayer.js';
import { createDeck } from '../deck.js';
import { compareScores, evaluateHand, evaluateHandForVariant } from '../handEvaluator.js';
import { PokerTable } from '../pokerTable.js';

function c(code: string): Card {
  const suitChar = code[code.length - 1];
  const rankStr = code.slice(0, -1);
  const suitMap: Record<string, Suit> = {
    s: 'spades',
    h: 'hearts',
    d: 'diamonds',
    c: 'clubs',
  };
  const rankMap: Record<string, Rank> = {
    '2': 2,
    '3': 3,
    '4': 4,
    '5': 5,
    '6': 6,
    '7': 7,
    '8': 8,
    '9': 9,
    '10': 10,
    T: 10,
    J: 11,
    Q: 12,
    K: 13,
    A: 14,
  };
  return {
    suit: suitMap[suitChar],
    rank: rankMap[rankStr],
    id: `${rankStr === 'T' ? '10' : rankStr}${suitChar}`,
  };
}

describe('Hand Evaluator', () => {
  it('identifies Royal Flush from 7 cards', () => {
    const hand = evaluateHand([c('As'), c('Ks'), c('Qs'), c('Js'), c('10s'), c('2d'), c('3c')]);
    expect(hand?.category).toBe('Royal Flush');
    expect(hand?.rankValue).toBe(9);
  });

  it('identifies Wheel Straight (A-2-3-4-5) and ranks it below 6-high straight', () => {
    const wheel = evaluateHand([c('As'), c('2d'), c('3c'), c('4h'), c('5s'), c('Kd'), c('9c')]);
    const sixHigh = evaluateHand([c('2s'), c('3d'), c('4c'), c('5h'), c('6s'), c('Kd'), c('9c')]);
    expect(wheel?.category).toBe('Straight');
    expect(wheel?.description).toContain('Five High');
    expect(sixHigh?.category).toBe('Straight');
    expect(compareScores(sixHigh!.score, wheel!.score)).toBeGreaterThan(0);
  });

  it('identifies Full House and compares kickers accurately', () => {
    const kingsFull = evaluateHand([c('Ks'), c('Kd'), c('Kc'), c('5h'), c('5s'), c('2d'), c('9c')]);
    const queensFull = evaluateHand([c('Qs'), c('Qd'), c('Qc'), c('Ah'), c('As'), c('2d'), c('9c')]);
    expect(kingsFull?.category).toBe('Full House');
    expect(queensFull?.category).toBe('Full House');
    expect(compareScores(kingsFull!.score, queensFull!.score)).toBeGreaterThan(0);
  });

  it('compares Two Pair kickers properly', () => {
    const h1 = evaluateHand([c('As'), c('Ad'), c('Ks'), c('Kd'), c('Qc'), c('2d'), c('3c')]);
    const h2 = evaluateHand([c('Ah'), c('Ac'), c('Kh'), c('Kc'), c('Jc'), c('2s'), c('3s')]);
    expect(h1?.category).toBe('Two Pair');
    expect(compareScores(h1!.score, h2!.score)).toBeGreaterThan(0);
  });
});

describe('PokerTable Engine', () => {
  const defaultSettings = {
    name: 'Test Table',
    variant: 'texas_holdem' as const,
    smallBlind: 25,
    bigBlind: 50,
    startingChips: 1000,
    turnTimeoutSec: 30,
    maxPlayers: 6 as const,
  };

  it('enforces Heads-Up blind rules (Dealer posts SB and acts first pre-flop)', () => {
    const table = new PokerTable('TEST1', defaultSettings, { onStateChange: () => {} }, { manualTiming: true });
    table.sitPlayer({ id: 'p1', socketId: 's1', name: 'Alice', avatar: 'A', seatIndex: 0 });
    table.sitPlayer({ id: 'p2', socketId: 's2', name: 'Bob', avatar: 'B', seatIndex: 3 });

    const res = table.startNewHand();
    expect(res.ok).toBe(true);
    expect(table.smallBlindSeatIndex).toBe(table.dealerSeatIndex);
    expect(table.bigBlindSeatIndex).not.toBe(table.dealerSeatIndex);
    // Pre-flop in heads-up, Dealer/SB acts first
    expect(table.activeSeatIndex).toBe(table.smallBlindSeatIndex);
  });

  it('computes accurate multi-way all-in side pots', () => {
    const table = new PokerTable('TEST2', defaultSettings, { onStateChange: () => {} }, { manualTiming: true });
    table.sitPlayer({ id: 'p1', socketId: 's1', name: 'Short', avatar: 'A', seatIndex: 0, chips: 200 });
    table.sitPlayer({ id: 'p2', socketId: 's2', name: 'Mid', avatar: 'B', seatIndex: 1, chips: 500 });
    table.sitPlayer({ id: 'p3', socketId: 's3', name: 'Deep', avatar: 'C', seatIndex: 2, chips: 1000 });

    table.startNewHand();
    // Everyone shoves all-in
    for (let i = 0; i < 3; i++) {
      const active = table.seats[table.activeSeatIndex];
      if (!active) break;
      table.handleAction(active.id, 'all-in');
    }

    // Main pot: 200 * 3 = 600 (3 eligible)
    // Side pot 1: 300 * 2 = 600 (2 eligible)
    // Uncalled excess: 500 * 1 = 500 (1 eligible, returned to Deep)
    expect(table.phase).toBe('SHOWDOWN');
    expect(table.pots.length).toBe(3);
    expect(table.pots[0].amount).toBe(600);
    expect(table.pots[0].eligiblePlayerIds.length).toBe(3);
    expect(table.pots[1].amount).toBe(600);
    expect(table.pots[1].eligiblePlayerIds.length).toBe(2);
    expect(table.pots[2].amount).toBe(500);
    expect(table.pots[2].eligiblePlayerIds.length).toBe(1);

    // Total chips conserved
    const totalChips = table.getSeatedPlayers().reduce((acc, p) => acc + p.chips, 0);
    expect(totalChips).toBe(1700);
  });

  it('hides opponent hole cards in sanitized player state during active play', () => {
    const table = new PokerTable('TEST3', defaultSettings, { onStateChange: () => {} }, { manualTiming: true });
    table.sitPlayer({ id: 'p1', socketId: 's1', name: 'Alice', avatar: 'A', seatIndex: 0 });
    table.sitPlayer({ id: 'p2', socketId: 's2', name: 'Bob', avatar: 'B', seatIndex: 1 });
    table.startNewHand();

    const aliceView = table.getStateForPlayer('p1');
    expect(aliceView.seats[0]?.holeCards[0]).not.toBeNull();
    expect(aliceView.seats[0]?.holeCards[1]).not.toBeNull();
    expect(aliceView.seats[1]?.holeCards[0]).toBeNull();
    expect(aliceView.seats[1]?.holeCards[1]).toBeNull();
  });

  it('strictly eliminates players at $0, crowns champion, and keeps an exact transaction ledger', () => {
    const table = new PokerTable('TEST4', defaultSettings, { onStateChange: () => {} }, { manualTiming: true });
    table.sitPlayer({ id: 'p1', socketId: 's1', name: 'Alice', avatar: 'A', seatIndex: 0, chips: 500 });
    table.sitPlayer({ id: 'p2', socketId: 's2', name: 'Bob', avatar: 'B', seatIndex: 1, chips: 500 });

    table.startNewHand();
    // Both players shove all-in
    for (let i = 0; i < 2; i++) {
      const active = table.seats[table.activeSeatIndex];
      if (!active) break;
      table.handleAction(active.id, 'all-in');
    }

    expect(table.phase).toBe('SHOWDOWN');

    // Audit every single transaction: balanceBefore + delta === balanceAfter
    for (const tx of table.transactions) {
      expect(tx.balanceBefore + tx.delta).toBe(tx.balanceAfter);
    }

    // Check if there was a decisive winner (not a split pot)
    const p1 = table.getPlayerById('p1')!;
    const p2 = table.getPlayerById('p2')!;
    expect(p1.chips + p2.chips).toBe(1000);

    if (p1.chips === 0 || p2.chips === 0) {
      const loser = p1.chips === 0 ? p1 : p2;
      const winner = p1.chips === 0 ? p2 : p1;
      expect(loser.eliminated).toBe(true);
      expect(winner.eliminated).toBe(false);
      expect(table.champion?.playerId).toBe(winner.id);
      expect(table.transactions.some((t) => t.type === 'ELIMINATED' && t.playerId === loser.id)).toBe(true);
    }
  });

  it('plays full 6-bot hands smoothly with zero invalid actions and exact chip conservation', () => {
    const table = new PokerTable('BOTSIM', defaultSettings, { onStateChange: () => {} }, { manualTiming: true });
    for (let i = 0; i < 6; i++) {
      table.sitPlayer({
        id: `bot-${i}`,
        socketId: null,
        name: `Bot ${i + 1}`,
        avatar: '♠️',
        seatIndex: i,
        isBot: true,
        chips: 1000,
      });
    }

    // Play 10 consecutive hands with all 6 bots acting via decideBotAction
    for (let hand = 0; hand < 10; hand++) {
      if (table.champion) break;
      const started = table.startNewHand();
      if (!started.ok) break;

      let safetySteps = 0;
      while (table.phase !== 'SHOWDOWN' && table.phase !== 'WAITING' && safetySteps < 200) {
        const active = table.seats[table.activeSeatIndex];
        expect(active).not.toBeNull();
        const decision = decideBotAction(table, active!);
        const res = table.handleAction(active!.id, decision.action, decision.amount);
        expect(res.ok).toBe(true);
        safetySteps++;
      }

      expect(table.phase).toBe('SHOWDOWN');
      // Exact chip conservation across all 6 seats
      const sumChips = table.getSeatedPlayers().reduce((acc, p) => acc + p.chips, 0);
      expect(sumChips).toBe(6000);
    }

    // Audit every transaction in the 10-hand bot session
    for (const tx of table.transactions) {
      expect(tx.balanceBefore + tx.delta).toBe(tx.balanceAfter);
    }
  });

  it('enforces Pot-Limit Omaha strict 2-hole + 3-board rule and pot-limit bet cap', () => {
    // 4 spades on board + only 1 spade in hand MUST NOT be a flush in Omaha!
    const omahaHand = evaluateHandForVariant(
      [c('As'), c('Kd'), c('Qc'), c('Jh')],
      [c('2s'), c('5s'), c('8s'), c('10s'), c('3d')],
      'omaha_plo'
    );
    expect(omahaHand?.category).not.toBe('Flush');

    // Table deals 4 hole cards and enforces Pot-Limit cap
    const table = new PokerTable(
      'OMAHA_TEST',
      { ...defaultSettings, variant: 'omaha_plo' },
      { onStateChange: () => {} },
      { manualTiming: true }
    );
    table.sitPlayer({ id: 'p1', socketId: 's1', name: 'Alice', avatar: 'A', seatIndex: 0 });
    table.sitPlayer({ id: 'p2', socketId: 's2', name: 'Bob', avatar: 'B', seatIndex: 1 });
    table.startNewHand();

    expect(table.seats[0]?.holeCards.length).toBe(4);
    expect(table.seats[1]?.holeCards.length).toBe(4);

    const active = table.seats[table.activeSeatIndex]!;
    const maxAllowed = table.getMaxTotalBetForPlayer(active);
    expect(maxAllowed).toBeLessThan(1000);
    // Attempting to raise above Pot-Limit cap must be rejected
    const overRaise = table.handleAction(active.id, 'raise', maxAllowed + 100);
    expect(overRaise.ok).toBe(false);
    // Raising to Pot-Limit cap succeeds
    const legalRaise = table.handleAction(active.id, 'raise', maxAllowed);
    expect(legalRaise.ok).toBe(true);
  });

  it('implements Short Deck 6+ (36-card deck, Flush > Full House, A-6-7-8-9 straight, and Antes)', () => {
    expect(createDeck('short_deck').length).toBe(36);

    const flush = evaluateHandForVariant(
      [c('As'), c('Ks')],
      [c('Qs'), c('9s'), c('6s'), c('7d'), c('8c')],
      'short_deck'
    );
    const fullHouse = evaluateHandForVariant(
      [c('Ad'), c('Ac')],
      [c('Ah'), c('Kd'), c('Kc'), c('7d'), c('8c')],
      'short_deck'
    );
    expect(flush?.category).toBe('Flush');
    expect(fullHouse?.category).toBe('Full House');
    // Flush MUST beat Full House in Short Deck 6+
    expect(compareScores(flush!.score, fullHouse!.score)).toBeGreaterThan(0);

    // A-6-7-8-9 low straight
    const lowStraight = evaluateHandForVariant(
      [c('As'), c('6d')],
      [c('7c'), c('8h'), c('9s'), c('Kd'), c('Qc')],
      'short_deck'
    );
    expect(lowStraight?.category).toBe('Straight');
    expect(lowStraight?.description).toContain('Nine High');

    // Table posts antes logged in ledger
    const table = new PokerTable(
      'SHORT_TEST',
      { ...defaultSettings, variant: 'short_deck' },
      { onStateChange: () => {} },
      { manualTiming: true }
    );
    table.sitPlayer({ id: 'p1', socketId: 's1', name: 'Alice', avatar: 'A', seatIndex: 0 });
    table.sitPlayer({ id: 'p2', socketId: 's2', name: 'Bob', avatar: 'B', seatIndex: 1 });
    table.startNewHand();
    expect(table.transactions.some((t) => t.type === 'ANTE')).toBe(true);
  });

  it('implements Crazy Pineapple 3-card deal and post-flop DISCARD phase', () => {
    const table = new PokerTable(
      'PINE_TEST',
      { ...defaultSettings, variant: 'pineapple' },
      { onStateChange: () => {} },
      { manualTiming: true }
    );
    table.sitPlayer({ id: 'p1', socketId: 's1', name: 'Alice', avatar: 'A', seatIndex: 0 });
    table.sitPlayer({ id: 'p2', socketId: 's2', name: 'Bob', avatar: 'B', seatIndex: 1 });
    table.startNewHand();

    expect(table.seats[0]?.holeCards.length).toBe(3);
    expect(table.seats[1]?.holeCards.length).toBe(3);

    // Complete pre-flop betting (SB calls, BB checks)
    const first = table.seats[table.activeSeatIndex]!;
    table.handleAction(first.id, 'call');
    const second = table.seats[table.activeSeatIndex]!;
    table.handleAction(second.id, 'check');

    // Should now be in DISCARD phase with 3 flop cards dealt
    expect(table.phase).toBe('DISCARD');
    expect(table.communityCards.length).toBe(3);
    expect(table.seats[0]?.needsDiscard).toBe(true);
    expect(table.seats[1]?.needsDiscard).toBe(true);

    // Both players discard 1 card
    const d1 = chooseBotDiscardCard(table.seats[0]!.holeCards, table.communityCards);
    const d2 = chooseBotDiscardCard(table.seats[1]!.holeCards, table.communityCards);
    expect(table.handleDiscard('p1', d1).ok).toBe(true);
    expect(table.phase).toBe('DISCARD');
    expect(table.handleDiscard('p2', d2).ok).toBe(true);

    // Now transitions into FLOP betting with 2 hole cards each!
    expect(table.phase).toBe('FLOP');
    expect(table.seats[0]?.holeCards.length).toBe(2);
    expect(table.seats[1]?.holeCards.length).toBe(2);
  });

  it('creates a 20-card deck for Royal Flush 20 variant', () => {
    const deck = createDeck('royal_holdem');
    expect(deck.length).toBe(20);
    expect(deck.every((card) => card.rank >= 10)).toBe(true);
  });

  it('deals 5 hole cards in Big O and enforces exact 2+3 Omaha evaluation', () => {
    const hand = evaluateHandForVariant(
      [c('As'), c('Ac'), c('Ks'), c('Qs'), c('2d')],
      [c('Js'), c('10s'), c('3s'), c('4h'), c('9c')],
      'big_o'
    );
    expect(hand?.category).toBe('Flush');
  });

  it('enforces Push-or-Fold only in All-In or Fold mode', () => {
    const table = new PokerTable(
      'AOF_TEST',
      { ...defaultSettings, variant: 'allin_or_fold' },
      { onStateChange: () => {} },
      { manualTiming: true }
    );
    table.sitPlayer({ id: 'p1', socketId: 's1', name: 'Alice', avatar: 'A', seatIndex: 0 });
    table.sitPlayer({ id: 'p2', socketId: 's2', name: 'Bob', avatar: 'B', seatIndex: 1 });
    table.startNewHand();

    const first = table.seats[table.activeSeatIndex]!;
    expect(table.handleAction(first.id, 'call').ok).toBe(false);
    expect(table.handleAction(first.id, 'all-in').ok).toBe(true);
  });

  it('skips Preflop to Flop in Bomb Pot and supports Rabbit Hunt after early fold', () => {
    const table = new PokerTable(
      'BOMB_TEST',
      { ...defaultSettings, variant: 'bomb_pot' },
      { onStateChange: () => {} },
      { manualTiming: true }
    );
    table.sitPlayer({ id: 'p1', socketId: 's1', name: 'Alice', avatar: 'A', seatIndex: 0 });
    table.sitPlayer({ id: 'p2', socketId: 's2', name: 'Bob', avatar: 'B', seatIndex: 1 });
    table.startNewHand();

    expect(table.phase).toBe('FLOP');
    expect(table.communityCards.length).toBe(3);

    const active = table.seats[table.activeSeatIndex]!;
    table.handleAction(active.id, 'fold');
    expect(table.phase).toBe('SHOWDOWN');

    const rabbit = table.rabbitHunt();
    expect(rabbit.ok).toBe(true);
    expect(rabbit.cards?.length).toBe(2);
    expect(table.rabbitCards.length).toBe(2);
  });

  it('allows an eliminated player to rebuy and records a REBUY transaction', () => {
    const table = new PokerTable(
      'REBUY_TEST',
      { ...defaultSettings, startingChips: 1000 },
      { onStateChange: () => {} },
      { manualTiming: true }
    );
    table.sitPlayer({ id: 'p1', socketId: 's1', name: 'Alice', avatar: 'A', seatIndex: 0, chips: 500 });
    table.sitPlayer({ id: 'p2', socketId: 's2', name: 'Bob', avatar: 'B', seatIndex: 1, chips: 500 });
    // Simulate busted state on p1
    table.seats[0]!.chips = 0;
    table.seats[0]!.eliminated = true;

    const res = table.rebuyPlayer('p1');
    expect(res.ok).toBe(true);
    expect(table.seats[0]!.chips).toBe(1000);
    expect(table.seats[0]!.eliminated).toBe(false);
    expect(table.transactions.some((t) => t.type === 'REBUY' && t.delta === 1000)).toBe(true);
  });

  it('allows the active player to spend +15s Time Bank from their 30s reserve', () => {
    const table = new PokerTable(
      'TIMEBANK_TEST',
      defaultSettings,
      { onStateChange: () => {} },
      { manualTiming: true }
    );
    table.sitPlayer({ id: 'p1', socketId: 's1', name: 'Alice', avatar: 'A', seatIndex: 0 });
    table.sitPlayer({ id: 'p2', socketId: 's2', name: 'Bob', avatar: 'B', seatIndex: 1 });
    table.startNewHand();

    const active = table.seats[table.activeSeatIndex]!;
    const other = table.getSeatedPlayers().find((p) => p.id !== active.id)!;

    // Non-active player cannot activate Time Bank
    expect(table.activateTimeBank(other.id).ok).toBe(false);

    // Active player starts with 30s, spends 15s twice, then runs out
    expect(active.timeBankSec).toBe(30);
    expect(table.activateTimeBank(active.id).ok).toBe(true);
    expect(active.timeBankSec).toBe(15);
    expect(table.activateTimeBank(active.id).ok).toBe(true);
    expect(active.timeBankSec).toBe(0);
    expect(table.activateTimeBank(active.id).ok).toBe(false);
  });

  it('deals 2 independent boards and conserves 100% of chips when Run It Twice is enabled', () => {
    const table = new PokerTable(
      'RIT_TEST',
      { ...defaultSettings, startingChips: 1000 },
      { onStateChange: () => {} },
      { manualTiming: true }
    );
    table.sitPlayer({ id: 'p1', socketId: 's1', name: 'Alice', avatar: 'A', seatIndex: 0 });
    table.sitPlayer({ id: 'p2', socketId: 's2', name: 'Bob', avatar: 'B', seatIndex: 1 });
    table.setRunItTwice(true);
    table.startNewHand();

    const first = table.seats[table.activeSeatIndex]!;
    table.handleAction(first.id, 'all-in');
    const second = table.seats[table.activeSeatIndex]!;
    table.handleAction(second.id, 'call');

    expect(table.phase).toBe('SHOWDOWN');
    expect(table.communityCards.length).toBe(5);
    expect(table.secondBoardCards.length).toBe(5);
    // Strict chip conservation across dual-board split
    const totalChips = table.getSeatedPlayers().reduce((sum, p) => sum + p.chips, 0);
    expect(totalChips).toBe(2000);
    expect(table.winners.some((w) => w.boardIndex === 1)).toBe(true);
    expect(table.winners.some((w) => w.boardIndex === 2)).toBe(true);
  });

  it('allows voluntary Show / Flash Cards after winning an uncontested pot', () => {
    const table = new PokerTable(
      'SHOW_TEST',
      defaultSettings,
      { onStateChange: () => {} },
      { manualTiming: true }
    );
    table.sitPlayer({ id: 'p1', socketId: 's1', name: 'Alice', avatar: 'A', seatIndex: 0 });
    table.sitPlayer({ id: 'p2', socketId: 's2', name: 'Bob', avatar: 'B', seatIndex: 1 });
    table.startNewHand();

    const folder = table.seats[table.activeSeatIndex]!;
    const winner = table.getSeatedPlayers().find((p) => p.id !== folder.id)!;
    table.handleAction(folder.id, 'fold');

    expect(table.phase).toBe('SHOWDOWN');
    // Before flashing, opponent cannot see winner's hole cards
    const stateBefore = table.getStateForPlayer(folder.id);
    const winnerSeatBefore = stateBefore.seats[winner.seatIndex]!;
    expect(winnerSeatBefore.holeCards.every((c) => c === null)).toBe(true);

    // Winner flashes cards!
    expect(table.showPlayerCards(winner.id).ok).toBe(true);
    const stateAfter = table.getStateForPlayer(folder.id);
    const winnerSeatAfter = stateAfter.seats[winner.seatIndex]!;
    expect(winnerSeatAfter.holeCards.every((c) => c !== null)).toBe(true);
    expect(winnerSeatAfter.shownCards).toBe(true);
  });

  const makeTable = (override: Partial<typeof defaultSettings> = {}) =>
    new PokerTable(
      'TEST_ROOM',
      { ...defaultSettings, ...override },
      { onStateChange: () => {} },
      { manualTiming: true }
    );

  it('Courchevel deals 5 hole cards + 1 face-up Spit Card preflop, then 2 remaining Flop cards', () => {
    const table = makeTable({ variant: 'courchevel' });
    table.sitPlayer({ id: 'p1', socketId: 's1', name: 'Alice', avatar: 'A' });
    table.sitPlayer({ id: 'p2', socketId: 's2', name: 'Bob', avatar: 'B' });
    expect(table.startNewHand().ok).toBe(true);

    expect(table.phase).toBe('PREFLOP');
    expect(table.communityCards).toHaveLength(1);
    expect(table.getPlayerById('p1')!.holeCards).toHaveLength(5);
    expect(table.getPlayerById('p2')!.holeCards).toHaveLength(5);

    // Complete preflop -> Flop should have exactly 3 cards total (1 spit + 2 dealt)
    const first = table.seats[table.activeSeatIndex]!;
    expect(table.handleAction(first.id, 'call').ok).toBe(true);
    const second = table.seats[table.activeSeatIndex]!;
    expect(table.handleAction(second.id, 'check').ok).toBe(true);

    expect(table.phase).toBe('FLOP');
    expect(table.communityCards).toHaveLength(3);
  });

  it('Irish Poker deals 4 hole cards and requires 2 post-flop discards down to 2 cards', () => {
    const table = makeTable({ variant: 'irish_poker' });
    table.sitPlayer({ id: 'p1', socketId: 's1', name: 'Alice', avatar: 'A' });
    table.sitPlayer({ id: 'p2', socketId: 's2', name: 'Bob', avatar: 'B' });
    expect(table.startNewHand().ok).toBe(true);

    expect(table.getPlayerById('p1')!.holeCards).toHaveLength(4);
    expect(table.getPlayerById('p2')!.holeCards).toHaveLength(4);

    // Complete preflop -> enters DISCARD phase needing 2 discards each
    const first = table.seats[table.activeSeatIndex]!;
    table.handleAction(first.id, 'call');
    const second = table.seats[table.activeSeatIndex]!;
    table.handleAction(second.id, 'check');

    expect(table.phase).toBe('DISCARD');
    const p1 = table.getPlayerById('p1')!;
    const p2 = table.getPlayerById('p2')!;
    expect(p1.needsDiscardCount).toBe(2);
    expect(p2.needsDiscardCount).toBe(2);

    // First discard leaves 1 more needed
    expect(table.handleDiscard(p1.id, p1.holeCards[0].id).ok).toBe(true);
    expect(p1.needsDiscardCount).toBe(1);
    expect(p1.needsDiscard).toBe(true);
    expect(table.phase).toBe('DISCARD');

    // Second discard finishes p1
    expect(table.handleDiscard(p1.id, p1.holeCards[0].id).ok).toBe(true);
    expect(p1.holeCards).toHaveLength(2);
    expect(p1.needsDiscard).toBe(false);

    // p2 drops 2 cards -> transitions to FLOP betting
    table.handleDiscard(p2.id, p2.holeCards[0].id);
    table.handleDiscard(p2.id, p2.holeCards[0].id);
    expect(p2.holeCards).toHaveLength(2);
    expect(table.phase).toBe('FLOP');
  });

  it('Live UTG 2×BB Straddle posts 2×BB from UTG and gives UTG last preflop action', () => {
    const table = makeTable({
      smallBlind: 25,
      bigBlind: 50,
      customRules: { straddleEnabled: true },
    });
    table.sitPlayer({ id: 'p1', socketId: 's1', name: 'A', avatar: 'A', seatIndex: 0 });
    table.sitPlayer({ id: 'p2', socketId: 's2', name: 'B', avatar: 'B', seatIndex: 1 });
    table.sitPlayer({ id: 'p3', socketId: 's3', name: 'C', avatar: 'C', seatIndex: 2 });

    expect(table.startNewHand().ok).toBe(true);
    expect(table.straddleSeatIndex).toBeGreaterThanOrEqual(0);
    const straddler = table.seats[table.straddleSeatIndex]!;
    expect(straddler.straddled).toBe(true);
    expect(straddler.currentBet).toBe(100);
    expect(table.currentBet).toBe(100);
    expect(table.transactions.some((t) => t.type === 'STRADDLE')).toBe(true);
    // Straddler is NOT first to act; action starts to their left
    expect(table.activeSeatIndex).not.toBe(table.straddleSeatIndex);
  });

  it('7-2 Bounty side-game auto-reveals 7-2 and collects 2×BB from every opponent on win', () => {
    const table = makeTable({
      smallBlind: 25,
      bigBlind: 50,
      startingChips: 1000,
      customRules: { sevenDeuceBounty: true },
    });
    table.sitPlayer({ id: 'p1', socketId: 's1', name: 'Bluffer', avatar: 'A', seatIndex: 0 });
    table.sitPlayer({ id: 'p2', socketId: 's2', name: 'Victim', avatar: 'B', seatIndex: 1 });
    table.startNewHand();

    // Force active player to fold so opponent wins uncontested holding 7-2
    const folder = table.seats[table.activeSeatIndex]!;
    const winner = table.getSeatedPlayers().find((p) => p.id !== folder.id)!;
    winner.holeCards = [
      { rank: 7, suit: 'spades', id: '7s' },
      { rank: 2, suit: 'diamonds', id: '2d' },
    ];
    const victimChipsBeforeFold = folder.chips;
    table.handleAction(folder.id, 'fold');

    expect(table.phase).toBe('SHOWDOWN');
    expect(table.sevenDeuceEvent).not.toBeNull();
    expect(table.sevenDeuceEvent!.winnerId).toBe(winner.id);
    expect(table.sevenDeuceEvent!.totalBounty).toBe(100);
    expect(winner.shownCards).toBe(true);
    expect(folder.chips).toBe(victimChipsBeforeFold - 100);
    expect(table.transactions.some((t) => t.type === 'SEVEN_DEUCE_BOUNTY')).toBe(true);
  });

  it('Host Pause freezes actions and Top-Up reloads short stacks between hands', () => {
    const table = makeTable({ smallBlind: 25, bigBlind: 50, startingChips: 2000 });
    table.sitPlayer({ id: 'p1', socketId: 's1', name: 'A', avatar: 'A', chips: 800 });
    table.sitPlayer({ id: 'p2', socketId: 's2', name: 'B', avatar: 'B', chips: 2000 });

    // Top-up while WAITING works immediately
    const topRes = table.topUpPlayer('p1');
    expect(topRes.ok).toBe(true);
    expect(topRes.added).toBe(1200);
    expect(table.getPlayerById('p1')!.chips).toBe(2000);

    // Start hand & pause -> actions rejected while paused, allowed after resume
    table.startNewHand();
    table.setPaused(true);
    const active = table.seats[table.activeSeatIndex]!;
    expect(table.handleAction(active.id, 'fold').ok).toBe(false);

    table.setPaused(false);
    expect(table.handleAction(active.id, 'fold').ok).toBe(true);
  });

  it('Double Board Holdem deals 2 simultaneous 5-card boards from Flop to River and splits pot 50/50', () => {
    const table = makeTable({ variant: 'double_board', startingChips: 1000 });
    table.sitPlayer({ id: 'p1', socketId: 's1', name: 'A', avatar: 'A', seatIndex: 0 });
    table.sitPlayer({ id: 'p2', socketId: 's2', name: 'B', avatar: 'B', seatIndex: 1 });
    expect(table.startNewHand().ok).toBe(true);
    expect(table.isDoubleBoard).toBe(true);

    // Complete preflop -> Flop deals 3 cards on BOTH Board 1 and Board 2
    const first = table.seats[table.activeSeatIndex]!;
    table.handleAction(first.id, 'call');
    const second = table.seats[table.activeSeatIndex]!;
    table.handleAction(second.id, 'check');

    expect(table.phase).toBe('FLOP');
    expect(table.communityCards).toHaveLength(3);
    expect(table.secondBoardCards).toHaveLength(3);

    // Check down Flop, Turn, River -> both boards reach 5 cards and conserve chips strictly
    for (let s = 0; s < 6; s++) {
      if (table.phase === 'SHOWDOWN') break;
      const cur = table.seats[table.activeSeatIndex]!;
      table.handleAction(cur.id, 'check');
    }

    expect(table.phase).toBe('SHOWDOWN');
    expect(table.communityCards).toHaveLength(5);
    expect(table.secondBoardCards).toHaveLength(5);
    expect(table.winners.some((w) => w.boardIndex === 1)).toBe(true);
    expect(table.winners.some((w) => w.boardIndex === 2)).toBe(true);
    const totalChips = table.getSeatedPlayers().reduce((sum, p) => sum + p.chips, 0);
    expect(totalChips).toBe(2000);
  });

  it('3-Card Omaha deals 3 hole cards with zero discard and evaluates exact 2 hole + 3 board', () => {
    const table = makeTable({ variant: 'three_card_omaha' });
    table.sitPlayer({ id: 'p1', socketId: 's1', name: 'A', avatar: 'A' });
    table.sitPlayer({ id: 'p2', socketId: 's2', name: 'B', avatar: 'B' });
    table.startNewHand();
    expect(table.getPlayerById('p1')!.holeCards).toHaveLength(3);

    // Complete preflop -> goes straight to FLOP (NOT DISCARD!)
    table.handleAction(table.seats[table.activeSeatIndex]!.id, 'call');
    table.handleAction(table.seats[table.activeSeatIndex]!.id, 'check');
    expect(table.phase).toBe('FLOP');
    expect(table.getPlayerById('p1')!.holeCards).toHaveLength(3);

    // Verify exact 2+3 evaluator: 4 spades on board + only 1 spade in 3-card hand is NOT a flush
    const res = evaluateHandForVariant(
      [c('As'), c('Kd'), c('Qc')],
      [c('Ks'), c('9s'), c('6s'), c('3s'), c('2d')],
      'three_card_omaha'
    );
    expect(res?.category).not.toBe('Flush');
  });

  it('Run It 3x deals 3 independent boards on All-In and conserves chips across all 3 thirds', () => {
    const table = makeTable({ startingChips: 1000 });
    table.setRunItCount(3);
    table.sitPlayer({ id: 'p1', socketId: 's1', name: 'A', avatar: 'A' });
    table.sitPlayer({ id: 'p2', socketId: 's2', name: 'B', avatar: 'B' });
    table.startNewHand();

    table.handleAction(table.seats[table.activeSeatIndex]!.id, 'all-in');
    table.handleAction(table.seats[table.activeSeatIndex]!.id, 'call');

    expect(table.phase).toBe('SHOWDOWN');
    expect(table.communityCards).toHaveLength(5);
    expect(table.secondBoardCards).toHaveLength(5);
    expect(table.thirdBoardCards).toHaveLength(5);
    expect(table.winners.some((w) => w.boardIndex === 3)).toBe(true);
    const total = table.getSeatedPlayers().reduce((sum, p) => sum + p.chips, 0);
    expect(total).toBe(2000);
  });

  it('Stand-Up Squid Game penalizes last remaining Squid holder 3xBB and resets round', () => {
    const table = makeTable({
      smallBlind: 25,
      bigBlind: 50,
      startingChips: 1000,
      customRules: { squidGameEnabled: true },
    });
    table.sitPlayer({ id: 'p1', socketId: 's1', name: 'A', avatar: 'A', seatIndex: 0 });
    table.sitPlayer({ id: 'p2', socketId: 's2', name: 'B', avatar: 'B', seatIndex: 1 });
    table.startNewHand();

    const folder = table.seats[table.activeSeatIndex]!;
    const winner = table.getSeatedPlayers().find((p) => p.id !== folder.id)!;
    const loserBeforeFold = folder.chips;
    table.handleAction(folder.id, 'fold');

    // In 2-player game, 1 win leaves 1 Squid holder -> immediate 3xBB ($150) Squid Penalty!
    expect(table.squidEvent).not.toBeNull();
    expect(table.squidEvent!.loserId).toBe(folder.id);
    expect(table.squidEvent!.penaltyPaid).toBe(150);
    expect(folder.chips).toBe(loserBeforeFold - 150);
    // Fresh round resets both to hasSquid = true
    expect(winner.hasSquid).toBe(true);
    expect(folder.hasSquid).toBe(true);
  });

  it('Sit Out Next Hand queues sit-out mid-hand and Host Chop Deal settles stacks cleanly', () => {
    const table = makeTable({ startingChips: 1000 });
    table.sitPlayer({ id: 'p1', socketId: 's1', name: 'A', avatar: 'A', seatIndex: 0 });
    table.sitPlayer({ id: 'p2', socketId: 's2', name: 'B', avatar: 'B', seatIndex: 1 });
    table.startNewHand();

    const res = table.toggleSitOut('p1');
    expect(res.ok).toBe(true);
    expect(res.pending).toBe(true);
    expect(table.getPlayerById('p1')!.sitOutNextHand).toBe(true);

    // Finish hand -> Chop Deal works at SHOWDOWN
    table.handleAction(table.seats[table.activeSeatIndex]!.id, 'fold');
    const chopRes = table.executeChopDeal([
      { playerId: 'p1', amount: 1100 },
      { playerId: 'p2', amount: 900 },
    ]);
    expect(chopRes.ok).toBe(true);
    expect(table.getPlayerById('p1')!.chips).toBe(1100);
    expect(table.getPlayerById('p2')!.chips).toBe(900);
    expect(table.transactions.some((t) => t.type === 'CHOP_DEAL')).toBe(true);
  });

  it('Founder Unlimited Bankroll grants $10M auto-refill exclusively to Founder while opponents remain finite', () => {
    const table = makeTable({ startingChips: 1000, smallBlind: 25, bigBlind: 50 });
    table.sitPlayer({
      id: 'founder',
      socketId: 's1',
      name: 'Founder',
      avatar: 'A',
      seatIndex: 0,
      unlimitedBankroll: true,
    });
    table.sitPlayer({
      id: 'guest',
      socketId: 's2',
      name: 'Guest',
      avatar: 'B',
      seatIndex: 1,
      isBot: true,
    });

    const founder = table.getPlayerById('founder')!;
    const guest = table.getPlayerById('guest')!;
    expect(founder.unlimitedBankroll).toBe(true);
    expect(founder.chips).toBe(10_000_000);
    expect(guest.unlimitedBankroll).toBe(false);
    expect(guest.chips).toBe(1000);

    // Bots can never activate Founder Unlimited
    expect(table.setFounderUnlimited('guest', true).ok).toBe(false);

    // Minting chips works for Founder
    const mintRes = table.founderMintChips('founder', 500_000);
    expect(mintRes.ok).toBe(true);
    expect(founder.chips).toBe(10_500_000);
    expect(table.transactions.some((t) => t.type === 'FOUNDER_MINT')).toBe(true);

    // If Founder loses chips and finishes a hand, stack auto-replenishes back to >= $10M
    founder.chips = 500;
    table.startNewHand();
    table.handleAction(table.seats[table.activeSeatIndex]!.id, 'fold');
    expect(founder.chips).toBeGreaterThanOrEqual(10_000_000);
    expect(founder.eliminated).toBe(false);
  });

  it('Tracks consecutive winStreak for Hot-Streak Flame Aura and resets on loss', () => {
    const table = makeTable({ startingChips: 2000, smallBlind: 25, bigBlind: 50 });
    table.sitPlayer({ id: 'p1', socketId: 's1', name: 'A', avatar: 'A', seatIndex: 0 });
    table.sitPlayer({ id: 'p2', socketId: 's2', name: 'B', avatar: 'B', seatIndex: 1 });

    // Hand 1: force p1 to win uncontested
    table.startNewHand();
    if (table.seats[table.activeSeatIndex]!.id === 'p1') {
      table.handleAction('p1', 'call');
    }
    table.handleAction('p2', 'fold');
    expect(table.getPlayerById('p1')!.winStreak).toBe(1);
    expect(table.getPlayerById('p2')!.winStreak).toBe(0);

    // Hand 2: force p1 to win again -> winStreak reaches 2 (Hot-Streak Flame!)
    table.startNewHand();
    if (table.seats[table.activeSeatIndex]!.id === 'p1') {
      table.handleAction('p1', 'call');
    }
    table.handleAction('p2', 'fold');
    expect(table.getPlayerById('p1')!.winStreak).toBe(2);
    const pub = table.getStateForPlayer('p1', 'p1');
    expect(pub.seats[0]?.winStreak).toBe(2);
  });
});
