export interface FounderVaultState {
  unlocked: boolean;
  unlimitedEnabled: boolean;
  secretKey: string;
}

export interface EasterEggDef {
  id: string;
  title: string;
  badge: string;
  hint: string;
  rewardTitle: string;
  triggerType: 'matrix' | 'confetti' | 'mirage' | 'coin' | 'disco' | 'barrel' | 'loader' | 'none';
}

export const FOUNDER_UNLIMITED_DISPLAY_BANKROLL = 999_999_999;

export const EASTER_EGGS: EasterEggDef[] = [
  {
    id: 'konami_matrix',
    title: 'The Chosen Shark',
    badge: 'MATRIX',
    hint: 'Enter the classic gaming legend code on your keyboard (↑ ↑ ↓ ↓ ← → ← → B A).',
    rewardTitle: 'The Chosen Shark',
    triggerType: 'matrix',
  },
  {
    id: 'loader_crown_overdrive',
    title: 'Solar Gold Overdrive',
    badge: 'GOLD',
    hint: 'Tap the glowing Crown emblem 7 times while the loading screen is active.',
    rewardTitle: 'Quantum Alchemist',
    triggerType: 'loader',
  },
  {
    id: 'loader_suit_symphony',
    title: 'Royal Suit Symphony',
    badge: 'SYNTH',
    hint: 'Play ♠ → ♥ → ♦ → ♣ in order on the loading screen Cyber Synth Pad.',
    rewardTitle: 'Maestro of Spades',
    triggerType: 'confetti',
  },
  {
    id: 'chat_barrel_roll',
    title: 'Zero-G Barrel Roll',
    badge: '360°',
    hint: 'Send /barrelroll in any live poker table chat.',
    rewardTitle: 'Gravity Defier',
    triggerType: 'barrel',
  },
  {
    id: 'chat_chip_rain',
    title: 'High-Roller Chip Rain',
    badge: 'RAIN',
    hint: 'Send /confetti or /rain in live table chat to make it rain casino gold.',
    rewardTitle: 'Rainmaker VIP',
    triggerType: 'confetti',
  },
  {
    id: 'chat_disco_rail',
    title: 'Neon Vegas Disco Rail',
    badge: 'RGB',
    hint: 'Send /disco in live table chat to ignite the RGB rave rail.',
    rewardTitle: 'Midnight Raver',
    triggerType: 'disco',
  },
  {
    id: 'chat_coin_oracle',
    title: 'Golden Coin & 8-Ball Oracle',
    badge: 'ORACLE',
    hint: 'Send /flip or /magic8 in live table chat for cosmic dealer wisdom.',
    rewardTitle: 'Fate Spinner',
    triggerType: 'coin',
  },
  {
    id: 'shoe_peek_caught',
    title: 'Caught Peeking at the Shoe!',
    badge: 'SHOE',
    hint: 'Tap the live dealer card shoe on the felt 5 times rapidly.',
    rewardTitle: 'Card Mechanic',
    triggerType: 'mirage',
  },
  {
    id: 'pot_magnet_click',
    title: 'Golden Pot Magnet',
    badge: 'MAGNET',
    hint: 'Double-click the center pot chip stack during a live poker hand.',
    rewardTitle: 'Pot Magnet',
    triggerType: 'confetti',
  },
  {
    id: 'hero_ice_veins',
    title: 'Ice In My Veins',
    badge: 'ICE',
    hint: 'Poke your own seated avatar 6 times at a live table (or type "motherlode" in the lobby).',
    rewardTitle: 'Ice In My Veins',
    triggerType: 'mirage',
  },
];

const VAULT_STORAGE_KEY = 'apex_founder_vault_v1';
const EGGS_STORAGE_KEY = 'apex_easter_eggs_v1';
const VALID_KEYS = new Set(['0309', 'APEXINF']);

export function verifyFounderPasscode(code: string): boolean {
  return VALID_KEYS.has(code.trim().toUpperCase());
}

export function isLocalOwnerHost(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  return host === 'localhost' || host === '127.0.0.1' || host === '::1';
}

export function isOwnerProfileName(name?: string): boolean {
  if (!name) return false;
  return name.trim().toLowerCase().startsWith('mukesh');
}

export function loadFounderVault(profileName?: string): FounderVaultState {
  try {
    // Check URL secret parameter ?vault=0309 once, save privately, and clean URL
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const urlKey = params.get('vault') || params.get('founder');
      if (urlKey && verifyFounderPasscode(urlKey)) {
        const next: FounderVaultState = {
          unlocked: true,
          unlimitedEnabled: true,
          secretKey: urlKey.trim().toUpperCase(),
        };
        localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(next));
        params.delete('vault');
        params.delete('founder');
        const cleanQuery = params.toString();
        const cleanUrl = `${window.location.pathname}${cleanQuery ? `?${cleanQuery}` : ''}${window.location.hash}`;
        window.history.replaceState({}, '', cleanUrl);
        return next;
      }
    }

    const raw = localStorage.getItem(VAULT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<FounderVaultState>;
      if (parsed.unlocked && parsed.secretKey && verifyFounderPasscode(parsed.secretKey)) {
        return {
          unlocked: true,
          unlimitedEnabled: parsed.unlimitedEnabled ?? true,
          secretKey: parsed.secretKey,
        };
      }
    }

    // Auto-unlock for the owner on localhost or personal Mukesh profile
    if (isLocalOwnerHost() || isOwnerProfileName(profileName)) {
      const autoState: FounderVaultState = {
        unlocked: true,
        unlimitedEnabled: true,
        secretKey: '0309',
      };
      localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(autoState));
      return autoState;
    }
  } catch {
    // ignore storage errors
  }
  return { unlocked: false, unlimitedEnabled: false, secretKey: '' };
}

export function saveFounderVault(state: FounderVaultState): void {
  try {
    localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function loadDiscoveredEggs(): string[] {
  try {
    const raw = localStorage.getItem(EGGS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function recordDiscoveredEgg(eggId: string): { isNew: boolean; all: string[] } {
  const current = loadDiscoveredEggs();
  if (current.includes(eggId)) {
    return { isNew: false, all: current };
  }
  const next = [...current, eggId];
  try {
    localStorage.setItem(EGGS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return { isNew: true, all: next };
}
