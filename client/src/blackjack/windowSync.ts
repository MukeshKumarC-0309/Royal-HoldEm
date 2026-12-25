import type { BlackjackQoLSettings, BlackjackSessionStats } from './types';

export const WINDOW_SYNC_CHANNEL = 'apex_royale_window_sync_v1';
export const BJ_SETTINGS_STORAGE_KEY = 'apex_blackjack_qol_v2';
export const BJ_STATS_STORAGE_KEY = 'apex_blackjack_stats_v2';
export const BJ_HISTORY_STORAGE_KEY = 'apex_blackjack_history_v2';

export type WindowSyncPayload =
  | { type: 'BANKROLL_DELTA'; delta: number; xpGain: number }
  | { type: 'BANKROLL_SYNC'; bankroll: number; isFounderUnlimited: boolean }
  | { type: 'BJ_QOL_SYNC'; settings: BlackjackQoLSettings }
  | { type: 'BJ_STATS_SYNC'; stats: BlackjackSessionStats }
  | { type: 'PORTAL_PING'; suite: 'holdem' | 'blackjack' };

export type WindowSyncMessage = WindowSyncPayload & { sourceId: string };

const INSTANCE_ID = `win_${Math.random().toString(36).slice(2, 10)}`;

export function getWindowInstanceId(): string {
  return INSTANCE_ID;
}

export function isStandaloneBlackjackUrl(): boolean {
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('suite') === 'blackjack';
  } catch {
    return false;
  }
}

export function isPopoutWindowUrl(): boolean {
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('popout') === '1';
  } catch {
    return false;
  }
}

export function updateSuiteUrl(suite: 'holdem' | 'blackjack'): void {
  try {
    const url = new URL(window.location.href);
    if (suite === 'blackjack') {
      url.searchParams.set('suite', 'blackjack');
      document.title = 'APEX // BLACKJACK 21 · Quantum High-Limit Salon';
    } else {
      url.searchParams.delete('suite');
      url.searchParams.delete('popout');
      document.title = 'APEX ROYALE · Next-Gen Championship Poker Arena';
    }
    window.history.replaceState({}, '', url.toString());
  } catch {
    // Ignore restricted history contexts
  }
}

export function openBlackjackPopoutWindow(isFounderVault: boolean): Window | null {
  try {
    const url = new URL(window.location.href);
    url.searchParams.set('suite', 'blackjack');
    url.searchParams.set('popout', '1');
    if (isFounderVault && !url.searchParams.get('vault')) {
      url.searchParams.set('vault', '0309');
    }
    const width = Math.min(1440, Math.max(1180, window.screen.availWidth - 80));
    const height = Math.min(900, Math.max(760, window.screen.availHeight - 80));
    const left = Math.max(0, Math.round((window.screen.availWidth - width) / 2));
    const top = Math.max(0, Math.round((window.screen.availHeight - height) / 2));
    const win = window.open(
      url.toString(),
      'apex_blackjack_21_window',
      `popup=yes,width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=no`
    );
    win?.focus();
    return win;
  } catch {
    return null;
  }
}

export function createWindowSyncBridge(
  onMessage: (msg: WindowSyncMessage) => void
): {
  broadcast: (msg: WindowSyncPayload) => void;
  close: () => void;
} {
  let channel: BroadcastChannel | null = null;
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(WINDOW_SYNC_CHANNEL);
      channel.onmessage = (ev: MessageEvent<WindowSyncMessage>) => {
        if (ev.data && ev.data.sourceId !== INSTANCE_ID) {
          onMessage(ev.data);
        }
      };
    }
  } catch {
    channel = null;
  }

  return {
    broadcast: (msg) => {
      try {
        channel?.postMessage({ ...msg, sourceId: INSTANCE_ID });
      } catch {
        // Ignore closed channel
      }
    },
    close: () => {
      try {
        channel?.close();
      } catch {
        // Ignore
      }
    },
  };
}
