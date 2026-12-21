import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  BookOpen,
  Bot,
  Command,
  Dices,
  Flame,
  GraduationCap,
  Home,
  Palette,
  Play,
  PlusCircle,
  Search,
  Settings,
  Sliders,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { POKER_VARIANTS, type PokerVariant } from '@shared/types';
import type { FeltTheme } from './LoungeExplorer';
import { soundEngine } from '../utils/soundEngine';

export interface CommandItem {
  id: string;
  title: string;
  subtitle: string;
  category: 'Poker Modes' | 'Navigation' | 'Quick Actions' | 'Themes';
  icon: React.ReactNode;
  keywords: string;
  run: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  muted: boolean;
  onNavigate: (
    tab: 'home' | 'tables' | 'arcade' | 'custom' | 'compete' | 'academy' | 'career' | 'vault'
  ) => void;
  onLaunchVariant: (variant: PokerVariant) => void;
  onOpenHostModal: () => void;
  onOpenSettings: () => void;
  onOpenHelp: () => void;
  onOpenBot: () => void;
  onToggleMute: () => void;
  onSelectFelt: (theme: FeltTheme) => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  muted,
  onNavigate,
  onLaunchVariant,
  onOpenHostModal,
  onOpenSettings,
  onOpenHelp,
  onOpenBot,
  onToggleMute,
  onSelectFelt,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const items = useMemo<CommandItem[]>(() => {
    const modeItems: CommandItem[] = (Object.keys(POKER_VARIANTS) as PokerVariant[]).map(
      (vid) => {
        const v = POKER_VARIANTS[vid];
        return {
          id: `launch-${vid}`,
          title: `Launch ${v.name}`,
          subtitle: `${v.bettingLabel} · ${v.deckSize}-Card · Room ${v.houseCode}`,
          category: 'Poker Modes',
          icon: <Play size={14} className="text-cyan-300" />,
          keywords: `${v.name} ${v.shortName} ${v.bettingLabel} ${v.houseCode} play join poker`,
          run: () => onLaunchVariant(vid),
        };
      }
    );

    const navItems: CommandItem[] = [
      {
        id: 'nav-home',
        title: 'Go to Arena Showcase',
        subtitle: '3D Mode Carousel & Access Code Console',
        category: 'Navigation',
        icon: <Home size={14} className="text-cyan-300" />,
        keywords: 'home arena lobby showcase 3d',
        run: () => onNavigate('home'),
      },
      {
        id: 'nav-tables',
        title: 'Browse Live Tables',
        subtitle: 'Inspect active 6-max salons & spectate',
        category: 'Navigation',
        icon: <Flame size={14} className="text-amber-300" />,
        keywords: 'tables rooms live lobby browse',
        run: () => onNavigate('tables'),
      },
      {
        id: 'nav-arcade',
        title: 'Open Poker Arcade (15 Games)',
        subtitle: 'Ultimate Hold’em, Cyber Dice 100, Baccarat, Keno 80, Plinko, Roulette & more',
        category: 'Navigation',
        icon: <Dices size={14} className="text-emerald-300" />,
        keywords: 'arcade ultimate holdem dice baccarat keno plinko roulette crash mines war blackjack video poker wheel casino',
        run: () => onNavigate('arcade'),
      },
      {
        id: 'nav-custom',
        title: 'Open Custom Mode Studio',
        subtitle: 'Double Board, 3-Card PLO, Squid Game, 7-2 Bounty, Straddle & EV Cash-Out',
        category: 'Navigation',
        icon: <Sliders size={14} className="text-indigo-300" />,
        keywords: 'custom studio double board squid 3 card omaha straddle 7-2 bounty courchevel irish bomb pot ev cashout',
        run: () => onNavigate('custom'),
      },
      {
        id: 'nav-compete',
        title: 'Championships, Rankings & Daily Missions',
        subtitle: '8-Player Sit-and-Go Brackets, global leaderboard & XP quests',
        category: 'Navigation',
        icon: <Trophy size={14} className="text-amber-300" />,
        keywords: 'compete tournament bracket sng championship leaderboard ranks quests missions xp',
        run: () => onNavigate('compete'),
      },
      {
        id: 'nav-academy',
        title: 'Poker Teacher, Speed Blitz, Push/Fold & ICM Lab',
        subtitle: '3-Mode Teacher, 60s Blitz, Odds Dueler, Nash Push/Fold Chart & Exact ICM Calculator',
        category: 'Navigation',
        icon: <GraduationCap size={14} className="text-sky-300" />,
        keywords: 'academy teacher blitz dueler nash push fold icm calculator odds learn beginner intermediate pro math gto ev mdf pot odds matrix',
        run: () => onNavigate('academy'),
      },
      {
        id: 'nav-career',
        title: 'Career Profile, Vault Chests & Leak Finder',
        subtitle: 'VIP Chests, 7-Day Streak, Pro Leak-Finder, 8-Variant Matrix & BRM Risk-of-Ruin Lab',
        category: 'Navigation',
        icon: <Award size={14} className="text-purple-300" />,
        keywords: 'career profile analytics leak finder brm bankroll risk chests stats vip achievements',
        run: () => onNavigate('career'),
      },
      {
        id: 'nav-vault',
        title: 'Customization Vault',
        subtitle: 'Table felts, card backs, rails & deck preferences',
        category: 'Navigation',
        icon: <Palette size={14} className="text-emerald-300" />,
        keywords: 'vault customize theme felt card back',
        run: () => onNavigate('vault'),
      },
    ];

    const quickActions: CommandItem[] = [
      {
        id: 'act-host',
        title: 'Host Private Table',
        subtitle: 'Generate a 6-character code & invite friends or AI bots',
        category: 'Quick Actions',
        icon: <PlusCircle size={14} className="text-cyan-300" />,
        keywords: 'host create private room code friends',
        run: onOpenHostModal,
      },
      {
        id: 'act-bot',
        title: 'Ask Royal Concierge FAQ Chatbot',
        subtitle: 'Instant answers for rules, poker math, shortcuts & app features',
        category: 'Quick Actions',
        icon: <Bot size={14} className="text-cyan-300" />,
        keywords: 'bot chatbot faq ask question coach assistant help',
        run: onOpenBot,
      },
      {
        id: 'act-help',
        title: 'Open Interactive Help Guide & Tour',
        subtitle: '6-step walkthrough + searchable encyclopedia of all features',
        category: 'Quick Actions',
        icon: <BookOpen size={14} className="text-amber-300" />,
        keywords: 'help guide tour walkthrough tutorial manual docs shortcuts faq',
        run: onOpenHelp,
      },
      {
        id: 'act-settings',
        title: 'Open System & Table Settings',
        subtitle: 'Accent themes, audio packs, POV, All-In guard & accessibility',
        category: 'Quick Actions',
        icon: <Settings size={14} className="text-slate-300" />,
        keywords: 'settings preferences audio hud deck volume accent theme',
        run: onOpenSettings,
      },
      {
        id: 'act-mute',
        title: muted ? 'Unmute Audio Engine' : 'Mute Audio Engine',
        subtitle: 'Toggle synthesized casino sound effects & UI haptics',
        category: 'Quick Actions',
        icon: muted ? (
          <Volume2 size={14} className="text-emerald-300" />
        ) : (
          <VolumeX size={14} className="text-rose-300" />
        ),
        keywords: 'sound audio mute unmute volume',
        run: onToggleMute,
      },
    ];

    const themeItems: CommandItem[] = (
      [
        { id: 'emerald', label: 'Emerald Classic Felt' },
        { id: 'sapphire', label: 'Sapphire Cyber Felt' },
        { id: 'crimson', label: 'Crimson High-Roller Felt' },
        { id: 'obsidian', label: 'Obsidian Carbon Felt' },
      ] as { id: FeltTheme; label: string }[]
    ).map((t) => ({
      id: `theme-${t.id}`,
      title: `Switch Theme: ${t.label}`,
      subtitle: 'Updates live spatial backdrop & table baize immediately',
      category: 'Themes',
      icon: <Sparkles size={14} className="text-cyan-300" />,
      keywords: `theme felt color ${t.id} ${t.label}`,
      run: () => onSelectFelt(t.id),
    }));

    return [...modeItems, ...navItems, ...quickActions, ...themeItems];
  }, [
    muted,
    onLaunchVariant,
    onNavigate,
    onOpenHostModal,
    onOpenSettings,
    onOpenHelp,
    onOpenBot,
    onSelectFelt,
    onToggleMute,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 12);
    return items.filter(
      (it) =>
        it.title.toLowerCase().includes(q) ||
        it.subtitle.toLowerCase().includes(q) ||
        it.keywords.toLowerCase().includes(q)
    );
  }, [items, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((i) => (filtered.length ? (i + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((i) =>
          filtered.length ? (i - 1 + filtered.length) % filtered.length : 0
        );
      } else if (e.key === 'Enter' && filtered[selectedIndex]) {
        e.preventDefault();
        soundEngine.play('click');
        filtered[selectedIndex].run();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, filtered, selectedIndex, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          onClick={onClose}
          className="fixed inset-0 z-[95] bg-black/75 backdrop-blur-md flex items-start justify-center pt-[12vh] px-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -10 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="w-[min(600px,100%)] rounded-2xl bg-[#070b14]/96 border border-cyan-400/35 shadow-[0_32px_90px_rgba(0,0,0,0.9),0_0_40px_rgba(34,211,238,0.14)] overflow-hidden backdrop-blur-2xl"
          >
            {/* Search Input Header */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/10 bg-white/[0.02]">
              <Search size={16} className="text-cyan-300 shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to any poker mode, arcade game, tab, or theme..."
                className="flex-1 bg-transparent text-sm text-white placeholder:text-slate-500 outline-none"
              />
              <kbd className="px-2 py-0.5 rounded bg-white/[0.06] border border-white/15 font-mono text-[10px] text-slate-400">
                ESC
              </kbd>
            </div>

            {/* Results List (Fixed Max-Height — Zero Layout Shift) */}
            <div className="max-h-[380px] overflow-y-auto p-2 flex flex-col gap-1">
              {filtered.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500 font-mono">
                  No matching modes or commands for &ldquo;{query}&rdquo;.
                </div>
              ) : (
                filtered.map((item, idx) => {
                  const active = idx === selectedIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setSelectedIndex(idx)}
                      onClick={() => {
                        soundEngine.play('click');
                        item.run();
                        onClose();
                      }}
                      className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition cursor-pointer ${
                        active
                          ? 'bg-cyan-400/15 border border-cyan-400/45 shadow-[0_0_20px_rgba(34,211,238,0.1)]'
                          : 'border border-transparent hover:bg-white/[0.04]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-white/[0.05] border border-white/10 flex items-center justify-center shrink-0">
                          {item.icon}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">
                            {item.title}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {item.subtitle}
                          </div>
                        </div>
                      </div>
                      <span className="text-[9.5px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-white/[0.05] text-slate-400 shrink-0">
                        {item.category}
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            {/* Footer Shortcuts Legend */}
            <div className="px-4 py-2 border-t border-white/[0.08] bg-black/40 flex items-center justify-between text-[10px] font-mono text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <Command size={11} className="text-cyan-400" />
                APEX ROYALE Command Center
              </span>
              <div className="flex items-center gap-3">
                <span>↑↓ Navigate</span>
                <span>↵ Execute</span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
