export type OpponentColorTag = 'none' | 'shark' | 'whale' | 'maniac' | 'nit' | 'reg';

export interface OpponentNoteRecord {
  tag: OpponentColorTag;
  note: string;
  updatedAt: number;
}

export const OPPONENT_TAG_META: Record<
  OpponentColorTag,
  { label: string; color: string; bg: string }
> = {
  none: { label: 'None', color: '#94a3b8', bg: 'rgba(148,163,184,0.18)' },
  shark: { label: 'Shark', color: '#f43f5e', bg: 'rgba(244,63,94,0.22)' },
  whale: { label: 'Loose', color: '#10b981', bg: 'rgba(16,185,129,0.22)' },
  maniac: { label: 'Aggro', color: '#f59e0b', bg: 'rgba(245,158,11,0.22)' },
  nit: { label: 'Tight', color: '#38bdf8', bg: 'rgba(56,189,248,0.22)' },
  reg: { label: 'Pro Reg', color: '#a855f7', bg: 'rgba(168,85,247,0.22)' },
};

const NOTES_STORAGE_KEY = 'royal_holdem_opponent_notes_v1';

function readAllNotes(): Record<string, OpponentNoteRecord> {
  try {
    const raw = localStorage.getItem(NOTES_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function getOpponentNote(playerName: string): OpponentNoteRecord {
  const all = readAllNotes();
  return (
    all[playerName.toLowerCase()] ?? {
      tag: 'none',
      note: '',
      updatedAt: 0,
    }
  );
}

export function saveOpponentNote(
  playerName: string,
  patch: Partial<OpponentNoteRecord>
): OpponentNoteRecord {
  const key = playerName.toLowerCase();
  const all = readAllNotes();
  const prev = all[key] ?? { tag: 'none' as OpponentColorTag, note: '', updatedAt: 0 };
  const next: OpponentNoteRecord = {
    ...prev,
    ...patch,
    updatedAt: Date.now(),
  };
  all[key] = next;
  try {
    localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function listAllOpponentNotes(): Array<{ name: string; record: OpponentNoteRecord }> {
  const all = readAllNotes();
  return Object.entries(all)
    .filter(([, rec]) => rec.tag !== 'none' || rec.note.trim().length > 0)
    .map(([name, record]) => ({ name, record }))
    .sort((a, b) => b.record.updatedAt - a.record.updatedAt);
}

export function deleteOpponentNote(playerName: string): void {
  const key = playerName.toLowerCase();
  const all = readAllNotes();
  delete all[key];
  try {
    localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // ignore storage errors
  }
}
