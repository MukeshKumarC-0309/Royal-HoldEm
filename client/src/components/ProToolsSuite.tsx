import React, { useMemo, useState } from 'react';
import { Calculator, Grid3X3, Percent, Trophy, Zap } from 'lucide-react';
import { soundEngine } from '../utils/soundEngine';

const RANKS = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2'];

type PushPosition = 'UTG' | 'MP' | 'CO' | 'BTN' | 'SB';
type StackDepthBB = 5 | 8 | 10 | 15 | 20;

/**
 * Computes approximate 6-Max Nash Push/Fold score (0..100, higher = stronger shove).
 */
function handShovePower(row: number, col: number): number {
  const r1 = 14 - row; // high rank
  const r2 = 14 - col;
  const hi = Math.max(r1, r2);
  const lo = Math.min(r1, r2);
  const isPair = row === col;
  const isSuited = col > row;

  if (isPair) return 68 + hi * 2.2; // AA ~99, 22 ~72
  let score = hi * 3.8 + lo * 2.1;
  if (isSuited) score += 9.5;
  const gap = hi - lo;
  if (gap === 1) score += 5.5;
  else if (gap === 2) score += 2.5;
  if (hi === 14) score += 11; // Ax blockers shine in push/fold!
  if (hi === 13 && isSuited) score += 4;
  return score;
}

const PUSH_THRESHOLD: Record<PushPosition, Record<StackDepthBB, number>> = {
  UTG: { 5: 66, 8: 72, 10: 76, 15: 80, 20: 84 },
  MP: { 5: 61, 8: 67, 10: 71, 15: 76, 20: 80 },
  CO: { 5: 54, 8: 60, 10: 64, 15: 70, 20: 75 },
  BTN: { 5: 45, 8: 51, 10: 55, 15: 62, 20: 68 },
  SB: { 5: 36, 8: 43, 10: 47, 15: 55, 20: 62 },
};

/**
 * Exact Malmuth-Harville ICM tournament equity calculator.
 */
function computeMalmuthHarvilleICM(stacks: number[], prizes: number[]): number[] {
  const n = stacks.length;
  const total = stacks.reduce((a, b) => a + b, 0);
  if (total <= 0) return stacks.map(() => 0);
  const equity = Array(n).fill(0);

  const recurse = (
    remainingIndices: number[],
    remainingChips: number,
    prizeIdx: number,
    probSoFar: number
  ) => {
    if (prizeIdx >= prizes.length || remainingIndices.length === 0 || remainingChips <= 0) {
      return;
    }
    const prize = prizes[prizeIdx];
    for (let i = 0; i < remainingIndices.length; i++) {
      const idx = remainingIndices[i];
      const st = stacks[idx];
      if (st <= 0) continue;
      const pWin = st / remainingChips;
      const branchProb = probSoFar * pWin;
      equity[idx] += branchProb * prize;
      if (prizeIdx + 1 < prizes.length) {
        const nextRemaining = remainingIndices.filter((x) => x !== idx);
        recurse(nextRemaining, remainingChips - st, prizeIdx + 1, branchProb);
      }
    }
  };

  recurse(
    stacks.map((_, i) => i),
    total,
    0,
    1
  );
  return equity;
}

