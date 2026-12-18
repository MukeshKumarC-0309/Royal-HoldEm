import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Brain,
  Calculator,
  CheckCircle2,
  ChevronRight,
  Compass,
  Cpu,
  GraduationCap,
  Play,
  Sparkles,
  Target,
  XCircle,
} from 'lucide-react';
import type { Card, Rank, Suit } from '@shared/types';
import { estimateLiveHeroEquity } from '../utils/equityEngine';
import { soundEngine } from '../utils/soundEngine';
import { PlayingCard } from './PlayingCard';

export type TeacherMode = 'beginner' | 'intermediate' | 'pro_math';

interface LessonCard {
  id: string;
  tag: string;
  title: string;
  summary: string;
  formula?: string;
  bullets: string[];
  exampleCards?: Card[];
  exampleLabel?: string;
}

interface QuizQuestion {
  id: string;
  prompt: string;
  context?: string;
  cards?: Card[];
  options: string[];
  correctIdx: number;
  explanation: string;
}

function mk(rank: Rank, suit: Suit): Card {
  const r =
    rank === 14 ? 'A' : rank === 13 ? 'K' : rank === 12 ? 'Q' : rank === 11 ? 'J' : String(rank);
  return { rank, suit, id: `${r}${suit[0]}` };
}

const PROGRESS_KEY = 'royal_club_teacher_progress_v1';

function loadCompleted(): string[] {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCompleted(ids: string[]): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(ids));
  } catch {
    // ignore storage errors
  }
}

const MODE_META: Record<
  TeacherMode,
  {
    id: TeacherMode;
    badge: string;
    title: string;
    subtitle: string;
    accent: string;
    border: string;
    bg: string;
    icon: React.ReactNode;
  }
> = {
  beginner: {
    id: 'beginner',
    badge: 'MODE 01 · START HERE',
    title: 'Beginner Foundations',
    subtitle: 'Rules, streets, positions, hand rankings & betting fundamentals',
    accent: 'text-emerald-300',
    border: 'border-emerald-400/50',
    bg: 'bg-emerald-500/12',
    icon: <Compass size={16} className="text-emerald-300" />,
  },
  intermediate: {
    id: 'intermediate',
    badge: 'MODE 02 · STRATEGY',
    title: 'Intermediate Tactics',
    subtitle: 'Position ranges, C-betting, board textures, outs & Rule of 4 & 2',
    accent: 'text-cyan-300',
    border: 'border-cyan-400/50',
    bg: 'bg-cyan-500/12',
    icon: <Target size={16} className="text-cyan-300" />,
  },
  pro_math: {
    id: 'pro_math',
    badge: 'MODE 03 · GTO & MATH',
    title: 'Pro Probability & GTO',
    subtitle: 'Combinatorics, Pot Odds, Expected Value (EV), MDF & live math lab',
    accent: 'text-amber-300',
    border: 'border-amber-400/50',
    bg: 'bg-amber-500/12',
    icon: <Brain size={16} className="text-amber-300" />,
  },
};

