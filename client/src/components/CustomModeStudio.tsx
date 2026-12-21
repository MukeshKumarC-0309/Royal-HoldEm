import React, { useState } from 'react';
import {
  Bomb,
  Bookmark,
  Crown,
  Flame,
  Layers,
  Play,
  Sliders,
  ShieldCheck,
  Sparkles,
  Trash2,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  type BettingStructure,
  type CreateRoomPayload,
  type DeckType,
  type PokerVariant,
  type TableGameMode,
} from '@shared/types';
import { soundEngine } from '../utils/soundEngine';
import { MagneticButton, SpotlightBentoCard } from './DynamicUI';

interface CustomModeStudioProps {
  connected: boolean;
  playerName: string;
  avatar: string;
  onCreateRoom: (payload: CreateRoomPayload) => void;
}

interface ModeTemplate {
  id: string;
  title: string;
  desc: string;
  variant: PokerVariant;
  gameMode: TableGameMode;
  holeCards: 2 | 3 | 4 | 5;
  deckType: DeckType;
  betting: BettingStructure;
  bombPotEvery: number;
  bounty: number;
  turboStep: number;
  anteBB: number;
  spin: boolean;
}

const MODE_TEMPLATES: ModeTemplate[] = [
  {
    id: 'mystery_bounty',
    title: 'Mystery Bounty PKO',
    desc: 'Every knockout pops a Bronze/Gold/Royal cash chest!',
    variant: 'texas_holdem',
    gameMode: 'bounty',
    holeCards: 2,
    deckType: 'standard',
    betting: 'no_limit',
    bombPotEvery: 0,
    bounty: 500,
    turboStep: 6,
    anteBB: 0.25,
    spin: false,
  },
  {
    id: 'spin_gold',
    title: 'Spin & Gold Jackpot',
    desc: '2×–25× multiplier wheel boosts bounties & fast Sit-n-Go stakes.',
    variant: 'texas_holdem',
    gameMode: 'spin',
    holeCards: 2,
    deckType: 'standard',
    betting: 'no_limit',
    bombPotEvery: 0,
    bounty: 300,
    turboStep: 4,
    anteBB: 0,
    spin: true,
  },
  {
    id: 'big_o_bomb',
    title: 'Big-O Bomb Pot',
    desc: '5 hole cards, Pot-Limit, skips Preflop every hand for monster boards.',
    variant: 'big_o',
    gameMode: 'bomb_pot',
    holeCards: 5,
    deckType: 'standard',
    betting: 'pot_limit',
    bombPotEvery: 1,
    bounty: 0,
    turboStep: 0,
    anteBB: 0,
    spin: false,
  },
  {
    id: 'royal_aof',
    title: 'Royal 20 All-In or Fold',
    desc: 'Only 10–A cards exist + only Push or Fold actions allowed.',
    variant: 'royal_holdem',
    gameMode: 'custom',
    holeCards: 2,
    deckType: 'royal_20',
    betting: 'all_in_fold',
    bombPotEvery: 0,
    bounty: 250,
    turboStep: 0,
    anteBB: 0.5,
    spin: true,
  },
  {
    id: 'courchevel_straddle',
    title: 'Courchevel Straddle VIP',
    desc: '5-Card Spit-Flop PLO + live 2×BB UTG Straddle & EV Cash-Out.',
    variant: 'courchevel',
    gameMode: 'custom',
    holeCards: 5,
    deckType: 'standard',
    betting: 'pot_limit',
    bombPotEvery: 0,
    bounty: 0,
    turboStep: 0,
    anteBB: 0,
    spin: false,
  },
  {
    id: 'irish_72_bounty',
    title: 'Irish 4→2 + 7-2 Bounty',
    desc: 'Start with 4 cards, drop 2 on Flop, plus legendary 7-2 Bounty!',
    variant: 'irish_poker',
    gameMode: 'custom',
    holeCards: 4,
    deckType: 'standard',
    betting: 'no_limit',
    bombPotEvery: 0,
    bounty: 300,
    turboStep: 0,
    anteBB: 0.25,
    spin: false,
  },
];

