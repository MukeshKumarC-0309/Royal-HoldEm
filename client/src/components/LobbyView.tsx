import React, { useEffect, useRef, useState } from 'react';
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
  Play,
  PlusCircle,
  Settings,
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
import { CustomizeVaultTab } from './CustomizeVaultTab';
import { LiveTablesTab } from './LiveTablesTab';
import { LoungeExplorer } from './LoungeExplorer';
import { PlayingCard } from './PlayingCard';

type HomeNavTab = 'home' | 'tables' | 'academy' | 'career' | 'vault';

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
  const [playerName, setPlayerName] = useState(
    () => localStorage.getItem('royal_holdem_name') || ''
  );
  const [avatar, setAvatar] = useState(
    () => localStorage.getItem('royal_holdem_avatar') || '🎩'
  );
  const [showCrestMenu, setShowCrestMenu] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [codeChars, setCodeChars] = useState<string[]>(['', '', '', '', '', '']);
  const [validatedRoom, setValidatedRoom] = useState<RoomSummary | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [validating, setValidating] = useState(false);

  const [selectedVariant, setSelectedVariant] = useState<PokerVariant>('texas_holdem');
  const [roomName, setRoomName] = useState('Private Monte Carlo Table');
  const [presetIdx, setPresetIdx] = useState(1);
  const [turnTimeoutSec, setTurnTimeoutSec] = useState(25);
  const [showHostModal, setShowHostModal] = useState(false);

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const fullCode = codeChars.join('').toUpperCase();
  const resolvedName = playerName.trim() || 'High Roller';
  const activeVariantInfo = POKER_VARIANTS[selectedVariant];
  const heroCards = VARIANT_HERO_CARDS[selectedVariant];
  const vipRank = computeVipRank(careerStats);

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
    });
  };

  return (
    <div className={`poker-home-shell theme-felt--${prefs.feltTheme}`}>
      {/* Atmospheric Lighting, Ambient Gold Particles & Backlit Felt Backdrop */}
      <div className="room-spotlight" />
      <div className="ambient-particles" aria-hidden="true">
        <span className="gold-mote mote--1" />
        <span className="gold-mote mote--2" />
        <span className="gold-mote mote--3" />
        <span className="gold-mote mote--4" />
        <span className="gold-mote mote--5" />
        <span className="gold-mote mote--6" />
      </div>
      {activeNav === 'home' && <div className="home-felt-backdrop" />}
      <div className="room-vignette" />

      {/* AAA Persistent Top Navigation Bar */}
      <header className="home-topbar home-topbar--aaa">
        <button
          type="button"
          className="lobby-brand brand-click-btn"
          onClick={() => setActiveNav('home')}
        >
          <div className="lobby-logo-badge lobby-logo-badge--sm">
            <Crown size={20} />
          </div>
          <div style={{ textAlign: 'left' }}>
            <span className="home-brand-title">ROYAL CLUB</span>
            <span className="home-brand-sub">MONTE CARLO SALON</span>
          </div>
        </button>

        {/* Primary 5-Tab Navigation Dock */}
        <nav className="aaa-primary-nav" aria-label="Primary Navigation">
          <button
            type="button"
            className={`aaa-nav-tab ${activeNav === 'home' ? 'is-active' : ''}`}
            onClick={() => setActiveNav('home')}
          >
            <Home size={15} />
            <span>Home</span>
          </button>

          <button
            type="button"
            className={`aaa-nav-tab ${activeNav === 'tables' ? 'is-active' : ''}`}
            onClick={() => {
              onRefreshRooms();
              setActiveNav('tables');
            }}
          >
            <Flame size={15} />
            <span>Live Tables</span>
            <span className="nav-count-badge">{rooms.length}</span>
          </button>

          <button
            type="button"
            className={`aaa-nav-tab ${activeNav === 'academy' ? 'is-active' : ''}`}
            onClick={() => setActiveNav('academy')}
          >
            <GraduationCap size={15} />
            <span>Academy</span>
          </button>

          <button
            type="button"
            className={`aaa-nav-tab ${activeNav === 'career' ? 'is-active' : ''}`}
            onClick={() => setActiveNav('career')}
          >
            <Award size={15} />
            <span>Career</span>
          </button>

          <button
            type="button"
            className={`aaa-nav-tab ${activeNav === 'vault' ? 'is-active' : ''}`}
            onClick={() => setActiveNav('vault')}
          >
            <Palette size={15} />
            <span>Vault</span>
          </button>
        </nav>

        {/* Top-Right Profile & Utility Cluster */}
        <div className="home-topbar-right">
          <div className="home-profile-pill">
            <button
              type="button"
              className="home-crest-trigger"
              onClick={() => setShowCrestMenu((v) => !v)}
              title="Change your table crest"
            >
              {avatar}
            </button>
            <input
              type="text"
              className="home-name-input"
              placeholder="Enter Username"
              value={playerName}
              maxLength={20}
              onChange={(e) => setPlayerName(e.target.value)}
              aria-label="Your display name"
            />

            {showCrestMenu && (
              <div className="crest-dropdown">
                {AVATARS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    className={`mini-avatar-btn ${avatar === em ? 'is-selected' : ''}`}
                    onClick={() => {
                      setAvatar(em);
                      setShowCrestMenu(false);
                    }}
                  >
                    {em}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="utility-icon-group">
            <button
              type="button"
              className="utility-icon-btn"
              onClick={onToggleMute}
              title={prefs.muted ? 'Unmute Casino Sounds' : 'Mute Casino Sounds'}
            >
              {prefs.muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>

            <button
              type="button"
              className="utility-icon-btn"
              onClick={toggleFullscreen}
              title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
            >
              {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>

            <button
              type="button"
              className="utility-icon-btn utility-icon-btn--accent"
              onClick={onOpenSettings}
              title="Table & UI Settings"
            >
              <Settings size={16} />
              <span>Settings</span>
            </button>
          </div>
        </div>
      </header>

      {/* =================================================================
          TAB 1: HOME (CLEAN NON-SCROLLING ICONIC POKER LANDING)
          ================================================================= */}
      {activeNav === 'home' && (
        <>
          <main className="home-hero-stage">
            {/* 4 Poker Variant Selector Pills */}
            <div
              className="variant-selector-bar"
              role="tablist"
              aria-label="Choose Poker Variant"
            >
              {VARIANT_ORDER.map((vid) => {
                const v = POKER_VARIANTS[vid];
                return (
                  <button
                    key={vid}
                    type="button"
                    role="tab"
                    aria-selected={selectedVariant === vid}
                    className={`variant-tab-pill ${selectedVariant === vid ? 'is-active' : ''}`}
                    onClick={() => setSelectedVariant(vid)}
                  >
                    <span className="variant-tab-name">{v.shortName}</span>
                    <span className="variant-tab-meta">
                      {v.holeCards} Cards • {v.bettingLabel}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="home-hero-visual">
              <ChipStack
                amount={1500}
                size="md"
                className="home-hero-chips home-hero-chips--left"
              />
              <div className={`home-hero-cards home-hero-cards--count-${heroCards.length}`}>
                {heroCards.map((card, idx) => (
                  <div
                    key={`${selectedVariant}-${card.id}`}
                    className={`home-hero-card home-hero-card--idx-${idx}`}
                  >
                    <PlayingCard card={card} size={heroCards.length >= 4 ? 'md' : 'lg'} />
                  </div>
                ))}
              </div>
              <ChipStack
                amount={2500}
                size="md"
                className="home-hero-chips home-hero-chips--right"
              />
            </div>

            <div className="home-hero-copy">
              <span className="home-eyebrow">
                {activeVariantInfo.bettingLabel.toUpperCase()} • {activeVariantInfo.deckSize}-CARD DECK • UP TO 6 PLAYERS
              </span>
              <h1 className="home-main-headline">
                {activeVariantInfo.name.toUpperCase()}
              </h1>
              <p className="home-sub-headline">{activeVariantInfo.keyRule}</p>
            </div>

            <div className="home-primary-actions">
              <button
                type="button"
                className="btn-casino btn-casino--gold btn-shimmer home-play-btn"
                onClick={handlePlayNow}
                disabled={!connected}
              >
                <Play size={18} fill="currentColor" />
                <span>PLAY {activeVariantInfo.shortName.toUpperCase()}</span>
              </button>

              <button
                type="button"
                className="btn-casino home-host-btn"
                onClick={() => setShowHostModal(true)}
                disabled={!connected}
              >
                <PlusCircle size={17} />
                <span>HOST PRIVATE TABLE</span>
              </button>
            </div>

            <div className="home-code-panel">
              <form className="home-code-form" onSubmit={handleJoinSubmit}>
                <span className="home-code-label">
                  <KeyRound size={14} className="gold-icon" />
                  <span>JOIN WITH CODE</span>
                </span>

                <div className="otp-code-grid otp-code-grid--compact">
                  {codeChars.map((ch, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        inputRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="text"
                      maxLength={6}
                      className={`otp-box otp-box--compact ${
                        validatedRoom ? 'is-valid' : ''
                      } ${codeError ? 'is-invalid' : ''}`}
                      value={ch}
                      onChange={(e) => handleCodeChange(idx, e.target.value)}
                      onKeyDown={(e) => handleCodeKeyDown(idx, e)}
                      aria-label={`Code character ${idx + 1}`}
                    />
                  ))}
                </div>

                <button
                  type="submit"
                  className="btn-casino btn-casino--gold btn-sm"
                  disabled={!connected || fullCode.length !== 6 || Boolean(codeError)}
                >
                  <span>Join</span>
                  <ArrowRight size={14} />
                </button>
              </form>

              {(validating || codeError || validatedRoom) && (
                <div className="home-code-feedback">
                  {validating && (
                    <span className="feedback-muted">Verifying access code...</span>
                  )}
                  {codeError && (
                    <span className="feedback-error">
                      <XCircle size={13} /> {codeError}
                    </span>
                  )}
                  {validatedRoom && (
                    <span className="feedback-valid">
                      <CheckCircle2 size={13} /> {validatedRoom.name} • $
                      {validatedRoom.smallBlind}/${validatedRoom.bigBlind} (
                      {validatedRoom.playerCount}/{validatedRoom.maxPlayers} seated)
                    </span>
                  )}
                </div>
              )}
            </div>
          </main>

          {/* Bottom 4-Card Quick Tab Switcher Dock */}
          <footer className="home-feature-dock">
            <button
              type="button"
              className="feature-dock-card"
              onClick={() => {
                onRefreshRooms();
                setActiveNav('tables');
              }}
            >
              <div className="feature-dock-icon">
                <Flame size={18} />
              </div>
              <div className="feature-dock-text">
                <span className="feature-dock-title">
                  Live Tables ({rooms.length})
                </span>
                <span className="feature-dock-desc">
                  Browse active salons &amp; open seats
                </span>
              </div>
            </button>

            <button
              type="button"
              className="feature-dock-card"
              onClick={() => setActiveNav('academy')}
            >
              <div className="feature-dock-icon">
                <GraduationCap size={18} />
              </div>
              <div className="feature-dock-text">
                <span className="feature-dock-title">Poker Academy</span>
                <span className="feature-dock-desc">
                  Warm-up table, hand rankings &amp; odds
                </span>
              </div>
            </button>

            <button
              type="button"
              className="feature-dock-card"
              onClick={() => setActiveNav('career')}
            >
              <div className="feature-dock-icon">
                <Award size={18} />
              </div>
              <div className="feature-dock-text">
                <span className="feature-dock-title">Career &amp; VIP</span>
                <span className="feature-dock-desc">
                  {vipRank.title} • {careerStats.handsPlayed} hands
                </span>
              </div>
            </button>

            <button
              type="button"
              className="feature-dock-card"
              onClick={() => setActiveNav('vault')}
            >
              <div className="feature-dock-icon">
                <Palette size={18} />
              </div>
              <div className="feature-dock-text">
                <span className="feature-dock-title">Customization Vault</span>
                <span className="feature-dock-desc">
                  Felt themes, rail finishes &amp; 4-color deck
                </span>
              </div>
            </button>
          </footer>
        </>
      )}

      {/* =================================================================
          TAB 2: LIVE TABLES BROWSER
          ================================================================= */}
      {activeNav === 'tables' && (
        <main className="aaa-tab-viewport">
          <LiveTablesTab
            rooms={rooms}
            connected={connected}
            onRefresh={onRefreshRooms}
            onJoinRoom={handleJoinDirect}
            onOpenHostModal={() => setShowHostModal(true)}
          />
        </main>
      )}

      {/* =================================================================
          TAB 3: POKER ACADEMY (WARM-UP, HAND RANKINGS, ODDS)
          ================================================================= */}
      {activeNav === 'academy' && (
        <main className="aaa-tab-viewport">
          <div className="tab-page-shell">
            <div className="tab-page-header">
              <div>
                <span className="section-eyebrow">
                  <GraduationCap size={13} className="gold-icon" /> POKER ACADEMY
                </span>
                <h2 className="tab-page-title">Practice, Hand Rankings &amp; Live Odds</h2>
                <p className="tab-page-sub">
                  Sharpen your reads with instant practice hands, 5-card rankings, and real-time draw probabilities.
                </p>
              </div>
            </div>
            <LoungeExplorer
              feltTheme={prefs.feltTheme}
              cardBackTheme={prefs.cardBackTheme}
              onFeltThemeChange={(feltTheme) => onUpdatePrefs({ feltTheme })}
              onCardBackThemeChange={(cardBackTheme) => onUpdatePrefs({ cardBackTheme })}
            />
          </div>
        </main>
      )}

      {/* =================================================================
          TAB 4: CAREER, VIP RANK & ACHIEVEMENTS
          ================================================================= */}
      {activeNav === 'career' && (
        <main className="aaa-tab-viewport">
          <CareerProfileTab
            playerName={resolvedName}
            avatar={avatar}
            stats={careerStats}
            onResetStats={onResetStats}
          />
        </main>
      )}

      {/* =================================================================
          TAB 5: CUSTOMIZATION VAULT
          ================================================================= */}
      {activeNav === 'vault' && (
        <main className="aaa-tab-viewport">
          <CustomizeVaultTab
            prefs={prefs}
            onChange={onUpdatePrefs}
            onReset={onResetPrefs}
          />
        </main>
      )}

      {/* Glassmorphic Host Private Table Modal */}
      {showHostModal && (
        <div className="modal-backdrop" onClick={() => setShowHostModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="lobby-card-header" style={{ marginBottom: 0 }}>
                <Crown size={18} className="gold-icon" />
                <h2>Host Private Table</h2>
              </div>
              <button
                type="button"
                className="drawer-close"
                onClick={() => setShowHostModal(false)}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <form className="create-form" onSubmit={handleCreate}>
              <div className="form-group">
                <label>Poker Variant</label>
                <div className="stakes-grid">
                  {VARIANT_ORDER.map((vid) => {
                    const v = POKER_VARIANTS[vid];
                    return (
                      <button
                        key={vid}
                        type="button"
                        className={`stake-card ${selectedVariant === vid ? 'is-selected' : ''}`}
                        onClick={() => setSelectedVariant(vid)}
                      >
                        <span className="stake-card-name">{v.name}</span>
                        <span className="stake-card-stack">
                          {v.holeCards} Cards • {v.bettingLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="table-name-input">Private Table Name</label>
                <input
                  id="table-name-input"
                  type="text"
                  className="casino-input"
                  value={roomName}
                  maxLength={32}
                  onChange={(e) => setRoomName(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label>Stakes &amp; Starting Bankroll</label>
                <div className="stakes-grid">
                  {STAKE_PRESETS.map((p, idx) => (
                    <button
                      key={p.label}
                      type="button"
                      className={`stake-card ${presetIdx === idx ? 'is-selected' : ''}`}
                      onClick={() => setPresetIdx(idx)}
                    >
                      <span className="stake-card-name">{p.label}</span>
                      <span className="stake-card-blinds">
                        ${p.sb} / ${p.bb}
                      </span>
                      <span className="stake-card-stack">
                        Bankroll ${p.stack.toLocaleString()}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label>Action Shot Clock ({turnTimeoutSec}s)</label>
                <input
                  type="range"
                  className="bet-slider"
                  style={{ width: '100%' }}
                  min={15}
                  max={45}
                  step={5}
                  value={turnTimeoutSec}
                  onChange={(e) => setTurnTimeoutSec(Number(e.target.value))}
                />
              </div>

              <button
                type="submit"
                className="btn-casino btn-casino--gold btn-shimmer create-submit-btn"
                disabled={!connected}
              >
                <Crown size={16} />
                <span>Generate Access Code &amp; Open Table</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
