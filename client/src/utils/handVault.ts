import {
  POKER_VARIANTS,
  type Card,
  type PokerVariant,
  type ShowdownWinner,
  type TransactionRecord,
} from '@shared/types';

export type HandMistakeTag =
  | 'none'
  | 'hero_call'
  | 'gto_bluff'
  | 'value_missed'
  | 'cooler'
  | 'bad_beat'
  | 'big_pot';

export const HAND_TAG_META: Record<
  HandMistakeTag,
  { label: string; color: string; bg: string }
> = {
  none: { label: 'Untagged', color: '#94a3b8', bg: 'rgba(148,163,184,0.12)' },
  hero_call: { label: 'Hero Call', color: '#22d3ee', bg: 'rgba(34,211,238,0.16)' },
  gto_bluff: { label: 'GTO Bluff', color: '#c084fc', bg: 'rgba(192,132,252,0.16)' },
  value_missed: { label: 'Value Missed', color: '#fbbf24', bg: 'rgba(251,191,36,0.16)' },
  cooler: { label: 'Cooler', color: '#60a5fa', bg: 'rgba(96,165,250,0.16)' },
  bad_beat: { label: 'Bad Beat', color: '#fb7185', bg: 'rgba(251,113,133,0.16)' },
  big_pot: { label: 'Monster Pot', color: '#34d399', bg: 'rgba(52,211,153,0.16)' },
};

export interface VaultHandRecord {
  id: string;
  roomId: string;
  roomName: string;
  handNumber: number;
  variant: PokerVariant;
  timestamp: number;
  smallBlind: number;
  bigBlind: number;
  communityCards: Card[];
  heroCards: Card[];
  totalPot: number;
  winners: ShowdownWinner[];
  heroWon: boolean;
  heroDelta: number;
  transactions: TransactionRecord[];
  bookmarked: boolean;
  tag: HandMistakeTag;
  note: string;
}

const VAULT_STORAGE_KEY = 'apex_royale_hand_vault_v1';
const MAX_VAULT_HANDS = 40;

export function loadHandVault(): VaultHandRecord[] {
  try {
    const raw = localStorage.getItem(VAULT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHandVault(hands: VaultHandRecord[]): void {
  try {
    localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(hands.slice(0, MAX_VAULT_HANDS)));
  } catch {
    // Ignore storage quota errors
  }
}

export function upsertVaultHand(hand: VaultHandRecord): VaultHandRecord[] {
  const list = loadHandVault();
  const idx = list.findIndex((h) => h.id === hand.id);
  let next: VaultHandRecord[];
  if (idx >= 0) {
    next = [...list];
    next[idx] = {
      ...list[idx],
      ...hand,
      bookmarked: list[idx].bookmarked || hand.bookmarked,
      tag: list[idx].tag !== 'none' ? list[idx].tag : hand.tag,
      note: list[idx].note || hand.note,
    };
  } else {
    next = [hand, ...list].slice(0, MAX_VAULT_HANDS);
  }
  saveHandVault(next);
  return next;
}

export function updateVaultHandMeta(
  id: string,
  patch: Partial<Pick<VaultHandRecord, 'bookmarked' | 'tag' | 'note'>>
): VaultHandRecord[] {
  const list = loadHandVault();
  const next = list.map((h) => (h.id === id ? { ...h, ...patch } : h));
  saveHandVault(next);
  return next;
}

export function deleteVaultHand(id: string): VaultHandRecord[] {
  const next = loadHandVault().filter((h) => h.id !== id);
  saveHandVault(next);
  return next;
}

export function formatHandHistoryText(h: VaultHandRecord): string {
  const vName = POKER_VARIANTS[h.variant]?.name ?? h.variant;
  const dateStr = new Date(h.timestamp).toISOString();
  const heroTxt = h.heroCards.map((c) => c.id).join(' ') || 'Spectator';
  const boardTxt = h.communityCards.map((c) => c.id).join(' ') || '(No board)';
  const winnersTxt =
    h.winners
      .map(
        (w) =>
          `${w.playerName} won $${w.amountWon.toLocaleString()}${
            w.hand ? ` (${w.hand.description})` : ''
          }`
      )
      .join(' | ') || 'Completed';

  const lines = [
    `APEX ROYALE Hand #${h.handNumber} — ${vName} ($${h.smallBlind}/$${h.bigBlind})`,
    `Table: ${h.roomName} [${h.roomId}] · ${dateStr}`,
    `Hero Hole Cards: [${heroTxt}]`,
    `Board: [${boardTxt}]`,
    `Total Pot: $${h.totalPot.toLocaleString()} · Result: ${winnersTxt}`,
  ];
  if (h.tag !== 'none') lines.push(`Study Tag: ${HAND_TAG_META[h.tag].label}`);
  if (h.note) lines.push(`Study Note: ${h.note}`);
  if (h.transactions.length > 0) {
    lines.push('--- Action Ledger ---');
    for (const tx of h.transactions) {
      lines.push(
        `[${tx.street}] ${tx.playerName}: ${tx.type} (${tx.delta >= 0 ? '+' : ''}$${tx.delta.toLocaleString()}) — ${tx.note}`
      );
    }
  }
  return lines.join('\n');
}
