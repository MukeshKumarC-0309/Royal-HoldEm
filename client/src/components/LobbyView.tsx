import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Archive,
  ArrowRight,
  Award,
  Bot,
  Calculator,
  CheckCircle2,
  Clock,
  Coins,
  Command,
  Cpu,
  Crown,
  Dices,
  ExternalLink,
  Flame,
  GraduationCap,
  HelpCircle,
  Home,
  KeyRound,
  Maximize2,
  Minimize2,
  Palette,
  Pencil,
  Play,
  PlusCircle,
  RotateCcw,
  Settings,
  ShoppingBag,
  Sliders,
  Spade,
  Star,
  Swords,
  Trophy,
  VolumeX,
  Wifi,
  X,
  XCircle,
} from 'lucide-react';
import {
  POKER_VARIANTS,
  type CreateRoomPayload,
  type PokerVariant,
  type RoomSummary,
} from '@shared/types';
import { socket } from '../socket';
import {
  computeVipRank,
  evaluateDailyMissions,
  type CareerStats,
} from '../types/careerStats';
import type { UserPreferences } from '../types/preferences';
import {
  AVATAR_FRAMES,
  getBannerSpec,
  toProfileMeta,
  type StoredPlayerProfile,
} from '../types/playerProfile';
import { soundEngine } from '../utils/soundEngine';
import { ArcadeTab } from './ArcadeTab';
import { BoardSolverLab } from './BoardSolverLab';
import { CareerProfileTab } from './CareerProfileTab';
import { ClubsRivalsHub } from './ClubsRivalsHub';
import { ClubWarsArena } from './ClubWarsArena';
import { CommandPalette } from './CommandPalette';
import { CustomModeStudio } from './CustomModeStudio';
import { CyberAvatar, PLAYER_EMBLEMS } from './CyberAvatar';
import { CustomizeVaultTab } from './CustomizeVaultTab';
import { MagneticButton, SpotlightBentoCard } from './DynamicUI';
import { HandVaultTab } from './HandVaultTab';
import { LeaderboardTab } from './LeaderboardTab';
import { LiveTablesTab } from './LiveTablesTab';
import { LoungeExplorer } from './LoungeExplorer';
import { ModeCarousel3D } from './ModeCarousel3D';
import { MultiwayEquityLab } from './MultiwayEquityLab';
import { PokerBlitzTrainer } from './PokerBlitzTrainer';
import { PokerTeacherStudio } from './PokerTeacherStudio';
import { ProToolsSuite } from './ProToolsSuite';
import { SeasonPassHub } from './SeasonPassHub';
import { SessionAnalyticsTab } from './SessionAnalyticsTab';
import { SpatialBackdrop } from './SpatialBackdrop';
import { StreetCoachSim } from './StreetCoachSim';
import { TournamentDirectorClock } from './TournamentDirectorClock';
import { TournamentHub } from './TournamentHub';
import { TrophyCabinetSection } from './TrophyCabinetSection';
import { VaultArmoryShop } from './VaultArmoryShop';

type HomeNavTab =
  | 'home'
  | 'tables'
  | 'arcade'
  | 'custom'
  | 'compete'
  | 'academy'
  | 'career'
  | 'vault';
const TAB_ORDER: HomeNavTab[] = [
  'home',
  'tables',
  'arcade',
  'custom',
  'compete',
  'academy',
  'career',
  'vault',
];

interface LobbyViewProps {
  connected: boolean;
  pingMs?: number | null;
  lastRoomCode?: string | null;
  onDismissLastRoom?: () => void;
  rooms: RoomSummary[];
  prefs: UserPreferences;
  profile: StoredPlayerProfile;
  careerStats: CareerStats;
  isFounderUnlimited?: boolean;
  discoveredEggsCount?: number;
  onOpenFounderVault?: () => void;
  onUpdateProfile: (patch: Partial<StoredPlayerProfile>) => void;
  onUpdatePrefs: (patch: Partial<UserPreferences>) => void;
  onResetPrefs: () => void;
  onResetStats: () => void;
  onClaimMission: (missionId: string, rewardXp: number) => void;
  onClaimDailyCheckIn: () => void;
  onArcadeDelta: (delta: number, xpGain: number) => void;
  onArcadeTopUp: () => void;
  onRefreshRooms: () => void;
  onToggleMute: () => void;
  onOpenSettings: () => void;
  onOpenHelp: () => void;
  onOpenBot: () => void;
  onActiveNavChange?: (tab: HomeNavTab) => void;
  externalNavTab?: { tab: HomeNavTab; seq: number } | null;
  initialJoinCode?: string | null;
  onClearInitialJoinCode?: () => void;
  onCreateRoom: (payload: CreateRoomPayload) => void;
  onJoinRoom: (roomId: string, playerName: string, avatar: string) => void;
  onLaunchBlackjack?: (popout?: boolean) => void;
}

const VARIANT_ORDER: PokerVariant[] = [
  'texas_holdem',
  'omaha_plo',
  'short_deck',
  'pineapple',
  'big_o',
  'allin_or_fold',
  'bomb_pot',
  'royal_holdem',
  'courchevel',
  'irish_poker',
  'double_board',
  'three_card_omaha',
];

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

