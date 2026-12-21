import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowUp,
  Coins,
  Crown,
  Diamond,
  Dices,
  Disc,
  Flame,
  Grid,
  Layers,
  RefreshCw,
  Rocket,
  Shield,
  Sparkles,
  Spade,
  Swords,
  Triangle,
  Zap,
} from 'lucide-react';
import type { Card, Rank, Suit } from '@shared/types';
import { soundEngine } from '../utils/soundEngine';
import { CyberPlinkoGame, RoyalRouletteGame } from './ArcadeApexGames';
import { UltimateHoldemGame, CyberDiceGame } from './ArcadeEliteGames';
import { CyberMinesGame, CasinoWarGame, RoyalCrashGame } from './ArcadeExtraGames';
import { ApexBaccaratGame, CyberKenoGame } from './ArcadeVaultGames';
import { MagneticButton, SpotlightBentoCard } from './DynamicUI';
import { PlayingCard } from './PlayingCard';

type ArcadeGame =
  | 'video_poker'
  | 'blackjack'
  | 'three_card'
  | 'hi_lo'
  | 'holdem_flip'
  | 'wheel'
  | 'crash'
  | 'mines'
  | 'war'
  | 'plinko'
  | 'roulette'
  | 'baccarat'
  | 'keno'
  | 'ultimate_holdem'
  | 'cyber_dice';

