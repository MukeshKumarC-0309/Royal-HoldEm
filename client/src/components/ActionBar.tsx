import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Clock,
  Coffee,
  Coins,
  Eye,
  Flame,
  Minus,
  Play,
  Plus,
  RotateCcw,
  ShieldCheck,
  Skull,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type { PlayerActionType, TableState } from '@shared/types';
import { soundEngine } from '../utils/soundEngine';
import { HandRankCheatSheet } from './HandRankCheatSheet';

interface ActionBarProps {
  state: TableState;
  customBetPresets?: [number, number, number];
  confirmAllIn?: boolean;
  showHandStrength?: boolean;
  autoTopUp?: boolean;
  turnSoundAlert?: boolean;
  onAction: (action: PlayerActionType, amount?: number) => void;
  onStartHand: () => void;
  onResetTournament: () => void;
  onRabbitHunt: () => void;
  onRebuy: () => void;
  onTopUp?: () => void;
  onToggleSitOut?: () => void;
  onClaimEvCashout?: () => void;
  onUseTimeBank?: () => void;
  onShowCards?: () => void;
}

type PreActionMode = null | 'check_fold' | 'check' | 'call_any';

export const ActionBar: React.FC<ActionBarProps> = ({
  state,
  customBetPresets = [33, 66, 100],
  confirmAllIn = false,
  showHandStrength = true,
  autoTopUp = false,
  turnSoundAlert = true,
  onAction,
  onStartHand,
  onResetTournament,
  onRabbitHunt,
  onRebuy,
  onTopUp,
  onToggleSitOut,
  onClaimEvCashout,
  onUseTimeBank,
  onShowCards,
}) => {
  const hero = state.yourSeatIndex >= 0 ? state.seats[state.yourSeatIndex] : null;
  const isMyTurn =
    Boolean(hero) &&
    !hero?.eliminated &&
    state.activeSeatIndex === state.yourSeatIndex &&
    state.phase !== 'WAITING' &&
    state.phase !== 'DISCARD' &&
    state.phase !== 'SHOWDOWN';

  const isPotLimit = state.effectiveBettingStructure === 'pot_limit';
  const isAllInOrFold = state.effectiveBettingStructure === 'all_in_fold';
  const toCall = hero ? Math.max(0, state.currentBet - hero.currentBet) : 0;
  const stackMax = hero ? hero.currentBet + hero.chips : 0;
  const maxTotalBet =
    hero && isMyTurn && state.maxBetForActive !== null
      ? Math.min(stackMax, state.maxBetForActive)
      : stackMax;
  const minBetTarget = useMemo(() => {
    if (!hero) return 0;
    const raw =
      state.currentBet === 0
        ? state.effectiveBigBlind
        : state.currentBet + state.minRaise;
    return Math.min(raw, maxTotalBet);
  }, [hero, state.currentBet, state.minRaise, state.effectiveBigBlind, maxTotalBet]);

  const canRaise = Boolean(
    hero && !isAllInOrFold && maxTotalBet > state.currentBet && hero.chips > toCall
  );
  const stepSize = Math.max(5, state.effectiveSmallBlind);
  const [betAmount, setBetAmount] = useState<number>(minBetTarget);
  const [editingBet, setEditingBet] = useState(false);
  const [betDraft, setBetDraft] = useState('');
  const [betUnitBB, setBetUnitBB] = useState(false);
  const [preAction, setPreAction] = useState<PreActionMode>(null);
  const [pendingAllIn, setPendingAllIn] = useState(false);
  const [riffleCount, setRiffleCount] = useState(0);
  const [riffling, setRiffling] = useState(false);
  const [ranksOpen, setRanksOpen] = useState(false);
  const [turnPct, setTurnPct] = useState(100);

  // Phase 4: Smooth Live Active-Turn Countdown Laser across Top of Broadcast Cockpit
  useEffect(() => {
    if (!isMyTurn || !state.turnDeadline) {
      setTurnPct(100);
      return;
    }
    const totalMs = Math.max(5000, state.settings.turnTimeoutSec * 1000);
    const update = () => {
      const rem = Math.max(0, (state.turnDeadline ?? 0) - Date.now());
      setTurnPct(Math.min(100, (rem / totalMs) * 100));
    };
    update();
    const id = window.setInterval(update, 100);
    return () => window.clearInterval(id);
  }, [isMyTurn, state.turnDeadline, state.settings.turnTimeoutSec]);

  const handleRiffleFidget = () => {
    soundEngine.playChipRiffle();
    setRiffleCount((n) => n + 1);
    setRiffling(true);
    window.setTimeout(() => setRiffling(false), 380);
  };

  // QoL Phase 11: Auto Top-Up between hands when stack dips below 60% of starting chips
  useEffect(() => {
    if (!autoTopUp || !state.canTopUp || !onTopUp || !hero) return;
    if (hero.chips >= state.settings.startingChips * 0.6) return;
    const t = window.setTimeout(() => onTopUp(), 900);
    return () => window.clearTimeout(t);
  }, [autoTopUp, state.canTopUp, state.handNumber, state.phase, hero, state.settings.startingChips, onTopUp]);

  // QoL Phase 12: Turn Countdown Tick in final 5 seconds
  useEffect(() => {
    if (!isMyTurn || !turnSoundAlert || !state.turnDeadline) return;
    const interval = window.setInterval(() => {
      const rem = (state.turnDeadline ?? 0) - Date.now();
      if (rem > 0 && rem <= 5200) {
        soundEngine.play('click');
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isMyTurn, turnSoundAlert, state.turnDeadline]);

  useEffect(() => {
    setBetAmount(minBetTarget);
    setEditingBet(false);
    setPendingAllIn(false);
  }, [minBetTarget, state.handNumber, state.phase, state.activeSeatIndex]);

  useEffect(() => {
    if (!pendingAllIn) return;
    const t = window.setTimeout(() => setPendingAllIn(false), 3000);
    return () => window.clearTimeout(t);
  }, [pendingAllIn]);

  const triggerAllIn = () => {
    if (confirmAllIn && !pendingAllIn) {
      soundEngine.play('click');
      setPendingAllIn(true);
      return;
    }
    setPendingAllIn(false);
    onAction('all-in');
  };

  // Reset pre-action on new hand or showdown
  useEffect(() => {
    setPreAction(null);
  }, [state.handNumber, state.phase]);

  // Auto-fire selected Pre-Action when Hero's turn arrives
  useEffect(() => {
    if (!isMyTurn || !preAction || isAllInOrFold) return;
    const chosen = preAction;
    setPreAction(null);
    const timer = setTimeout(() => {
      if (chosen === 'check_fold') {
        onAction(toCall === 0 ? 'check' : 'fold');
      } else if (chosen === 'check') {
        if (toCall === 0) onAction('check');
      } else if (chosen === 'call_any') {
        onAction(toCall === 0 ? 'check' : 'call');
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [isMyTurn, preAction, isAllInOrFold, toCall, onAction]);

  const potAfterCall = Math.max(state.settings.bigBlind * 2, state.totalPot + toCall);
  const sliderMax = hero?.unlimitedBankroll
    ? Math.min(
        maxTotalBet,
        Math.max(minBetTarget * 12, state.settings.startingChips * 6, potAfterCall * 8)
      )
    : maxTotalBet;
  const clampBet = (v: number) =>
    Math.max(minBetTarget, Math.min(maxTotalBet, Math.round(v)));

  const quickPresets = [
    { label: 'MIN', value: minBetTarget },
    ...customBetPresets.map((pct) => ({
      label: `${pct}% POT`,
      value: clampBet(state.currentBet + potAfterCall * (pct / 100)),
    })),
    { label: '2× POT', value: clampBet(state.currentBet + potAfterCall * 2) },
  ];

  // Keyboard shortcuts: F/C/R/A + 1-4 sizing presets + T Time Bank + Space Deal Hand
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        (e.target instanceof HTMLElement && e.target.isContentEditable)
      ) {
        return;
      }
      if (e.code === 'Space' && state.phase === 'WAITING' && state.canStart && state.isHost) {
        e.preventDefault();
        onStartHand();
        return;
      }
      if (!isMyTurn) return;
      const key = e.key.toLowerCase();
      if (key === 'f') {
        onAction('fold');
      } else if (key === 'c') {
        onAction(toCall === 0 ? 'check' : 'call');
      } else if (key === 'r' && canRaise) {
        const isAllIn = betAmount >= maxTotalBet;
        if (isAllIn) {
          triggerAllIn();
        } else {
          onAction(state.currentBet === 0 ? 'bet' : 'raise', betAmount);
        }
      } else if (key === 'a' && hero && hero.chips > 0) {
        triggerAllIn();
      } else if (key === 't' && hero && hero.timeBankSec >= 15 && onUseTimeBank) {
        soundEngine.play('click');
        onUseTimeBank();
      } else if (canRaise && (key === '1' || key === '2' || key === '3' || key === '4' || key === '5')) {
        const idx = Number(key) - 1;
        if (quickPresets[idx]) {
          soundEngine.play('click');
          setBetAmount(quickPresets[idx].value);
        }
      } else if (e.code === 'Space' && !isAllInOrFold) {
        e.preventDefault();
        onAction(toCall === 0 ? 'check' : 'call');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isMyTurn,
    toCall,
    canRaise,
    betAmount,
    maxTotalBet,
    state.currentBet,
    state.phase,
    state.canStart,
    state.isHost,
    hero,
    onAction,
    onStartHand,
    onUseTimeBank,
    confirmAllIn,
    pendingAllIn,
    quickPresets,
  ]);

  // Champion crowned — tournament finished!
  if (state.champion) {
    return (
      <div className="action-console action-console--champion">
        <div className="console-status-msg">
          <Trophy size={18} className="gold-icon" />
          <span>
            <strong>{state.champion.playerName}</strong> is the Table Champion with{' '}
            <strong>${state.champion.chips.toLocaleString()}</strong>!
          </span>
        </div>
        {state.isHost && (
          <button className="btn-casino btn-casino--gold" onClick={onResetTournament}>
            <RotateCcw size={15} />
            <span>New Tournament (Reset Stacks)</span>
          </button>
        )}
      </div>
    );
  }

  // Spectator bar
  if (!hero) {
    return (
      <div className="action-console action-console--idle">
        <div className="console-status-msg">
          <Sparkles size={16} className="gold-icon" />
          <span>Spectating table — click any open seat on the rail to join the game.</span>
        </div>
      </div>
    );
  }

  // Strictly Eliminated at $0 (with instant Cash Rebuy option)
  if (hero.eliminated) {
    return (
      <div className="action-console action-console--eliminated">
        <div className="console-status-msg">
          <Skull size={17} className="eliminated-skull" />
          <span>
            You are out of chips ($0). Watch the table or rebuy for the next hand.
          </span>
        </div>
        <button
          type="button"
          className="btn-casino btn-casino--gold"
          onClick={() => {
            soundEngine.play('claim');
            onRebuy();
          }}
        >
          <RotateCcw size={14} />
          <span>Rebuy ${state.settings.startingChips.toLocaleString()}</span>
        </button>
      </div>
    );
  }

  // Waiting to start hand
  if (state.phase === 'WAITING') {
    return (
      <div className="action-console action-console--idle">
        <div className="console-status-msg">
          <span>
            {state.canStart
              ? state.isHost
                ? 'Table ready — add more players/bots or click Deal Hand to start immediately.'
                : 'Table ready — dealing shortly...'
              : state.isHost
              ? 'Waiting for at least 2 players — share your 6-character Table Code or add a Bot.'
              : 'Waiting for more players to join the table...'}
          </span>
        </div>
        {state.canStart && state.isHost && (
          <button className="btn-casino btn-casino--gold" onClick={onStartHand}>
            <Play size={16} />
            <span>Deal Hand</span>
          </button>
        )}
      </div>
    );
  }

  // Crazy Pineapple (3→2) & Irish Poker (4→2) Discard Phase
  if (state.phase === 'DISCARD') {
    const modeLabel =
      state.settings.variant === 'irish_poker' ? 'Irish Poker Discard' : 'Crazy Pineapple Discard';
    const remDrops = Math.max(1, hero.needsDiscardCount || 1);
    return (
      <div className="action-console action-console--discard">
        <div className="console-status-msg">
          <Sparkles size={16} className="gold-icon" />
          <span>
            {hero.needsDiscard ? (
              <>
                <strong>{modeLabel}:</strong> Click <strong>{remDrops}</strong> of your hole{' '}
                {remDrops > 1 ? 'cards' : 'card'} above to discard before Flop betting!
              </>
            ) : (
              <span>Waiting for remaining players to finish discarding...</span>
            )}
          </span>
        </div>
      </div>
    );
  }

  // Not Hero's turn
  if (!isMyTurn) {
    const activePlayer = state.activeSeatIndex >= 0 ? state.seats[state.activeSeatIndex] : null;
    return (
      <div className="action-console action-console--idle">
        {showHandStrength && state.yourBestHand && !hero.folded && (
          <div className="hand-strength-pill">
            <span className="hand-strength-label">YOUR HAND</span>
            <span className="hand-strength-value">{state.yourBestHand.description}</span>
          </div>
        )}
        <div className="console-status-msg">
          {state.phase === 'SHOWDOWN' ? (
            <span>Showdown — evaluating hands &amp; awarding pot...</span>
          ) : hero.folded ? (
            <span>You folded this hand.</span>
          ) : hero.allIn ? (
            <span>You are ALL-IN! Sweating the runout...</span>
          ) : activePlayer ? (
            <span>
              Waiting for <strong>{activePlayer.name}</strong> to act...
            </span>
          ) : (
            <span>Dealing cards from the shoe...</span>
          )}
        </div>
        {/* Phase 2: All-In EV Equity Insurance Cash-Out Lock */}
        {state.isAllInRunout &&
          hero.evCashoutOffer &&
          !hero.evCashedOut &&
          onClaimEvCashout && (
            <button
              type="button"
              className="btn-casino btn-casino--gold animate-pulse"
              onClick={() => {
                soundEngine.play('claim');
                onClaimEvCashout();
              }}
              title="Lock guaranteed All-In EV Cash-Out payout right now before the River lands!"
            >
              <ShieldCheck size={14} />
              <span>
                Lock EV Cash-Out ${hero.evCashoutOffer.amount.toLocaleString()} (
                {hero.evCashoutOffer.equityPct}%)
              </span>
            </button>
          )}

        {hero.evCashedOut && (
          <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 font-mono text-[11px] font-bold inline-flex items-center gap-1">
            <ShieldCheck size={12} />
            EV CASHED OUT
          </span>
        )}

        {hero.sittingOut && onToggleSitOut && (
          <button
            type="button"
            className="btn-casino btn-casino--gold"
            onClick={() => {
              soundEngine.play('click');
              onToggleSitOut();
            }}
          >
            <Play size={14} />
            <span>I&apos;m Back! (Resume Seat)</span>
          </button>
        )}

        {!hero.sittingOut && onToggleSitOut && (
          <button
            type="button"
            className={`quick-bet-btn px-2 py-1 text-[10px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
              hero.sitOutNextHand
                ? 'is-selected text-amber-200 border-amber-400/60'
                : 'text-slate-300'
            }`}
            onClick={() => {
              soundEngine.play('click');
              onToggleSitOut();
            }}
            title="Sit out starting next hand without losing your seat"
          >
            <Coffee size={11} />
            <span>{hero.sitOutNextHand ? 'Sit Out ✓' : 'Sit Out'}</span>
          </button>
        )}

        {/* QoL 3: Instant Hand-Rankings Reference Popover Button */}
        <button
          type="button"
          onClick={() => {
            soundEngine.play('click');
            setRanksOpen((v) => !v);
          }}
          title="Quick Poker Hand Rankings Cheat-Sheet"
          className={`quick-bet-btn px-2 py-1 text-[10px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
            ranksOpen ? 'is-selected text-cyan-200' : 'text-slate-300'
          }`}
        >
          <BookOpen size={11} className="text-cyan-300" />
          <span>Ranks</span>
        </button>

        {/* Tactile Poker Chip-Riffle Fidget Toy */}
        <button
          type="button"
          onClick={handleRiffleFidget}
          title="Riffle clay poker chips while waiting!"
          className={`quick-bet-btn px-2 py-1 text-[10px] font-bold text-amber-200 border-amber-400/35 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
            riffling ? 'chip-riffle-anim' : ''
          }`}
        >
          <Coins size={11} className="text-amber-300" />
          <span>Riffle{riffleCount > 0 ? ` ×${riffleCount}` : ''}</span>
        </button>

        {state.canTopUp && onTopUp && (
          <button
            type="button"
            className="quick-bet-btn px-2.5 py-1.5 text-[10.5px] font-bold text-emerald-300 border-emerald-400/45 inline-flex items-center gap-1 cursor-pointer"
            onClick={() => {
              soundEngine.play('chip');
              onTopUp();
            }}
            title={`Instant Top-Up back to $${state.settings.startingChips.toLocaleString()}`}
          >
            <Coins size={12} />
            <span>Top Up to ${state.settings.startingChips.toLocaleString()}</span>
          </button>
        )}

        {state.canShowCards && onShowCards && (
          <button
            type="button"
            className="btn-casino btn-casino--raise"
            onClick={() => {
              soundEngine.play('deal');
              onShowCards();
            }}
            title="Voluntarily flip your hole cards face-up to the table"
          >
            <Eye size={14} />
            <span>Flash Cards</span>
          </button>
        )}

        {state.canRabbitHunt && (
          <button
            type="button"
            className="btn-casino btn-casino--gold"
            onClick={() => {
              soundEngine.play('click');
              onRabbitHunt();
            }}
          >
            <Sparkles size={14} />
            <span>Rabbit Hunt</span>
          </button>
        )}

        {/* Pro Pre-Action Toggles while waiting for Hero's turn */}
        {state.phase !== 'SHOWDOWN' &&
          !hero.folded &&
          !hero.allIn &&
          !isAllInOrFold &&
          !state.isAllInRunout && (
            <div className="flex items-center gap-1 flex-nowrap shrink-0">
              {(
                [
                  { id: 'check_fold', label: 'Check/Fold' },
                  { id: 'check', label: 'Auto Check' },
                  { id: 'call_any', label: 'Call Any' },
                ] as const
              ).map((opt) => {
                const active = preAction === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      setPreAction(active ? null : opt.id);
                    }}
                    className={`quick-bet-btn px-2 py-1 text-[10px] font-bold uppercase whitespace-nowrap cursor-pointer ${
                      active ? 'is-selected' : 'text-slate-300'
                    }`}
                  >
                    {active ? '✓ ' : ''}
                    {opt.label}
                  </button>
                );
              })}
            </div>
          )}

        <HandRankCheatSheet
          open={ranksOpen}
          currentCategory={state.yourBestHand?.category}
          isShortDeck={state.settings.variant === 'short_deck'}
          onClose={() => setRanksOpen(false)}
        />
      </div>
    );
  }

  if (isAllInOrFold) {
    return (
      <div className="action-console action-console--active">
        <div className="console-top-row">
          {showHandStrength && state.yourBestHand && (
            <div className="hand-strength-pill">
              <span className="hand-strength-label">HAND</span>
              <span className="hand-strength-value">{state.yourBestHand.description}</span>
            </div>
          )}
          <span className="text-[11px] font-mono uppercase tracking-widest text-amber-300">
            All-In or Fold Mode — Push or Surrender
          </span>
        </div>
        <div className="console-buttons">
          <button className="btn-casino btn-casino--fold" onClick={() => onAction('fold')}>
            <span className="btn-label">FOLD</span>
            <kbd className="btn-hotkey">F</kbd>
          </button>
          <button
            className={`btn-casino btn-casino--allin ${
              pendingAllIn ? 'btn-casino--confirm-armed' : ''
            }`}
            onClick={triggerAllIn}
            disabled={hero.chips <= 0}
          >
            <Flame size={14} />
            <span className="btn-label">
              {pendingAllIn
                ? `CONFIRM ALL-IN ${hero.unlimitedBankroll ? '∞' : `$${stackMax.toLocaleString()}`}?`
                : hero.unlimitedBankroll
                ? 'ALL-IN ∞'
                : `ALL-IN $${stackMax.toLocaleString()}`}
            </span>
            <kbd className="btn-hotkey">A</kbd>
          </button>
        </div>
      </div>
    );
  }

  // Active Turn Controls
  const isActualAllIn = betAmount >= stackMax;
  const isPotCap = isPotLimit && !isActualAllIn && betAmount >= maxTotalBet;
  const raiseVerb = isActualAllIn
    ? 'ALL-IN'
    : isPotCap
    ? 'MAX POT'
    : state.currentBet === 0
    ? 'BET'
    : 'RAISE TO';

  const potRatio =
    potAfterCall > 0 ? (Math.max(0, betAmount - state.currentBet) / potAfterCall) : 0;
  const handTierPct = state.yourBestHand
    ? Math.min(100, Math.max(12, Math.round(((state.yourBestHand.rankValue + 1) / 10) * 100)))
    : 12;

  return (
    <div className="action-console action-console--active">
      {/* Phase 4: Active-Turn Shot Clock Countdown Laser */}
      <div className="absolute inset-x-3 top-0 h-[2.5px] rounded-full bg-white/[0.08] overflow-hidden pointer-events-none">
        <div
          className="h-full transition-all duration-100 rounded-full"
          style={{
            width: `${turnPct}%`,
            background:
              turnPct > 45
                ? 'linear-gradient(90deg, #06b6d4, #67e8f9)'
                : turnPct > 22
                ? 'linear-gradient(90deg, #f59e0b, #fde047)'
                : 'linear-gradient(90deg, #e11d48, #fb7185)',
          }}
        />
      </div>

      {/* Top Row: Compact Single-Line Turn Beacon + Hand Strength + Bet Sizer */}
      <div className="console-top-row !flex-nowrap !gap-2 overflow-hidden">
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="px-1.5 py-0.5 rounded-full bg-cyan-400/20 border border-cyan-400/60 font-mono text-[9px] font-black tracking-wider text-cyan-200 animate-pulse whitespace-nowrap">
            YOUR TURN
          </span>
          {showHandStrength && state.yourBestHand && (
            <div className="hand-strength-pill !py-1 !px-2.5 !gap-1.5">
              <span className="hand-strength-value !text-[11.5px]">
                {state.yourBestHand.description}
              </span>
              <span className="hidden 2xl:inline-block w-10 h-1.5 rounded-full bg-black/60 overflow-hidden">
                <span
                  className="block h-full rounded-full"
                  style={{
                    width: `${handTierPct}%`,
                    background:
                      handTierPct >= 60
                        ? 'linear-gradient(90deg, #10b981, #fbbf24)'
                        : 'linear-gradient(90deg, #38bdf8, #818cf8)',
                  }}
                />
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              soundEngine.play('click');
              setRanksOpen((v) => !v);
            }}
            title="Quick Poker Hand Rankings Reference"
            className={`quick-bet-btn !px-2 !py-1 text-[10px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${
              ranksOpen ? 'is-selected text-cyan-200' : 'text-slate-300'
            }`}
          >
            <BookOpen size={11} className="text-cyan-300" />
            <span className="hidden xl:inline">Ranks</span>
          </button>
        </div>

        {hero && hero.timeBankSec >= 15 && onUseTimeBank && (
          <button
            type="button"
            onClick={() => {
              soundEngine.play('click');
              onUseTimeBank();
            }}
            title={`Extend your turn timer by +15s (${hero.timeBankSec}s Time Bank left)`}
            className="quick-bet-btn !px-2 !py-1 text-[10px] font-bold text-amber-300 inline-flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Clock size={11} />
            <span>+15s</span>
          </button>
        )}

        {canRaise && (
          <div className="bet-sizing-bar !flex-nowrap !gap-2 min-w-0">
            <div className="quick-bets !gap-1 shrink-0">
              {quickPresets.map((p, idx) => (
                <button
                  key={p.label}
                  className={`quick-bet-btn !px-2 !py-1 !text-[10px] whitespace-nowrap ${
                    idx === 4 ? 'hidden 2xl:inline-flex' : ''
                  } ${betAmount === p.value ? 'is-selected' : ''}`}
                  onClick={() => {
                    soundEngine.play('click');
                    setBetAmount(p.value);
                  }}
                >
                  {p.label.replace(' POT', '')}
                </button>
              ))}
            </div>
            <div
              className="bet-slider-wrap"
              onWheel={(e) => {
                e.preventDefault();
                const delta = e.deltaY < 0 ? stepSize : -stepSize;
                setBetAmount((v) => clampBet(v + delta));
              }}
              title="Tip: Scroll mouse wheel over slider to fine-tune bet size"
            >
              <button
                type="button"
                className="stepper-btn"
                onClick={() => {
                  soundEngine.play('click');
                  setBetAmount((v) => clampBet(v - stepSize));
                }}
                aria-label="Decrease bet"
              >
                <Minus size={12} />
              </button>
              <input
                type="range"
                className="bet-slider"
                min={minBetTarget}
                max={sliderMax}
                step={stepSize}
                value={Math.min(betAmount, sliderMax)}
                onChange={(e) => setBetAmount(Number(e.target.value))}
              />
              <button
                type="button"
                className="stepper-btn"
                onClick={() => {
                  soundEngine.play('click');
                  setBetAmount((v) => clampBet(v + stepSize));
                }}
                aria-label="Increase bet"
              >
                <Plus size={12} />
              </button>
              {editingBet ? (
                <input
                  type="number"
                  autoFocus
                  step={betUnitBB ? 0.5 : 1}
                  value={betDraft}
                  onChange={(e) => setBetDraft(e.target.value)}
                  onBlur={() => {
                    const num = Number(betDraft);
                    if (!Number.isNaN(num) && num > 0) {
                      setBetAmount(
                        clampBet(betUnitBB ? num * state.effectiveBigBlind : num)
                      );
                    }
                    setEditingBet(false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      const num = Number(betDraft);
                      if (!Number.isNaN(num) && num > 0) {
                        setBetAmount(
                          clampBet(betUnitBB ? num * state.effectiveBigBlind : num)
                        );
                      }
                      setEditingBet(false);
                    } else if (e.key === 'Escape') {
                      setEditingBet(false);
                    }
                  }}
                  className="w-20 px-1.5 py-0.5 rounded bg-black/80 border border-cyan-400/60 font-mono text-xs font-bold text-cyan-200 text-right outline-none"
                  aria-label="Type custom bet amount"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setBetDraft(
                      betUnitBB
                        ? (betAmount / Math.max(1, state.effectiveBigBlind)).toFixed(1)
                        : String(betAmount)
                    );
                    setEditingBet(true);
                  }}
                  title="Click to type an exact custom bet amount"
                  className="bet-slider-readout hover:text-cyan-200 underline decoration-dotted decoration-cyan-400/50 cursor-text"
                >
                  {betUnitBB
                    ? `${(betAmount / Math.max(1, state.effectiveBigBlind)).toFixed(1)} BB`
                    : `$${betAmount.toLocaleString()}`}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  soundEngine.play('click');
                  setBetUnitBB((v) => !v);
                }}
                title="Toggle Bet Input Unit ($ Chips vs Big Blinds)"
                className="px-1.5 py-0.5 rounded bg-white/[0.06] hover:bg-white/15 border border-white/12 font-mono text-[9.5px] font-bold text-slate-300 cursor-pointer"
              >
                {betUnitBB ? 'BB' : '$'}
              </button>
              {potRatio > 0 && (
                <span className="hidden xl:inline-block px-1.5 py-0.5 rounded bg-amber-400/15 border border-amber-400/40 font-mono text-[9.5px] font-bold text-amber-200 whitespace-nowrap">
                  {potRatio.toFixed(1)}× POT
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      <HandRankCheatSheet
        open={ranksOpen}
        currentCategory={state.yourBestHand?.category}
        isShortDeck={state.settings.variant === 'short_deck'}
        onClose={() => setRanksOpen(false)}
      />

      {/* Bottom Row: Primary Physical Casino Action Buttons */}
      <div className="console-buttons console-buttons--quad">
        <button
          className="btn-casino btn-casino--fold"
          onClick={() => onAction('fold')}
        >
          <span className="btn-label">FOLD</span>
          <kbd className="btn-hotkey">F</kbd>
        </button>

        {toCall === 0 ? (
          <button
            className="btn-casino btn-casino--check"
            onClick={() => onAction('check')}
          >
            <span className="btn-label">CHECK</span>
            <kbd className="btn-hotkey">C</kbd>
          </button>
        ) : (
          <button
            className="btn-casino btn-casino--call"
            onClick={() => onAction('call')}
          >
            <span className="btn-label">
              {toCall >= hero.chips
                ? `CALL $${hero.chips.toLocaleString()}`
                : `CALL $${toCall.toLocaleString()}`}
            </span>
            <kbd className="btn-hotkey">C</kbd>
          </button>
        )}

        {canRaise ? (
          <button
            className={`btn-casino ${
              isActualAllIn
                ? `btn-casino--allin ${pendingAllIn ? 'btn-casino--confirm-armed' : ''}`
                : 'btn-casino--raise'
            }`}
            onClick={() => {
              if (isActualAllIn) {
                triggerAllIn();
              } else {
                onAction(state.currentBet === 0 ? 'bet' : 'raise', betAmount);
              }
            }}
          >
            <span className="btn-label">
              {isActualAllIn && pendingAllIn
                ? `CONFIRM ALL-IN $${betAmount.toLocaleString()}?`
                : `${raiseVerb} $${betAmount.toLocaleString()}`}
            </span>
            <kbd className="btn-hotkey">R</kbd>
          </button>
        ) : (
          <button className="btn-casino btn-casino--raise" disabled>
            <span className="btn-label">RAISE</span>
          </button>
        )}

        <button
          className={`btn-casino btn-casino--allin ${
            pendingAllIn ? 'btn-casino--confirm-armed' : ''
          }`}
          onClick={triggerAllIn}
          disabled={hero.chips <= 0}
        >
          <Flame size={14} />
          <span className="btn-label">
            {pendingAllIn
              ? 'CONFIRM ALL-IN?'
              : isPotLimit && maxTotalBet < stackMax
              ? `MAX POT $${maxTotalBet.toLocaleString()}`
              : hero.unlimitedBankroll
              ? 'ALL-IN ∞'
              : `ALL-IN $${stackMax.toLocaleString()}`}
          </span>
          <kbd className="btn-hotkey">A</kbd>
        </button>
      </div>
    </div>
  );
};
