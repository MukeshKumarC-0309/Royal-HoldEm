import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Accessibility,
  BookOpen,
  Camera,
  Check,
  Copy,
  Download,
  Gamepad2,
  Palette,
  RotateCcw,
  Settings,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  DEFAULT_PREFERENCES,
  type CardFaceStyle,
  type HeroCardScale,
  type RailTheme,
  type SoundPackId,
  type StackDisplayMode,
  type TableCameraPov,
  type TableLighting,
  type TransitionStyle,
  type UiAccentTheme,
  type UserPreferences,
} from '../types/preferences';
import { soundEngine } from '../utils/soundEngine';
import type { CardBackTheme, FeltTheme } from './LoungeExplorer';

type SettingsTab = 'appearance' | 'pov' | 'gameplay' | 'audio' | 'accessibility';

interface SettingsModalProps {
  open: boolean;
  prefs: UserPreferences;
  onChange: (patch: Partial<UserPreferences>) => void;
  onReset: () => void;
  onOpenHelp: () => void;
  onReplayIntro?: () => void;
  onClose: () => void;
}

const ACCENT_OPTIONS: { id: UiAccentTheme; name: string; color: string }[] = [
  { id: 'cyan', name: 'Cyber Cyan', color: '#22d3ee' },
  { id: 'amber', name: 'Solar Gold', color: '#f59e0b' },
  { id: 'emerald', name: 'Emerald', color: '#10b981' },
  { id: 'rose', name: 'Neon Rose', color: '#f43f5e' },
  { id: 'violet', name: 'Royal Violet', color: '#a855f7' },
];

const FELT_OPTIONS: { id: FeltTheme; name: string; color: string }[] = [
  { id: 'emerald', name: 'Emerald', color: '#11583a' },
  { id: 'sapphire', name: 'Sapphire', color: '#133e6e' },
  { id: 'crimson', name: 'Burgundy', color: '#6b1526' },
  { id: 'obsidian', name: 'Obsidian', color: '#1e2430' },
];

const RAIL_OPTIONS: { id: RailTheme; name: string; color: string }[] = [
  { id: 'espresso', name: 'Espresso', color: '#3b2419' },
  { id: 'mahogany', name: 'Mahogany', color: '#5c2314' },
  { id: 'carbon', name: 'Carbon', color: '#181d26' },
];

const CARDBACK_OPTIONS: { id: CardBackTheme; name: string; color: string }[] = [
  { id: 'crimson', name: 'Crimson Foil', color: '#8b1425' },
  { id: 'midnight', name: 'Cyber Carbon', color: '#151b28' },
  { id: 'emerald', name: 'Emerald Matrix', color: '#0f4c32' },
];

const BET_PRESETS: { label: string; values: [number, number, number] }[] = [
  { label: 'GTO (33 · 66 · 100%)', values: [33, 66, 100] },
  { label: 'Small-Ball (25 · 50 · 75%)', values: [25, 50, 75] },
  { label: 'Hyper (50 · 100 · 150%)', values: [50, 100, 150] },
  { label: 'Balanced (40 · 75 · 125%)', values: [40, 75, 125] },
];

