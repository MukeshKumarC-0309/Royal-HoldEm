import React, { useEffect, useMemo, useState } from 'react';
import {
  Clock,
  Eye,
  Flame,
  Minus,
  Play,
  Plus,
  RotateCcw,
  Skull,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type { PlayerActionType, TableState } from '@shared/types';
import { soundEngine } from '../utils/soundEngine';

interface ActionBarProps {
  state: TableState;
  customBetPresets?: [number, number, number];
  confirmAllIn?: boolean;
  showHandStrength?: boolean;
  onAction: (action: PlayerActionType, amount?: number) => void;
  onStartHand: () => void;
  onResetTournament: () => void;
  onRabbitHunt: () => void;
  onRebuy: () => void;
  onUseTimeBank?: () => void;
  onShowCards?: () => void;
}

type PreActionMode = null | 'check_fold' | 'check' | 'call_any';

export const ActionBar: React.FC<ActionBarProps> = ({
  state,
  customBetPresets = [33, 66, 100],
  confirmAllIn = false,
  showHandStrength = true,
  onAction,
  onStartHand,
  onResetTournament,
  onRabbitHunt,
  onRebuy,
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
  const [preAction, setPreAction] = useState<PreActionMode>(null);
  const [pendingAllIn, setPendingAllIn] = useState(false);

  useEffect(() => {
    setBetAmount(minBetTarget);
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

  // Keyboard shortcuts when it's Hero's turn
  useEffect(() => {
    if (!isMyTurn) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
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
    hero,
    onAction,
    confirmAllIn,
    pendingAllIn,
  ]);

  const potAfterCall = Math.max(state.settings.bigBlind * 2, state.totalPot + toCall);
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

  // Crazy Pineapple Discard Phase
  if (state.phase === 'DISCARD') {
    return (
      <div className="action-console action-console--discard">
        <div className="console-status-msg">
          <Sparkles size={16} className="gold-icon" />
          <span>
            {hero.needsDiscard ? (
              <>
                <strong>Crazy Pineapple Discard:</strong> Click 1 of your 3 hole cards above to discard it before Flop betting!
              </>
            ) : (
              <span>Waiting for remaining players to discard 1 hole card...</span>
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
            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  { id: 'check_fold', label: 'Check / Fold' },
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
                    className={`quick-bet-btn px-2.5 py-1.5 text-[10.5px] font-bold uppercase cursor-pointer ${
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
                ? `CONFIRM ALL-IN $${stackMax.toLocaleString()}?`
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

  return (
    <div className="action-console action-console--active">
      {/* Top Row: Hand Strength + Interactive Bet Sizer */}
      <div className="console-top-row">
        {showHandStrength && state.yourBestHand && (
          <div className="hand-strength-pill">
            <span className="hand-strength-label">HAND</span>
            <span className="hand-strength-value">{state.yourBestHand.description}</span>
          </div>
        )}

        {hero && hero.timeBankSec >= 15 && onUseTimeBank && (
          <button
            type="button"
            onClick={() => {
              soundEngine.play('click');
              onUseTimeBank();
            }}
            title={`Extend your turn timer by +15s (${hero.timeBankSec}s Time Bank left)`}
            className="quick-bet-btn px-2.5 py-1.5 text-[10px] font-bold text-amber-300 inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            <Clock size={11} />
            <span>+15s ({hero.timeBankSec}s)</span>
          </button>
        )}

        {canRaise && (
          <div className="bet-sizing-bar">
            <div className="quick-bets">
              {quickPresets.map((p) => (
                <button
                  key={p.label}
                  className={`quick-bet-btn ${betAmount === p.value ? 'is-selected' : ''}`}
                  onClick={() => {
                    soundEngine.play('click');
                    setBetAmount(p.value);
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="bet-slider-wrap">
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
                max={maxTotalBet}
                step={stepSize}
                value={betAmount}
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
              <span className="bet-slider-readout">${betAmount.toLocaleString()}</span>
            </div>
          </div>
        )}
      </div>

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
              : `ALL-IN $${stackMax.toLocaleString()}`}
          </span>
          <kbd className="btn-hotkey">A</kbd>
        </button>
      </div>
    </div>
  );
};
