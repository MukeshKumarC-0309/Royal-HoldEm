import React, { useState } from 'react';
import { Award, CheckCircle2, ChevronRight, GraduationCap, RotateCcw, Sparkles, XCircle } from 'lucide-react';
import type { Card, Rank, Suit } from '@shared/types';
import { soundEngine } from '../utils/soundEngine';
import { PlayingCard } from './PlayingCard';

interface StreetChoice {
  label: string;
  grade: 'A+' | 'B' | 'C' | 'BLUNDER';
  evLossBB: number;
  feedback: string;
}

interface StreetStep {
  street: 'FLOP' | 'TURN' | 'RIVER';
  board: Card[];
  potBB: number;
  situation: string;
  choices: StreetChoice[];
}

interface PlaythroughSpot {
  id: string;
  title: string;
  stakes: string;
  heroPos: string;
  villainPos: string;
  heroCards: [Card, Card];
  steps: StreetStep[];
}

const mk = (rank: Rank, suit: Suit): Card => ({
  rank,
  suit,
  id: `${rank === 14 ? 'A' : rank === 13 ? 'K' : rank === 12 ? 'Q' : rank === 11 ? 'J' : rank}${suit[0]}`,
});

const SPOTS: PlaythroughSpot[] = [
  {
    id: 'overpair-wet',
    title: 'Pocket Queens on Wet Broadway vs BB Check-Raise',
    stakes: '100 BB Cash · 6-Max',
    heroPos: 'BTN',
    villainPos: 'BB',
    heroCards: [mk(12, 'spades'), mk(12, 'diamonds')],
    steps: [
      {
        street: 'FLOP',
        board: [mk(11, 'hearts'), mk(9, 'hearts'), mk(4, 'clubs')],
        potBB: 6.5,
        situation: 'You opened BTN, BB called. BB checks on J♥ 9♥ 4♣. What is the highest-EV C-bet sizing?',
        choices: [
          {
            label: 'Bet 75% Pot (4.8 BB)',
            grade: 'A+',
            evLossBB: 0,
            feedback: 'Optimal! On wet dynamic boards with an overpair, polarized 66–75% sizing charges flush/straight draws and builds the pot for value.',
          },
          {
            label: 'Bet 25% Pot (1.6 BB)',
            grade: 'B',
            evLossBB: -0.35,
            feedback: 'Playable, but lets Villain realize equity far too cheaply with gutshots, Jx, and heart draws.',
          },
          {
            label: 'Check Back',
            grade: 'BLUNDER',
            evLossBB: -1.45,
            feedback: 'Huge value missed & massive equity denial forfeited on a draw-heavy board.',
          },
        ],
      },
      {
        street: 'TURN',
        board: [mk(11, 'hearts'), mk(9, 'hearts'), mk(4, 'clubs'), mk(2, 'spades')],
        potBB: 16.1,
        situation: 'BB calls Flop. Turn is a pure brick 2♠. BB checks again. Your move?',
        choices: [
          {
            label: 'Barrel 75% Pot (12 BB)',
            grade: 'A+',
            evLossBB: 0,
            feedback: 'Textbook! 2♠ changes nothing — BB still holds tons of Jx, 9x, QT, and heart draws that must pay off a hefty turn barrel.',
          },
          {
            label: 'Check Back for Pot Control',
            grade: 'C',
            evLossBB: -1.1,
            feedback: 'Giving a free river card lets 12–15 out draws realize equity for $0 when you hold a commanding value lead.',
          },
          {
            label: 'Overbet Shove 85 BB',
            grade: 'B',
            evLossBB: -0.65,
            feedback: 'Slightly too polar for one pair — isolates you against sets/two-pairs while folding out Jx value targets.',
          },
        ],
      },
      {
        street: 'RIVER',
        board: [mk(11, 'hearts'), mk(9, 'hearts'), mk(4, 'clubs'), mk(2, 'spades'), mk(5, 'diamonds')],
        potBB: 40.1,
        situation: 'BB calls Turn. River bricks 5♦ (all flush & straight draws brick!). BB checks. Final action?',
        choices: [
          {
            label: 'Value Bet 50% Pot (20 BB)',
            grade: 'A+',
            evLossBB: 0,
            feedback: 'Pure GTO print! Every heart draw missed and BB’s KJ/AJ/QJ bluff-catchers will hero-call a 50% sizing at high frequency.',
          },
          {
            label: 'Check Back',
            grade: 'C',
            evLossBB: -1.8,
            feedback: 'Way too passive on a complete brick runout — leaves massive thin value on the table against Jx.',
          },
          {
            label: 'Min-Bet 1 BB',
            grade: 'BLUNDER',
            evLossBB: -1.5,
            feedback: 'Forfeits huge value from Jx hands that were happily calling 15–20 BB.',
          },
        ],
      },
    ],
  },
  {
    id: 'nfd-semibluff',
    title: 'Ace-High Nut Flush Draw OOP Semi-Bluff Line',
    stakes: '100 BB Cash · 3-Bet Pot',
    heroPos: 'SB',
    villainPos: 'CO',
    heroCards: [mk(14, 'spades'), mk(5, 'spades')],
    steps: [
      {
        street: 'FLOP',
        board: [mk(13, 'spades'), mk(8, 'spades'), mk(3, 'diamonds')],
        potBB: 20,
        situation: 'You 3-bet SB, CO called. You flop the Nut Flush Draw + backdoor wheel on K♠ 8♠ 3♦.',
        choices: [
          {
            label: 'C-Bet 33% Pot (6.6 BB)',
            grade: 'A+',
            evLossBB: 0,
            feedback: 'Solver staple! In 3-bet pots on K-high boards you own huge range advantage — a 33% C-bet denies equity and builds a stack-off pot if you drill a spade.',
          },
          {
            label: 'Check-Fold',
            grade: 'BLUNDER',
            evLossBB: -3.2,
            feedback: 'Never fold the Nut Flush Draw + Ace overcard (~42% equity against Top Pair!).',
          },
          {
            label: 'Open Shove 90 BB',
            grade: 'C',
            evLossBB: -1.9,
            feedback: 'Way too big for a 20 BB pot — folds out everything you beat and only gets snapped by Kx/sets.',
          },
        ],
      },
      {
        street: 'TURN',
        board: [mk(13, 'spades'), mk(8, 'spades'), mk(3, 'diamonds'), mk(10, 'clubs')],
        potBB: 33.2,
        situation: 'CO calls Flop. Turn is 10♣ (still 9 clean nut spade outs + 3 Ace outs). Best Turn play?',
        choices: [
          {
            label: 'Barrel 66% Pot (22 BB)',
            grade: 'A+',
            evLossBB: 0,
            feedback: 'Elite semi-bluff! You fold out 99/JJ/QQ/8x immediately (high fold equity) while retaining ~25% live nut equity when called.',
          },
          {
            label: 'Check-Call Small',
            grade: 'B',
            evLossBB: -0.45,
            feedback: 'Fine mix at low frequency, though betting maximizes fold equity against CO’s capped medium pairs.',
          },
          {
            label: 'Check-Fold',
            grade: 'BLUNDER',
            evLossBB: -2.6,
            feedback: 'Massive leak folding nut draws with Ace-high equity.',
          },
        ],
      },
      {
        street: 'RIVER',
        board: [mk(13, 'spades'), mk(8, 'spades'), mk(3, 'diamonds'), mk(10, 'clubs'), mk(4, 'hearts')],
        potBB: 77.2,
        situation: 'CO calls Turn. River bricks 4♥. You hold Ace-high, but A♠ blocks 100% of CO’s Nut Flushes & missed spades!',
        choices: [
          {
            label: 'Triple-Barrel All-In Bluff (60 BB)',
            grade: 'A+',
            evLossBB: 0,
            feedback: 'Masterclass blocker bluff! Holding A♠ removes CO’s best spade draws/calls while representing AA/KK/AK — forcing KQ/KJ/TT into a brutal bluff-catch spot.',
          },
          {
            label: 'Give Up & Check-Fold',
            grade: 'B',
            evLossBB: -0.55,
            feedback: 'Acceptable against ultra-sticky calling stations, but gives up +EV against balanced regulars.',
          },
          {
            label: 'Bet 15% Pot (11 BB)',
            grade: 'BLUNDER',
            evLossBB: -2.1,
            feedback: 'Tiny river bluffs fold out literally zero pairs — polarize big or give up.',
          },
        ],
      },
    ],
  },
  {
    id: 'thin-river-value',
    title: 'Top Pair Good Kicker Facing River Value Decision',
    stakes: '100 BB Cash · SRP',
    heroPos: 'CO',
    villainPos: 'BB',
    heroCards: [mk(14, 'hearts'), mk(12, 'clubs')],
    steps: [
      {
        street: 'FLOP',
        board: [mk(12, 'diamonds'), mk(7, 'clubs'), mk(2, 'spades')],
        potBB: 6.5,
        situation: 'Dry Q♦ 7♣ 2♠ rainbow flop. BB checks to your CO open. Best Flop action?',
        choices: [
          {
            label: 'Bet 33% Pot (2.2 BB)',
            grade: 'A+',
            evLossBB: 0,
            feedback: 'Clean range C-bet on dry rainbow Q-high texture — gets calls from QJ, QT, 7x, 88–JJ, and backdoors.',
          },
          {
            label: 'Check Back',
            grade: 'B',
            evLossBB: -0.4,
            feedback: 'Occasionally used for trap protection, but AQ is too strong to miss 3 streets of value.',
          },
          {
            label: 'Bet 150% Overbet',
            grade: 'C',
            evLossBB: -0.9,
            feedback: 'Too polarized on a static dry flop — folds out worse Qx and 7x unnecessarily.',
          },
        ],
      },
      {
        street: 'TURN',
        board: [mk(12, 'diamonds'), mk(7, 'clubs'), mk(2, 'spades'), mk(4, 'hearts')],
        potBB: 10.9,
        situation: 'BB calls Flop. Turn 4♥ is an ultra-safe brick. BB checks.',
        choices: [
          {
            label: 'Bet 75% Pot (8.2 BB)',
            grade: 'A+',
            evLossBB: 0,
            feedback: 'Perfect turn sizing! Charges all KQ/QJ/QT/88-JJ hands while building the pot for a profitable river value bet.',
          },
          {
            label: 'Check Back',
            grade: 'C',
            evLossBB: -1.15,
            feedback: 'Too nitty — AQ is crushing BB’s flop-calling range on Q-7-2-4.',
          },
          {
            label: 'Bet 20% Pot',
            grade: 'B',
            evLossBB: -0.5,
            feedback: 'Under-extracts value from sticky Qx and pocket pairs.',
          },
        ],
      },
      {
        street: 'RIVER',
        board: [mk(12, 'diamonds'), mk(7, 'clubs'), mk(2, 'spades'), mk(4, 'hearts'), mk(9, 'diamonds')],
        potBB: 27.3,
        situation: 'BB calls Turn. River is 9♦ (only 99/Q9 improved). BB checks a 3rd time.',
        choices: [
          {
            label: 'Thin Value Bet 66% Pot (18 BB)',
            grade: 'A+',
            evLossBB: 0,
            feedback: 'Crushing thin value! BB’s range is still packed with KQ, QJ, QT, Q8, TT, JJ that cannot fold to 66% pot.',
          },
          {
            label: 'Check Back Safely',
            grade: 'C',
            evLossBB: -1.35,
            feedback: 'Missing thin river value bets is the #1 win-rate leak among intermediate players.',
          },
          {
            label: 'All-In 250% Overbet',
            grade: 'B',
            evLossBB: -0.7,
            feedback: 'Slightly thin for 250% pot — starts folding out QJ/QT while getting snapped by two pairs/sets.',
          },
        ],
      },
    ],
  },
];