const SAVED_PRESETS_KEY = 'royal_club_saved_custom_modes_v1';

function loadSavedPresets(): ModeTemplate[] {
  try {
    const raw = localStorage.getItem(SAVED_PRESETS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export const CustomModeStudio: React.FC<CustomModeStudioProps> = ({
  connected,
  playerName,
  avatar,
  onCreateRoom,
}) => {
  const [savedPresets, setSavedPresets] = useState<ModeTemplate[]>(() => loadSavedPresets());
  const [roomName, setRoomName] = useState('Custom Cyber Arena');
  const [variant, setVariant] = useState<PokerVariant>('texas_holdem');
  const [gameMode, setGameMode] = useState<TableGameMode>('custom');
  const [holeCards, setHoleCards] = useState<2 | 3 | 4 | 5>(2);
  const [deckType, setDeckType] = useState<DeckType>('standard');
  const [betting, setBetting] = useState<BettingStructure>('no_limit');
  const [bombPotEvery, setBombPotEvery] = useState(0);
  const [bounty, setBounty] = useState(500);
  const [turboStep, setTurboStep] = useState(0);
  const [anteBB, setAnteBB] = useState(0);
  const [spin, setSpin] = useState(false);
  const [rabbitHunt, setRabbitHunt] = useState(true);
  const [straddleEnabled, setStraddleEnabled] = useState(false);
  const [sevenDeuceBounty, setSevenDeuceBounty] = useState(false);
  const [doubleBoardEnabled, setDoubleBoardEnabled] = useState(false);
  const [squidGameEnabled, setSquidGameEnabled] = useState(false);
  const [evInsuranceEnabled, setEvInsuranceEnabled] = useState(true);
  const [bigBlind, setBigBlind] = useState(50);
  const [startingChips, setStartingChips] = useState(3000);
  const [botCount, setBotCount] = useState(3);
  const [turnTimeoutSec, setTurnTimeoutSec] = useState(25);

  const applyTemplate = (tpl: ModeTemplate) => {
    soundEngine.play('click');
    setRoomName(tpl.title);
    setVariant(tpl.variant);
    setGameMode(tpl.gameMode);
    setHoleCards(tpl.holeCards);
    setDeckType(tpl.deckType);
    setBetting(tpl.betting);
    setBombPotEvery(tpl.bombPotEvery);
    setBounty(tpl.bounty);
    setTurboStep(tpl.turboStep);
    setAnteBB(tpl.anteBB);
    setSpin(tpl.spin);
    setStraddleEnabled(tpl.id === 'courchevel_straddle');
    setSevenDeuceBounty(tpl.id === 'irish_72_bounty');
  };

  const handleLaunch = (e: React.FormEvent) => {
    e.preventDefault();
    soundEngine.play('allin');
    const resolvedVariant: PokerVariant =
      doubleBoardEnabled && holeCards === 2
        ? 'double_board'
        : variant === 'courchevel'
        ? 'courchevel'
        : variant === 'irish_poker'
        ? 'irish_poker'
        : variant === 'three_card_omaha'
        ? 'three_card_omaha'
        : holeCards === 5
        ? 'big_o'
        : holeCards === 4
        ? 'omaha_plo'
        : holeCards === 3
        ? betting === 'pot_limit'
          ? 'three_card_omaha'
          : 'pineapple'
        : deckType === 'royal_20'
        ? 'royal_holdem'
        : deckType === 'short_deck'
        ? 'short_deck'
        : betting === 'all_in_fold'
        ? 'allin_or_fold'
        : bombPotEvery === 1
        ? 'bomb_pot'
        : variant;

    onCreateRoom({
      playerName: playerName || 'High Roller',
      avatar,
      roomName: roomName.trim() || 'Custom Mode Arena',
      variant: resolvedVariant,
      gameMode,
      customRules: {
        holeCardsOverride: holeCards,
        deckType,
        bettingStructure: betting,
        bombPotEveryNHands: bombPotEvery,
        mysteryBountyAmount: bounty,
        turboBlindStepHands: turboStep,
        anteMultiplierBB: anteBB,
        rabbitHuntEnabled: rabbitHunt,
        spinMultiplierEnabled: spin,
        straddleEnabled,
        sevenDeuceBounty,
        doubleBoardEnabled,
        squidGameEnabled,
        evInsuranceEnabled,
      },
      smallBlind: Math.max(5, Math.floor(bigBlind / 2)),
      bigBlind,
      startingChips,
      turnTimeoutSec,
      botCount,
    });
  };

  const saveCurrentPreset = () => {
    const cleanTitle = roomName.trim() || 'Custom House Arena';
    const next: ModeTemplate = {
      id: `user-${Date.now()}`,
      title: cleanTitle.slice(0, 26),
      desc: `${holeCards}C · ${deckType === 'royal_20' ? '20-Card' : deckType === 'short_deck' ? '36-Card' : '52-Card'} · ${betting === 'pot_limit' ? 'PLO' : betting === 'all_in_fold' ? 'AoF' : 'NL'}${bombPotEvery ? ` · Bomb/${bombPotEvery}` : ''}${bounty ? ` · $${bounty} KO` : ''}`,
      variant,
      gameMode,
      holeCards,
      deckType,
      betting,
      bombPotEvery,
      bounty,
      turboStep,
      anteBB,
      spin,
    };
    const updated = [next, ...savedPresets].slice(0, 6);
    setSavedPresets(updated);
    try {
      localStorage.setItem(SAVED_PRESETS_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
    soundEngine.play('claim');
  };

  const deleteSavedPreset = (id: string) => {
    const updated = savedPresets.filter((p) => p.id !== id);
    setSavedPresets(updated);
    try {
      localStorage.setItem(SAVED_PRESETS_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
    soundEngine.play('click');
  };

  return (
    <div className="w-[min(1280px,100%)] mx-auto flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-[11px] font-mono font-bold tracking-[0.2em] text-cyan-300 uppercase">
            Live Rule Engine · Multiplayer Sandbox
          </span>
          <h2
            className="text-2xl sm:text-3xl font-bold text-white mt-0.5"
            style={{ fontFamily: "'Space Grotesk', sans-serif" }}
          >
            Custom Mode Studio
          </h2>
        </div>

        <button
          type="button"
          onClick={saveCurrentPreset}
          className="cyber-btn-ghost cyber-btn-sm"
          title="Save current custom rule configuration to your personal preset library"
        >
          <Bookmark size={13} className="text-amber-300" />
          <span>Save Current Ruleset</span>
        </button>
      </div>

      {/* User Saved Presets Row */}
      {savedPresets.length > 0 && (
        <div className="flex flex-col gap-2">
          <span className="text-[10px] font-mono uppercase tracking-widest text-amber-300">
            Your Saved House Presets ({savedPresets.length})
          </span>
          <div className="flex flex-wrap gap-2">
            {savedPresets.map((p) => (
              <div
                key={p.id}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-400/10 border border-amber-400/35 text-xs"
              >
                <button
                  type="button"
                  onClick={() => applyTemplate(p)}
                  className="text-left cursor-pointer"
                >
                  <span className="font-bold text-amber-100">{p.title}</span>
                  <span className="ml-2 font-mono text-[10px] text-amber-300/80">{p.desc}</span>
                </button>
                <button
                  type="button"
                  onClick={() => deleteSavedPreset(p.id)}
                  aria-label="Delete saved preset"
                  className="text-slate-400 hover:text-rose-300 cursor-pointer"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Instant Mode Blueprints */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {MODE_TEMPLATES.map((tpl) => (
          <SpotlightBentoCard
            key={tpl.id}
            onClick={() => applyTemplate(tpl)}
            className="p-4 rounded-xl bg-white/[0.035] border border-white/10 hover:border-cyan-400/50 cursor-pointer text-left"
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-bold text-white">{tpl.title}</span>
              <Sparkles size={13} className="text-cyan-300" />
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">{tpl.desc}</p>
          </SpotlightBentoCard>
        ))}
      </div>

      <form
        onSubmit={handleLaunch}
        className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-5"
      >
        <SpotlightBentoCard
          tilt={false}
          className="p-5 rounded-2xl bg-white/[0.035] border border-white/10 backdrop-blur-2xl flex flex-col gap-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-widest text-slate-400 mb-2">
                Arena Designation
              </label>
              <input
                type="text"
                value={roomName}
                maxLength={32}
                onChange={(e) => setRoomName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white outline-none focus:border-cyan-400"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono uppercase tracking-widest text-slate-400 mb-2">
                Betting Engine
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'no_limit' as const, label: 'No-Limit' },
                  { id: 'pot_limit' as const, label: 'Pot-Limit' },
                  { id: 'all_in_fold' as const, label: 'Push/Fold' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      setBetting(opt.id);
                    }}
                    className={`py-2 text-xs font-semibold border cursor-pointer transition ${
                      betting === opt.id
                        ? 'bg-cyan-400/20 border-cyan-400 text-cyan-200'
                        : 'bg-white/[0.04] border-white/10 text-slate-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-widest text-slate-400 mb-2">
                <Layers size={12} className="text-cyan-300" /> Deck Architecture
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'standard' as const, label: '52 Full' },
                  { id: 'short_deck' as const, label: '36 (6+)' },
                  { id: 'royal_20' as const, label: '20 (10-A)' },
                ].map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      setDeckType(d.id);
                    }}
                    className={`py-2 text-xs font-semibold border cursor-pointer transition ${
                      deckType === d.id
                        ? 'bg-cyan-400/20 border-cyan-400 text-cyan-200'
                        : 'bg-white/[0.04] border-white/10 text-slate-300'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-widest text-slate-400 mb-2">
                <Sliders size={12} className="text-cyan-300" /> Hole Cards Dealt
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {([2, 3, 4, 5] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    title={cnt === 3 ? 'Crazy Pineapple — Discard 1 card after Flop' : `${cnt} Hole Cards`}
                    onClick={() => {
                      soundEngine.play('click');
                      setHoleCards(cnt);
                    }}
                    className={`py-2 text-xs font-mono font-bold whitespace-nowrap border cursor-pointer transition ${
                      holeCards === cnt
                        ? 'bg-cyan-400/20 border-cyan-400 text-cyan-200'
                        : 'bg-white/[0.04] border-white/10 text-slate-300'
                    }`}
                  >
                    {cnt === 3 ? '3C Drop' : `${cnt}C`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-widest text-slate-400 mb-2">
                <Bomb size={12} className="text-amber-300" /> Bomb Pots
              </label>
              <div className="grid grid-cols-3 gap-1">
                {[
                  { v: 0, label: 'Off' },
                  { v: 3, label: '3 Hands' },
                  { v: 1, label: 'Every' },
                ].map((o) => (
                  <button
                    key={o.v}
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      setBombPotEvery(o.v);
                    }}
                    className={`py-1.5 text-[11px] font-semibold border cursor-pointer ${
                      bombPotEvery === o.v
                        ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                        : 'bg-white/[0.04] border-white/10 text-slate-300'
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-widest text-slate-400 mb-2">
                <Trophy size={12} className="text-emerald-300" /> Mystery Bounty
              </label>
              <div className="grid grid-cols-4 gap-1">
                {[0, 300, 500, 750].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      setBounty(val);
                    }}
                    className={`py-1.5 text-[10.5px] font-mono font-semibold border cursor-pointer ${
                      bounty === val
                        ? 'bg-emerald-400/20 border-emerald-400 text-emerald-200'
                        : 'bg-white/[0.04] border-white/10 text-slate-300'
                    }`}
                  >
                    {val === 0 ? 'Off' : `$${val}`}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-widest text-slate-400 mb-2">
                <Zap size={12} className="text-cyan-300" /> Turbo Blinds
              </label>
              <div className="grid grid-cols-3 gap-1">
                {[
                  { v: 0, label: 'Flat' },
                  { v: 6, label: '6 Hands' },
                  { v: 4, label: '4 Hands' },
                ].map((o) => (
                  <button
                    key={o.v}
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      setTurboStep(o.v);
                    }}
                    className={`py-1.5 text-[11px] font-semibold border cursor-pointer ${
                      turboStep === o.v
                        ? 'bg-cyan-400/20 border-cyan-400 text-cyan-200'
                        : 'bg-white/[0.04] border-white/10 text-slate-300'
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                soundEngine.play('click');
                setSpin((v) => !v);
              }}
              className={`px-3.5 py-2 text-xs font-semibold border flex items-center gap-2 cursor-pointer ${
                spin
                  ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                  : 'bg-white/[0.04] border-white/10 text-slate-400'
              }`}
            >
              <Flame size={13} />
              <span>Spin &amp; Gold Multiplier: {spin ? 'ON' : 'OFF'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.play('click');
                setRabbitHunt((v) => !v);
              }}
              className={`px-3 py-2 text-xs font-semibold border flex items-center gap-1.5 cursor-pointer ${
                rabbitHunt
                  ? 'bg-cyan-400/20 border-cyan-400 text-cyan-200'
                  : 'bg-white/[0.04] border-white/10 text-slate-400'
              }`}
            >
              <Sparkles size={13} />
              <span>Rabbit Hunt: {rabbitHunt ? 'ON' : 'OFF'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.play('click');
                setStraddleEnabled((v) => !v);
              }}
              className={`px-3 py-2 text-xs font-semibold border flex items-center gap-1.5 cursor-pointer ${
                straddleEnabled
                  ? 'bg-indigo-400/20 border-indigo-400 text-indigo-200'
                  : 'bg-white/[0.04] border-white/10 text-slate-400'
              }`}
            >
              <Zap size={13} />
              <span>UTG Straddle: {straddleEnabled ? 'ON' : 'OFF'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.play('click');
                setSevenDeuceBounty((v) => !v);
              }}
              className={`px-3 py-2 text-xs font-semibold border flex items-center gap-1.5 cursor-pointer ${
                sevenDeuceBounty
                  ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                  : 'bg-white/[0.04] border-white/10 text-slate-400'
              }`}
            >
              <Flame size={13} />
              <span>7-2 Bounty: {sevenDeuceBounty ? 'ON' : 'OFF'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.play('click');
                setEvInsuranceEnabled((v) => !v);
              }}
              className={`px-3 py-2 text-xs font-semibold border flex items-center gap-1.5 cursor-pointer ${
                evInsuranceEnabled
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                  : 'bg-white/[0.04] border-white/10 text-slate-400'
              }`}
            >
              <ShieldCheck size={13} />
              <span>EV Cash-Out: {evInsuranceEnabled ? 'ON' : 'OFF'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.play('click');
                setDoubleBoardEnabled((v) => !v);
              }}
              className={`px-3 py-2 text-xs font-semibold border flex items-center gap-1.5 cursor-pointer ${
                doubleBoardEnabled
                  ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                  : 'bg-white/[0.04] border-white/10 text-slate-400'
              }`}
            >
              <Layers size={13} />
              <span>Double Board (2×): {doubleBoardEnabled ? 'ON' : 'OFF'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.play('click');
                setSquidGameEnabled((v) => !v);
              }}
              className={`px-3 py-2 text-xs font-semibold border flex items-center gap-1.5 cursor-pointer ${
                squidGameEnabled
                  ? 'bg-fuchsia-500/20 border-fuchsia-400 text-fuchsia-200'
                  : 'bg-white/[0.04] border-white/10 text-slate-400'
              }`}
            >
              <Sparkles size={13} />
              <span>🦑 Squid Game: {squidGameEnabled ? 'ON' : 'OFF'}</span>
            </button>
          </div>
        </SpotlightBentoCard>

        {/* Right: Stakes + Summary + Launch */}
        <SpotlightBentoCard
          tilt={false}
          className="p-5 rounded-2xl bg-white/[0.035] border border-cyan-400/25 backdrop-blur-2xl flex flex-col justify-between gap-4"
        >
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2 text-cyan-300 font-mono text-xs uppercase tracking-widest">
              <Crown size={14} /> Table Economy &amp; AI Squad
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-300 mb-1">
                <span>Blinds (SB / BB)</span>
                <span className="font-mono font-bold text-cyan-300">
                  ${Math.floor(bigBlind / 2)} / ${bigBlind}
                </span>
              </div>
              <input
                type="range"
                min={20}
                max={400}
                step={20}
                value={bigBlind}
                onChange={(e) => setBigBlind(Number(e.target.value))}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-300 mb-1">
                <span>Starting Stack</span>
                <span className="font-mono font-bold text-emerald-300">
                  ${startingChips.toLocaleString()}
                </span>
              </div>
              <input
                type="range"
                min={1000}
                max={20000}
                step={500}
                value={startingChips}
                onChange={(e) => setStartingChips(Number(e.target.value))}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="text-[11px] font-mono uppercase text-slate-400 mb-1">
                  Bots: <strong className="text-white">{botCount}</strong>
                </div>
                <input
                  type="range"
                  min={0}
                  max={5}
                  step={1}
                  value={botCount}
                  onChange={(e) => setBotCount(Number(e.target.value))}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>
              <div>
                <div className="text-[11px] font-mono uppercase text-slate-400 mb-1">
                  Clock: <strong className="text-white">{turnTimeoutSec}s</strong>
                </div>
                <input
                  type="range"
                  min={15}
                  max={45}
                  step={5}
                  value={turnTimeoutSec}
                  onChange={(e) => setTurnTimeoutSec(Number(e.target.value))}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-black/45 border border-white/10 text-xs text-slate-300 space-y-1">
              <div className="font-mono text-[10px] uppercase tracking-widest text-cyan-300">
                Active Custom Manifest
              </div>
              <div>
                • <strong>{holeCards} Hole Cards</strong> ({holeCards >= 4 ? 'Omaha 2+3' : holeCards === 3 ? 'Flop Discard' : 'Best 5'}) ·{' '}
                <strong>{deckType === 'royal_20' ? '20-Card 10-A' : deckType === 'short_deck' ? '36-Card 6+' : '52-Card'}</strong>
              </div>
              <div>
                • Limit: <strong>{betting.replace(/_/g, ' ').toUpperCase()}</strong>
                {bombPotEvery > 0 && ` · Bomb Pot / ${bombPotEvery} hand${bombPotEvery > 1 ? 's' : ''}`}
                {bounty > 0 && ` · $${bounty} Mystery Bounties`}
              </div>
            </div>
          </div>

          <MagneticButton className="w-full">
            <div className="cyber-btn-wrap w-full">
              <button
                type="submit"
                disabled={!connected}
                className="cyber-btn-primary w-full"
              >
                <Play size={15} fill="currentColor" />
                <span>Create &amp; Launch Custom Room</span>
              </button>
            </div>
          </MagneticButton>
        </SpotlightBentoCard>
      </form>
    </div>
  );
};
