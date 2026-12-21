import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bot,
  Crown,
  Flame,
  Handshake,
  Layers,
  Pause,
  Play,
  Shield,
  ShieldAlert,
  Shuffle,
  Sliders,
  Sparkles,
  UserMinus,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  POKER_VARIANTS,
  type BotDifficulty,
  type RoomSummary,
  type TableState,
} from '@shared/types';
import { soundEngine } from '../utils/soundEngine';

interface HostControlModalProps {
  open: boolean;
  state: TableState;
  onClose: () => void;
  onTogglePause: () => void;
  onToggleRunItTwice: () => void;
  onSetRunItCount: (count: 1 | 2 | 3) => void;
  onToggleStraddle: () => void;
  onToggleSevenDeuce: () => void;
  onToggleSquidGame: () => void;
  onToggleEvInsurance: () => void;
  onOpenDealMaker: () => void;
  onUpdateBlinds: (sb: number, bb: number) => void;
  onSetBotDifficulty: (difficulty: BotDifficulty) => void;
  onKickSeat: (seatIndex: number) => void;
  onTransferHost: (seatIndex: number) => void;
}

const BLIND_PRESETS = [
  { sb: 10, bb: 20, label: '$10/$20' },
  { sb: 25, bb: 50, label: '$25/$50' },
  { sb: 50, bb: 100, label: '$50/$100' },
  { sb: 100, bb: 200, label: '$100/$200' },
  { sb: 250, bb: 500, label: '$250/$500' },
];

