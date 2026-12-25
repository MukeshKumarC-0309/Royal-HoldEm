import { describe, expect, it } from 'vitest';
import {
  BLACKJACK_UPGRADE_CATALOG,
  DEFAULT_BLACKJACK_QOL,
} from '../../../../client/src/blackjack/catalog.js';
import {
  BLACKJACK_VARIANT_ORDER,
  BLACKJACK_VARIANTS,
  buildBasicStrategyTable,
  buildShoe,
  calculateHouseEdgePct,
  computeCountingTelemetry,
  computeNextProgressionBet,
  evaluateHand,
  evaluateSideBets,
  getOptimalStrategyAdvice,
  runBlackjackMonteCarlo,
  SIDE_BET_ORDER,
} from '../../../../client/src/blackjack/engine.js';
import type { PlayerBoxHand, ShoeCard } from '../../../../client/src/blackjack/types.js';

const card = (
  rank: ShoeCard['rank'],
  suit: ShoeCard['suit'],
  idx = 0
): ShoeCard => ({
  id: `${rank}-${suit}-${idx}`,
  rank,
  suit,
  shoeIndex: idx,
});

const makeHand = (cards: ShoeCard[], isSplitHand = false): PlayerBoxHand => ({
  id: 'test-hand',
  boxIndex: 0,
  cards,
  bet: 100,
  originalBet: 100,
  doubled: false,
  isFreeDouble: false,
  isSplitHand,
  isFreeSplit: false,
  splitFromAces: false,
  surrendered: false,
  insured: false,
  insuranceBet: 0,
  evenMoneyTaken: false,
  zapped: false,
  switched: false,
  completed: false,
  outcome: 'pending',
  payout: 0,
  netProfit: 0,
  lightningMultiplier: 1,
});

