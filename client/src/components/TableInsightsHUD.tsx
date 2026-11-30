import React, { useMemo, useState } from 'react';
import { BarChart3, ChevronDown, ChevronUp, Palette, Trophy } from 'lucide-react';
import type { TableState } from '@shared/types';
import type { FeltTheme } from './LoungeExplorer';

interface TableInsightsHUDProps {
  state: TableState;
  feltTheme: FeltTheme;
  onFeltThemeChange: (t: FeltTheme) => void;
}

const FELT_SWATCHES: { id: FeltTheme; color: string; label: string }[] = [
  { id: 'emerald', color: '#11583a', label: 'Emerald' },
  { id: 'sapphire', color: '#133e6e', label: 'Sapphire' },
  { id: 'crimson', color: '#6b1526', label: 'Burgundy' },
  { id: 'obsidian', color: '#1e2430', label: 'Obsidian' },
];

export const TableInsightsHUD: React.FC<TableInsightsHUDProps> = ({
  state,
  feltTheme,
  onFeltThemeChange,
}) => {
  const [collapsed, setCollapsed] = useState(false);

  const hero = state.yourSeatIndex >= 0 ? state.seats[state.yourSeatIndex] : null;
  const toCall = hero ? Math.max(0, state.currentBet - hero.currentBet) : 0;
  const potOddsPct =
    toCall > 0 ? Math.round((toCall / (state.totalPot + toCall)) * 100) : 0;

  const biggestPotWon = useMemo(() => {
    let max = 0;
    for (const tx of state.transactions) {
      if ((tx.type === 'POT_WIN' || tx.type === 'SIDE_POT_WIN') && tx.delta > max) {
        max = tx.delta;
      }
    }
    return max;
  }, [state.transactions]);

  const eliminatedCount = state.seats.filter((s) => s?.eliminated).length;

  return (
    <div className={`insights-hud ${collapsed ? 'is-collapsed' : ''}`}>
      <button
        className="bankroll-hud__header"
        onClick={() => setCollapsed((v) => !v)}
        title="Toggle Table Insights & Felt Theme"
      >
        <div className="bankroll-hud__title">
          <BarChart3 size={14} className="gold-icon" />
          <span>TABLE INTEL</span>
        </div>
        {collapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
      </button>

      {!collapsed && (
        <div className="insights-hud__body">
          {/* Live Pot Odds when facing a bet */}
          {hero && !hero.folded && !hero.eliminated && toCall > 0 ? (
            <div className="odds-callout">
              <div className="odds-callout__top">
                <span className="odds-label">POT ODDS</span>
                <span className="odds-pct">{potOddsPct}%</span>
              </div>
              <div className="odds-detail">
                Call ${toCall.toLocaleString()} to win $
                {(state.totalPot + toCall).toLocaleString()}
              </div>
            </div>
          ) : (
            <div className="odds-callout odds-callout--idle">
              <span className="odds-label">CURRENT STREET</span>
              <span className="odds-street">{state.phase}</span>
            </div>
          )}

          {/* Session Metrics */}
          <div className="bankroll-totals-row">
            <div className="bankroll-metric">
              <span className="bankroll-metric-label">BIGGEST POT</span>
              <span className="bankroll-metric-val">
                <Trophy size={10} className="gold-icon" style={{ marginRight: 4 }} />$
                {biggestPotWon.toLocaleString()}
              </span>
            </div>
            <div className="bankroll-metric">
              <span className="bankroll-metric-label">ELIMINATED</span>
              <span className="bankroll-metric-val">{eliminatedCount}</span>
            </div>
          </div>

          {/* Live Felt Color Switcher */}
          <div className="live-theme-row">
            <span className="live-theme-label">
              <Palette size={11} className="gold-icon" />
              <span>FELT</span>
            </span>
            <div className="live-theme-dots">
              {FELT_SWATCHES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  title={`${s.label} Baize Felt`}
                  className={`live-theme-dot ${feltTheme === s.id ? 'is-active' : ''}`}
                  style={{ background: s.color }}
                  onClick={() => onFeltThemeChange(s.id)}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