const LESSONS_BY_MODE: Record<TeacherMode, LessonCard[]> = {
  beginner: [
    {
      id: 'beg-flow',
      tag: 'LESSON 1.1',
      title: 'The 4 Betting Streets of Texas Hold’em',
      summary:
        'Every player receives 2 private hole cards, then 5 shared community cards are dealt across three stages. Make the strongest 5-card poker hand from any combination of your 2 cards + the 5 board cards.',
      bullets: [
        'Preflop: Forced Small Blind (SB) & Big Blind (BB) seed the pot, 2 hole cards dealt to each player, first betting round begins left of the BB.',
        'The Flop: 3 community cards dealt face-up at once. Post-flop betting always starts with the first active player left of the Dealer button.',
        'The Turn & River: 4th card (Turn) and 5th final card (River), each followed by a full betting round.',
        'Showdown: If 2+ players remain after the River, hands are compared and the best 5-card hand wins the pot.',
      ],
      exampleCards: [mk(14, 'spades'), mk(13, 'spades'), mk(12, 'spades'), mk(11, 'spades'), mk(10, 'spades')],
      exampleLabel: 'Best possible hand: Royal Flush (A-K-Q-J-10 suited)',
    },
    {
      id: 'beg-ranks',
      tag: 'LESSON 1.2',
      title: 'Hand Rankings & How Kickers Break Ties',
      summary:
        'Poker hands are ranked strictly by rarity. Always remember: ONLY your best 5 cards count — never 6!',
      bullets: [
        'Hierarchy (highest → lowest): Royal Flush > Straight Flush > Four of a Kind > Full House > Flush > Straight > Trips > Two Pair > One Pair > High Card.',
        'Kicker Rule: If you have A♠ K♦ and your opponent has A♥ 9♣ on an A♣ 7♠ 4♦ 2♥ 8♣ board, both have Pair of Aces — your King kicker beats their 9 kicker.',
        'Board Plays: If the 5 community cards alone beat both players’ hole cards (e.g. a Royal Flush on the board), the pot is split equally.',
      ],
      exampleCards: [mk(14, 'spades'), mk(13, 'diamonds'), mk(14, 'clubs'), mk(7, 'spades'), mk(4, 'diamonds')],
      exampleLabel: 'Pair of Aces with King Kicker beats A-9',
    },
    {
      id: 'beg-pos',
      tag: 'LESSON 1.3',
      title: '6-Max Table Positions & Why Position Is King',
      summary:
        'Where you sit relative to the Dealer Button (D) determines when you act — and acting LAST gives you massive information advantage.',
      bullets: [
        'Early Position (UTG): Acts first preflop — play only strong hands (AA–88, AK, AQ, KQs).',
        'Middle / Cutoff (MP, CO): Fewer players left to act behind you — widen into suited connectors and medium pairs.',
        'The Button (BTN / D): The single most profitable seat in poker! You act LAST on Flop, Turn, and River.',
        'The Blinds (SB, BB): Forced bets before seeing cards, and you act FIRST after the flop — defend carefully.',
      ],
    },
    {
      id: 'beg-actions',
      tag: 'LESSON 1.4',
      title: 'Betting Actions, All-In Protection & Side Pots',
      summary:
        'Master the 5 legal decisions and never fear running low on chips during a big pot.',
      bullets: [
        'Check: Pass action for $0 when nobody has bet on the current street.',
        'Call / Bet / Raise: Match the current bet, open the betting, or increase the bet by at least the previous raise increment.',
        'All-In & Side Pots: You can NEVER be forced out of a pot just because an opponent has more chips. You remain eligible for the Main Pot (your contribution matched by everyone), while extra chips between deeper stacks go into a separate Side Pot.',
      ],
    },
  ],
  intermediate: [
    {
      id: 'int-ranges',
      tag: 'LESSON 2.1',
      title: 'Thinking in Ranges Instead of Single Hands',
      summary:
        'Beginners guess one exact hand ("He has AK!"). Winning players put opponents on a RANGE of possible hands based on position and actions.',
      bullets: [
        'Tight UTG Open (~15%): Heavy in high pairs, broadways (AK, AQ, KQ), and strong suited aces.',
        'Wide Button Open (~44%): Includes suited connectors (76s, 87s), small pairs (22–66), and suited kings.',
        'Narrowing Each Street: Every check, call, or raise removes hands from your opponent’s range (e.g., if a player flat-calls preflop instead of 3-betting, AA/KK become far less likely).',
      ],
      exampleCards: [mk(10, 'hearts'), mk(9, 'hearts'), mk(8, 'hearts'), mk(7, 'clubs'), mk(2, 'spades')],
      exampleLabel: 'Suited connectors shine in position with deep stacks',
    },
    {
      id: 'int-cbet',
      tag: 'LESSON 2.2',
      title: 'Board Texture & Continuation Betting (C-Bet)',
      summary:
        'As the preflop raiser, you hold the "range advantage" on high, disconnected flops — adapt your bet size to how wet or dry the board is.',
      bullets: [
        'Dry Boards (K♠ 7♦ 2♣): Few straight or flush draws exist. Bet small (25%–33% pot) at high frequency to fold out missed hands cheaply.',
        'Wet / Dynamic Boards (J♥ 10♥ 8♠): Tons of draws and two-pair combos. Bet larger (66%–80% pot) with strong hands and combo draws to charge draws maximum price, or check back medium pairs for pot control.',
      ],
      exampleCards: [mk(13, 'spades'), mk(7, 'diamonds'), mk(2, 'clubs')],
      exampleLabel: 'Classic dry rainbow flop — favors preflop raiser for 33% C-Bet',
    },
    {
      id: 'int-outs',
      tag: 'LESSON 2.3',
      title: 'Counting Outs & The Rule of 4 and 2',
      summary:
        'An "out" is any unseen card left in the deck that improves your hand into a likely winner. Use the Rule of 4 & 2 to estimate your equity in 2 seconds!',
      formula: 'Flop Equity ≈ Outs × 4%   |   Turn Equity ≈ Outs × 2%',
      bullets: [
        'Flush Draw (9 outs): ~36% from Flop to River (actual: 35.0%), ~18% on Turn (actual: 19.6%).',
        'Open-Ended Straight Draw (8 outs): ~32% on Flop, ~16% on Turn.',
        'Gutshot Straight Draw (4 outs): ~16% on Flop, ~8% on Turn.',
        'Monster Combo Draw — Flush + Open-Ended (15 outs): ~54% favorite EVEN AGAINST Top Pair!',
      ],
      exampleCards: [mk(14, 'hearts'), mk(10, 'hearts'), mk(9, 'hearts'), mk(8, 'hearts'), mk(3, 'clubs')],
      exampleLabel: 'Flush Draw + Gutshot = 12 clean outs (~45% equity on Flop)',
    },
    {
      id: 'int-exploit',
      tag: 'LESSON 2.4',
      title: 'Exploiting Table HUD Stats (VPIP / PFR)',
      summary:
        'APEX ROYALE tracks every opponent’s live VPIP (Voluntarily Put $ In Pot) and PFR (Pre-Flop Raise) — click any seat pod to exploit leaks!',
      bullets: [
        'Calling Station / Whale (VPIP > 45%, PFR < 12%): STOP bluffing them! Bet relentlessly for thin value with Top Pair or better.',
        'Nit / Rock (VPIP < 16%): Steal their blinds relentlessly and fold marginal hands when they wake up with a big raise.',
        'LAG / Maniac (VPIP > 35%, PFR > 26%): Trap with monsters, widen your bluff-catching range, and let them fire chips into you.',
      ],
    },
  ],
  pro_math: [
    {
      id: 'pro-combos',
      tag: 'MATH 3.1',
      title: 'Combinatorics & Card Blockers (1,326 Combos)',
      summary:
        'Every exact 2-card Hold’em hand comes from C(52, 2) = 1,326 total starting combinations. Counting combos transforms guesswork into mathematical precision.',
      formula: 'Pocket Pair = 6 combos  |  Unpaired Suited = 4 combos  |  Unpaired Offsuit = 12 combos',
      bullets: [
        'Unseen Pair Combos: C(4,2) = 6 ways to hold AA. If one Ace is on the board or in your hand, only C(3,2) = 3 combos of AA remain — you cut their Aces in HALF!',
        'Unpaired Combos: 16 total ways to hold AK (4 suited + 12 offsuit). Holding A♠ cuts villain’s AK combos from 16 down to 12 (-25%).',
        'Nut Flush Blocker Bluff: On a 3-spade river, holding A♠ guarantees villain has ZERO combinations of the Nut Flush — making A♠ a prime GTO river bluff candidate.',
      ],
      exampleCards: [mk(14, 'spades'), mk(5, 'diamonds'), mk(13, 'spades'), mk(9, 'spades'), mk(4, 'spades')],
      exampleLabel: 'Holding A♠ blocks 100% of villain’s Nut Flushes',
    },
    {
      id: 'pro-potodds',
      tag: 'MATH 3.2',
      title: 'Exact Pot Odds, Break-Even Equity & Implied Odds',
      summary:
        'Calling a bet is profitable (+EV) if and only if your hand’s true win equity exceeds the percentage of the final pot you must pay.',
      formula: 'Required Equity = Call / (Current Pot + Opponent Bet + Call)',
      bullets: [
        'Half-Pot Bet (50% Pot): You pay 0.5 to win 2.0 total → Need exactly 25.0% equity to break even.',
        'Full-Pot Bet (100% Pot): You pay 1.0 to win 3.0 total → Need exactly 33.3% equity to break even.',
        '2× Overbet (200% Pot): You pay 2.0 to win 5.0 total → Need 40.0% equity to call.',
        'Implied Odds: When deep-stacked with hidden hands (like pocket 55 hunting a set), you can call slightly worse immediate pot odds if you expect to win extra bets on later streets when you hit.',
      ],
    },
    {
      id: 'pro-ev',
      tag: 'MATH 3.3',
      title: 'Expected Value (EV) & Fold Equity Equation',
      summary:
        'Short-term poker is luck; long-term poker is purely maximizing Expected Value (EV) on every decision tree branch.',
      formula: 'EV(Call) = (Eq × FinalPot) - Call   |   EV(Bluff) = (Fold% × Pot) - ((1 - Fold%) × Bet)',
      bullets: [
        'Pure Bluff Break-Even: If you bet $100 into a $100 pot (100% pot), your bluff only needs to work 50% of the time (Bet / (Pot + Bet)) to print profit!',
        'Semi-Bluff Double Engine: Betting a Flush Draw combines BOTH Fold Equity (winning immediately when villain folds) AND Showdown Equity (~35% chance to hit your flush when called).',
        'APEX ROYALE’s Live Equity HUD computes your real-time EV edge on every bet you face!',
      ],
    },
    {
      id: 'pro-mdf',
      tag: 'MATH 3.4',
      title: 'GTO Minimum Defense Frequency (MDF) & Bluff Ratios',
      summary:
        'Game Theory Optimal (GTO) poker prevents opponents from profiting with any-two-card bluffs by calibrating defense frequencies and value-to-bluff ratios.',
      formula: 'MDF = Pot / (Pot + Bet)   |   Optimal Bluff Share = Bet / (Pot + 2×Bet)',
      bullets: [
        'Against a 50% Pot Bet: MDF = 1 / 1.5 = 66.7%. If you fold more than 33.3% of your range, villain can profitably bluff you with 100% of their air!',
        'Against a 100% Pot Bet: MDF = 1 / 2 = 50%. On the River, a pot-sized bet should ideally contain 2 value combos for every 1 bluff combo (33.3% bluffs) so villain’s bluff-catchers have 0 EV.',
        'Against a 200% Overbet: Optimal bluff share rises to 40% (1.5 value : 1 bluff), putting immense pressure on capped ranges!',
      ],
    },
  ],
};

