import React, { useMemo, useState } from 'react';
import { BarChart3, ChevronDown, ChevronUp, Palette, Sparkles, Trophy } from 'lucide-react';
import type { Card, Suit, TableState } from '@shared/types';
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

function detectLiveDraw(hole: Card[], board: Card[]): string | null {
  if (board.length < 3 || board.length >= 5) return null;
  const known = [...hole, ...board];
  const suitMap = new Map<Suit, number>();
  for (const c of known) {
    suitMap.set(c.suit, (suitMap.get(c.suit) || 0) + 1);
  }
  const hasFlushDraw = Array.from(suitMap.values()).some((n) => n === 4);

  const uniqueRanks = Array.from(new Set(known.map((c) => c.rank))).sort((a, b) => a - b);
  let maxSeq = 1;
  let seq = 1;
  for (let i = 1; i < uniqueRanks.length; i++) {
    if (uniqueRanks[i] === uniqueRanks[i - 1] + 1) {
      seq++;
      maxSeq = Math.max(maxSeq, seq);
    } else {
      seq = 1;
    }
  }

  if (hasFlushDraw && maxSeq >= 4) return 'Combo Draw (~15 outs)';
  if (hasFlushDraw) return 'Flush Draw (9 outs)';
  if (maxSeq >= 4) return 'Open-Ended Straight (8 outs)';
  return null;
}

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

  const spr =
    hero && state.totalPot > 0
      ? (hero.chips / state.totalPot).toFixed(1)
      : '—';

  const liveDraw = useMemo(() => {
    if (!hero || hero.folded || hero.eliminated) return null;
    const validHole = hero.holeCards.filter((c): c is Card => c !== null);
    if (validHole.length < 2) return null;
    return detectLiveDraw(validHole, state.communityCards);
  }, [hero, state.communityCards]);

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
    <div className="w-full rounded-2xl bg-[#0a0e17]/84 border border-white/12 shadow-[0_16px_40px_rgba(0,0,0,0.65)] backdrop-blur-2xl overflow-hidden max-h-[58vh] overflow-y-auto">
      <button
        className="w-full flex items-center justify-between px-3 py-2.5 bg-white/[0.04] border-b border-white/[0.08] text-[10.5px] font-mono font-bold tracking-[0.14em] text-cyan-300 cursor-pointer"
        onClick={() => setCollapsed((v) => !v)}
        title="Toggle Telemetry Advisor"
      >
        <div className="flex items-center gap-2">
          <BarChart3 size={13} className="text-cyan-300" />
          <span>ADVISOR</span>
        </div>
        {collapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
      </button>

      {!collapsed && (
        <div className="p-2.5 flex flex-col gap-2">
          {hero && !hero.folded && !hero.eliminated && toCall > 0 ? (
            <div className="p-2.5 rounded-xl bg-cyan-400/10 border border-cyan-400/35">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[9.5px] font-bold tracking-wider text-cyan-300">
                  POT ODDS
                </span>
                <span className="font-mono text-sm font-extrabold text-cyan-200">
                  {potOddsPct}%
                </span>
              </div>
              <div className="text-[11px] text-slate-200 mt-0.5">
                Call ${toCall.toLocaleString()} for ${(state.totalPot + toCall).toLocaleString()}
              </div>
            </div>
          ) : (
            <div className="px-2.5 py-2 rounded-xl bg-white/[0.04] border border-white/[0.06] flex items-center justify-between">
              <span className="font-mono text-[9.5px] font-bold tracking-wider text-slate-400">
                SPR / STREET
              </span>
              <span className="font-mono text-xs font-bold text-cyan-300">
                {spr}× · {state.phase}
              </span>
            </div>
          )}

          {liveDraw && (
            <div className="px-2.5 py-1.5 rounded-xl bg-indigo-500/15 border border-indigo-400/35 flex items-center gap-1.5 text-[11px] font-semibold text-indigo-200">
              <Sparkles size={12} className="text-indigo-300 shrink-0" />
              <span className="truncate">{liveDraw}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-1.5">
            <div className="p-2 rounded-xl bg-white/[0.04] border border-white/[0.06]">
              <div className="text-[9px] font-mono tracking-wider text-slate-400">MAX POT</div>
              <div className="font-mono text-xs font-bold text-white mt-0.5 flex items-center gap-1">
                <Trophy size={10} className="text-amber-300" />
                ${biggestPotWon.toLocaleString()}
              </div>
            </div>
            <div className="p-2 rounded-xl bg-white/[0.04] border border-white/[0.06]">
              <div className="text-[9px] font-mono tracking-wider text-slate-400">BUSTED</div>
              <div className="font-mono text-xs font-bold text-white mt-0.5">
                {eliminatedCount}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1.5 border-t border-white/[0.08]">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider text-slate-400">
              <Palette size={11} className="text-cyan-300" />
              <span>FELT</span>
            </span>
            <div className="flex gap-1.5">
              {FELT_SWATCHES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  title={`${s.label} Felt`}
                  className={`w-4 h-4 rounded-full border transition cursor-pointer ${
                    feltTheme === s.id
                      ? 'border-cyan-300 scale-115 shadow-[0_0_8px_rgba(34,211,238,0.65)]'
                      : 'border-white/35 hover:scale-110'
                  }`}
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
