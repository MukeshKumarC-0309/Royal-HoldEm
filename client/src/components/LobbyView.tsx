import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Crown,
  Flame,
  GraduationCap,
  Home,
  KeyRound,
  Maximize2,
  Minimize2,
  Palette,
  Pencil,
  Play,
  PlusCircle,
  Settings,
  Spade,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from 'lucide-react';
import {
  POKER_VARIANTS,
  type Card,
  type CreateRoomPayload,
  type PokerVariant,
  type RoomSummary,
} from '@shared/types';
import { socket } from '../socket';
import { computeVipRank, type CareerStats } from '../types/careerStats';
import type { UserPreferences } from '../types/preferences';
import { CareerProfileTab } from './CareerProfileTab';
import { ChipStack } from './ChipStack';
import { CyberAvatar, PLAYER_EMBLEMS } from './CyberAvatar';
import { CustomizeVaultTab } from './CustomizeVaultTab';
import { LiveTablesTab } from './LiveTablesTab';
import { LoungeExplorer } from './LoungeExplorer';
import { PlayingCard } from './PlayingCard';
import { SpatialBackdrop } from './SpatialBackdrop';

type HomeNavTab = 'home' | 'tables' | 'academy' | 'career' | 'vault';
const TAB_ORDER: HomeNavTab[] = ['home', 'tables', 'academy', 'career', 'vault'];

interface LobbyViewProps {
  connected: boolean;
  rooms: RoomSummary[];
  prefs: UserPreferences;
  careerStats: CareerStats;
  onUpdatePrefs: (patch: Partial<UserPreferences>) => void;
  onResetPrefs: () => void;
  onResetStats: () => void;
  onRefreshRooms: () => void;
  onToggleMute: () => void;
  onOpenSettings: () => void;
  onCreateRoom: (payload: CreateRoomPayload) => void;
  onJoinRoom: (roomId: string, playerName: string, avatar: string) => void;
}

const AVATARS = ['🎩', '♠️', '👑', '💎', '🦅', '🔥', '🍸', '🃏'];

const VARIANT_ORDER: PokerVariant[] = [
  'texas_holdem',
  'omaha_plo',
  'short_deck',
  'pineapple',
];

const VARIANT_HERO_CARDS: Record<PokerVariant, Card[]> = {
  texas_holdem: [
    { rank: 14, suit: 'spades', id: 'As' },
    { rank: 13, suit: 'hearts', id: 'Kh' },
  ],
  omaha_plo: [
    { rank: 14, suit: 'spades', id: 'As' },
    { rank: 13, suit: 'hearts', id: 'Kh' },
    { rank: 12, suit: 'clubs', id: 'Qc' },
    { rank: 11, suit: 'diamonds', id: 'Jd' },
  ],
  short_deck: [
    { rank: 14, suit: 'spades', id: 'As' },
    { rank: 6, suit: 'hearts', id: '6h' },
  ],
  pineapple: [
    { rank: 14, suit: 'spades', id: 'As' },
    { rank: 13, suit: 'hearts', id: 'Kh' },
    { rank: 12, suit: 'spades', id: 'Qs' },
  ],
};

const STAKE_PRESETS = [
  { label: 'Low Stakes', sb: 10, bb: 20, stack: 1000 },
  { label: 'Classic', sb: 25, bb: 50, stack: 2500 },
  { label: 'High Roller', sb: 50, bb: 100, stack: 5000 },
  { label: 'VIP Salon', sb: 100, bb: 200, stack: 10000 },
];

const BOT_FILL_OPTIONS = [
  { count: 0, label: '0 Bots (Friends)' },
  { count: 1, label: '1 Bot (Heads-Up)' },
  { count: 3, label: '3 Bots (4-Max)' },
  { count: 5, label: '5 Bots (Full 6-Max)' },
];

const tabFlipVariants = {
  enter: (dir: number) => ({
    opacity: 0,
    x: dir * 64,
    rotateY: dir * 16,
    scale: 0.96,
  }),
  center: {
    opacity: 1,
    x: 0,
    rotateY: 0,
    scale: 1,
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir * -64,
    rotateY: dir * -16,
    scale: 0.96,
  }),
};