const ToggleRow: React.FC<{
  title: string;
  desc: string;
  checked: boolean;
  onToggle: () => void;
}> = ({ title, desc, checked, onToggle }) => (
  <div className="flex items-center justify-between gap-4 py-1">
    <div>
      <div className="text-xs font-semibold text-white">{title}</div>
      <div className="text-[11px] text-slate-400">{desc}</div>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      className={`toggle-switch shrink-0 ${checked ? 'is-on' : ''}`}
      onClick={() => {
        soundEngine.play('click');
        onToggle();
      }}
    >
      <span className="toggle-thumb" />
    </button>
  </div>
);

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  prefs,
  onChange,
  onReset,
  onOpenHelp,
  onReplayIntro,
  onClose,
}) => {
  const [tab, setTab] = useState<SettingsTab>('appearance');
  const [copiedJson, setCopiedJson] = useState(false);

  const isDefault =
    JSON.stringify(prefs) === JSON.stringify(DEFAULT_PREFERENCES);

  const testSound = (kind: 'chip' | 'deal' | 'win') => {
    const prevMuted = soundEngine.muted;
    soundEngine.muted = false;
    soundEngine.play(kind);
    soundEngine.muted = prevMuted;
  };

  const handleCopyConfig = () => {
    const payload = JSON.stringify(
      {
        preferences: prefs,
        profile: localStorage.getItem('royal_holdem_player_profile_v1'),
      },
      null,
      2
    );
    navigator.clipboard?.writeText(payload).catch(() => {});
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 2000);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[90] bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="System and User Settings"
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="w-[min(700px,96vw)] max-h-[88vh] flex flex-col rounded-2xl p-5 bg-[#080c16]/96 border border-cyan-400/30 shadow-[0_32px_90px_rgba(0,0,0,0.92)] backdrop-blur-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <Settings size={18} className="text-cyan-300" />
                <div>
                  <h2
                    className="text-base sm:text-lg font-bold text-white leading-tight"
                    style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                  >
                    User Control &amp; Customization Center
                  </h2>
                  <p className="text-[10.5px] font-mono text-slate-400">
                    All settings save automatically and update your live POV in real time.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.play('click');
                    onClose();
                    onOpenHelp();
                  }}
                  className="cyber-btn-ghost cyber-btn-xs"
                >
                  <BookOpen size={12} className="text-cyan-300" />
                  <span>Help Guide</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
                  aria-label="Close settings"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* 5-Tab Laser Switcher */}
            <div className="cyber-nav-rail w-full overflow-x-auto my-3 shrink-0">
              {(
                [
                  { id: 'appearance', label: 'Appearance', icon: <Palette size={12} /> },
                  { id: 'pov', label: 'Player POV', icon: <Camera size={12} /> },
                  { id: 'gameplay', label: 'Gameplay', icon: <Gamepad2 size={12} /> },
                  { id: 'audio', label: 'Audio', icon: <Volume2 size={12} /> },
                  { id: 'accessibility', label: 'Access & Data', icon: <Accessibility size={12} /> },
                ] as { id: SettingsTab; label: string; icon: React.ReactNode }[]
              ).map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      setTab(item.id);
                    }}
                    className={`cyber-nav-tab flex-1 justify-center ${active ? 'is-active' : ''}`}
                  >
                    {active && <span className="cyber-nav-glow" />}
                    {active && (
                      <motion.span
                        layoutId="settings-tab-laser"
                        transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                        className="cyber-nav-laser"
                      />
                    )}
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Scrollable Body */}
            <div className="overflow-y-auto flex-1 flex flex-col gap-4 pr-1">
              {tab === 'appearance' && (
                <div className="flex flex-col gap-4">
                  {/* Global UI Accent Palette */}
                  <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.08]">
                    <span className="block text-[10px] font-mono uppercase tracking-widest text-cyan-300 mb-2">
                      Global UI Accent Theme
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      {ACCENT_OPTIONS.map((a) => (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => {
                            soundEngine.play('click');
                            onChange({ uiAccent: a.id });
                          }}
                          className={`flex items-center justify-center gap-2 py-2 px-2 rounded-xl border text-xs font-semibold cursor-pointer transition ${
                            prefs.uiAccent === a.id
                              ? 'bg-white/10 border-white/60 text-white'
                              : 'bg-white/[0.03] border-white/10 text-slate-300 hover:border-white/25'
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{ backgroundColor: a.color, boxShadow: `0 0 8px ${a.color}` }}
                          />
                          <span className="truncate">{a.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Table & Card Finishes */}
                  <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.08] flex flex-col gap-3.5">
                    <div>
                      <span className="block text-[10px] font-mono uppercase tracking-widest text-cyan-300 mb-2">
                        Baize Felt Theme
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {FELT_OPTIONS.map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => onChange({ feltTheme: f.id })}
                            className={`flex items-center justify-center gap-2 py-2 px-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                              prefs.feltTheme === f.id
                                ? 'bg-cyan-400/15 border-cyan-400/60 text-cyan-200'
                                : 'bg-white/[0.04] border-white/10 text-slate-300'
                            }`}
                          >
                            <span className="w-3.5 h-3.5 rounded-full border border-white/50" style={{ background: f.color }} />
                            <span>{f.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <span className="block text-[10px] font-mono uppercase tracking-widest text-cyan-300 mb-2">
                          Rail Finish
                        </span>
                        <div className="grid grid-cols-3 gap-1.5">
                          {RAIL_OPTIONS.map((r) => (
                            <button
                              key={r.id}
                              type="button"
                              onClick={() => onChange({ railTheme: r.id })}
                              className={`py-2 px-2 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                                prefs.railTheme === r.id
                                  ? 'bg-cyan-400/15 border-cyan-400/60 text-cyan-200'
                                  : 'bg-white/[0.04] border-white/10 text-slate-300'
                              }`}
                            >
                              {r.name}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <span className="block text-[10px] font-mono uppercase tracking-widest text-cyan-300 mb-2">
                          Card Back Pattern
                        </span>
                        <div className="grid grid-cols-3 gap-1.5">
                          {CARDBACK_OPTIONS.map((b) => (
                            <button
                              key={b.id}
                              type="button"
                              onClick={() => onChange({ cardBackTheme: b.id })}
                              className={`py-2 px-2 rounded-lg border text-[11px] font-semibold truncate cursor-pointer ${
                                prefs.cardBackTheme === b.id
                                  ? 'bg-cyan-400/15 border-cyan-400/60 text-cyan-200'
                                  : 'bg-white/[0.04] border-white/10 text-slate-300'
                              }`}
                            >
                              {b.name.split(' ')[0]}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div>
                      <span className="block text-[10px] font-mono uppercase tracking-widest text-cyan-300 mb-2">
                        Card Face Finish
                      </span>
                      <div className="grid grid-cols-3 gap-2">
                        {(
                          [
                            { id: 'classic', label: 'Classic Ivory' },
                            { id: 'dark_cyber', label: 'Dark Obsidian' },
                            { id: 'royal_gold', label: 'Royal Gold' },
                          ] as { id: CardFaceStyle; label: string }[]
                        ).map((cf) => (
                          <button
                            key={cf.id}
                            type="button"
                            onClick={() => onChange({ cardFaceStyle: cf.id })}
                            className={`py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                              prefs.cardFaceStyle === cf.id
                                ? 'bg-cyan-400/15 border-cyan-400 text-cyan-200'
                                : 'bg-white/[0.04] border-white/10 text-slate-300'
                            }`}
                          >
                            {cf.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <ToggleRow
                      title="3D Kinetic Canvas Suit Particles"
                      desc="Animated floating holographic suits & cursor filaments in the backdrop"
                      checked={prefs.showBackdropParticles}
                      onToggle={() => onChange({ showBackdropParticles: !prefs.showBackdropParticles })}
                    />

                    <div className="pt-3 border-t border-white/10">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-[10px] font-mono uppercase tracking-widest text-cyan-300">
                          Screen &amp; Tab Transition Engine
                        </span>
                        {onReplayIntro && (
                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.play('deal');
                              onReplayIntro();
                            }}
                            className="px-2 py-0.5 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/45 text-amber-200 font-mono text-[10px] font-bold cursor-pointer transition"
                          >
                            Replay Intro Loader
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                        {(
                          [
                            { id: 'flip3d', label: '3D Card Flip' },
                            { id: 'warp', label: 'Cyber Warp' },
                            { id: 'iris', label: 'Holo Iris' },
                            { id: 'glide', label: 'Silk Glide' },
                          ] as { id: TransitionStyle; label: string }[]
                        ).map((ts) => (
                          <button
                            key={ts.id}
                            type="button"
                            onClick={() => {
                              soundEngine.play('click');
                              onChange({ transitionStyle: ts.id });
                            }}
                            className={`py-2 px-2 rounded-xl border text-[11px] font-semibold cursor-pointer transition ${
                              prefs.transitionStyle === ts.id
                                ? 'bg-cyan-400/15 border-cyan-400 text-cyan-200'
                                : 'bg-white/[0.04] border-white/10 text-slate-300 hover:border-white/25'
                            }`}
                          >
                            {ts.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {tab === 'pov' && (
                <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.08] flex flex-col gap-4">
                  <div>
                    <span className="block text-[10px] font-mono uppercase tracking-widest text-cyan-300 mb-2">
                      First-Person Table Camera Angle
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'classic', label: 'Overhead (0°)' },
                          { id: 'broadcast', label: 'Broadcast (9°)' },
                          { id: 'cinematic', label: 'First-Person (15°)' },
                        ] as { id: TableCameraPov; label: string }[]
                      ).map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => onChange({ tableCameraPov: c.id })}
                          className={`py-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                            prefs.tableCameraPov === c.id
                              ? 'bg-cyan-400/15 border-cyan-400 text-cyan-200'
                              : 'bg-white/[0.04] border-white/10 text-slate-300'
                          }`}
                        >
                          {c.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <span className="block text-[10px] font-mono uppercase tracking-widest text-cyan-300 mb-2">
                        Hero Hole-Card Scale
                      </span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(['compact', 'standard', 'jumbo'] as HeroCardScale[]).map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => onChange({ heroCardScale: s })}
                            className={`py-2 rounded-lg border text-xs font-semibold capitalize cursor-pointer ${
                              prefs.heroCardScale === s
                                ? 'bg-cyan-400/15 border-cyan-400 text-cyan-200'
                                : 'bg-white/[0.04] border-white/10 text-slate-300'
                            }`}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="block text-[10px] font-mono uppercase tracking-widest text-cyan-300 mb-2">
                        Stack Display Unit
                      </span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            { id: 'chips', label: '$ Chips' },
                            { id: 'bb', label: 'BBs' },
                            { id: 'both', label: '$/BB' },
                          ] as { id: StackDisplayMode; label: string }[]
                        ).map((u) => (
                          <button
                            key={u.id}
                            type="button"
                            onClick={() => onChange({ stackDisplayMode: u.id })}
                            className={`py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                              prefs.stackDisplayMode === u.id
                                ? 'bg-emerald-400/15 border-emerald-400 text-emerald-200'
                                : 'bg-white/[0.04] border-white/10 text-slate-300'
                            }`}
                          >
                            {u.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <span className="block text-[10px] font-mono uppercase tracking-widest text-cyan-300 mb-2">
                      Table Lighting Atmosphere
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'studio', label: 'Studio' },
                          { id: 'neon', label: 'Neon Rim' },
                          { id: 'spotlight', label: 'High-Roller Spot' },
                        ] as { id: TableLighting; label: string }[]
                      ).map((lt) => (
                        <button
                          key={lt.id}
                          type="button"
                          onClick={() => onChange({ tableLighting: lt.id })}
                          className={`py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                            prefs.tableLighting === lt.id
                              ? 'bg-cyan-400/15 border-cyan-400 text-cyan-200'
                              : 'bg-white/[0.04] border-white/10 text-slate-300'
                          }`}
                        >
                          {lt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="block text-[10px] font-mono uppercase tracking-widest text-cyan-300 mb-2">
                      Quick-Raise Pot-% Sizing Pack
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      {BET_PRESETS.map((p) => {
                        const sel =
                          prefs.customBetPresets[0] === p.values[0] &&
                          prefs.customBetPresets[1] === p.values[1];
                        return (
                          <button
                            key={p.label}
                            type="button"
                            onClick={() => onChange({ customBetPresets: p.values })}
                            className={`py-2 px-3 rounded-xl border text-[11px] font-mono font-semibold text-left cursor-pointer ${
                              sel
                                ? 'bg-cyan-400/15 border-cyan-400 text-cyan-200'
                                : 'bg-white/[0.04] border-white/10 text-slate-300'
                            }`}
                          >
                            {p.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <ToggleRow
                    title="VIP Card-Peel / Squeeze Reveal"
                    desc="Deal your hole cards under a frosted Macau privacy veil — hover or hold to peel them open"
                    checked={prefs.cardPeelMode}
                    onToggle={() => onChange({ cardPeelMode: !prefs.cardPeelMode })}
                  />

                  <ToggleRow
                    title="4-Color Pro Deck"
                    desc="Emerald Clubs & Electric Blue Diamonds for instant flush reads"
                    checked={prefs.fourColorDeck}
                    onToggle={() => onChange({ fourColorDeck: !prefs.fourColorDeck })}
                  />
                </div>
              )}

              {tab === 'gameplay' && (
                <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.08] flex flex-col gap-3">
                  <ToggleRow
                    title="Confirm All-In Guard (Anti-Misclick)"
                    desc="Require a quick second click within 3 seconds before shoving All-In"
                    checked={prefs.confirmAllIn}
                    onToggle={() => onChange({ confirmAllIn: !prefs.confirmAllIn })}
                  />
                  <ToggleRow
                    title="Auto-Rebuy on Bust ($0)"
                    desc="Automatically reload a fresh starting stack for the next hand if you hit $0"
                    checked={prefs.autoRebuy}
                    onToggle={() => onChange({ autoRebuy: !prefs.autoRebuy })}
                  />
                  <ToggleRow
                    title="Auto-Top-Up Stack (Under 60%)"
                    desc="Automatically top your stack back up to starting chips between hands"
                    checked={prefs.autoTopUp}
                    onToggle={() => onChange({ autoTopUp: !prefs.autoTopUp })}
                  />
                  <ToggleRow
                    title="Auto-Muck Losing Hands"
                    desc="Keep unshown losing hands private at Showdown unless you click Flash Cards"
                    checked={prefs.autoMuck}
                    onToggle={() => onChange({ autoMuck: !prefs.autoMuck })}
                  />
                  <ToggleRow
                    title="Auto-Seat On Join / Table Hop"
                    desc="Automatically take the first open seat whenever you enter or hop into a salon"
                    checked={prefs.autoSeatOnJoin}
                    onToggle={() => onChange({ autoSeatOnJoin: !prefs.autoSeatOnJoin })}
                  />
                  <ToggleRow
                    title="Final-5s Turn Countdown Ping"
                    desc="Play a crisp audio pulse during the last 5 seconds of your live turn clock"
                    checked={prefs.turnSoundAlert}
                    onToggle={() => onChange({ turnSoundAlert: !prefs.turnSoundAlert })}
                  />
                  <ToggleRow
                    title="Zen Focus Mode (Mute Emote Popups)"
                    desc="Hide floating player emote bubbles during live hands"
                    checked={prefs.muteEmotes}
                    onToggle={() => onChange({ muteEmotes: !prefs.muteEmotes })}
                  />
                  <ToggleRow
                    title="Live Hand Strength Pill"
                    desc="Show your active best 5-card hand name in the action console"
                    checked={prefs.showHandStrength}
                    onToggle={() => onChange({ showHandStrength: !prefs.showHandStrength })}
                  />
                  <ToggleRow
                    title="Live Bankroll Sidebar HUD"
                    desc="Display live player stacks, eliminations, and pot total on the left rail"
                    checked={prefs.showBankrollHud}
                    onToggle={() => onChange({ showBankrollHud: !prefs.showBankrollHud })}
                  />
                  <ToggleRow
                    title="Advisor & Pot Odds Sidebar HUD"
                    desc="Display live pot odds, SPR, draw outs, and quick felt switcher on the right rail"
                    checked={prefs.showIntelHud}
                    onToggle={() => onChange({ showIntelHud: !prefs.showIntelHud })}
                  />
                  <ToggleRow
                    title="Keyboard Hotkey Badges"
                    desc="Display F (Fold), C (Check/Call), R (Raise), A (All-In) hints on buttons"
                    checked={prefs.showHotkeys}
                    onToggle={() => onChange({ showHotkeys: !prefs.showHotkeys })}
                  />
                </div>
              )}

              {tab === 'audio' && (
                <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.08] flex flex-col gap-4">
                  <ToggleRow
                    title="Master Sound Effects"
                    desc="Synthesized card flicks, ceramic chips, chimes, and fanfares"
                    checked={!prefs.muted}
                    onToggle={() => onChange({ muted: !prefs.muted })}
                  />

                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-white">Master Volume</span>
                      <span className="font-mono font-bold text-cyan-300">{prefs.masterVolume}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={prefs.masterVolume}
                      onChange={(e) => onChange({ masterVolume: Number(e.target.value) })}
                      className="w-full accent-cyan-400 cursor-pointer"
                    />
                  </div>

                  {/* Phase 15 QoL: Per-Channel Audio Mixer */}
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div>
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <span className="text-slate-300">Cards &amp; Deal SFX</span>
                        <span className="font-mono text-cyan-300">{prefs.cardsVolume ?? 85}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={prefs.cardsVolume ?? 85}
                        onChange={(e) => onChange({ cardsVolume: Number(e.target.value) })}
                        className="w-full accent-emerald-400 cursor-pointer"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <span className="text-slate-300">Chips &amp; Wins SFX</span>
                        <span className="font-mono text-amber-300">{prefs.chipsVolume ?? 85}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={prefs.chipsVolume ?? 85}
                        onChange={(e) => onChange({ chipsVolume: Number(e.target.value) })}
                        className="w-full accent-amber-400 cursor-pointer"
                      />
                    </div>
                  </div>

                  <div>
                    <span className="block text-[10px] font-mono uppercase tracking-widest text-cyan-300 mb-2">
                      Audio Synth Profile
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'casino', label: 'Classic Casino', sub: 'Warm ceramic & wood' },
                          { id: 'cyber', label: 'Cyber Synth', sub: 'Crisp high-tech chimes' },
                          { id: 'soft', label: 'Soft Tactile', sub: 'Muted low-pitch ticks' },
                        ] as { id: SoundPackId; label: string; sub: string }[]
                      ).map((sp) => (
                        <button
                          key={sp.id}
                          type="button"
                          onClick={() => {
                            onChange({ soundPack: sp.id });
                            setTimeout(() => soundEngine.play('chip'), 40);
                          }}
                          className={`p-2.5 rounded-xl border text-left cursor-pointer ${
                            prefs.soundPack === sp.id
                              ? 'bg-cyan-400/15 border-cyan-400 text-white'
                              : 'bg-white/[0.04] border-white/10 text-slate-300'
                          }`}
                        >
                          <div className="text-xs font-bold">{sp.label}</div>
                          <div className="text-[10px] text-slate-400">{sp.sub}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <ToggleRow
                    title="Ambient VIP Casino Lounge Synth"
                    desc="Ultra-soft generative midnight lounge chord pad while playing"
                    checked={prefs.ambientLounge}
                    onToggle={() => onChange({ ambientLounge: !prefs.ambientLounge })}
                  />

                  <ToggleRow
                    title="UI Click Haptics"
                    desc="Subtle tactile ticks when swiping modes, clicking tabs, or claiming quests"
                    checked={prefs.uiClickSounds}
                    onToggle={() => onChange({ uiClickSounds: !prefs.uiClickSounds })}
                  />

                  <div className="flex items-center gap-2 pt-2 border-t border-white/10">
                    <span className="text-[11px] font-mono text-slate-400 mr-1">Test Cue:</span>
                    {(['chip', 'deal', 'win'] as const).map((k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => testSound(k)}
                        className="cyber-btn-ghost cyber-btn-xs capitalize"
                      >
                        {prefs.muted ? <VolumeX size={11} /> : <Volume2 size={11} />}
                        <span>{k}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'accessibility' && (
                <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.08] flex flex-col gap-3.5">
                  <ToggleRow
                    title="Reduced Motion"
                    desc="Minimize card-flip transitions and rapid animations"
                    checked={prefs.reducedMotion}
                    onToggle={() => onChange({ reducedMotion: !prefs.reducedMotion })}
                  />
                  <ToggleRow
                    title="High-Contrast Borders"
                    desc="Boost panel edge visibility, button outlines, and card legibility"
                    checked={prefs.highContrast}
                    onToggle={() => onChange({ highContrast: !prefs.highContrast })}
                  />
                  <ToggleRow
                    title="Colorblind Suit Contrast Boost"
                    desc="Boost suit saturation, crisp card outlines & high-distinction 4-color accents"
                    checked={prefs.colorblindSuits}
                    onToggle={() =>
                      onChange({
                        colorblindSuits: !prefs.colorblindSuits,
                        fourColorDeck: !prefs.colorblindSuits ? true : prefs.fourColorDeck,
                      })
                    }
                  />
                  <ToggleRow
                    title="Streamer / Privacy Mask Mode"
                    desc="Hide room invite codes & Arcade bankroll balances when screen-sharing"
                    checked={prefs.streamPrivacyMode}
                    onToggle={() => onChange({ streamPrivacyMode: !prefs.streamPrivacyMode })}
                  />

                  <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3 flex-wrap">
                    <div>
                      <div className="text-xs font-semibold text-white">Full APEX Profile Backup</div>
                      <div className="text-[11px] text-slate-400">
                        Export or restore Preferences, Identity, Career XP, Season Pass &amp; Hand Vault
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={handleCopyConfig}
                        className="cyber-btn-ghost cyber-btn-xs"
                      >
                        {copiedJson ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                        <span>{copiedJson ? 'Copied!' : 'Copy'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const dump: Record<string, string | null> = {};
                          for (const key of [
                            'royal_holdem_prefs_v1',
                            'royal_holdem_profile_v1',
                            'royal_holdem_career_v1',
                            'apex_royale_season_pass_v1',
                            'apex_royale_hand_vault_v1',
                            'royal_club_player_notes_v1',
                          ]) {
                            dump[key] = localStorage.getItem(key);
                          }
                          const blob = new Blob([JSON.stringify(dump, null, 2)], {
                            type: 'application/json',
                          });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `apex-royale-backup-${new Date().toISOString().slice(0, 10)}.json`;
                          a.click();
                          URL.revokeObjectURL(url);
                        }}
                        className="cyber-btn-ghost cyber-btn-xs"
                      >
                        <Download size={12} className="text-cyan-300" />
                        <span>Export .JSON</span>
                      </button>
                      <label className="cyber-btn-ghost cyber-btn-xs cursor-pointer">
                        <Upload size={12} className="text-emerald-300" />
                        <span>Import</span>
                        <input
                          type="file"
                          accept="application/json"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            file.text().then((raw) => {
                              try {
                                const parsed = JSON.parse(raw) as Record<string, string | null>;
                                for (const [k, v] of Object.entries(parsed)) {
                                  if (typeof v === 'string') localStorage.setItem(k, v);
                                }
                                window.location.reload();
                              } catch {
                                // ignore invalid JSON
                              }
                            });
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between gap-3 mt-4 pt-3.5 border-t border-white/10">
              <button
                type="button"
                onClick={onReset}
                disabled={isDefault}
                className="cyber-btn-ghost cyber-btn-xs disabled:opacity-40"
              >
                <RotateCcw size={12} />
                <span>Reset Defaults</span>
              </button>

              <div className="cyber-btn-wrap">
                <button
                  type="button"
                  onClick={onClose}
                  className="cyber-btn-primary cyber-btn-sm"
                >
                  <span>Save &amp; Close</span>
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
