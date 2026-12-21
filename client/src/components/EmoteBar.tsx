import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Crown,
  Flame,
  Plus,
  Send,
  Shield,
  Skull,
  Smile,
  Sparkles,
  Target,
  Trophy,
  X,
  Zap,
} from 'lucide-react';

interface EmoteOption {
  emoji: string; // Icon key or short glyph
  label: string;
}

const DEFAULT_EMOTES: EmoteOption[] = [
  { emoji: 'zap', label: 'All-In Pressure' },
  { emoji: 'shield', label: 'Poker Face' },
  { emoji: 'flame', label: 'Pure Heat' },
  { emoji: 'trophy', label: 'Clean Sweep' },
  { emoji: 'target', label: 'Calculated' },
  { emoji: 'skull', label: 'Eliminated' },
  { emoji: 'sparkles', label: 'Good Luck' },
  { emoji: 'crown', label: 'Sovereign' },
];

const ICON_CHOICES = ['zap', 'shield', 'flame', 'trophy', 'target', 'skull', 'sparkles', 'crown'];

export const EmoteGlyph: React.FC<{ code: string; size?: number }> = ({
  code,
  size = 15,
}) => {
  switch (code) {
    case 'zap':
    case '⚡':
      return <Zap size={size} className="text-cyan-300" />;
    case 'shield':
    case '😎':
      return <Shield size={size} className="text-sky-300" />;
    case 'flame':
    case '🔥':
      return <Flame size={size} className="text-rose-400" />;
    case 'trophy':
    case '👏':
    case '🥂':
      return <Trophy size={size} className="text-amber-300" />;
    case 'target':
    case '🎯':
    case '🤔':
      return <Target size={size} className="text-emerald-300" />;
    case 'skull':
    case '💀':
      return <Skull size={size} className="text-rose-400" />;
    case 'crown':
    case '👑':
      return <Crown size={size} className="text-amber-300" />;
    case 'sparkles':
    case '🍀':
    case '💎':
      return <Sparkles size={size} className="text-violet-300" />;
    default:
      return <span className="text-sm leading-none">{code}</span>;
  }
};

interface EmoteBarProps {
  disabled: boolean;
  docked?: boolean;
  signatureMotto?: string;
  onSendEmote: (emoji: string, label: string) => void;
}