export const HostControlModal: React.FC<HostControlModalProps> = ({
  open,
  state,
  onClose,
  onTogglePause,
  onToggleRunItTwice: _onToggleRunItTwice,
  onSetRunItCount,
  onToggleStraddle,
  onToggleSevenDeuce,
  onToggleSquidGame,
  onToggleEvInsurance,
  onOpenDealMaker,
  onUpdateBlinds,
  onSetBotDifficulty,
  onKickSeat,
  onTransferHost,
}) => {
  const [customSb, setCustomSb] = useState(state.settings.smallBlind);
  const [customBb, setCustomBb] = useState(state.settings.bigBlind);

  const seatedPlayers = state.seats.filter(
    (s): s is NonNullable<typeof s> => s !== null
  );

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[95] bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Host Table Control Center"
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="w-[min(620px,95vw)] max-h-[86vh] overflow-y-auto rounded-2xl p-5 bg-[#070b15]/97 border border-cyan-400/35 shadow-[0_32px_95px_rgba(0,0,0,0.92)] backdrop-blur-2xl flex flex-col gap-4"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-400/15 border border-amber-400/45 flex items-center justify-center">
                  <Shield size={16} className="text-amber-300" />
                </div>
                <div>
                  <h2
                    className="text-base font-bold text-white leading-tight"
                    style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                  >
                    Host Admin Control Center
                  </h2>
                  <p className="text-[11px] font-mono text-slate-400">
                    Live rules, pause clock, AI difficulty &amp; seat moderation
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.play('click');
                    onClose();
                    onOpenDealMaker();
                  }}
                  className="px-3 py-1.5 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/50 text-amber-200 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  title="Negotiate an ICM or Chip-Chop Deal"
                >
                  <Handshake size={13} />
                  <span>Deal Maker</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-8 h-8 rounded-lg bg-white/[0.06] hover:bg-white/12 border border-white/10 flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
                  aria-label="Close Host Control Center"
                >
                  <X size={15} />
                </button>
              </div>
            </div>

            {/* Pause / Resume Banner */}
            <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-white flex items-center gap-1.5">
                  {state.isPaused ? (
                    <Pause size={13} className="text-amber-300" />
                  ) : (
                    <Play size={13} className="text-emerald-300" />
                  )}
                  <span>
                    Table Clock Status:{' '}
                    <strong className={state.isPaused ? 'text-amber-300' : 'text-emerald-300'}>
                      {state.isPaused ? 'PAUSED' : 'LIVE RUNNING'}
                    </strong>
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Freezes active turn timers, bot moves, and auto-dealing for breaks.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.play('click');
                  onTogglePause();
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer shrink-0 inline-flex items-center gap-1.5 ${
                  state.isPaused
                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200 hover:bg-emerald-500/30'
                    : 'bg-amber-500/20 border-amber-400/60 text-amber-200 hover:bg-amber-500/30'
                }`}
              >
                {state.isPaused ? <Play size={13} /> : <Pause size={13} />}
                <span>{state.isPaused ? 'Resume Table' : 'Pause Table'}</span>
              </button>
            </div>

            {/* Run It 1x / 2x / 3x Selector */}
            <div className="flex flex-col gap-2">
              <div className="text-[10px] font-mono uppercase tracking-widest text-amber-300 font-bold flex items-center gap-1.5">
                <Layers size={12} /> All-In Board Runout Mode (1× / 2× / 3×)
              </div>
              <div className="grid grid-cols-3 gap-2">
                {([1, 2, 3] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      onSetRunItCount(cnt);
                    }}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition cursor-pointer ${
                      state.runItCount === cnt
                        ? 'bg-amber-400/20 border-amber-400 text-amber-100'
                        : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    Run It {cnt}× {cnt === 1 ? '(Standard)' : cnt === 2 ? '(50/50)' : '(Thirds)'}
                  </button>
                ))}
              </div>
            </div>

            {/* Live High-Stakes Mechanics Grid */}
            <div className="flex flex-col gap-2">
              <div className="text-[10px] font-mono uppercase tracking-widest text-cyan-300 font-bold">
                Live Table Side-Games &amp; Rules
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  {
                    id: 'squid',
                    icon: <Sparkles size={14} className="text-fuchsia-300" />,
                    title: 'Stand-Up Squid Game',
                    desc: 'Last player without a pot win pays 3×BB split to Safe players',
                    active: state.squidGameEnabled,
                    onToggle: onToggleSquidGame,
                  },
                  {
                    id: 'straddle',
                    icon: <Zap size={14} className="text-cyan-300" />,
                    title: 'UTG 2×BB Straddle',
                    desc: 'UTG posts live 2×BB blind & gets last preflop action',
                    active: state.straddleEnabled,
                    onToggle: onToggleStraddle,
                  },
                  {
                    id: '72',
                    icon: <Flame size={14} className="text-rose-300" />,
                    title: '7-2 Bounty Game',
                    desc: 'Win any pot holding 7-2 → collect 2×BB from everyone',
                    active: state.sevenDeuceBounty,
                    onToggle: onToggleSevenDeuce,
                  },
                  {
                    id: 'ev',
                    icon: <ShieldAlert size={14} className="text-emerald-300" />,
                    title: 'All-In EV Cash-Out',
                    desc: 'Lock instant equity insurance during All-In runouts',
                    active: state.evInsuranceEnabled,
                    onToggle: onToggleEvInsurance,
                  },
                ].map((rule) => (
                  <button
                    key={rule.id}
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      rule.onToggle();
                    }}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-start justify-between gap-2.5 ${
                      rule.active
                        ? 'bg-cyan-400/12 border-cyan-400/55 shadow-[0_0_20px_rgba(34,211,238,0.12)]'
                        : 'bg-white/[0.03] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      <span className="mt-0.5 shrink-0">{rule.icon}</span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white">{rule.title}</div>
                        <div className="text-[10.5px] text-slate-400 leading-snug mt-0.5">
                          {rule.desc}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded font-mono text-[9.5px] font-bold shrink-0 ${
                        rule.active
                          ? 'bg-emerald-400/20 text-emerald-200 border border-emerald-400/50'
                          : 'bg-black/40 text-slate-400 border border-white/10'
                      }`}
                    >
                      {rule.active ? 'ON' : 'OFF'}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Bot AI Difficulty Tuner */}
            <div className="flex flex-col gap-2">
              <div className="text-[10px] font-mono uppercase tracking-widest text-cyan-300 font-bold flex items-center gap-1.5">
                <Bot size={12} /> Bot AI Difficulty Engine
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'rookie', label: 'Rookie', sub: 'Loose & forgiving' },
                    { id: 'balanced', label: 'Balanced TAG', sub: 'Solid club reg' },
                    { id: 'shark', label: 'Apex GTO Shark', sub: 'Sharp 3-bets & bluffs' },
                  ] as const
                ).map((d) => {
                  const active = state.botDifficulty === d.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        soundEngine.play('click');
                        onSetBotDifficulty(d.id);
                      }}
                      className={`p-2.5 rounded-xl border text-center transition cursor-pointer ${
                        active
                          ? 'bg-indigo-500/20 border-indigo-400 text-white'
                          : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      <div className="text-xs font-bold">{d.label}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">{d.sub}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live Blind Escalator */}
            <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-widest text-amber-300 font-bold flex items-center gap-1.5">
                  <Sliders size={12} /> Live Blind Escalator (Next Hand)
                </span>
                <span className="font-mono text-[11px] text-emerald-300 font-bold">
                  Current: ${state.settings.smallBlind}/${state.settings.bigBlind}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {BLIND_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      setCustomSb(p.sb);
                      setCustomBb(p.bb);
                      onUpdateBlinds(p.sb, p.bb);
                    }}
                    className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-bold border transition cursor-pointer ${
                      state.settings.smallBlind === p.sb && state.settings.bigBlind === p.bb
                        ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                        : 'bg-black/40 border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="number"
                  min={5}
                  max={5000}
                  value={customSb}
                  onChange={(e) => {
                    const sb = Math.max(5, Number(e.target.value) || 5);
                    setCustomSb(sb);
                    setCustomBb(sb * 2);
                  }}
                  className="w-24 px-2.5 py-1.5 rounded-lg bg-black/55 border border-white/15 font-mono text-xs text-white"
                  aria-label="Small Blind"
                />
                <span className="text-slate-500 font-mono text-xs">/</span>
                <input
                  type="number"
                  min={10}
                  max={10000}
                  value={customBb}
                  onChange={(e) => setCustomBb(Math.max(10, Number(e.target.value) || 10))}
                  className="w-24 px-2.5 py-1.5 rounded-lg bg-black/55 border border-white/15 font-mono text-xs text-white"
                  aria-label="Big Blind"
                />
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.play('click');
                    onUpdateBlinds(customSb, customBb);
                  }}
                  className="cyber-btn-primary cyber-btn-xs ml-auto"
                >
                  Apply Blinds
                </button>
              </div>
            </div>

            {/* Seated Roster Moderation */}
            <div className="flex flex-col gap-2">
              <div className="text-[10px] font-mono uppercase tracking-widest text-slate-400 font-bold flex items-center gap-1.5">
                <Users size={12} /> Seat Moderation ({seatedPlayers.length}/6 Seated)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {seatedPlayers.map((p) => {
                  const isSelf = p.id === state.yourPlayerId;
                  return (
                    <div
                      key={p.id}
                      className="px-3 py-2 rounded-xl bg-black/45 border border-white/10 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate flex items-center gap-1.5">
                          <span>{p.name}</span>
                          {p.isBot && (
                            <span className="text-[9px] font-mono px-1 rounded bg-white/10 text-slate-300">
                              BOT
                            </span>
                          )}
                          {isSelf && (
                            <span className="text-[9px] font-mono px-1 rounded bg-amber-400/20 text-amber-200">
                              HOST
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] font-mono text-emerald-300">
                          Seat {p.seatIndex + 1} · ${p.chips.toLocaleString()}
                        </div>
                      </div>
                      {!isSelf && (
                        <div className="flex items-center gap-1 shrink-0">
                          {!p.isBot && (
                            <button
                              type="button"
                              onClick={() => onTransferHost(p.seatIndex)}
                              title="Transfer Host Admin"
                              className="p-1.5 rounded-lg bg-amber-400/15 hover:bg-amber-400/30 border border-amber-400/40 text-amber-200 cursor-pointer"
                            >
                              <Crown size={12} />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onKickSeat(p.seatIndex)}
                            title="Remove from seat"
                            className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 border border-rose-400/40 text-rose-200 cursor-pointer"
                          >
                            <UserMinus size={12} />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

interface QuickHopModalProps {
  open: boolean;
  currentRoomId: string;
  rooms: RoomSummary[];
  onClose: () => void;
  onHopRoom: (roomId: string) => void;
}

export const QuickHopModal: React.FC<QuickHopModalProps> = ({
  open,
  currentRoomId,
  rooms,
  onClose,
  onHopRoom,
}) => {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[94] bg-black/72 backdrop-blur-md flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Quick Table Hop Switcher"
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="w-[min(640px,95vw)] max-h-[82vh] overflow-y-auto rounded-2xl p-5 bg-[#070b15]/97 border border-cyan-400/35 shadow-[0_28px_85px_rgba(0,0,0,0.9)] backdrop-blur-2xl flex flex-col gap-3.5"
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-cyan-400/15 border border-cyan-400/45 flex items-center justify-center">
                  <Shuffle size={15} className="text-cyan-300" />
                </div>
                <div>
                  <h2
                    className="text-base font-bold text-white"
                    style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                  >
                    Quick Table Hop ({rooms.length} Active Salons)
                  </h2>
                  <p className="text-[11px] font-mono text-slate-400">
                    Jump directly to any live variant salon without leaving the arena · Shortcut: H
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-lg bg-white/[0.06] hover:bg-white/12 border border-white/10 flex items-center justify-center text-slate-300 cursor-pointer"
                aria-label="Close Table Hop"
              >
                <X size={15} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {rooms.map((r) => {
                const isHere = r.roomId === currentRoomId;
                const vInfo = POKER_VARIANTS[r.variant] ?? POKER_VARIANTS.texas_holdem;
                return (
                  <button
                    key={r.roomId}
                    type="button"
                    disabled={isHere}
                    onClick={() => {
                      soundEngine.play('click');
                      onClose();
                      onHopRoom(r.roomId);
                    }}
                    className={`p-3 rounded-xl border text-left transition flex items-center justify-between gap-2 ${
                      isHere
                        ? 'bg-cyan-400/15 border-cyan-400/60 cursor-default'
                        : 'bg-white/[0.03] border-white/10 hover:border-cyan-400/45 hover:bg-white/[0.06] cursor-pointer'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-black/55 border border-white/15 text-cyan-300 font-bold">
                          {r.roomId}
                        </span>
                        <span className="text-xs font-bold text-white truncate">{r.name}</span>
                      </div>
                      <div className="text-[10.5px] font-mono text-slate-400 mt-1 flex items-center gap-2">
                        <span>{vInfo.shortName}</span>
                        <span>·</span>
                        <span className="text-emerald-300">
                          ${r.smallBlind}/${r.bigBlind}
                        </span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono text-xs font-bold text-white">
                        {r.playerCount}/{r.maxPlayers}
                      </div>
                      <div className="text-[9.5px] font-mono text-cyan-300">
                        {isHere ? 'CURRENT' : 'HOP →'}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

interface HotkeyLegendModalProps {
  open: boolean;
  onClose: () => void;
}

export const HotkeyLegendModal: React.FC<HotkeyLegendModalProps> = ({ open, onClose }) => {
  const keys = [
    { key: 'F', desc: 'Fold active hand' },
    { key: 'C', desc: 'Check or Call current bet' },
    { key: 'R', desc: 'Bet or Raise to sized amount' },
    { key: 'A', desc: 'Shove All-In / Max Pot' },
    { key: '1 – 5', desc: 'Select quick bet sizing presets (MIN / Pot % / 2× POT)' },
    { key: 'T', desc: 'Activate +15s Pro Time Bank on your turn' },
    { key: 'W / Z', desc: 'Toggle Cinema XL Widescreen Table Focus Mode' },
    { key: 'H', desc: 'Open Quick Table Hop switcher' },
    { key: 'Space', desc: 'Smart Check / Call on your turn (or Deal Hand when waiting)' },
    { key: 'Shift + ?', desc: 'Toggle this Live Hotkey Legend' },
    { key: '?', desc: 'Open Full Searchable Help Guide' },
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[94] bg-black/70 backdrop-blur-md flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            onClick={(e) => e.stopPropagation()}
            className="w-[min(460px,94vw)] rounded-2xl p-5 bg-[#070b15]/97 border border-cyan-400/35 shadow-[0_24px_75px_rgba(0,0,0,0.9)] flex flex-col gap-3"
          >
            <div className="flex items-center justify-between pb-2.5 border-b border-white/10">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Sparkles size={15} className="text-cyan-300" />
                <span>Live Table Keyboard Hotkeys</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-7 h-7 rounded-lg bg-white/[0.06] flex items-center justify-center text-slate-300 cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>
            <div className="flex flex-col gap-1.5">
              {keys.map((k) => (
                <div
                  key={k.key}
                  className="flex items-center justify-between gap-3 py-1.5 px-2.5 rounded-lg bg-white/[0.03] border border-white/[0.06]"
                >
                  <span className="text-xs text-slate-300">{k.desc}</span>
                  <kbd className="px-2 py-0.5 rounded bg-black/70 border border-cyan-400/40 font-mono text-[10.5px] font-bold text-cyan-200 shrink-0">
                    {k.key}
                  </kbd>
                </div>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