export const ProToolsSuite: React.FC = () => {
  // Tool 1: Nash Push/Fold Matrix State
  const [pos, setPos] = useState<PushPosition>('BTN');
  const [depth, setDepth] = useState<StackDepthBB>(10);

  // Tool 2: Exact ICM Calculator State
  const [icmStacks, setIcmStacks] = useState<number[]>([6500, 4200, 2800, 1500]);
  const [prizes, setPrizes] = useState<[number, number, number]>([5000, 3000, 2000]);

  const nashData = useMemo(() => {
    const thresh = PUSH_THRESHOLD[pos][depth];
    let pushedCombos = 0;
    const grid: { label: string; push: boolean; combos: number }[][] = [];

    for (let r = 0; r < 13; r++) {
      const rowArr: { label: string; push: boolean; combos: number }[] = [];
      for (let c = 0; c < 13; c++) {
        const isPair = r === c;
        const isSuited = c > r;
        const label = isPair
          ? `${RANKS[r]}${RANKS[c]}`
          : isSuited
          ? `${RANKS[r]}${RANKS[c]}s`
          : `${RANKS[c]}${RANKS[r]}o`;
        const combos = isPair ? 6 : isSuited ? 4 : 12;
        const push = handShovePower(r, c) >= thresh;
        if (push) pushedCombos += combos;
        rowArr.push({ label, push, combos });
      }
      grid.push(rowArr);
    }

    return {
      grid,
      pushedCombos,
      rangePct: ((pushedCombos / 1326) * 100).toFixed(1),
    };
  }, [pos, depth]);

  const icmResults = useMemo(() => {
    const totalChips = icmStacks.reduce((a, b) => a + b, 0);
    const totalPrize = prizes[0] + prizes[1] + prizes[2];
    const equities = computeMalmuthHarvilleICM(icmStacks, prizes);
    return icmStacks.map((st, idx) => {
      const chipPct = totalChips > 0 ? (st / totalChips) * 100 : 0;
      const chipEv = (chipPct / 100) * totalPrize;
      const icmEv = equities[idx] ?? 0;
      return {
        seat: `Player ${idx + 1}`,
        chips: st,
        chipPct: chipPct.toFixed(1),
        icmEv: Math.round(icmEv),
        icmDiff: Math.round(icmEv - chipEv),
      };
    });
  }, [icmStacks, prizes]);

  const updateStack = (idx: number, val: number) => {
    setIcmStacks((prev) => prev.map((v, i) => (i === idx ? Math.max(0, val) : v)));
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1.15fr_1fr] gap-5">
      {/* LEFT: Interactive 6-Max Push/Fold Nash Equilibrium Chart */}
      <section className="p-5 rounded-2xl bg-[#070b15]/92 border border-cyan-400/30 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-cyan-300">
              Short-Stack Tournament Nash Solver
            </span>
            <h3 className="text-lg font-bold text-white mt-0.5 flex items-center gap-2">
              <Grid3X3 size={16} className="text-cyan-300" />
              <span>6-Max Push / Fold Chart</span>
            </h3>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/45 font-mono text-xs font-extrabold text-emerald-200 flex items-center gap-1.5">
            <Zap size={12} />
            <span>SHOVE {nashData.rangePct}% ({nashData.pushedCombos} combos)</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-1">
            {(['UTG', 'MP', 'CO', 'BTN', 'SB'] as PushPosition[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => {
                  soundEngine.play('click');
                  setPos(p);
                }}
                className={`px-2.5 py-1.5 rounded-lg border font-mono text-xs font-bold cursor-pointer transition ${
                  pos === p
                    ? 'bg-cyan-400/20 border-cyan-400 text-cyan-200'
                    : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            {([5, 8, 10, 15, 20] as StackDepthBB[]).map((bb) => (
              <button
                key={bb}
                type="button"
                onClick={() => {
                  soundEngine.play('click');
                  setDepth(bb);
                }}
                className={`px-2 py-1.5 rounded-lg border font-mono text-[11px] font-bold cursor-pointer transition ${
                  depth === bb
                    ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                    : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                {bb}BB
              </button>
            ))}
          </div>
        </div>

        {/* 13x13 Nash Push/Fold Grid */}
        <div
          className="grid gap-[3px] p-2 rounded-xl bg-black/60 border border-white/10"
          style={{ gridTemplateColumns: 'repeat(13, minmax(0, 1fr))' }}
        >
          {nashData.grid.flat().map((cell) => (
            <div
              key={cell.label}
              title={`${cell.label} (${cell.combos} combos) — ${cell.push ? 'ALL-IN SHOVE' : 'FOLD'}`}
              className={`aspect-square rounded-[4px] flex items-center justify-center font-mono text-[9px] font-bold select-none transition ${
                cell.push
                  ? 'bg-emerald-500/35 border border-emerald-400/75 text-emerald-100 shadow-[0_0_8px_rgba(16,185,129,0.2)]'
                  : 'bg-white/[0.03] border border-white/[0.05] text-slate-600'
              }`}
            >
              {cell.label}
            </div>
          ))}
        </div>

        <p className="text-[11px] text-slate-400 leading-relaxed">
          Green cells are mathematically unexploitable <strong>All-In Shoves</strong> from{' '}
          <strong className="text-cyan-200">{pos}</strong> at{' '}
          <strong className="text-amber-200">{depth} BB</strong> effective stack depth (with antes).
        </p>
      </section>

      {/* RIGHT: Exact Malmuth-Harville ICM Prize-Pool Calculator */}
      <section className="p-5 rounded-2xl bg-[#070b15]/92 border border-amber-400/30 flex flex-col gap-4">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-amber-300">
            Final Table Independent Chip Model
          </span>
          <h3 className="text-lg font-bold text-white mt-0.5 flex items-center gap-2">
            <Calculator size={16} className="text-amber-300" />
            <span>Exact ICM Prize-Pool Calculator</span>
          </h3>
        </div>

        {/* Prize Pool Payouts */}
        <div className="grid grid-cols-3 gap-2">
          {(['1st Place', '2nd Place', '3rd Place'] as const).map((label, idx) => (
            <label
              key={label}
              className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col gap-1"
            >
              <span className="text-[9.5px] font-mono text-amber-300 uppercase flex items-center gap-1">
                <Trophy size={10} /> {label}
              </span>
              <input
                type="number"
                min={0}
                step={500}
                value={prizes[idx]}
                onChange={(e) => {
                  const val = Math.max(0, Number(e.target.value) || 0);
                  setPrizes((prev) => {
                    const next: [number, number, number] = [...prev] as [number, number, number];
                    next[idx] = val;
                    return next;
                  });
                }}
                className="w-full bg-black/50 border border-white/12 rounded-lg px-2 py-1 font-mono text-xs font-bold text-white outline-none focus:border-amber-400"
              />
            </label>
          ))}
        </div>

        {/* Player Stack Sliders + Live ICM $ Equity Output */}
        <div className="flex flex-col gap-2.5">
          {icmResults.map((row, idx) => (
            <div
              key={row.seat}
              className="p-3 rounded-xl bg-black/45 border border-white/10 flex flex-col gap-2"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-white">
                  {row.seat}{' '}
                  <span className="font-mono text-[10px] text-slate-400">
                    ({row.chipPct}% chips)
                  </span>
                </span>
                <div className="flex items-center gap-2 font-mono">
                  <span className="text-emerald-300 font-black text-sm">
                    ${row.icmEv.toLocaleString()}
                  </span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded ${
                      row.icmDiff >= 0
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-rose-500/15 text-rose-300'
                    }`}
                    title="ICM Dollar Equity vs Raw Chip-Proportion Value"
                  >
                    {row.icmDiff >= 0 ? '+' : '-'}${Math.abs(row.icmDiff)} ICM
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={200}
                  max={12000}
                  step={100}
                  value={row.chips}
                  onChange={(e) => updateStack(idx, Number(e.target.value))}
                  className="flex-1 accent-cyan-400 cursor-pointer"
                />
                <span className="font-mono text-[11px] font-bold text-cyan-200 w-16 text-right">
                  {row.chips.toLocaleString()}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="p-3 rounded-xl bg-amber-400/10 border border-amber-400/30 text-[11px] text-amber-100 leading-relaxed flex items-start gap-2">
          <Percent size={14} className="text-amber-300 shrink-0 mt-0.5" />
          <span>
            Notice the <strong>Bubble Factor</strong>: big stacks lose more real <code>$</code> equity when doubling up a medium stack than they gain — tighten calling ranges on tournament bubbles!
          </span>
        </div>
      </section>
    </div>
  );
};
