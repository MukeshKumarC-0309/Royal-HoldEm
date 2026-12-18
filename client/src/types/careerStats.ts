import type { PokerVariant } from '@shared/types';

export interface HandHistoryItem {
  id: string;
  timestamp: number;
  variant: PokerVariant;
  handNumber: number;
  won: boolean;
  amountWon: number;
  handDescription: string;
}

export interface CareerStats {
  handsPlayed: number;
  handsWon: number;
  biggestPotWon: number;
  totalWonAmount: number;
  showdownsWon: number;
  tablesWon: number;
  bonusXp: number;
  claimedMissions: string[];
  arcadeBankroll: number;
  arcadeHandsPlayed: number;
  dailyStreakDays: number;
  lastCheckInDate: string; // YYYY-MM-DD
  variantsPlayed: PokerVariant[];
  recentHands: HandHistoryItem[];
}

export const DAILY_STREAK_REWARDS = [
  { day: 1, chips: 1000, xp: 100 },
  { day: 2, chips: 1500, xp: 150 },
  { day: 3, chips: 2500, xp: 200 },
  { day: 4, chips: 3500, xp: 250 },
  { day: 5, chips: 5000, xp: 350 },
  { day: 6, chips: 7500, xp: 450 },
  { day: 7, chips: 10000, xp: 600 },
];

export function getTodayDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export const DEFAULT_CAREER_STATS: CareerStats = {
  handsPlayed: 0,
  handsWon: 0,
  biggestPotWon: 0,
  totalWonAmount: 0,
  showdownsWon: 0,
  tablesWon: 0,
  bonusXp: 0,
  claimedMissions: [],
  arcadeBankroll: 10000,
  arcadeHandsPlayed: 0,
  dailyStreakDays: 0,
  lastCheckInDate: '',
  variantsPlayed: [],
  recentHands: [],
};

const STATS_KEY = 'royal_holdem_career_v1';

export function loadCareerStats(): CareerStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return DEFAULT_CAREER_STATS;
    return { ...DEFAULT_CAREER_STATS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_CAREER_STATS;
  }
}

export function saveCareerStats(stats: CareerStats): void {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage errors
  }
}

export interface VipRankInfo {
  title: string;
  tier: 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond' | 'royal';
  xp: number;
  nextXp: number;
  progressPct: number;
}

export function computeVipRank(stats: CareerStats): VipRankInfo {
  const xp =
    stats.handsPlayed * 25 +
    stats.handsWon * 60 +
    stats.tablesWon * 250 +
    stats.variantsPlayed.length * 100 +
    (stats.bonusXp ?? 0);

  const tiers: { title: string; tier: VipRankInfo['tier']; min: number }[] = [
    { title: 'Bronze Member', tier: 'bronze', min: 0 },
    { title: 'Silver Regular', tier: 'silver', min: 250 },
    { title: 'Gold High-Roller', tier: 'gold', min: 750 },
    { title: 'Platinum Shark', tier: 'platinum', min: 1800 },
    { title: 'Diamond VIP', tier: 'diamond', min: 4000 },
    { title: 'Royal Sovereign', tier: 'royal', min: 8000 },
  ];

  let current = tiers[0];
  let next = tiers[1];
  for (let i = 0; i < tiers.length; i++) {
    if (xp >= tiers[i].min) {
      current = tiers[i];
      next = tiers[i + 1] ?? { ...tiers[i], min: tiers[i].min + 2000 };
    }
  }

  const span = Math.max(1, next.min - current.min);
  const progressPct =
    current.tier === 'royal'
      ? 100
      : Math.min(100, Math.round(((xp - current.min) / span) * 100));

  return {
    title: current.title,
    tier: current.tier,
    xp,
    nextXp: next.min,
    progressPct,
  };
}

export interface AchievementDef {
  id: string;
  title: string;
  desc: string;
  icon: string;
  unlocked: boolean;
  progressText: string;
}

export function evaluateAchievements(stats: CareerStats): AchievementDef[] {
  return [
    {
      id: 'first_win',
      title: 'First Blood',
      desc: 'Win your very first pot at any table.',
      icon: 'trophy',
      unlocked: stats.handsWon >= 1,
      progressText: `${Math.min(1, stats.handsWon)}/1 wins`,
    },
    {
      id: 'high_roller',
      title: 'High Roller',
      desc: 'Win a single pot worth $500 or more.',
      icon: 'sparkles',
      unlocked: stats.biggestPotWon >= 500,
      progressText: `$${Math.min(500, stats.biggestPotWon).toLocaleString()} / $500`,
    },
    {
      id: 'variant_master',
      title: 'Variant Explorer',
      desc: 'Play at least 2 different poker variants.',
      icon: 'shield',
      unlocked: stats.variantsPlayed.length >= 2,
      progressText: `${Math.min(2, stats.variantsPlayed.length)}/2 variants`,
    },
    {
      id: 'all_variants',
      title: 'Grand Master',
      desc: 'Play 4 different APEX ROYALE poker variants.',
      icon: 'crown',
      unlocked: stats.variantsPlayed.length >= 4,
      progressText: `${stats.variantsPlayed.length}/4 variants`,
    },
    {
      id: 'regular',
      title: 'Club Regular',
      desc: 'Complete 15 live hands across any salon.',
      icon: 'flame',
      unlocked: stats.handsPlayed >= 15,
      progressText: `${Math.min(15, stats.handsPlayed)}/15 hands`,
    },
    {
      id: 'champion',
      title: 'Last Stack Standing',
      desc: 'Eliminate all opponents and win a table championship.',
      icon: 'zap',
      unlocked: stats.tablesWon >= 1,
      progressText: `${Math.min(1, stats.tablesWon)}/1 crowns`,
    },
  ];
}

