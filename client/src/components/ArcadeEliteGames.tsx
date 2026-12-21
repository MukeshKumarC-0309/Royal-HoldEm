import React, { useMemo, useState } from 'react';
import { Dices, Flame, Shield, Sparkles, Swords, Zap } from 'lucide-react';
import type { Card, Rank, Suit } from '@shared/types';
import { soundEngine } from '../utils/soundEngine';
import { MagneticButton, SpotlightBentoCard } from './DynamicUI';
import { PlayingCard } from './PlayingCard';

interface EliteGameProps {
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

function makeDeck(): Card[] {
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

function evalFive(cards: Card[]): number[] {
  const ranks = cards.map((c) => c.rank).sort((a, b) => b - a);
  const isFlush = cards.every((c) => c.suit === cards[0].suit);
  const counts = new Map<number, number>();
  for (const r of ranks) counts.set(r, (counts.get(r) ?? 0) + 1);
  const groups = Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || b[0] - a[0]);

  const uniq = Array.from(new Set(ranks));
  let straightHigh = 0;
  if (uniq.length === 5) {
    if (uniq[0] - uniq[4] === 4) straightHigh = uniq[0];
    else if (uniq[0] === 14 && uniq[1] === 5 && uniq[4] === 2) straightHigh = 5;
  }

  if (isFlush && straightHigh === 14) return [9, 14];
  if (isFlush && straightHigh > 0) return [8, straightHigh];
  if (groups[0][1] === 4) return [7, groups[0][0], groups[1][0]];
  if (groups[0][1] === 3 && groups[1][1] === 2) return [6, groups[0][0], groups[1][0]];
  if (isFlush) return [5, ...ranks];
  if (straightHigh > 0) return [4, straightHigh];
  if (groups[0][1] === 3) return [3, groups[0][0], groups[1][0], groups[2][0]];
  if (groups[0][1] === 2 && groups[1][1] === 2) return [2, groups[0][0], groups[1][0], groups[2][0]];
  if (groups[0][1] === 2) return [1, groups[0][0], groups[1][0], groups[2][0], groups[3][0]];
  return [0, ...ranks];
}

function cmpScore(a: number[], b: number[]): number {
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

function best7(cards: Card[]): number[] {
  let best: number[] | null = null;
  const n = cards.length;
  for (let i = 0; i < n - 4; i++)
    for (let j = i + 1; j < n - 3; j++)
      for (let k = j + 1; k < n - 2; k++)
        for (let l = k + 1; l < n - 1; l++)
          for (let m = l + 1; m < n; m++) {
            const s = evalFive([cards[i], cards[j], cards[k], cards[l], cards[m]]);
            if (!best || cmpScore(s, best) > 0) best = s;
          }
  return best ?? [0];
}

const HAND_LABELS = [
  'High Card',
  'One Pair',
  'Two Pair',
  'Three of a Kind',
  'Straight',
  'Flush',
  'Full House',
  'Four of a Kind',
  'Straight Flush',
  'Royal Flush',
];

const BLIND_MULT: Record<number, number> = {
  4: 1,
  5: 1.5,
  6: 3,
  7: 10,
  8: 50,
  9: 500,
};

const TRIPS_MULT: Record<number, number> = {
  3: 3,
  4: 4,
  5: 7,
  6: 8,
  7: 30,
  8: 40,
  9: 50,
};

/* ==========================================================================
   GAME 14: ULTIMATE TEXAS HOLD'EM (PLAYER VS HOUSE DEALER)
   ========================================================================== */

type UthStage = 'idle' | 'preflop' | 'flop' | 'river' | 'done';

export const UltimateHoldemGame: React.FC<EliteGameProps> = ({
  bankroll,
  bet,
  onBalanceDelta,
}) => {
  const [stage, setStage] = useState<UthStage>('idle');
  const [tripsBonus, setTripsBonus] = useState(true);
  const [hero, setHero] = useState<Card[]>([]);
  const [dealer, setDealer] = useState<Card[]>([]);
  const [board, setBoard] = useState<Card[]>([]);
  const [anteUnit, setAnteUnit] = useState(bet);
  const [playMult, setPlayMult] = useState(0);
  const [message, setMessage] = useState('Post Ante + Blind and battle the Dealer with 4×/2×/1× Play raises!');
  const [wonLast, setWonLast] = useState<boolean | null>(null);

  const initialCost = bet * 2 + (tripsBonus ? Math.round(bet * 0.5) : 0);

  const startHand = () => {
    if (bankroll < initialCost) return;
    soundEngine.play('deal');
    const deck = makeDeck();
    onBalanceDelta(-initialCost, 15);
    setAnteUnit(bet);
    setPlayMult(0);
    setHero([deck[0], deck[1]]);
    setDealer([deck[2], deck[3]]);
    setBoard(deck.slice(4, 9));
    setStage('preflop');
    setWonLast(null);
    setMessage('Preflop: Fire a 4× Play Bet or Check to see the Flop!');
  };

  const settleShowdown = (
    chosenPlayMult: number,
    hCards: Card[],
    dCards: Card[],
    bCards: Card[]
  ) => {
    const playCost = anteUnit * chosenPlayMult;
    if (playCost > 0) {
      onBalanceDelta(-playCost, 10);
    }
    setPlayMult(chosenPlayMult);
    setStage('done');

    const hs = best7([...hCards, ...bCards]);
    const ds = best7([...dCards, ...bCards]);
    const cmp = cmpScore(hs, ds);
    const dealerQualifies = ds[0] >= 1; // Pair or better

    let returned = 0;
    // Trips side bet pays independently of dealer
    const tripsStake = tripsBonus ? Math.round(anteUnit * 0.5) : 0;
    const tripsM = TRIPS_MULT[hs[0]] ?? 0;
    if (tripsBonus && tripsM > 0) {
      returned += tripsStake * (1 + tripsM);
    }

    if (cmp > 0) {
      // Play bet always pays 1:1
      returned += playCost * 2;
      // Ante pays 1:1 if Dealer qualifies, else pushes
      returned += dealerQualifies ? anteUnit * 2 : anteUnit;
      // Blind pays on Straight+ else pushes
      const bm = BLIND_MULT[hs[0]] ?? 0;
      returned += Math.round(anteUnit * (1 + bm));
      soundEngine.play('claim');
      setWonLast(true);
      onBalanceDelta(returned, 50);
      setMessage(
        `YOU WIN $${returned.toLocaleString()}! ${HAND_LABELS[hs[0]]} beats Dealer's ${
          HAND_LABELS[ds[0]]
        }${!dealerQualifies ? ' (Dealer DNQ — Ante Push)' : ''}`
      );
    } else if (cmp === 0) {
      returned += anteUnit * 2 + playCost;
      soundEngine.play('check');
      setWonLast(true);
      onBalanceDelta(returned, 20);
      setMessage(`PUSH (${HAND_LABELS[hs[0]]}) — Returned $${returned.toLocaleString()}`);
    } else {
      if (!dealerQualifies) returned += anteUnit; // Ante returns if dealer doesn't qualify
      soundEngine.play('fold');
      setWonLast(false);
      if (returned > 0) onBalanceDelta(returned, 15);
      setMessage(
        `Dealer wins (${HAND_LABELS[ds[0]]} vs ${HAND_LABELS[hs[0]]})${
          returned > 0 ? ` · Returned $${returned.toLocaleString()}` : ''
        }`
      );
    }
  };

  const handlePlayRaise = (mult: 1 | 2 | 4) => {
    const cost = anteUnit * mult;
    if (bankroll < cost) return;
    soundEngine.play('allin');
    settleShowdown(mult, hero, dealer, board);
  };

  const handleCheck = () => {
    soundEngine.play('check');
    if (stage === 'preflop') {
      setStage('flop');
      setMessage('Flop dealt! Fire a 2× Play Bet or Check to see Turn & River.');
    } else if (stage === 'flop') {
      setStage('river');
      setMessage('River landed! Call 1× Play Bet or Fold your Ante + Blind.');
    }
  };

  const handleFold = () => {
    soundEngine.play('fold');
    setStage('done');
    setWonLast(false);
    setMessage('Folded on the River — Deal a fresh Ultimate Hold’em hand!');
  };

  const visibleBoardCount =
    stage === 'preflop' ? 0 : stage === 'flop' ? 3 : stage === 'river' || stage === 'done' ? 5 : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1.55fr_1fr] gap-5">
      <SpotlightBentoCard className="p-6 rounded-2xl bg-white/[0.035] border border-white/10 backdrop-blur-2xl flex flex-col gap-5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <span className="text-[10.5px] font-mono uppercase tracking-widest text-amber-300 font-bold">
              Vegas Table Poker · 4× / 2× / 1× Street Raises
            </span>
            <h3
              className="text-lg font-bold text-white"
              style={{ fontFamily: "'Space Grotesk', sans-serif" }}
            >
              Ultimate Texas Hold&apos;em
            </h3>
          </div>
          <span
            className={`px-3 py-1 rounded-lg font-mono text-xs font-bold border ${
              wonLast === true
                ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                : wonLast === false
                ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                : 'bg-white/[0.05] border-white/10 text-cyan-200'
            }`}
          >
            {message}
          </span>
        </div>

        {/* Dealer + Board + Hero Felt */}
        <div className="p-5 rounded-2xl bg-gradient-to-b from-[#071f1a]/90 to-[#06101c]/95 border border-emerald-400/25 flex flex-col items-center gap-5">
          <div className="flex flex-col items-center gap-2.5">
            <span className="font-mono text-[10px] tracking-widest text-rose-300 uppercase">
              House Dealer (Qualifies w/ Pair+)
            </span>
            <div className="flex items-center gap-2 pt-0.5">
              {dealer.length === 0 ? (
                <>
                  <PlayingCard card={null} size="sm" />
                  <PlayingCard card={null} size="sm" />
                </>
              ) : (
                dealer.map((c, i) => (
                  <PlayingCard
                    key={`${c.id}-${i}`}
                    card={stage === 'done' ? c : null}
                    size="sm"
                  />
                ))
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap justify-center py-0.5">
            {Array.from({ length: 5 }, (_, idx) => (
              <PlayingCard
                key={idx}
                card={idx < visibleBoardCount ? board[idx] ?? null : null}
                size="sm"
              />
            ))}
          </div>

          <div className="flex flex-col items-center gap-2.5">
            <span className="font-mono text-[10px] tracking-widest text-cyan-300 uppercase">
              Your Hand {playMult > 0 ? `· Play Bet ${playMult}× ($${(anteUnit * playMult).toLocaleString()})` : ''}
            </span>
            <div className="flex items-center gap-2 pt-0.5">
              {hero.length === 0 ? (
                <>
                  <PlayingCard card={null} size="sm" />
                  <PlayingCard card={null} size="sm" />
                </>
              ) : (
                hero.map((c, i) => <PlayingCard key={`${c.id}-${i}`} card={c} size="sm" />)
              )}
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          {stage === 'idle' || stage === 'done' ? (
            <>
              <button
                type="button"
                onClick={() => {
                  soundEngine.play('click');
                  setTripsBonus((v) => !v);
                }}
                className={`px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 ${
                  tripsBonus
                    ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                    : 'bg-white/[0.03] border-white/10 text-slate-400'
                }`}
              >
                <Sparkles size={13} />
                <span>Trips Side-Bet (+${Math.round(bet * 0.5)} · up to 50:1)</span>
              </button>
              <MagneticButton>
                <div className="cyber-btn-wrap">
                  <button
                    type="button"
                    disabled={bankroll < initialCost}
                    onClick={startHand}
                    className="cyber-btn-primary"
                  >
                    <Swords size={15} />
                    <span>Deal Ante + Blind (${initialCost.toLocaleString()})</span>
                  </button>
                </div>
              </MagneticButton>
            </>
          ) : stage === 'preflop' ? (
            <div className="w-full flex items-center justify-center gap-3 flex-wrap">
              <button
                type="button"
                onClick={handleCheck}
                className="cyber-btn-ghost"
              >
                <Shield size={14} />
                <span>Check to Flop</span>
              </button>
              <button
                type="button"
                disabled={bankroll < anteUnit * 4}
                onClick={() => handlePlayRaise(4)}
                className="cyber-btn-primary"
              >
                <Flame size={14} />
                <span>Bet 4× Play (${(anteUnit * 4).toLocaleString()})</span>
              </button>
            </div>
          ) : stage === 'flop' ? (
            <div className="w-full flex items-center justify-center gap-3 flex-wrap">
              <button
                type="button"
                onClick={handleCheck}
                className="cyber-btn-ghost"
              >
                <Shield size={14} />
                <span>Check to River</span>
              </button>
              <button
                type="button"
                disabled={bankroll < anteUnit * 2}
                onClick={() => handlePlayRaise(2)}
                className="cyber-btn-primary"
              >
                <Zap size={14} />
                <span>Bet 2× Play (${(anteUnit * 2).toLocaleString()})</span>
              </button>
            </div>
          ) : (
            <div className="w-full flex items-center justify-center gap-3 flex-wrap">
              <button
                type="button"
                onClick={handleFold}
                className="cyber-btn-ghost border-rose-500/45 text-rose-200"
              >
                <span>Fold Hand</span>
              </button>
              <button
                type="button"
                disabled={bankroll < anteUnit}
                onClick={() => handlePlayRaise(1)}
                className="cyber-btn-primary"
              >
                <Zap size={14} />
                <span>Bet 1× Play (${anteUnit.toLocaleString()})</span>
              </button>
            </div>
          )}
        </div>
      </SpotlightBentoCard>

      {/* Authentic Blind & Trips Paytable */}
      <SpotlightBentoCard className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-mono uppercase tracking-widest text-amber-300 font-bold">
            Blind &amp; Trips Paytables
          </span>
          <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-wider">
            <span className="text-cyan-300 w-14 text-right">Blind</span>
            <span className="text-amber-300 w-12 text-right">Trips</span>
          </div>
        </div>
        <div className="flex flex-col gap-1.5 font-mono text-xs">
          {[
            { name: 'Royal Flush', blind: '500 : 1', trips: '50 : 1' },
            { name: 'Straight Flush', blind: '50 : 1', trips: '40 : 1' },
            { name: 'Four of a Kind', blind: '10 : 1', trips: '30 : 1' },
            { name: 'Full House', blind: '3 : 1', trips: '8 : 1' },
            { name: 'Flush', blind: '3 : 2', trips: '7 : 1' },
            { name: 'Straight', blind: '1 : 1', trips: '4 : 1' },
            { name: 'Three of a Kind', blind: 'Push', trips: '3 : 1' },
          ].map((row) => (
            <div
              key={row.name}
              className="px-3 py-1.5 rounded-lg bg-black/45 border border-white/10 flex items-center justify-between gap-2"
            >
              <span className="text-slate-200">{row.name}</span>
              <div className="flex items-center gap-3 shrink-0">
                <span className="text-cyan-300 w-14 text-right">{row.blind}</span>
                <span className="text-amber-300 font-bold w-12 text-right">{row.trips}</span>
              </div>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-slate-400 mt-auto leading-relaxed">
          Optimal strategy: Fire 4× preflop with any Pocket Pair 33+, any Ace, K-5s+, or Q-8s+.
        </p>
      </SpotlightBentoCard>
    </div>
  );
};

/* ==========================================================================
   GAME 15: CYBER DICE 100 (OVER/UNDER NEON PROBABILITY SLIDER)
   ========================================================================== */

export const CyberDiceGame: React.FC<EliteGameProps> = ({
  bankroll,
  bet,
  onBalanceDelta,
}) => {
  const [target, setTarget] = useState(50);
  const [mode, setMode] = useState<'over' | 'under'>('over');
  const [lastRoll, setLastRoll] = useState<number | null>(null);
  const [lastWon, setLastWon] = useState<boolean | null>(null);
  const [history, setHistory] = useState<{ roll: number; won: boolean }[]>([]);

  const winChance = mode === 'over' ? 100 - target : target;
  const multiplier = useMemo(
    () => Number((99 / Math.max(2, winChance)).toFixed(2)),
    [winChance]
  );

  const rollOnce = (burstCount = 1) => {
    const totalCost = bet * burstCount;
    if (bankroll < totalCost) return;
    let netDelta = 0;
    let lastVal = 0;
    let lastHit = false;
    const batch: { roll: number; won: boolean }[] = [];

    for (let i = 0; i < burstCount; i++) {
      const r = Number((Math.random() * 100).toFixed(2));
      const won = mode === 'over' ? r > target : r < target;
      const payout = won ? Math.round(bet * multiplier) : 0;
      netDelta += payout - bet;
      lastVal = r;
      lastHit = won;
      batch.push({ roll: r, won });
    }

    setLastRoll(lastVal);
    setLastWon(lastHit);
    setHistory((prev) => [...batch.reverse(), ...prev].slice(0, 14));
    onBalanceDelta(netDelta, netDelta > 0 ? 35 : 12);
    soundEngine.play(netDelta >= 0 ? 'claim' : 'fold');
  };

  return (
    <SpotlightBentoCard className="p-6 rounded-2xl bg-white/[0.035] border border-white/10 backdrop-blur-2xl flex flex-col gap-5 max-w-4xl mx-auto w-full">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <span className="text-[10.5px] font-mono uppercase tracking-widest text-cyan-300 font-bold">
            99% RTP Cyber Probability Gauge · 1.03× to 49.50×
          </span>
          <h3
            className="text-xl font-bold text-white mt-0.5"
            style={{ fontFamily: "'Space Grotesk', sans-serif" }}
          >
            Cyber Dice 100
          </h3>
        </div>

        <div className="inline-flex items-center p-1 rounded-xl bg-black/55 border border-white/12">
          <button
            type="button"
            onClick={() => {
              soundEngine.play('click');
              setMode('under');
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${
              mode === 'under' ? 'bg-cyan-400/20 text-cyan-200' : 'text-slate-400 hover:text-white'
            }`}
          >
            Roll Under {target}
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.play('click');
              setMode('over');
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${
              mode === 'over' ? 'bg-emerald-400/20 text-emerald-200' : 'text-slate-400 hover:text-white'
            }`}
          >
            Roll Over {target}
          </button>
        </div>
      </div>

      {/* Live Numeric Readout */}
      <div className="grid grid-cols-3 gap-3">
        <div className="p-3.5 rounded-xl bg-black/45 border border-white/10 text-center">
          <div className="text-[10px] font-mono text-slate-400 uppercase">Win Chance</div>
          <div className="text-2xl font-mono font-black text-cyan-300 mt-0.5">{winChance}%</div>
        </div>
        <div className="p-3.5 rounded-xl bg-black/45 border border-white/10 text-center">
          <div className="text-[10px] font-mono text-slate-400 uppercase">Multiplier</div>
          <div className="text-2xl font-mono font-black text-amber-300 mt-0.5">{multiplier}×</div>
        </div>
        <div className="p-3.5 rounded-xl bg-black/45 border border-white/10 text-center">
          <div className="text-[10px] font-mono text-slate-400 uppercase">Last Plasma Roll</div>
          <div
            className={`text-2xl font-mono font-black mt-0.5 ${
              lastWon === true
                ? 'text-emerald-300'
                : lastWon === false
                ? 'text-rose-400'
                : 'text-slate-400'
            }`}
          >
            {lastRoll !== null ? lastRoll.toFixed(2) : '—'}
          </div>
        </div>
      </div>

      {/* Neon Dual-Zone Probability Bar + Slider */}
      <div className="p-5 rounded-2xl bg-black/55 border border-white/10 flex flex-col gap-3">
        <div className="relative h-5 rounded-full overflow-hidden flex border border-white/15">
          <div
            className={`h-full transition-all ${
              mode === 'under' ? 'bg-emerald-500/80' : 'bg-rose-500/65'
            }`}
            style={{ width: `${target}%` }}
          />
          <div
            className={`h-full flex-1 transition-all ${
              mode === 'over' ? 'bg-emerald-500/80' : 'bg-rose-500/65'
            }`}
          />
          {lastRoll !== null && (
            <div
              className="absolute top-0 bottom-0 w-1 bg-white shadow-[0_0_12px_#ffffff] transition-all duration-300"
              style={{ left: `${Math.max(1, Math.min(99, lastRoll))}%` }}
            />
          )}
        </div>

        <input
          type="range"
          min={2}
          max={98}
          step={1}
          value={target}
          onChange={(e) => setTarget(Number(e.target.value))}
          className="w-full accent-cyan-400 cursor-pointer"
        />

        <div className="flex justify-between font-mono text-[10px] text-slate-500">
          <span>0</span>
          <span>25</span>
          <span>50</span>
          <span>75</span>
          <span>100</span>
        </div>
      </div>

      {/* Roll Controls & History Strip */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-1.5 flex-wrap">
          {history.map((h, i) => (
            <span
              key={`${h.roll}-${i}`}
              className={`px-2 py-0.5 rounded-md font-mono text-[10.5px] font-bold border ${
                h.won
                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                  : 'bg-rose-500/15 border-rose-400/40 text-rose-300'
              }`}
            >
              {h.roll.toFixed(1)}
            </span>
          ))}
        </div>

        <div className="flex items-center gap-2.5 ml-auto">
          <button
            type="button"
            disabled={bankroll < bet * 5}
            onClick={() => rollOnce(5)}
            className="cyber-btn-ghost cyber-btn-sm"
          >
            <Zap size={13} className="text-amber-300" />
            <span>5× Burst (${(bet * 5).toLocaleString()})</span>
          </button>
          <MagneticButton>
            <div className="cyber-btn-wrap">
              <button
                type="button"
                disabled={bankroll < bet}
                onClick={() => rollOnce(1)}
                className="cyber-btn-primary"
              >
                <Dices size={15} />
                <span>Roll Dice (${bet.toLocaleString()})</span>
              </button>
            </div>
          </MagneticButton>
        </div>
      </div>
    </SpotlightBentoCard>
  );
};