export const LobbyView: React.FC<LobbyViewProps> = ({
  connected,
  rooms,
  prefs,
  careerStats,
  onUpdatePrefs,
  onResetPrefs,
  onResetStats,
  onRefreshRooms,
  onToggleMute,
  onOpenSettings,
  onCreateRoom,
  onJoinRoom,
}) => {
  const [activeNav, setActiveNav] = useState<HomeNavTab>('home');
  const [navDir, setNavDir] = useState<number>(1);
  const [playerName, setPlayerName] = useState(
    () => localStorage.getItem('royal_holdem_name') || ''
  );
  const [avatar, setAvatar] = useState(
    () => localStorage.getItem('royal_holdem_avatar') || 'crest-apex'
  );
  const [showCrestMenu, setShowCrestMenu] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [codeChars, setCodeChars] = useState<string[]>(['', '', '', '', '', '']);
  const [validatedRoom, setValidatedRoom] = useState<RoomSummary | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [validating, setValidating] = useState(false);

  const [selectedVariant, setSelectedVariant] = useState<PokerVariant>('texas_holdem');
  const [roomName, setRoomName] = useState('Monte Carlo Quantum Salon');
  const [presetIdx, setPresetIdx] = useState(1);
  const [turnTimeoutSec, setTurnTimeoutSec] = useState(25);
  const [botCount, setBotCount] = useState(3);
  const [showHostModal, setShowHostModal] = useState(false);
  const [cardTilt, setCardTilt] = useState({ rx: 0, ry: 0 });

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const fullCode = codeChars.join('').toUpperCase();
  const resolvedName = playerName.trim() || 'High Roller';
  const activeVariantInfo = POKER_VARIANTS[selectedVariant];
  const heroCards = VARIANT_HERO_CARDS[selectedVariant];
  const vipRank = computeVipRank(careerStats);

  const switchNav = (nextTab: HomeNavTab) => {
    if (nextTab === activeNav) return;
    if (nextTab === 'tables') onRefreshRooms();
    const curIdx = TAB_ORDER.indexOf(activeNav);
    const nextIdx = TAB_ORDER.indexOf(nextTab);
    setNavDir(nextIdx >= curIdx ? 1 : -1);
    setActiveNav(nextTab);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement
        .requestFullscreen?.()
        .then(() => setIsFullscreen(true))
        .catch(() => {});
    } else {
      document
        .exitFullscreen?.()
        .then(() => setIsFullscreen(false))
        .catch(() => {});
    }
  };

  useEffect(() => {
    if (fullCode.length < 6) {
      setValidatedRoom(null);
      setCodeError(null);
      setValidating(false);
      return;
    }
    if (!connected) return;

    setValidating(true);
    setCodeError(null);
    socket.emit(
      'room:validateCode',
      { roomId: fullCode },
      (res: { ok: boolean; room?: RoomSummary; error?: string }) => {
        setValidating(false);
        if (res.ok && res.room) {
          setValidatedRoom(res.room);
          setCodeError(null);
        } else {
          setValidatedRoom(null);
          setCodeError(res.error || 'Invalid access code.');
        }
      }
    );
  }, [fullCode, connected]);

  const saveProfile = () => {
    localStorage.setItem('royal_holdem_name', resolvedName);
    localStorage.setItem('royal_holdem_avatar', avatar);
  };

  const handleCodeChange = (idx: number, raw: string) => {
    const cleaned = raw.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    if (!cleaned) {
      const next = [...codeChars];
      next[idx] = '';
      setCodeChars(next);
      return;
    }

    if (cleaned.length > 1) {
      const next = ['', '', '', '', '', ''];
      for (let i = 0; i < Math.min(6, cleaned.length); i++) {
        next[i] = cleaned[i];
      }
      setCodeChars(next);
      inputRefs.current[Math.min(5, cleaned.length)]?.focus();
      return;
    }

    const next = [...codeChars];
    next[idx] = cleaned[0];
    setCodeChars(next);
    if (idx < 5) {
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handleCodeKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !codeChars[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    }
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (fullCode.length !== 6) {
      setCodeError('Enter all 6 characters.');
      return;
    }
    saveProfile();
    onJoinRoom(fullCode, resolvedName, avatar);
  };

  const handleJoinDirect = (roomId: string) => {
    saveProfile();
    onJoinRoom(roomId, resolvedName, avatar);
  };

  const handlePlayNow = () => {
    handleJoinDirect(activeVariantInfo.houseCode);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    saveProfile();
    const preset = STAKE_PRESETS[presetIdx];
    onCreateRoom({
      playerName: resolvedName,
      avatar,
      roomName: roomName.trim() || `${resolvedName}'s ${activeVariantInfo.shortName}`,
      variant: selectedVariant,
      smallBlind: preset.sb,
      bigBlind: preset.bb,
      startingChips: preset.stack,
      turnTimeoutSec,
      botCount,
    });
  };

  const handleHeroMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setCardTilt({ rx: -py * 14, ry: px * 18 });
  };

  const navItems: { id: HomeNavTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'home', label: 'Arena', icon: <Home size={14} /> },
    { id: 'tables', label: 'Tables', icon: <Flame size={14} />, badge: rooms.length },
    { id: 'academy', label: 'Academy', icon: <GraduationCap size={14} /> },
    { id: 'career', label: 'Career', icon: <Award size={14} /> },
    { id: 'vault', label: 'Vault', icon: <Palette size={14} /> },
  ];

  // Keep unused AVATARS lint-free if referenced later
  void AVATARS;

  return (
    <div
      className="relative w-full h-full flex flex-col justify-between overflow-hidden text-slate-100"
      style={{ perspective: '1400px' }}
    >
      <SpatialBackdrop accent={prefs.feltTheme} />

      {/* Spatial Table Horizon Glow behind Hero */}
      {activeNav === 'home' && (
        <div
          className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-[52%] w-[min(1180px,90vw)] h-[min(520px,60vh)] rounded-full pointer-events-none z-[1] border border-white/[0.06]"
          style={{
            background:
              'radial-gradient(ellipse at 50% 45%, rgba(34,211,238,0.08) 0%, rgba(15,23,42,0.4) 55%, transparent 80%)',
            boxShadow:
              '0 0 120px rgba(34,211,238,0.09), inset 0 1px 0 rgba(255,255,255,0.08)',
          }}
        />
      )}

      {/* Precision Balanced 3-Zone Apple Header */}
      <header className="relative z-30 h-[66px] px-5 lg:px-8 grid grid-cols-[1fr_auto] md:grid-cols-[1fr_auto_1fr] items-center gap-4 border-b border-white/[0.08] bg-black/35 backdrop-blur-2xl">
        {/* Left: Brand Lockup */}
        <button
          type="button"
          onClick={() => switchNav('home')}
          className="flex items-center gap-3 justify-self-start group cursor-pointer"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-white/15 to-white/[0.03] border border-white/15 flex items-center justify-center shadow-[0_0_20px_rgba(34,211,238,0.2)] group-hover:border-cyan-400/50 transition">
            <Spade size={17} className="text-cyan-300" />
          </div>
          <div className="text-left hidden sm:block">
            <div
              className="text-sm font-bold tracking-[0.18em] text-white leading-tight"
              style={{ fontFamily: "'Space Grotesk', sans-serif" }}
            >
              ROYAL CLUB
            </div>
            <div className="text-[9.5px] font-mono font-medium tracking-[0.22em] text-cyan-300/75 uppercase">
              Spatial Poker
            </div>
          </div>
        </button>

        {/* Center: Segmented Navigation Pill */}
        <nav
          className="hidden md:flex items-center p-1 rounded-full bg-white/[0.045] border border-white/[0.09] backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] justify-self-center"
          aria-label="Primary Navigation"
        >
          {navItems.map((item) => {
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => switchNav(item.id)}
                className={`relative px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                  isActive ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="aaa-nav-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-white/[0.12] border border-white/15 shadow-[0_2px_12px_rgba(34,211,238,0.2)]"
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  {item.icon}
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-cyan-400/20 text-cyan-300">
                      {item.badge}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Right: Single Unified Identity & Control Capsule (Cleanly Aligned) */}
        <div className="relative justify-self-end flex items-center h-10 p-1 pl-1.5 rounded-full bg-white/[0.045] border border-white/[0.11] backdrop-blur-2xl shadow-[0_6px_24px_rgba(0,0,0,0.4)] focus-within:border-cyan-400/55 transition">
          {/* Crest Selector Button */}
          <button
            type="button"
            onClick={() => setShowCrestMenu((v) => !v)}
            title="Select Vector Crest"
            className="hover:scale-105 transition cursor-pointer shrink-0"
          >
            <CyberAvatar avatar={avatar} size="sm" />
          </button>

          {/* Clean Inline Namebar */}
          <div className="flex items-center gap-1.5 pl-2.5 pr-2">
            <input
              type="text"
              className="w-24 sm:w-28 focus:w-36 bg-transparent border-none outline-none text-xs font-semibold text-white placeholder:text-slate-500 transition-[width] duration-200"
              placeholder="Your Alias"
              value={playerName}
              maxLength={20}
              onChange={(e) => setPlayerName(e.target.value)}
              aria-label="Your display name"
            />
            <Pencil size={11} className="text-slate-500 shrink-0 pointer-events-none" />
          </div>

          <div className="w-px h-5 bg-white/10 mx-1 shrink-0" />

          {/* Integrated Hardware Controls */}
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={onToggleMute}
              title={prefs.muted ? 'Unmute Audio' : 'Mute Audio'}
              className="w-8 h-8 rounded-full flex items-center justify-center text-slate-300 hover:bg-white/10 hover:text-white transition cursor-pointer"
            >
              {prefs.muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
              className="w-8 h-8 rounded-full flex items-center justify-center text-slate-300 hover:bg-white/10 hover:text-white transition cursor-pointer"
            >
              {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              title="System & UI Preferences"
              className="h-8 px-2.5 rounded-full flex items-center gap-1.5 text-xs font-semibold bg-cyan-400/15 border border-cyan-400/35 text-cyan-200 hover:bg-cyan-400/25 transition cursor-pointer"
            >
              <Settings size={13} />
              <span className="hidden xl:inline">Settings</span>
            </button>
          </div>

          {/* Vector Crest Popover */}
          <AnimatePresence>
            {showCrestMenu && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.95 }}
                className="absolute top-12 left-0 z-50 grid grid-cols-4 gap-2 p-2.5 rounded-2xl bg-[#0b0f18]/96 backdrop-blur-2xl border border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.85)]"
              >
                {PLAYER_EMBLEMS.map((emb) => (
                  <button
                    key={emb.id}
                    type="button"
                    onClick={() => {
                      setAvatar(emb.id);
                      setShowCrestMenu(false);
                    }}
                    title={emb.label}
                    className={`p-1 rounded-xl transition cursor-pointer ${
                      avatar === emb.id
                        ? 'bg-cyan-400/20 ring-1 ring-cyan-400'
                        : 'hover:bg-white/[0.08]'
                    }`}
                  >
                    <CyberAvatar avatar={emb.id} size="sm" />
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* Directional 3D Card-Flip Tab Transitions */}
      <AnimatePresence mode="wait" custom={navDir}>
        {activeNav === 'home' && (
          <motion.div
            key="home-tab"
            custom={navDir}
            variants={tabFlipVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: 'spring', stiffness: 280, damping: 28 }}
            style={{ transformStyle: 'preserve-3d' }}
            className="relative z-10 flex-1 flex flex-col justify-between min-h-0"
          >
            <main className="flex-1 flex flex-col items-center justify-center gap-4 px-6 text-center">
              {/* Sleek Segmented Variant Switcher */}
              <div
                className="inline-flex flex-wrap items-center justify-center gap-1 p-1 rounded-2xl bg-white/[0.04] border border-white/[0.09] backdrop-blur-2xl shadow-[0_8px_32px_rgba(0,0,0,0.45)]"
                role="tablist"
                aria-label="Choose Poker Variant"
              >
                {VARIANT_ORDER.map((vid) => {
                  const v = POKER_VARIANTS[vid];
                  const isSelected = selectedVariant === vid;
                  return (
                    <button
                      key={vid}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setSelectedVariant(vid)}
                      className={`relative px-4 py-2 rounded-xl flex flex-col items-center transition-colors cursor-pointer ${
                        isSelected ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {isSelected && (
                        <motion.span
                          layoutId="variant-selector-pill"
                          transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                          className="absolute inset-0 rounded-xl bg-gradient-to-b from-white/[0.14] to-white/[0.05] border border-cyan-400/40 shadow-[0_0_20px_rgba(34,211,238,0.16)]"
                        />
                      )}
                      <span className="relative z-10 text-xs font-bold tracking-wide">
                        {v.shortName}
                      </span>
                      <span className="relative z-10 text-[10px] text-slate-400">
                        {v.holeCards} Cards · {v.bettingLabel}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Interactive 3D Pointer-Tilting + Variant-Flipping Card Showcase */}
              <div
                onMouseMove={handleHeroMouseMove}
                onMouseLeave={() => setCardTilt({ rx: 0, ry: 0 })}
                className="flex items-end justify-center gap-6 py-1"
                style={{ perspective: '1100px' }}
              >
                <ChipStack amount={1500} size="md" className="hidden sm:inline-flex" />

                <AnimatePresence mode="wait">
                  <motion.div
                    key={selectedVariant}
                    initial={{ rotateY: 160, opacity: 0, scale: 0.85 }}
                    animate={{
                      rotateY: cardTilt.ry,
                      rotateX: cardTilt.rx,
                      opacity: 1,
                      scale: 1,
                    }}
                    exit={{ rotateY: -160, opacity: 0, scale: 0.85 }}
                    transition={{ type: 'spring', stiffness: 240, damping: 22 }}
                    className={`flex items-center justify-center home-hero-cards--count-${heroCards.length}`}
                    style={{ transformStyle: 'preserve-3d' }}
                  >
                    {heroCards.map((card, idx) => (
                      <div
                        key={`${selectedVariant}-${card.id}`}
                        className={`home-hero-card home-hero-card--idx-${idx}`}
                      >
                        <PlayingCard
                          card={card}
                          size={heroCards.length >= 4 ? 'md' : 'lg'}
                        />
                      </div>
                    ))}
                  </motion.div>
                </AnimatePresence>

                <ChipStack amount={2500} size="md" className="hidden sm:inline-flex" />
              </div>

              {/* Apple-Grade Display Headline */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedVariant}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.18 }}
                  className="flex flex-col items-center gap-2 max-w-2xl"
                >
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10.5px] font-mono font-semibold tracking-[0.2em] uppercase bg-cyan-400/10 border border-cyan-400/25 text-cyan-300">
                    {activeVariantInfo.bettingLabel} · {activeVariantInfo.deckSize}-Card Deck · 6-Max
                  </span>
                  <h1
                    className="text-4xl sm:text-6xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-white via-slate-100 to-slate-400 drop-shadow-[0_8px_28px_rgba(0,0,0,0.65)]"
                    style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                  >
                    {activeVariantInfo.name}
                  </h1>
                  <p className="text-sm text-slate-400 max-w-lg leading-relaxed">
                    {activeVariantInfo.keyRule}
                  </p>
                </motion.div>
              </AnimatePresence>

              {/* Primary CTAs */}
              <div className="flex items-center justify-center gap-3.5 flex-wrap">
                <motion.button
                  whileHover={{ scale: 1.02, y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={handlePlayNow}
                  disabled={!connected}
                  className="btn-shimmer h-12 px-8 rounded-full bg-gradient-to-r from-cyan-400 via-sky-300 to-cyan-300 text-slate-950 font-bold text-sm tracking-wide flex items-center gap-2.5 shadow-[0_0_32px_rgba(34,211,238,0.4),inset_0_1px_0_rgba(255,255,255,0.8)] disabled:opacity-40 cursor-pointer"
                >
                  <Play size={16} fill="currentColor" />
                  <span>LAUNCH {activeVariantInfo.shortName.toUpperCase()}</span>
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.02, y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={() => setShowHostModal(true)}
                  disabled={!connected}
                  className="h-12 px-6 rounded-full bg-white/[0.06] hover:bg-white/[0.11] border border-white/15 hover:border-cyan-400/45 text-white font-semibold text-sm flex items-center gap-2 backdrop-blur-xl transition disabled:opacity-40 cursor-pointer"
                >
                  <PlusCircle size={16} className="text-cyan-300" />
                  <span>Host Private Table</span>
                </motion.button>
              </div>

              {/* Sleek Inline Access Code Capsule */}
              <div className="flex flex-col items-center gap-1.5">
                <form
                  onSubmit={handleJoinSubmit}
                  className="flex items-center gap-2.5 px-3.5 py-2 rounded-full bg-white/[0.04] border border-white/[0.1] backdrop-blur-2xl"
                >
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold tracking-widest text-cyan-300 pl-1">
                    <KeyRound size={13} />
                    <span>CODE</span>
                  </span>

                  <div className="flex items-center gap-1.5">
                    {codeChars.map((ch, idx) => (
                      <input
                        key={idx}
                        ref={(el) => {
                          inputRefs.current[idx] = el;
                        }}
                        type="text"
                        inputMode="text"
                        maxLength={6}
                        className={`w-8 h-9 rounded-lg text-center font-mono text-sm font-bold uppercase bg-black/45 border outline-none transition ${
                          validatedRoom
                            ? 'border-emerald-400 text-emerald-300'
                            : codeError
                            ? 'border-rose-400 text-rose-300'
                            : 'border-white/15 text-cyan-200 focus:border-cyan-400 focus:bg-cyan-400/10'
                        }`}
                        value={ch}
                        onChange={(e) => handleCodeChange(idx, e.target.value)}
                        onKeyDown={(e) => handleCodeKeyDown(idx, e)}
                        aria-label={`Code character ${idx + 1}`}
                      />
                    ))}
                  </div>

                  <button
                    type="submit"
                    disabled={!connected || fullCode.length !== 6 || Boolean(codeError)}
                    className="h-9 px-3.5 rounded-full bg-white/10 hover:bg-cyan-400/20 border border-white/15 hover:border-cyan-400/50 text-xs font-semibold text-white flex items-center gap-1.5 transition disabled:opacity-40 cursor-pointer"
                  >
                    <span>Join</span>
                    <ArrowRight size={13} />
                  </button>
                </form>

                {(validating || codeError || validatedRoom) && (
                  <div className="text-xs">
                    {validating && (
                      <span className="text-slate-400">Verifying room uplink...</span>
                    )}
                    {codeError && (
                      <span className="inline-flex items-center gap-1 text-rose-300 font-medium">
                        <XCircle size={13} /> {codeError}
                      </span>
                    )}
                    {validatedRoom && (
                      <span className="inline-flex items-center gap-1.5 text-emerald-300 font-medium">
                        <CheckCircle2 size={13} /> {validatedRoom.name} · $
                        {validatedRoom.smallBlind}/${validatedRoom.bigBlind} (
                        {validatedRoom.playerCount}/{validatedRoom.maxPlayers} seated)
                      </span>
                    )}
                  </div>
                )}
              </div>
            </main>

            {/* Bottom Apple Bento Dock */}
            <footer className="w-[min(1280px,96vw)] mx-auto pb-5 grid grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                {
                  id: 'tables' as const,
                  icon: <Flame size={17} className="text-cyan-300" />,
                  title: `Live Tables (${rooms.length})`,
                  desc: 'Active salons & 6-max occupancy',
                },
                {
                  id: 'academy' as const,
                  icon: <GraduationCap size={17} className="text-indigo-300" />,
                  title: 'Poker Academy',
                  desc: '13×13 range matrix, warm-up & odds',
                },
                {
                  id: 'career' as const,
                  icon: <Award size={17} className="text-amber-300" />,
                  title: 'Career & VIP Rank',
                  desc: `${vipRank.title} · ${careerStats.handsPlayed} hands`,
                },
                {
                  id: 'vault' as const,
                  icon: <Palette size={17} className="text-emerald-300" />,
                  title: 'Customization Vault',
                  desc: 'Spatial felts, rails & 4-color deck',
                },
              ].map((card) => (
                <motion.button
                  key={card.id}
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.99 }}
                  type="button"
                  onClick={() => switchNav(card.id)}
                  className="group flex items-center gap-3.5 p-3.5 rounded-2xl bg-white/[0.035] hover:bg-white/[0.07] border border-white/[0.08] hover:border-cyan-400/35 backdrop-blur-2xl text-left shadow-[0_10px_30px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.06)] transition cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-xl bg-white/[0.06] border border-white/10 flex items-center justify-center shrink-0 group-hover:border-cyan-400/40 transition">
                    {card.icon}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">
                      {card.title}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate mt-0.5">
                      {card.desc}
                    </div>
                  </div>
                </motion.button>
              ))}
            </footer>
          </motion.div>
        )}

        {activeNav === 'tables' && (
          <motion.main
            key="tables-tab"
            custom={navDir}
            variants={tabFlipVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: 'spring', stiffness: 280, damping: 28 }}
            style={{ transformStyle: 'preserve-3d' }}
            className="relative z-10 flex-1 min-h-0 overflow-y-auto p-6 sm:px-10"
          >
            <LiveTablesTab
              rooms={rooms}
              connected={connected}
              onRefresh={onRefreshRooms}
              onJoinRoom={handleJoinDirect}
              onOpenHostModal={() => setShowHostModal(true)}
            />
          </motion.main>
        )}

        {activeNav === 'academy' && (
          <motion.main
            key="academy-tab"
            custom={navDir}
            variants={tabFlipVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: 'spring', stiffness: 280, damping: 28 }}
            style={{ transformStyle: 'preserve-3d' }}
            className="relative z-10 flex-1 min-h-0 overflow-y-auto p-6 sm:px-10"
          >
            <div className="w-[min(1280px,100%)] mx-auto flex flex-col gap-5">
              <div>
                <span className="text-[11px] font-mono font-bold tracking-[0.2em] text-cyan-300 uppercase">
                  Training &amp; Telemetry
                </span>
                <h2
                  className="text-2xl sm:text-3xl font-bold text-white mt-1"
                  style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                >
                  Poker Academy
                </h2>
              </div>
              <LoungeExplorer
                feltTheme={prefs.feltTheme}
                cardBackTheme={prefs.cardBackTheme}
                onFeltThemeChange={(feltTheme) => onUpdatePrefs({ feltTheme })}
                onCardBackThemeChange={(cardBackTheme) =>
                  onUpdatePrefs({ cardBackTheme })
                }
              />
            </div>
          </motion.main>
        )}

        {activeNav === 'career' && (
          <motion.main
            key="career-tab"
            custom={navDir}
            variants={tabFlipVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: 'spring', stiffness: 280, damping: 28 }}
            style={{ transformStyle: 'preserve-3d' }}
            className="relative z-10 flex-1 min-h-0 overflow-y-auto p-6 sm:px-10"
          >
            <CareerProfileTab
              playerName={resolvedName}
              avatar={avatar}
              stats={careerStats}
              onResetStats={onResetStats}
            />
          </motion.main>
        )}

        {activeNav === 'vault' && (
          <motion.main
            key="vault-tab"
            custom={navDir}
            variants={tabFlipVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: 'spring', stiffness: 280, damping: 28 }}
            style={{ transformStyle: 'preserve-3d' }}
            className="relative z-10 flex-1 min-h-0 overflow-y-auto p-6 sm:px-10"
          >
            <CustomizeVaultTab
              prefs={prefs}
              onChange={onUpdatePrefs}
              onReset={onResetPrefs}
            />
          </motion.main>
        )}
      </AnimatePresence>

      {/* Glassmorphic Host Private Table Modal with Bot Auto-Fill */}
      <AnimatePresence>
        {showHostModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] bg-black/75 backdrop-blur-md flex items-center justify-center p-5"
            onClick={() => setShowHostModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, rotateX: 12 }}
              animate={{ opacity: 1, scale: 1, rotateX: 0 }}
              exit={{ opacity: 0, scale: 0.94, rotateX: -8 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="w-[min(540px,95vw)] max-h-[90vh] overflow-y-auto rounded-3xl p-6 bg-[#0b0f18]/96 border border-white/15 shadow-[0_30px_80px_rgba(0,0,0,0.88)] backdrop-blur-2xl"
            >
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2.5">
                  <Crown size={18} className="text-cyan-300" />
                  <h2
                    className="text-lg font-bold text-white"
                    style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                  >
                    Host Private Table
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowHostModal(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <form className="flex flex-col gap-4" onSubmit={handleCreate}>
                <div>
                  <label className="block text-[11px] font-mono font-semibold tracking-wider text-slate-400 uppercase mb-2">
                    Poker Variant
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {VARIANT_ORDER.map((vid) => {
                      const v = POKER_VARIANTS[vid];
                      return (
                        <button
                          key={vid}
                          type="button"
                          onClick={() => setSelectedVariant(vid)}
                          className={`p-3 rounded-xl text-left border transition cursor-pointer ${
                            selectedVariant === vid
                              ? 'bg-cyan-400/15 border-cyan-400/60 text-white'
                              : 'bg-white/[0.04] border-white/10 text-slate-300 hover:border-white/25'
                          }`}
                        >
                          <div className="text-xs font-bold">{v.name}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {v.holeCards} Cards · {v.bettingLabel}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="table-name-input"
                    className="block text-[11px] font-mono font-semibold tracking-wider text-slate-400 uppercase mb-1.5"
                  >
                    Table Designation
                  </label>
                  <input
                    id="table-name-input"
                    type="text"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.05] border border-white/15 text-sm text-white outline-none focus:border-cyan-400 transition"
                    value={roomName}
                    maxLength={32}
                    onChange={(e) => setRoomName(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono font-semibold tracking-wider text-slate-400 uppercase mb-2">
                    Stakes &amp; Bankroll
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {STAKE_PRESETS.map((p, idx) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => setPresetIdx(idx)}
                        className={`p-3 rounded-xl text-left border transition cursor-pointer ${
                          presetIdx === idx
                            ? 'bg-cyan-400/15 border-cyan-400/60'
                            : 'bg-white/[0.04] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="text-[11px] font-semibold text-slate-400">
                          {p.label}
                        </div>
                        <div className="font-mono text-sm font-bold text-cyan-300 mt-0.5">
                          ${p.sb} / ${p.bb}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Stack ${p.stack.toLocaleString()}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-mono font-semibold tracking-wider text-slate-400 uppercase mb-2">
                    AI Bot Auto-Fill
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {BOT_FILL_OPTIONS.map((opt) => (
                      <button
                        key={opt.count}
                        type="button"
                        onClick={() => setBotCount(opt.count)}
                        className={`py-2 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                          botCount === opt.count
                            ? 'bg-cyan-400/15 border-cyan-400/60 text-cyan-200'
                            : 'bg-white/[0.04] border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[11px] font-mono font-semibold tracking-wider text-slate-400 uppercase mb-1.5">
                    <span>Action Shot Clock</span>
                    <span className="text-cyan-300">{turnTimeoutSec}s</span>
                  </div>
                  <input
                    type="range"
                    className="w-full accent-cyan-400 cursor-pointer"
                    min={15}
                    max={45}
                    step={5}
                    value={turnTimeoutSec}
                    onChange={(e) => setTurnTimeoutSec(Number(e.target.value))}
                  />
                </div>

                <button
                  type="submit"
                  disabled={!connected}
                  className="btn-shimmer mt-1 h-11 rounded-full bg-gradient-to-r from-cyan-400 to-sky-300 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(34,211,238,0.35)] cursor-pointer disabled:opacity-40"
                >
                  <Crown size={15} />
                  <span>Generate Code &amp; Launch Table</span>
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
