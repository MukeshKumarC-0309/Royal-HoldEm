import type { CardBackTheme, FeltTheme } from '../components/LoungeExplorer';

export type RailTheme = 'espresso' | 'mahogany' | 'carbon';
export type TableCameraPov = 'classic' | 'broadcast' | 'cinematic';
export type HeroCardScale = 'compact' | 'standard' | 'jumbo';
export type CardFaceStyle = 'classic' | 'dark_cyber' | 'royal_gold';
export type StackDisplayMode = 'chips' | 'bb' | 'both';
export type TableLighting = 'studio' | 'neon' | 'spotlight';
export type UiAccentTheme = 'cyan' | 'amber' | 'emerald' | 'rose' | 'violet';
export type SoundPackId = 'casino' | 'cyber' | 'soft';
export type TransitionStyle = 'flip3d' | 'warp' | 'iris' | 'glide';

export interface UserPreferences {
  feltTheme: FeltTheme;
  railTheme: RailTheme;
  cardBackTheme: CardBackTheme;
  uiAccent: UiAccentTheme;
  fourColorDeck: boolean;
  muted: boolean;
  masterVolume: number; // 0..100
  soundPack: SoundPackId;
  uiClickSounds: boolean;
  reducedMotion: boolean;
  highContrast: boolean;
  showBackdropParticles: boolean;
  showBankrollHud: boolean;
  showIntelHud: boolean;
  showHotkeys: boolean;
  showHandStrength: boolean;
  confirmAllIn: boolean;
  muteEmotes: boolean;
  autoRebuy: boolean;
  autoTopUp: boolean;
  autoMuck: boolean;
  autoSeatOnJoin: boolean;
  turnSoundAlert: boolean;
  cardsVolume: number; // 0..100
  chipsVolume: number; // 0..100
  streamPrivacyMode: boolean;
  colorblindSuits: boolean;
  // First-Person Player POV & Control Customizations
  tableCameraPov: TableCameraPov;
  heroCardScale: HeroCardScale;
  cardFaceStyle: CardFaceStyle;
  stackDisplayMode: StackDisplayMode;
  customBetPresets: [number, number, number]; // 3 custom pot-% quick raise triggers
  tableLighting: TableLighting;
  transitionStyle: TransitionStyle;
  cardPeelMode: boolean;
  ambientLounge: boolean;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  feltTheme: 'emerald',
  railTheme: 'espresso',
  cardBackTheme: 'crimson',
  uiAccent: 'cyan',
  fourColorDeck: false,
  muted: false,
  masterVolume: 80,
  soundPack: 'casino',
  uiClickSounds: true,
  reducedMotion: false,
  highContrast: false,
  showBackdropParticles: true,
  showBankrollHud: true,
  showIntelHud: true,
  showHotkeys: true,
  showHandStrength: true,
  confirmAllIn: false,
  muteEmotes: false,
  autoRebuy: false,
  autoTopUp: false,
  autoMuck: true,
  autoSeatOnJoin: false,
  turnSoundAlert: true,
  cardsVolume: 85,
  chipsVolume: 85,
  streamPrivacyMode: false,
  colorblindSuits: false,
  tableCameraPov: 'classic',
  heroCardScale: 'standard',
  cardFaceStyle: 'classic',
  stackDisplayMode: 'chips',
  customBetPresets: [33, 66, 100],
  tableLighting: 'studio',
  transitionStyle: 'flip3d',
  cardPeelMode: false,
  ambientLounge: false,
};

const STORAGE_KEY = 'royal_holdem_prefs_v1';

export function loadPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const legacyFelt = localStorage.getItem('royal_holdem_felt') as FeltTheme | null;
      const legacyBack = localStorage.getItem('royal_holdem_cardback') as CardBackTheme | null;
      return {
        ...DEFAULT_PREFERENCES,
        ...(legacyFelt ? { feltTheme: legacyFelt } : {}),
        ...(legacyBack ? { cardBackTheme: legacyBack } : {}),
      };
    }
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_PREFERENCES,
      ...parsed,
      customBetPresets:
        Array.isArray(parsed.customBetPresets) && parsed.customBetPresets.length === 3
          ? parsed.customBetPresets
          : DEFAULT_PREFERENCES.customBetPresets,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(prefs: UserPreferences): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}