const QUIZZES_BY_MODE: Record<TeacherMode, QuizQuestion[]> = {
  beginner: [
    {
      id: 'q-beg-1',
      prompt: 'Which of these 5-card hands wins at Showdown in standard Texas Hold’em?',
      cards: [mk(10, 'hearts'), mk(10, 'diamonds'), mk(10, 'clubs'), mk(4, 'spades'), mk(4, 'hearts')],
      options: [
        'Ace-High Flush (A♠ J♠ 8♠ 5♠ 2♠)',
        'Full House — Tens full of Fours (10-10-10-4-4)',
        'Broadway Straight (A-K-Q-J-10 mixed suits)',
      ],
      correctIdx: 1,
      explanation:
        'In standard 52-card Hold’em, Full House beats both Flush and Straight! (Note: in Short Deck 6+, Flush beats Full House because flushes are rarer in a 36-card deck.)',
    },
    {
      id: 'q-beg-2',
      prompt: 'Which seat acts LAST on the Flop, Turn, and River (making it the most profitable seat)?',
      options: ['Under the Gun (UTG)', 'Big Blind (BB)', 'The Dealer Button (BTN)'],
      correctIdx: 2,
      explanation:
        'The Dealer Button acts last on all three post-flop streets, letting you see every opponent’s action before deciding whether to bet, bluff, or check back.',
    },
    {
      id: 'q-beg-3',
      prompt: 'You have $300 left and go All-In. Two opponents with $2,000 each call and keep betting $500 more on the Turn. What happens to your chance to win?',
      options: [
        'You are forced to fold because you cannot match the $500.',
        'You stay eligible for the $900 Main Pot; the extra $1,000 goes into a Side Pot between the two deeper players.',
        'The hand is cancelled and chips are returned.',
      ],
      correctIdx: 1,
      explanation:
        'All-In protection guarantees you can NEVER be bet out of a hand! You compete for the Main Pot ($300×3 = $900), while the deeper stacks play for their separate Side Pot.',
    },
  ],
  intermediate: [
    {
      id: 'q-int-1',
      prompt: 'You hold A♥ Q♥ on a K♥ 7♥ 2♣ Flop (Nut Flush Draw = 9 outs). Using the Rule of 4 & 2, roughly what is your equity to hit by the River?',
      cards: [mk(14, 'hearts'), mk(12, 'hearts'), mk(13, 'hearts'), mk(7, 'hearts'), mk(2, 'clubs')],
      options: ['~18% equity', '~36% equity', '~54% equity'],
      correctIdx: 1,
      explanation:
        'With 2 cards left to come (Turn + River), multiply 9 outs × 4 = ~36% equity (exact math: 35.0%). If you miss the Turn, it drops to 9 × 2 ≈ 18% for the River alone.',
    },
    {
      id: 'q-int-2',
      prompt: 'You raised preflop from the Button and a tight player calls in the Big Blind. The Flop is K♠ 7♦ 2♣ (dry rainbow). What is the best C-Bet strategy?',
      cards: [mk(13, 'spades'), mk(7, 'diamonds'), mk(2, 'clubs')],
      options: [
        'Small C-Bet (25%–33% Pot) with most of your range',
        'Overbet 200% Pot with every hand',
        'Never bet unless you flopped Three of a Kind',
      ],
      correctIdx: 0,
      explanation:
        'Dry K-high boards heavily favor the preflop raiser’s range. A small 33% pot C-Bet puts maximum pressure on all of BB’s unimproved hands at very low risk.',
    },
    {
      id: 'q-int-3',
      prompt: 'Your HUD shows Seat 4 has 58% VPIP and 8% PFR ("Calling Station"). You hold Top Pair Good Kicker on a safe board. What is the highest-EV exploit?',
      options: [
        'Try an elaborate 3-barrel bluff with missed hands',
        'Value bet relentlessly across Flop, Turn, and River',
        'Check-fold to avoid variance',
      ],
      correctIdx: 1,
      explanation:
        'Calling stations hate folding! Never waste chips bluffing them — instead expand your value-betting range and print chips with Top Pair and Second Pair.',
    },
  ],
  pro_math: [
    {
      id: 'q-pro-1',
      prompt: 'The pot is $200. Your opponent bets $100 (50% pot) on the River. What exact win equity do you need to make calling break-even (0 EV)?',
      options: ['33.3% equity', '25.0% equity', '20.0% equity'],
      correctIdx: 1,
      explanation:
        'Final pot after your call = $200 + $100 + $100 = $400. Required Equity = Call / Final Pot = $100 / $400 = 25.0%!',
    },
    {
      id: 'q-pro-2',
      prompt: 'Your opponent fires a full-pot bet ($150 into $150) on the River. What is your GTO Minimum Defense Frequency (MDF) to stop them profiting with any-two-card bluffs?',
      options: ['66.7% of your range', '50.0% of your range', '33.3% of your range'],
      correctIdx: 1,
      explanation:
        'MDF = Pot / (Pot + Bet) = $150 / ($150 + $150) = 50.0%. Folding more than 50% lets your opponent print automatic profit by bluffing 100% of their missed draws.',
    },
    {
      id: 'q-pro-3',
      prompt: 'How many exact starting combinations of Pocket Aces (AA) exist in a fresh 52-card deck — and how many remain if you hold A♠ K♦?',
      options: [
        '12 combos initially → 6 combos remaining',
        '6 combos initially → 3 combos remaining',
        '4 combos initially → 2 combos remaining',
      ],
      correctIdx: 1,
      explanation:
        'C(4,2) = 6 total combos of AA. Holding one Ace leaves 3 unseen Aces, so C(3,2) = 3 combos remain — blocking 50% of villain’s Pocket Aces!',
    },
  ],
};

