import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Film,
  Image as ImageIcon,
  MessageSquare,
  Pause,
  Play,
  ReceiptText,
  ScrollText,
  Send,
  Star,
  Trophy,
  X,
} from 'lucide-react';
import {
  POKER_VARIANTS,
  type ActionLogEntry,
  type Card,
  type ChatMessage,
  type PokerVariant,
  type ShowdownWinner,
  type TransactionRecord,
} from '@shared/types';
import { CyberAvatar } from './CyberAvatar';
import { HandShareCardModal, type ShareCardHandData } from './HandShareCardModal';
import { PlayingCard } from './PlayingCard';
import { loadHandVault, updateVaultHandMeta } from '../utils/handVault';

export type DrawerTab = 'ledger' | 'replay' | 'chat' | 'log';

export interface HandReplayRecord {
  id: string;
  handNumber: number;
  variant: PokerVariant;
  timestamp: number;
  totalPot: number;
  communityCards: Card[];
  heroCards: Card[];
  winners: ShowdownWinner[];
  transactions: TransactionRecord[];
}

interface TableDrawerProps {
  open: boolean;
  activeTab: DrawerTab;
  onTabChange: (tab: DrawerTab) => void;
  onClose: () => void;
  chat: ChatMessage[];
  actionLog: ActionLogEntry[];
  transactions: TransactionRecord[];
  handHistory: HandReplayRecord[];
  onSendChat: (text: string, isEmote?: boolean) => void;
}

const QUICK_EMOTES = [
  'Nice hand!',
  'Bold move',
  'Good luck',
  'GG',
  'Sweating that river',
];

const TX_LABELS: Record<TransactionRecord['type'], string> = {
  BUY_IN: 'BUY-IN',
  ANTE: 'ANTE',
  SMALL_BLIND: 'SB',
  BIG_BLIND: 'BB',
  STRADDLE: 'STRADDLE',
  CALL: 'CALL',
  BET: 'BET',
  RAISE: 'RAISE',
  ALL_IN: 'ALL-IN',
  POT_WIN: 'POT WIN',
  SIDE_POT_WIN: 'SIDE POT',
  BOUNTY_WIN: 'BOUNTY',
  SEVEN_DEUCE_BOUNTY: '7-2 BOUNTY',
  SQUID_PENALTY: 'SQUID',
  BAD_BEAT_JACKPOT: 'BBJ WIN',
  CHOP_DEAL: 'CHOP DEAL',
  EV_CASHOUT: 'EV CASHOUT',
  TOP_UP: 'TOP-UP',
  REBUY: 'REBUY',
  FOUNDER_MINT: '∞ VAULT',
  UNCALLED_RETURN: 'RETURN',
  ELIMINATED: 'BUSTED',
};

const REPLAY_STREETS = [
  { id: 'PREFLOP', label: 'PRE', boardCount: 0 },
  { id: 'FLOP', label: 'FLOP', boardCount: 3 },
  { id: 'TURN', label: 'TURN', boardCount: 4 },
  { id: 'RIVER', label: 'RIV', boardCount: 5 },
  { id: 'SHOWDOWN', label: 'SHOW', boardCount: 5 },
] as const;

