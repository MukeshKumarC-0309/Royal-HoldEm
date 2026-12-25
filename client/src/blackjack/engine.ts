import type { Rank, Suit } from '@shared/types';
import type {
  ActionEVBreakdown,
  BettingStrategyId,
  BlackjackAchievement,
  BlackjackAction,
  BlackjackFeltTheme,
  BlackjackRules,
  BlackjackVariantId,
  BlackjackVariantSpec,
  CountingSystemId,
  CountingTelemetry,
  DealerPersonaId,
  DealerPersonaSpec,
  MonteCarloSimResult,
  PlayerBoxHand,
  ShoeCard,
  SideBetId,
  SideBetOutcome,
  SideBetSpec,
  StrategyAdvice,
} from './types';

export const SUITS: Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];
export const ALL_RANKS: Rank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

export const RANK_LABEL: Record<Rank, string> = {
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

export function cardPointValue(rank: Rank): number {
  if (rank === 14) return 11;
  if (rank >= 10) return 10;
  return rank;
}

export function formatShoeCardShort(c: ShoeCard): string {
  const s =
    c.suit === 'spades' ? '♠' : c.suit === 'hearts' ? '♥' : c.suit === 'diamonds' ? '♦' : '♣';
  return `${RANK_LABEL[c.rank]}${s}`;
}

// ============================================================================
// 14 AUTHENTIC BLACKJACK VARIANTS
// ============================================================================

const BASE_RULES: BlackjackRules = {
  decks: 6,
  blackjackPayout: 1.5,
  dealerHitsSoft17: false,
  doubleAfterSplit: true,
  doubleRestriction: 'any',
  surrender: 'late',
  dealerPeeks: true,
  resplitAces: true,
  hitSplitAces: false,
  maxSplitHands: 4,
  fiveCardCharlie: false,
  sixCardCharlie: false,
  removeTens: false,
  dealerPush22: false,
  dealerBothFaceUp: false,
  dealerWinsTies: false,
  allowSwitch: false,
  allowZap: false,
  freeDoublesSplits: false,
  lightningMultipliers: false,
  penetrationPct: 78,
  minBet: 10,
  maxBet: 50000,
  csmMode: false,
};

export const BLACKJACK_VARIANTS: Record<BlackjackVariantId, BlackjackVariantSpec> = {
  vegas_classic: {
    id: 'vegas_classic',
    name: 'Vegas Strip Classic 3:2',
    shortName: 'Vegas 3:2',
    badge: 'CLASSIC',
    tagline: 'Pure 6-deck Vegas Strip S17, DAS & Late Surrender.',
    accent: '#10b981',
    rules: { ...BASE_RULES },
    specialNotes: ['Blackjack pays 3:2', 'Dealer stands on all 17s', 'DAS & Late Surrender'],
  },
  european_enhc: {
    id: 'european_enhc',
    name: 'European Monte Carlo ENHC',
    shortName: 'European',
    badge: 'ENHC',
    tagline: 'No dealer hole card peek — double on 9–11 with Monte Carlo rules.',
    accent: '#38bdf8',
    rules: {
      ...BASE_RULES,
      decks: 6,
      dealerPeeks: false,
      doubleRestriction: '9_11',
      surrender: 'none',
    },
    specialNotes: ['No Dealer Peek (ENHC)', 'Double on 9, 10, 11', 'Dealer S17'],
  },
  atlantic_city: {
    id: 'atlantic_city',
    name: 'Atlantic City Boardwalk',
    shortName: 'Atlantic',
    badge: '8-DECK',
    tagline: '8-deck shoe with Late Surrender, DAS & 4-hand resplits.',
    accent: '#818cf8',
    rules: { ...BASE_RULES, decks: 8, surrender: 'late', resplitAces: false },
    specialNotes: ['8-Deck High-Penetration Shoe', 'Late Surrender Allowed', 'Resplit up to 4 hands'],
  },
  spanish_21: {
    id: 'spanish_21',
    name: 'Spanish 21 Super Bonus',
    shortName: 'Spanish 21',
    badge: 'NO 10s',
    tagline: '48-card decks (no 10s) — Player 21 always wins, 5/6/7-card & 6-7-8 / 7-7-7 bonuses!',
    accent: '#f59e0b',
    rules: {
      ...BASE_RULES,
      decks: 6,
      removeTens: true,
      dealerHitsSoft17: true,
      fiveCardCharlie: true,
      sixCardCharlie: true,
      hitSplitAces: true,
      surrender: 'late',
    },
    specialNotes: ['All 10-spot cards removed', 'Player 21 always beats Dealer 21', '5-Card 21 pays 3:2 · 6-7-8 & 7-7-7 Bonuses'],
  },
  blackjack_switch: {
    id: 'blackjack_switch',
    name: 'Blackjack Switch Dual-Hand',
    shortName: 'BJ Switch',
    badge: 'SWAP',
    tagline: 'Play 2 boxes & swap your top cards to forge monster hands — Dealer 22 pushes.',
    accent: '#22d3ee',
    rules: {
      ...BASE_RULES,
      decks: 6,
      blackjackPayout: 1.0,
      dealerHitsSoft17: true,
      dealerPush22: true,
      allowSwitch: true,
      surrender: 'none',
    },
    specialNotes: ['Swap top cards between Hand 1 & Hand 2', 'Dealer 22 pushes live hands', 'Natural BJ pays 1:1'],
  },
  double_exposure: {
    id: 'double_exposure',
    name: 'Double Exposure Open',
    shortName: '2× Open',
    badge: 'VISIBLE',
    tagline: 'BOTH dealer cards dealt face up for pure perfect-information strategy!',
    accent: '#f43f5e',
    rules: {
      ...BASE_RULES,
      decks: 6,
      blackjackPayout: 1.0,
      dealerBothFaceUp: true,
      dealerWinsTies: true,
      dealerHitsSoft17: true,
      surrender: 'none',
    },
    specialNotes: ['Both Dealer Cards Face-Up', 'Dealer wins non-BJ ties', 'Player BJ beats Dealer BJ'],
  },
  free_bet_21: {
    id: 'free_bet_21',
    name: 'Free Bet Blackjack',
    shortName: 'Free Bet',
    badge: 'FREE DBL',
    tagline: 'House pays your Doubles on 9–11 & Splits (non-10s) with golden Free Bet lamers!',
    accent: '#eab308',
    rules: {
      ...BASE_RULES,
      decks: 6,
      dealerHitsSoft17: true,
      dealerPush22: true,
      freeDoublesSplits: true,
      surrender: 'none',
    },
    specialNotes: ['FREE Double on Hard 9, 10, 11', 'FREE Split on all pairs except 10s', 'Dealer 22 pushes non-BJ hands'],
  },
  pontoon_uk: {
    id: 'pontoon_uk',
    name: 'British Pontoon 5-Card Trick',
    shortName: 'Pontoon',
    badge: '2:1 TRICK',
    tagline: '5-Card Trick pays 2:1 & Natural Pontoon pays 2:1 (ties go to bank).',
    accent: '#a855f7',
    rules: {
      ...BASE_RULES,
      decks: 6,
      blackjackPayout: 1.5,
      fiveCardCharlie: true,
      dealerWinsTies: true,
      dealerHitsSoft17: true,
      surrender: 'none',
    },
    specialNotes: ['5-Card Unbusted Trick pays 2:1', 'Natural Pontoon beats all', 'Twist & Stick classic tempo'],
  },
  super_fun_21: {
    id: 'super_fun_21',
    name: 'Super Fun 21 Diamond',
    shortName: 'Super Fun',
    badge: '6-CHARLIE',
    tagline: '6-Card 20 auto-wins, Diamond BJ pays 2:1, double on ANY number of cards!',
    accent: '#ec4899',
    rules: {
      ...BASE_RULES,
      decks: 2,
      blackjackPayout: 1.0,
      sixCardCharlie: true,
      dealerHitsSoft17: true,
      surrender: 'early',
    },
    specialNotes: ['Suited Diamond BJ pays 2:1', '6-Card hand ≤20 auto-wins', 'Early Surrender enabled'],
  },
  zappit_21: {
    id: 'zappit_21',
    name: 'Zappit Blackjack 15–18',
    shortName: 'Zappit 21',
    badge: '⚡ ZAP',
    tagline: 'Dealt a painful Hard 15, 16, 17, or 18? ZAP both cards for a brand-new 2-card draw!',
    accent: '#06b6d4',
    rules: {
      ...BASE_RULES,
      decks: 6,
      dealerHitsSoft17: true,
      dealerPush22: true,
      allowZap: true,
      surrender: 'none',
    },
    specialNotes: ['Zap Hard 15–18 into 2 fresh cards', 'Dealer 22 pushes', '3:2 Blackjack payout'],
  },
  lightning_21: {
    id: 'lightning_21',
    name: 'Quantum Lightning 21',
    shortName: 'Lightning',
    badge: '2×–25×',
    tagline: 'Every win charges a 2× to 25× Lightning Multiplier on your next winning total!',
    accent: '#3b82f6',
    rules: {
      ...BASE_RULES,
      decks: 6,
      lightningMultipliers: true,
      surrender: 'late',
    },
    specialNotes: ['Random 2×–25× Lightning Totals', 'Win twice in a row to trigger Boost', 'High-voltage multiplier payouts'],
  },
  turbo_speed_21: {
    id: 'turbo_speed_21',
    name: 'Hyper-Speed Single Deck',
    shortName: '1-Deck Turbo',
    badge: '1-DECK',
    tagline: 'Ultra-sharp Single-Deck 3:2 shoe with lightning card velocity & 0.17% base edge.',
    accent: '#14b8a6',
    rules: {
      ...BASE_RULES,
      decks: 1,
      penetrationPct: 68,
      dealerHitsSoft17: false,
      surrender: 'late',
    },
    specialNotes: ['Single 52-Card Deck', 'Highest natural card-counting swing', '3:2 Blackjack · S17'],
  },
  salon_prive: {
    id: 'salon_prive',
    name: 'Monte Carlo Salon Privé',
    shortName: 'Salon Privé',
    badge: 'VIP $250K',
    tagline: 'Private high-limit vault table with $100–$250K limits, Early Surrender & 2-deck shoe.',
    accent: '#fbbf24',
    rules: {
      ...BASE_RULES,
      decks: 2,
      minBet: 100,
      maxBet: 250000,
      surrender: 'early',
      resplitAces: true,
      hitSplitAces: true,
      fiveCardCharlie: true,
    },
    specialNotes: ['High-Limit $100–$250K Table', 'Early Surrender + Hit Split Aces', 'Player-favorable VIP rules'],
  },
  tournament_21: {
    id: 'tournament_21',
    name: 'Elimination Championship 21',
    shortName: 'Tournament',
    badge: 'MTT 6-MAX',
    tagline: 'Compete against 5 AI pros across 5 cut rounds with rotating button & Secret Bet!',
    accent: '#fb7185',
    rules: {
      ...BASE_RULES,
      decks: 6,
      minBet: 25,
      maxBet: 5000,
      surrender: 'late',
    },
    specialNotes: ['6-Player Elimination Bracket', '1 Hidden Secret Bet per match', 'Top stack takes championship trophy'],
  },
};

export const BLACKJACK_VARIANT_ORDER: BlackjackVariantId[] = [
  'vegas_classic',
  'lightning_21',
  'free_bet_21',
  'blackjack_switch',
  'zappit_21',
  'spanish_21',
  'double_exposure',
  'salon_prive',
  'turbo_speed_21',
  'european_enhc',
  'atlantic_city',
  'pontoon_uk',
  'super_fun_21',
  'tournament_21',
];

// ============================================================================
// 12 AUTHENTIC SIDE BETS
// ============================================================================

export const SIDE_BET_SPECS: Record<SideBetId, SideBetSpec> = {
  perfect_pairs: {
    id: 'perfect_pairs',
    name: 'Perfect Pairs',
    shortName: 'Perf Pairs',
    maxPayoutLabel: '25:1',
    description: 'First 2 player cards form a Mixed (6:1), Colored (12:1), or Perfect Suited (25:1) pair.',
    accent: '#22d3ee',
    houseEdgePct: 4.1,
    paytable: [
      { label: 'Perfect Pair (Same Suit)', payout: '25:1' },
      { label: 'Colored Pair', payout: '12:1' },
      { label: 'Mixed Pair', payout: '6:1' },
    ],
  },
  twenty_one_plus_3: {
    id: 'twenty_one_plus_3',
    name: '21+3 Poker',
    shortName: '21+3',
    maxPayoutLabel: '100:1',
    description: 'Your 2 cards + Dealer upcard form a 3-card poker hand.',
    accent: '#f59e0b',
    houseEdgePct: 3.24,
    paytable: [
      { label: 'Suited Three of a Kind', payout: '100:1' },
      { label: 'Straight Flush', payout: '40:1' },
      { label: 'Three of a Kind', payout: '30:1' },
      { label: 'Straight', payout: '10:1' },
      { label: 'Flush', payout: '5:1' },
    ],
  },
  buster_bj: {
    id: 'buster_bj',
    name: 'Buster Blackjack',
    shortName: 'Buster BJ',
    maxPayoutLabel: '250:1',
    description: 'Wins whenever the Dealer busts — massive scaling payouts for 5 to 8+ card busts!',
    accent: '#f43f5e',
    houseEdgePct: 6.2,
    paytable: [
      { label: '8+ Card Dealer Bust', payout: '250:1' },
      { label: '7-Card Dealer Bust', payout: '100:1' },
      { label: '6-Card Dealer Bust', payout: '18:1' },
      { label: '5-Card Dealer Bust', payout: '4:1' },
      { label: '3–4 Card Dealer Bust', payout: '2:1' },
    ],
  },
  lucky_ladies: {
    id: 'lucky_ladies',
    name: 'Lucky Ladies 20',
    shortName: 'Lucky 20',
    maxPayoutLabel: '200:1',
    description: 'Initial 2-card total of 20 — up to 200:1 for Pair of Queens of Hearts!',
    accent: '#ec4899',
    houseEdgePct: 6.8,
    paytable: [
      { label: 'Q♥ + Q♥ vs Dealer BJ', payout: '200:1' },
      { label: 'Q♥ + Q♥', payout: '125:1' },
      { label: 'Matched 20 (Same Suit/Rank)', payout: '25:1' },
      { label: 'Suited 20', payout: '10:1' },
      { label: 'Any 20', payout: '4:1' },
    ],
  },
  royal_match: {
    id: 'royal_match',
    name: 'Royal Match',
    shortName: 'Royal Match',
    maxPayoutLabel: '25:1',
    description: 'First 2 cards suited (2.5:1) or suited King + Queen Royal Match (25:1).',
    accent: '#eab308',
    houseEdgePct: 3.7,
    paytable: [
      { label: 'Suited King + Queen', payout: '25:1' },
      { label: 'Suited Blackjack', payout: '5:1' },
      { label: 'Easy Match (Any Suited)', payout: '2.5:1' },
    ],
  },
  hot_3: {
    id: 'hot_3',
    name: 'Hot 3 Totals',
    shortName: 'Hot 3',
    maxPayoutLabel: '100:1',
    description: 'Your 2 cards + Dealer upcard sum to 19, 20, 21, or Triple 7s (100:1).',
    accent: '#fb923c',
    houseEdgePct: 5.4,
    paytable: [
      { label: 'Triple 7s (7-7-7)', payout: '100:1' },
      { label: 'Suited 21', payout: '20:1' },
      { label: 'Unsuited 21', payout: '4:1' },
      { label: 'Total 20 / 19', payout: '2:1 / 1:1' },
    ],
  },
  top_3: {
    id: 'top_3',
    name: 'Top 3 Jackpot',
    shortName: 'Top 3',
    maxPayoutLabel: '270:1',
    description: 'High-volatility 3-card poker hunter: Trips (90:1), SF (180:1), Suited Trips (270:1).',
    accent: '#a855f7',
    houseEdgePct: 7.4,
    paytable: [
      { label: 'Suited Three of a Kind', payout: '270:1' },
      { label: 'Straight Flush', payout: '180:1' },
      { label: 'Three of a Kind', payout: '90:1' },
    ],
  },
  over_under_13: {
    id: 'over_under_13',
    name: 'Under 13 Sprint',
    shortName: 'Under 13',
    maxPayoutLabel: '1:1',
    description: 'Classic count-exploitable side bet: wins 1:1 when first 2 cards sum under 13 (Ace=1).',
    accent: '#14b8a6',
    houseEdgePct: 6.5,
    paytable: [{ label: '2-Card Sum < 13 (Ace=1)', payout: '1:1' }],
  },
  super_sevens: {
    id: 'super_sevens',
    name: 'Super Sevens',
    shortName: 'Super 7s',
    maxPayoutLabel: '500:1',
    description: 'Hit 7s off the top: One 7 (3:1), Two 7s (50:1 / 100:1), Three 7s (500:1)!',
    accent: '#10b981',
    houseEdgePct: 5.9,
    paytable: [
      { label: 'Three 7s (First 3 Cards)', payout: '500:1' },
      { label: 'Two Suited 7s', payout: '100:1' },
      { label: 'Two Unsuited 7s', payout: '50:1' },
      { label: 'First Card is 7', payout: '3:1' },
    ],
  },
  match_dealer: {
    id: 'match_dealer',
    name: 'Match the Dealer',
    shortName: 'Match Dlr',
    maxPayoutLabel: '14:1',
    description: 'Either of your initial cards matches the Dealer upcard rank (4:1 unsuited, 14:1 suited).',
    accent: '#38bdf8',
    houseEdgePct: 4.0,
    paytable: [
      { label: 'Suited Rank Match', payout: '14:1' },
      { label: 'Unsuited Rank Match', payout: '4:1' },
    ],
  },
  lucky_lucky: {
    id: 'lucky_lucky',
    name: 'Lucky Lucky 19–21',
    shortName: 'Lucky²',
    maxPayoutLabel: '200:1',
    description: 'Your 2 cards + Dealer upcard hit 6-7-8, 7-7-7, or 19/20/21 totals.',
    accent: '#6366f1',
    houseEdgePct: 3.9,
    paytable: [
      { label: 'Suited 7-7-7', payout: '200:1' },
      { label: 'Suited 6-7-8', payout: '100:1' },
      { label: 'Unsuited 7-7-7 / 6-7-8', payout: '50:1 / 30:1' },
      { label: 'Suited 21 / Any 21', payout: '15:1 / 3:1' },
      { label: '19 or 20', payout: '2:1' },
    ],
  },
  progressive_jackpot: {
    id: 'progressive_jackpot',
    name: 'Quantum Jackpot',
    shortName: 'Jackpot',
    maxPayoutLabel: '1000:1',
    description: 'Suited Ace+Jack of Spades triggers the live growing Quantum Salon Jackpot!',
    accent: '#fbbf24',
    houseEdgePct: 4.5,
    paytable: [
      { label: 'A♠ + J♠ Natural 21', payout: '1000:1 (MEGA)' },
      { label: 'Suited Blackjack', payout: '25:1' },
      { label: 'Any Blackjack', payout: '5:1' },
    ],
  },
};

export const SIDE_BET_ORDER: SideBetId[] = [
  'perfect_pairs',
  'twenty_one_plus_3',
  'buster_bj',
  'lucky_ladies',
  'royal_match',
  'hot_3',
  'top_3',
  'over_under_13',
  'super_sevens',
  'match_dealer',
  'lucky_lucky',
  'progressive_jackpot',
];

// ============================================================================
// 8 DEALER PERSONAS & 8 FELT THEMES
// ============================================================================

export const DEALER_PERSONAS: Record<DealerPersonaId, DealerPersonaSpec> = {
  victoria: {
    id: 'victoria',
    name: 'Victoria Vance',
    title: 'Salon Privé Croupier',
    venue: 'Monte Carlo',
    accent: '#fbbf24',
    avatar: 'crest-crown',
    greeting: 'Welcome to Salon 21. Place your wagers when ready.',
    winQuote: 'Exquisite timing. Paying the table.',
    bjQuote: 'Natural 21! Pure Monte Carlo elegance.',
    bustQuote: 'House busts — congratulations to the active boxes.',
    tipQuote: 'Your generosity honours the felt. Good cards ahead.',
  },
  kenji: {
    id: 'kenji',
    name: 'Kenji Sato',
    title: 'Quantum Velocity Dealer',
    venue: 'Neo-Tokyo',
    accent: '#22d3ee',
    avatar: 'crest-cyber',
    greeting: 'Shoe synchronized. Let’s set a lethal pace.',
    winQuote: 'Clean execution. Payout transmitted.',
    bjQuote: 'Instant 21! Precision strike.',
    bustQuote: 'Overload on the house side — chips are yours.',
    tipQuote: 'Appreciated, Legend. Keep the streak sharp.',
  },
  elena: {
    id: 'elena',
    name: 'Elena Rostova',
    title: 'High-Limit Vault Host',
    venue: 'Zurich VIP',
    accent: '#a855f7',
    avatar: 'crest-diamond',
    greeting: 'Private shoe cut fresh for you. Stakes are open.',
    winQuote: 'Calculated and rewarded.',
    bjQuote: 'Flawless Natural Blackjack — 3 to 2 paid.',
    bustQuote: 'Dealer breaks. Well played.',
    tipQuote: 'Thank you kindly. Fortune favors class.',
  },
  marcus: {
    id: 'marcus',
    name: 'Marcus Sterling',
    title: 'Vegas Pit Master',
    venue: 'The Strip',
    accent: '#10b981',
    avatar: 'crest-spade',
    greeting: 'Fresh cut on the Strip! Let’s stack some checks.',
    winQuote: 'Winner winner — paying out right now!',
    bjQuote: 'BOOM! Natural 21 right off the top!',
    bustQuote: 'Dealer busts out! Everybody eats!',
    tipQuote: 'Much obliged! Best tipper on the Strip!',
  },
  aria: {
    id: 'aria',
    name: 'Aria Nova',
    title: 'Holographic AI Croupier',
    venue: 'Orbit Casino',
    accent: '#38bdf8',
    avatar: 'crest-prism',
    greeting: 'Quantum RNG locked. Probability field initialized.',
    winQuote: 'Positive EV realized. Credits transferred.',
    bjQuote: 'Optimal 21 achieved! 150% return.',
    bustQuote: 'House exceeded threshold 21. Payout dispatched.',
    tipQuote: 'Karma coefficient boosted +12%. Thank you!',
  },
  don: {
    id: 'don',
    name: 'Don Moretti',
    title: 'Velvet Room Boss',
    venue: 'Bellagio Vault',
    accent: '#f43f5e',
    avatar: 'crest-wolf',
    greeting: 'Step inside the velvet room. Play bold.',
    winQuote: 'Respect. The house pays its debts.',
    bjQuote: 'Twenty-one on the nose — magnificent.',
    bustQuote: 'Too heavy on the draw. Take the pot.',
    tipQuote: 'You know how to treat the house. Respect.',
  },
  thorp: {
    id: 'thorp',
    name: 'Prof. E. Thorp',
    title: 'MIT Advantage Mentor',
    venue: 'Cambridge Lab',
    accent: '#14b8a6',
    avatar: 'crest-apex',
    greeting: 'Track the true count, size with Kelly, beat the house.',
    winQuote: 'Textbook expected value realization.',
    bjQuote: 'Natural 21 — the statistical engine of your edge!',
    bustQuote: 'High-card density forced the dealer bust.',
    tipQuote: 'Tip logged — keeping pit heat at zero!',
  },
  fortuna: {
    id: 'fortuna',
    name: 'Lady Fortuna',
    title: 'Golden Sovereign',
    venue: 'Macau Grand',
    accent: '#f59e0b',
    avatar: 'crest-phoenix',
    greeting: 'May the golden shoe smile upon every box tonight.',
    winQuote: 'Golden victory! Collecting your reward.',
    bjQuote: 'Royal Blackjack! Shimmering 21!',
    bustQuote: 'Fortune breaks the dealer’s hand!',
    tipQuote: 'Golden karma returned tenfold!',
  },
};

export const BLACKJACK_FELT_THEMES: Record<
  BlackjackFeltTheme,
  {
    name: string;
    swatch: string;
    feltBg: string;
    railBg: string;
    borderAccent: string;
    arcText: string;
  }
> = {
  monte_carlo_emerald: {
    name: 'Monte Carlo Emerald',
    swatch: '#0d6846',
    feltBg:
      'radial-gradient(ellipse at 50% 24%, #117a53 0%, #094933 56%, #04251a 100%)',
    railBg: 'linear-gradient(180deg, #3a2618 0%, #1c120c 52%, #0e0805 100%)',
    borderAccent: 'rgba(251, 191, 36, 0.55)',
    arcText: 'rgba(253, 230, 138, 0.34)',
  },
  midnight_obsidian: {
    name: 'Midnight Obsidian',
    swatch: '#181e2c',
    feltBg:
      'radial-gradient(ellipse at 50% 24%, #1f283b 0%, #0e1320 56%, #060911 100%)',
    railBg: 'linear-gradient(180deg, #222938 0%, #0f131c 55%, #07090f 100%)',
    borderAccent: 'rgba(34, 211, 238, 0.55)',
    arcText: 'rgba(103, 232, 249, 0.3)',
  },
  vegas_crimson: {
    name: 'Vegas Velvet Crimson',
    swatch: '#7d172b',
    feltBg:
      'radial-gradient(ellipse at 50% 24%, #8f1d34 0%, #520f1e 56%, #28060e 100%)',
    railBg: 'linear-gradient(180deg, #3b1e1c 0%, #1d0d0d 55%, #0d0505 100%)',
    borderAccent: 'rgba(251, 191, 36, 0.6)',
    arcText: 'rgba(254, 215, 170, 0.34)',
  },
  sapphire_cyber: {
    name: 'Sapphire Cyber Salon',
    swatch: '#134278',
    feltBg:
      'radial-gradient(ellipse at 50% 24%, #18518f 0%, #0c2b52 56%, #05142a 100%)',
    railBg: 'linear-gradient(180deg, #1a2a42 0%, #0d1626 55%, #060a14 100%)',
    borderAccent: 'rgba(56, 189, 248, 0.6)',
    arcText: 'rgba(125, 211, 252, 0.34)',
  },
  royal_gold: {
    name: 'Royal Sovereign Gold',
    swatch: '#785a1c',
    feltBg:
      'radial-gradient(ellipse at 50% 24%, #5c4518 0%, #34260d 56%, #181105 100%)',
    railBg: 'linear-gradient(180deg, #473415 0%, #241908 55%, #120c04 100%)',
    borderAccent: 'rgba(250, 204, 21, 0.72)',
    arcText: 'rgba(254, 240, 138, 0.36)',
  },
  tokyo_neon: {
    name: 'Tokyo Neon Violet',
    swatch: '#4c1d78',
    feltBg:
      'radial-gradient(ellipse at 50% 24%, #521f80 0%, #2a104a 56%, #120624 100%)',
    railBg: 'linear-gradient(180deg, #2b1844 0%, #150b24 55%, #090412 100%)',
    borderAccent: 'rgba(232, 121, 249, 0.62)',
    arcText: 'rgba(240, 171, 252, 0.34)',
  },
  monaco_ivory: {
    name: 'Monaco Teal Luxe',
    swatch: '#0f5e66',
    feltBg:
      'radial-gradient(ellipse at 50% 24%, #13707a 0%, #0a3e45 56%, #041d21 100%)',
    railBg: 'linear-gradient(180deg, #2d261f 0%, #17130f 55%, #0a0806 100%)',
    borderAccent: 'rgba(45, 212, 191, 0.58)',
    arcText: 'rgba(153, 246, 228, 0.34)',
  },
  emerald_carbon: {
    name: 'Emerald Carbon Fiber',
    swatch: '#0c3b2e',
    feltBg:
      'radial-gradient(ellipse at 50% 24%, #0f4c3c 0%, #092620 56%, #04110f 100%)',
    railBg: 'linear-gradient(180deg, #1d2625 0%, #0e1312 55%, #060908 100%)',
    borderAccent: 'rgba(52, 211, 153, 0.62)',
    arcText: 'rgba(110, 231, 183, 0.32)',
  },
};

// ============================================================================
// PROVABLY FAIR SEEDED SHOE ENGINE
// ============================================================================

function hashSeed(seedStr: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateProvablyFairSeed(): string {
  const bytes = Array.from({ length: 12 }, () =>
    Math.floor(Math.random() * 256)
      .toString(16)
      .padStart(2, '0')
  ).join('');
  return `APEX21-${bytes.toUpperCase()}`;
}

export function computePseudoHash(input: string): string {
  const h1 = hashSeed(input).toString(16).padStart(8, '0');
  const h2 = hashSeed(`${input}:v2`).toString(16).padStart(8, '0');
  const h3 = hashSeed(`${input}:salt`).toString(16).padStart(8, '0');
  const h4 = hashSeed(`${input}:apex21`).toString(16).padStart(8, '0');
  return `${h1}${h2}${h3}${h4}`.toUpperCase();
}

export function buildShoe(
  rules: BlackjackRules,
  seed: string
): {
  cards: ShoeCard[];
  cutCardIndex: number;
  burnCard: ShoeCard;
  verificationHash: string;
} {
  const raw: ShoeCard[] = [];
  let idx = 0;
  for (let d = 0; d < rules.decks; d++) {
    for (const suit of SUITS) {
      for (const rank of ALL_RANKS) {
        if (rules.removeTens && rank === 10) continue;
        raw.push({
          id: `${d}-${rank}-${suit}-${idx}`,
          rank,
          suit,
          shoeIndex: idx,
        });
        idx++;
      }
    }
  }

  const rng = mulberry32(hashSeed(seed));
  for (let i = raw.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = raw[i];
    raw[i] = raw[j];
    raw[j] = tmp;
  }

  const burnCard = raw.shift()!;
  const cutCardIndex = Math.max(
    18,
    Math.min(raw.length - 10, Math.round((raw.length * rules.penetrationPct) / 100))
  );
  const verificationHash = computePseudoHash(
    `${seed}:${rules.decks}:${rules.removeTens ? 'sp21' : 'std'}:${raw
      .slice(0, 12)
      .map((c) => `${c.rank}${c.suit[0]}`)
      .join(',')}`
  );

  return { cards: raw, cutCardIndex, burnCard, verificationHash };
}

// ============================================================================
// HAND EVALUATION ENGINE
// ============================================================================

export interface HandEval {
  total: number;
  hardTotal: number;
  isSoft: boolean;
  isBust: boolean;
  isBlackjack: boolean;
  isPair: boolean;
  isFiveCardCharlie: boolean;
  isSixCardCharlie: boolean;
  is678: boolean;
  is777: boolean;
  isSuited678: boolean;
  isSuited777: boolean;
  isDiamondBlackjack: boolean;
  isSpadeAJBlackjack: boolean;
}

export function evaluateHand(
  cards: ShoeCard[],
  isSplitHand = false
): HandEval {
  const visible = cards.filter((c) => !c.hidden);
  let sum = 0;
  let aces = 0;
  for (const c of visible) {
    if (c.rank === 14) {
      aces++;
      sum += 11;
    } else if (c.rank >= 10) {
      sum += 10;
    } else {
      sum += c.rank;
    }
  }
  const hardTotal = visible.reduce(
    (acc, c) => acc + (c.rank === 14 ? 1 : c.rank >= 10 ? 10 : c.rank),
    0
  );
  while (sum > 21 && aces > 0) {
    sum -= 10;
    aces--;
  }
  const isSoft = aces > 0 && sum <= 21;
  const isBust = sum > 21;
  const isBlackjack = !isSplitHand && visible.length === 2 && sum === 21;
  const isPair =
    visible.length === 2 &&
    cardPointValue(visible[0].rank) === cardPointValue(visible[1].rank);

  const ranksSorted = visible.map((c) => c.rank).sort((a, b) => a - b);
  const allSameSuit =
    visible.length >= 2 && visible.every((c) => c.suit === visible[0].suit);
  const is678 =
    visible.length === 3 &&
    ranksSorted[0] === 6 &&
    ranksSorted[1] === 7 &&
    ranksSorted[2] === 8;
  const is777 =
    visible.length === 3 &&
    ranksSorted[0] === 7 &&
    ranksSorted[1] === 7 &&
    ranksSorted[2] === 7;

  const isDiamondBlackjack =
    isBlackjack && visible.every((c) => c.suit === 'diamonds');
  const isSpadeAJBlackjack =
    isBlackjack &&
    visible.every((c) => c.suit === 'spades') &&
    visible.some((c) => c.rank === 14) &&
    visible.some((c) => c.rank === 11);

  return {
    total: sum,
    hardTotal,
    isSoft,
    isBust,
    isBlackjack,
    isPair,
    isFiveCardCharlie: !isBust && visible.length >= 5,
    isSixCardCharlie: !isBust && visible.length >= 6,
    is678,
    is777,
    isSuited678: is678 && allSameSuit,
    isSuited777: is777 && allSameSuit,
    isDiamondBlackjack,
    isSpadeAJBlackjack,
  };
}

// ============================================================================
// 6-SYSTEM CARD COUNTING TELEMETRY ENGINE
// ============================================================================

export function cardCountTag(card: ShoeCard, system: CountingSystemId): number {
  const r = card.rank;
  switch (system) {
    case 'hi_lo':
      if (r >= 2 && r <= 6) return 1;
      if (r >= 10 || r === 14) return -1;
      return 0;
    case 'ko':
      if (r >= 2 && r <= 7) return 1;
      if (r >= 10 || r === 14) return -1;
      return 0;
    case 'omega_2':
      if (r === 2 || r === 3 || r === 7) return 1;
      if (r === 4 || r === 5 || r === 6) return 2;
      if (r === 9) return -1;
      if (r >= 10 && r <= 13) return -2;
      return 0;
    case 'zen':
      if (r === 2 || r === 3 || r === 7) return 1;
      if (r === 4 || r === 5 || r === 6) return 2;
      if (r === 14) return -1;
      if (r >= 10 && r <= 13) return -2;
      return 0;
    case 'wong_halves':
      if (r === 2 || r === 7) return 0.5;
      if (r === 3 || r === 4 || r === 6) return 1;
      if (r === 5) return 1.5;
      if (r === 9) return -0.5;
      if (r >= 10 || r === 14) return -1;
      return 0;
    case 'red_7':
      if (r >= 2 && r <= 6) return 1;
      if (r === 7 && (card.suit === 'hearts' || card.suit === 'diamonds')) return 1;
      if (r >= 10 || r === 14) return -1;
      return 0;
  }
}

export const COUNTING_SYSTEM_LABELS: Record<
  CountingSystemId,
  { name: string; balanced: boolean; level: string }
> = {
  hi_lo: { name: 'Hi-Lo (Pro Standard)', balanced: true, level: 'Lvl 1' },
  ko: { name: 'KO (Knock-Out)', balanced: false, level: 'Lvl 1' },
  omega_2: { name: 'Omega II', balanced: true, level: 'Lvl 2' },
  zen: { name: 'Zen Count', balanced: true, level: 'Lvl 2' },
  wong_halves: { name: 'Wong Halves', balanced: true, level: 'Lvl 3' },
  red_7: { name: 'Red 7', balanced: false, level: 'Lvl 1' },
};

export function computeCountingTelemetry(
  dealtVisibleCards: ShoeCard[],
  remainingShoe: ShoeCard[],
  totalShoeCards: number,
  cutCardIndex: number,
  system: CountingSystemId,
  baseHouseEdgePct: number
): CountingTelemetry {
  let rc = 0;
  for (const c of dealtVisibleCards) {
    rc += cardCountTag(c, system);
  }
  const cardsRemaining = Math.max(1, remainingShoe.length);
  const decksRemaining = Math.max(0.25, cardsRemaining / 52);
  const isBalanced = COUNTING_SYSTEM_LABELS[system].balanced;
  const trueCount = isBalanced ? Number((rc / decksRemaining).toFixed(2)) : Number(rc.toFixed(1));

  const rankCounts = {} as Record<Rank, number>;
  for (const r of ALL_RANKS) rankCounts[r] = 0;
  const suitCounts: Record<Suit, number> = {
    spades: 0,
    hearts: 0,
    diamonds: 0,
    clubs: 0,
  };
  let tensRemaining = 0;
  for (const c of remainingShoe) {
    rankCounts[c.rank] = (rankCounts[c.rank] ?? 0) + 1;
    suitCounts[c.suit] = (suitCounts[c.suit] ?? 0) + 1;
    if (c.rank >= 10 && c.rank <= 13) tensRemaining++;
  }

  const aceCountRemaining = rankCounts[14] ?? 0;
  const expectedAces = decksRemaining * 4;
  const aceSurplus = Number((aceCountRemaining - expectedAces).toFixed(1));
  const tenRatioPct = Number(((tensRemaining / cardsRemaining) * 100).toFixed(1));

  const cardsDealtCount = Math.max(0, totalShoeCards - remainingShoe.length);
  const penetrationPct = Math.min(100, Math.round((cardsDealtCount / Math.max(1, totalShoeCards)) * 100));
  const cutCardReached = cardsDealtCount >= cutCardIndex;

  // Player advantage shifts ~+0.50% per positive True Count unit
  const effectiveTc = isBalanced ? trueCount : rc / Math.max(1, decksRemaining) - 1.5;
  const playerAdvantagePct = Number((effectiveTc * 0.52 - baseHouseEdgePct).toFixed(2));

  let recommendedUnits = 1;
  if (effectiveTc >= 5) recommendedUnits = 12;
  else if (effectiveTc >= 4) recommendedUnits = 8;
  else if (effectiveTc >= 3) recommendedUnits = 6;
  else if (effectiveTc >= 2) recommendedUnits = 4;
  else if (effectiveTc >= 1) recommendedUnits = 2;

  // Half-Kelly bankroll fraction (variance of BJ ≈ 1.33)
  const kellyFractionPct =
    playerAdvantagePct > 0
      ? Number(Math.min(5, (playerAdvantagePct / 1.33) * 0.5).toFixed(2))
      : 0;

  return {
    system,
    runningCount: Number(rc.toFixed(1)),
    trueCount,
    decksRemaining: Number(decksRemaining.toFixed(2)),
    cardsRemaining: remainingShoe.length,
    totalShoeCards,
    penetrationPct,
    cutCardReached,
    aceCountRemaining,
    aceSurplus,
    tenRatioPct,
    playerAdvantagePct,
    recommendedUnits,
    kellyFractionPct,
    rankCounts,
    suitCounts,
  };
}

// ============================================================================
// HOUSE EDGE CALCULATOR (EXACT RULE-BY-RULE ADJUSTMENTS)
// ============================================================================

export function calculateHouseEdgePct(rules: BlackjackRules): number {
  let edge = 0.43; // 6-deck S17, DAS, 3:2 baseline
  if (rules.decks === 1) edge -= 0.47;
  else if (rules.decks === 2) edge -= 0.2;
  else if (rules.decks === 4) edge -= 0.06;
  else if (rules.decks === 8) edge += 0.02;

  if (rules.blackjackPayout === 1.2) edge += 1.39;
  else if (rules.blackjackPayout === 1.0) edge += 2.27;

  if (rules.dealerHitsSoft17) edge += 0.22;
  if (!rules.doubleAfterSplit) edge += 0.14;
  if (rules.doubleRestriction === '9_11') edge += 0.09;
  else if (rules.doubleRestriction === '10_11') edge += 0.18;

  if (rules.surrender === 'late') edge -= 0.08;
  else if (rules.surrender === 'early') edge -= 0.62;

  if (!rules.dealerPeeks) edge += 0.11;
  if (rules.resplitAces) edge -= 0.07;
  if (rules.hitSplitAces) edge -= 0.19;
  if (rules.fiveCardCharlie) edge -= 1.46;
  else if (rules.sixCardCharlie) edge -= 0.16;

  if (rules.removeTens) edge += 2.04 - 1.98; // Spanish 21 bonuses offset missing 10s
  if (rules.dealerPush22) edge += 6.91;
  if (rules.freeDoublesSplits) edge -= 5.85;
  if (rules.allowSwitch) edge -= 8.4;
  if (rules.allowZap) edge -= 6.5;
  if (rules.dealerBothFaceUp) edge -= 9.5;
  if (rules.dealerWinsTies) edge += 8.4;
  if (rules.lightningMultipliers) edge += 0.15;

  return Number(Math.max(-0.45, Math.min(4.8, edge)).toFixed(2));
}

// ============================================================================
// BASIC STRATEGY + ILLUSTRIOUS 18 & FAB 4 DEVIATIONS + LIVE EV ENGINE
// ============================================================================

const DEALER_BUST_PROB: Record<number, number> = {
  2: 35.3,
  3: 37.6,
  4: 40.3,
  5: 42.9,
  6: 42.1,
  7: 26.0,
  8: 23.9,
  9: 23.3,
  10: 21.4,
  11: 11.7,
};

export function computePlayerBustOnHitPct(
  handCards: ShoeCard[],
  remainingShoe: ShoeCard[]
): number {
  const ev = evaluateHand(handCards);
  if (ev.isSoft || ev.total <= 11) return 0;
  if (ev.total >= 21) return 100;
  const maxSafe = 21 - ev.total;
  if (remainingShoe.length === 0) {
    return Math.round(((13 - maxSafe) / 13) * 100);
  }
  let bustCards = 0;
  for (const c of remainingShoe) {
    const v = c.rank === 14 ? 1 : c.rank >= 10 ? 10 : c.rank;
    if (v > maxSafe) bustCards++;
  }
  return Math.round((bustCards / remainingShoe.length) * 100);
}

export function getOptimalStrategyAdvice(
  hand: PlayerBoxHand,
  dealerUpCard: ShoeCard,
  rules: BlackjackRules,
  remainingShoe: ShoeCard[],
  trueCount: number,
  canSplitNow: boolean,
  canDoubleNow: boolean,
  canSurrenderNow: boolean,
  canZapNow: boolean
): StrategyAdvice {
  const ev = evaluateHand(hand.cards, hand.isSplitHand);
  const dVal = cardPointValue(dealerUpCard.rank); // 2..11 (11=Ace)
  const dealerBustPct = DEALER_BUST_PROB[dVal] ?? 24;
  const playerBustOnHitPct = computePlayerBustOnHitPct(hand.cards, remainingShoe);

  let optimal: BlackjackAction = 'stand';
  let reason = 'Protect standing total against dealer draw.';
  let deviationApplied: string | undefined;

  // Zappit special optimal rule: always Zap hard 15, 16, 17 vs 7-A (and 15-16 vs all)
  if (canZapNow && !ev.isSoft && ev.total >= 15 && ev.total <= 17 && (dVal >= 7 || ev.total <= 16)) {
    optimal = 'zap';
    reason = `Zappit Edge: Hard ${ev.total} vs ${RANK_LABEL[dealerUpCard.rank]} gains +18% EV by Zapping!`;
  } else {
    // 1. Fab 4 Surrender & Standard Late Surrender
    if (canSurrenderNow && !ev.isSoft) {
      if (ev.total === 16 && (dVal === 9 || dVal === 10 || dVal === 11)) {
        optimal = 'surrender';
        reason = 'Late Surrender saves 50% vs strong dealer upcard.';
      } else if (ev.total === 15 && dVal === 10 && trueCount >= 0) {
        optimal = 'surrender';
        reason = 'Fab 4 Deviation: Surrender 15 vs 10 at TC ≥ 0.';
        deviationApplied = 'Fab 4: 15 vs 10 (TC ≥ 0)';
      } else if (ev.total === 15 && dVal === 9 && trueCount >= 2) {
        optimal = 'surrender';
        reason = 'Fab 4 Deviation: Surrender 15 vs 9 at TC ≥ +2.';
        deviationApplied = 'Fab 4: 15 vs 9 (TC ≥ +2)';
      } else if (ev.total === 14 && dVal === 10 && trueCount >= 3) {
        optimal = 'surrender';
        reason = 'Fab 4 Deviation: Surrender 14 vs 10 at TC ≥ +3.';
        deviationApplied = 'Fab 4: 14 vs 10 (TC ≥ +3)';
      }
    }

    // 2. Pair Splitting (including Illustrious 18 10s vs 5/6)
    if (optimal !== 'surrender' && canSplitNow && ev.isPair) {
      const pVal = cardPointValue(hand.cards[0].rank);
      if (pVal === 11 || pVal === 8) {
        optimal = 'split';
        reason = `Always split ${pVal === 11 ? 'Aces' : '8s'} to maximize two high-EV hands.`;
      } else if (pVal === 10 && dVal === 5 && trueCount >= 5) {
        optimal = 'split';
        reason = 'Illustrious 18 Deviation: Split 10s vs 5 at TC ≥ +5!';
        deviationApplied = 'I18: Split 10s vs 5 (TC ≥ +5)';
      } else if (pVal === 10 && dVal === 6 && trueCount >= 4) {
        optimal = 'split';
        reason = 'Illustrious 18 Deviation: Split 10s vs 6 at TC ≥ +4!';
        deviationApplied = 'I18: Split 10s vs 6 (TC ≥ +4)';
      } else if (pVal === 9 && dVal !== 7 && dVal !== 10 && dVal !== 11) {
        optimal = 'split';
        reason = `Split 9s vs dealer ${RANK_LABEL[dealerUpCard.rank]} for higher combined EV than 18.`;
      } else if (pVal === 7 && dVal <= 7) {
        optimal = 'split';
        reason = 'Split 7s against weak-to-medium dealer upcard.';
      } else if (pVal === 6 && (dVal <= 6 || (rules.doubleAfterSplit && dVal === 2))) {
        optimal = 'split';
        reason = 'Split 6s vs dealer bust card (2–6).';
      } else if (pVal === 4 && rules.doubleAfterSplit && (dVal === 5 || dVal === 6)) {
        optimal = 'split';
        reason = 'DAS enables profitable 4-4 split against dealer 5/6.';
      } else if ((pVal === 2 || pVal === 3) && dVal <= 7 && (rules.doubleAfterSplit || dVal >= 4)) {
        optimal = 'split';
        reason = `Split ${pVal}s vs dealer ${RANK_LABEL[dealerUpCard.rank]}.`;
      } else {
        optimal = 'hit'; // fall through to hard total
      }
    }

    // 3. Soft Totals
    if (optimal !== 'surrender' && optimal !== 'split' && ev.isSoft) {
      if (ev.total >= 19) {
        if (ev.total === 19 && dVal === 6 && rules.dealerHitsSoft17 && canDoubleNow) {
          optimal = 'double';
          reason = 'H17 rule makes doubling Soft 19 vs 6 +EV.';
        } else {
          optimal = 'stand';
          reason = `Soft ${ev.total} is a strong pat hand — stand.`;
        }
      } else if (ev.total === 18) {
        if (dVal >= 3 && dVal <= 6 && canDoubleNow) {
          optimal = 'double';
          reason = 'Double Soft 18 vs vulnerable dealer 3–6.';
        } else if (dVal === 2 || dVal === 7 || dVal === 8) {
          optimal = 'stand';
          reason = 'Stand Soft 18 vs neutral dealer upcard.';
        } else {
          optimal = 'hit';
          reason = 'Hit Soft 18 vs strong 9, 10, or Ace — cannot bust.';
        }
      } else if (ev.total === 17) {
        if (dVal >= 3 && dVal <= 6 && canDoubleNow) {
          optimal = 'double';
          reason = 'Double Soft 17 vs dealer 3–6.';
        } else {
          optimal = 'hit';
          reason = 'Always improve Soft 17 — zero bust risk.';
        }
      } else if (ev.total === 15 || ev.total === 16) {
        if (dVal >= 4 && dVal <= 6 && canDoubleNow) {
          optimal = 'double';
          reason = `Double Soft ${ev.total} vs dealer 4–6.`;
        } else {
          optimal = 'hit';
          reason = `Hit Soft ${ev.total} for free improvement.`;
        }
      } else {
        if ((dVal === 5 || dVal === 6) && canDoubleNow) {
          optimal = 'double';
          reason = `Double Soft ${ev.total} against peak dealer bust cards 5–6.`;
        } else {
          optimal = 'hit';
          reason = `Hit Soft ${ev.total} — zero bust risk.`;
        }
      }
    }

    // 4. Hard Totals + Illustrious 18 Index Deviations
    if (optimal !== 'surrender' && optimal !== 'split' && !ev.isSoft) {
      if (ev.total >= 17) {
        optimal = 'stand';
        reason = `Hard ${ev.total} always stands — hitting busts ${playerBustOnHitPct}% of the time.`;
      } else if (ev.total === 16) {
        if (dVal <= 6) {
          optimal = 'stand';
          reason = `Stand Hard 16 vs dealer bust card (${dealerBustPct}% dealer bust rate).`;
        } else if (dVal === 10 && trueCount >= 0) {
          optimal = 'stand';
          reason = 'Illustrious 18 #1: Stand 16 vs 10 at TC ≥ 0!';
          deviationApplied = 'I18: Stand 16 vs 10 (TC ≥ 0)';
        } else if (dVal === 9 && trueCount >= 5) {
          optimal = 'stand';
          reason = 'Illustrious 18: Stand 16 vs 9 at TC ≥ +5!';
          deviationApplied = 'I18: Stand 16 vs 9 (TC ≥ +5)';
        } else {
          optimal = 'hit';
          reason = 'Hit Hard 16 vs dealer 7–A — standing loses more over time.';
        }
      } else if (ev.total === 15) {
        if (dVal <= 6) {
          optimal = 'stand';
          reason = `Stand Hard 15 and let dealer bust (${dealerBustPct}%).`;
        } else if (dVal === 10 && trueCount >= 4) {
          optimal = 'stand';
          reason = 'Illustrious 18: Stand 15 vs 10 at TC ≥ +4!';
          deviationApplied = 'I18: Stand 15 vs 10 (TC ≥ +4)';
        } else {
          optimal = 'hit';
          reason = 'Hit Hard 15 vs strong dealer upcard.';
        }
      } else if (ev.total === 13 || ev.total === 14) {
        if (ev.total === 13 && dVal === 2 && trueCount <= -1) {
          optimal = 'hit';
          reason = 'Illustrious 18: Hit 13 vs 2 at negative count (TC ≤ -1).';
          deviationApplied = 'I18: Hit 13 vs 2 (TC ≤ -1)';
        } else if (dVal <= 6) {
          optimal = 'stand';
          reason = `Stand Hard ${ev.total} vs weak dealer ${RANK_LABEL[dealerUpCard.rank]}.`;
        } else {
          optimal = 'hit';
          reason = `Hit Hard ${ev.total} vs dealer 7–A.`;
        }
      } else if (ev.total === 12) {
        if (dVal === 3 && trueCount >= 2) {
          optimal = 'stand';
          reason = 'Illustrious 18: Stand 12 vs 3 at TC ≥ +2!';
          deviationApplied = 'I18: Stand 12 vs 3 (TC ≥ +2)';
        } else if (dVal === 2 && trueCount >= 3) {
          optimal = 'stand';
          reason = 'Illustrious 18: Stand 12 vs 2 at TC ≥ +3!';
          deviationApplied = 'I18: Stand 12 vs 2 (TC ≥ +3)';
        } else if (dVal === 4 && trueCount < 0) {
          optimal = 'hit';
          reason = 'Illustrious 18: Hit 12 vs 4 when TC < 0.';
          deviationApplied = 'I18: Hit 12 vs 4 (TC < 0)';
        } else if (dVal >= 4 && dVal <= 6) {
          optimal = 'stand';
          reason = 'Stand 12 vs dealer 4–6 — high dealer bust probability.';
        } else {
          optimal = 'hit';
          reason = 'Hit 12 vs 2, 3, or 7–A — only 10-value cards bust you.';
        }
      } else if (ev.total === 11) {
        if (canDoubleNow && (dVal !== 11 || rules.dealerHitsSoft17 || trueCount >= 1)) {
          optimal = 'double';
          reason = 'Hard 11 is the #1 power double hand in Blackjack!';
        } else {
          optimal = 'hit';
          reason = 'Hit Hard 11 with zero bust risk.';
        }
      } else if (ev.total === 10) {
        if (canDoubleNow && (dVal <= 9 || (dVal >= 10 && trueCount >= 4))) {
          optimal = 'double';
          reason =
            dVal >= 10
              ? 'Illustrious 18: Double 10 vs 10/A at TC ≥ +4!'
              : 'Double Hard 10 vs dealer 2–9 for massive EV.';
          if (dVal >= 10) deviationApplied = 'I18: Double 10 vs 10/A (TC ≥ +4)';
        } else {
          optimal = 'hit';
          reason = 'Hit Hard 10 vs dealer 10/Ace.';
        }
      } else if (ev.total === 9) {
        if (canDoubleNow && ((dVal >= 3 && dVal <= 6) || (dVal === 2 && trueCount >= 1) || (dVal === 7 && trueCount >= 3))) {
          optimal = 'double';
          reason =
            dVal === 2 || dVal === 7
              ? `Illustrious 18: Double 9 vs ${dVal} on positive True Count!`
              : 'Double Hard 9 vs dealer 3–6.';
          if (dVal === 2) deviationApplied = 'I18: Double 9 vs 2 (TC ≥ +1)';
          if (dVal === 7) deviationApplied = 'I18: Double 9 vs 7 (TC ≥ +3)';
        } else {
          optimal = 'hit';
          reason = 'Hit Hard 9 to build a strong total.';
        }
      } else {
        optimal = 'hit';
        reason = `Hard ${ev.total} cannot bust — always take a card.`;
      }
    }
  }

  // Compute heuristic analytical EV per action for the live EV HUD
  const baseAdvantage = (dealerBustPct - 28) / 100 + trueCount * 0.005;
  const standEv =
    ev.total >= 20
      ? 0.72 + baseAdvantage * 0.3
      : ev.total === 19
      ? 0.38 + baseAdvantage * 0.4
      : ev.total === 18
      ? 0.12 + baseAdvantage * 0.6
      : ev.total === 17
      ? -0.14 + baseAdvantage * 0.8
      : -0.48 + (dealerBustPct / 100) * 0.9;
  const hitEv =
    ev.total <= 11
      ? 0.14 + baseAdvantage * 0.4
      : ev.isSoft
      ? 0.08 + baseAdvantage * 0.35
      : -0.18 - (playerBustOnHitPct / 100) * 0.55;
  const doubleEv = canDoubleNow ? hitEv * 1.85 + (ev.total === 11 ? 0.34 : 0.08) : -99;
  const splitEv = canSplitNow ? (optimal === 'split' ? Math.max(hitEv, standEv) + 0.14 : -0.22) : -99;
  const surrenderEv = canSurrenderNow ? -0.5 : -99;

  // Ensure optimal action always displays the top EV cleanly
  const evMap: Record<string, number> = {
    stand: Number(standEv.toFixed(3)),
    hit: Number(hitEv.toFixed(3)),
    double: canDoubleNow ? Number(doubleEv.toFixed(3)) : -99,
    split: canSplitNow ? Number(splitEv.toFixed(3)) : -99,
    surrender: canSurrenderNow ? surrenderEv : -99,
  };
  if (evMap[optimal] !== undefined && evMap[optimal] > -50) {
    const maxOther = Math.max(
      ...Object.entries(evMap)
        .filter(([k, v]) => k !== optimal && v > -50)
        .map(([, v]) => v),
      -0.8
    );
    if (evMap[optimal] <= maxOther) {
      evMap[optimal] = Number((maxOther + 0.045).toFixed(3));
    }
  }

  const evList: ActionEVBreakdown[] = [
    { action: 'hit', ev: evMap.hit, available: true },
    { action: 'stand', ev: evMap.stand, available: true },
    { action: 'double', ev: evMap.double, available: canDoubleNow },
    { action: 'split', ev: evMap.split, available: canSplitNow },
    { action: 'surrender', ev: evMap.surrender, available: canSurrenderNow },
  ];

  return {
    optimal,
    reason,
    deviationApplied,
    dealerBustPct,
    playerBustOnHitPct,
    evList,
  };
}

// ============================================================================
// 12-SIDE-BET SETTLEMENT EVALUATOR
// ============================================================================

export function evaluateSideBets(
  wagers: Partial<Record<SideBetId, number>>,
  playerCards: ShoeCard[],
  dealerCards: ShoeCard[],
  dealerFinalBusted: boolean
): SideBetOutcome[] {
  const outcomes: SideBetOutcome[] = [];
  if (playerCards.length < 2 || dealerCards.length < 1) return outcomes;
  const p1 = playerCards[0];
  const p2 = playerCards[1];
  const dUp = dealerCards[0];
  const pEval = evaluateHand(playerCards);
  const dEval = evaluateHand(dealerCards);

  const isRed = (s: Suit) => s === 'hearts' || s === 'diamonds';
  const sameColor = (a: Suit, b: Suit) => isRed(a) === isRed(b);

  const check3CardPoker = (c1: ShoeCard, c2: ShoeCard, c3: ShoeCard) => {
    const suited = c1.suit === c2.suit && c2.suit === c3.suit;
    const trips = c1.rank === c2.rank && c2.rank === c3.rank;
    const sorted = [c1.rank, c2.rank, c3.rank].sort((a, b) => a - b);
    const straight =
      (sorted[1] === sorted[0] + 1 && sorted[2] === sorted[1] + 1) ||
      (sorted[0] === 2 && sorted[1] === 3 && sorted[2] === 14);
    return { suited, trips, straight };
  };

  for (const id of SIDE_BET_ORDER) {
    const wager = wagers[id] ?? 0;
    if (wager <= 0) continue;
    const spec = SIDE_BET_SPECS[id];
    let mult = 0;
    let label = 'No Match';

    switch (id) {
      case 'perfect_pairs': {
        if (p1.rank === p2.rank) {
          if (p1.suit === p2.suit) {
            mult = 25;
            label = 'Perfect Pair (25:1)';
          } else if (sameColor(p1.suit, p2.suit)) {
            mult = 12;
            label = 'Colored Pair (12:1)';
          } else {
            mult = 6;
            label = 'Mixed Pair (6:1)';
          }
        }
        break;
      }
      case 'twenty_one_plus_3': {
        const pk = check3CardPoker(p1, p2, dUp);
        if (pk.trips && pk.suited) {
          mult = 100;
          label = 'Suited Trips (100:1)';
        } else if (pk.straight && pk.suited) {
          mult = 40;
          label = 'Straight Flush (40:1)';
        } else if (pk.trips) {
          mult = 30;
          label = 'Three of a Kind (30:1)';
        } else if (pk.straight) {
          mult = 10;
          label = 'Straight (10:1)';
        } else if (pk.suited) {
          mult = 5;
          label = 'Flush (5:1)';
        }
        break;
      }
      case 'buster_bj': {
        if (dealerFinalBusted) {
          const dc = dealerCards.length;
          if (dc >= 8) {
            mult = 250;
            label = `${dc}-Card Mega Bust (250:1)`;
          } else if (dc === 7) {
            mult = 100;
            label = '7-Card Bust (100:1)';
          } else if (dc === 6) {
            mult = 18;
            label = '6-Card Bust (18:1)';
          } else if (dc === 5) {
            mult = 4;
            label = '5-Card Bust (4:1)';
          } else {
            mult = 2;
            label = `${dc}-Card Bust (2:1)`;
          }
        }
        break;
      }
      case 'lucky_ladies': {
        const init2 = evaluateHand([p1, p2]);
        if (init2.total === 20) {
          const bothQH = p1.rank === 12 && p2.rank === 12 && p1.suit === 'hearts' && p2.suit === 'hearts';
          if (bothQH && dEval.isBlackjack) {
            mult = 200;
            label = 'Q♥Q♥ vs Dealer BJ (200:1)';
          } else if (bothQH) {
            mult = 125;
            label = 'Queen of Hearts Pair (125:1)';
          } else if (p1.rank === p2.rank && p1.suit === p2.suit) {
            mult = 25;
            label = 'Matched 20 (25:1)';
          } else if (p1.suit === p2.suit) {
            mult = 10;
            label = 'Suited 20 (10:1)';
          } else {
            mult = 4;
            label = 'Any 20 (4:1)';
          }
        }
        break;
      }
      case 'royal_match': {
        if (p1.suit === p2.suit) {
          const isKQ =
            (p1.rank === 13 && p2.rank === 12) || (p1.rank === 12 && p2.rank === 13);
          if (isKQ) {
            mult = 25;
            label = 'Royal Match K-Q (25:1)';
          } else if (pEval.isBlackjack) {
            mult = 5;
            label = 'Suited Blackjack (5:1)';
          } else {
            mult = 2.5;
            label = 'Easy Match Suited (2.5:1)';
          }
        }
        break;
      }
      case 'hot_3': {
        const trio = evaluateHand([p1, p2, dUp]);
        if (p1.rank === 7 && p2.rank === 7 && dUp.rank === 7) {
          mult = 100;
          label = 'Triple 7s (100:1)';
        } else if (trio.total === 21) {
          const suited = p1.suit === p2.suit && p2.suit === dUp.suit;
          mult = suited ? 20 : 4;
          label = suited ? 'Suited 21 (20:1)' : 'Total 21 (4:1)';
        } else if (trio.total === 20) {
          mult = 2;
          label = 'Total 20 (2:1)';
        } else if (trio.total === 19) {
          mult = 1;
          label = 'Total 19 (1:1)';
        }
        break;
      }
      case 'top_3': {
        const pk = check3CardPoker(p1, p2, dUp);
        if (pk.trips && pk.suited) {
          mult = 270;
          label = 'Suited Trips (270:1)';
        } else if (pk.straight && pk.suited) {
          mult = 180;
          label = 'Straight Flush (180:1)';
        } else if (pk.trips) {
          mult = 90;
          label = 'Three of a Kind (90:1)';
        }
        break;
      }
      case 'over_under_13': {
        const v1 = p1.rank === 14 ? 1 : cardPointValue(p1.rank);
        const v2 = p2.rank === 14 ? 1 : cardPointValue(p2.rank);
        if (v1 + v2 < 13) {
          mult = 1;
          label = `Under 13 (${v1 + v2}) · 1:1`;
        }
        break;
      }
      case 'super_sevens': {
        const c1 = playerCards[0]?.rank === 7;
        const c2 = playerCards[1]?.rank === 7;
        const c3 = playerCards[2]?.rank === 7;
        if (c1 && c2 && c3) {
          mult = 500;
          label = 'TRIPLE SEVENS (500:1)';
        } else if (c1 && c2) {
          mult = p1.suit === p2.suit ? 100 : 50;
          label = p1.suit === p2.suit ? 'Suited 7-7 (100:1)' : 'Pair of 7s (50:1)';
        } else if (c1) {
          mult = 3;
          label = 'First Card 7 (3:1)';
        }
        break;
      }
      case 'match_dealer': {
        let m = 0;
        let suitedHits = 0;
        let unsuitedHits = 0;
        for (const pc of [p1, p2]) {
          if (pc.rank === dUp.rank) {
            if (pc.suit === dUp.suit) {
              m += 14;
              suitedHits++;
            } else {
              m += 4;
              unsuitedHits++;
            }
          }
        }
        if (m > 0) {
          mult = m;
          label =
            suitedHits > 0
              ? `Suited Match (${m}:1)`
              : `Rank Match ×${unsuitedHits} (${m}:1)`;
        }
        break;
      }
      case 'lucky_lucky': {
        const trio = evaluateHand([p1, p2, dUp]);
        const suited = p1.suit === p2.suit && p2.suit === dUp.suit;
        if (trio.is777) {
          mult = suited ? 200 : 50;
          label = suited ? 'Suited 7-7-7 (200:1)' : '7-7-7 (50:1)';
        } else if (trio.is678) {
          mult = suited ? 100 : 30;
          label = suited ? 'Suited 6-7-8 (100:1)' : '6-7-8 (30:1)';
        } else if (trio.total === 21) {
          mult = suited ? 15 : 3;
          label = suited ? 'Suited 21 (15:1)' : 'Total 21 (3:1)';
        } else if (trio.total === 19 || trio.total === 20) {
          mult = 2;
          label = `Total ${trio.total} (2:1)`;
        }
        break;
      }
      case 'progressive_jackpot': {
        if (pEval.isSpadeAJBlackjack) {
          mult = 1000;
          label = 'MEGA A♠+J♠ JACKPOT (1000:1)';
        } else if (pEval.isBlackjack && p1.suit === p2.suit) {
          mult = 25;
          label = 'Suited Natural 21 (25:1)';
        } else if (pEval.isBlackjack) {
          mult = 5;
          label = 'Natural 21 Bonus (5:1)';
        }
        break;
      }
    }

    const won = mult > 0;
    const payout = won ? Math.round(wager * (1 + mult)) : 0;
    outcomes.push({
      id,
      name: spec.shortName,
      wager,
      won,
      multiplier: mult,
      payout,
      patternLabel: label,
    });
  }

  return outcomes;
}

// ============================================================================
// 10 BETTING PROGRESSION SYSTEMS
// ============================================================================

export const BETTING_STRATEGIES: Record<
  BettingStrategyId,
  { name: string; risk: 'Low' | 'Medium' | 'High' | 'Pro'; summary: string }
> = {
  flat: { name: 'Flat Betting', risk: 'Low', summary: 'Constant base unit every hand for minimum variance.' },
  martingale: { name: 'Martingale 2×', risk: 'High', summary: 'Double bet after every loss; reset to base unit on win.' },
  paroli: { name: 'Paroli 3-Step', risk: 'Medium', summary: 'Press wins up to 3 consecutive streaks, then lock profits.' },
  '1_3_2_6': { name: '1-3-2-6 System', risk: 'Medium', summary: 'Positive progression cycling 1u → 3u → 2u → 6u on win streaks.' },
  fibonacci: { name: 'Fibonacci Sequence', risk: 'Medium', summary: 'Advance 1,1,2,3,5,8,13 on loss; step back 2 steps on win.' },
  dalembert: { name: "D'Alembert", risk: 'Low', summary: 'Add +1 unit on loss, subtract -1 unit on win.' },
  labouchere: { name: 'Labouchere Split', risk: 'High', summary: 'Target sequence cancellation scaling bet to outer ends.' },
  oscars_grind: { name: "Oscar's Grind", risk: 'Low', summary: 'Increase +1u after wins until achieving +1u cycle profit.' },
  kelly_tc: { name: 'Half-Kelly Advantage', risk: 'Pro', summary: 'Mathematically sizes wager proportionally to live True Count edge.' },
  hilo_spread: { name: 'Hi-Lo 1–12 Pro Spread', risk: 'Pro', summary: 'MIT card-counter ramp: 1u at TC≤0 up to 12u at TC≥+5.' },
};

export function computeNextProgressionBet(params: {
  strategy: BettingStrategyId;
  baseUnit: number;
  lastBet: number;
  lastOutcome: 'win' | 'lose' | 'push';
  winStreak: number;
  lossStreak: number;
  trueCount: number;
  bankroll: number;
  minBet: number;
  maxBet: number;
}): number {
  const {
    strategy,
    baseUnit,
    lastBet,
    lastOutcome,
    winStreak,
    lossStreak,
    trueCount,
    bankroll,
    minBet,
    maxBet,
  } = params;

  let next = baseUnit;
  if (lastOutcome === 'push') {
    next = Math.max(baseUnit, lastBet);
  } else {
    switch (strategy) {
      case 'flat':
        next = baseUnit;
        break;
      case 'martingale':
        next = lastOutcome === 'lose' ? lastBet * 2 : baseUnit;
        break;
      case 'paroli':
        next =
          lastOutcome === 'win' && winStreak > 0 && winStreak < 3
            ? lastBet * 2
            : baseUnit;
        break;
      case '1_3_2_6': {
        const seq = [1, 3, 2, 6];
        next =
          lastOutcome === 'win'
            ? baseUnit * seq[winStreak % seq.length]
            : baseUnit;
        break;
      }
      case 'fibonacci': {
        const fib = [1, 1, 2, 3, 5, 8, 13, 21, 34];
        const idx =
          lastOutcome === 'lose'
            ? Math.min(fib.length - 1, lossStreak)
            : Math.max(0, lossStreak - 2);
        next = baseUnit * fib[idx];
        break;
      }
      case 'dalembert':
        next =
          lastOutcome === 'lose'
            ? lastBet + baseUnit
            : Math.max(baseUnit, lastBet - baseUnit);
        break;
      case 'labouchere':
        next =
          lastOutcome === 'lose'
            ? Math.round(lastBet * 1.5)
            : Math.max(baseUnit, Math.round(lastBet * 0.75));
        break;
      case 'oscars_grind':
        next = lastOutcome === 'win' ? Math.min(baseUnit * 5, lastBet + baseUnit) : lastBet;
        break;
      case 'kelly_tc': {
        const edge = trueCount * 0.0052 - 0.004;
        if (edge <= 0) next = baseUnit;
        else next = Math.max(baseUnit, Math.round((bankroll * (edge / 1.33) * 0.5) / 5) * 5);
        break;
      }
      case 'hilo_spread': {
        const mult =
          trueCount >= 5 ? 12 : trueCount >= 4 ? 8 : trueCount >= 3 ? 6 : trueCount >= 2 ? 4 : trueCount >= 1 ? 2 : 1;
        next = baseUnit * mult;
        break;
      }
    }
  }
  return Math.max(minBet, Math.min(maxBet, Math.min(Math.max(minBet, bankroll), Math.round(next))));
}

// ============================================================================
// FAST 1,000–10,000 HAND MONTE CARLO SIMULATOR
// ============================================================================

export function runBlackjackMonteCarlo(params: {
  hands: number;
  startBankroll: number;
  baseUnit: number;
  rules: BlackjackRules;
  strategy: BettingStrategyId;
  useCardCountingRamp: boolean;
}): MonteCarloSimResult {
  const { hands, startBankroll, baseUnit, rules, strategy, useCardCountingRamp } = params;
  const edgePct = calculateHouseEdgePct(rules);
  let bankroll = startBankroll;
  let peak = startBankroll;
  let minB = startBankroll;
  let wins = 0;
  let bjs = 0;
  let currentBet = baseUnit;
  let winStreak = 0;
  let lossStreak = 0;
  let ruined = false;

  const sampleEvery = Math.max(1, Math.floor(hands / 60));
  const trajectory: number[] = [startBankroll];
  const deltas: number[] = [];

  for (let i = 0; i < hands; i++) {
    if (bankroll < rules.minBet) {
      ruined = true;
      trajectory.push(0);
      break;
    }

    // Simulate realistic True Count distribution ~ Normal(0, 1.8)
    const u1 = Math.max(1e-6, Math.random());
    const u2 = Math.random();
    const tc = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2) * 1.75;

    const bet = useCardCountingRamp
      ? computeNextProgressionBet({
          strategy: 'hilo_spread',
          baseUnit,
          lastBet: currentBet,
          lastOutcome: winStreak > 0 ? 'win' : 'lose',
          winStreak,
          lossStreak,
          trueCount: tc,
          bankroll,
          minBet: rules.minBet,
          maxBet: rules.maxBet,
        })
      : Math.min(bankroll, currentBet);

    const playerAdv = (tc * 0.52 - edgePct) / 100;
    const roll = Math.random();
    const bjProb = 0.0475 + Math.max(-0.015, Math.min(0.02, tc * 0.003));
    const winProb = Math.min(0.54, Math.max(0.39, 0.425 + playerAdv * 0.5));
    const pushProb = 0.085;
    const dblBoost = Math.random() < 0.11 ? 2 : 1;

    let delta = 0;
    let outcome: 'win' | 'lose' | 'push' = 'lose';

    if (roll < bjProb) {
      delta = Math.round(bet * rules.blackjackPayout);
      wins++;
      bjs++;
      outcome = 'win';
    } else if (roll < bjProb + winProb) {
      delta = bet * dblBoost;
      wins++;
      outcome = 'win';
    } else if (roll < bjProb + winProb + pushProb) {
      delta = 0;
      outcome = 'push';
    } else {
      delta = -bet * dblBoost;
      outcome = 'lose';
    }

    bankroll = Math.max(0, bankroll + delta);
    deltas.push(delta);
    if (bankroll > peak) peak = bankroll;
    if (bankroll < minB) minB = bankroll;

    if (outcome === 'win') {
      winStreak++;
      lossStreak = 0;
    } else if (outcome === 'lose') {
      lossStreak++;
      winStreak = 0;
    }

    currentBet = computeNextProgressionBet({
      strategy,
      baseUnit,
      lastBet: bet,
      lastOutcome: outcome,
      winStreak,
      lossStreak,
      trueCount: tc,
      bankroll: Math.max(rules.minBet, bankroll),
      minBet: rules.minBet,
      maxBet: rules.maxBet,
    });

    if ((i + 1) % sampleEvery === 0) trajectory.push(Math.round(bankroll));
  }

  const played = Math.max(1, deltas.length);
  const netProfit = Math.round(bankroll - startBankroll);
  const mean = netProfit / played;
  const variance =
    deltas.reduce((acc, d) => acc + (d - mean) * (d - mean), 0) / played;
  const stdDeviation = Math.round(Math.sqrt(variance));

  const riskOfRuinPct = ruined
    ? 100
    : Math.min(
        99,
        Math.max(
          0.1,
          Number(
            (
              Math.exp(
                (-2 * Math.max(0.001, (mean + 0.01) / Math.max(1, baseUnit)) * (startBankroll / Math.max(1, baseUnit))) /
                  Math.max(1.2, (variance / Math.max(1, baseUnit * baseUnit)))
              ) * 100
            ).toFixed(1)
          )
        )
      );

  return {
    handsSimulated: played,
    startBankroll,
    endBankroll: Math.round(bankroll),
    peakBankroll: Math.round(peak),
    minBankroll: Math.round(minB),
    netProfit,
    evPer100Hands: Math.round((netProfit / played) * 100),
    winRatePct: Number(((wins / played) * 100).toFixed(1)),
    blackjackRatePct: Number(((bjs / played) * 100).toFixed(2)),
    riskOfRuinPct: isFinite(riskOfRuinPct) ? riskOfRuinPct : 12.5,
    stdDeviation,
    trajectory,
  };
}

// ============================================================================
// 24 BLACKJACK ACHIEVEMENTS / TROPHIES
// ============================================================================

export const BLACKJACK_ACHIEVEMENTS: BlackjackAchievement[] = [
  { id: 'first_bj', title: 'Natural 21', description: 'Hit your first Natural Blackjack.', icon: '♠', rewardChips: 500 },
  { id: 'bj_5', title: 'Blackjack Virtuoso', description: 'Land 5 Natural Blackjacks.', icon: '👑', rewardChips: 2500 },
  { id: 'double_win', title: 'Double Down Bold', description: 'Win a Double Down hand.', icon: '⚡', rewardChips: 750 },
  { id: 'split_win', title: 'Twin Engines', description: 'Win after splitting a pair.', icon: '✦', rewardChips: 750 },
  { id: 'charlie_5', title: '5-Card Charlie', description: 'Reach 5 cards without busting.', icon: '🃏', rewardChips: 2000 },
  { id: 'streak_5', title: 'Hot Shoe', description: 'Win 5 Blackjack hands in a row.', icon: '🔥', rewardChips: 3000 },
  { id: 'streak_10', title: 'Untouchable', description: 'Win 10 Blackjack hands in a row.', icon: '💎', rewardChips: 10000 },
  { id: 'sidebet_hit', title: 'Side Action Hero', description: 'Cash any of the 12 Blackjack side bets.', icon: '🎯', rewardChips: 1000 },
  { id: 'perfect_pair_hit', title: 'Double Vision', description: 'Win a Perfect Pairs side bet.', icon: '💠', rewardChips: 1500 },
  { id: 'tip_dealer', title: 'High-Roller Class', description: 'Tip the dealer to raise table karma.', icon: '🥂', rewardChips: 500 },
  { id: 'switch_win', title: 'Quantum Swapper', description: 'Use Card Switch in Blackjack Switch.', icon: '⇄', rewardChips: 1200 },
  { id: 'zap_win', title: 'Lightning Zapper', description: 'Zap a 15–18 hand in Zappit 21.', icon: '⚡', rewardChips: 1200 },
  { id: 'perfect_gto_10', title: 'MIT Counter', description: 'Make 10 consecutive optimal Basic Strategy decisions.', icon: '🧠', rewardChips: 2500 },
  { id: 'big_win_5k', title: 'Whale Strike', description: 'Win $5,000+ on a single round.', icon: '🐋', rewardChips: 5000 },
  { id: 'surrender_smart', title: 'Tactical Retreat', description: 'Use Late/Early Surrender to save 50%.', icon: '🛡️', rewardChips: 500 },
  { id: 'hands_25', title: 'Salon Regular', description: 'Complete 25 Blackjack hands.', icon: '🎰', rewardChips: 1500 },
  { id: 'hands_100', title: 'Vegas Centurion', description: 'Complete 100 Blackjack hands.', icon: '🏆', rewardChips: 7500 },
  { id: 'multi_box_3', title: 'Multi-Box Commander', description: 'Play 3+ simultaneous boxes in one round.', icon: '◫', rewardChips: 1500 },
  { id: 'tourney_win', title: '21 Bracket Champion', description: 'Win a 6-Player Elimination Tournament.', icon: '🥇', rewardChips: 15000 },
  { id: 'lightning_boost', title: 'High Voltage', description: 'Score a Lightning Multiplier win.', icon: '⚡', rewardChips: 2000 },
  { id: 'comp_redeem', title: 'VIP Comp Collector', description: 'Claim a VIP Cashback Rebate from the Vault.', icon: '💰', rewardChips: 1000 },
  { id: 'sim_run', title: 'Quant Analyst', description: 'Run a 1,000+ hand Monte Carlo simulation.', icon: '📈', rewardChips: 1000 },
  { id: 'popout_window', title: 'Dual-Screen Pro', description: 'Pop Blackjack out into its own synced window.', icon: '↗', rewardChips: 1000 },
  { id: 'all_variants', title: 'Master of 21', description: 'Try 3+ distinct Blackjack rule variants.', icon: '🌟', rewardChips: 3500 },
];

// ============================================================================
// DYNAMIC BASIC STRATEGY MATRIX GENERATOR (FOR STRATEGY LAB CHART)
// ============================================================================

export function buildBasicStrategyTable(rules: BlackjackRules): {
  dealerCols: Rank[];
  hardRows: { total: number; cells: string[] }[];
  softRows: { total: number; cells: string[] }[];
  pairRows: { rank: Rank; cells: string[] }[];
} {
  const dealerCols: Rank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 14];
  const makeCard = (rank: Rank, id: string): ShoeCard => ({
    id,
    rank,
    suit: 'spades',
    shoeIndex: 0,
  });

  const codeOf = (a: BlackjackAction) =>
    a === 'hit'
      ? 'H'
      : a === 'stand'
      ? 'S'
      : a === 'double'
      ? 'D'
      : a === 'split'
      ? 'P'
      : a === 'surrender'
      ? 'R'
      : 'S';

  const makeMockHand = (c1: Rank, c2: Rank): PlayerBoxHand => ({
    id: 'sim',
    boxIndex: 0,
    cards: [makeCard(c1, 'a'), makeCard(c2, 'b')],
    bet: 100,
    originalBet: 100,
    doubled: false,
    isFreeDouble: false,
    isSplitHand: false,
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

  const hardRows = [17, 16, 15, 14, 13, 12, 11, 10, 9, 8].map((total) => {
    const c1: Rank = total >= 12 ? 10 : (Math.ceil(total / 2) as Rank);
    const c2: Rank = (total - (c1 === 10 ? 10 : c1)) as Rank;
    const hand = makeMockHand(c1, c2);
    return {
      total,
      cells: dealerCols.map((dRank) => {
        const adv = getOptimalStrategyAdvice(
          hand,
          makeCard(dRank, 'd'),
          rules,
          [],
          0,
          false,
          true,
          rules.surrender !== 'none',
          false
        );
        return codeOf(adv.optimal);
      }),
    };
  });

  const softRows = [20, 19, 18, 17, 16, 15, 14, 13].map((total) => {
    const c2 = (total - 11) as Rank;
    const hand = makeMockHand(14, c2);
    return {
      total,
      cells: dealerCols.map((dRank) => {
        const adv = getOptimalStrategyAdvice(
          hand,
          makeCard(dRank, 'd'),
          rules,
          [],
          0,
          false,
          true,
          false,
          false
        );
        return codeOf(adv.optimal);
      }),
    };
  });

  const pairRows: { rank: Rank; cells: string[] }[] = ([14, 10, 9, 8, 7, 6, 5, 4, 3, 2] as Rank[]).map(
    (rank) => {
      const hand = makeMockHand(rank, rank);
      return {
        rank,
        cells: dealerCols.map((dRank) => {
          const adv = getOptimalStrategyAdvice(
            hand,
            makeCard(dRank, 'd'),
            rules,
            [],
            0,
            true,
            true,
            false,
            false
          );
          return codeOf(adv.optimal);
        }),
      };
    }
  );

  return { dealerCols, hardRows, softRows, pairRows };
}