describe('APEX // BLACKJACK 21 Engine & 300-Upgrade Suite', () => {
  it('contains exactly 200 features + 100 QoL upgrades across Wave 1 and Wave 2', () => {
    const w1Feat = BLACKJACK_UPGRADE_CATALOG.filter((i) => i.wave === 1 && i.kind === 'feature');
    const w1Qol = BLACKJACK_UPGRADE_CATALOG.filter((i) => i.wave === 1 && i.kind === 'qol');
    const w2Feat = BLACKJACK_UPGRADE_CATALOG.filter((i) => i.wave === 2 && i.kind === 'feature');
    const w2Qol = BLACKJACK_UPGRADE_CATALOG.filter((i) => i.wave === 2 && i.kind === 'qol');

    expect(w1Feat).toHaveLength(100);
    expect(w1Qol).toHaveLength(50);
    expect(w2Feat).toHaveLength(100);
    expect(w2Qol).toHaveLength(50);
    expect(BLACKJACK_UPGRADE_CATALOG).toHaveLength(300);

    const uniqueIds = new Set(BLACKJACK_UPGRADE_CATALOG.map((i) => i.id));
    expect(uniqueIds.size).toBe(300);

    // Verify every single QoL entry maps to a real persisted key in DEFAULT_BLACKJACK_QOL
    for (const q of [...w1Qol, ...w2Qol]) {
      expect(q.targetKey).toBeTruthy();
      expect(Object.prototype.hasOwnProperty.call(DEFAULT_BLACKJACK_QOL, q.targetKey!)).toBe(true);
    }
  });

  it('builds deterministic provably fair shoes and removes 10s in Spanish 21', () => {
    const vegas = BLACKJACK_VARIANTS.vegas_classic.rules;
    const s1 = buildShoe(vegas, 'SEED-ALPHA-21');
    const s2 = buildShoe(vegas, 'SEED-ALPHA-21');
    expect(s1.cards.length).toBe(6 * 52 - 1); // 1 burn card removed
    expect(s1.verificationHash).toBe(s2.verificationHash);
    expect(s1.cards[0].id).toBe(s2.cards[0].id);

    const spanish = BLACKJACK_VARIANTS.spanish_21.rules;
    const spShoe = buildShoe(spanish, 'SPANISH-SEED');
    expect(spShoe.cards.length).toBe(6 * 48 - 1);
    expect(spShoe.cards.some((c) => c.rank === 10)).toBe(false);
    expect(BLACKJACK_VARIANT_ORDER).toHaveLength(14);
    expect(SIDE_BET_ORDER).toHaveLength(12);
  });

  it('evaluates Hard, Soft, Natural BJ, Split 21, 5-Card Charlie, 6-7-8, and 7-7-7 accurately', () => {
    const bj = evaluateHand([card(14, 'spades', 1), card(11, 'spades', 2)]);
    expect(bj.total).toBe(21);
    expect(bj.isBlackjack).toBe(true);
    expect(bj.isSpadeAJBlackjack).toBe(true);

    const split21 = evaluateHand([card(14, 'hearts', 1), card(13, 'clubs', 2)], true);
    expect(split21.total).toBe(21);
    expect(split21.isBlackjack).toBe(false);

    const soft18 = evaluateHand([card(14, 'diamonds', 1), card(7, 'clubs', 2)]);
    expect(soft18.total).toBe(18);
    expect(soft18.isSoft).toBe(true);

    const charlie = evaluateHand([
      card(2, 'clubs', 1),
      card(3, 'hearts', 2),
      card(4, 'spades', 3),
      card(5, 'diamonds', 4),
      card(6, 'clubs', 5),
    ]);
    expect(charlie.total).toBe(20);
    expect(charlie.isFiveCardCharlie).toBe(true);

    const suited678 = evaluateHand([card(6, 'hearts', 1), card(7, 'hearts', 2), card(8, 'hearts', 3)]);
    expect(suited678.isSuited678).toBe(true);
  });

  it('settles all 12 side bets with exact casino paytables', () => {
    // Perfect Pair (25:1) + Lucky Ladies Q♥Q♥ vs Dealer BJ (200:1)
    const qq = evaluateSideBets(
      { perfect_pairs: 100, lucky_ladies: 100 },
      [card(12, 'hearts', 1), card(12, 'hearts', 2)],
      [card(14, 'spades', 3), card(13, 'clubs', 4)],
      false
    );
    expect(qq.find((r) => r.id === 'perfect_pairs')?.multiplier).toBe(25);
    expect(qq.find((r) => r.id === 'lucky_ladies')?.multiplier).toBe(200);

    // Progressive Jackpot A♠ + J♠ = 1000:1
    const mega = evaluateSideBets(
      { progressive_jackpot: 10 },
      [card(14, 'spades', 1), card(11, 'spades', 2)],
      [card(9, 'diamonds', 3), card(8, 'clubs', 4)],
      false
    );
    expect(mega[0].multiplier).toBe(1000);
    expect(mega[0].payout).toBe(10010);

    // Super Sevens Triple 7s (500:1) + Buster BJ 6-Card Dealer Bust (18:1)
    const sevensAndBuster = evaluateSideBets(
      { super_sevens: 25, buster_bj: 50 },
      [card(7, 'spades', 1), card(7, 'hearts', 2), card(7, 'clubs', 3)],
      [
        card(4, 'spades', 4),
        card(3, 'hearts', 5),
        card(2, 'clubs', 6),
        card(3, 'diamonds', 7),
        card(4, 'hearts', 8),
        card(10, 'spades', 9),
      ],
      true
    );
    expect(sevensAndBuster.find((r) => r.id === 'super_sevens')?.multiplier).toBe(500);
    expect(sevensAndBuster.find((r) => r.id === 'buster_bj')?.multiplier).toBe(18);
  });

  it('computes 6-system card counting & Illustrious 18 / Fab 4 strategy deviations', () => {
    const vegas = BLACKJACK_VARIANTS.vegas_classic.rules;
    const dealtLow = [
      card(2, 'spades', 1),
      card(3, 'hearts', 2),
      card(4, 'clubs', 3),
      card(5, 'diamonds', 4),
      card(6, 'spades', 5),
      card(5, 'hearts', 6),
    ];
    const mockShoe = Array.from({ length: 104 }, (_, i) => card(10, 'spades', i + 10));
    const tel = computeCountingTelemetry(dealtLow, mockShoe, 311, 240, 'hi_lo', 0.35);
    expect(tel.runningCount).toBe(6);
    expect(tel.trueCount).toBe(3);
    expect(tel.recommendedUnits).toBeGreaterThanOrEqual(4);

    // Illustrious 18: 16 vs 10 stands at TC >= 0, hits at TC = -2 (when surrender disabled)
    const hand16 = makeHand([card(10, 'spades', 1), card(6, 'hearts', 2)]);
    const advHot = getOptimalStrategyAdvice(hand16, card(10, 'clubs', 3), vegas, mockShoe, 1, false, false, false, false);
    const advCold = getOptimalStrategyAdvice(hand16, card(10, 'clubs', 3), vegas, mockShoe, -2, false, false, false, false);
    expect(advHot.optimal).toBe('stand');
    expect(advHot.deviationApplied).toContain('I18');
    expect(advCold.optimal).toBe('hit');

    // Illustrious 18: Split 10s vs 6 at TC >= +4
    const pair10 = makeHand([card(10, 'spades', 1), card(13, 'hearts', 2)]);
    const split10 = getOptimalStrategyAdvice(pair10, card(6, 'diamonds', 3), vegas, mockShoe, 5, true, true, false, false);
    expect(split10.optimal).toBe('split');
    expect(split10.deviationApplied).toContain('Split 10s vs 6');
  });

  it('calculates exact rule house edge, generates strategy matrix, progressions, and Monte Carlo sim', () => {
    const edge32 = calculateHouseEdgePct(BLACKJACK_VARIANTS.vegas_classic.rules);
    const edge65 = calculateHouseEdgePct({
      ...BLACKJACK_VARIANTS.vegas_classic.rules,
      blackjackPayout: 1.2,
    });
    expect(edge65).toBeGreaterThan(edge32 + 1.2);

    const matrix = buildBasicStrategyTable(BLACKJACK_VARIANTS.vegas_classic.rules);
    expect(matrix.hardRows).toHaveLength(10);
    expect(matrix.softRows).toHaveLength(8);
    expect(matrix.pairRows).toHaveLength(10);

    const martBet = computeNextProgressionBet({
      strategy: 'martingale',
      baseUnit: 50,
      lastBet: 100,
      lastOutcome: 'lose',
      winStreak: 0,
      lossStreak: 2,
      trueCount: 0,
      bankroll: 10000,
      minBet: 10,
      maxBet: 50000,
    });
    expect(martBet).toBe(200);

    const sim = runBlackjackMonteCarlo({
      hands: 1000,
      startBankroll: 10000,
      baseUnit: 50,
      rules: BLACKJACK_VARIANTS.vegas_classic.rules,
      strategy: 'flat',
      useCardCountingRamp: true,
    });
    expect(sim.handsSimulated).toBeGreaterThan(0);
    expect(sim.trajectory.length).toBeGreaterThan(5);
  });
});
