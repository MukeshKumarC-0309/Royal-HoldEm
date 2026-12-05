import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MessageSquare, ReceiptText, ScrollText, Send, X } from 'lucide-react';
import type {
  ActionLogEntry,
  ChatMessage,
  TransactionRecord,
} from '@shared/types';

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
  '👏 Nice hand!',
  '🔥 Bold play',
  '😎 Good luck',
  '🤝 GG',
  '🍀 Lucky river!',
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
    return [...list].reverse(); // Newest first for ledger readability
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
    <aside className="table-drawer">
      <div className="drawer-header">
        <div className="drawer-tabs">
          <button
            className={`drawer-tab ${activeTab === 'ledger' ? 'is-active' : ''}`}
            onClick={() => onTabChange('ledger')}
          >
            <ReceiptText size={14} />
            <span>Ledger</span>
          </button>
          <button
            className={`drawer-tab ${activeTab === 'chat' ? 'is-active' : ''}`}
            onClick={() => onTabChange('chat')}
          >
            <MessageSquare size={14} />
            <span>Chat</span>
          </button>
          <button
            className={`drawer-tab ${activeTab === 'log' ? 'is-active' : ''}`}
            onClick={() => onTabChange('log')}
          >
            <ScrollText size={14} />
            <span>Log</span>
          </button>
        </div>
        <button className="drawer-close" onClick={onClose} aria-label="Close drawer">
          <X size={16} />
        </button>
      </div>

      {activeTab === 'ledger' ? (
        <>
          <div className="ledger-toolbar">
            <span className="ledger-count">
              {filteredTx.length} audited tx
            </span>
            <select
              className="ledger-filter"
              value={playerFilter}
              onChange={(e) => setPlayerFilter(e.target.value)}
            >
              <option value="ALL">All Players</option>
              {playerNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          <div className="drawer-body drawer-body--ledger">
            {filteredTx.length === 0 ? (
              <div className="drawer-empty">
                No transactions recorded yet. Every blind, bet, pot win, and elimination is
                logged here.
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
                        ${tx.balanceBefore.toLocaleString()} → $
                        {tx.balanceAfter.toLocaleString()}
                      </span>
                    </div>
                    <div className="tx-card__meta">
                      <span>
                        {tx.handNumber > 0 ? `Hand #${tx.handNumber}` : 'Setup'} •{' '}
                        {tx.street}
                      </span>
                      <span>
                        Pot ${tx.potAfter.toLocaleString()} • {formatTime(tx.timestamp)}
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
          <div className="drawer-body">
            {chat.length === 0 ? (
              <div className="drawer-empty">
                No messages yet. Say hello to the table!
              </div>
            ) : (
              chat.map((m) => (
                <div
                  key={m.id}
                  className={`chat-msg ${m.isEmote ? 'chat-msg--emote' : ''}`}
                >
                  <span className="chat-avatar">{m.avatar}</span>
                  <div className="chat-content">
                    <span className="chat-sender">{m.senderName}</span>
                    <p className="chat-text">{m.text}</p>
                  </div>
                </div>
              ))
            )}
            <div ref={bottomRef} />
          </div>

          <div className="quick-emotes">
            {QUICK_EMOTES.map((em) => (
              <button
                key={em}
                className="emote-pill"
                onClick={() => onSendChat(em, true)}
              >
                {em}
              </button>
            ))}
          </div>

          <form className="chat-form" onSubmit={handleSubmit}>
            <input
              type="text"
              className="chat-input"
              placeholder="Message the table..."
              value={input}
              maxLength={200}
              onChange={(e) => setInput(e.target.value)}
            />
            <button type="submit" className="chat-send-btn" disabled={!input.trim()}>
              <Send size={15} />
            </button>
          </form>
        </>
      ) : (
        <div className="drawer-body drawer-body--log">
          {actionLog.length === 0 ? (
            <div className="drawer-empty">Hand history will appear here.</div>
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
