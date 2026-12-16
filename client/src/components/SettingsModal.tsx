import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Eye,
  Palette,
  RotateCcw,
  Settings,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  DEFAULT_PREFERENCES,
  type RailTheme,
  type UserPreferences,
} from '../types/preferences';
import { soundEngine } from '../utils/soundEngine';
import type { CardBackTheme, FeltTheme } from './LoungeExplorer';

interface SettingsModalProps {
  open: boolean;
  prefs: UserPreferences;
  onChange: (patch: Partial<UserPreferences>) => void;
  onReset: () => void;
  onClose: () => void;
}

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

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  prefs,
  onChange,
  onReset,
  onClose,
}) => {
  const isDefault =
    JSON.stringify(prefs) === JSON.stringify(DEFAULT_PREFERENCES);

  const testAudio = () => {
    const wasMuted = soundEngine.muted;
    soundEngine.muted = false;
    soundEngine.play('chip');
    soundEngine.muted = wasMuted;
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[90] bg-black/75 backdrop-blur-md flex items-center justify-center p-5"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="w-[min(560px,95vw)] max-h-[88vh] flex flex-col rounded-3xl p-6 bg-[#0b0f18]/95 border border-white/15 shadow-[0_32px_90px_rgba(0,0,0,0.9)] backdrop-blur-2xl"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <Settings size={18} className="text-cyan-300" />
                <h2
                  className="text-lg font-bold text-white"
                  style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                >
                  System &amp; Table Preferences
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
                aria-label="Close settings"
              >
                <X size={18} />
              </button>
            </div>

            <div className="overflow-y-auto flex flex-col gap-4 pr-1">
              {/* Table & Deck */}
              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.08] flex flex-col gap-3.5">
                <div className="flex items-center gap-2 font-mono text-[10px] font-bold tracking-[0.16em] text-cyan-300 uppercase">
                  <Palette size={13} /> Table &amp; Deck Surface
                </div>

                <div>
                  <span className="block text-xs font-semibold text-white mb-2">
                    Baize Felt Theme
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {FELT_OPTIONS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => onChange({ feltTheme: f.id })}
                        className={`flex items-center justify-center gap-2 py-2 px-2.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                          prefs.feltTheme === f.id
                            ? 'bg-cyan-400/15 border-cyan-400/60 text-cyan-200'
                            : 'bg-white/[0.04] border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <span className="w-3.5 h-3.5 rounded-full border border-white/50" style={{ background: f.color }} />
                        <span>{f.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-semibold text-white mb-2">
                    Rail Finish
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {RAIL_OPTIONS.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => onChange({ railTheme: r.id })}
                        className={`flex items-center justify-center gap-2 py-2 px-2.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                          prefs.railTheme === r.id
                            ? 'bg-cyan-400/15 border-cyan-400/60 text-cyan-200'
                            : 'bg-white/[0.04] border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <span className="w-3.5 h-3.5 rounded-full border border-white/50" style={{ background: r.color }} />
                        <span>{r.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-semibold text-white mb-2">
                    Card Back Pattern
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {CARDBACK_OPTIONS.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => onChange({ cardBackTheme: b.id })}
                        className={`flex items-center justify-center gap-2 py-2 px-2.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                          prefs.cardBackTheme === b.id
                            ? 'bg-cyan-400/15 border-cyan-400/60 text-cyan-200'
                            : 'bg-white/[0.04] border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <span className="w-3.5 h-3.5 rounded-full border border-white/50" style={{ background: b.color }} />
                        <span>{b.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 pt-1">
                  <div>
                    <div className="text-xs font-semibold text-white">4-Color Pro Deck</div>
                    <div className="text-[11px] text-slate-400">
                      Green Clubs &amp; Blue Diamonds for instant flush reads
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={prefs.fourColorDeck}
                    className={`toggle-switch ${prefs.fourColorDeck ? 'is-on' : ''}`}
                    onClick={() => onChange({ fourColorDeck: !prefs.fourColorDeck })}
                  >
                    <span className="toggle-thumb" />
                  </button>
                </div>
              </div>

              {/* Audio & Animations */}
              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.08] flex flex-col gap-3">
                <div className="flex items-center gap-2 font-mono text-[10px] font-bold tracking-[0.16em] text-cyan-300 uppercase">
                  <Sparkles size={13} /> Audio &amp; Motion
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-semibold text-white">Sound Effects</div>
                    <div className="text-[11px] text-slate-400">
                      Card flicks, chip clinks &amp; showdown chimes
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={testAudio}
                      className="px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-white/10 border border-white/10 text-xs text-slate-200 flex items-center gap-1 cursor-pointer"
                    >
                      {prefs.muted ? <VolumeX size={12} /> : <Volume2 size={12} />}
                      <span>Test</span>
                    </button>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={!prefs.muted}
                      className={`toggle-switch ${!prefs.muted ? 'is-on' : ''}`}
                      onClick={() => onChange({ muted: !prefs.muted })}
                    >
                      <span className="toggle-thumb" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-semibold text-white">Reduced Motion</div>
                    <div className="text-[11px] text-slate-400">
                      Minimal card dealing &amp; transition motion
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={prefs.reducedMotion}
                    className={`toggle-switch ${prefs.reducedMotion ? 'is-on' : ''}`}
                    onClick={() => onChange({ reducedMotion: !prefs.reducedMotion })}
                  >
                    <span className="toggle-thumb" />
                  </button>
                </div>
              </div>

              {/* HUD Overlays */}
              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.08] flex flex-col gap-3">
                <div className="flex items-center gap-2 font-mono text-[10px] font-bold tracking-[0.16em] text-cyan-300 uppercase">
                  <Eye size={13} /> In-Game HUD Overlays
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-semibold text-white">Live Bankroll Counter</div>
                    <div className="text-[11px] text-slate-400">
                      Floating stack leaderboard at the table
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={prefs.showBankrollHud}
                    className={`toggle-switch ${prefs.showBankrollHud ? 'is-on' : ''}`}
                    onClick={() => onChange({ showBankrollHud: !prefs.showBankrollHud })}
                  >
                    <span className="toggle-thumb" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-semibold text-white">Table Intel &amp; Pot Odds HUD</div>
                    <div className="text-[11px] text-slate-400">
                      Live pot odds %, biggest pot &amp; quick felt switch
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={prefs.showIntelHud}
                    className={`toggle-switch ${prefs.showIntelHud ? 'is-on' : ''}`}
                    onClick={() => onChange({ showIntelHud: !prefs.showIntelHud })}
                  >
                    <span className="toggle-thumb" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-semibold text-white">Keyboard Hotkey Hints</div>
                    <div className="text-[11px] text-slate-400">
                      Display F / C / R / A keycaps on action controls
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={prefs.showHotkeys}
                    className={`toggle-switch ${prefs.showHotkeys ? 'is-on' : ''}`}
                    onClick={() => onChange({ showHotkeys: !prefs.showHotkeys })}
                  >
                    <span className="toggle-thumb" />
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between mt-5 pt-4 border-t border-white/10">
              <button
                type="button"
                onClick={onReset}
                disabled={isDefault}
                className="h-9 px-3.5 rounded-full bg-white/[0.06] hover:bg-white/10 border border-white/15 text-xs font-semibold text-slate-300 flex items-center gap-1.5 transition disabled:opacity-40 cursor-pointer"
              >
                <RotateCcw size={13} />
                <span>Reset Defaults</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="h-9 px-6 rounded-full bg-gradient-to-r from-cyan-400 to-sky-300 text-slate-950 font-bold text-xs cursor-pointer"
              >
                Done
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