export const TableDrawer: React.FC<TableDrawerProps> = ({
  open,
  activeTab,
  onTabChange,
  onClose,
  chat,
  actionLog,
  transactions,
  handHistory,
  onSendChat,
}) => {
  const [input, setInput] = useState('');
  const [playerFilter, setPlayerFilter] = useState<string>('ALL');
  const [selectedHandId, setSelectedHandId] = useState<string | null>(null);
  const [streetStep, setStreetStep] = useState<number>(4);
  const [isPlaying, setIsPlaying] = useState(false);
  const [copiedHand, setCopiedHand] = useState(false);
  const [shareHand, setShareHand] = useState<ShareCardHandData | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const activeReplay = useMemo(() => {
    if (handHistory.length === 0) return null;
    return handHistory.find((h) => h.id === selectedHandId) ?? handHistory[0];
  }, [handHistory, selectedHandId]);

  useEffect(() => {
    if (!isPlaying || activeTab !== 'replay' || !open) return;
    const timer = window.setInterval(() => {
      setStreetStep((prev) => {
        if (prev >= REPLAY_STREETS.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1250);
    return () => window.clearInterval(timer);
  }, [isPlaying, activeTab, open]);

  const playerNames = useMemo(() => {
    const set = new Set<string>();
    for (const tx of transactions) set.add(tx.playerName);
    return Array.from(set);
  }, [transactions]);

  const filteredTx = useMemo(() => {
    const list =
      playerFilter === 'ALL'
        ? transactions
        : transactions.filter((t) => t.playerName === playerFilter);
    return [...list].reverse();
  }, [transactions, playerFilter]);

  useEffect(() => {
    if (open && (activeTab === 'chat' || activeTab === 'log')) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, chat.length, actionLog.length, activeTab]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    onSendChat(input.trim(), false);
    setInput('');
  };

  const formatTime = (ts: number) => {
    const d = new Date(ts);
    return d.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const handleCopyReplay = () => {
    if (!activeReplay) return;
    const vName = POKER_VARIANTS[activeReplay.variant]?.name ?? activeReplay.variant;
    const boardTxt =
      activeReplay.communityCards.map((c) => c.id).join(' ') || '(No board)';
    const heroTxt = activeReplay.heroCards.map((c) => c.id).join(' ') || 'Spectator';
    const winTxt = activeReplay.winners
      .map(
        (w) =>
          `${w.playerName} +$${w.amountWon.toLocaleString()}${
            w.hand ? ` (${w.hand.description})` : ''
          }`
      )
      .join(' | ');
    const summary = [
      `APEX ROYALE Hand #${activeReplay.handNumber} (${vName})`,
      `Pot: $${activeReplay.totalPot.toLocaleString()}`,
      `Hero: ${heroTxt} | Board: ${boardTxt}`,
      `Result: ${winTxt || 'Completed'}`,
    ].join('\n');
    navigator.clipboard?.writeText(summary).catch(() => {});
    setCopiedHand(true);
    setTimeout(() => setCopiedHand(false), 1800);
  };

  const currentStreetMeta = REPLAY_STREETS[streetStep] ?? REPLAY_STREETS[4];
  const replayVisibleBoard = activeReplay
    ? activeReplay.communityCards.slice(0, currentStreetMeta.boardCount)
    : [];
  const replayStreetTx = activeReplay
    ? activeReplay.transactions.filter(
        (tx) =>
          tx.street === currentStreetMeta.id ||
          (currentStreetMeta.id === 'FLOP' && tx.street === 'DISCARD')
      )
    : [];

  return (
    <aside className="fixed top-[60px] right-0 bottom-0 w-[360px] max-w-[94vw] z-45 flex flex-col bg-[#080b12]/95 border-l border-white/12 shadow-[-16px_0_48px_rgba(0,0,0,0.75)] backdrop-blur-2xl">
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-white/10">
        <div className="flex gap-1">
          {(
            [
              { id: 'ledger', label: 'Ledger', icon: <ReceiptText size={12} /> },
              { id: 'replay', label: 'Replay', icon: <Film size={12} /> },
              { id: 'chat', label: 'Chat', icon: <MessageSquare size={12} /> },
              { id: 'log', label: 'Log', icon: <ScrollText size={12} /> },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                activeTab === t.id
                  ? 'bg-cyan-400/15 text-cyan-300 border border-cyan-400/35'
                  : 'text-slate-400 hover:text-white'
              }`}
              onClick={() => onTabChange(t.id)}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>
        <button
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          onClick={onClose}
          aria-label="Close drawer"
        >
          <X size={16} />
        </button>
      </div>

      {activeTab === 'ledger' ? (
        <>
          <div className="flex items-center justify-between px-3 py-2 border-b border-white/[0.07] bg-white/[0.02]">
            <span className="font-mono text-[11px] text-slate-400">
              {filteredTx.length} audited tx
            </span>
            <select
              className="bg-white/[0.06] border border-white/15 rounded-lg px-2 py-1 text-xs text-white outline-none"
              value={playerFilter}
              onChange={(e) => setPlayerFilter(e.target.value)}
            >
              <option value="ALL" className="bg-[#0b0f18]">
                All Players
              </option>
              {playerNames.map((name) => (
                <option key={name} value={name} className="bg-[#0b0f18]">
                  {name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2">
            {filteredTx.length === 0 ? (
              <div className="text-center text-xs text-slate-500 py-10">
                No transactions recorded yet.
              </div>
            ) : (
              filteredTx.map((tx) => {
                const isCredit = tx.delta > 0;
                const isDebit = tx.delta < 0;
                return (
                  <div
                    key={tx.id}
                    className={`tx-card ${
                      tx.type === 'ELIMINATED'
                        ? 'tx-card--elim'
                        : isCredit
                        ? 'tx-card--credit'
                        : 'tx-card--debit'
                    }`}
                  >
                    <div className="tx-card__top">
                      <div className="tx-card__who">
                        <span className="tx-seq">#{tx.seq}</span>
                        <span className="tx-player">{tx.playerName}</span>
                        <span className={`tx-type-badge tx-type--${tx.type.toLowerCase()}`}>
                          {TX_LABELS[tx.type]}
                        </span>
                      </div>
                      <span
                        className={`tx-delta ${
                          isCredit ? 'is-pos' : isDebit ? 'is-neg' : 'is-zero'
                        }`}
                      >
                        {isCredit
                          ? `+$${tx.delta.toLocaleString()}`
                          : isDebit
                          ? `-$${Math.abs(tx.delta).toLocaleString()}`
                          : '$0'}
                      </span>
                    </div>
                    <div className="tx-card__mid">
                      <span className="tx-note">{tx.note}</span>
                      <span className="tx-balance">
                        ${tx.balanceBefore.toLocaleString()} → ${tx.balanceAfter.toLocaleString()}
                      </span>
                    </div>
                    <div className="tx-card__meta">
                      <span>
                        {tx.handNumber > 0 ? `Hand #${tx.handNumber}` : 'Setup'} · {tx.street}
                      </span>
                      <span>
                        Pot ${tx.potAfter.toLocaleString()} · {formatTime(tx.timestamp)}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </>
      ) : activeTab === 'replay' ? (
        <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-3">
          {!activeReplay ? (
            <div className="text-center text-xs text-slate-400 py-12 px-4 flex flex-col items-center gap-2">
              <Film size={24} className="text-cyan-400/60" />
              <div className="font-semibold text-white">Hand Replay Theater</div>
              <p className="text-[11px] text-slate-500">
                Complete a hand at this table to scrub street-by-street playback, inspect board runouts, and copy shareable hand summaries.
              </p>
            </div>
          ) : (
            <>
              {/* Recorded Hand Selector */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {handHistory.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => {
                      setSelectedHandId(h.id);
                      setStreetStep(0);
                      setIsPlaying(false);
                    }}
                    className={`px-2.5 py-1 rounded-lg border font-mono text-[10.5px] font-bold whitespace-nowrap cursor-pointer transition ${
                      activeReplay.id === h.id
                        ? 'bg-cyan-400/20 border-cyan-400 text-cyan-200'
                        : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    H#{h.handNumber} · ${h.totalPot.toLocaleString()}
                  </button>
                ))}
              </div>

              {/* Mini Felt Replay Stage */}
              <div className="p-3 rounded-2xl bg-gradient-to-b from-emerald-950/60 to-[#090f18] border border-emerald-400/25 flex flex-col gap-3">
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <span className="text-cyan-300 font-bold uppercase tracking-wider">
                    HAND #{activeReplay.handNumber} · {currentStreetMeta.label}
                  </span>
                  <span className="text-amber-300 font-bold">
                    POT ${activeReplay.totalPot.toLocaleString()}
                  </span>
                </div>

                {/* Board Cards for Current Replay Street */}
                <div className="flex items-center justify-center gap-1.5 min-h-[60px]">
                  {[0, 1, 2, 3, 4].map((idx) => {
                    const card = replayVisibleBoard[idx];
                    return card ? (
                      <PlayingCard key={card.id} card={card} size="xs" />
                    ) : (
                      <div
                        key={idx}
                        className="w-[42px] h-[60px] rounded-md border border-dashed border-white/15 bg-black/25"
                      />
                    );
                  })}
                </div>

                {/* Hero Cards Snapshot */}
                {activeReplay.heroCards.length > 0 && (
                  <div className="flex items-center justify-between pt-2 border-t border-white/10">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                      Your Hand
                    </span>
                    <div className="flex items-center gap-1">
                      {activeReplay.heroCards.map((c) => (
                        <PlayingCard key={c.id} card={c} size="xs" />
                      ))}
                    </div>
                  </div>
                )}

                {/* Showdown Result Banner */}
                {currentStreetMeta.id === 'SHOWDOWN' && activeReplay.winners.length > 0 && (
                  <div className="p-2 rounded-xl bg-amber-400/15 border border-amber-400/40 text-[11px] text-amber-100 flex items-start gap-2">
                    <Trophy size={14} className="text-amber-300 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      {activeReplay.winners.map((w, i) => (
                        <div key={`${w.playerId}-${i}`} className="truncate">
                          <strong>{w.playerName}</strong> +${w.amountWon.toLocaleString()}
                          {w.hand ? ` · ${w.hand.description}` : ''}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Playback Transport Controls */}
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={streetStep === 0}
                    onClick={() => {
                      setIsPlaying(false);
                      setStreetStep((s) => Math.max(0, s - 1));
                    }}
                    className="w-7 h-7 rounded-lg bg-white/[0.06] border border-white/10 flex items-center justify-center text-slate-200 disabled:opacity-35 cursor-pointer"
                    title="Previous Street"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!isPlaying && streetStep >= REPLAY_STREETS.length - 1) {
                        setStreetStep(0);
                      }
                      setIsPlaying((p) => !p);
                    }}
                    className="h-7 px-2.5 rounded-lg bg-cyan-400/20 border border-cyan-400/50 text-cyan-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    {isPlaying ? <Pause size={12} /> : <Play size={12} />}
                    <span>{isPlaying ? 'Pause' : 'Play'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={streetStep >= REPLAY_STREETS.length - 1}
                    onClick={() => {
                      setIsPlaying(false);
                      setStreetStep((s) => Math.min(REPLAY_STREETS.length - 1, s + 1));
                    }}
                    className="w-7 h-7 rounded-lg bg-white/[0.06] border border-white/10 flex items-center justify-center text-slate-200 disabled:opacity-35 cursor-pointer"
                    title="Next Street"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      const vault = loadHandVault();
                      const match = vault.find((h) => h.id === activeReplay.id);
                      if (match) {
                        updateVaultHandMeta(activeReplay.id, { bookmarked: !match.bookmarked });
                      }
                      setCopiedHand(true);
                      setTimeout(() => setCopiedHand(false), 1200);
                    }}
                    title="Star / Bookmark this hand in your Career Hand Vault"
                    className="h-7 px-2 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-amber-200 inline-flex items-center gap-1 text-[10.5px] font-semibold cursor-pointer"
                  >
                    <Star size={11} />
                    <span>Save</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShareHand({
                        handNumber: activeReplay.handNumber,
                        roomName: 'APEX ROYALE Salon',
                        roomId: activeReplay.id.split('-')[0] || 'ROYALE',
                        variant: activeReplay.variant,
                        totalPot: activeReplay.totalPot,
                        heroCards: activeReplay.heroCards,
                        communityCards: activeReplay.communityCards,
                        winners: activeReplay.winners,
                      });
                    }}
                    title="Render 1200×630 PNG Broadcast Share Card"
                    className="h-7 px-2 rounded-lg bg-cyan-400/15 hover:bg-cyan-400/25 border border-cyan-400/40 text-cyan-200 inline-flex items-center gap-1 text-[10.5px] font-semibold cursor-pointer"
                  >
                    <ImageIcon size={11} />
                    <span>PNG</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyReplay}
                    className="h-7 px-2.5 rounded-lg bg-white/[0.05] hover:bg-white/10 border border-white/12 text-[10.5px] font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedHand ? (
                      <Check size={12} className="text-emerald-300" />
                    ) : (
                      <Copy size={12} />
                    )}
                    <span>{copiedHand ? 'Saved!' : 'Copy'}</span>
                  </button>
                </div>
              </div>

              {/* Street Pills */}
              <div className="grid grid-cols-5 gap-1">
                {REPLAY_STREETS.map((st, idx) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setStreetStep(idx);
                    }}
                    className={`py-1 rounded text-[9.5px] font-mono font-bold uppercase cursor-pointer transition ${
                      streetStep === idx
                        ? 'bg-cyan-400/25 text-cyan-200 border border-cyan-400/50'
                        : 'bg-white/[0.03] text-slate-400 border border-white/10 hover:text-white'
                    }`}
                  >
                    {st.label.slice(0, 4)}
                  </button>
                ))}
              </div>

              {/* Street Action Breakdown */}
              <div className="flex flex-col gap-1.5">
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  {currentStreetMeta.label} Actions ({replayStreetTx.length})
                </div>
                {replayStreetTx.length === 0 ? (
                  <div className="text-[11px] text-slate-500 py-3 text-center rounded-xl bg-white/[0.02] border border-white/[0.05]">
                    No chip actions on {currentStreetMeta.label}.
                  </div>
                ) : (
                  replayStreetTx.map((tx) => (
                    <div
                      key={tx.id}
                      className="px-2.5 py-2 rounded-xl bg-white/[0.03] border border-white/[0.07] flex items-center justify-between text-[11px]"
                    >
                      <div className="min-w-0">
                        <span className="font-bold text-white">{tx.playerName}</span>
                        <span className="ml-1.5 font-mono text-[9.5px] text-cyan-300">
                          {TX_LABELS[tx.type]}
                        </span>
                      </div>
                      <span
                        className={`font-mono font-bold ${
                          tx.delta > 0 ? 'text-emerald-300' : 'text-slate-300'
                        }`}
                      >
                        {tx.delta > 0
                          ? `+$${tx.delta.toLocaleString()}`
                          : tx.delta < 0
                          ? `$${Math.abs(tx.delta).toLocaleString()}`
                          : '$0'}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      ) : activeTab === 'chat' ? (
        <>
          <div className="flex-1 overflow-y-auto p-3.5 flex flex-col gap-2.5">
            {chat.length === 0 ? (
              <div className="text-center text-xs text-slate-500 py-10">
                No messages yet. Say hello to the table!
              </div>
            ) : (
              chat.map((m) => (
                <div key={m.id} className="flex items-start gap-2.5">
                  <CyberAvatar avatar={m.avatar} size="xs" className="mt-0.5" />
                  <div
                    className={`flex-1 rounded-xl px-3 py-2 border ${
                      m.isEmote
                        ? 'bg-cyan-400/10 border-cyan-400/25'
                        : 'bg-white/[0.04] border-white/[0.07]'
                    }`}
                  >
                    <span className="text-[11px] font-bold text-cyan-300">
                      {m.senderName}
                    </span>
                    <p className="text-xs text-slate-200 mt-0.5 break-words">{m.text}</p>
                  </div>
                </div>
              ))
            )}
            <div ref={bottomRef} />
          </div>

          <div className="flex flex-wrap gap-1.5 px-3 py-2 border-t border-white/[0.07]">
            {QUICK_EMOTES.map((em) => (
              <button
                key={em}
                className="text-[11px] px-2.5 py-1 rounded-full bg-white/[0.06] hover:bg-cyan-400/15 border border-white/10 hover:border-cyan-400/40 text-slate-200 transition cursor-pointer"
                onClick={() => onSendChat(em, true)}
              >
                {em}
              </button>
            ))}
          </div>

          <form
            className="flex gap-2 p-3 border-t border-white/[0.08]"
            onSubmit={handleSubmit}
          >
            <input
              type="text"
              className="flex-1 bg-white/[0.06] border border-white/15 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500 outline-none focus:border-cyan-400"
              placeholder="Message the table..."
              value={input}
              maxLength={200}
              onChange={(e) => setInput(e.target.value)}
            />
            <button
              type="submit"
              disabled={!input.trim()}
              className="px-3 rounded-xl bg-cyan-400/20 border border-cyan-400/45 text-cyan-200 hover:bg-cyan-400/30 disabled:opacity-40 cursor-pointer"
            >
              <Send size={14} />
            </button>
          </form>
        </>
      ) : (
        <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-1.5">
          {actionLog.length === 0 ? (
            <div className="text-center text-xs text-slate-500 py-10">
              Hand history will appear here.
            </div>
          ) : (
            actionLog.map((entry) => (
              <div key={entry.id} className={`log-line log-line--${entry.type}`}>
                {entry.text}
              </div>
            ))
          )}
          <div ref={bottomRef} />
        </div>
      )}
      <HandShareCardModal hand={shareHand} onClose={() => setShareHand(null)} />
    </aside>
  );
};
