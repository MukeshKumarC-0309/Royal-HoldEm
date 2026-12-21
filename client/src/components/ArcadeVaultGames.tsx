import React, { useMemo, useState } from 'react';
import { Crown, Grid, RefreshCw, Sparkles, Zap } from 'lucide-react';
import type { Card, Rank, Suit } from '@shared/types';
import { soundEngine } from '../utils/soundEngine';
import { MagneticButton, SpotlightBentoCard } from './DynamicUI';
import { PlayingCard } from './PlayingCard';

interface VaultGameProps {
  bankroll: number;
  bet: number;
  onBalanceDelta: (delta: number, xpGain: number) => void;
}

const SUITS: Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];
const RANKS: Rank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
const RANK_CHAR: Record<Rank, string> = {
  2: '2',
  3: '3',
  4: '4',
  5: '5',
  6: '6',
  7: '7',
  8: '8',
  9: '9',
  10: '10',
  11: 'J',
  12: 'Q',
  13: 'K',
  14: 'A',
};

function makeShoe(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ suit, rank, id: `${RANK_CHAR[rank]}${suit[0]}` });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function baccVal(c: Card): number {
  if (c.rank === 14) return 1;
  if (c.rank >= 10) return 0;
  return c.rank;
}

function baccTotal(cards: Card[]): number {
  return cards.reduce((s, c) => s + baccVal(c), 0) % 10;
}

/* ==========================================================================
   GAME 12: APEX BACCARAT (PUNTO BANCO + BEAD PLATE ROADMAP)
   ========================================================================== */

type BaccSide = 'player' | 'banker' | 'tie';