export interface DailyMissionDef {
  id: string;
  title: string;
  desc: string;
  rewardXp: number;
  current: number;
  target: number;
  completed: boolean;
  claimed: boolean;
}

export function evaluateDailyMissions(stats: CareerStats): DailyMissionDef[] {
  const claimedSet = new Set(stats.claimedMissions ?? []);
  const defs = [
    {
      id: 'mission_5_hands',
      title: 'Warm-Up Grind',
      desc: 'Play 5 live hands at any APEX ROYALE table.',
      rewardXp: 150,
      current: Math.min(5, stats.handsPlayed),
      target: 5,
    },
    {
      id: 'mission_2_wins',
      title: 'Pot Collector',
      desc: 'Win 2 pots (showdown or uncontested).',
      rewardXp: 250,
      current: Math.min(2, stats.handsWon),
      target: 2,
    },
    {
      id: 'mission_variant_2',
      title: 'Multi-Format Shark',
      desc: 'Play across 2 distinct poker variants.',
      rewardXp: 300,
      current: Math.min(2, stats.variantsPlayed.length),
      target: 2,
    },
    {
      id: 'mission_arcade_5',
      title: 'Arcade High Roller',
      desc: 'Play 5 rounds in Video Poker, Blackjack 21, or Spin Wheel.',
      rewardXp: 200,
      current: Math.min(5, stats.arcadeHandsPlayed ?? 0),
      target: 5,
    },
    {
      id: 'mission_big_pot',
      title: 'Heavy Action',
      desc: 'Win a single pot of $300 or larger.',
      rewardXp: 400,
      current: Math.min(300, stats.biggestPotWon),
      target: 300,
    },
  ];

  return defs.map((d) => ({
    ...d,
    completed: d.current >= d.target,
    claimed: claimedSet.has(d.id),
  }));
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  avatar: string;
  rankTitle: string;
  xp: number;
  handsWon: number;
  biggestPot: number;
  crowns: number;
  isYou?: boolean;
}

const SEASON_LEADERS: Omit<LeaderboardEntry, 'isYou'>[] = [
  { id: 'lb-1', name: 'Elena V.', avatar: 'crest-spade', rankTitle: 'Royal Sovereign', xp: 9420, handsWon: 148, biggestPot: 8450, crowns: 14 },
  { id: 'lb-2', name: 'Kaelen_X', avatar: 'crest-apex', rankTitle: 'Diamond VIP', xp: 6180, handsWon: 102, biggestPot: 6200, crowns: 9 },
  { id: 'lb-3', name: 'Sora T.', avatar: 'crest-prism', rankTitle: 'Diamond VIP', xp: 4510, handsWon: 79, biggestPot: 4850, crowns: 6 },
  { id: 'lb-4', name: 'Marcus K.', avatar: 'crest-crown', rankTitle: 'Platinum Shark', xp: 2940, handsWon: 54, biggestPot: 3400, crowns: 4 },
  { id: 'lb-5', name: 'Viktor R.', avatar: 'crest-orbit', rankTitle: 'Gold High-Roller', xp: 1420, handsWon: 29, biggestPot: 2150, crowns: 2 },
  { id: 'lb-6', name: 'Dante M.', avatar: 'crest-nova', rankTitle: 'Silver Regular', xp: 640, handsWon: 14, biggestPot: 1100, crowns: 1 },
];

export function buildLeaderboard(
  playerName: string,
  avatar: string,
  stats: CareerStats
): LeaderboardEntry[] {
  const rank = computeVipRank(stats);
  const heroEntry: LeaderboardEntry = {
    id: 'you',
    name: playerName || 'High Roller',
    avatar,
    rankTitle: rank.title,
    xp: rank.xp,
    handsWon: stats.handsWon,
    biggestPot: stats.biggestPotWon,
    crowns: stats.tablesWon,
    isYou: true,
  };

  return [...SEASON_LEADERS, heroEntry].sort((a, b) => b.xp - a.xp);
}