const QUICK_SANDBOX_HANDS: { label: string; cards: [Card, Card] }[] = [
  { label: 'A♠ A♥ (Rockets)', cards: [mk(14, 'spades'), mk(14, 'hearts')] },
  { label: 'A♠ K♠ (Big Slick Suited)', cards: [mk(14, 'spades'), mk(13, 'spades')] },
  { label: 'Q♦ Q♣ (Pocket Queens)', cards: [mk(12, 'diamonds'), mk(12, 'clubs')] },
  { label: 'J♥ 10♥ (Suited Connector)', cards: [mk(11, 'hearts'), mk(10, 'hearts')] },
  { label: '7♠ 7♦ (Mid Pair)', cards: [mk(7, 'spades'), mk(7, 'diamonds')] },
  { label: 'A♣ 5♣ (Wheel Blocker)', cards: [mk(14, 'clubs'), mk(5, 'clubs')] },
];

interface PokerTeacherStudioProps {
  initialMode?: TeacherMode;
  onPracticeLive?: () => void;
}

export const PokerTeacherStudio: React.FC<PokerTeacherStudioProps> = ({
  initialMode = 'beginner',
  onPracticeLive,
}) => {
  const [mode, setMode] = useState<TeacherMode>(initialMode);
  const [selectedLessonIdx, setSelectedLessonIdx] = useState(0);
  const [completedIds, setCompletedIds] = useState<string[]>(() => loadCompleted());
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});

  // Pro Math Interactive Sandbox Sliders
  const [potSize, setPotSize] = useState(200);
  const [betSize, setBetSize] = useState(100);
  const [heroEq, setHeroEq] = useState(35);
  const [foldEq, setFoldEq] = useState(45);

  // Live Monte Carlo Hand Tester
  const [sandboxPresetIdx, setSandboxPresetIdx] = useState(1);
  const [sandboxOpps, setSandboxOpps] = useState(2);

  const lessons = LESSONS_BY_MODE[mode];
  const quizzes = QUIZZES_BY_MODE[mode];
  const activeLesson = lessons[selectedLessonIdx] ?? lessons[0];

  const markComplete = (id: string) => {
    if (completedIds.includes(id)) return;
    soundEngine.play('claim');
    const next = [...completedIds, id];
    setCompletedIds(next);
    saveCompleted(next);
  };

  const totalCurriculumItems =
    LESSONS_BY_MODE.beginner.length +
    LESSONS_BY_MODE.intermediate.length +
    LESSONS_BY_MODE.pro_math.length +
    QUIZZES_BY_MODE.beginner.length +
    QUIZZES_BY_MODE.intermediate.length +
    QUIZZES_BY_MODE.pro_math.length;

  const overallPct = Math.min(
    100,
    Math.round((completedIds.length / Math.max(1, totalCurriculumItems)) * 100)
  );

  // Live Pro Math Computations
  const mathMetrics = useMemo(() => {
    const finalCallPot = potSize + betSize * 2;
    const reqEquityPct = (betSize / Math.max(1, finalCallPot)) * 100;
    const callEv = (heroEq / 100) * finalCallPot - betSize;

    const foldRatio = foldEq / 100;
    const callRatio = 1 - foldRatio;
    const betPotIfCalled = potSize + betSize * 2;
    const bluffSemiEv =
      foldRatio * potSize + callRatio * ((heroEq / 100) * betPotIfCalled - betSize);

    const mdfPct = (potSize / Math.max(1, potSize + betSize)) * 100;
    const optimalBluffPct = (betSize / Math.max(1, potSize + 2 * betSize)) * 100;
    const valueToBluff = optimalBluffPct > 0 ? (100 - optimalBluffPct) / optimalBluffPct : 0;

    return {
      reqEquityPct: reqEquityPct.toFixed(1),
      callEv: Math.round(callEv),
      bluffSemiEv: Math.round(bluffSemiEv),
      mdfPct: mdfPct.toFixed(1),
      optimalBluffPct: optimalBluffPct.toFixed(1),
      valueToBluff: valueToBluff.toFixed(1),
    };
  }, [potSize, betSize, heroEq, foldEq]);

  const sandboxResult = useMemo(() => {
    const hand = QUICK_SANDBOX_HANDS[sandboxPresetIdx];
    return estimateLiveHeroEquity({
      heroHole: hand.cards,
      board: [],
      opponentCount: sandboxOpps,
      variant: 'texas_holdem',
      deckType: 'standard',
      iterations: 260,
    });
  }, [sandboxPresetIdx, sandboxOpps]);

  return (
    <div className="flex flex-col gap-5">
      {/* Teacher Header & Overall Mastery Bar */}
      <div className="p-5 rounded-2xl bg-[#070b15]/92 border border-cyan-400/25 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-cyan-400/15 border border-cyan-400/40 flex items-center justify-center shadow-[0_0_24px_rgba(34,211,238,0.2)]">
            <GraduationCap size={22} className="text-cyan-300" />
          </div>
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-cyan-300">
              Royal Interactive Poker Teacher · 3 Skill Tracks
            </div>
            <h3
              className="text-xl font-bold text-white leading-tight mt-0.5"
              style={{ fontFamily: "'Space Grotesk', sans-serif" }}
            >
              Choose Your Starting Track — Zero to GTO Math
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="px-3.5 py-2 rounded-xl bg-black/50 border border-white/10 min-w-[175px]">
            <div className="flex items-center justify-between text-[10px] font-mono mb-1">
              <span className="text-slate-400">COURSE MASTERY</span>
              <span className="text-emerald-300 font-bold">{overallPct}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-cyan-400 to-amber-300 transition-all duration-300"
                style={{ width: `${Math.max(4, overallPct)}%` }}
              />
            </div>
          </div>

          {onPracticeLive && (
            <div className="cyber-btn-wrap">
              <button
                type="button"
                onClick={() => {
                  soundEngine.play('click');
                  onPracticeLive();
                }}
                className="cyber-btn-primary cyber-btn-sm"
              >
                <Play size={13} />
                <span>Practice Live Table</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 3-Mode Track Selector Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {(['beginner', 'intermediate', 'pro_math'] as TeacherMode[]).map((mId) => {
          const meta = MODE_META[mId];
          const active = mode === mId;
          const trackIds = [
            ...LESSONS_BY_MODE[mId].map((l) => l.id),
            ...QUIZZES_BY_MODE[mId].map((q) => q.id),
          ];
          const doneCount = trackIds.filter((id) => completedIds.includes(id)).length;
          return (
            <button
              key={mId}
              type="button"
              onClick={() => {
                soundEngine.play('click');
                setMode(mId);
                setSelectedLessonIdx(0);
              }}
              className={`p-4 rounded-2xl border text-left transition cursor-pointer flex flex-col gap-2 ${
                active
                  ? `${meta.bg} ${meta.border} shadow-[0_14px_36px_rgba(0,0,0,0.5)]`
                  : 'bg-[#080c16]/80 border-white/10 hover:border-white/25'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`font-mono text-[9.5px] font-bold tracking-widest ${meta.accent}`}>
                  {meta.badge}
                </span>
                <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-black/50 text-slate-300 border border-white/10">
                  {doneCount}/{trackIds.length}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {meta.icon}
                <span className="text-base font-bold text-white">{meta.title}</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">{meta.subtitle}</p>
            </button>
          );
        })}
      </div>

      {/* Main Split Lesson Classroom */}
      <div className="grid grid-cols-1 lg:grid-cols-[270px_1fr] gap-4">
        {/* Left Lesson Syllabus */}
        <div className="flex flex-col gap-2">
          <div className="text-[10px] font-mono uppercase tracking-widest text-slate-400 px-1">
            {MODE_META[mode].title} Syllabus
          </div>
          {lessons.map((l, idx) => {
            const isSel = idx === selectedLessonIdx;
            const isDone = completedIds.includes(l.id);
            return (
              <button
                key={l.id}
                type="button"
                onClick={() => {
                  soundEngine.play('click');
                  setSelectedLessonIdx(idx);
                }}
                className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-center justify-between gap-2 ${
                  isSel
                    ? 'bg-cyan-400/15 border-cyan-400/60 text-white'
                    : 'bg-[#080c16]/80 border-white/10 text-slate-300 hover:border-white/25'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-[9.5px] font-mono text-cyan-300">{l.tag}</div>
                  <div className="text-xs font-bold leading-snug line-clamp-2 mt-0.5">{l.title}</div>
                </div>
                {isDone ? (
                  <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
                ) : (
                  <ChevronRight size={14} className="text-slate-500 shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {/* Right Active Lesson Detail */}
        <div className="p-5 rounded-2xl bg-[#080c16]/90 border border-white/12 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <span className="text-[10px] font-mono font-bold tracking-widest text-cyan-300 uppercase">
                {activeLesson.tag} · {MODE_META[mode].title}
              </span>
              <h4
                className="text-xl font-bold text-white mt-0.5"
                style={{ fontFamily: "'Space Grotesk', sans-serif" }}
              >
                {activeLesson.title}
              </h4>
            </div>

            <button
              type="button"
              onClick={() => markComplete(activeLesson.id)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition ${
                completedIds.includes(activeLesson.id)
                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                  : 'bg-white/[0.05] border-white/15 text-slate-200 hover:border-cyan-400/55'
              }`}
            >
              <CheckCircle2 size={14} />
              <span>
                {completedIds.includes(activeLesson.id) ? 'Lesson Completed' : 'Mark Completed'}
              </span>
            </button>
          </div>

          <p className="text-sm text-slate-300 leading-relaxed">{activeLesson.summary}</p>

          {activeLesson.formula && (
            <div className="p-3.5 rounded-xl bg-amber-400/10 border border-amber-400/35 font-mono text-xs sm:text-sm font-bold text-amber-200 text-center">
              {activeLesson.formula}
            </div>
          )}

          {activeLesson.exampleCards && (
            <div className="p-3.5 rounded-xl bg-black/45 border border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                {activeLesson.exampleCards.map((c) => (
                  <PlayingCard key={c.id} card={c} size="xs" />
                ))}
              </div>
              {activeLesson.exampleLabel && (
                <span className="text-xs font-semibold text-cyan-200">
                  {activeLesson.exampleLabel}
                </span>
              )}
            </div>
          )}

          <ul className="flex flex-col gap-2">
            {activeLesson.bullets.map((b, i) => (
              <li
                key={i}
                className="flex items-start gap-2.5 p-3 rounded-xl bg-white/[0.03] border border-white/[0.07] text-xs text-slate-200 leading-relaxed"
              >
                <span className="w-5 h-5 rounded-md bg-cyan-400/15 text-cyan-300 font-mono text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {i + 1}
                </span>
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* MODE 3 EXCLUSIVE: LIVE INTERACTIVE PRO MATH & MONTE CARLO LAB */}
      {mode === 'pro_math' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Interactive EV / Pot Odds / MDF / Bluff Ratio Calculator */}
          <div className="p-5 rounded-2xl bg-[#070b15]/92 border border-amber-400/30 flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <Calculator size={16} className="text-amber-300" />
              <h4 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                Interactive EV, Pot Odds &amp; GTO MDF Lab
              </h4>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="flex flex-col gap-1">
                <span className="flex justify-between font-mono text-[11px] text-slate-400">
                  <span>Pot Size</span>
                  <strong className="text-white">${potSize}</strong>
                </span>
                <input
                  type="range"
                  min={50}
                  max={2000}
                  step={25}
                  value={potSize}
                  onChange={(e) => setPotSize(Number(e.target.value))}
                  className="accent-cyan-400 cursor-pointer"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="flex justify-between font-mono text-[11px] text-slate-400">
                  <span>Bet / Call Size</span>
                  <strong className="text-white">${betSize}</strong>
                </span>
                <input
                  type="range"
                  min={25}
                  max={2000}
                  step={25}
                  value={betSize}
                  onChange={(e) => setBetSize(Number(e.target.value))}
                  className="accent-cyan-400 cursor-pointer"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="flex justify-between font-mono text-[11px] text-slate-400">
                  <span>Your Hand Equity</span>
                  <strong className="text-emerald-300">{heroEq}%</strong>
                </span>
                <input
                  type="range"
                  min={5}
                  max={95}
                  step={1}
                  value={heroEq}
                  onChange={(e) => setHeroEq(Number(e.target.value))}
                  className="accent-emerald-400 cursor-pointer"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="flex justify-between font-mono text-[11px] text-slate-400">
                  <span>Villain Fold Equity</span>
                  <strong className="text-amber-300">{foldEq}%</strong>
                </span>
                <input
                  type="range"
                  min={0}
                  max={85}
                  step={1}
                  value={foldEq}
                  onChange={(e) => setFoldEq(Number(e.target.value))}
                  className="accent-amber-400 cursor-pointer"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-xl bg-black/50 border border-white/10">
                <div className="text-[9.5px] font-mono text-slate-400">BREAK-EVEN POT ODDS</div>
                <div className="font-mono text-lg font-black text-cyan-300 mt-0.5">
                  {mathMetrics.reqEquityPct}%
                </div>
                <div
                  className={`text-[10.5px] font-mono font-bold mt-0.5 ${
                    mathMetrics.callEv >= 0 ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  Call EV: {mathMetrics.callEv >= 0 ? '+' : '-'}$
                  {Math.abs(mathMetrics.callEv)}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-black/50 border border-white/10">
                <div className="text-[9.5px] font-mono text-slate-400">SEMI-BLUFF / BET EV</div>
                <div
                  className={`font-mono text-lg font-black mt-0.5 ${
                    mathMetrics.bluffSemiEv >= 0 ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  {mathMetrics.bluffSemiEv >= 0 ? '+' : '-'}$
                  {Math.abs(mathMetrics.bluffSemiEv)}
                </div>
                <div className="text-[10.5px] font-mono text-slate-400 mt-0.5">
                  With {foldEq}% fold equity
                </div>
              </div>

              <div className="p-3 rounded-xl bg-black/50 border border-white/10">
                <div className="text-[9.5px] font-mono text-slate-400">GTO MDF (DEFEND %)</div>
                <div className="font-mono text-lg font-black text-amber-300 mt-0.5">
                  {mathMetrics.mdfPct}%
                </div>
                <div className="text-[10px] text-slate-400">Min range to continue</div>
              </div>

              <div className="p-3 rounded-xl bg-black/50 border border-white/10">
                <div className="text-[9.5px] font-mono text-slate-400">OPTIMAL BLUFF SHARE</div>
                <div className="font-mono text-lg font-black text-indigo-300 mt-0.5">
                  {mathMetrics.optimalBluffPct}%
                </div>
                <div className="text-[10px] text-slate-400">
                  {mathMetrics.valueToBluff} value : 1 bluff
                </div>
              </div>
            </div>
          </div>

          {/* Live Monte Carlo Hand Equity Simulator */}
          <div className="p-5 rounded-2xl bg-[#070b15]/92 border border-cyan-400/30 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Cpu size={16} className="text-cyan-300" />
                <h4 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                  Live Monte Carlo Equity Sandbox
                </h4>
              </div>
              <span className="text-[10px] font-mono text-cyan-300 px-2 py-0.5 rounded bg-cyan-400/10 border border-cyan-400/30">
                260 ROLLOUTS
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {QUICK_SANDBOX_HANDS.map((h, i) => (
                <button
                  key={h.label}
                  type="button"
                  onClick={() => {
                    soundEngine.play('click');
                    setSandboxPresetIdx(i);
                  }}
                  className={`px-2.5 py-2 rounded-xl border text-left text-[11px] font-bold transition cursor-pointer ${
                    sandboxPresetIdx === i
                      ? 'bg-cyan-400/18 border-cyan-400 text-white'
                      : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  {h.label}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-mono text-slate-400">Active Opponents:</span>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      setSandboxOpps(cnt);
                    }}
                    className={`w-8 h-8 rounded-lg border font-mono text-xs font-bold cursor-pointer ${
                      sandboxOpps === cnt
                        ? 'bg-cyan-400/20 border-cyan-400 text-cyan-200'
                        : 'bg-white/[0.04] border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    {cnt}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-black/50 border border-white/10 flex items-center justify-between gap-4">
              <div className="flex items-center gap-1.5">
                {QUICK_SANDBOX_HANDS[sandboxPresetIdx].cards.map((c) => (
                  <PlayingCard key={c.id} card={c} size="sm" />
                ))}
              </div>
              {sandboxResult && (
                <div className="flex-1 text-right">
                  <div className="text-[10px] font-mono text-slate-400 uppercase">
                    Estimated Pre-Flop Equity vs {sandboxOpps} Random Hand{sandboxOpps > 1 ? 's' : ''}
                  </div>
                  <div className="font-mono text-3xl font-black text-emerald-300 mt-0.5">
                    {sandboxResult.equityPct}%
                  </div>
                  <div className="text-[11px] font-mono text-slate-400">
                    Win {sandboxResult.winPct}% · Tie {sandboxResult.tiePct}%
                  </div>
                </div>
              )}
            </div>

            <p className="text-[11px] text-slate-400 leading-relaxed">
              Notice how Pocket Aces drop from ~85% heads-up to ~49% against 5 opponents! Multi-way pots dramatically compress single-pair equity — raise big preflop to isolate.
            </p>
          </div>
        </div>
      )}

      {/* Interactive Mastery Quiz for Active Mode */}
      <div className="p-5 rounded-2xl bg-[#080c16]/90 border border-white/12 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award size={16} className="text-amber-300" />
            <h4 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
              {MODE_META[mode].title} · Mastery Drills
            </h4>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Answer all 3 to master this track
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          {quizzes.map((q, qIdx) => {
            const chosen = quizAnswers[q.id];
            const answered = chosen !== undefined;
            const correct = chosen === q.correctIdx;

            return (
              <div
                key={q.id}
                className="p-4 rounded-xl bg-black/45 border border-white/10 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between text-[10px] font-mono text-cyan-300">
                  <span>DRILL #{qIdx + 1}</span>
                  {answered &&
                    (correct ? (
                      <span className="inline-flex items-center gap-1 text-emerald-300 font-bold">
                        <CheckCircle2 size={12} /> CORRECT
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-rose-300 font-bold">
                        <XCircle size={12} /> TRY AGAIN
                      </span>
                    ))}
                </div>

                <p className="text-xs font-semibold text-white leading-relaxed">{q.prompt}</p>

                {q.cards && (
                  <div className="flex items-center gap-1 flex-wrap">
                    {q.cards.map((c) => (
                      <PlayingCard key={c.id} card={c} size="xs" />
                    ))}
                  </div>
                )}

                <div className="flex flex-col gap-1.5">
                  {q.options.map((opt, optIdx) => {
                    const isPicked = chosen === optIdx;
                    const isRight = optIdx === q.correctIdx;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setQuizAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
                          if (optIdx === q.correctIdx) {
                            markComplete(q.id);
                          } else {
                            soundEngine.play('fold');
                          }
                        }}
                        className={`px-3 py-2 rounded-lg border text-left text-[11px] font-medium transition cursor-pointer ${
                          isPicked
                            ? isRight
                              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                              : 'bg-rose-500/20 border-rose-400 text-rose-100'
                            : 'bg-white/[0.03] border-white/10 text-slate-300 hover:border-cyan-400/45'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {answered && (
                  <div className="p-2.5 rounded-lg bg-cyan-400/10 border border-cyan-400/25 text-[11px] text-slate-200 leading-relaxed flex items-start gap-1.5">
                    <Sparkles size={12} className="text-cyan-300 shrink-0 mt-0.5" />
                    <span>{q.explanation}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