interface StreetCoachSimProps {
  onAwardXp?: (xp: number) => void;
}

export const StreetCoachSim: React.FC<StreetCoachSimProps> = ({ onAwardXp }) => {
  const [spotIdx, setSpotIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [pickedChoice, setPickedChoice] = useState<StreetChoice | null>(null);
  const [totalEvLoss, setTotalEvLoss] = useState(0);
  const [perfectStreets, setPerfectStreets] = useState(0);
  const [completedStreets, setCompletedStreets] = useState(0);

  const spot = SPOTS[spotIdx] ?? SPOTS[0];
  const step = spot.steps[stepIdx] ?? spot.steps[0];
  const isFinalStep = stepIdx >= spot.steps.length - 1;

  const choose = (choice: StreetChoice) => {
    if (pickedChoice) return;
    setPickedChoice(choice);
    setCompletedStreets((n) => n + 1);
    setTotalEvLoss((v) => Number((v + choice.evLossBB).toFixed(2)));
    if (choice.grade === 'A+') {
      soundEngine.play('claim');
      setPerfectStreets((n) => n + 1);
      onAwardXp?.(35);
    } else if (choice.grade === 'B') {
      soundEngine.play('check');
      onAwardXp?.(15);
    } else {
      soundEngine.play('fold');
    }
  };

  const nextStreet = () => {
    soundEngine.play('deal');
    setPickedChoice(null);
    if (!isFinalStep) {
      setStepIdx((i) => i + 1);
    } else {
      setSpotIdx((i) => (i + 1) % SPOTS.length);
      setStepIdx(0);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Header + Spot Switcher */}
      <div className="p-5 rounded-2xl bg-[#080c16]/90 border border-cyan-400/25 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[10.5px] font-mono uppercase tracking-[0.2em] text-cyan-300 font-bold inline-flex items-center gap-1.5">
            <GraduationCap size={13} /> Multi-Street Flop → Turn → River GTO Simulator
          </span>
          <h3
            className="text-xl font-bold text-white mt-0.5"
            style={{ fontFamily: "'Space Grotesk', sans-serif" }}
          >
            Interactive Playthrough Coach
          </h3>
        </div>

        <div className="flex items-center gap-3 font-mono text-xs">
          <div className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-200">
            A+ Accuracy: <strong>{perfectStreets}/{completedStreets || 1}</strong>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200">
            Net EV Loss: <strong>{totalEvLoss.toFixed(2)} BB</strong>
          </div>
        </div>
      </div>

      {/* Scenario Selector */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        {SPOTS.map((s, idx) => (
          <button
            key={s.id}
            type="button"
            onClick={() => {
              soundEngine.play('click');
              setSpotIdx(idx);
              setStepIdx(0);
              setPickedChoice(null);
            }}
            className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
              idx === spotIdx
                ? 'bg-cyan-400/15 border-cyan-400 text-white'
                : 'bg-[#080c16]/80 border-white/10 text-slate-400 hover:border-white/25 hover:text-white'
            }`}
          >
            <div className="font-mono text-[10px] text-cyan-300 font-bold">{s.stakes}</div>
            <div className="text-xs font-bold mt-0.5">{s.title}</div>
          </button>
        ))}
      </div>

      {/* Active Multi-Street Table Arena */}
      <div className="p-6 rounded-2xl bg-gradient-to-b from-[#071a1a]/90 to-[#060b16]/95 border border-emerald-400/25 flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-cyan-400/20 border border-cyan-400/50 font-mono text-xs font-black text-cyan-200">
              {step.street}
            </span>
            <span className="font-mono text-xs text-amber-300 font-bold">
              POT: {step.potBB} BB
            </span>
            <span className="text-xs text-slate-400">
              Hero ({spot.heroPos}) vs Villain ({spot.villainPos})
            </span>
          </div>

          <div className="flex items-center gap-1.5 font-mono text-[10px]">
            {(['FLOP', 'TURN', 'RIVER'] as const).map((st, idx) => (
              <span
                key={st}
                className={`px-2 py-0.5 rounded border ${
                  idx === stepIdx
                    ? 'bg-amber-400/20 border-amber-400 text-amber-200 font-bold'
                    : idx < stepIdx
                    ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                    : 'bg-black/40 border-white/10 text-slate-500'
                }`}
              >
                {st}
              </span>
            ))}
          </div>
        </div>

        {/* Visual Cards */}
        <div className="flex flex-wrap items-center justify-around gap-6 py-2">
          <div className="flex flex-col items-center gap-3">
            <span className="font-mono text-[10px] uppercase tracking-widest text-slate-400">
              Community Board
            </span>
            <div className="flex items-center gap-2 flex-wrap justify-center pt-1">
              {step.board.map((c) => (
                <PlayingCard key={c.id} card={c} size="sm" />
              ))}
            </div>
          </div>

          <div className="flex flex-col items-center gap-3">
            <span className="font-mono text-[10px] uppercase tracking-widest text-cyan-300">
              Hero Hole Cards ({spot.heroPos})
            </span>
            <div className="flex items-center gap-2 pt-3">
              {spot.heroCards.map((c) => (
                <PlayingCard key={c.id} card={c} size="sm" highlighted />
              ))}
            </div>
          </div>
        </div>

        <p className="text-sm font-semibold text-white text-center bg-black/40 border border-white/10 rounded-xl px-4 py-3">
          {step.situation}
        </p>

        {/* Action Choices */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {step.choices.map((c) => {
            const isPicked = pickedChoice?.label === c.label;
            const reveal = Boolean(pickedChoice);
            const gradeTone =
              c.grade === 'A+'
                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                : c.grade === 'B'
                ? 'border-amber-400 bg-amber-500/15 text-amber-100'
                : 'border-rose-400 bg-rose-500/15 text-rose-100';
            return (
              <button
                key={c.label}
                type="button"
                disabled={reveal}
                onClick={() => choose(c)}
                className={`p-3.5 rounded-xl border text-left transition flex flex-col gap-1.5 ${
                  reveal
                    ? isPicked
                      ? `${gradeTone} ring-2 ring-white`
                      : c.grade === 'A+'
                      ? 'border-emerald-400/60 bg-emerald-500/10 text-emerald-200'
                      : 'border-white/10 bg-black/30 text-slate-400 opacity-60'
                    : 'bg-white/[0.04] border-white/15 hover:border-cyan-400 hover:bg-cyan-400/10 text-white cursor-pointer'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold">{c.label}</span>
                  {reveal && (
                    <span className="font-mono text-[10px] font-black px-1.5 py-0.5 rounded bg-black/50">
                      {c.grade} ({c.evLossBB === 0 ? '0.00' : c.evLossBB} BB)
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* GTO Coach Feedback Box */}
        {pickedChoice && (
          <div className="p-4 rounded-xl bg-black/55 border border-cyan-400/40 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-2.5 flex-1 min-w-[240px]">
              {pickedChoice.grade === 'A+' ? (
                <CheckCircle2 size={18} className="text-emerald-400 shrink-0 mt-0.5" />
              ) : pickedChoice.grade === 'B' ? (
                <Sparkles size={18} className="text-amber-300 shrink-0 mt-0.5" />
              ) : (
                <XCircle size={18} className="text-rose-400 shrink-0 mt-0.5" />
              )}
              <div>
                <div className="text-xs font-bold text-white flex items-center gap-2">
                  <span>Grade: {pickedChoice.grade}</span>
                  <span className="font-mono text-[11px] text-cyan-300">
                    EV Delta: {pickedChoice.evLossBB.toFixed(2)} BB
                  </span>
                  {pickedChoice.grade === 'A+' && (
                    <span className="text-[10px] font-mono text-emerald-300 inline-flex items-center gap-0.5">
                      <Award size={11} /> +35 VIP XP
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  {pickedChoice.feedback}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={nextStreet}
              className="cyber-btn-primary cyber-btn-sm shrink-0"
            >
              <span>{isFinalStep ? 'Next Scenario' : 'Advance Street'}</span>
              {isFinalStep ? <RotateCcw size={13} /> : <ChevronRight size={14} />}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