export const EmoteBar: React.FC<EmoteBarProps> = ({
  disabled,
  docked = false,
  signatureMotto,
  onSendEmote,
}) => {
  const [open, setOpen] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [customIcon, setCustomIcon] = useState('zap');
  const [customLabel, setCustomLabel] = useState('');
  const [savedEmotes, setSavedEmotes] = useState<EmoteOption[]>(() => {
    try {
      const raw = localStorage.getItem('royal_holdem_custom_emotes');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  if (disabled) return null;

  const fireEmote = (emoji: string, label: string) => {
    onSendEmote(emoji, label);
    setOpen(false);
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const label = customLabel.trim().slice(0, 24);
    if (!label) return;
    const nextItem = { emoji: customIcon, label };
    const updated = [
      nextItem,
      ...savedEmotes.filter((item) => item.label !== label),
    ].slice(0, 4);
    setSavedEmotes(updated);
    localStorage.setItem('royal_holdem_custom_emotes', JSON.stringify(updated));
    setCustomLabel('');
    setCustomOpen(false);
    fireEmote(nextItem.emoji, nextItem.label);
  };

  const mottoEmote: EmoteOption[] = signatureMotto?.trim()
    ? [{ emoji: 'crown', label: signatureMotto.trim().slice(0, 42) }]
    : [];
  const allEmotes = [...mottoEmote, ...savedEmotes, ...DEFAULT_EMOTES];

  return (
    <div
      className={
        docked
          ? 'relative z-[38] flex items-center gap-1.5 shrink-0'
          : 'fixed right-5 bottom-24 z-[38] flex flex-col items-end gap-2.5'
      }
    >
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className={`${
              docked ? 'absolute bottom-[calc(100%+10px)] right-0' : ''
            } w-80 rounded-2xl p-3.5 bg-[#0b0f18]/96 backdrop-blur-2xl border border-white/15 shadow-[0_24px_60px_rgba(0,0,0,0.85)] flex flex-col gap-3`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold tracking-[0.18em] text-cyan-300 uppercase">
                Tactical Emotes
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold transition ${
                    customOpen
                      ? 'bg-cyan-400/20 text-cyan-200 border border-cyan-400/40'
                      : 'bg-white/[0.06] text-slate-300 hover:bg-white/[0.12]'
                  }`}
                  onClick={() => setCustomOpen((v) => !v)}
                >
                  <Plus size={12} />
                  <span>Custom</span>
                </button>
                <button
                  type="button"
                  className="p-1 rounded-lg bg-white/[0.06] text-slate-300 hover:bg-white/[0.12]"
                  onClick={() => setOpen(false)}
                  aria-label="Close emotes"
                >
                  <X size={13} />
                </button>
              </div>
            </div>

            {customOpen && (
              <form
                onSubmit={handleCustomSubmit}
                className="flex flex-col gap-2 p-2.5 rounded-xl bg-white/[0.04] border border-white/10"
              >
                <div className="flex items-center justify-between gap-1">
                  {ICON_CHOICES.map((ic) => (
                    <button
                      key={ic}
                      type="button"
                      onClick={() => setCustomIcon(ic)}
                      className={`w-7 h-7 rounded-lg flex items-center justify-center transition ${
                        customIcon === ic
                          ? 'bg-cyan-400/20 border border-cyan-400/50'
                          : 'hover:bg-white/[0.08]'
                      }`}
                    >
                      <EmoteGlyph code={ic} size={14} />
                    </button>
                  ))}
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    className="flex-1 bg-black/40 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 outline-none focus:border-cyan-400/70"
                    placeholder="Custom callout..."
                    maxLength={24}
                    value={customLabel}
                    onChange={(e) => setCustomLabel(e.target.value)}
                  />
                  <button
                    type="submit"
                    disabled={!customLabel.trim()}
                    className="px-2.5 rounded-lg bg-cyan-400/20 border border-cyan-400/40 text-cyan-200 hover:bg-cyan-400/30 disabled:opacity-40"
                  >
                    <Send size={13} />
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-2 gap-1.5">
              {allEmotes.map((em, idx) => {
                const isWide = (idx === 0 && mottoEmote.length > 0) || em.label.length > 16;
                return (
                  <button
                    key={`${em.emoji}-${em.label}-${idx}`}
                    type="button"
                    onClick={() => fireEmote(em.emoji, em.label)}
                    className={`${
                      isWide ? 'col-span-2 bg-amber-400/[0.08] border-amber-400/25' : 'bg-white/[0.04] border-white/[0.07]'
                    } flex items-center gap-2 px-2.5 py-2 rounded-xl hover:bg-white/[0.1] border hover:border-cyan-400/40 text-left transition cursor-pointer`}
                  >
                    <EmoteGlyph code={em.emoji} size={15} />
                    <span className="text-[11px] font-medium text-slate-200 leading-snug">
                      {em.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 1-Click Quick-Reaction Mini Strip (Docked Mode) */}
      {docked && (
        <div className="hidden xl:flex items-center gap-1 px-1.5 py-1 rounded-xl bg-[#090d16]/90 border border-white/12 backdrop-blur-xl">
          {[
            { code: 'flame', label: 'Pure Heat' },
            { code: 'trophy', label: 'Nice Hand!' },
            { code: 'shield', label: 'Poker Face' },
            { code: 'zap', label: 'All-In Pressure' },
          ].map((q) => (
            <button
              key={q.code}
              type="button"
              onClick={() => fireEmote(q.code, q.label)}
              title={`Quick Emote: ${q.label}`}
              className="w-7 h-7 rounded-lg hover:bg-white/12 flex items-center justify-center transition hover:scale-110 cursor-pointer"
            >
              <EmoteGlyph code={q.code} size={14} />
            </button>
          ))}
        </div>
      )}

      <motion.button
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.96 }}
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex items-center gap-1.5 ${
          docked ? 'h-10 px-3 rounded-xl' : 'px-4 py-2.5 rounded-full'
        } text-xs font-semibold backdrop-blur-2xl border shadow-[0_12px_32px_rgba(0,0,0,0.65)] transition cursor-pointer ${
          open
            ? 'bg-cyan-400/20 border-cyan-400/60 text-cyan-200'
            : 'bg-[#0b0f18]/88 border-white/15 text-slate-200 hover:border-cyan-400/50'
        }`}
      >
        <Smile size={15} className="text-cyan-300" />
        <span className="hidden sm:inline">Emote</span>
      </motion.button>
    </div>
  );
};
