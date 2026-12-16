import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Coins, Skull } from 'lucide-react';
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

  return (
    <div className="w-full rounded-2xl bg-[#0a0e17]/84 border border-white/12 shadow-[0_16px_40px_rgba(0,0,0,0.65)] backdrop-blur-2xl overflow-hidden max-h-[58vh] flex flex-col">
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
        <div className="p-2.5 flex flex-col gap-2">
          <div className="grid grid-cols-2 gap-1.5">
            <div className="p-2 rounded-xl bg-white/[0.04] border border-white/[0.06]">
              <div className="text-[9px] font-mono tracking-wider text-slate-400">IN PLAY</div>
              <div className="font-mono text-xs font-bold text-white mt-0.5">
                ${state.totalChipsInPlay.toLocaleString()}
              </div>
            </div>
            <div className="p-2 rounded-xl bg-white/[0.04] border border-white/[0.06]">
              <div className="text-[9px] font-mono tracking-wider text-slate-400">LIVE POT</div>
              <div className="font-mono text-xs font-bold text-cyan-300 mt-0.5">
                ${state.totalPot.toLocaleString()}
              </div>
            </div>
          </div>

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
                    className={`flex items-center gap-2 px-2 py-1.5 rounded-xl border ${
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
                      <div className="text-[11px] font-semibold text-white truncate">
                        {p.name}
                        {isYou ? ' (You)' : ''}
                      </div>
                      <div
                        className={`font-mono text-[9.5px] ${
                          p.eliminated
                            ? 'text-rose-400'
                            : net > 0
                            ? 'text-emerald-300'
                            : net < 0
                            ? 'text-rose-300'
                            : 'text-slate-500'
                        }`}
                      >
                        {p.eliminated
                          ? 'ELIMINATED'
                          : net === 0
                          ? 'Even'
                          : `${net > 0 ? '+' : '-'}$${Math.abs(net).toLocaleString()}`}
                      </div>
                    </div>
                    <span
                      className={`font-mono text-xs font-bold ${
                        p.chips === 0 ? 'text-rose-400' : 'text-cyan-200'
                      }`}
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
