import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Coins, Skull } from 'lucide-react';
import type { PlayerPublicState, TableState } from '@shared/types';

interface BankrollHUDProps {
  state: TableState;
}

export const BankrollHUD: React.FC<BankrollHUDProps> = ({ state }) => {
  const [collapsed, setCollapsed] = useState(false);

  const rankedPlayers = useMemo(() => {
    const seated = state.seats.filter((p): p is PlayerPublicState => p !== null);
    return [...seated].sort((a, b) => {
      if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
      return b.chips - a.chips;
    });
  }, [state.seats]);

  const aliveCount = rankedPlayers.filter((p) => !p.eliminated).length;

  return (
    <div className={`bankroll-hud ${collapsed ? 'is-collapsed' : ''}`}>
      <button
        className="bankroll-hud__header"
        onClick={() => setCollapsed((v) => !v)}
        title="Toggle Live Bankroll Counter"
      >
        <div className="bankroll-hud__title">
          <Coins size={14} className="gold-icon" />
          <span>LIVE BANKROLLS</span>
          <span className="bankroll-alive-badge">
            {aliveCount}/{rankedPlayers.length}
          </span>
        </div>
        {collapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
      </button>

      {!collapsed && (
        <div className="bankroll-hud__body">
          <div className="bankroll-totals-row">
            <div className="bankroll-metric">
              <span className="bankroll-metric-label">IN PLAY</span>
              <span className="bankroll-metric-val">
                ${state.totalChipsInPlay.toLocaleString()}
              </span>
            </div>
            <div className="bankroll-metric">
              <span className="bankroll-metric-label">LIVE POT</span>
              <span className="bankroll-metric-val bankroll-metric-val--pot">
                ${state.totalPot.toLocaleString()}
              </span>
            </div>
          </div>

          <div className="bankroll-list">
            {rankedPlayers.length === 0 ? (
              <div className="bankroll-empty">No players seated yet</div>
            ) : (
              rankedPlayers.map((p, idx) => {
                const net = p.chips - p.startingChips;
                const isYou = p.id === state.yourPlayerId;
                return (
                  <div
                    key={p.id}
                    className={`bankroll-row ${p.eliminated ? 'is-eliminated' : ''} ${
                      isYou ? 'is-you' : ''
                    }`}
                  >
                    <span className="bankroll-rank">
                      {p.eliminated ? <Skull size={11} /> : `#${idx + 1}`}
                    </span>
                    <span className="bankroll-avatar">{p.avatar}</span>
                    <div className="bankroll-name-col">
                      <span className="bankroll-name">
                        {p.name}
                        {isYou ? ' (You)' : ''}
                      </span>
                      <span
                        className={`bankroll-net ${
                          net > 0 ? 'is-pos' : net < 0 ? 'is-neg' : ''
                        }`}
                      >
                        {p.eliminated
                          ? 'ELIMINATED'
                          : net === 0
                          ? 'Even'
                          : `${net > 0 ? '+' : '-'}$${Math.abs(net).toLocaleString()}`}
                      </span>
                    </div>
                    <span
                      className={`bankroll-chips ${p.chips === 0 ? 'is-zero' : ''}`}
                    >
                      ${p.chips.toLocaleString()}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
