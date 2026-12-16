import React from 'react';
import { Palette, RotateCcw, Sparkles } from 'lucide-react';
import {
  DEFAULT_PREFERENCES,
  type RailTheme,
  type UserPreferences,
} from '../types/preferences';
import { ChipStack } from './ChipStack';
import type { CardBackTheme, FeltTheme } from './LoungeExplorer';
import { PlayingCard } from './PlayingCard';

interface CustomizeVaultTabProps {
  prefs: UserPreferences;
  onChange: (patch: Partial<UserPreferences>) => void;
  onReset: () => void;
}

const FELT_SWATCHES: { id: FeltTheme; name: string; color: string; desc: string }[] = [
  { id: 'emerald', name: 'Quantum Emerald', color: '#0d5e43', desc: 'Crisp championship baize' },
  { id: 'sapphire', name: 'Cyber Sapphire', color: '#114275', desc: 'Deep electric high-limit blue' },
  { id: 'crimson', name: 'Velvet Crimson', color: '#6b1526', desc: 'Private salon burgundy' },
  { id: 'obsidian', name: 'Stealth Obsidian', color: '#1b202b', desc: 'Minimalist matte carbon felt' },
];

const RAIL_SWATCHES: { id: RailTheme; name: string; color: string }[] = [
  { id: 'espresso', name: 'Espresso Leather', color: '#3b2419' },
  { id: 'mahogany', name: 'Royal Mahogany', color: '#5c2314' },
  { id: 'carbon', name: 'Titanium Carbon', color: '#181d26' },
];

const CARDBACK_SWATCHES: { id: CardBackTheme; name: string; color: string }[] = [
  { id: 'crimson', name: 'Crimson Foil', color: '#8b1425' },
  { id: 'midnight', name: 'Cyber Carbon', color: '#121a2a' },
  { id: 'emerald', name: 'Emerald Matrix', color: '#0f4c32' },
];

export const CustomizeVaultTab: React.FC<CustomizeVaultTabProps> = ({
  prefs,
  onChange,
  onReset,
}) => {
  const isDefault = JSON.stringify(prefs) === JSON.stringify(DEFAULT_PREFERENCES);

  return (
    <div className="w-[min(1280px,100%)] mx-auto flex flex-col gap-5">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold tracking-[0.2em] text-cyan-300 uppercase">
            <Palette size={13} /> Spatial Vault
          </span>
          <h2
            className="text-2xl sm:text-3xl font-bold text-white mt-1"
            style={{ fontFamily: "'Space Grotesk', sans-serif" }}
          >
            Table, Rail &amp; Deck Customizer
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Live hardware-accelerated preview synced straight to your poker table.
          </p>
        </div>

        <button
          type="button"
          onClick={onReset}
          disabled={isDefault}
          className="h-9 px-3.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition disabled:opacity-40 cursor-pointer"
        >
          <RotateCcw size={13} />
          <span>Reset Defaults</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-5 items-stretch">
        {/* Live Interactive Table Preview */}
        <section className="p-6 rounded-3xl bg-white/[0.03] border border-white/[0.09] backdrop-blur-2xl flex items-center justify-center">
          <div className="w-full">
            <div className={`vault-mini-rail theme-rail--${prefs.railTheme}`}>
              <div className="vault-mini-brass">
                <div className={`vault-mini-felt theme-felt--${prefs.feltTheme}`}>
                  <div className="felt-texture" />
                  <div className="relative z-10 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-mono font-bold tracking-[0.16em] bg-black/50 border border-cyan-400/40 text-cyan-300">
                    <Sparkles size={11} /> LIVE PREVIEW
                  </div>
                  <ChipStack amount={1750} size="md" label="POT" />
                  <div className="relative z-10 flex gap-2 flex-wrap justify-center">
                    <PlayingCard card={null} size="sm" />
                    <PlayingCard card={{ rank: 14, suit: 'spades', id: 'As' }} size="sm" />
                    <PlayingCard card={{ rank: 13, suit: 'hearts', id: 'Kh' }} size="sm" />
                    <PlayingCard card={{ rank: 12, suit: 'clubs', id: 'Qc' }} size="sm" />
                    <PlayingCard card={{ rank: 11, suit: 'diamonds', id: 'Jd' }} size="sm" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Controls Panel */}
        <section className="p-5 rounded-3xl bg-white/[0.035] border border-white/[0.09] backdrop-blur-2xl flex flex-col gap-5">
          <div>
            <span className="block text-[10px] font-mono font-bold tracking-[0.16em] text-cyan-300 uppercase mb-2.5">
              Spatial Baize Felt
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {FELT_SWATCHES.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onChange({ feltTheme: f.id })}
                  className={`flex items-center gap-3 p-3 rounded-xl border text-left transition cursor-pointer ${
                    prefs.feltTheme === f.id
                      ? 'bg-cyan-400/15 border-cyan-400/60'
                      : 'bg-white/[0.035] border-white/10 hover:border-white/25'
                  }`}
                >
                  <span
                    className="w-5 h-5 rounded-full border-2 border-white/60 shrink-0 shadow"
                    style={{ background: f.color }}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">{f.name}</div>
                    <div className="text-[10.5px] text-slate-400 truncate">{f.desc}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-[10px] font-mono font-bold tracking-[0.16em] text-cyan-300 uppercase mb-2.5">
              Table Rail Finish
            </span>
            <div className="grid grid-cols-3 gap-2">
              {RAIL_SWATCHES.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => onChange({ railTheme: r.id })}
                  className={`flex items-center justify-center gap-2 py-2.5 px-2.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                    prefs.railTheme === r.id
                      ? 'bg-cyan-400/15 border-cyan-400/60 text-cyan-200'
                      : 'bg-white/[0.035] border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-white/50 shrink-0"
                    style={{ background: r.color }}
                  />
                  <span className="truncate">{r.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-[10px] font-mono font-bold tracking-[0.16em] text-cyan-300 uppercase mb-2.5">
              Deck Card Back
            </span>
            <div className="grid grid-cols-3 gap-2">
              {CARDBACK_SWATCHES.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onChange({ cardBackTheme: b.id })}
                  className={`flex items-center justify-center gap-2 py-2.5 px-2.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                    prefs.cardBackTheme === b.id
                      ? 'bg-cyan-400/15 border-cyan-400/60 text-cyan-200'
                      : 'bg-white/[0.035] border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-white/50 shrink-0"
                    style={{ background: b.color }}
                  />
                  <span className="truncate">{b.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-4">
            <div>
              <div className="text-xs font-bold text-white">4-Color Pro Deck</div>
              <div className="text-[11px] text-slate-400">
                Emerald Clubs &amp; Electric Blue Diamonds for instant flush reads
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
        </section>
      </div>
    </div>
  );
};
