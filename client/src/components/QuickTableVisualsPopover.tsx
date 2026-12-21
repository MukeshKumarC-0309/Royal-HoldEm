import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Camera, Eye, Layers, Maximize, Palette, Sparkles, Sun, X } from 'lucide-react';
import type {
  CardFaceStyle,
  HeroCardScale,
  TableCameraPov,
  TableLighting,
  UserPreferences,
} from '../types/preferences';
import { soundEngine } from '../utils/soundEngine';
import type { FeltTheme } from './LoungeExplorer';

interface QuickTableVisualsPopoverProps {
  open: boolean;
  prefs: UserPreferences;
  cinemaMode: boolean;
  onToggleCinema: () => void;
  onUpdatePrefs: (patch: Partial<UserPreferences>) => void;
  onClose: () => void;
}

const FELTS: { id: FeltTheme; label: string; hex: string }[] = [
  { id: 'emerald', label: 'Emerald', hex: '#11583a' },
  { id: 'sapphire', label: 'Sapphire', hex: '#133e6e' },
  { id: 'crimson', label: 'Burgundy', hex: '#6b1526' },
  { id: 'obsidian', label: 'Obsidian', hex: '#1e2430' },
];

export const QuickTableVisualsPopover: React.FC<QuickTableVisualsPopoverProps> = ({
  open,
  prefs,
  cinemaMode,
  onToggleCinema,
  onUpdatePrefs,
  onClose,
}) => {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: -8, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.96 }}
          transition={{ duration: 0.18 }}
          className="fixed top-[58px] right-16 z-[52] w-[308px] p-3.5 rounded-2xl bg-[#070c17]/96 border border-cyan-400/40 shadow-[0_24px_60px_rgba(0,0,0,0.92)] backdrop-blur-2xl flex flex-col gap-3"
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-black tracking-[0.18em] text-cyan-300 uppercase">
              <Sparkles size={12} /> Live Table Visuals
            </span>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
              aria-label="Close live visuals"
            >
              <X size={13} />
            </button>
          </div>

          {/* Table Scale Mode (Standard vs Cinema XL) */}
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold text-slate-200">
              <Maximize size={12} className="text-amber-300" />
              <span>Cinema XL Table Zoom (W)</span>
            </span>
            <button
              type="button"
              onClick={() => {
                soundEngine.play('click');
                onToggleCinema();
              }}
              className={`px-2.5 py-1 rounded-lg border font-mono text-[10px] font-bold cursor-pointer transition ${
                cinemaMode
                  ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                  : 'bg-white/[0.05] border-white/12 text-slate-300 hover:text-white'
              }`}
            >
              {cinemaMode ? 'XL ACTIVE' : 'STANDARD'}
            </button>
          </div>

          {/* Baize Felt */}
          <div>
            <div className="flex items-center gap-1.5 text-[9.5px] font-mono uppercase tracking-widest text-slate-400 mb-1.5">
              <Palette size={10} className="text-cyan-300" />
              <span>Baize Felt</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {FELTS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    soundEngine.play('click');
                    onUpdatePrefs({ feltTheme: f.id });
                  }}
                  className={`py-1.5 px-1 rounded-lg border text-[10px] font-bold flex flex-col items-center gap-1 cursor-pointer transition ${
                    prefs.feltTheme === f.id
                      ? 'bg-cyan-400/18 border-cyan-400 text-white'
                      : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-white/40"
                    style={{ background: f.hex }}
                  />
                  <span>{f.label.slice(0, 4)}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Camera POV + Lighting */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="flex items-center gap-1 text-[9.5px] font-mono uppercase tracking-widest text-slate-400 mb-1">
                <Camera size={10} className="text-cyan-300" />
                <span>Camera</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'classic', label: '0°' },
                    { id: 'broadcast', label: '9°' },
                    { id: 'cinematic', label: '15°' },
                  ] as { id: TableCameraPov; label: string }[]
                ).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      onUpdatePrefs({ tableCameraPov: c.id });
                    }}
                    className={`py-1 rounded-lg border font-mono text-[10px] font-bold cursor-pointer ${
                      prefs.tableCameraPov === c.id
                        ? 'bg-cyan-400/20 border-cyan-400 text-cyan-200'
                        : 'bg-white/[0.04] border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center gap-1 text-[9.5px] font-mono uppercase tracking-widest text-slate-400 mb-1">
                <Sun size={10} className="text-amber-300" />
                <span>Light</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'studio', label: 'Std' },
                    { id: 'neon', label: 'Neon' },
                    { id: 'spotlight', label: 'Spot' },
                  ] as { id: TableLighting; label: string }[]
                ).map((lt) => (
                  <button
                    key={lt.id}
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      onUpdatePrefs({ tableLighting: lt.id });
                    }}
                    className={`py-1 rounded-lg border font-mono text-[10px] font-bold cursor-pointer ${
                      prefs.tableLighting === lt.id
                        ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                        : 'bg-white/[0.04] border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    {lt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Card Face + Hero Card Scale */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="flex items-center gap-1 text-[9.5px] font-mono uppercase tracking-widest text-slate-400 mb-1">
                <Layers size={10} className="text-cyan-300" />
                <span>Card Face</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'classic', label: 'Ivory' },
                    { id: 'dark_cyber', label: 'Dark' },
                    { id: 'royal_gold', label: 'Gold' },
                  ] as { id: CardFaceStyle; label: string }[]
                ).map((cf) => (
                  <button
                    key={cf.id}
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      onUpdatePrefs({ cardFaceStyle: cf.id });
                    }}
                    className={`py-1 rounded-lg border font-mono text-[9.5px] font-bold cursor-pointer ${
                      prefs.cardFaceStyle === cf.id
                        ? 'bg-cyan-400/20 border-cyan-400 text-cyan-200'
                        : 'bg-white/[0.04] border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    {cf.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center gap-1 text-[9.5px] font-mono uppercase tracking-widest text-slate-400 mb-1">
                <Eye size={10} className="text-emerald-300" />
                <span>Card Size</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(['compact', 'standard', 'jumbo'] as HeroCardScale[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      onUpdatePrefs({ heroCardScale: s });
                    }}
                    className={`py-1 rounded-lg border font-mono text-[9.5px] font-bold uppercase cursor-pointer ${
                      prefs.heroCardScale === s
                        ? 'bg-emerald-400/20 border-emerald-400 text-emerald-200'
                        : 'bg-white/[0.04] border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    {s === 'compact' ? 'S' : s === 'standard' ? 'M' : 'L'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Instant 2-column toggles */}
          <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={() => {
                soundEngine.play('click');
                onUpdatePrefs({ fourColorDeck: !prefs.fourColorDeck });
              }}
              className={`py-1.5 px-2 rounded-lg border font-mono text-[10px] font-bold cursor-pointer transition ${
                prefs.fourColorDeck
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                  : 'bg-white/[0.04] border-white/10 text-slate-300 hover:text-white'
              }`}
            >
              4-Color Deck {prefs.fourColorDeck ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.play('click');
                onUpdatePrefs({ cardPeelMode: !prefs.cardPeelMode });
              }}
              className={`py-1.5 px-2 rounded-lg border font-mono text-[10px] font-bold cursor-pointer transition ${
                prefs.cardPeelMode
                  ? 'bg-cyan-400/20 border-cyan-400 text-cyan-200'
                  : 'bg-white/[0.04] border-white/10 text-slate-300 hover:text-white'
              }`}
            >
              Card Peel {prefs.cardPeelMode ? 'ON' : 'OFF'}
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