const getTabVariants = (style: UserPreferences['transitionStyle']) => {
  if (style === 'warp') {
    return {
      enter: () => ({ opacity: 0, scale: 1.08, filter: 'blur(10px)' }),
      center: { opacity: 1, scale: 1, filter: 'blur(0px)' },
      exit: () => ({ opacity: 0, scale: 0.92, filter: 'blur(10px)' }),
    };
  }
  if (style === 'iris') {
    return {
      enter: () => ({ opacity: 0, clipPath: 'inset(0% 50% 0% 50%)', scale: 0.98 }),
      center: { opacity: 1, clipPath: 'inset(0% 0% 0% 0%)', scale: 1 },
      exit: () => ({ opacity: 0, clipPath: 'inset(50% 0% 50% 0%)', scale: 0.98 }),
    };
  }
  if (style === 'glide') {
    return {
      enter: (dir: number) => ({ opacity: 0, x: dir * 48, y: 10 }),
      center: { opacity: 1, x: 0, y: 0 },
      exit: (dir: number) => ({ opacity: 0, x: dir * -48, y: -10 }),
    };
  }
  return {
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
};

export const LobbyView: React.FC<LobbyViewProps> = ({
  connected,
  pingMs = null,
  lastRoomCode = null,
  onDismissLastRoom,
  rooms,
  prefs,
  profile,
  careerStats,
  isFounderUnlimited = false,
  discoveredEggsCount = 0,
  onOpenFounderVault,
  onUpdateProfile,
  onUpdatePrefs,
  onResetPrefs,
  onResetStats,
  onClaimMission,
  onClaimDailyCheckIn,
  onArcadeDelta,
  onArcadeTopUp,
  onRefreshRooms,
  onToggleMute,
  onOpenSettings,
  onOpenHelp,
  onOpenBot,
  onActiveNavChange,
  externalNavTab,
  initialJoinCode,
  onClearInitialJoinCode,
  onCreateRoom,
  onJoinRoom,
  onLaunchBlackjack,
}) => {
  const [activeNav, setActiveNav] = useState<HomeNavTab>('home');
  const [academyView, setAcademyView] = useState<'teacher' | 'solver' | 'coach' | 'equity' | 'blitz' | 'pro_tools' | 'tools'>('teacher');
  const [competeView, setCompeteView] = useState<'rankings' | 'pass' | 'tournaments' | 'clock' | 'clubs'>('rankings');
  const [careerView, setCareerView] = useState<'overview' | 'vault_hands' | 'analytics'>('overview');
  const [vaultView, setVaultView] = useState<'studio' | 'armory'>('studio');
  const [navDir, setNavDir] = useState<number>(1);
  const [showCrestMenu, setShowCrestMenu] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const logoTapsRef = useRef<{ count: number; last: number }>({ count: 0, last: 0 });
  const tabFlipVariants = getTabVariants(prefs.transitionStyle);

  const handleBrandClick = () => {
    const now = Date.now();
    if (now - logoTapsRef.current.last > 1800) {
      logoTapsRef.current = { count: 1, last: now };
    } else {
      logoTapsRef.current = { count: logoTapsRef.current.count + 1, last: now };
    }
    if (logoTapsRef.current.count >= 5) {
      logoTapsRef.current.count = 0;
      soundEngine.playEasterEggChime();
      onOpenFounderVault?.();
      return;
    }
    switchNav('home');
  };

  const playerName = profile.name;
  const avatar = profile.avatar;
  const activeBanner = getBannerSpec(profile.banner);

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
  const [commandOpen, setCommandOpen] = useState(false);

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const fullCode = codeChars.join('').toUpperCase();
  const resolvedName = playerName.trim() || 'High Roller';
  const activeVariantInfo = POKER_VARIANTS[selectedVariant];
  const vipRank = computeVipRank(careerStats);
  const claimableMissions = evaluateDailyMissions(careerStats).filter(
    (m) => m.completed && !m.claimed
  ).length;

  // Global Ctrl+K / Cmd+K Quick Command Palette shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        soundEngine.play('click');
        setCommandOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const switchNav = (nextTab: HomeNavTab) => {
    if (nextTab === activeNav) return;
    soundEngine.play('click');
    if (nextTab === 'tables') onRefreshRooms();
    const curIdx = TAB_ORDER.indexOf(activeNav);
    const nextIdx = TAB_ORDER.indexOf(nextTab);
    setNavDir(nextIdx >= curIdx ? 1 : -1);
    setActiveNav(nextTab);
    onActiveNavChange?.(nextTab);
  };

  // Auto-fill 6-box room code gate when arriving via ?join=CODE shareable invite URL
  useEffect(() => {
    if (!initialJoinCode || initialJoinCode.length !== 6) return;
    setCodeChars(initialJoinCode.split(''));
    setActiveNav('home');
    onActiveNavChange?.('home');
    onClearInitialJoinCode?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialJoinCode]);

  // Allow Help Guide's 1-click "Jump Here" links to switch Lobby tabs
  useEffect(() => {
    if (!externalNavTab) return;
    switchNav(externalNavTab.tab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalNavTab?.seq]);

  const toggleFullscreen = () => {
    soundEngine.play('click');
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
    onUpdateProfile({ name: resolvedName, avatar });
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
    soundEngine.play('click');
    handleJoinDirect(activeVariantInfo.houseCode);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    saveProfile();
    const preset = STAKE_PRESETS[presetIdx];
    onCreateRoom({
      playerName: resolvedName,
      avatar,
      profile: toProfileMeta(profile),
      roomName: roomName.trim() || `${resolvedName}'s ${activeVariantInfo.shortName}`,
      variant: selectedVariant,
      smallBlind: preset.sb,
      bigBlind: preset.bb,
      startingChips: preset.stack,
      turnTimeoutSec,
      botCount,
    });
  };

  const navItems: {
    id: HomeNavTab;
    idx: string;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    { id: 'home', idx: '01', label: 'Arena', icon: <Home size={13} /> },
    { id: 'tables', idx: '02', label: 'Tables', icon: <Flame size={13} />, badge: rooms.length },
    { id: 'arcade', idx: '03', label: 'Arcade', icon: <Dices size={13} /> },
    { id: 'custom', idx: '04', label: 'Custom', icon: <Sliders size={13} /> },
    { id: 'compete', idx: '05', label: 'Compete', icon: <Trophy size={13} />, badge: claimableMissions || undefined },
    { id: 'academy', idx: '06', label: 'Academy', icon: <GraduationCap size={13} /> },
    { id: 'career', idx: '07', label: 'Career', icon: <Award size={13} /> },
    { id: 'vault', idx: '08', label: 'Vault', icon: <Palette size={13} /> },
  ];

  return (
    <div
      className="relative w-full h-full flex flex-col justify-between overflow-hidden text-slate-100"
      style={{ perspective: '1400px' }}
    >
      <SpatialBackdrop
        accent={prefs.uiAccent !== 'cyan' ? prefs.uiAccent : prefs.feltTheme}
        showParticles={prefs.showBackdropParticles}
      />

      {/* Precision Balanced 3-Zone Header with Championship Dock Rail */}
      <header className="relative z-30 h-[62px] px-3 xl:px-4 flex items-center justify-between gap-2 border-b border-white/[0.08] bg-black/45 backdrop-blur-2xl">
        {/* Left: Brand Lockup (5× secret tap unlocks Founder Vault Terminal) */}
        <button
          type="button"
          onClick={handleBrandClick}
          className="flex items-center gap-2.5 shrink-0 group cursor-pointer"
        >
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400/20 via-amber-400/10 to-indigo-500/20 border border-cyan-400/40 flex items-center justify-center shadow-[0_0_22px_rgba(34,211,238,0.28)] group-hover:border-amber-300/60 transition">
            <Spade size={16} className="text-cyan-300" />
          </div>
          <div className="text-left hidden xl:block">
            <div
              className="text-xs font-extrabold tracking-[0.18em] bg-gradient-to-r from-white via-cyan-100 to-amber-200 bg-clip-text text-transparent leading-tight"
              style={{ fontFamily: "'Space Grotesk', sans-serif" }}
            >
              APEX ROYALE
            </div>
            <div className="text-[9px] font-mono font-medium tracking-[0.2em] text-cyan-300/75 uppercase">
              Spatial Poker
            </div>
          </div>
        </button>

        {/* Center: Architectural Laser Navigation Rail */}
        <nav className="hidden md:flex cyber-nav-rail shrink-0" aria-label="Primary Navigation">
          {navItems.map((item) => {
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => switchNav(item.id)}
                className={`cyber-nav-tab ${isActive ? 'is-active' : ''}`}
              >
                {isActive && <span className="cyber-nav-glow" />}
                {isActive && (
                  <motion.span
                    layoutId="nav-laser"
                    transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                    className="cyber-nav-laser"
                  />
                )}
                <span className="cyber-nav-index hidden 2xl:inline">{item.idx}</span>
                {item.icon}
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-cyan-400/20 text-cyan-300">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right: Futuristic Animated Holographic Command Capsule */}
        <div className="relative shrink-0 cyber-hud-shell">
          <div
            className="cyber-hud-inner flex items-center h-10 px-1.5 gap-1"
            style={{
              background: activeBanner.gradient,
            }}
          >
            {/* Avatar Crest + Live Status Pulse + Reward Beacon */}
            <button
              type="button"
              onClick={() => {
                soundEngine.play('click');
                setShowCrestMenu((v) => !v);
              }}
              title="Open Quick Identity Card & Emblem Customizer"
              className="relative hover:scale-105 transition cursor-pointer shrink-0"
            >
              <CyberAvatar avatar={avatar} frame={profile.frame} size="xs" />
              <span
                className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border border-[#060912] ${
                  connected
                    ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                    : 'bg-amber-400'
                }`}
              />
            </button>

            {/* Alias + Club Tag */}
            <div className="flex items-center gap-1 pl-0.5 pr-0.5">
              {profile.clubTag && (
                <span
                  className="hidden 2xl:inline font-mono text-[9.5px] font-black tracking-tight shrink-0"
                  style={{ color: activeBanner.accentText }}
                >
                  [{profile.clubTag}]
                </span>
              )}
              <input
                type="text"
                className="w-[66px] xl:w-[76px] focus:w-24 bg-transparent border-none outline-none text-xs font-bold text-white placeholder:text-slate-500 transition-[width] duration-200"
                placeholder="Your Alias"
                value={playerName}
                maxLength={20}
                onChange={(e) => onUpdateProfile({ name: e.target.value })}
                aria-label="Your display name"
              />
              <Pencil size={9} className="text-cyan-300/60 shrink-0 pointer-events-none" />
            </div>

            {/* Live Arcade Bankroll & Exclusive Founder ∞ Pill */}
            <button
              type="button"
              onClick={() => {
                if (isFounderUnlimited) {
                  soundEngine.play('click');
                  onOpenFounderVault?.();
                } else {
                  switchNav('arcade');
                }
              }}
              title={
                isFounderUnlimited
                  ? `∞ Founder Unlimited Vault Active · ${discoveredEggsCount}/10 Secrets Found (Click to open Vault)`
                  : `Arcade Bankroll: $${(careerStats.arcadeBankroll ?? 10000).toLocaleString()} · VIP ${vipRank.title}`
              }
              className={`hidden lg:inline-flex items-center gap-1 h-7 px-2 rounded-lg font-mono text-[10px] font-extrabold tracking-tight transition cursor-pointer shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] ${
                isFounderUnlimited
                  ? 'bg-gradient-to-r from-amber-400/25 via-yellow-300/20 to-cyan-400/20 border border-amber-300/80 text-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.3)] hover:scale-105'
                  : 'bg-black/45 border border-amber-400/35 hover:border-amber-300 text-amber-200'
              }`}
            >
              {isFounderUnlimited ? (
                <Crown size={11} className="text-amber-300 shrink-0" />
              ) : (
                <Coins size={11} className="text-amber-300 shrink-0" />
              )}
              <span>
                {isFounderUnlimited
                  ? '∞ VIP'
                  : (careerStats.arcadeBankroll ?? 10000) >= 1000
                  ? `$${((careerStats.arcadeBankroll ?? 10000) / 1000).toFixed(1)}k`
                  : `$${careerStats.arcadeBankroll ?? 0}`}
              </span>
            </button>

            <div className="w-px h-5 bg-white/15 mx-0.5 shrink-0" />

            {/* Holographic Quick-Action Dock */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  soundEngine.play('click');
                  setCommandOpen(true);
                }}
                title="Quick Command Palette (Ctrl+K)"
                className="cyber-hud-icon-btn h-7 px-1.5 rounded-lg flex items-center gap-1 text-[10px] font-mono font-bold text-cyan-200 bg-cyan-400/10 hover:bg-cyan-400/20 border border-cyan-400/30 cursor-pointer"
              >
                <Command size={11} />
                <span className="hidden 2xl:inline">K</span>
              </button>

              <button
                type="button"
                onClick={onToggleMute}
                title={prefs.muted ? 'Unmute Audio Synth' : 'Audio Synth Live (Click to Mute)'}
                className={`cyber-hud-icon-btn w-7 h-7 rounded-lg flex items-center justify-center border cursor-pointer ${
                  prefs.muted
                    ? 'bg-rose-500/12 border-rose-400/30 text-rose-300'
                    : 'bg-white/[0.06] border-white/12 hover:border-cyan-400/45 text-cyan-200'
                }`}
              >
                {prefs.muted ? (
                  <VolumeX size={13} />
                ) : (
                  <span className="eq-bars" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
                className="cyber-hud-icon-btn w-7 h-7 rounded-lg flex items-center justify-center bg-white/[0.05] border border-white/10 text-slate-200 hover:border-cyan-400/45 hover:text-cyan-200 cursor-pointer"
              >
                {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.play('click');
                  onOpenBot();
                }}
                title="Royal Concierge FAQ & Poker Coach Bot"
                className="cyber-hud-icon-btn w-7 h-7 rounded-lg flex items-center justify-center bg-cyan-400/12 border border-cyan-400/35 text-cyan-300 hover:bg-cyan-400/25 hover:text-cyan-100 cursor-pointer"
              >
                <Bot size={13} />
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.play('click');
                  onOpenHelp();
                }}
                title="Interactive Help Guide & Tour (? or F1)"
                className="cyber-hud-icon-btn w-7 h-7 rounded-lg flex items-center justify-center bg-amber-400/12 border border-amber-400/35 text-amber-300 hover:bg-amber-400/25 hover:text-amber-100 cursor-pointer"
              >
                <HelpCircle size={13} />
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.play('click');
                  onOpenSettings();
                }}
                title="System & UI Preferences"
                className="cyber-settings-trigger group h-7 px-2 flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-white cursor-pointer"
              >
                <Settings
                  size={13}
                  className="text-cyan-200 group-hover:rotate-90 transition-transform duration-300"
                />
                <span className="hidden 2xl:inline">Settings</span>
              </button>
            </div>
          </div>

          <AnimatePresence>
            {showCrestMenu && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.95 }}
                className="absolute top-12 right-0 z-50 w-72 p-3.5 rounded-2xl bg-[#070b14]/96 backdrop-blur-2xl border border-cyan-400/35 shadow-[0_24px_60px_rgba(0,0,0,0.9)] flex flex-col gap-3"
              >
                {/* Live Mini Banner Header */}
                <div
                  className="p-3 rounded-xl border flex items-center gap-3"
                  style={{
                    background: activeBanner.gradient,
                    borderColor: activeBanner.borderColor,
                  }}
                >
                  <CyberAvatar avatar={avatar} frame={profile.frame} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-white truncate">
                      {profile.clubTag ? `[${profile.clubTag}] ` : ''}
                      {resolvedName}
                    </div>
                    <div
                      className="text-[10px] font-mono uppercase tracking-wider truncate"
                      style={{ color: activeBanner.accentText }}
                    >
                      {profile.title} · {profile.archetype}
                    </div>
                  </div>
                </div>

                {/* Quick Frame Ring Picker */}
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[9.5px] font-mono uppercase tracking-widest text-slate-400">
                    Aura Frame
                  </span>
                  <div className="flex items-center gap-1.5">
                    {AVATAR_FRAMES.map((fr) => (
                      <button
                        key={fr.id}
                        type="button"
                        title={fr.name}
                        onClick={() => {
                          soundEngine.play('click');
                          onUpdateProfile({ frame: fr.id });
                        }}
                        className={`w-4 h-4 rounded-full cursor-pointer transition ${
                          profile.frame === fr.id ? 'scale-125 ring-2 ring-white' : 'opacity-70 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: fr.swatch }}
                      />
                    ))}
                  </div>
                </div>

                {/* 16 Quick Emblems */}
                <div className="grid grid-cols-4 gap-1.5">
                  {PLAYER_EMBLEMS.map((emb) => (
                    <button
                      key={emb.id}
                      type="button"
                      onClick={() => {
                        soundEngine.play('click');
                        onUpdateProfile({ avatar: emb.id });
                      }}
                      title={emb.label}
                      className={`p-1 rounded-xl flex justify-center transition cursor-pointer ${
                        avatar === emb.id
                          ? 'bg-cyan-400/20 ring-1 ring-cyan-400'
                          : 'hover:bg-white/[0.08]'
                      }`}
                    >
                      <CyberAvatar avatar={emb.id} size="sm" />
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setShowCrestMenu(false);
                    switchNav('vault');
                  }}
                  className="cyber-btn-ghost cyber-btn-sm w-full justify-center"
                >
                  <Palette size={12} className="text-cyan-300" />
                  <span>Full Identity &amp; POV Studio</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* Compact Mobile Hardware Nav Rail */}
      <nav className="md:hidden relative z-20 px-3 py-2 flex items-center gap-1.5 overflow-x-auto bg-black/55 border-b border-white/[0.08]" aria-label="Mobile Navigation">
        {navItems.map((item) => {
          const isActive = activeNav === item.id;
          return (
            <button
              key={`mob-${item.id}`}
              type="button"
              onClick={() => switchNav(item.id)}
              className={`cyber-nav-tab shrink-0 ${isActive ? 'is-active' : ''}`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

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
            <main className="flex-1 flex flex-col items-center justify-evenly gap-2 px-4 py-1 text-center min-h-0 overflow-hidden">
              {/* Futuristic Arena Telemetry Ribbon */}
              <div className="flex items-center justify-center gap-2.5 flex-wrap">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.04] border border-white/10 text-[10px] font-mono uppercase tracking-[0.2em] text-slate-300">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      connected
                        ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                        : 'bg-amber-400 animate-pulse'
                    }`}
                  />
                  {connected ? `${rooms.length} Live Salons · 12 Variants` : 'Connecting Uplink...'}
                  {pingMs !== null && (
                    <span className="inline-flex items-center gap-0.5 text-emerald-300 ml-1">
                      <Wifi size={9} />
                      {pingMs}ms
                    </span>
                  )}
                </span>

                {lastRoomCode && rooms.some((r) => r.roomId === lastRoomCode) && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-400/15 border border-amber-400/50 text-[10px] font-mono text-amber-200">
                    <button
                      type="button"
                      onClick={() => handleJoinDirect(lastRoomCode)}
                      className="inline-flex items-center gap-1 font-bold hover:text-white cursor-pointer"
                    >
                      <RotateCcw size={10} />
                      <span>Rejoin {prefs.streamPrivacyMode ? '••••••' : lastRoomCode}</span>
                    </button>
                    {onDismissLastRoom && (
                      <button
                        type="button"
                        onClick={onDismissLastRoom}
                        aria-label="Dismiss reconnect prompt"
                        className="text-amber-300/70 hover:text-white cursor-pointer"
                      >
                        <X size={10} />
                      </button>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.play('click');
                    setCommandOpen(true);
                  }}
                  className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-cyan-400/10 hover:bg-cyan-400/20 border border-cyan-400/25 text-[10px] font-mono text-cyan-200 transition cursor-pointer"
                >
                  <Command size={10} />
                  <span>Press Ctrl+K to Quick Jump</span>
                </button>
              </div>

              {/* 3D Cylindrical Coverflow Showcase (Replaces Flat 8-Square Grid) */}
              <ModeCarousel3D
                selectedVariant={selectedVariant}
                onSelectVariant={setSelectedVariant}
                onLaunchActive={handlePlayNow}
              />

              {/* Unified Horizontal Action + Access Code Dock */}
              <div className="flex flex-col items-center gap-1.5">
                <div className="flex items-center justify-center gap-3 flex-wrap">
                  <MagneticButton>
                    <div className="cyber-btn-wrap">
                      <button
                        type="button"
                        onClick={handlePlayNow}
                        disabled={!connected}
                        className="cyber-btn-primary"
                      >
                        <Play size={15} fill="currentColor" />
                        <span>Launch {activeVariantInfo.shortName}</span>
                      </button>
                    </div>
                  </MagneticButton>

                  <MagneticButton strength={0.18}>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.play('click');
                        setShowHostModal(true);
                      }}
                      disabled={!connected}
                      className="cyber-btn-ghost"
                    >
                      <PlusCircle size={15} className="text-cyan-300" />
                      <span>Host / Custom</span>
                    </button>
                  </MagneticButton>

                  {onLaunchBlackjack && (
                    <div className="inline-flex items-center rounded-xl overflow-hidden border border-amber-300/65 bg-gradient-to-r from-emerald-500/20 via-amber-400/18 to-cyan-400/20 shadow-[0_0_24px_rgba(251,191,36,0.25)] hover:shadow-[0_0_32px_rgba(251,191,36,0.45)] transition">
                      <button
                        type="button"
                        onClick={() => onLaunchBlackjack(false)}
                        className="h-[42px] px-3.5 flex items-center gap-1.5 text-xs font-black tracking-wide text-amber-100 hover:bg-amber-400/15 cursor-pointer transition"
                        title="Enter standalone APEX // BLACKJACK 21 Suite via Hyper-Portal"
                      >
                        <Crown size={14} className="text-amber-300" />
                        <span>Blackjack 21</span>
                        <span className="px-1.5 py-0.5 rounded bg-emerald-400/25 border border-emerald-300/50 font-mono text-[9px] text-emerald-200">
                          300+
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onLaunchBlackjack(true)}
                        className="h-[42px] px-2.5 border-l border-amber-300/35 text-amber-200 hover:bg-amber-400/20 cursor-pointer transition flex items-center justify-center"
                        title="Pop out APEX // BLACKJACK 21 into a separate synced browser window"
                        aria-label="Open Blackjack 21 in separate window"
                      >
                        <ExternalLink size={13} />
                      </button>
                    </div>
                  )}

                  <form
                    onSubmit={handleJoinSubmit}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/[0.045] border border-white/[0.11] backdrop-blur-2xl"
                  >
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold tracking-widest text-cyan-300">
                      <KeyRound size={12} />
                      <span>CODE</span>
                    </span>

                    <div className="flex items-center gap-1">
                      {codeChars.map((ch, idx) => (
                        <input
                          key={idx}
                          ref={(el) => {
                            inputRefs.current[idx] = el;
                          }}
                          type="text"
                          inputMode="text"
                          maxLength={6}
                          className={`w-7 h-8 rounded-md text-center font-mono text-xs font-bold uppercase bg-black/50 border outline-none transition ${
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
                      className="cyber-btn-ghost cyber-btn-sm disabled:opacity-40"
                    >
                      <span>Join</span>
                      <ArrowRight size={13} />
                    </button>
                  </form>
                </div>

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

            {/* Bottom Interactive Spotlight Bento Dock */}
            <footer className="w-[min(1280px,96vw)] mx-auto pb-3 pt-1 grid grid-cols-2 lg:grid-cols-5 gap-2.5 shrink-0">
              {onLaunchBlackjack && (
                <SpotlightBentoCard
                  onClick={() => onLaunchBlackjack(false)}
                  className="cyber-dock-card cursor-pointer !border-amber-300/50 bg-gradient-to-br from-emerald-500/14 via-amber-400/10 to-cyan-500/12"
                >
                  <div className="flex items-center gap-3 p-3 text-left">
                    <div className="w-10 h-10 rounded-lg bg-amber-400/15 border border-amber-300/50 flex items-center justify-center shrink-0">
                      <Crown size={17} className="text-amber-300" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-amber-200 truncate">
                        Blackjack 21 Portal
                      </div>
                      <div className="text-[11px] text-emerald-200/85 truncate mt-0.5">
                        14 Variants · 12 Side Bets · 300+
                      </div>
                    </div>
                  </div>
                </SpotlightBentoCard>
              )}
              {[
                {
                  id: 'tables' as const,
                  icon: <Flame size={17} className="text-cyan-300" />,
                  title: `Live Tables (${rooms.length})`,
                  desc: 'All 12 variants · 6-max occupancy',
                },
                {
                  id: 'arcade' as const,
                  icon: <Dices size={17} className="text-emerald-300" />,
                  title: 'Poker Arcade (15 Games)',
                  desc: prefs.streamPrivacyMode
                    ? '15 mini-games · Bankroll •••••'
                    : `15 mini-games · Bankroll $${(careerStats.arcadeBankroll ?? 10000).toLocaleString()}`,
                },
                {
                  id: 'custom' as const,
                  icon: <Sliders size={17} className="text-indigo-300" />,
                  title: 'Custom Mode Studio',
                  desc: 'Double Board, Squid, 7-2 & Straddle',
                },
                {
                  id: 'compete' as const,
                  icon: <Trophy size={17} className="text-amber-300" />,
                  title: claimableMissions > 0 ? `Compete (${claimableMissions} Ready)` : `${vipRank.title}`,
                  desc: 'Season Pass, Club Wars & MTT Clock',
                },
              ].map((card) => (
                <SpotlightBentoCard
                  key={card.id}
                  onClick={() => switchNav(card.id)}
                  className="cyber-dock-card cursor-pointer"
                >
                  <div className="flex items-center gap-3 p-3 text-left">
                    <div className="w-10 h-10 rounded-lg bg-white/[0.06] border border-white/10 flex items-center justify-center shrink-0 group-hover:border-cyan-400/45 transition">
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
                  </div>
                </SpotlightBentoCard>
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

        {activeNav === 'arcade' && (
          <motion.main
            key="arcade-tab"
            custom={navDir}
            variants={tabFlipVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: 'spring', stiffness: 280, damping: 28 }}
            style={{ transformStyle: 'preserve-3d' }}
            className="relative z-10 flex-1 min-h-0 overflow-y-auto p-6 sm:px-10"
          >
            <ArcadeTab
              bankroll={careerStats.arcadeBankroll ?? 10000}
              connected={connected}
              isFounderUnlimited={isFounderUnlimited}
              onBalanceDelta={onArcadeDelta}
              onTopUp={onArcadeTopUp}
            />
          </motion.main>
        )}

        {activeNav === 'custom' && (
          <motion.main
            key="custom-tab"
            custom={navDir}
            variants={tabFlipVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: 'spring', stiffness: 280, damping: 28 }}
            style={{ transformStyle: 'preserve-3d' }}
            className="relative z-10 flex-1 min-h-0 overflow-y-auto p-6 sm:px-10"
          >
            <CustomModeStudio
              connected={connected}
              playerName={resolvedName}
              avatar={avatar}
              onCreateRoom={(payload) => {
                saveProfile();
                onCreateRoom(payload);
              }}
            />
          </motion.main>
        )}

        {activeNav === 'compete' && (
          <motion.main
            key="compete-tab"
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
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex flex-wrap items-center p-1 rounded-xl bg-black/50 border border-white/12 gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      setCompeteView('rankings');
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      competeView === 'rankings'
                        ? 'bg-cyan-400/20 border border-cyan-400/50 text-cyan-200'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Rankings &amp; Missions
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      setCompeteView('pass');
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5 ${
                      competeView === 'pass'
                        ? 'bg-amber-400/20 border border-amber-400/50 text-amber-200'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Star size={12} />
                    <span>Season Pass</span>
                    <span className="px-1 py-0.2 rounded bg-amber-400/25 text-[8.5px] font-mono text-amber-200">
                      NEW
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      setCompeteView('tournaments');
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5 ${
                      competeView === 'tournaments'
                        ? 'bg-amber-400/20 border border-amber-400/50 text-amber-200'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Trophy size={13} />
                    <span>8-Player Cups</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      setCompeteView('clock');
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5 ${
                      competeView === 'clock'
                        ? 'bg-cyan-400/20 border border-cyan-400/50 text-cyan-200'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Clock size={12} />
                    <span>MTT Blind Clock</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      setCompeteView('clubs');
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5 ${
                      competeView === 'clubs'
                        ? 'bg-emerald-400/20 border border-emerald-400/50 text-emerald-200'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <span>Clubs &amp; Rivals</span>
                  </button>
                </div>
              </div>

              {competeView === 'rankings' ? (
                <LeaderboardTab
                  playerName={resolvedName}
                  avatar={avatar}
                  stats={careerStats}
                  onClaimMission={onClaimMission}
                />
              ) : competeView === 'pass' ? (
                <SeasonPassHub
                  stats={careerStats}
                  arcadeBankroll={careerStats.arcadeBankroll ?? 10000}
                  onClaimReward={onArcadeDelta}
                  onUnlockProfileTitle={onUpdateProfile}
                />
              ) : competeView === 'tournaments' ? (
                <TournamentHub
                  playerName={resolvedName}
                  avatar={avatar}
                  arcadeBankroll={careerStats.arcadeBankroll ?? 10000}
                  connected={connected}
                  onBalanceDelta={onArcadeDelta}
                  onLaunchLiveTable={(payload) => {
                    saveProfile();
                    onCreateRoom(payload);
                  }}
                />
              ) : competeView === 'clock' ? (
                <TournamentDirectorClock />
              ) : (
                <div className="flex flex-col gap-5">
                  <ClubWarsArena
                    currentClubTag={profile.clubTag}
                    onSelectClubTag={(clubTag) => onUpdateProfile({ clubTag })}
                    onReward={(chips, xp) => onArcadeDelta(chips, xp)}
                  />
                  <ClubsRivalsHub
                    currentClubTag={profile.clubTag}
                    onSelectClubTag={(clubTag) => onUpdateProfile({ clubTag })}
                  />
                </div>
              )}
            </div>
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
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <span className="text-[11px] font-mono font-bold tracking-[0.2em] text-cyan-300 uppercase">
                    3-Mode Poker Teacher &amp; GTO Telemetry
                  </span>
                  <h2
                    className="text-2xl sm:text-3xl font-bold text-white mt-1"
                    style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                  >
                    Poker Academy
                  </h2>
                </div>

                <div className="inline-flex flex-wrap items-center p-1 rounded-xl bg-black/50 border border-white/12 gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      setAcademyView('teacher');
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      academyView === 'teacher'
                        ? 'bg-cyan-400/20 border border-cyan-400/50 text-cyan-200'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    3-Mode Teacher
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      setAcademyView('solver');
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5 ${
                      academyView === 'solver'
                        ? 'bg-indigo-400/20 border border-indigo-400/50 text-indigo-200'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Cpu size={12} />
                    <span>Post-Flop Solver</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      setAcademyView('coach');
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5 ${
                      academyView === 'coach'
                        ? 'bg-fuchsia-400/20 border border-fuchsia-400/50 text-fuchsia-200'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Swords size={12} />
                    <span>Playthrough Coach</span>
                    <span className="px-1 py-0.2 rounded bg-fuchsia-400/25 text-[8.5px] font-mono text-fuchsia-200">
                      NEW
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      setAcademyView('equity');
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5 ${
                      academyView === 'equity'
                        ? 'bg-cyan-400/20 border border-cyan-400/50 text-cyan-200'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Calculator size={12} />
                    <span>4P Equity Lab</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      setAcademyView('blitz');
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5 ${
                      academyView === 'blitz'
                        ? 'bg-amber-400/20 border border-amber-400/50 text-amber-200'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <span>Speed Blitz</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      setAcademyView('pro_tools');
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5 ${
                      academyView === 'pro_tools'
                        ? 'bg-emerald-400/20 border border-emerald-400/50 text-emerald-200'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <span>Push/Fold &amp; ICM</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      setAcademyView('tools');
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      academyView === 'tools'
                        ? 'bg-cyan-400/20 border border-cyan-400/50 text-cyan-200'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    13×13 Matrix
                  </button>
                </div>
              </div>

              {academyView === 'teacher' ? (
                <PokerTeacherStudio
                  onPracticeLive={() => handleJoinDirect(POKER_VARIANTS.texas_holdem.houseCode)}
                />
              ) : academyView === 'solver' ? (
                <BoardSolverLab />
              ) : academyView === 'coach' ? (
                <StreetCoachSim onAwardXp={(xp) => onArcadeDelta(0, xp)} />
              ) : academyView === 'equity' ? (
                <MultiwayEquityLab />
              ) : academyView === 'blitz' ? (
                <PokerBlitzTrainer onAwardXp={(xp) => onArcadeDelta(0, xp)} />
              ) : academyView === 'pro_tools' ? (
                <ProToolsSuite />
              ) : (
                <LoungeExplorer
                  feltTheme={prefs.feltTheme}
                  cardBackTheme={prefs.cardBackTheme}
                  onFeltThemeChange={(feltTheme) => onUpdatePrefs({ feltTheme })}
                  onCardBackThemeChange={(cardBackTheme) =>
                    onUpdatePrefs({ cardBackTheme })
                  }
                />
              )}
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
            <div className="w-[min(1280px,100%)] mx-auto flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center p-1 rounded-xl bg-black/50 border border-white/12 gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      setCareerView('overview');
                    }}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      careerView === 'overview'
                        ? 'bg-cyan-400/20 border border-cyan-400/50 text-cyan-200'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Overview &amp; Vault Chests
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      setCareerView('vault_hands');
                    }}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5 ${
                      careerView === 'vault_hands'
                        ? 'bg-amber-400/20 border border-amber-400/50 text-amber-200'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Archive size={12} />
                    <span>Hand Vault</span>
                    <span className="px-1.5 py-0.2 rounded bg-amber-400/25 text-[8.5px] font-mono text-amber-200">
                      NEW
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      setCareerView('analytics');
                    }}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5 ${
                      careerView === 'analytics'
                        ? 'bg-emerald-400/20 border border-emerald-400/50 text-emerald-200'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <span>Pro Analytics &amp; Leak Finder</span>
                  </button>
                </div>
              </div>

              {careerView === 'overview' ? (
                <div className="flex flex-col gap-5">
                  <TrophyCabinetSection stats={careerStats} />
                  <CareerProfileTab
                    playerName={resolvedName}
                    avatar={avatar}
                    profile={profile}
                    stats={careerStats}
                    onClaimDailyCheckIn={onClaimDailyCheckIn}
                    onClaimVaultChest={(chips, xp) => onArcadeDelta(chips, xp)}
                    onResetStats={onResetStats}
                  />
                </div>
              ) : careerView === 'vault_hands' ? (
                <HandVaultTab />
              ) : (
                <SessionAnalyticsTab stats={careerStats} />
              )}
            </div>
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
            <div className="w-[min(1280px,100%)] mx-auto flex flex-col gap-5">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="inline-flex items-center p-1 rounded-xl bg-black/50 border border-white/12 gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      setVaultView('studio');
                    }}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      vaultView === 'studio'
                        ? 'bg-cyan-400/20 border border-cyan-400/50 text-cyan-200'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Identity &amp; POV Studio
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      setVaultView('armory');
                    }}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5 ${
                      vaultView === 'armory'
                        ? 'bg-amber-400/20 border border-amber-400/50 text-amber-200'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <ShoppingBag size={12} />
                    <span>VIP Armory Shop</span>
                    <span className="px-1.5 py-0.2 rounded bg-amber-400/25 text-[8.5px] font-mono text-amber-200">
                      NEW
                    </span>
                  </button>
                </div>
              </div>

              {vaultView === 'studio' ? (
                <CustomizeVaultTab
                  prefs={prefs}
                  profile={profile}
                  vipTitle={vipRank.title}
                  onChangeProfile={onUpdateProfile}
                  onChange={onUpdatePrefs}
                  onReset={onResetPrefs}
                />
              ) : (
                <VaultArmoryShop
                  arcadeBankroll={careerStats.arcadeBankroll ?? 10000}
                  isFounderUnlimited={isFounderUnlimited}
                  profile={profile}
                  prefs={prefs}
                  onSpendChips={onArcadeDelta}
                  onEquipProfile={onUpdateProfile}
                  onEquipPrefs={onUpdatePrefs}
                />
              )}
            </div>
          </motion.main>
        )}
      </AnimatePresence>

      {/* Glassmorphic Host Private Table Modal */}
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
              className="w-[min(540px,95vw)] max-h-[90vh] overflow-y-auto rounded-2xl p-6 bg-[#0b0f18]/96 border border-white/15 shadow-[0_30px_80px_rgba(0,0,0,0.88)] backdrop-blur-2xl"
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

                <div className="cyber-btn-wrap w-full mt-1">
                  <button
                    type="submit"
                    disabled={!connected}
                    className="cyber-btn-primary w-full"
                  >
                    <Crown size={15} />
                    <span>Generate Code &amp; Launch Table</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Universal Ctrl+K / Cmd+K Quick Command Palette */}
      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        muted={prefs.muted}
        onNavigate={switchNav}
        onLaunchVariant={(vid) => {
          setSelectedVariant(vid);
          handleJoinDirect(POKER_VARIANTS[vid].houseCode);
        }}
        onOpenHostModal={() => setShowHostModal(true)}
        onOpenSettings={onOpenSettings}
        onOpenHelp={onOpenHelp}
        onOpenBot={onOpenBot}
        onToggleMute={onToggleMute}
        onSelectFelt={(feltTheme) => onUpdatePrefs({ feltTheme })}
      />
    </div>
  );
};
