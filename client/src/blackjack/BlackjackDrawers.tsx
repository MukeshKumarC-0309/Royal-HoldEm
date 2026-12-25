import React, { useMemo, useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  BookOpen,
  Check,
  CheckCircle2,
  Cpu,
  Crown,
  Dices,
  Download,
  ExternalLink,
  Flame,
  Layers,
  Play,
  RefreshCw,
  RotateCcw,
  Search,
  Shield,
  Sliders,
  Sparkles,
  Swords,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import type { Rank } from '@shared/types';
import { BLACKJACK_UPGRADE_CATALOG, DEFAULT_BLACKJACK_QOL } from './catalog';
import {
  ALL_RANKS,
  BETTING_STRATEGIES,
  BLACKJACK_ACHIEVEMENTS,
  BLACKJACK_FELT_THEMES,
  BLACKJACK_VARIANT_ORDER,
  BLACKJACK_VARIANTS,
  buildBasicStrategyTable,
  calculateHouseEdgePct,
  cardCountTag,
  COUNTING_SYSTEM_LABELS,
  DEALER_PERSONAS,
  RANK_LABEL,
  runBlackjackMonteCarlo,
  SIDE_BET_ORDER,
  SIDE_BET_SPECS,
} from './engine';
import type {
  BettingStrategyId,
  BlackjackFeltTheme,
  BlackjackHandHistoryEntry,
  BlackjackQoLSettings,
  BlackjackRules,
  BlackjackSessionStats,
  BlackjackVariantId,
  CountingSystemId,
  CountingTelemetry,
  DealerPersonaId,
  MonteCarloSimResult,
  PortalTransitionStyle,
  ShoeCard,
  SideBetId,
  TournamentState,
  UpgradeCatalogItem,
} from './types';

export type BlackjackDrawerId =
  | null
  | 'variants'
  | 'sidebets'
  | 'lab'
  | 'tournament'
  | 'history'
  | 'qol'
  | 'codex';

interface BlackjackDrawersProps {
  activeDrawer: BlackjackDrawerId;
  onClose: () => void;
  variantId: BlackjackVariantId;
  rules: BlackjackRules;
  onSelectVariant: (id: BlackjackVariantId) => void;
  onUpdateRules: (patch: Partial<BlackjackRules>) => void;
  sideBetWagers: Partial<Record<SideBetId, number>>;
  onSetSideBetWager: (id: SideBetId, amount: number) => void;
  onClearSideBets: () => void;
  onApplySideBetPreset: (preset: 'vegas' | 'whale' | 'sniper') => void;
  countingSystem: CountingSystemId;
  onSelectCountingSystem: (sys: CountingSystemId) => void;
  telemetry: CountingTelemetry;
  shoeSeed: string;
  shoeHash: string;
  burnCard: ShoeCard | null;
  onReshuffleSeed: (customSeed?: string) => void;
  bettingStrategy: BettingStrategyId;
  onSelectBettingStrategy: (s: BettingStrategyId) => void;
  bankroll: number;
  stats: BlackjackSessionStats;
  history: BlackjackHandHistoryEntry[];
  onResetSessionStats: () => void;
  onSimCompleted: () => void;
  tournament: TournamentState;
  onStartTournament: () => void;
  onPlayTournamentRound: (heroBet: number, useSecret: boolean) => void;
  qol: BlackjackQoLSettings;
  onUpdateQoL: (patch: Partial<BlackjackQoLSettings>) => void;
  onResetQoL: () => void;
  onTriggerPortalPreview: (style: PortalTransitionStyle) => void;
  onPopoutWindow: () => void;
  onOpenDrawer: (d: BlackjackDrawerId) => void;
}

const ModalFrame: React.FC<{
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  accent?: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}> = ({ title, subtitle, icon, onClose, children, wide = false }) => (
  <div
    className="fixed inset-0 z-[150] bg-black/78 backdrop-blur-md flex items-center justify-center p-4"
    onClick={onClose}
  >
    <div
      onClick={(e) => e.stopPropagation()}
      className={`${
        wide ? 'w-[min(1060px,95vw)]' : 'w-[min(860px,94vw)]'
      } max-h-[86vh] rounded-2xl bg-[#070b15] border border-cyan-400/35 shadow-[0_32px_90px_rgba(0,0,0,0.95)] flex flex-col overflow-hidden`}
    >
      <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-white/10 bg-white/[0.03] shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-cyan-400/12 border border-cyan-400/35 flex items-center justify-center shrink-0">
            {icon}
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold tracking-wide text-white truncate">{title}</h3>
            <p className="text-[11px] font-mono text-slate-400 truncate">{subtitle}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/15 text-slate-300 hover:text-white cursor-pointer transition"
          aria-label="Close modal"
        >
          <X size={16} />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-5">{children}</div>
    </div>
  </div>
);

export const BlackjackDrawers: React.FC<BlackjackDrawersProps> = ({
  activeDrawer,
  onClose,
  variantId,
  rules,
  onSelectVariant,
  onUpdateRules,
  sideBetWagers,
  onSetSideBetWager,
  onClearSideBets,
  onApplySideBetPreset,
  countingSystem,
  onSelectCountingSystem,
  telemetry,
  shoeSeed,
  shoeHash,
  burnCard,
  onReshuffleSeed,
  bettingStrategy,
  onSelectBettingStrategy,
  bankroll,
  stats,
  history,
  onResetSessionStats,
  onSimCompleted,
  tournament,
  onStartTournament,
  onPlayTournamentRound,
  qol,
  onUpdateQoL,
  onResetQoL,
  onTriggerPortalPreview,
  onPopoutWindow,
  onOpenDrawer,
}) => {
  const [labTab, setLabTab] = useState<'strategy' | 'counting' | 'montecarlo' | 'fair'>('strategy');
  const [historyTab, setHistoryTab] = useState<'log' | 'achievements'>('log');
  const [qolTab, setQolTab] = useState<
    'visuals' | 'hud' | 'auto' | 'safety' | 'controls' | 'wave2'
  >('visuals');
  const [codexFilter, setCodexFilter] = useState<
    'all' | 'w1_feat' | 'w1_qol' | 'w2_feat' | 'w2_qol'
  >('all');
  const [codexSearch, setCodexSearch] = useState('');
  const [customSeedInput, setCustomSeedInput] = useState('');

  // Speed Counting Drill state
  const [drillCards, setDrillCards] = useState<ShoeCard[]>([]);
  const [drillGuess, setDrillGuess] = useState('');
  const [drillResult, setDrillResult] = useState<string | null>(null);

  // Monte Carlo state
  const [simHands, setSimHands] = useState<1000 | 5000 | 10000>(2500 as 1000);
  const [simUnit, setSimUnit] = useState(50);
  const [simUseCount, setSimUseCount] = useState(true);
  const [simResult, setSimResult] = useState<MonteCarloSimResult | null>(null);

  // Tournament bet state
  const [tourneyBet, setTourneyBet] = useState(250);
  const [tourneySecret, setTourneySecret] = useState(false);

  const strategyMatrix = useMemo(() => buildBasicStrategyTable(rules), [rules]);
  const currentHouseEdge = useMemo(() => calculateHouseEdgePct(rules), [rules]);

  const filteredCodex = useMemo(() => {
    const q = codexSearch.trim().toLowerCase();
    return BLACKJACK_UPGRADE_CATALOG.filter((item) => {
      if (codexFilter === 'w1_feat' && !(item.wave === 1 && item.kind === 'feature')) return false;
      if (codexFilter === 'w1_qol' && !(item.wave === 1 && item.kind === 'qol')) return false;
      if (codexFilter === 'w2_feat' && !(item.wave === 2 && item.kind === 'feature')) return false;
      if (codexFilter === 'w2_qol' && !(item.wave === 2 && item.kind === 'qol')) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [codexFilter, codexSearch]);

  if (!activeDrawer) return null;

  const startCountDrill = () => {
    const suits = ['spades', 'hearts', 'diamonds', 'clubs'] as const;
    const sample: ShoeCard[] = Array.from({ length: 10 }, (_, idx) => ({
      id: `drill-${Date.now()}-${idx}`,
      rank: ALL_RANKS[Math.floor(Math.random() * ALL_RANKS.length)],
      suit: suits[Math.floor(Math.random() * 4)],
      shoeIndex: idx,
    }));
    setDrillCards(sample);
    setDrillGuess('');
    setDrillResult(null);
  };

  const checkCountDrill = () => {
    const actual = Number(
      drillCards.reduce((acc, c) => acc + cardCountTag(c, countingSystem), 0).toFixed(1)
    );
    const parsed = Number(drillGuess);
    if (Number.isNaN(parsed)) return;
    if (Math.abs(parsed - actual) < 0.05) {
      setDrillResult(`EXACT MATCH! Running Count = ${actual >= 0 ? `+${actual}` : actual} (${COUNTING_SYSTEM_LABELS[countingSystem].name})`);
    } else {
      setDrillResult(`Close! Actual Running Count was ${actual >= 0 ? `+${actual}` : actual} (you entered ${parsed}).`);
    }
  };

  const runSim = () => {
    const res = runBlackjackMonteCarlo({
      hands: simHands === (2500 as 1000) ? 2500 : simHands,
      startBankroll: Math.max(2000, Math.min(250000, bankroll > 500000 ? 25000 : bankroll)),
      baseUnit: simUnit,
      rules,
      strategy: bettingStrategy,
      useCardCountingRamp: simUseCount,
    });
    setSimResult(res);
    onSimCompleted();
  };

  const exportHistory = (format: 'json' | 'csv') => {
    try {
      let content = '';
      let mime = 'application/json';
      let ext = 'json';
      if (format === 'json') {
        content = JSON.stringify({ exportedAt: new Date().toISOString(), stats, history }, null, 2);
      } else {
        mime = 'text/csv';
        ext = 'csv';
        const header = 'Hand#,Variant,DealerTotal,PlayerHands,SideBetNet,TotalNet,Grade,TrueCount\n';
        const rows = history
          .map(
            (h) =>
              `${h.handNumber},${h.variantId},${h.dealerTotal},"${h.playerHands
                .map((p) => `${p.cards.join(' ')}(${p.total}:${p.outcome})`)
                .join(' | ')}",${h.sideBetNet},${h.totalNet},${h.grade},${h.trueCountAtDeal}`
          )
          .join('\n');
        content = header + rows;
      }
      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `apex-blackjack21-session.${ext}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      // ignore
    }
  };

  const executeCodexItem = (item: UpgradeCatalogItem) => {
    switch (item.actionType) {
      case 'drawer_variants':
        onOpenDrawer('variants');
        break;
      case 'drawer_sidebets':
        onOpenDrawer('sidebets');
        break;
      case 'drawer_lab':
        onOpenDrawer('lab');
        break;
      case 'drawer_tournament':
        onOpenDrawer('tournament');
        break;
      case 'drawer_history':
        onOpenDrawer('history');
        break;
      case 'drawer_qol':
        onOpenDrawer('qol');
        break;
      case 'set_variant':
        if (item.targetKey) {
          onSelectVariant(item.targetKey as BlackjackVariantId);
          onClose();
        }
        break;
      case 'portal_preview':
        if (item.targetKey) {
          onClose();
          onTriggerPortalPreview(item.targetKey as PortalTransitionStyle);
        }
        break;
      case 'popout_window':
        onPopoutWindow();
        break;
      case 'toggle_qol':
        if (item.targetKey) {
          const k = item.targetKey as keyof BlackjackQoLSettings;
          if (typeof qol[k] === 'boolean') {
            onUpdateQoL({ [k]: !qol[k] } as Partial<BlackjackQoLSettings>);
          } else {
            onOpenDrawer('qol');
          }
        }
        break;
      default:
        onClose();
        break;
    }
  };

  // =========================================================================
  // 1. VARIANTS & CUSTOM 20-PARAMETER RULES STUDIO
  // =========================================================================
  if (activeDrawer === 'variants') {
    return (
      <ModalFrame
        title="14 Blackjack Variants & Custom Rules Studio"
        subtitle={`Active House Edge: ${currentHouseEdge > 0 ? `+${currentHouseEdge}%` : `${currentHouseEdge}%`} · Recalculates Basic Strategy & EV in Real Time`}
        icon={<Layers size={18} className="text-amber-300" />}
        onClose={onClose}
        wide
      >
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {BLACKJACK_VARIANT_ORDER.map((vid) => {
              const v = BLACKJACK_VARIANTS[vid];
              const edge = calculateHouseEdgePct(v.rules);
              const isSelected = vid === variantId;
              return (
                <button
                  key={vid}
                  type="button"
                  onClick={() => onSelectVariant(vid)}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer flex flex-col gap-1.5 ${
                    isSelected
                      ? 'bg-emerald-500/15 border-emerald-400/70 shadow-[0_0_24px_rgba(16,185,129,0.2)]'
                      : 'bg-white/[0.03] border-white/10 hover:border-cyan-400/45 hover:bg-white/[0.06]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-white">{v.name}</span>
                    <span
                      className="px-1.5 py-0.5 rounded font-mono text-[9px] font-black shrink-0"
                      style={{
                        backgroundColor: `${v.accent}24`,
                        color: v.accent,
                        border: `1px solid ${v.accent}66`,
                      }}
                    >
                      {v.badge}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">{v.tagline}</p>
                  <div className="flex items-center justify-between pt-1 mt-auto border-t border-white/[0.07] font-mono text-[10px]">
                    <span className="text-slate-300">
                      {v.rules.decks}D · {v.rules.dealerHitsSoft17 ? 'H17' : 'S17'} ·{' '}
                      {v.rules.blackjackPayout === 1.5
                        ? '3:2'
                        : v.rules.blackjackPayout === 1.2
                        ? '6:5'
                        : '1:1'}
                    </span>
                    <span className={edge <= 0.45 ? 'text-emerald-300 font-bold' : 'text-amber-300 font-bold'}>
                      Edge {edge}%
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Live 20-Parameter Custom Rules Overrides */}
          <div className="p-4 rounded-2xl bg-white/[0.03] border border-cyan-400/25 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <h4 className="text-xs font-extrabold uppercase tracking-widest text-cyan-300">
                  Live Custom Table Rules Override
                </h4>
                <p className="text-[11px] text-slate-400">
                  Fine-tune any casino rule — house edge & basic strategy matrix adapt instantaneously.
                </p>
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-black/50 border border-amber-400/45 font-mono text-xs font-black text-amber-300">
                EXACT HOUSE EDGE: {currentHouseEdge}%
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <label className="flex flex-col gap-1 p-2.5 rounded-xl bg-black/40 border border-white/10">
                <span className="text-[10px] font-mono text-slate-400 uppercase">Shoe Decks</span>
                <select
                  value={rules.decks}
                  onChange={(e) => onUpdateRules({ decks: Number(e.target.value) as 1 | 2 | 4 | 6 | 8 })}
                  className="bg-[#0b101d] text-white font-mono text-xs rounded px-2 py-1 border border-white/15"
                >
                  {[1, 2, 4, 6, 8].map((d) => (
                    <option key={d} value={d}>{d} Deck{d > 1 ? 's' : ''}</option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1 p-2.5 rounded-xl bg-black/40 border border-white/10">
                <span className="text-[10px] font-mono text-slate-400 uppercase">BJ Payout</span>
                <select
                  value={rules.blackjackPayout}
                  onChange={(e) => onUpdateRules({ blackjackPayout: Number(e.target.value) as 1.5 | 1.2 | 1.0 })}
                  className="bg-[#0b101d] text-white font-mono text-xs rounded px-2 py-1 border border-white/15"
                >
                  <option value={1.5}>3:2 (Player Best)</option>
                  <option value={1.2}>6:5 (Vegas Strip)</option>
                  <option value={1.0}>1:1 (Even Money)</option>
                </select>
              </label>

              <label className="flex flex-col gap-1 p-2.5 rounded-xl bg-black/40 border border-white/10">
                <span className="text-[10px] font-mono text-slate-400 uppercase">Surrender</span>
                <select
                  value={rules.surrender}
                  onChange={(e) => onUpdateRules({ surrender: e.target.value as 'none' | 'late' | 'early' })}
                  className="bg-[#0b101d] text-white font-mono text-xs rounded px-2 py-1 border border-white/15"
                >
                  <option value="early">Early Surrender</option>
                  <option value="late">Late Surrender</option>
                  <option value="none">No Surrender</option>
                </select>
              </label>

              <label className="flex flex-col gap-1 p-2.5 rounded-xl bg-black/40 border border-white/10">
                <span className="text-[10px] font-mono text-slate-400 uppercase">
                  Penetration ({rules.penetrationPct}%)
                </span>
                <input
                  type="range"
                  min={50}
                  max={90}
                  step={2}
                  value={rules.penetrationPct}
                  onChange={(e) => onUpdateRules({ penetrationPct: Number(e.target.value) })}
                  className="accent-cyan-400 mt-1"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
              {(
                [
                  ['dealerHitsSoft17', 'Dealer H17'],
                  ['doubleAfterSplit', 'Double After Split'],
                  ['dealerPeeks', 'Dealer Peek'],
                  ['resplitAces', 'Resplit Aces'],
                  ['hitSplitAces', 'Hit Split Aces'],
                  ['fiveCardCharlie', '5-Card Charlie'],
                  ['sixCardCharlie', '6-Card Charlie'],
                  ['freeDoublesSplits', 'Free Doubles/Splits'],
                  ['lightningMultipliers', 'Lightning 2×–25×'],
                  ['csmMode', 'Continuous Shuffle'],
                ] as [keyof BlackjackRules, string][]
              ).map(([key, label]) => {
                const active = Boolean(rules[key]);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onUpdateRules({ [key]: !active } as Partial<BlackjackRules>)}
                    className={`px-2.5 py-2 rounded-xl border text-[11px] font-semibold flex items-center justify-between gap-1.5 cursor-pointer transition ${
                      active
                        ? 'bg-cyan-400/15 border-cyan-400/55 text-cyan-100'
                        : 'bg-black/35 border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    <span className="truncate">{label}</span>
                    <span className={`w-2 h-2 rounded-full shrink-0 ${active ? 'bg-cyan-300' : 'bg-slate-600'}`} />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </ModalFrame>
    );
  }

  // =========================================================================
  // 2. 12-SIDE-BET ARENA DRAWER
  // =========================================================================
  if (activeDrawer === 'sidebets') {
    const totalSideAction = Object.values(sideBetWagers).reduce((a, b) => a + (b ?? 0), 0);
    return (
      <ModalFrame
        title="12 Authentic Blackjack Side Bets Arena"
        subtitle={`Active Side Action: $${totalSideAction.toLocaleString()} · Session Side-Bet P&L: ${stats.sideBetProfit >= 0 ? '+' : '-'}$${Math.abs(stats.sideBetProfit).toLocaleString()}`}
        icon={<Dices size={18} className="text-amber-300" />}
        onClose={onClose}
        wide
      >
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => onApplySideBetPreset('vegas')}
                className="px-3 py-1.5 rounded-xl bg-cyan-400/15 border border-cyan-400/45 text-cyan-200 text-xs font-bold cursor-pointer hover:bg-cyan-400/25"
              >
                Vegas Classic ($25 Pairs + 21+3)
              </button>
              <button
                type="button"
                onClick={() => onApplySideBetPreset('sniper')}
                className="px-3 py-1.5 rounded-xl bg-amber-400/15 border border-amber-400/45 text-amber-200 text-xs font-bold cursor-pointer hover:bg-amber-400/25"
              >
                3-Card Sniper ($25 Top 3 + Hot 3 + Lucky²)
              </button>
              <button
                type="button"
                onClick={() => onApplySideBetPreset('whale')}
                className="px-3 py-1.5 rounded-xl bg-fuchsia-500/15 border border-fuchsia-400/45 text-fuchsia-200 text-xs font-bold cursor-pointer hover:bg-fuchsia-500/25"
              >
                Whale Sweep ($100 × 6 Jackpots)
              </button>
            </div>
            <button
              type="button"
              onClick={onClearSideBets}
              className="px-3 py-1.5 rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-200 text-xs font-bold cursor-pointer hover:bg-rose-500/25"
            >
              Clear All Side Bets
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {SIDE_BET_ORDER.map((id) => {
              const s = SIDE_BET_SPECS[id];
              const wager = sideBetWagers[id] ?? 0;
              return (
                <div
                  key={id}
                  className={`p-3.5 rounded-xl border flex flex-col gap-2 transition ${
                    wager > 0
                      ? 'bg-amber-400/10 border-amber-400/60 shadow-[0_0_20px_rgba(251,191,36,0.16)]'
                      : 'bg-white/[0.03] border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-white">{s.name}</span>
                    <span
                      className="px-1.5 py-0.5 rounded font-mono text-[10px] font-black"
                      style={{
                        backgroundColor: `${s.accent}24`,
                        color: s.accent,
                        border: `1px solid ${s.accent}66`,
                      }}
                    >
                      UP TO {s.maxPayoutLabel}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">{s.description}</p>
                  <div className="flex flex-col gap-0.5 bg-black/35 rounded-lg p-2 font-mono text-[10px]">
                    {s.paytable.slice(0, 3).map((row) => (
                      <div key={row.label} className="flex justify-between text-slate-300">
                        <span className="truncate pr-2">{row.label}</span>
                        <span className="text-amber-300 font-bold shrink-0">{row.payout}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between gap-1 pt-1 mt-auto">
                    {[0, 10, 25, 100, 500].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => onSetSideBetWager(id, amt)}
                        className={`flex-1 py-1 rounded-lg font-mono text-[10px] font-bold border cursor-pointer transition ${
                          wager === amt
                            ? 'bg-cyan-400/25 border-cyan-300 text-white'
                            : 'bg-white/[0.04] border-white/10 text-slate-400 hover:text-white'
                        }`}
                      >
                        {amt === 0 ? 'OFF' : `$${amt}`}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </ModalFrame>
    );
  }

  // =========================================================================
  // 3. PRO STRATEGY, 6-SYSTEM COUNTING, MONTE CARLO & PROVABLY FAIR LAB
  // =========================================================================
  if (activeDrawer === 'lab') {
    const cellColor = (code: string) => {
      switch (code) {
        case 'H':
          return 'bg-emerald-500/25 text-emerald-200 border-emerald-400/35';
        case 'S':
          return 'bg-rose-500/25 text-rose-200 border-rose-400/35';
        case 'D':
          return 'bg-amber-400/30 text-amber-100 border-amber-300/50';
        case 'P':
          return 'bg-cyan-400/25 text-cyan-100 border-cyan-300/45';
        case 'R':
          return 'bg-violet-500/25 text-violet-200 border-violet-400/45';
        default:
          return 'bg-white/5 text-slate-300 border-white/10';
      }
    };

    return (
      <ModalFrame
        title="Quant Strategy, Card Counting & 10,000-Hand Monte Carlo Lab"
        subtitle="Dynamic Basic Strategy Chart · 6 Counting Systems · Speed Drill · Bankroll Simulator · Provably Fair Audit"
        icon={<Cpu size={18} className="text-cyan-300" />}
        onClose={onClose}
        wide
      >
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2 flex-wrap border-b border-white/10 pb-3">
            {(
              [
                ['strategy', 'Basic Strategy Chart'],
                ['counting', '6-System Counting & Drill'],
                ['montecarlo', '10K Monte Carlo Simulator'],
                ['fair', 'Provably Fair Shoe'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setLabTab(id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition ${
                  labTab === id
                    ? 'bg-cyan-400/20 border-cyan-300/65 text-cyan-100'
                    : 'bg-white/[0.04] border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {labTab === 'strategy' && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between flex-wrap gap-2 text-[11px] font-mono">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2 py-0.5 rounded bg-emerald-500/25 text-emerald-200">H = Hit</span>
                  <span className="px-2 py-0.5 rounded bg-rose-500/25 text-rose-200">S = Stand</span>
                  <span className="px-2 py-0.5 rounded bg-amber-400/30 text-amber-100">D = Double</span>
                  <span className="px-2 py-0.5 rounded bg-cyan-400/25 text-cyan-100">P = Split</span>
                  <span className="px-2 py-0.5 rounded bg-violet-500/25 text-violet-200">R = Surrender</span>
                </div>
                <span className="text-slate-400">
                  Generated live for {rules.decks}D · {rules.dealerHitsSoft17 ? 'H17' : 'S17'} ·{' '}
                  {rules.doubleAfterSplit ? 'DAS' : 'No-DAS'} · Surrender: {rules.surrender.toUpperCase()}
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Hard Totals */}
                <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
                  <h4 className="text-xs font-bold text-cyan-300 mb-2 font-mono">HARD TOTALS vs DEALER UPCARD</h4>
                  <table className="w-full text-center font-mono text-[10px] border-separate border-spacing-1">
                    <thead>
                      <tr className="text-slate-400">
                        <th className="text-left px-1">YOU</th>
                        {strategyMatrix.dealerCols.map((d) => (
                          <th key={d}>{RANK_LABEL[d]}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {strategyMatrix.hardRows.map((row) => (
                        <tr key={row.total}>
                          <td className="text-left font-bold text-white px-1">H{row.total}</td>
                          {row.cells.map((c, idx) => (
                            <td key={idx} className={`rounded border py-0.5 font-bold ${cellColor(c)}`}>
                              {c}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Soft & Pairs */}
                <div className="flex flex-col gap-4">
                  <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
                    <h4 className="text-xs font-bold text-emerald-300 mb-2 font-mono">SOFT TOTALS (A + X)</h4>
                    <table className="w-full text-center font-mono text-[10px] border-separate border-spacing-1">
                      <thead>
                        <tr className="text-slate-400">
                          <th className="text-left px-1">SOFT</th>
                          {strategyMatrix.dealerCols.map((d) => (
                            <th key={d}>{RANK_LABEL[d]}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {strategyMatrix.softRows.map((row) => (
                          <tr key={row.total}>
                            <td className="text-left font-bold text-white px-1">S{row.total}</td>
                            {row.cells.map((c, idx) => (
                              <td key={idx} className={`rounded border py-0.5 font-bold ${cellColor(c)}`}>
                                {c}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
                    <h4 className="text-xs font-bold text-amber-300 mb-2 font-mono">PAIR SPLITTING</h4>
                    <table className="w-full text-center font-mono text-[10px] border-separate border-spacing-1">
                      <thead>
                        <tr className="text-slate-400">
                          <th className="text-left px-1">PAIR</th>
                          {strategyMatrix.dealerCols.map((d) => (
                            <th key={d}>{RANK_LABEL[d]}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {strategyMatrix.pairRows.map((row) => (
                          <tr key={row.rank}>
                            <td className="text-left font-bold text-white px-1">
                              {RANK_LABEL[row.rank]}-{RANK_LABEL[row.rank]}
                            </td>
                            {row.cells.map((c, idx) => (
                              <td key={idx} className={`rounded border py-0.5 font-bold ${cellColor(c)}`}>
                                {c}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {labTab === 'counting' && (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                {(Object.keys(COUNTING_SYSTEM_LABELS) as CountingSystemId[]).map((sys) => {
                  const meta = COUNTING_SYSTEM_LABELS[sys];
                  return (
                    <button
                      key={sys}
                      type="button"
                      onClick={() => onSelectCountingSystem(sys)}
                      className={`p-2.5 rounded-xl border text-left cursor-pointer transition ${
                        countingSystem === sys
                          ? 'bg-cyan-400/20 border-cyan-300 text-white'
                          : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      <div className="text-[11px] font-bold truncate">{meta.name}</div>
                      <div className="text-[9.5px] font-mono text-cyan-300/80">
                        {meta.level} · {meta.balanced ? 'Balanced' : 'Unbalanced'}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Exact Remaining Deck Composition */}
              <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-extrabold uppercase tracking-widest text-cyan-300">
                    Exact Live Shoe Composition ({telemetry.cardsRemaining} Cards Remaining)
                  </h4>
                  <span className="font-mono text-xs text-amber-300">
                    Ten-Ratio: {telemetry.tenRatioPct}% · Ace Surplus: {telemetry.aceSurplus >= 0 ? `+${telemetry.aceSurplus}` : telemetry.aceSurplus}
                  </span>
                </div>
                <div className="grid grid-cols-[repeat(13,minmax(0,1fr))] gap-1.5 text-center font-mono">
                  {ALL_RANKS.map((r: Rank) => {
                    const count = telemetry.rankCounts[r] ?? 0;
                    const maxPerRank = rules.decks * 4;
                    const pct = Math.round((count / Math.max(1, maxPerRank)) * 100);
                    return (
                      <div key={r} className="p-1.5 rounded-lg bg-black/45 border border-white/10 flex flex-col items-center gap-1">
                        <span className="text-[11px] font-black text-white">{RANK_LABEL[r]}</span>
                        <div className="w-full h-12 bg-white/5 rounded overflow-hidden flex items-end">
                          <div
                            className={`w-full rounded-t ${
                              r >= 10 || r === 14 ? 'bg-amber-400/80' : r <= 6 ? 'bg-cyan-400/80' : 'bg-slate-400/70'
                            }`}
                            style={{ height: `${Math.max(4, pct)}%` }}
                          />
                        </div>
                        <span className="text-[10px] text-slate-300 font-bold">{count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Interactive Speed Counting Flash Drill */}
              <div className="p-4 rounded-xl bg-gradient-to-br from-emerald-500/10 via-black/40 to-cyan-500/10 border border-emerald-400/30 flex flex-col gap-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <h4 className="text-xs font-extrabold uppercase tracking-widest text-emerald-300">
                      MIT 10-Card Speed Counting Trainer
                    </h4>
                    <p className="text-[11px] text-slate-400">
                      Compute the exact Running Count for these 10 cards using{' '}
                      <strong className="text-white">{COUNTING_SYSTEM_LABELS[countingSystem].name}</strong>.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={startCountDrill}
                    className="px-3.5 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/60 text-emerald-100 text-xs font-bold cursor-pointer hover:bg-emerald-500/30"
                  >
                    Deal 10-Card Flash Drill
                  </button>
                </div>

                {drillCards.length > 0 && (
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      {drillCards.map((c) => {
                        const red = c.suit === 'hearts' || c.suit === 'diamonds';
                        const sym =
                          c.suit === 'spades' ? '♠' : c.suit === 'hearts' ? '♥' : c.suit === 'diamonds' ? '♦' : '♣';
                        return (
                          <div
                            key={c.id}
                            className={`w-12 h-16 rounded-lg bg-[#0d1322] border border-white/20 flex flex-col items-center justify-center font-mono font-black text-sm shadow ${
                              red ? 'text-rose-400' : 'text-cyan-200'
                            }`}
                          >
                            <span>{RANK_LABEL[c.rank]}</span>
                            <span className="text-xs">{sym}</span>
                          </div>
                        );
                      })}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <input
                        type="number"
                        step="0.5"
                        value={drillGuess}
                        onChange={(e) => setDrillGuess(e.target.value)}
                        placeholder="Enter Running Count (e.g. +2)"
                        className="w-56 px-3 py-1.5 rounded-xl bg-black/55 border border-white/20 text-xs font-mono text-white outline-none focus:border-cyan-400"
                      />
                      <button
                        type="button"
                        onClick={checkCountDrill}
                        className="px-4 py-1.5 rounded-xl bg-cyan-400/20 border border-cyan-300/60 text-cyan-100 text-xs font-bold cursor-pointer"
                      >
                        Verify Count
                      </button>
                      {drillResult && (
                        <span className="text-xs font-mono text-amber-200 font-semibold">{drillResult}</span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {labTab === 'montecarlo' && (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
                <label className="flex flex-col gap-1">
                  <span className="text-[10px] font-mono uppercase text-slate-400">Sample Size</span>
                  <select
                    value={simHands}
                    onChange={(e) => setSimHands(Number(e.target.value) as 1000 | 5000 | 10000)}
                    className="bg-[#0b101d] text-white font-mono text-xs rounded-lg px-2.5 py-1.5 border border-white/15"
                  >
                    <option value={1000}>1,000 Hands</option>
                    <option value={5000}>5,000 Hands</option>
                    <option value={10000}>10,000 Hands</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[10px] font-mono uppercase text-slate-400">Base Unit ($)</span>
                  <input
                    type="number"
                    min={10}
                    max={5000}
                    step={10}
                    value={simUnit}
                    onChange={(e) => setSimUnit(Math.max(10, Number(e.target.value) || 25))}
                    className="bg-[#0b101d] text-white font-mono text-xs rounded-lg px-2.5 py-1.5 border border-white/15"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[10px] font-mono uppercase text-slate-400">Betting Progression</span>
                  <select
                    value={bettingStrategy}
                    onChange={(e) => onSelectBettingStrategy(e.target.value as BettingStrategyId)}
                    className="bg-[#0b101d] text-white font-mono text-xs rounded-lg px-2.5 py-1.5 border border-white/15"
                  >
                    {(Object.keys(BETTING_STRATEGIES) as BettingStrategyId[]).map((sid) => (
                      <option key={sid} value={sid}>{BETTING_STRATEGIES[sid].name}</option>
                    ))}
                  </select>
                </label>

                <div className="flex flex-col justify-end gap-1.5">
                  <label className="inline-flex items-center gap-2 text-[11px] text-cyan-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={simUseCount}
                      onChange={(e) => setSimUseCount(e.target.checked)}
                      className="accent-cyan-400"
                    />
                    <span>Use MIT 1–12 Hi-Lo Spread</span>
                  </label>
                  <button
                    type="button"
                    onClick={runSim}
                    className="w-full py-1.5 rounded-xl bg-gradient-to-r from-emerald-500/30 to-cyan-500/30 border border-cyan-300/60 text-white text-xs font-extrabold cursor-pointer hover:brightness-110 flex items-center justify-center gap-1.5"
                  >
                    <Play size={12} fill="currentColor" />
                    <span>Run Simulation</span>
                  </button>
                </div>
              </div>

              {simResult && (
                <div className="flex flex-col gap-3">
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 font-mono">
                    <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
                      <div className="text-[10px] text-slate-400">NET PROFIT</div>
                      <div className={`text-sm font-black ${simResult.netProfit >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                        {simResult.netProfit >= 0 ? '+' : '-'}${Math.abs(simResult.netProfit).toLocaleString()}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
                      <div className="text-[10px] text-slate-400">EV / 100 HANDS</div>
                      <div className="text-sm font-black text-cyan-200">
                        {simResult.evPer100Hands >= 0 ? '+' : '-'}${Math.abs(simResult.evPer100Hands).toLocaleString()}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
                      <div className="text-[10px] text-slate-400">WIN / BJ RATE</div>
                      <div className="text-sm font-black text-amber-200">
                        {simResult.winRatePct}% / {simResult.blackjackRatePct}%
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
                      <div className="text-[10px] text-slate-400">RISK OF RUIN</div>
                      <div className={`text-sm font-black ${simResult.riskOfRuinPct < 10 ? 'text-emerald-300' : 'text-rose-300'}`}>
                        {simResult.riskOfRuinPct}%
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
                      <div className="text-[10px] text-slate-400">PEAK / STD DEV</div>
                      <div className="text-sm font-black text-white">
                        ${(simResult.peakBankroll / 1000).toFixed(1)}k · ±${simResult.stdDeviation}
                      </div>
                    </div>
                  </div>

                  {/* SVG Trajectory Graph */}
                  <div className="p-4 rounded-xl bg-black/50 border border-white/10">
                    <div className="text-[10px] font-mono text-slate-400 mb-2">
                      BANKROLL TRAJECTORY ({simResult.handsSimulated.toLocaleString()} HANDS)
                    </div>
                    {(() => {
                      const pts = simResult.trajectory;
                      const maxV = Math.max(...pts, simResult.startBankroll + 1);
                      const minV = Math.min(...pts, 0);
                      const span = Math.max(1, maxV - minV);
                      const w = 820;
                      const h = 150;
                      const path = pts
                        .map((v, i) => {
                          const x = (i / Math.max(1, pts.length - 1)) * w;
                          const y = h - ((v - minV) / span) * (h - 16) - 8;
                          return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
                        })
                        .join(' ');
                      const baseY = h - ((simResult.startBankroll - minV) / span) * (h - 16) - 8;
                      return (
                        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-36">
                          <line
                            x1={0}
                            y1={baseY}
                            x2={w}
                            y2={baseY}
                            stroke="rgba(148,163,184,0.35)"
                            strokeDasharray="4 4"
                          />
                          <path
                            d={path}
                            fill="none"
                            stroke={simResult.netProfit >= 0 ? '#34d399' : '#fb7185'}
                            strokeWidth={2.5}
                          />
                        </svg>
                      );
                    })()}
                  </div>
                </div>
              )}
            </div>
          )}

          {labTab === 'fair' && (
            <div className="flex flex-col gap-4">
              <div className="p-4 rounded-xl bg-white/[0.03] border border-emerald-400/35 flex flex-col gap-3 font-mono text-xs">
                <div className="flex items-center gap-2 text-emerald-300 font-extrabold">
                  <Shield size={16} />
                  <span>PROVABLY FAIR DETERMINISTIC SHOE AUDIT</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg bg-black/45 border border-white/10">
                    <div className="text-[10px] text-slate-400">ACTIVE SHOE SEED</div>
                    <div className="text-cyan-200 font-bold break-all mt-0.5">{shoeSeed}</div>
                  </div>
                  <div className="p-3 rounded-lg bg-black/45 border border-white/10">
                    <div className="text-[10px] text-slate-400">VERIFICATION HASH (FINGERPRINT)</div>
                    <div className="text-amber-200 font-bold break-all mt-0.5">{shoeHash}</div>
                  </div>
                  <div className="p-3 rounded-lg bg-black/45 border border-white/10">
                    <div className="text-[10px] text-slate-400">OPENING BURN CARD</div>
                    <div className="text-white font-bold mt-0.5">
                      {burnCard ? `${RANK_LABEL[burnCard.rank]} of ${burnCard.suit.toUpperCase()}` : 'Hidden'}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-black/45 border border-white/10">
                    <div className="text-[10px] text-slate-400">PENETRATION / DECKS</div>
                    <div className="text-white font-bold mt-0.5">
                      {rules.decks} Decks · {telemetry.penetrationPct}% Dealt (Cut @ {rules.penetrationPct}%)
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap pt-2">
                  <input
                    type="text"
                    value={customSeedInput}
                    onChange={(e) => setCustomSeedInput(e.target.value)}
                    placeholder="Optional custom client seed..."
                    className="flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-black/55 border border-white/15 text-xs text-white outline-none focus:border-cyan-400"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      onReshuffleSeed(customSeedInput.trim() || undefined);
                      setCustomSeedInput('');
                    }}
                    className="px-4 py-2 rounded-xl bg-cyan-400/20 border border-cyan-300/60 text-cyan-100 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <RefreshCw size={13} />
                    <span>Reshuffle Fresh Verified Shoe</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </ModalFrame>
    );
  }

  // =========================================================================
  // 4. 6-PLAYER ELIMINATION CHAMPIONSHIP TOURNAMENT
  // =========================================================================
  if (activeDrawer === 'tournament') {
    const hero = tournament.players.find((p) => p.isHero);
    const ranked = [...tournament.players].sort((a, b) => b.chips - a.chips);
    const leaderChips = ranked[0]?.chips ?? 0;
    const isFinished = tournament.active && tournament.round > tournament.maxRounds;

    return (
      <ModalFrame
        title="Elimination Blackjack Championship (6-Player Bracket)"
        subtitle={`Prize Pool: $${tournament.prizePool.toLocaleString()} · 5 Rounds · Elimination Cuts on Rounds 3 & 4 · 1 Secret Bet`}
        icon={<Swords size={18} className="text-rose-400" />}
        onClose={onClose}
      >
        <div className="flex flex-col gap-4">
          {!tournament.active ? (
            <div className="p-6 rounded-2xl bg-gradient-to-br from-rose-500/15 via-[#090d1a] to-amber-500/15 border border-rose-400/35 text-center flex flex-col items-center gap-3">
              <Trophy size={36} className="text-amber-300" />
              <h4 className="text-lg font-black text-white">Enter the 6-Player Elimination Bracket</h4>
              <p className="text-xs text-slate-300 max-w-lg">
                Start with $2,500 tournament chips alongside 5 AI pros. Lowest stacks are eliminated after Rounds 3 &amp; 4. Use your 1 concealed <strong>Secret Bet</strong> on a decisive hand to steal the $15,000 championship purse!
              </p>
              <button
                type="button"
                onClick={onStartTournament}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-rose-500 text-black font-black text-xs tracking-wider uppercase cursor-pointer shadow-lg hover:brightness-110"
              >
                Start Championship Tournament
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2 flex-wrap p-3 rounded-xl bg-white/[0.04] border border-white/10 font-mono text-xs">
                <span className="text-amber-300 font-black">
                  {isFinished ? 'CHAMPIONSHIP COMPLETE' : `ROUND ${tournament.round} / ${tournament.maxRounds}`}
                </span>
                <span className="text-cyan-200">{tournament.statusMessage}</span>
                <span className="text-slate-300">
                  Gap to #1:{' '}
                  <strong className="text-white">
                    {hero && hero.chips >= leaderChips
                      ? 'CHIP LEADER!'
                      : `-$${Math.max(0, leaderChips - (hero?.chips ?? 0)).toLocaleString()}`}
                  </strong>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {ranked.map((p, idx) => (
                  <div
                    key={p.id}
                    className={`p-3 rounded-xl border flex items-center justify-between ${
                      p.eliminated
                        ? 'opacity-45 bg-rose-500/10 border-rose-500/25'
                        : p.isHero
                        ? 'bg-cyan-400/12 border-cyan-400/55'
                        : 'bg-white/[0.03] border-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-6 h-6 rounded-full bg-black/50 font-mono text-xs font-black text-amber-300 flex items-center justify-center">
                        #{idx + 1}
                      </span>
                      <div>
                        <div className="text-xs font-bold text-white flex items-center gap-1.5">
                          <span>{p.name}</span>
                          {p.isHero && (
                            <span className="px-1 rounded bg-cyan-400/25 text-cyan-200 text-[9px] font-mono">YOU</span>
                          )}
                          {tournament.players[tournament.buttonIndex]?.id === p.id && !p.eliminated && (
                            <span className="px-1 rounded bg-amber-400/25 text-amber-200 text-[9px] font-mono">BTN</span>
                          )}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400">
                          {p.eliminated
                            ? 'ELIMINATED'
                            : p.lastDelta !== 0
                            ? `Last: ${p.lastDelta > 0 ? '+' : '-'}$${Math.abs(p.lastDelta).toLocaleString()}`
                            : 'Active'}
                        </div>
                      </div>
                    </div>
                    <div className="font-mono text-sm font-black text-amber-200">
                      ${p.chips.toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>

              {!isFinished && hero && !hero.eliminated ? (
                <div className="p-4 rounded-xl bg-black/45 border border-cyan-400/30 flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-mono text-slate-300">ROUND WAGER:</span>
                    {[100, 250, 500, 1000, hero.chips].map((amt, idx) => (
                      <button
                        key={`${amt}-${idx}`}
                        type="button"
                        onClick={() => setTourneyBet(Math.min(hero.chips, amt))}
                        className={`px-2.5 py-1 rounded-lg font-mono text-xs font-bold border cursor-pointer ${
                          tourneyBet === Math.min(hero.chips, amt)
                            ? 'bg-cyan-400/25 border-cyan-300 text-white'
                            : 'bg-white/[0.04] border-white/10 text-slate-400'
                        }`}
                      >
                        {idx === 4 ? 'ALL-IN' : `$${amt}`}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    {!hero.secretBetUsed && (
                      <button
                        type="button"
                        onClick={() => setTourneySecret((v) => !v)}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                          tourneySecret
                            ? 'bg-amber-400/25 border-amber-300 text-amber-100'
                            : 'bg-white/[0.04] border-white/15 text-slate-300'
                        }`}
                      >
                        {tourneySecret ? '🔒 Secret Bet ARMED' : 'Arm Secret Bet'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        onPlayTournamentRound(Math.min(hero.chips, Math.max(25, tourneyBet)), tourneySecret);
                        setTourneySecret(false);
                      }}
                      className="px-4 py-1.5 rounded-xl bg-emerald-500 text-black font-black text-xs cursor-pointer hover:brightness-110"
                    >
                      Play Round {tournament.round} →
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={onStartTournament}
                    className="px-5 py-2 rounded-xl bg-amber-400 text-black font-black text-xs cursor-pointer"
                  >
                    Start Rematch Championship
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </ModalFrame>
    );
  }

  // =========================================================================
  // 5. HAND HISTORY, ANALYTICS & 24 ACHIEVEMENTS
  // =========================================================================
  if (activeDrawer === 'history') {
    const accuracyPct =
      stats.totalDecisions > 0
        ? Math.round((stats.correctDecisions / stats.totalDecisions) * 100)
        : 100;
    const vipTier =
      stats.compPoints >= 5000
        ? 'Sovereign'
        : stats.compPoints >= 2000
        ? 'Obsidian'
        : stats.compPoints >= 800
        ? 'Diamond'
        : stats.compPoints >= 300
        ? 'Platinum'
        : stats.compPoints >= 100
        ? 'Gold'
        : 'Bronze';

    return (
      <ModalFrame
        title="Session Analytics, Hand Audit Log & 24 Achievements"
        subtitle={`VIP Salon Tier: ${vipTier} · GTO Accuracy: ${accuracyPct}% · ${stats.unlockedAchievements.length}/${BLACKJACK_ACHIEVEMENTS.length} Badges`}
        icon={<BarChart3 size={18} className="text-emerald-300" />}
        onClose={onClose}
        wide
      >
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2 flex-wrap border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setHistoryTab('log')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                  historyTab === 'log'
                    ? 'bg-cyan-400/20 border-cyan-300 text-white'
                    : 'bg-white/[0.04] border-white/10 text-slate-400'
                }`}
              >
                Analytics & Hand Log ({history.length})
              </button>
              <button
                type="button"
                onClick={() => setHistoryTab('achievements')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                  historyTab === 'achievements'
                    ? 'bg-amber-400/20 border-amber-300 text-amber-100'
                    : 'bg-white/[0.04] border-white/10 text-slate-400'
                }`}
              >
                24 Blackjack Achievements ({stats.unlockedAchievements.length}/24)
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => exportHistory('json')}
                className="px-2.5 py-1.5 rounded-lg bg-white/[0.05] border border-white/15 text-[11px] font-mono text-cyan-200 hover:bg-white/10 cursor-pointer inline-flex items-center gap-1"
              >
                <Download size={12} /> JSON
              </button>
              <button
                type="button"
                onClick={() => exportHistory('csv')}
                className="px-2.5 py-1.5 rounded-lg bg-white/[0.05] border border-white/15 text-[11px] font-mono text-emerald-200 hover:bg-white/10 cursor-pointer inline-flex items-center gap-1"
              >
                <Download size={12} /> CSV
              </button>
              <button
                type="button"
                onClick={onResetSessionStats}
                className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 border border-rose-400/35 text-[11px] font-mono text-rose-200 hover:bg-rose-500/25 cursor-pointer inline-flex items-center gap-1"
              >
                <RotateCcw size={12} /> Reset
              </button>
            </div>
          </div>

          {historyTab === 'log' ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 font-mono text-xs">
                <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10">
                  <div className="text-[9.5px] text-slate-400">HANDS</div>
                  <div className="font-black text-white">{stats.handsPlayed}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10">
                  <div className="text-[9.5px] text-slate-400">W / L / P</div>
                  <div className="font-black text-emerald-300">
                    {stats.handsWon}/{stats.handsLost}/{stats.handsPushed}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10">
                  <div className="text-[9.5px] text-slate-400">BLACKJACKS</div>
                  <div className="font-black text-amber-300">{stats.blackjacksHit}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10">
                  <div className="text-[9.5px] text-slate-400">BEST STREAK</div>
                  <div className="font-black text-orange-300">{stats.bestStreak}🔥</div>
                </div>
                <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10">
                  <div className="text-[9.5px] text-slate-400">BIGGEST WIN</div>
                  <div className="font-black text-cyan-300">${stats.biggestWin.toLocaleString()}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10">
                  <div className="text-[9.5px] text-slate-400">NET SESSION</div>
                  <div className={`font-black ${stats.totalNetProfit >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                    {stats.totalNetProfit >= 0 ? '+' : '-'}${Math.abs(stats.totalNetProfit).toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-1.5 max-h-[340px] overflow-y-auto pr-1">
                {history.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400 font-mono">
                    Deal your first hand to begin recording audited hand history & GTO decision grades.
                  </div>
                ) : (
                  history.map((h) => (
                    <div
                      key={h.id}
                      className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between gap-3 font-mono text-[11px]"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="px-1.5 py-0.5 rounded bg-white/10 text-slate-200 font-bold">
                          #{h.handNumber}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded font-black ${
                            h.grade === 'S+' || h.grade === 'A'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : h.grade === 'B'
                              ? 'bg-amber-400/20 text-amber-200'
                              : 'bg-rose-500/20 text-rose-300'
                          }`}
                        >
                          {h.grade}
                        </span>
                        <span className="text-slate-300 truncate">
                          Dlr [{h.dealerCards.join(' ')} = {h.dealerTotal}] · You:{' '}
                          {h.playerHands.map((p) => `[${p.cards.join(' ')} = ${p.total} ${p.outcome.toUpperCase()}]`).join(' ')}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-slate-400">TC {h.trueCountAtDeal >= 0 ? `+${h.trueCountAtDeal}` : h.trueCountAtDeal}</span>
                        <span className={`font-black ${h.totalNet >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                          {h.totalNet >= 0 ? '+' : '-'}${Math.abs(h.totalNet).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {BLACKJACK_ACHIEVEMENTS.map((ach) => {
                const unlocked = stats.unlockedAchievements.includes(ach.id);
                return (
                  <div
                    key={ach.id}
                    className={`p-3 rounded-xl border flex items-start gap-3 ${
                      unlocked
                        ? 'bg-amber-400/12 border-amber-300/55'
                        : 'bg-white/[0.025] border-white/10 opacity-70'
                    }`}
                  >
                    <div className="w-9 h-9 rounded-lg bg-black/50 border border-white/15 flex items-center justify-center text-base shrink-0">
                      {ach.icon}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-extrabold text-white truncate">{ach.title}</span>
                        {unlocked && <CheckCircle2 size={13} className="text-amber-300 shrink-0" />}
                      </div>
                      <p className="text-[10.5px] text-slate-400 leading-snug mt-0.5">{ach.description}</p>
                      <div className="text-[10px] font-mono text-amber-300 mt-1">
                        Reward: +${ach.rewardChips.toLocaleString()}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </ModalFrame>
    );
  }

  // =========================================================================
  // 6. 100-ITEM QoL SETTINGS & CUSTOMIZATION MODAL
  // =========================================================================
  if (activeDrawer === 'qol') {
    const renderToggle = (key: keyof BlackjackQoLSettings, label: string, desc: string) => {
      const checked = Boolean(qol[key]);
      return (
        <button
          key={key}
          type="button"
          onClick={() => onUpdateQoL({ [key]: !checked } as Partial<BlackjackQoLSettings>)}
          className={`p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer transition ${
            checked
              ? 'bg-cyan-400/12 border-cyan-400/45 text-white'
              : 'bg-white/[0.025] border-white/10 text-slate-400 hover:text-slate-200'
          }`}
        >
          <div className="min-w-0">
            <div className="text-[11.5px] font-bold truncate">{label}</div>
            <div className="text-[10px] text-slate-400 leading-tight">{desc}</div>
          </div>
          <div
            className={`w-9 h-5 rounded-full p-0.5 transition shrink-0 ${
              checked ? 'bg-cyan-400' : 'bg-white/15'
            }`}
          >
            <div
              className={`w-4 h-4 rounded-full bg-[#060912] transition-transform ${
                checked ? 'translate-x-4' : 'translate-x-0'
              }`}
            />
          </div>
        </button>
      );
    };

    return (
      <ModalFrame
        title="100 Blackjack QoL Settings (Wave 1 + Wave 2)"
        subtitle="Every visual, automation, safety, audio, ergonomics & multi-window preference saved automatically"
        icon={<Sliders size={18} className="text-cyan-300" />}
        onClose={onClose}
        wide
      >
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2 flex-wrap border-b border-white/10 pb-3">
            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  ['visuals', 'Visuals, Portal & Felt'],
                  ['hud', 'Coach & Count HUD'],
                  ['auto', 'Automation & Pacing'],
                  ['safety', 'Safety & Limits'],
                  ['controls', 'Controls & Audio'],
                  ['wave2', 'Wave 2 Pro QoL'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setQolTab(id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                    qolTab === id
                      ? 'bg-cyan-400/20 border-cyan-300 text-white'
                      : 'bg-white/[0.04] border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onResetQoL}
              className="px-3 py-1.5 rounded-xl bg-rose-500/15 border border-rose-400/35 text-rose-200 text-xs font-bold cursor-pointer"
            >
              Reset 100 Defaults
            </button>
          </div>

          {qolTab === 'visuals' && (
            <div className="flex flex-col gap-4">
              {/* Portal Transition Picker */}
              <div>
                <div className="text-[10.5px] font-mono uppercase tracking-widest text-amber-300 mb-2">
                  Portal Transition Engine (Preview Live)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    [
                      ['vault_rift', 'Hyper-Vault Rift'],
                      ['card_flip_3d', '3D Card Flip'],
                      ['laser_shatter', 'Cyber Laser Shatter'],
                      ['chip_vortex', 'Chip Vortex Tunnel'],
                    ] as [PortalTransitionStyle, string][]
                  ).map(([id, label]) => (
                    <div
                      key={id}
                      className={`p-2.5 rounded-xl border flex flex-col gap-1.5 ${
                        qol.portalTransition === id
                          ? 'bg-amber-400/15 border-amber-300 text-white'
                          : 'bg-white/[0.03] border-white/10 text-slate-300'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onUpdateQoL({ portalTransition: id })}
                        className="text-xs font-bold text-left cursor-pointer"
                      >
                        {label}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateQoL({ portalTransition: id });
                          onClose();
                          onTriggerPortalPreview(id);
                        }}
                        className="text-[10px] font-mono text-cyan-300 hover:underline text-left cursor-pointer"
                      >
                        Preview Warp FX →
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* 8 Blackjack Felt Themes */}
              <div>
                <div className="text-[10.5px] font-mono uppercase tracking-widest text-cyan-300 mb-2">
                  8 Luxury Blackjack Felt Themes
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(Object.keys(BLACKJACK_FELT_THEMES) as BlackjackFeltTheme[]).map((fid) => {
                    const ft = BLACKJACK_FELT_THEMES[fid];
                    return (
                      <button
                        key={fid}
                        type="button"
                        onClick={() => onUpdateQoL({ feltTheme: fid })}
                        className={`p-2.5 rounded-xl border flex items-center gap-2 cursor-pointer ${
                          qol.feltTheme === fid
                            ? 'bg-cyan-400/15 border-cyan-300 text-white'
                            : 'bg-white/[0.03] border-white/10 text-slate-300'
                        }`}
                      >
                        <span
                          className="w-5 h-5 rounded-full border border-white/40 shrink-0"
                          style={{ backgroundColor: ft.swatch }}
                        />
                        <span className="text-[11px] font-bold truncate">{ft.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 8 Dealer Personas */}
              <div>
                <div className="text-[10.5px] font-mono uppercase tracking-widest text-emerald-300 mb-2">
                  8 Interactive Dealer Personas
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(Object.keys(DEALER_PERSONAS) as DealerPersonaId[]).map((did) => {
                    const dp = DEALER_PERSONAS[did];
                    return (
                      <button
                        key={did}
                        type="button"
                        onClick={() => onUpdateQoL({ dealerPersona: did })}
                        className={`p-2.5 rounded-xl border text-left cursor-pointer ${
                          qol.dealerPersona === did
                            ? 'bg-emerald-500/15 border-emerald-400 text-white'
                            : 'bg-white/[0.03] border-white/10 text-slate-300'
                        }`}
                      >
                        <div className="text-xs font-bold truncate">{dp.name}</div>
                        <div className="text-[10px] font-mono text-slate-400 truncate">{dp.venue}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <label className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col gap-1">
                  <span className="text-[10px] font-mono uppercase text-slate-400">Card Scale</span>
                  <select
                    value={qol.cardScale}
                    onChange={(e) => onUpdateQoL({ cardScale: e.target.value as BlackjackQoLSettings['cardScale'] })}
                    className="bg-[#0b101d] text-white text-xs font-mono rounded px-2 py-1 border border-white/15"
                  >
                    <option value="compact">Compact</option>
                    <option value="standard">Standard</option>
                    <option value="jumbo">Jumbo High-Vis</option>
                  </select>
                </label>
                <label className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col gap-1">
                  <span className="text-[10px] font-mono uppercase text-slate-400">Camera POV</span>
                  <select
                    value={qol.cameraAngle}
                    onChange={(e) => onUpdateQoL({ cameraAngle: e.target.value as BlackjackQoLSettings['cameraAngle'] })}
                    className="bg-[#0b101d] text-white text-xs font-mono rounded px-2 py-1 border border-white/15"
                  >
                    <option value="flat">Overhead 0°</option>
                    <option value="broadcast">Broadcast 9°</option>
                    <option value="immersive">Immersive 15°</option>
                  </select>
                </label>
                <label className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col gap-1">
                  <span className="text-[10px] font-mono uppercase text-slate-400">Rail LED Glow</span>
                  <select
                    value={qol.tableRailGlowIntensity}
                    onChange={(e) =>
                      onUpdateQoL({
                        tableRailGlowIntensity: e.target.value as BlackjackQoLSettings['tableRailGlowIntensity'],
                      })
                    }
                    className="bg-[#0b101d] text-white text-xs font-mono rounded px-2 py-1 border border-white/15"
                  >
                    <option value="subtle">Subtle</option>
                    <option value="vivid">Vivid</option>
                    <option value="hyper">Hyper Neon</option>
                  </select>
                </label>
              </div>
            </div>
          )}

          {qolTab === 'hud' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {renderToggle('showCoachHints', 'Live Basic Strategy Coach', 'Show real-time optimal action & I18 deviations.')}
              {renderToggle('coachGlowOnButton', 'Optimal Button Halo Ring', 'Highlight the mathematically best action button.')}
              {renderToggle('showTrueCountHud', 'True Count Telemetry', 'Display live decks-remaining True Count.')}
              {renderToggle('showRunningCount', 'Running Count Readout', 'Display raw Running Count alongside TC.')}
              {renderToggle('showDeckComposition', 'Mini Deck Composition Bar', 'Compact live remaining rank bar in left wing.')}
              {renderToggle('showDealerBustPct', 'Dealer Bust % Pill', 'Show exact dealer bust rate for active upcard.')}
              {renderToggle('showPlayerBustPct', 'Player Bust-on-Hit %', 'Show exact shoe-aware next-card bust odds.')}
              {renderToggle('showEvTooltip', 'Live Action EV Comparison', 'Show Hit/Stand/Double/Split EV rows.')}
              {renderToggle('showHouseEdgeBadge', 'Header House Edge Badge', 'Display exact live table house edge %.')}
              {renderToggle('showBetSpreadAdvisor', 'MIT 1–12 Spread Advisor', 'Recommend exact unit spread for True Count.')}
              {renderToggle('showShoeMeter', 'Acrylic Shoe Gauge', 'Show physical depleting card shoe on felt.')}
              {renderToggle('showDiscardTray', 'Visual Discard Tray', 'Show rising discard card stack on felt.')}
              {renderToggle('showTableArcText', 'Curved Felt Rule Arc', 'Classic curved payout typography on felt.')}
              {renderToggle('showChipStacks3D', '3D Stacked Chip Towers', 'Render tactile multi-color chip towers on boxes.')}
              {renderToggle('showWinParticles', 'Celebratory Gold Particles', 'Sparkle burst on Blackjacks and big hits.')}
              {renderToggle('showProfitSparkline', 'Live Session P&L Sparkline', 'Real-time profit SVG curve in right wing.')}
            </div>
          )}

          {qolTab === 'auto' && (
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <label className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col gap-1">
                  <span className="text-[10px] font-mono uppercase text-slate-400">Deal Velocity</span>
                  <select
                    value={qol.dealSpeed}
                    onChange={(e) => onUpdateQoL({ dealSpeed: e.target.value as BlackjackQoLSettings['dealSpeed'] })}
                    className="bg-[#0b101d] text-white text-xs font-mono rounded px-2 py-1 border border-white/15"
                  >
                    <option value="cinematic">Cinematic</option>
                    <option value="normal">Normal</option>
                    <option value="fast">Fast</option>
                    <option value="turbo">Turbo Instant</option>
                  </select>
                </label>
                <label className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col gap-1">
                  <span className="text-[10px] font-mono uppercase text-slate-400">AI Table Companions</span>
                  <select
                    value={qol.companionCount}
                    onChange={(e) => onUpdateQoL({ companionCount: Number(e.target.value) as 0 | 1 | 2 | 3 | 4 })}
                    className="bg-[#0b101d] text-white text-xs font-mono rounded px-2 py-1 border border-white/15"
                  >
                    {[0, 1, 2, 3, 4].map((n) => (
                      <option key={n} value={n}>{n} AI Companion{n !== 1 ? 's' : ''}</option>
                    ))}
                  </select>
                </label>
                <label className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col gap-1">
                  <span className="text-[10px] font-mono uppercase text-slate-400">Auto-Deal Delay ({qol.autoDealDelayMs}ms)</span>
                  <input
                    type="range"
                    min={600}
                    max={3000}
                    step={200}
                    value={qol.autoDealDelayMs}
                    onChange={(e) => onUpdateQoL({ autoDealDelayMs: Number(e.target.value) })}
                    className="accent-cyan-400 mt-1"
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {renderToggle('autoStandOn21', 'Auto-Stand on 21', 'Immediately lock in 21 without extra clicks.')}
                {renderToggle('autoStandOnSoft21', 'Auto-Stand on Soft 21', 'Auto-stand multi-card Soft 21 hands.')}
                {renderToggle('autoDeclineInsurance', 'Auto-Decline Insurance', 'Skip negative-EV insurance prompts automatically.')}
                {renderToggle('autoTakeEvenMoney', 'Auto-Take Even Money', 'Lock 1:1 payout immediately on BJ vs Ace.')}
                {renderToggle('autoRebet', 'Auto-Rebet Previous Wager', 'Reload your prior box bets after every hand.')}
                {renderToggle('autoDealAfterRebet', 'Auto-Deal After Rebet', 'Continuous hands-free dealing cadence.')}
                {renderToggle('autoSplitAces', 'Auto-Split Pocket Aces', 'Instantly split dealt Aces.')}
                {renderToggle('autoSplitEights', 'Auto-Split Pocket 8s', 'Instantly split dealt 8-8 pairs.')}
                {renderToggle('autoApplyStrategyBet', 'Auto-Apply Progression Bet', 'Use active betting progression automatically.')}
                {renderToggle('rememberLastSideBets', 'Remember Side Bets', 'Keep armed side bets across rounds.')}
                {renderToggle('autoAdvanceSplitBoxes', 'Auto-Advance Split Boxes', 'Smooth focus shift across active split hands.')}
                {renderToggle('showAiCompanions', 'Show AI Companions', 'Display flanking AI players & Bet-Behind.')}
              </div>
            </div>
          )}

          {qolTab === 'safety' && (
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {renderToggle('misclickShieldHard17', 'Misclick Shield: Hard 17+ Hit', 'Warn before accidentally hitting Hard 17 or higher.')}
                {renderToggle('misclickShieldLowStand', 'Misclick Shield: ≤11 Stand', 'Warn before standing when you cannot bust.')}
                {renderToggle('misclickShieldDouble12Plus', 'Misclick Shield: Hard 12+ Double', 'Warn before doubling stiff totals 12–16.')}
                {renderToggle('confirmAllInBet', 'Confirm All-In Slam', 'Prompt before betting full bankroll.')}
                {renderToggle('confirmSurrender', 'Confirm Surrender', 'Prompt before surrendering half wager.')}
                {renderToggle('confirmLeaveMidHand', 'Confirm Exit Mid-Hand', 'Warn before leaving table while hand is live.')}
                {renderToggle('stopLossEnabled', 'Stop-Loss Guardrail', 'Alert & pause auto-play at stop-loss limit.')}
                {renderToggle('winGoalEnabled', 'Win-Goal Celebration Alert', 'Alert when reaching session profit target.')}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <label className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col gap-1">
                  <span className="text-[10px] font-mono uppercase text-slate-400">Stop-Loss Limit ($)</span>
                  <input
                    type="number"
                    min={100}
                    step={100}
                    value={qol.stopLossLimit}
                    onChange={(e) => onUpdateQoL({ stopLossLimit: Math.max(100, Number(e.target.value) || 1000) })}
                    className="bg-[#0b101d] text-white text-xs font-mono rounded px-2 py-1 border border-white/15"
                  />
                </label>
                <label className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col gap-1">
                  <span className="text-[10px] font-mono uppercase text-slate-400">Win-Goal Limit ($)</span>
                  <input
                    type="number"
                    min={250}
                    step={250}
                    value={qol.winGoalLimit}
                    onChange={(e) => onUpdateQoL({ winGoalLimit: Math.max(250, Number(e.target.value) || 2500) })}
                    className="bg-[#0b101d] text-white text-xs font-mono rounded px-2 py-1 border border-white/15"
                  />
                </label>
                <label className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col gap-1">
                  <span className="text-[10px] font-mono uppercase text-slate-400">Break Reminder (min)</span>
                  <select
                    value={qol.breakReminderMinutes}
                    onChange={(e) => onUpdateQoL({ breakReminderMinutes: Number(e.target.value) })}
                    className="bg-[#0b101d] text-white text-xs font-mono rounded px-2 py-1 border border-white/15"
                  >
                    <option value={0}>Off</option>
                    <option value={15}>Every 15 min</option>
                    <option value={30}>Every 30 min</option>
                    <option value={60}>Every 60 min</option>
                  </select>
                </label>
              </div>
            </div>
          )}

          {qolTab === 'controls' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {renderToggle('showHotkeys', 'Button Hotkey Badges', 'Show [H][S][D][P][R] key hints on buttons.')}
              {renderToggle('spacebarSmartAction', 'Spacebar Smart Deal/Rebet', 'Space deals or rebets cleanly.')}
              {renderToggle('enterToDeal', 'Enter Instant Deal', 'Press Enter to deal active bets.')}
              {renderToggle('numberKeysSelectChip', 'Keys 1–8 Chip Selection', 'Switch chip denominations with top number row.')}
              {renderToggle('scrollWheelChipSizing', 'Scroll-Wheel Chip Cycle', 'Scroll over chip rack to step denominations.')}
              {renderToggle('rightClickUndoChip', 'Right-Click Box Chip Undo', 'Right-click betting circle to pop last chip.')}
              {renderToggle('soundVoiceCallouts', 'Dealer Speech Callouts', 'Optional WebSpeech spoken croupier voice.')}
              {renderToggle('cardDealAudioPitch', 'Dynamic Pitch-Scaled Deal SFX', 'Subtle rising pitch cadence on consecutive cards.')}
              {renderToggle('chipClickTactile', 'Tactile Chip Acoustics', 'Crisp clay chip click sound on every bet.')}
              {renderToggle('ambientCasinoMurmur', 'Velvet Salon Ambient Bed', 'Warm subtle midnight casino lounge synth.')}
              {renderToggle('keyboardShortcutsCheatbar', 'Footer Hotkey Cheat Ribbon', 'Compact keyboard legend below action bar.')}
              {renderToggle('sessionTimerVisible', 'Header Session Clock', 'Show live elapsed play timer.')}
            </div>
          )}

          {qolTab === 'wave2' && (
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <label className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col gap-1">
                  <span className="text-[10px] font-mono uppercase text-slate-400">Lounge Drink Service</span>
                  <select
                    value={qol.drinkServiceAmbiance}
                    onChange={(e) =>
                      onUpdateQoL({ drinkServiceAmbiance: e.target.value as BlackjackQoLSettings['drinkServiceAmbiance'] })
                    }
                    className="bg-[#0b101d] text-white text-xs font-mono rounded px-2 py-1 border border-white/15"
                  >
                    <option value="espresso">☕ Espresso Martini</option>
                    <option value="champagne">🥂 Vintage Champagne</option>
                    <option value="whiskey">🥃 Single Malt Scotch</option>
                    <option value="matcha">🍵 Ceremonial Matcha</option>
                    <option value="none">None</option>
                  </select>
                </label>
                <label className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col gap-1">
                  <span className="text-[10px] font-mono uppercase text-slate-400">Base Betting Unit ($)</span>
                  <input
                    type="number"
                    min={5}
                    max={5000}
                    step={5}
                    value={qol.currencyUnitSize}
                    onChange={(e) => onUpdateQoL({ currencyUnitSize: Math.max(5, Number(e.target.value) || 25) })}
                    className="bg-[#0b101d] text-white text-xs font-mono rounded px-2 py-1 border border-white/15"
                  />
                </label>
                <label className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col gap-1">
                  <span className="text-[10px] font-mono uppercase text-slate-400">Deal Arc Physics</span>
                  <select
                    value={qol.cardDealArcPhysics}
                    onChange={(e) =>
                      onUpdateQoL({ cardDealArcPhysics: e.target.value as BlackjackQoLSettings['cardDealArcPhysics'] })
                    }
                    className="bg-[#0b101d] text-white text-xs font-mono rounded px-2 py-1 border border-white/15"
                  >
                    <option value="glide">Smooth Glide</option>
                    <option value="crisp">Crisp Casino</option>
                    <option value="snap">Hyper Snap</option>
                  </select>
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {renderToggle('leftHandedLayout', 'Left-Handed HUD Mirror', 'Swaps Left and Right telemetry wings.')}
                {renderToggle('zenFocusMode', 'Zen Focus Mode', 'Collapses side telemetry for pure felt cinema.')}
                {renderToggle('compactTopBar', 'Compact Top Command Bar', 'Maximizes vertical felt room on laptops.')}
                {renderToggle('highContrastFelt', 'High-Contrast Luminance', 'Boosts border & text contrast across UI.')}
                {renderToggle('fourColorBlackjackDeck', '4-Color Blackjack Deck', 'Blue Diamonds & Green Clubs for suited bonuses.')}
                {renderToggle('colorblindPipBadges', 'Colorblind Pip Enhancements', 'Distinct suit styling for effortless clarity.')}
                {renderToggle('largePrintScores', 'Large-Print Hand Totals', 'Bigger bold hand score pills.')}
                {renderToggle('reducedMotionPortal', 'Reduced-Motion Quick Portal', 'Fast crisp fade instead of heavy 3D warp.')}
                {renderToggle('highlightSoftTotals', 'Soft-Total Emerald Shimmer', 'Highlights Soft Ace hands clearly.')}
                {renderToggle('highlightSplitPairs', 'Splittable Pair Halo', 'Highlights matching pairs ready to split.')}
                {renderToggle('animateDealerPeek', 'Animated Dealer Peek Flash', 'Visual indicator when dealer peeks Ace/10.')}
                {renderToggle('showCardBurnIndicator', 'Opening Burn Card Badge', 'Shows burn indicator by discard tray.')}
                {renderToggle('showCutCardLine', 'Yellow Cut-Card Marker', 'Renders cut-card notch on shoe gauge.')}
                {renderToggle('showTenRatioGauge', 'Ten-Density Ratio Gauge', 'Displays live % of 10-point cards remaining.')}
                {renderToggle('showAceSurplusMeter', 'Ace Surplus Meter', 'Displays live remaining Ace surplus.')}
                {renderToggle('showKellyBetChip', '1-Click Half-Kelly Chip', 'Quick button sizing bet to Kelly math.')}
                {renderToggle('dimInactiveSplitBoxes', 'Dim Inactive Multi-Boxes', 'Subtly dims waiting boxes to highlight active play.')}
                {renderToggle('pulseActiveBoxLaser', 'Pulse Active Box Laser', 'Glowing perimeter laser on acting hand.')}
                {renderToggle('showNetProfitInBB', 'Show P&L in Base Units (u)', 'Displays profit in betting units alongside $.')}
                {renderToggle('privacyHideBankroll', 'Streamer Privacy Bankroll Mask', 'Hides live bankroll figure as •••••.')}
                {renderToggle('autoClaimComps', 'Auto-Claim VIP Cashback', 'Automatically redeems rebates every 10 hands.')}
                {renderToggle('crossWindowSyncEnabled', 'Cross-Window Live Sync', 'Syncs bankroll & settings with popped-out windows.')}
                {renderToggle('showLightningBanner', 'Lightning Voltage Banner', 'Shows 2×–25× multiplier matrix in Lightning 21.')}
                {renderToggle('showJackpotTicker', 'Quantum Jackpot Live Ticker', 'Shows ticking progressive jackpot on felt.')}
                {renderToggle('provablyFairBadgeVisible', 'Provably Fair Header Pill', 'Quick audit shortcut right in the top bar.')}
                {renderToggle('showCoachAccuracyMeter', 'Live GTO Accuracy Meter', 'Displays career strategy precision in HUD.')}
              </div>
            </div>
          )}
        </div>
      </ModalFrame>
    );
  }

  // =========================================================================
  // 7. INTERACTIVE 300-UPGRADE CODEX (WAVE 1: 100+50 | WAVE 2: 100+50)
  // =========================================================================
  if (activeDrawer === 'codex') {
    return (
      <ModalFrame
        title="APEX // BLACKJACK 21 — Complete 300-Upgrade Matrix"
        subtitle="Wave 1 (100 Features + 50 QoL) + Wave 2 (100 Features + 50 QoL) · Every item live & interactive"
        icon={<BookOpen size={18} className="text-amber-300" />}
        onClose={onClose}
        wide
      >
        <div className="flex flex-col gap-3.5">
          {/* Summary KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono">
            <div className="p-2.5 rounded-xl bg-emerald-500/12 border border-emerald-400/35">
              <div className="text-[9.5px] text-emerald-300">WAVE 1 FEATURES</div>
              <div className="text-base font-black text-white">100 / 100 LIVE</div>
            </div>
            <div className="p-2.5 rounded-xl bg-cyan-400/12 border border-cyan-400/35">
              <div className="text-[9.5px] text-cyan-300">WAVE 1 QoL</div>
              <div className="text-base font-black text-white">50 / 50 LIVE</div>
            </div>
            <div className="p-2.5 rounded-xl bg-amber-400/12 border border-amber-400/35">
              <div className="text-[9.5px] text-amber-300">WAVE 2 FEATURES</div>
              <div className="text-base font-black text-white">100 / 100 LIVE</div>
            </div>
            <div className="p-2.5 rounded-xl bg-fuchsia-500/12 border border-fuchsia-400/35">
              <div className="text-[9.5px] text-fuchsia-300">WAVE 2 QoL</div>
              <div className="text-base font-black text-white">50 / 50 LIVE</div>
            </div>
          </div>

          {/* Filters + Search */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  ['all', 'All 300'],
                  ['w1_feat', 'W1 Features (100)'],
                  ['w1_qol', 'W1 QoL (50)'],
                  ['w2_feat', 'W2 Features (100)'],
                  ['w2_qol', 'W2 QoL (50)'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setCodexFilter(id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                    codexFilter === id
                      ? 'bg-amber-400/20 border-amber-300 text-amber-100'
                      : 'bg-white/[0.04] border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={codexSearch}
                onChange={(e) => setCodexSearch(e.target.value)}
                placeholder="Search 300 upgrades..."
                className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-black/55 border border-white/15 text-xs text-white placeholder:text-slate-500 outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[420px] overflow-y-auto pr-1">
            {filteredCodex.map((item) => {
              const isBoolQol =
                item.actionType === 'toggle_qol' &&
                item.targetKey &&
                typeof qol[item.targetKey as keyof BlackjackQoLSettings] === 'boolean';
              const qolVal = isBoolQol
                ? Boolean(qol[item.targetKey as keyof BlackjackQoLSettings])
                : null;
              return (
                <div
                  key={item.id}
                  className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10 hover:border-cyan-400/40 flex items-start justify-between gap-2.5 transition"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`px-1.5 py-0.2 rounded font-mono text-[9px] font-black ${
                          item.kind === 'feature'
                            ? item.wave === 1
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-amber-400/20 text-amber-300'
                            : item.wave === 1
                            ? 'bg-cyan-400/20 text-cyan-200'
                            : 'bg-fuchsia-500/20 text-fuchsia-200'
                        }`}
                      >
                        W{item.wave} {item.kind === 'feature' ? `F#${item.number}` : `Q#${item.number}`}
                      </span>
                      <span className="text-[9.5px] font-mono text-slate-400">{item.category}</span>
                    </div>
                    <div className="text-xs font-bold text-white mt-0.5">{item.title}</div>
                    <p className="text-[10.5px] text-slate-400 leading-snug mt-0.5">
                      {item.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => executeCodexItem(item)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold border shrink-0 cursor-pointer transition ${
                      qolVal === true
                        ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                        : qolVal === false
                        ? 'bg-white/[0.05] border-white/15 text-slate-400'
                        : 'bg-cyan-400/15 border-cyan-400/45 text-cyan-200 hover:bg-cyan-400/25'
                    }`}
                  >
                    {qolVal === true ? (
                      <span className="inline-flex items-center gap-1"><Check size={10} /> ON</span>
                    ) : qolVal === false ? (
                      'OFF'
                    ) : item.actionType === 'popout_window' ? (
                      <span className="inline-flex items-center gap-1">Pop <ExternalLink size={10} /></span>
                    ) : (
                      'Open →'
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </ModalFrame>
    );
  }

  return null;
};

export { DEFAULT_BLACKJACK_QOL, Activity, Award, Crown, Flame, Sparkles, Zap };