export const ApexBaccaratGame: React.FC<VaultGameProps> = ({
  bankroll,
  bet,
  onBalanceDelta,
}) => {
  const [side, setSide] = useState<BaccSide>('banker');
  const [pairSideBet, setPairSideBet] = useState(false);
  const [playerCards, setPlayerCards] = useState<Card[]>([]);
  const [bankerCards, setBankerCards] = useState<Card[]>([]);
  const [roadmap, setRoadmap] = useState<('P' | 'B' | 'T')[]>([
    'B', 'B', 'P', 'B', 'T', 'P', 'P', 'B', 'B', 'P',
  ]);
  const [resultMsg, setResultMsg] = useState<string | null>(null);
  const [lastWon, setLastWon] = useState<boolean>(false);

  const totalCost = bet + (pairSideBet ? Math.round(bet * 0.25) : 0);

  const dealBaccarat = () => {
    if (bankroll < totalCost) return;
    soundEngine.play('deal');

    const shoe = makeShoe();
    const pCards = [shoe[0], shoe[2]];
    const bCards = [shoe[1], shoe[3]];
    let idx = 4;

    const pInit = baccTotal(pCards);
    const bInit = baccTotal(bCards);

    // Authentic Punto Banco 3rd-Card Tableau Rules
    if (pInit < 8 && bInit < 8) {
      let pThird: Card | null = null;
      if (pInit <= 5) {
        pThird = shoe[idx++];
        pCards.push(pThird);
      }

      if (!pThird) {
        if (bInit <= 5) {
          bCards.push(shoe[idx++]);
        }
      } else {
        const p3v = baccVal(pThird);
        const bankerDraws =
          bInit <= 2 ||
          (bInit === 3 && p3v !== 8) ||
          (bInit === 4 && p3v >= 2 && p3v <= 7) ||
          (bInit === 5 && p3v >= 4 && p3v <= 7) ||
          (bInit === 6 && (p3v === 6 || p3v === 7));
        if (bankerDraws) {
          bCards.push(shoe[idx++]);
        }
      }
    }

    const pFin = baccTotal(pCards);
    const bFin = baccTotal(bCards);
    const winner: 'P' | 'B' | 'T' = pFin > bFin ? 'P' : bFin > pFin ? 'B' : 'T';

    let payout = 0;
    if (side === 'player') {
      if (winner === 'P') payout += bet * 2;
      else if (winner === 'T') payout += bet; // Push
    } else if (side === 'banker') {
      if (winner === 'B') payout += Math.round(bet * 1.95);
      else if (winner === 'T') payout += bet; // Push
    } else if (side === 'tie' && winner === 'T') {
      payout += bet * 9;
    }

    const pairCost = pairSideBet ? Math.round(bet * 0.25) : 0;
    const hitPair =
      pairSideBet &&
      (pCards[0].rank === pCards[1].rank || bCards[0].rank === bCards[1].rank);
    if (hitPair) {
      payout += pairCost * 12;
    }

    const net = payout - totalCost;
    onBalanceDelta(net, net >= 0 ? 45 : 15);
    setPlayerCards(pCards);
    setBankerCards(bCards);
    setRoadmap((prev) => [...prev.slice(-23), winner]);
    setLastWon(net >= 0);

    const winLabel =
      winner === 'P'
        ? `PLAYER ${pFin} vs ${bFin}`
        : winner === 'B'
        ? `BANKER ${bFin} vs ${pFin}`
        : `TIE ${pFin}–${bFin}`;

    if (net > 0) {
      soundEngine.play('claim');
      setResultMsg(
        `${winLabel}${hitPair ? ' · PAIR BONUS 12×!' : ''} · Won +$${net.toLocaleString()}`
      );
    } else if (net === 0) {
      soundEngine.play('check');
      setResultMsg(`${winLabel} · Push ($0)`);
    } else {
      soundEngine.play('fold');
      setResultMsg(`${winLabel} · Lost $${Math.abs(net).toLocaleString()}`);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-5">
      <SpotlightBentoCard className="p-6 rounded-2xl bg-white/[0.035] border border-white/10 backdrop-blur-2xl flex flex-col gap-5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <span className="text-[10.5px] font-mono uppercase tracking-widest text-amber-300 font-bold">
              VIP Punto Banco · Authentic 3rd-Card Rules
            </span>
            <h3
              className="text-lg font-bold text-white"
              style={{ fontFamily: "'Space Grotesk', sans-serif" }}
            >
              Apex Baccarat Salon
            </h3>
          </div>
          {resultMsg && (
            <span
              className={`px-3 py-1 rounded-lg font-mono text-xs font-bold border ${
                lastWon
                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                  : 'bg-rose-500/20 border-rose-400/50 text-rose-200'
              }`}
            >
              {resultMsg}
            </span>
          )}
        </div>

        {/* Dual Table Felt Arena */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-gradient-to-b from-[#071f1a]/90 to-[#051118]/95 border border-emerald-400/25">
          <div className="flex flex-col items-center gap-3 p-3 rounded-xl bg-black/35 border border-cyan-400/20">
            <div className="flex items-center justify-between w-full">
              <span className="font-mono text-[10.5px] font-bold tracking-widest text-cyan-300">
                PLAYER
              </span>
              <span className="px-2 py-0.5 rounded bg-cyan-400/20 border border-cyan-400/45 font-mono text-xs font-black text-white">
                {playerCards.length > 0 ? baccTotal(playerCards) : '—'}
              </span>
            </div>
            <div className="flex items-center justify-center gap-2 min-h-[84px]">
              {playerCards.length === 0 ? (
                <>
                  <PlayingCard card={null} size="sm" />
                  <PlayingCard card={null} size="sm" />
                </>
              ) : (
                playerCards.map((c, i) => <PlayingCard key={`${c.id}-${i}`} card={c} size="sm" />)
              )}
            </div>
          </div>

          <div className="flex flex-col items-center gap-3 p-3 rounded-xl bg-black/35 border border-rose-400/20">
            <div className="flex items-center justify-between w-full">
              <span className="font-mono text-[10.5px] font-bold tracking-widest text-rose-300">
                BANKER
              </span>
              <span className="px-2 py-0.5 rounded bg-rose-400/20 border border-rose-400/45 font-mono text-xs font-black text-white">
                {bankerCards.length > 0 ? baccTotal(bankerCards) : '—'}
              </span>
            </div>
            <div className="flex items-center justify-center gap-2 min-h-[84px]">
              {bankerCards.length === 0 ? (
                <>
                  <PlayingCard card={null} size="sm" />
                  <PlayingCard card={null} size="sm" />
                </>
              ) : (
                bankerCards.map((c, i) => <PlayingCard key={`${c.id}-${i}`} card={c} size="sm" />)
              )}
            </div>
          </div>
        </div>

        {/* Bet Spot Selector */}
        <div className="grid grid-cols-3 gap-2.5">
          {(
            [
              { id: 'player', label: 'PLAYER', sub: 'Pays 2.00×', accent: 'cyan' },
              { id: 'tie', label: 'TIE', sub: 'Pays 9.00×', accent: 'emerald' },
              { id: 'banker', label: 'BANKER', sub: 'Pays 1.95×', accent: 'rose' },
            ] as const
          ).map((b) => {
            const active = side === b.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  soundEngine.play('click');
                  setSide(b.id);
                }}
                className={`p-3 rounded-xl border text-center transition cursor-pointer ${
                  active
                    ? b.accent === 'cyan'
                      ? 'bg-cyan-400/20 border-cyan-400 text-white'
                      : b.accent === 'emerald'
                      ? 'bg-emerald-400/20 border-emerald-400 text-white'
                      : 'bg-rose-400/20 border-rose-400 text-white'
                    : 'bg-white/[0.03] border-white/10 text-slate-400 hover:border-white/25'
                }`}
              >
                <div className="text-xs font-black tracking-wider">{b.label}</div>
                <div className="text-[10px] font-mono text-slate-300 mt-0.5">{b.sub}</div>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-3 flex-wrap">
          <button
            type="button"
            onClick={() => {
              soundEngine.play('click');
              setPairSideBet((v) => !v);
            }}
            className={`px-3 py-2 rounded-xl border text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1.5 ${
              pairSideBet
                ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white'
            }`}
          >
            <Sparkles size={13} />
            <span>
              Either Pair Side-Bet (+${Math.round(bet * 0.25)} · 12×)
            </span>
          </button>

          <MagneticButton>
            <div className="cyber-btn-wrap">
              <button
                type="button"
                disabled={bankroll < totalCost}
                onClick={dealBaccarat}
                className="cyber-btn-primary"
              >
                <Crown size={15} />
                <span>Deal Shoe (${totalCost.toLocaleString()})</span>
              </button>
            </div>
          </MagneticButton>
        </div>
      </SpotlightBentoCard>

      {/* Live Shoe Bead-Plate Roadmap */}
      <SpotlightBentoCard className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono uppercase tracking-widest text-cyan-300 font-bold">
            Live Bead-Plate Roadmap
          </span>
          <span className="font-mono text-[10px] text-slate-400">
            Last {roadmap.length} Shoes
          </span>
        </div>

        <div className="grid grid-cols-6 gap-2 p-3 rounded-xl bg-black/50 border border-white/10">
          {roadmap.map((r, i) => (
            <div
              key={`${r}-${i}`}
              className={`h-9 rounded-full flex items-center justify-center font-mono text-xs font-black border ${
                r === 'P'
                  ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                  : r === 'B'
                  ? 'bg-rose-500/25 border-rose-400 text-rose-200'
                  : 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
              }`}
            >
              {r}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs">
          <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-400/25">
            <div className="text-[10px] text-cyan-300">PLAYER</div>
            <div className="text-base font-black text-white mt-0.5">
              {roadmap.filter((x) => x === 'P').length}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-400/25">
            <div className="text-[10px] text-rose-300">BANKER</div>
            <div className="text-base font-black text-white mt-0.5">
              {roadmap.filter((x) => x === 'B').length}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-400/25">
            <div className="text-[10px] text-emerald-300">TIES</div>
            <div className="text-base font-black text-white mt-0.5">
              {roadmap.filter((x) => x === 'T').length}
            </div>
          </div>
        </div>

        <p className="text-[11px] text-slate-400 leading-relaxed mt-auto">
          Natural 8 or 9 stands immediately. Banker pays 0.95:1 (1.95× return); Ties push Player &amp; Banker stakes and pay 8:1 on Tie bets.
        </p>
      </SpotlightBentoCard>
    </div>
  );
};

/* ==========================================================================
   GAME 13: CYBER KENO 80 (NEON MATRIX 20-BALL DRAW)
   ========================================================================== */

const KENO_PAYOUTS: Record<number, Record<number, number>> = {
  1: { 1: 3.5 },
  2: { 2: 11 },
  3: { 2: 2, 3: 28 },
  4: { 2: 1.5, 3: 6, 4: 65 },
  5: { 3: 3, 4: 15, 5: 120 },
  6: { 3: 2, 4: 8, 5: 45, 6: 180 },
  7: { 3: 1.5, 4: 5, 5: 20, 6: 80, 7: 220 },
  8: { 4: 3, 5: 12, 6: 45, 7: 140, 8: 250 },
  9: { 4: 2, 5: 8, 6: 30, 7: 95, 8: 180, 9: 250 },
  10: { 5: 5, 6: 18, 7: 60, 8: 140, 9: 200, 10: 250 },
};

export const CyberKenoGame: React.FC<VaultGameProps> = ({
  bankroll,
  bet,
  onBalanceDelta,
}) => {
  const [selected, setSelected] = useState<number[]>([7, 14, 21, 33, 48, 77]);
  const [drawn, setDrawn] = useState<number[]>([]);
  const [status, setStatus] = useState<string>('Pick 1–10 Neon Spots, then trigger a 20-ball plasma draw!');
  const [lastWin, setLastWin] = useState<number>(0);

  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const drawnSet = useMemo(() => new Set(drawn), [drawn]);

  const toggleNumber = (n: number) => {
    soundEngine.play('click');
    setSelected((prev) => {
      if (prev.includes(n)) return prev.filter((x) => x !== n);
      if (prev.length >= 10) return prev;
      return [...prev, n].sort((a, b) => a - b);
    });
  };

  const quickPick = (count: number) => {
    soundEngine.play('click');
    const pool = Array.from({ length: 80 }, (_, i) => i + 1);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    setSelected(pool.slice(0, count).sort((a, b) => a - b));
    setDrawn([]);
  };

  const runDraw = () => {
    if (selected.length === 0 || bankroll < bet) return;
    soundEngine.play('deal');
    const pool = Array.from({ length: 80 }, (_, i) => i + 1);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const balls = pool.slice(0, 20);
    setDrawn(balls);

    const ballSet = new Set(balls);
    const hits = selected.filter((n) => ballSet.has(n)).length;
    const table = KENO_PAYOUTS[selected.length] ?? {};
    const mult = table[hits] ?? 0;
    const payout = Math.round(bet * mult);
    const net = payout - bet;
    onBalanceDelta(net, payout > 0 ? 45 : 15);
    setLastWin(payout);

    if (payout > 0) {
      soundEngine.play('claim');
      setStatus(`⚡ ${hits}/${selected.length} HITS (${mult}×) — Paid $${payout.toLocaleString()}!`);
    } else {
      soundEngine.play('fold');
      setStatus(`${hits}/${selected.length} hits — try another plasma draw!`);
    }
  };

  const payEntries = Object.entries(KENO_PAYOUTS[selected.length] ?? {});

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1.65fr_1fr] gap-5">
      <SpotlightBentoCard className="p-5 rounded-2xl bg-white/[0.035] border border-white/10 backdrop-blur-2xl flex flex-col gap-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <span className="text-[10.5px] font-mono uppercase tracking-widest text-cyan-300 font-bold">
              80-Number Neon Matrix · 20 Plasma Balls Drawn
            </span>
            <h3
              className="text-lg font-bold text-white"
              style={{ fontFamily: "'Space Grotesk', sans-serif" }}
            >
              Cyber Keno 80
            </h3>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => quickPick(6)}
              className="cyber-btn-ghost cyber-btn-xs"
            >
              Quick 6
            </button>
            <button
              type="button"
              onClick={() => quickPick(10)}
              className="cyber-btn-ghost cyber-btn-xs"
            >
              Quick 10
            </button>
            <button
              type="button"
              onClick={() => {
                setSelected([]);
                setDrawn([]);
              }}
              className="cyber-btn-ghost cyber-btn-xs text-slate-400"
            >
              <RefreshCw size={11} /> Clear
            </button>
          </div>
        </div>

        {/* 10x8 Interactive Neon Number Grid */}
        <div className="grid grid-cols-10 gap-1.5">
          {Array.from({ length: 80 }, (_, idx) => {
            const num = idx + 1;
            const isSel = selectedSet.has(num);
            const isDrawn = drawnSet.has(num);
            const isHit = isSel && isDrawn;
            return (
              <button
                key={num}
                type="button"
                onClick={() => toggleNumber(num)}
                className={`h-8 rounded-lg font-mono text-xs font-bold border transition cursor-pointer ${
                  isHit
                    ? 'bg-emerald-400 text-slate-950 border-emerald-200 shadow-[0_0_14px_rgba(52,211,153,0.7)] scale-105'
                    : isSel
                    ? 'bg-cyan-400/25 border-cyan-400 text-cyan-100 shadow-[0_0_10px_rgba(34,211,238,0.28)]'
                    : isDrawn
                    ? 'bg-amber-400/20 border-amber-400/50 text-amber-200'
                    : 'bg-black/45 border-white/10 text-slate-400 hover:border-white/25 hover:text-white'
                }`}
              >
                {num}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-3 flex-wrap pt-1">
          <span
            className={`text-xs font-mono ${
              lastWin > 0 ? 'text-emerald-300 font-bold' : 'text-slate-300'
            }`}
          >
            {status}
          </span>
          <MagneticButton>
            <div className="cyber-btn-wrap">
              <button
                type="button"
                disabled={selected.length === 0 || bankroll < bet}
                onClick={runDraw}
                className="cyber-btn-primary"
              >
                <Zap size={15} />
                <span>Draw 20 Balls (${bet.toLocaleString()})</span>
              </button>
            </div>
          </MagneticButton>
        </div>
      </SpotlightBentoCard>

      {/* Payout Ladder Card */}
      <SpotlightBentoCard className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono uppercase tracking-widest text-amber-300 font-bold inline-flex items-center gap-1.5">
            <Grid size={13} /> {selected.length}-Spot Payout Ladder
          </span>
          <span className="font-mono text-[10px] text-slate-400">Max 10 Spots</span>
        </div>

        {payEntries.length === 0 ? (
          <div className="p-4 rounded-xl bg-black/40 border border-white/10 text-xs text-slate-400 text-center">
            Tap 1 to 10 numbers on the grid to view multipliers.
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            {payEntries.map(([hitsStr, mult]) => (
              <div
                key={hitsStr}
                className="px-3 py-2 rounded-xl bg-black/45 border border-white/10 flex items-center justify-between font-mono text-xs"
              >
                <span className="text-slate-300">
                  {hitsStr} / {selected.length} Hits
                </span>
                <span className="text-emerald-300 font-black">
                  {mult}× (${Math.round(bet * mult).toLocaleString()})
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="mt-auto p-3 rounded-xl bg-cyan-400/10 border border-cyan-400/25 text-[11px] text-cyan-100/90 leading-relaxed">
          <strong className="text-cyan-300">Legend:</strong> Cyan = Your Picks · Gold = Drawn Balls · Glowing Emerald = Matched Hits!
        </div>
      </SpotlightBentoCard>
    </div>
  );
};
