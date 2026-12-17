import type {
  AvatarFrameId,
  PlayerBannerId,
  PlayerProfileMeta,
} from '@shared/types';

export interface StoredPlayerProfile {
  name: string;
  avatar: string;
  clubTag: string;
  title: string;
  frame: AvatarFrameId;
  banner: PlayerBannerId;
  archetype: string;
  region: string;
  bio: string;
}

export const DEFAULT_PLAYER_PROFILE: StoredPlayerProfile = {
  name: 'High Roller',
  avatar: 'crest-apex',
  clubTag: 'VIP',
  title: 'High Roller',
  frame: 'neon_cyan',
  banner: 'cyberwave',
  archetype: 'TAG Shark',
  region: 'GLOBAL',
  bio: 'Read the table, own the river.',
};

export const AVATAR_FRAMES: {
  id: AvatarFrameId;
  name: string;
  ringStyle: string;
  swatch: string;
}[] = [
  {
    id: 'titanium',
    name: 'Titanium Edge',
    ringStyle: 'ring-2 ring-slate-300/70 shadow-[0_0_12px_rgba(203,213,225,0.35)]',
    swatch: '#cbd5e1',
  },
  {
    id: 'neon_cyan',
    name: 'Neon Cyan',
    ringStyle: 'ring-2 ring-cyan-400 shadow-[0_0_16px_rgba(34,211,238,0.65)]',
    swatch: '#22d3ee',
  },
  {
    id: 'solar_gold',
    name: 'Solar Gold',
    ringStyle: 'ring-2 ring-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.65)]',
    swatch: '#fbbf24',
  },
  {
    id: 'crimson_pulse',
    name: 'Crimson Pulse',
    ringStyle: 'ring-2 ring-rose-500 shadow-[0_0_16px_rgba(244,63,94,0.7)]',
    swatch: '#f43f5e',
  },
  {
    id: 'royal_prism',
    name: 'Royal Prism',
    ringStyle: 'ring-2 ring-violet-400 shadow-[0_0_18px_rgba(167,139,250,0.75)]',
    swatch: '#a78bfa',
  },
  {
    id: 'emerald_matrix',
    name: 'Emerald Matrix',
    ringStyle: 'ring-2 ring-emerald-400 shadow-[0_0_16px_rgba(52,211,153,0.65)]',
    swatch: '#34d399',
  },
];

export const PLAYER_BANNERS: {
  id: PlayerBannerId;
  name: string;
  gradient: string;
  borderColor: string;
  accentText: string;
}[] = [
  {
    id: 'obsidian',
    name: 'Stealth Obsidian',
    gradient: 'linear-gradient(135deg, rgba(15, 23, 42, 0.94) 0%, rgba(4, 7, 15, 0.98) 100%)',
    borderColor: 'rgba(148, 163, 184, 0.35)',
    accentText: '#cbd5e1',
  },
  {
    id: 'cyberwave',
    name: 'Cyberwave Cyan',
    gradient: 'linear-gradient(135deg, rgba(8, 51, 68, 0.92) 0%, rgba(15, 23, 42, 0.96) 55%, rgba(30, 27, 75, 0.94) 100%)',
    borderColor: 'rgba(34, 211, 238, 0.55)',
    accentText: '#67e8f9',
  },
  {
    id: 'gold_foil',
    name: 'Sovereign Gold',
    gradient: 'linear-gradient(135deg, rgba(69, 44, 12, 0.94) 0%, rgba(28, 20, 10, 0.97) 60%, rgba(120, 53, 15, 0.9) 100%)',
    borderColor: 'rgba(251, 191, 36, 0.6)',
    accentText: '#fcd34d',
  },
  {
    id: 'inferno',
    name: 'Crimson Inferno',
    gradient: 'linear-gradient(135deg, rgba(76, 5, 25, 0.94) 0%, rgba(24, 9, 18, 0.97) 60%, rgba(136, 19, 55, 0.9) 100%)',
    borderColor: 'rgba(244, 63, 94, 0.6)',
    accentText: '#fda4af',
  },
  {
    id: 'aurora',
    name: 'Prism Aurora',
    gradient: 'linear-gradient(135deg, rgba(46, 16, 101, 0.94) 0%, rgba(15, 23, 42, 0.96) 55%, rgba(112, 26, 117, 0.9) 100%)',
    borderColor: 'rgba(192, 132, 252, 0.6)',
    accentText: '#e9d5ff',
  },
  {
    id: 'emerald_grid',
    name: 'Emerald Syndicate',
    gradient: 'linear-gradient(135deg, rgba(6, 78, 59, 0.94) 0%, rgba(7, 22, 24, 0.97) 60%, rgba(13, 148, 136, 0.88) 100%)',
    borderColor: 'rgba(52, 211, 153, 0.58)',
    accentText: '#6ee7b7',
  },
];

export const PRESTIGE_TITLES = [
  'High Roller',
  'Card Shark',
  'River Assassin',
  'GTO Architect',
  'Bluff Sovereign',
  'Quantum Whale',
  'Bounty Hunter',
  'Action Junkie',
  'Night Owl',
  'Royal Sovereign',
];

export const PLAYSTYLE_ARCHETYPES = [
  'TAG Shark',
  'LAG Aggro',
  'GTO Solver',
  'Balanced Pro',
  'Tricky Floater',
  'Nit Fortress',
];

export const PLAYER_REGIONS = ['GLOBAL', 'IN', 'US', 'UK', 'EU', 'JP', 'KR', 'CA', 'BR', 'SG'];

const PROFILE_KEY = 'royal_holdem_player_profile_v1';

export function getBannerSpec(id?: PlayerBannerId) {
  return PLAYER_BANNERS.find((b) => b.id === id) ?? PLAYER_BANNERS[1];
}

export function getFrameSpec(id?: AvatarFrameId) {
  return AVATAR_FRAMES.find((f) => f.id === id) ?? AVATAR_FRAMES[1];
}

export function loadPlayerProfile(): StoredPlayerProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (raw) {
      return { ...DEFAULT_PLAYER_PROFILE, ...JSON.parse(raw) };
    }
    const legacyName = localStorage.getItem('royal_holdem_name');
    const legacyAvatar = localStorage.getItem('royal_holdem_avatar');
    return {
      ...DEFAULT_PLAYER_PROFILE,
      ...(legacyName ? { name: legacyName } : {}),
      ...(legacyAvatar ? { avatar: legacyAvatar } : {}),
    };
  } catch {
    return DEFAULT_PLAYER_PROFILE;
  }
}

export function savePlayerProfile(profile: StoredPlayerProfile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    localStorage.setItem('royal_holdem_name', profile.name);
    localStorage.setItem('royal_holdem_avatar', profile.avatar);
  } catch {
    // ignore storage errors
  }
}

export function toProfileMeta(p: StoredPlayerProfile): PlayerProfileMeta {
  return {
    clubTag: p.clubTag.trim().toUpperCase().slice(0, 4),
    title: p.title.trim().slice(0, 26),
    frame: p.frame,
    banner: p.banner,
    archetype: p.archetype,
    region: p.region,
    bio: p.bio.trim().slice(0, 60),
  };
}
