import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MessageSquare, ReceiptText, ScrollText, Send, X } from 'lucide-react';
import type {
  ActionLogEntry,
  ChatMessage,
  TransactionRecord,
} from '@shared/types';
import { CyberAvatar } from './CyberAvatar';

export type DrawerTab = 'ledger' | 'chat' | 'log';

interface TableDrawerProps {
  open: boolean;
  activeTab: DrawerTab;
  onTabChange: (tab: DrawerTab) => void;
  onClose: () => void;
  chat: ChatMessage[];
  actionLog: ActionLogEntry[];
  transactions: TransactionRecord[];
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
  CALL: 'CALL',
  BET: 'BET',
  RAISE: 'RAISE',
  ALL_IN: 'ALL-IN',
  POT_WIN: 'POT WIN',
  SIDE_POT_WIN: 'SIDE POT',
  BOUNTY_WIN: 'BOUNTY',
  REBUY: 'REBUY',
  UNCALLED_RETURN: 'RETURN',
  ELIMINATED: 'BUSTED',
};

export const TableDrawer: React.FC<TableDrawerProps> = ({
  open,
  activeTab,
  onTabChange,
  onClose,
  chat,
  actionLog,
  transactions,
  onSendChat,
}) => {
  const [input, setInput] = useState('');
  const [playerFilter, setPlayerFilter] = useState<string>('ALL');
  const bottomRef = useRef<HTMLDivElement>(null);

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
    if (open && activeTab !== 'ledger') {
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

  return (
    <aside className="fixed top-[60px] right-0 bottom-0 w-[340px] max-w-[92vw] z-45 flex flex-col bg-[#080b12]/94 border-l border-white/12 shadow-[-16px_0_48px_rgba(0,0,0,0.75)] backdrop-blur-2xl">
      <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-white/10">
        <div className="flex gap-1.5">
          <button
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              activeTab === 'ledger'
                ? 'bg-cyan-400/15 text-cyan-300 border border-cyan-400/35'
                : 'text-slate-400 hover:text-white'
            }`}
            onClick={() => onTabChange('ledger')}
          >
            <ReceiptText size={13} />
            <span>Ledger</span>
          </button>
          <button
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              activeTab === 'chat'
                ? 'bg-cyan-400/15 text-cyan-300 border border-cyan-400/35'
                : 'text-slate-400 hover:text-white'
            }`}
            onClick={() => onTabChange('chat')}
          >
            <MessageSquare size={13} />
            <span>Chat</span>
          </button>
          <button
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              activeTab === 'log'
                ? 'bg-cyan-400/15 text-cyan-300 border border-cyan-400/35'
                : 'text-slate-400 hover:text-white'
            }`}
            onClick={() => onTabChange('log')}
          >
            <ScrollText size={13} />
            <span>Log</span>
          </button>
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
    </aside>
  );
};
