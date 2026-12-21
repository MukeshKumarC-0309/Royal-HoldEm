import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Coins, Skull, TrendingUp } from 'lucide-react';
import type { PlayerPublicState, TableState } from '@shared/types';
import { CyberAvatar } from './CyberAvatar';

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

  // Build Hero's live session bankroll curve from audited transactions
  const sparkline = useMemo(() => {
    const hero = state.yourSeatIndex >= 0 ? state.seats[state.yourSeatIndex] : null;
    if (!hero) return null;

    const myTx = state.transactions.filter((t) => t.playerId === hero.id);
    const points: number[] = [hero.startingChips];
    for (const tx of myTx) {
      if (tx.type !== 'BUY_IN') {
        points.push(tx.balanceAfter);
      }
    }
    if (points.length === 1) {
      points.push(hero.chips);
    }
    const recent = points.slice(-24);
    const minVal = Math.min(...recent, hero.startingChips);
    const maxVal = Math.max(...recent, hero.startingChips);
    const range = Math.max(100, maxVal - minVal);
    const w = 180;
    const h = 38;
    const padY = 4;

    const coords = recent.map((val, idx) => {
      const x = recent.length === 1 ? w : (idx / (recent.length - 1)) * w;
      const y = h - padY - ((val - minVal) / range) * (h - padY * 2);
      return { x, y };
    });

    const linePath = coords
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
      .join(' ');
    const areaPath = `${linePath} L ${w} ${h} L 0 ${h} Z`;
    const baseY =
      h - padY - ((hero.startingChips - minVal) / range) * (h - padY * 2);
    const net = hero.chips - hero.startingChips;
    const peak = Math.max(...recent);

    return { linePath, areaPath, baseY, net, peak, w, h, last: coords[coords.length - 1] };
  }, [state.seats, state.yourSeatIndex, state.transactions]);

  return (
    <div className="w-full rounded-2xl bg-[#0a0e17]/86 border border-white/12 shadow-[0_16px_40px_rgba(0,0,0,0.65)] backdrop-blur-2xl overflow-hidden max-h-[76vh] flex flex-col">
      <button
        className="w-full flex items-center justify-between px-3 py-2.5 bg-white/[0.04] border-b border-white/[0.08] text-[10.5px] font-mono font-bold tracking-[0.14em] text-cyan-300 cursor-pointer"
        onClick={() => setCollapsed((v) => !v)}
        title="Toggle Live Bankroll Counter"
      >
        <div className="flex items-center gap-2">
          <Coins size={13} className="text-cyan-300" />
          <span>BANKROLLS</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-emerald-400/15 text-emerald-300">
            {aliveCount}/{rankedPlayers.length}
          </span>
        </div>
        {collapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
      </button>

      {!collapsed && (
        <div className="p-2.5 flex flex-col gap-2 overflow-y-auto">
          <div className="grid grid-cols-2 gap-1.5">
            <div className="p-2 rounded-xl bg-white/[0.04] border border-white/[0.06]">
              <div className="text-[9px] font-mono tracking-wider text-slate-400">IN PLAY</div>
              <div className="font-mono text-xs font-bold text-white mt-0.5 whitespace-nowrap">
                {rankedPlayers.some((p) => p.unlimitedBankroll)
                  ? '∞ VIP'
                  : `$${state.totalChipsInPlay.toLocaleString()}`}
              </div>
            </div>
            <div className="p-2 rounded-xl bg-white/[0.04] border border-white/[0.06] min-w-0">
              <div className="text-[9px] font-mono tracking-wider text-slate-400">LIVE POT</div>
              <div className="font-mono text-xs font-bold text-cyan-300 mt-0.5 truncate">
                {state.totalPot >= 1_000_000
                  ? `$${(state.totalPot / 1_000_000).toFixed(1)}M`
                  : state.totalPot >= 100_000
                  ? `$${Math.round(state.totalPot / 1_000)}K`
                  : `$${state.totalPot.toLocaleString()}`}
              </div>
            </div>
          </div>

          {/* Live Session Profit Sparkline */}
          {sparkline && (
            <div className="p-2 rounded-xl bg-white/[0.03] border border-white/[0.08]">
              <div className="flex items-center justify-between text-[9px] font-mono mb-1">
                <span className="inline-flex items-center gap-1 text-slate-400 tracking-wider">
                  <TrendingUp size={10} className="text-cyan-300" />
                  SESSION
                </span>
                <span
                  className={`font-bold ${
                    sparkline.net > 0
                      ? 'text-emerald-300'
                      : sparkline.net < 0
                      ? 'text-rose-300'
                      : 'text-slate-300'
                  }`}
                >
                  {sparkline.net >= 0 ? '+' : '-'}${Math.abs(sparkline.net).toLocaleString()}
                </span>
              </div>
              <svg
                viewBox={`0 0 ${sparkline.w} ${sparkline.h}`}
                className="w-full h-[30px] overflow-visible"
              >
                <defs>
                  <linearGradient id="sparkFillPos" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#34d399" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#34d399" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id="sparkFillNeg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fb7185" stopOpacity="0.32" />
                    <stop offset="100%" stopColor="#fb7185" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <line
                  x1={0}
                  y1={sparkline.baseY}
                  x2={sparkline.w}
                  y2={sparkline.baseY}
                  stroke="rgba(148,163,184,0.28)"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                <path
                  d={sparkline.areaPath}
                  fill={sparkline.net >= 0 ? 'url(#sparkFillPos)' : 'url(#sparkFillNeg)'}
                />
                <path
                  d={sparkline.linePath}
                  fill="none"
                  stroke={sparkline.net >= 0 ? '#34d399' : '#fb7185'}
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {sparkline.last && (
                  <circle
                    cx={sparkline.last.x}
                    cy={sparkline.last.y}
                    r="2.6"
                    fill={sparkline.net >= 0 ? '#6ee7b7' : '#fda4af'}
                  />
                )}
              </svg>
              <div className="flex justify-between text-[8.5px] font-mono text-slate-500 mt-0.5">
                <span>Start</span>
                <span>
                  Peak{' '}
                  {state.yourSeatIndex >= 0 && state.seats[state.yourSeatIndex]?.unlimitedBankroll
                    ? '∞'
                    : `$${sparkline.peak.toLocaleString()}`}
                </span>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-1">
            {rankedPlayers.length === 0 ? (
              <div className="text-xs text-center text-slate-500 py-2">No players seated</div>
            ) : (
              rankedPlayers.map((p, idx) => {
                const net = p.chips - p.startingChips;
                const isYou = p.id === state.yourPlayerId;
                return (
                  <div
                    key={p.id}
                    className={`flex items-center gap-1.5 px-2 py-1 rounded-xl border ${
                      p.eliminated
                        ? 'opacity-45 bg-rose-500/10 border-rose-500/20'
                        : isYou
                        ? 'bg-cyan-400/10 border-cyan-400/30'
                        : 'bg-white/[0.025] border-transparent'
                    }`}
                  >
                    <span className="font-mono text-[10px] w-4 text-slate-400 flex justify-center">
                      {p.eliminated ? <Skull size={11} className="text-rose-400" /> : `#${idx + 1}`}
                    </span>
                    <CyberAvatar avatar={p.avatar} size="xs" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1 min-w-0">
                        <span className="text-[10.5px] font-semibold text-white truncate">
                          {p.name}
                        </span>
                        {isYou && (
                          <span className="px-1 rounded bg-cyan-400/20 text-cyan-200 font-mono text-[8px] font-black shrink-0">
                            YOU
                          </span>
                        )}
                      </div>
                      <div
                        className={`font-mono text-[9px] truncate ${
                          p.eliminated
                            ? 'text-rose-400'
                            : p.unlimitedBankroll
                            ? 'text-amber-300'
                            : net > 0
                            ? 'text-emerald-300'
                            : net < 0
                            ? 'text-rose-300'
                            : 'text-slate-500'
                        }`}
                      >
                        {p.eliminated
                          ? 'ELIMINATED'
                          : p.unlimitedBankroll
                          ? '∞ Vault'
                          : net === 0
                          ? 'Even'
                          : `${net > 0 ? '+' : '-'}${
                              Math.abs(net) >= 100_000
                                ? `$${Math.round(Math.abs(net) / 1000)}K`
                                : `$${Math.abs(net).toLocaleString()}`
                            }`}
                      </div>
                    </div>
                    <span
                      className={`font-mono text-[11px] font-bold shrink-0 ${
                        p.unlimitedBankroll
                          ? 'text-amber-300'
                          : p.chips === 0
                          ? 'text-rose-400'
                          : 'text-cyan-200'
                      }`}
                    >
                      {p.unlimitedBankroll
                        ? '∞'
                        : p.chips >= 100_000
                        ? `$${Math.round(p.chips / 1000)}K`
                        : `$${p.chips.toLocaleString()}`}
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
