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
  variantsPlayed: PokerVariant[];
  recentHands: HandHistoryItem[];
}

export const DEFAULT_CAREER_STATS: CareerStats = {
  handsPlayed: 0,
  handsWon: 0,
  biggestPotWon: 0,
  totalWonAmount: 0,
  showdownsWon: 0,
  tablesWon: 0,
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
    stats.variantsPlayed.length * 100;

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
      icon: '🏆',
      unlocked: stats.handsWon >= 1,
      progressText: `${Math.min(1, stats.handsWon)}/1 wins`,
    },
    {
      id: 'high_roller',
      title: 'High Roller',
      desc: 'Win a single pot worth $500 or more.',
      icon: '💰',
      unlocked: stats.biggestPotWon >= 500,
      progressText: `$${Math.min(500, stats.biggestPotWon).toLocaleString()} / $500`,
    },
    {
      id: 'variant_master',
      title: 'Variant Explorer',
      desc: 'Play at least 2 different poker variants.',
      icon: '🃏',
      unlocked: stats.variantsPlayed.length >= 2,
      progressText: `${Math.min(2, stats.variantsPlayed.length)}/2 variants`,
    },
    {
      id: 'all_variants',
      title: 'Grand Master',
      desc: 'Play all 4 Royal Club poker variants.',
      icon: '👑',
      unlocked: stats.variantsPlayed.length >= 4,
      progressText: `${stats.variantsPlayed.length}/4 variants`,
    },
    {
      id: 'regular',
      title: 'Club Regular',
      desc: 'Complete 15 live hands across any salon.',
      icon: '🔥',
      unlocked: stats.handsPlayed >= 15,
      progressText: `${Math.min(15, stats.handsPlayed)}/15 hands`,
    },
    {
      id: 'champion',
      title: 'Last Stack Standing',
      desc: 'Eliminate all opponents and win a table championship.',
      icon: '💎',
      unlocked: stats.tablesWon >= 1,
      progressText: `${Math.min(1, stats.tablesWon)}/1 crowns`,
    },
  ];
}
