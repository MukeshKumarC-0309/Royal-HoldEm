import type { CardBackTheme, FeltTheme } from '../components/LoungeExplorer';

export type RailTheme = 'espresso' | 'mahogany' | 'carbon';

export interface UserPreferences {
  feltTheme: FeltTheme;
  railTheme: RailTheme;
  cardBackTheme: CardBackTheme;
  fourColorDeck: boolean;
  muted: boolean;
  reducedMotion: boolean;
  showBankrollHud: boolean;
  showIntelHud: boolean;
  showHotkeys: boolean;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  feltTheme: 'emerald',
  railTheme: 'espresso',
  cardBackTheme: 'crimson',
  fourColorDeck: false,
  muted: false,
  reducedMotion: false,
  showBankrollHud: true,
  showIntelHud: true,
  showHotkeys: true,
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
    return { ...DEFAULT_PREFERENCES, ...JSON.parse(raw) };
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