interface ArcadeTabProps {
  bankroll: number;
  connected: boolean;
  isFounderUnlimited?: boolean;
  onBalanceDelta: (delta: number, xpGain: number) => void;
  onTopUp: () => void;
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

function makeShuffledDeck(): Card[] {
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

const VIDEO_POKER_PAYTABLE = [
  { id: 'royal', name: 'Royal Flush', mult: 250 },
  { id: 'sf', name: 'Straight Flush', mult: 50 },
  { id: 'quads', name: 'Four of a Kind', mult: 25 },
  { id: 'full', name: 'Full House', mult: 9 },
  { id: 'flush', name: 'Flush', mult: 6 },
  { id: 'straight', name: 'Straight', mult: 4 },
  { id: 'trips', name: 'Three of a Kind', mult: 3 },
  { id: 'twopair', name: 'Two Pair', mult: 2 },
  { id: 'jacks', name: 'Jacks or Better', mult: 1 },
];

function evaluateVideoPoker(cards: Card[]): { id: string; name: string; mult: number } | null {
  if (cards.length !== 5) return null;
  const ranks = [...cards].map((c) => c.rank).sort((a, b) => b - a);
  const isFlush = cards.every((c) => c.suit === cards[0].suit);
  const unique = Array.from(new Set(ranks));
  const isWheel =
    unique.length === 5 &&
    ranks[0] === 14 &&
    ranks[1] === 5 &&
    ranks[2] === 4 &&
    ranks[3] === 3 &&
    ranks[4] === 2;
  const isStraight = unique.length === 5 && (ranks[0] - ranks[4] === 4 || isWheel);

  const counts = new Map<Rank, number>();
  for (const r of ranks) counts.set(r, (counts.get(r) ?? 0) + 1);
  const freqs = Array.from(counts.values()).sort((a, b) => b - a);

  if (isFlush && isStraight) {
    return ranks[0] === 14 && ranks[4] === 10
      ? VIDEO_POKER_PAYTABLE[0]
      : VIDEO_POKER_PAYTABLE[1];
  }
  if (freqs[0] === 4) return VIDEO_POKER_PAYTABLE[2];
  if (freqs[0] === 3 && freqs[1] === 2) return VIDEO_POKER_PAYTABLE[3];
  if (isFlush) return VIDEO_POKER_PAYTABLE[4];
  if (isStraight) return VIDEO_POKER_PAYTABLE[5];
  if (freqs[0] === 3) return VIDEO_POKER_PAYTABLE[6];
  if (freqs[0] === 2 && freqs[1] === 2) return VIDEO_POKER_PAYTABLE[7];

  const highPair = Array.from(counts.entries()).some(([r, n]) => n === 2 && r >= 11);
  if (highPair) return VIDEO_POKER_PAYTABLE[8];

  return null;
}

function bjTotal(cards: Card[]): number {
  let total = 0;
  let aces = 0;
  for (const c of cards) {
    if (c.rank === 14) {
      total += 11;
      aces += 1;
    } else if (c.rank >= 10) {
      total += 10;
    } else {
      total += c.rank;
    }
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return total;
}

// Fast 7-card Hold'em scorer for Hold'em Flip Arcade
function quickScore7(cards: Card[]): [number, number] {
  let bestCat = 0;
  let bestHigh = 0;
  const n = cards.length;
  for (let a = 0; a < n - 4; a++) {
    for (let b = a + 1; b < n - 3; b++) {
      for (let c = b + 1; c < n - 2; c++) {
        for (let d = c + 1; d < n - 1; d++) {
          for (let e = d + 1; e < n; e++) {
            const hand = [cards[a], cards[b], cards[c], cards[d], cards[e]].sort(
              (x, y) => y.rank - x.rank
            );
            const ranks = hand.map((k) => k.rank);
            const flush = hand.every((k) => k.suit === hand[0].suit);
            const uniq = Array.from(new Set(ranks));
            const straight =
              uniq.length === 5 &&
              (ranks[0] - ranks[4] === 4 ||
                (ranks[0] === 14 && ranks[1] === 5 && ranks[4] === 2));
            const counts = new Map<number, number>();
            for (const r of ranks) counts.set(r, (counts.get(r) ?? 0) + 1);
            const groups = Array.from(counts.entries()).sort(
              (x, y) => y[1] - x[1] || y[0] - x[0]
            );
            let cat = 0;
            let hi: number = ranks[0];
            if (flush && straight) {
              cat = 8;
              hi = ranks[0];
            } else if (groups[0][1] === 4) {
              cat = 7;
              hi = groups[0][0];
            } else if (groups[0][1] === 3 && groups[1][1] === 2) {
              cat = 6;
              hi = groups[0][0];
            } else if (flush) {
              cat = 5;
              hi = ranks[0];
            } else if (straight) {
              cat = 4;
              hi = ranks[0];
            } else if (groups[0][1] === 3) {
              cat = 3;
              hi = groups[0][0];
            } else if (groups[0][1] === 2 && groups[1][1] === 2) {
              cat = 2;
              hi = groups[0][0] * 15 + groups[1][0];
            } else if (groups[0][1] === 2) {
              cat = 1;
              hi = groups[0][0];
            }
            if (cat > bestCat || (cat === bestCat && hi > bestHigh)) {
              bestCat = cat;
              bestHigh = hi;
            }
          }
        }
      }
    }
  }
  return [bestCat, bestHigh];
}

const FLIP_NAMES = [
  'High Card',
  'One Pair',
  'Two Pair',
  'Three of a Kind',
  'Straight',
  'Flush',
  'Full House',
  'Four of a Kind',
  'Straight Flush',
];

const WHEEL_SEGMENTS = [
  { label: '$250', amount: 250, xp: 40, color: '#0ea5e9' },
  { label: '$1,000', amount: 1000, xp: 90, color: '#6366f1' },
  { label: '$500', amount: 500, xp: 60, color: '#10b981' },
  { label: '$5,000', amount: 5000, xp: 240, color: '#f59e0b' },
  { label: '$750', amount: 750, xp: 75, color: '#3b82f6' },
  { label: '$2,500', amount: 2500, xp: 150, color: '#ec4899' },
  { label: '$10,000', amount: 10000, xp: 400, color: '#22d3ee' },
  { label: '$350', amount: 350, xp: 50, color: '#8b5cf6' },
];

function evaluateThreeCard(cards: Card[]): {
  rank: number;
  label: string;
  pairPlusMult: number;
  score: number[];
} {
  const ranks = [...cards].map((c) => c.rank).sort((a, b) => b - a);
  const flush = cards.every((c) => c.suit === cards[0].suit);
  const isWheel = ranks[0] === 14 && ranks[1] === 3 && ranks[2] === 2;
  const straight = (ranks[0] - ranks[1] === 1 && ranks[1] - ranks[2] === 1) || isWheel;
  const trips = ranks[0] === ranks[1] && ranks[1] === ranks[2];
  const pair =
    ranks[0] === ranks[1] || ranks[1] === ranks[2] || ranks[0] === ranks[2];

  if (flush && straight) {
    return { rank: 5, label: 'Straight Flush', pairPlusMult: 40, score: [5, isWheel ? 3 : ranks[0]] };
  }
  if (trips) {
    return { rank: 4, label: 'Three of a Kind', pairPlusMult: 30, score: [4, ranks[0]] };
  }
  if (straight) {
    return { rank: 3, label: 'Straight', pairPlusMult: 6, score: [3, isWheel ? 3 : ranks[0]] };
  }
  if (flush) {
    return { rank: 2, label: 'Flush', pairPlusMult: 3, score: [2, ...ranks] };
  }
  if (pair) {
    const pairRank = ranks[0] === ranks[1] ? ranks[0] : ranks[2];
    const kicker = ranks[0] === ranks[1] ? ranks[2] : ranks[0];
    return { rank: 1, label: 'Pair', pairPlusMult: 1, score: [1, pairRank, kicker] };
  }
  return { rank: 0, label: 'High Card', pairPlusMult: 0, score: [0, ...ranks] };
}

function cmpTuple(a: number[], b: number[]): number {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export const ArcadeTab: React.FC<ArcadeTabProps> = ({
  bankroll,
  isFounderUnlimited = false,
  onBalanceDelta,
  onTopUp,
}) => {
  const [game, setGame] = useState<ArcadeGame>('video_poker');
  const [bet, setBet] = useState(250);

  // Video Poker state
  const [vpDeck, setVpDeck] = useState<Card[]>([]);
  const [vpHand, setVpHand] = useState<Card[]>([]);
  const [vpHeld, setVpHeld] = useState<boolean[]>([false, false, false, false, false]);
  const [vpStage, setVpStage] = useState<'idle' | 'draw' | 'done'>('idle');
  const [vpOutcome, setVpOutcome] = useState<{ label: string; payout: number } | null>(null);

  // Blackjack state
  const [bjDeck, setBjDeck] = useState<Card[]>([]);
  const [bjPlayer, setBjPlayer] = useState<Card[]>([]);
  const [bjDealer, setBjDealer] = useState<Card[]>([]);
  const [bjStage, setBjStage] = useState<'idle' | 'playing' | 'done'>('idle');
  const [bjWager, setBjWager] = useState(250);
  const [bjMessage, setBjMessage] = useState<string>('');

  // Hold'em Flip state
  const [flipHero, setFlipHero] = useState<Card[]>([]);
  const [flipRival, setFlipRival] = useState<Card[]>([]);
  const [flipBoard, setFlipBoard] = useState<Card[]>([]);
  const [flipResult, setFlipResult] = useState<string>('');

  // Spin Wheel state
  const [wheelRot, setWheelRot] = useState(0);
  const [wheelSpinning, setWheelSpinning] = useState(false);
  const [wheelPrize, setWheelPrize] = useState<string | null>(null);

  // Three Card Poker state
  const [tcPlayer, setTcPlayer] = useState<Card[]>([]);
  const [tcDealer, setTcDealer] = useState<Card[]>([]);
  const [tcStage, setTcStage] = useState<'idle' | 'decide' | 'done'>('idle');
  const [tcAnte, setTcAnte] = useState(250);
  const [tcResult, setTcResult] = useState<string>('');

  // High-Low Streak state
  const [hlDeck, setHlDeck] = useState<Card[]>([]);
  const [hlCurrent, setHlCurrent] = useState<Card | null>(null);
  const [hlHistory, setHlHistory] = useState<Card[]>([]);
  const [hlStreak, setHlStreak] = useState(0);
  const [hlMult, setHlMult] = useState(1);
  const [hlStake, setHlStake] = useState(250);
  const [hlActive, setHlActive] = useState(false);
  const [hlMsg, setHlMsg] = useState<string>('Deal a card to start an escalating streak!');

  const safeBet = Math.min(bet, Math.max(50, bankroll));

  const tcDeal = () => {
    if (bankroll < safeBet * 2) return;
    soundEngine.play('deal');
    const deck = makeShuffledDeck();
    onBalanceDelta(-safeBet, 15);
    setTcAnte(safeBet);
    setTcPlayer(deck.slice(0, 3));
    setTcDealer(deck.slice(3, 6));
    setTcStage('decide');
    const evalH = evaluateThreeCard(deck.slice(0, 3));
    setTcResult(`Your hand: ${evalH.label} — Play (match $${safeBet}) or Fold?`);
  };

  const tcPlay = () => {
    if (tcStage !== 'decide' || bankroll < tcAnte) return;
    soundEngine.play('allin');
    onBalanceDelta(-tcAnte, 20);
    setTcStage('done');
    const pEval = evaluateThreeCard(tcPlayer);
    const dEval = evaluateThreeCard(tcDealer);
    const dealerQualifies = dEval.rank > 0 || (dEval.score[1] ?? 0) >= 12;
    const bonusWin = pEval.pairPlusMult > 0 ? Math.round(tcAnte * pEval.pairPlusMult * 0.5) : 0;

    if (!dealerQualifies) {
      const winAmt = tcAnte * 3 + bonusWin;
      soundEngine.play('claim');
      onBalanceDelta(winAmt, 45);
      setTcResult(`Dealer doesn't qualify (${dEval.label}). Paid $${winAmt.toLocaleString()}!`);
    } else if (cmpTuple(pEval.score, dEval.score) > 0) {
      const winAmt = tcAnte * 4 + bonusWin;
      soundEngine.play('claim');
      onBalanceDelta(winAmt, 60);
      setTcResult(`${pEval.label} beats ${dEval.label}! Won $${winAmt.toLocaleString()}!`);
    } else if (cmpTuple(pEval.score, dEval.score) === 0) {
      onBalanceDelta(tcAnte * 2, 20);
      setTcResult(`Tie (${pEval.label}) — Stakes pushed.`);
    } else {
      soundEngine.play('fold');
      setTcResult(`Dealer ${dEval.label} beats ${pEval.label}.`);
    }
  };

  const tcFold = () => {
    if (tcStage !== 'decide') return;
    soundEngine.play('fold');
    setTcStage('done');
    setTcResult('Folded — Ante forfeited.');
  };

  const hlStart = () => {
    if (bankroll < safeBet) return;
    soundEngine.play('deal');
    const deck = makeShuffledDeck();
    onBalanceDelta(-safeBet, 15);
    setHlStake(safeBet);
    setHlCurrent(deck[0]);
    setHlDeck(deck.slice(1));
    setHlHistory([deck[0]]);
    setHlStreak(0);
    setHlMult(1);
    setHlActive(true);
    setHlMsg('Predict Higher or Lower — cash out anytime after a hit!');
  };

  const hlGuess = (dir: 'high' | 'low') => {
    if (!hlActive || !hlCurrent || hlDeck.length === 0) return;
    const nextCard = hlDeck[0];
    setHlDeck(hlDeck.slice(1));
    setHlHistory((prev) => [...prev.slice(-6), nextCard]);

    const won =
      (dir === 'high' && nextCard.rank >= hlCurrent.rank) ||
      (dir === 'low' && nextCard.rank <= hlCurrent.rank);

    if (won) {
      const stepBoost = dir === 'high' ? Math.max(1.25, 1.15 + hlCurrent.rank * 0.04) : Math.max(1.25, 1.75 - hlCurrent.rank * 0.04);
      const nextMult = Number((hlMult * stepBoost).toFixed(2));
      soundEngine.play('chip');
      setHlCurrent(nextCard);
      setHlStreak((s) => s + 1);
      setHlMult(nextMult);
      setHlMsg(`HIT! Streak ${hlStreak + 1} · Cash-out value $${Math.round(hlStake * nextMult).toLocaleString()} (${nextMult}×)`);
    } else {
      soundEngine.play('fold');
      setHlCurrent(nextCard);
      setHlActive(false);
      setHlMsg(`Missed (${nextCard.id}) — Streak ended.`);
    }
  };

  const hlCashOut = () => {
    if (!hlActive || hlStreak === 0) return;
    const payout = Math.round(hlStake * hlMult);
    soundEngine.play('claim');
    onBalanceDelta(payout, 25 + hlStreak * 20);
    setHlActive(false);
    setHlMsg(`Cashed out $${payout.toLocaleString()} (${hlMult}× streak)!`);
  };

  const vpDeal = () => {
    if (bankroll < safeBet) return;
    soundEngine.play('deal');
    const deck = makeShuffledDeck();
    onBalanceDelta(-safeBet, 15);
    setVpHand(deck.slice(0, 5));
    setVpDeck(deck.slice(5));
    setVpHeld([false, false, false, false, false]);
    setVpStage('draw');
    setVpOutcome(null);
  };

  const vpDraw = () => {
    if (vpStage !== 'draw') return;
    soundEngine.play('deal');
    let cursor = 0;
    const nextHand = vpHand.map((card, i) => {
      if (vpHeld[i]) return card;
      const replacement = vpDeck[cursor];
      cursor += 1;
      return replacement;
    });
    setVpHand(nextHand);
    setVpStage('done');

    const hit = evaluateVideoPoker(nextHand);
    if (hit) {
      const payout = safeBet * hit.mult;
      soundEngine.play('claim');
      onBalanceDelta(payout, hit.mult * 15);
      setVpOutcome({ label: `${hit.name} (${hit.mult}×)`, payout });
    } else {
      soundEngine.play('fold');
      setVpOutcome({ label: 'No Winning Hand', payout: 0 });
    }
  };

  const vpDoubleOrNothing = () => {
    if (!vpOutcome || vpOutcome.payout <= 0) return;
    const risk = vpOutcome.payout;
    const win = Math.random() >= 0.48;
    if (win) {
      soundEngine.play('claim');
      onBalanceDelta(risk, 45);
      setVpOutcome({ label: 'DOUBLE WIN! (2×)', payout: risk * 2 });
    } else {
      soundEngine.play('fold');
      onBalanceDelta(-risk, 10);
      setVpOutcome({ label: 'Gamble Bust ($0)', payout: 0 });
    }
  };

  const bjDeal = () => {
    if (bankroll < safeBet) return;
    soundEngine.play('deal');
    const deck = makeShuffledDeck();
    onBalanceDelta(-safeBet, 15);
    const p = [deck[0], deck[2]];
    const d = [deck[1], deck[3]];
    const rest = deck.slice(4);
    setBjWager(safeBet);
    setBjPlayer(p);
    setBjDealer(d);
    setBjDeck(rest);

    const pt = bjTotal(p);
    if (pt === 21) {
      const winAmt = Math.round(safeBet * 2.5);
      soundEngine.play('claim');
      onBalanceDelta(winAmt, 60);
      setBjStage('done');
      setBjMessage(`BLACKJACK! Won $${winAmt.toLocaleString()} (3:2)`);
    } else {
      setBjStage('playing');
      setBjMessage('Hit, Stand, or Double Down');
    }
  };

  const resolveBjDealer = (pCards: Card[], dCards: Card[], dDeck: Card[], stake: number) => {
    const nextDealer = [...dCards];
    let idx = 0;
    while (bjTotal(nextDealer) < 17 && idx < dDeck.length) {
      nextDealer.push(dDeck[idx]);
      idx += 1;
    }
    setBjDealer(nextDealer);
    setBjStage('done');

    const pt = bjTotal(pCards);
    const dt = bjTotal(nextDealer);
    if (pt > 21) {
      soundEngine.play('fold');
      setBjMessage(`Bust (${pt}) — Dealer wins.`);
    } else if (dt > 21 || pt > dt) {
      const winAmt = stake * 2;
      soundEngine.play('win');
      onBalanceDelta(winAmt, 40);
      setBjMessage(`You Win $${winAmt.toLocaleString()} (${pt} vs ${dt})!`);
    } else if (pt === dt) {
      soundEngine.play('check');
      onBalanceDelta(stake, 15);
      setBjMessage(`Push (${pt}) — Wager Returned.`);
    } else {
      soundEngine.play('fold');
      setBjMessage(`Dealer Wins (${dt} vs ${pt}).`);
    }
  };

  const bjHit = () => {
    if (bjStage !== 'playing') return;
    soundEngine.play('chip');
    const card = bjDeck[0];
    const rest = bjDeck.slice(1);
    const nextP = [...bjPlayer, card];
    setBjPlayer(nextP);
    setBjDeck(rest);
    if (bjTotal(nextP) >= 21) {
      resolveBjDealer(nextP, bjDealer, rest, bjWager);
    }
  };

  const bjDouble = () => {
    if (bjStage !== 'playing' || bankroll < bjWager || bjPlayer.length !== 2) return;
    soundEngine.play('allin');
    onBalanceDelta(-bjWager, 20);
    const newWager = bjWager * 2;
    setBjWager(newWager);
    const card = bjDeck[0];
    const rest = bjDeck.slice(1);
    const nextP = [...bjPlayer, card];
    setBjPlayer(nextP);
    setBjDeck(rest);
    resolveBjDealer(nextP, bjDealer, rest, newWager);
  };

  const runHoldemFlip = () => {
    if (bankroll < safeBet) return;
    soundEngine.play('allin');
    onBalanceDelta(-safeBet, 20);
    const deck = makeShuffledDeck();
    const h = deck.slice(0, 2);
    const r = deck.slice(2, 4);
    const b = deck.slice(4, 9);
    setFlipHero(h);
    setFlipRival(r);
    setFlipBoard(b);

    const hs = quickScore7([...h, ...b]);
    const rs = quickScore7([...r, ...b]);
    const hName = FLIP_NAMES[hs[0]];
    const rName = FLIP_NAMES[rs[0]];

    if (hs[0] > rs[0] || (hs[0] === rs[0] && hs[1] > rs[1])) {
      const winAmt = safeBet * 2;
      soundEngine.play('win');
      onBalanceDelta(winAmt, 50);
      setFlipResult(`HERO WINS $${winAmt.toLocaleString()} · ${hName} vs ${rName}`);
    } else if (hs[0] === rs[0] && hs[1] === rs[1]) {
      soundEngine.play('check');
      onBalanceDelta(safeBet, 20);
      setFlipResult(`CHOP POT · ${hName}`);
    } else {
      soundEngine.play('fold');
      setFlipResult(`RIVAL WINS · ${rName} beats ${hName}`);
    }
  };

  const spinWheel = () => {
    if (wheelSpinning) return;
    soundEngine.play('allin');
    setWheelSpinning(true);
    setWheelPrize(null);

    const segIdx = Math.floor(Math.random() * WHEEL_SEGMENTS.length);
    const segAngle = 360 / WHEEL_SEGMENTS.length;
    const targetOffset = 360 - (segIdx * segAngle + segAngle / 2);
    const nextRot = wheelRot + 1800 + targetOffset - (wheelRot % 360);
    setWheelRot(nextRot);

    setTimeout(() => {
      const prize = WHEEL_SEGMENTS[segIdx];
      soundEngine.play('claim');
      onBalanceDelta(prize.amount, prize.xp);
      setWheelPrize(`Won ${prize.label} + ${prize.xp} VIP XP!`);
      setWheelSpinning(false);
    }, 3300);
  };

  const vpCurrentHit = useMemo(() => evaluateVideoPoker(vpHand), [vpHand]);

  return (
    <div className="w-[min(1280px,100%)] mx-auto flex flex-col gap-5">
      {/* Header + Arcade Bankroll Console */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-mono font-bold tracking-[0.2em] text-cyan-300 uppercase">
            Instant-Play Casino Suite · 15 Games
          </span>
          <h2
            className="text-2xl sm:text-3xl font-bold text-white mt-0.5"
            style={{ fontFamily: "'Space Grotesk', sans-serif" }}
          >
            Royal Poker Arcade
          </h2>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div
            className={`flex items-center gap-2.5 px-4 py-2 rounded-xl border ${
              isFounderUnlimited
                ? 'bg-gradient-to-r from-amber-500/20 via-black/60 to-cyan-500/15 border-amber-300/70 shadow-[0_0_28px_rgba(251,191,36,0.22)]'
                : 'bg-black/50 border-cyan-400/35 shadow-[0_0_24px_rgba(34,211,238,0.12)]'
            }`}
          >
            {isFounderUnlimited ? (
              <Crown size={16} className="text-amber-300" />
            ) : (
              <Coins size={16} className="text-amber-300" />
            )}
            <div>
              <div className="text-[9px] font-mono uppercase tracking-widest text-slate-400">
                {isFounderUnlimited ? 'Founder Unlimited Vault' : 'Arcade Bankroll'}
              </div>
              <div
                className={`font-mono text-base font-extrabold ${
                  isFounderUnlimited ? 'text-amber-200' : 'text-emerald-300'
                }`}
              >
                {isFounderUnlimited ? '∞ UNLIMITED' : `$${bankroll.toLocaleString()}`}
              </div>
            </div>
          </div>

          {!isFounderUnlimited && bankroll < 1000 && (
            <button
              type="button"
              onClick={() => {
                soundEngine.play('claim');
                onTopUp();
              }}
              className="cyber-btn-ghost cyber-btn-sm"
            >
              <RefreshCw size={13} />
              <span>Reload +$5,000</span>
            </button>
          )}
        </div>
      </div>

      {/* 15-Game Clean Flex-Wrap Switcher (Zero Horizontal Scrollbar) */}
      <div className="flex flex-wrap items-center gap-1.5">
        {[
          { id: 'video_poker' as const, label: 'Video Poker', icon: <Spade size={13} /> },
          { id: 'blackjack' as const, label: 'Blackjack 21', icon: <Shield size={13} /> },
          { id: 'ultimate_holdem' as const, label: "Ultimate Hold'em", icon: <Swords size={13} />, badge: 'NEW' },
          { id: 'cyber_dice' as const, label: 'Cyber Dice 100', icon: <Dices size={13} />, badge: 'NEW' },
          { id: 'baccarat' as const, label: 'Apex Baccarat', icon: <Crown size={13} /> },
          { id: 'keno' as const, label: 'Cyber Keno 80', icon: <Grid size={13} /> },
          { id: 'plinko' as const, label: 'Cyber Plinko', icon: <Triangle size={13} /> },
          { id: 'roulette' as const, label: 'Cyber Roulette', icon: <Disc size={13} /> },
          { id: 'crash' as const, label: 'Royal Crash', icon: <Rocket size={13} /> },
          { id: 'mines' as const, label: 'Cyber Mines', icon: <Diamond size={13} /> },
          { id: 'war' as const, label: 'Casino War', icon: <Flame size={13} /> },
          { id: 'three_card' as const, label: 'Three Card', icon: <Layers size={13} /> },
          { id: 'hi_lo' as const, label: 'Hi-Lo Streak', icon: <ArrowUp size={13} /> },
          { id: 'holdem_flip' as const, label: "Hold'em Flip", icon: <Swords size={13} /> },
          { id: 'wheel' as const, label: 'Royal Wheel', icon: <Sparkles size={13} /> },
        ].map((g) => {
          const active = game === g.id;
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => {
                soundEngine.play('click');
                setGame(g.id);
              }}
              className={`relative inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                active
                  ? 'bg-cyan-400/18 border-cyan-400 text-white shadow-[0_0_20px_rgba(34,211,238,0.18)]'
                  : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white hover:border-white/25'
              }`}
            >
              {g.icon}
              <span>{g.label}</span>
              {'badge' in g && g.badge && (
                <span className="px-1.5 py-0.2 rounded bg-amber-400/20 border border-amber-400/50 text-[8.5px] font-mono font-black text-amber-300">
                  {g.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Shared Stake Selector (except Wheel) */}
      {game !== 'wheel' && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-mono uppercase tracking-widest text-slate-400 mr-1">
            Wager:
          </span>
          {(isFounderUnlimited
            ? [50, 100, 250, 500, 1000, 5000, 25000, 100000]
            : [50, 100, 250, 500, 1000]
          ).map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => {
                soundEngine.play('click');
                setBet(amt);
              }}
              className={`quick-bet-btn px-3 py-1.5 text-xs font-bold cursor-pointer ${
                bet === amt
                  ? 'is-selected text-white'
                  : amt >= 5000
                  ? 'text-amber-200 border-amber-400/45'
                  : 'text-slate-200'
              }`}
            >
              {amt >= 1000 ? `$${amt / 1000}K` : `$${amt}`}
            </button>
          ))}
        </div>
      )}

      {/* GAME 1: JACKS OR BETTER VIDEO POKER */}
      {game === 'video_poker' && (
        <div className="grid grid-cols-1 lg:grid-cols-[1.45fr_1fr] gap-5">
          <SpotlightBentoCard className="p-6 rounded-2xl bg-white/[0.035] border border-white/10 backdrop-blur-2xl flex flex-col items-center justify-center gap-5 h-full">
            <div className="w-full flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-widest text-cyan-300">
                Jacks or Better · 5-Card Draw
              </span>
              {vpOutcome && (
                <span
                  className={`px-3 py-1 rounded text-xs font-bold font-mono ${
                    vpOutcome.payout > 0
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                      : 'bg-white/5 text-slate-400 border border-white/10'
                  }`}
                >
                  {vpOutcome.label} {vpOutcome.payout > 0 ? `+$${vpOutcome.payout.toLocaleString()}` : ''}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 py-4">
              {vpHand.length === 0 ? (
                Array.from({ length: 5 }, (_, i) => (
                  <PlayingCard key={i} card={null} size="md" />
                ))
              ) : (
                vpHand.map((card, i) => {
                  const held = vpHeld[i];
                  return (
                    <button
                      key={`${card.id}-${i}`}
                      type="button"
                      disabled={vpStage !== 'draw'}
                      onClick={() => {
                        soundEngine.play('click');
                        setVpHeld((prev) => prev.map((v, idx) => (idx === i ? !v : v)));
                      }}
                      className={`relative flex flex-col items-center gap-2 transition-transform cursor-pointer ${
                        held ? '-translate-y-2' : ''
                      }`}
                    >
                      <PlayingCard card={card} size="md" highlighted={held} />
                      <span
                        className={`px-2.5 py-0.5 text-[10px] font-mono font-bold tracking-widest uppercase border ${
                          held
                            ? 'bg-cyan-400 text-slate-950 border-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.5)]'
                            : 'bg-black/60 text-slate-400 border-white/15'
                        }`}
                      >
                        {held ? 'HELD' : vpStage === 'draw' ? 'TAP HOLD' : '—'}
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            <div className="flex items-center gap-3 flex-wrap justify-center">
              {vpStage === 'draw' ? (
                <MagneticButton>
                  <div className="cyber-btn-wrap">
                    <button type="button" onClick={vpDraw} className="cyber-btn-primary">
                      <Zap size={15} />
                      <span>Draw Replacements</span>
                    </button>
                  </div>
                </MagneticButton>
              ) : (
                <MagneticButton>
                  <div className="cyber-btn-wrap">
                    <button
                      type="button"
                      disabled={bankroll < safeBet}
                      onClick={vpDeal}
                      className="cyber-btn-primary"
                    >
                      <Spade size={15} />
                      <span>Deal Hand (${safeBet})</span>
                    </button>
                  </div>
                </MagneticButton>
              )}

              {vpStage === 'done' && vpOutcome && vpOutcome.payout > 0 && (
                <button
                  type="button"
                  onClick={vpDoubleOrNothing}
                  className="cyber-btn-ghost"
                >
                  <Flame size={14} className="text-amber-300" />
                  <span>Double or Nothing (${vpOutcome.payout.toLocaleString()})</span>
                </button>
              )}
            </div>
          </SpotlightBentoCard>

          <SpotlightBentoCard className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 backdrop-blur-2xl">
            <div className="text-xs font-mono uppercase tracking-widest text-slate-400 mb-3">
              Payout Matrix (${safeBet} Wager)
            </div>
            <div className="flex flex-col gap-1.5">
              {VIDEO_POKER_PAYTABLE.map((row) => {
                const isHit = vpCurrentHit?.id === row.id && vpStage !== 'idle';
                return (
                  <div
                    key={row.id}
                    className={`flex items-center justify-between px-3 py-1.5 rounded-lg text-xs border transition ${
                      isHit
                        ? 'bg-cyan-400/20 border-cyan-400 text-cyan-200 font-bold shadow-[0_0_16px_rgba(34,211,238,0.2)]'
                        : 'bg-white/[0.025] border-white/[0.06] text-slate-300'
                    }`}
                  >
                    <span>{row.name}</span>
                    <span className="font-mono text-amber-300 font-bold">
                      {row.mult}× (${(safeBet * row.mult).toLocaleString()})
                    </span>
                  </div>
                );
              })}
            </div>
          </SpotlightBentoCard>
        </div>
      )}

      {/* GAME 2: CYBER BLACKJACK 21 */}
      {game === 'blackjack' && (
        <SpotlightBentoCard className="p-6 rounded-2xl bg-white/[0.035] border border-white/10 backdrop-blur-2xl flex flex-col items-center gap-6">
          <div className="w-full flex items-center justify-between">
            <span className="text-xs font-mono uppercase tracking-widest text-cyan-300">
              Cyber Blackjack 21 · Pays 3:2
            </span>
            <span className="text-xs font-mono font-bold text-amber-300">
              {bjMessage || `Ready ($${safeBet} Wager)`}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full py-2">
            <div className="flex flex-col items-center gap-3 p-4 rounded-xl bg-black/35 border border-white/10">
              <div className="text-xs font-mono uppercase tracking-widest text-slate-400">
                House Dealer · Total{' '}
                <strong className="text-white">
                  {bjDealer.length === 0
                    ? '—'
                    : bjStage === 'playing'
                    ? bjTotal([bjDealer[0]]) + '+?'
                    : bjTotal(bjDealer)}
                </strong>
              </div>
              <div className="flex items-center gap-2 flex-wrap justify-center">
                {bjDealer.length === 0 ? (
                  <>
                    <PlayingCard card={null} size="md" />
                    <PlayingCard card={null} size="md" />
                  </>
                ) : (
                  bjDealer.map((c, idx) => (
                    <PlayingCard
                      key={`${c.id}-${idx}`}
                      card={bjStage === 'playing' && idx === 1 ? null : c}
                      size="md"
                    />
                  ))
                )}
              </div>
            </div>

            <div className="flex flex-col items-center gap-3 p-4 rounded-xl bg-black/35 border border-cyan-400/25">
              <div className="text-xs font-mono uppercase tracking-widest text-cyan-300">
                Hero Hand · Total{' '}
                <strong className="text-white">
                  {bjPlayer.length > 0 ? bjTotal(bjPlayer) : '—'}
                </strong>
              </div>
              <div className="flex items-center gap-2 flex-wrap justify-center">
                {bjPlayer.length === 0 ? (
                  <>
                    <PlayingCard card={null} size="md" />
                    <PlayingCard card={null} size="md" />
                  </>
                ) : (
                  bjPlayer.map((c, idx) => (
                    <PlayingCard key={`${c.id}-${idx}`} card={c} size="md" />
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap justify-center">
            {bjStage === 'playing' ? (
              <>
                <div className="cyber-btn-wrap">
                  <button type="button" onClick={bjHit} className="cyber-btn-primary">
                    <span>Hit (+1 Card)</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => resolveBjDealer(bjPlayer, bjDealer, bjDeck, bjWager)}
                  className="cyber-btn-ghost"
                >
                  <span>Stand ({bjTotal(bjPlayer)})</span>
                </button>
                {bjPlayer.length === 2 && bankroll >= bjWager && (
                  <button type="button" onClick={bjDouble} className="cyber-btn-ghost">
                    <Flame size={14} className="text-amber-300" />
                    <span>Double Down (2×)</span>
                  </button>
                )}
              </>
            ) : (
              <MagneticButton>
                <div className="cyber-btn-wrap">
                  <button
                    type="button"
                    disabled={bankroll < safeBet}
                    onClick={bjDeal}
                    className="cyber-btn-primary"
                  >
                    <Shield size={15} />
                    <span>Deal Blackjack (${safeBet})</span>
                  </button>
                </div>
              </MagneticButton>
            )}
          </div>
        </SpotlightBentoCard>
      )}

      {/* GAME 3: ALL-IN HOLD'EM SHOWDOWN FLIP */}
      {game === 'holdem_flip' && (
        <SpotlightBentoCard className="p-6 rounded-2xl bg-white/[0.035] border border-white/10 backdrop-blur-2xl flex flex-col items-center gap-6">
          <div className="w-full flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs font-mono uppercase tracking-widest text-cyan-300">
              Instant Heads-Up All-In Showdown · Pays 2×
            </span>
            {flipResult && (
              <span className="px-3 py-1 rounded bg-cyan-400/15 border border-cyan-400/40 text-xs font-mono font-bold text-cyan-200">
                {flipResult}
              </span>
            )}
          </div>

          <div className="flex flex-col items-center gap-5 w-full">
            <div className="flex items-center gap-2 flex-wrap justify-center">
              {(flipBoard.length === 5 ? flipBoard : Array.from({ length: 5 })).map((c, idx) =>
                flipBoard[idx] ? (
                  <PlayingCard key={flipBoard[idx].id} card={flipBoard[idx]} size="md" />
                ) : (
                  <PlayingCard key={idx} card={null} size="md" />
                )
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-2xl">
              <div className="p-4 rounded-xl bg-cyan-500/10 border border-cyan-400/35 flex flex-col items-center gap-2">
                <span className="text-[11px] font-mono uppercase tracking-widest text-cyan-300 font-bold">
                  Hero Hole Cards
                </span>
                <div className="flex gap-2">
                  {flipHero.length === 2 ? (
                    flipHero.map((c) => <PlayingCard key={c.id} card={c} size="sm" />)
                  ) : (
                    <>
                      <PlayingCard card={null} size="sm" />
                      <PlayingCard card={null} size="sm" />
                    </>
                  )}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-400/30 flex flex-col items-center gap-2">
                <span className="text-[11px] font-mono uppercase tracking-widest text-rose-300 font-bold">
                  House Bot Hole Cards
                </span>
                <div className="flex gap-2">
                  {flipRival.length === 2 ? (
                    flipRival.map((c) => <PlayingCard key={c.id} card={c} size="sm" />)
                  ) : (
                    <>
                      <PlayingCard card={null} size="sm" />
                      <PlayingCard card={null} size="sm" />
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          <MagneticButton>
            <div className="cyber-btn-wrap">
              <button
                type="button"
                disabled={bankroll < safeBet}
                onClick={runHoldemFlip}
                className="cyber-btn-primary"
              >
                <Swords size={15} />
                <span>Flip &amp; Run All-In (${safeBet})</span>
              </button>
            </div>
          </MagneticButton>
        </SpotlightBentoCard>
      )}

      {/* GAME 5: THREE CARD POKER */}
      {game === 'three_card' && (
        <SpotlightBentoCard className="p-6 rounded-2xl bg-white/[0.035] border border-white/10 backdrop-blur-2xl flex flex-col items-center gap-6">
          <div className="w-full flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs font-mono uppercase tracking-widest text-cyan-300">
              Three Card Poker · Queen+ Qualifier + Bonus
            </span>
            <span className="text-xs font-mono font-bold text-amber-300">
              {tcResult || `Deal Ante ($${safeBet})`}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full">
            <div className="p-4 rounded-xl bg-black/35 border border-white/10 flex flex-col items-center gap-3">
              <span className="text-xs font-mono uppercase text-slate-400">House Dealer (Q-High Qualifies)</span>
              <div className="flex gap-2">
                {tcDealer.length === 3 ? (
                  tcDealer.map((c, idx) => (
                    <PlayingCard key={idx} card={tcStage === 'done' ? c : null} size="md" />
                  ))
                ) : (
                  <>
                    <PlayingCard card={null} size="md" />
                    <PlayingCard card={null} size="md" />
                    <PlayingCard card={null} size="md" />
                  </>
                )}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-black/35 border border-cyan-400/25 flex flex-col items-center gap-3">
              <span className="text-xs font-mono uppercase text-cyan-300">Hero 3-Card Hand</span>
              <div className="flex gap-2">
                {tcPlayer.length === 3 ? (
                  tcPlayer.map((c, idx) => <PlayingCard key={idx} card={c} size="md" />)
                ) : (
                  <>
                    <PlayingCard card={null} size="md" />
                    <PlayingCard card={null} size="md" />
                    <PlayingCard card={null} size="md" />
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap justify-center">
            {tcStage === 'decide' ? (
              <>
                <div className="cyber-btn-wrap">
                  <button
                    type="button"
                    disabled={bankroll < tcAnte}
                    onClick={tcPlay}
                    className="cyber-btn-primary"
                  >
                    <span>Play (+${tcAnte})</span>
                  </button>
                </div>
                <button type="button" onClick={tcFold} className="cyber-btn-ghost">
                  <span>Fold</span>
                </button>
              </>
            ) : (
              <MagneticButton>
                <div className="cyber-btn-wrap">
                  <button
                    type="button"
                    disabled={bankroll < safeBet * 2}
                    onClick={tcDeal}
                    className="cyber-btn-primary"
                  >
                    <Layers size={15} />
                    <span>Deal Three Card (${safeBet})</span>
                  </button>
                </div>
              </MagneticButton>
            )}
          </div>
        </SpotlightBentoCard>
      )}

      {/* GAME 6: HIGH-LOW STREET STREAK */}
      {game === 'hi_lo' && (
        <SpotlightBentoCard className="p-6 rounded-2xl bg-white/[0.035] border border-white/10 backdrop-blur-2xl flex flex-col items-center gap-6">
          <div className="w-full flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs font-mono uppercase tracking-widest text-cyan-300">
              High-Low Street Streak · Escalating Multiplier
            </span>
            <span className="text-xs font-mono font-bold text-emerald-300">{hlMsg}</span>
          </div>

          <div className="flex flex-col items-center gap-4">
            <div className="flex items-center gap-3">
              {hlCurrent ? (
                <PlayingCard card={hlCurrent} size="lg" highlighted={hlStreak > 0} />
              ) : (
                <PlayingCard card={null} size="lg" />
              )}
            </div>

            {hlHistory.length > 1 && (
              <div className="flex items-center gap-1.5 opacity-80">
                {hlHistory.slice(0, -1).map((c, idx) => (
                  <PlayingCard key={`${c.id}-${idx}`} card={c} size="xs" />
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 flex-wrap justify-center">
            {hlActive ? (
              <>
                <button
                  type="button"
                  onClick={() => hlGuess('high')}
                  className="cyber-btn-ghost"
                >
                  <ArrowUp size={15} className="text-emerald-300" />
                  <span>Higher or Equal</span>
                </button>
                <button
                  type="button"
                  onClick={() => hlGuess('low')}
                  className="cyber-btn-ghost"
                >
                  <ArrowDown size={15} className="text-rose-300" />
                  <span>Lower or Equal</span>
                </button>
                {hlStreak > 0 && (
                  <div className="cyber-btn-wrap">
                    <button type="button" onClick={hlCashOut} className="cyber-btn-primary">
                      <Coins size={15} />
                      <span>Cash Out ${Math.round(hlStake * hlMult).toLocaleString()}</span>
                    </button>
                  </div>
                )}
              </>
            ) : (
              <MagneticButton>
                <div className="cyber-btn-wrap">
                  <button
                    type="button"
                    disabled={bankroll < safeBet}
                    onClick={hlStart}
                    className="cyber-btn-primary"
                  >
                    <Flame size={15} />
                    <span>Start Hi-Lo Streak (${safeBet})</span>
                  </button>
                </div>
              </MagneticButton>
            )}
          </div>
        </SpotlightBentoCard>
      )}

      {/* GAME 4: ROYAL MULTIPLIER WHEEL */}
      {game === 'wheel' && (
        <SpotlightBentoCard className="p-6 rounded-2xl bg-white/[0.035] border border-white/10 backdrop-blur-2xl flex flex-col items-center gap-6">
          <div className="text-center">
            <span className="text-xs font-mono uppercase tracking-widest text-cyan-300">
              Free Chip &amp; VIP XP Spinner
            </span>
            <p className="text-sm text-slate-400 mt-1">
              Spin the Royal Turbine for instant Arcade Chips &amp; VIP Season XP.
            </p>
          </div>

          <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center">
            {/* Pointer Triangle */}
            <div
              className="absolute -top-3 z-20 w-0 h-0 border-l-[12px] border-r-[12px] border-t-[20px] border-l-transparent border-r-transparent border-t-amber-300 drop-shadow-[0_0_10px_rgba(251,191,36,0.9)]"
            />

            <div
              className="w-full h-full rounded-full border-4 border-cyan-300/60 shadow-[0_0_50px_rgba(34,211,238,0.28)] relative overflow-hidden"
              style={{
                transform: `rotate(${wheelRot}deg)`,
                transition: 'transform 3.2s cubic-bezier(0.14, 0.85, 0.18, 1)',
                background: `conic-gradient(${WHEEL_SEGMENTS.map((seg, i) => {
                  const start = (i * 100) / WHEEL_SEGMENTS.length;
                  const end = ((i + 1) * 100) / WHEEL_SEGMENTS.length;
                  return `${seg.color} ${start}% ${end}%`;
                }).join(', ')})`,
              }}
            >
              {WHEEL_SEGMENTS.map((seg, i) => {
                const angle = i * (360 / WHEEL_SEGMENTS.length) + 22.5;
                return (
                  <div
                    key={seg.label}
                    className="absolute inset-0 flex justify-center pt-5 pointer-events-none"
                    style={{ transform: `rotate(${angle}deg)` }}
                  >
                    <span className="font-mono text-xs font-black text-slate-950 drop-shadow">
                      {seg.label}
                    </span>
                  </div>
                );
              })}
              <div className="absolute inset-[34%] rounded-full bg-[#060913] border-2 border-white/30 flex items-center justify-center shadow-inner">
                <Sparkles size={22} className="text-cyan-300" />
              </div>
            </div>
          </div>

          {wheelPrize && (
            <div className="px-4 py-2 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 font-mono text-sm font-bold">
              {wheelPrize}
            </div>
          )}

          <MagneticButton>
            <div className="cyber-btn-wrap">
              <button
                type="button"
                disabled={wheelSpinning}
                onClick={spinWheel}
                className="cyber-btn-primary"
              >
                <Crown size={15} />
                <span>{wheelSpinning ? 'Spinning...' : 'Spin Royal Wheel'}</span>
              </button>
            </div>
          </MagneticButton>
        </SpotlightBentoCard>
      )}

      {game === 'crash' && (
        <RoyalCrashGame bankroll={bankroll} bet={safeBet} onBalanceDelta={onBalanceDelta} />
      )}

      {game === 'mines' && (
        <CyberMinesGame bankroll={bankroll} bet={safeBet} onBalanceDelta={onBalanceDelta} />
      )}

      {game === 'war' && (
        <CasinoWarGame bankroll={bankroll} bet={safeBet} onBalanceDelta={onBalanceDelta} />
      )}

      {game === 'plinko' && (
        <CyberPlinkoGame bankroll={bankroll} bet={safeBet} onBalanceDelta={onBalanceDelta} />
      )}

      {game === 'roulette' && (
        <RoyalRouletteGame bankroll={bankroll} bet={safeBet} onBalanceDelta={onBalanceDelta} />
      )}

      {game === 'baccarat' && (
        <ApexBaccaratGame bankroll={bankroll} bet={safeBet} onBalanceDelta={onBalanceDelta} />
      )}

      {game === 'keno' && (
        <CyberKenoGame bankroll={bankroll} bet={safeBet} onBalanceDelta={onBalanceDelta} />
      )}

      {game === 'ultimate_holdem' && (
        <UltimateHoldemGame bankroll={bankroll} bet={safeBet} onBalanceDelta={onBalanceDelta} />
      )}

      {game === 'cyber_dice' && (
        <CyberDiceGame bankroll={bankroll} bet={safeBet} onBalanceDelta={onBalanceDelta} />
      )}
    </div>
  );
};
