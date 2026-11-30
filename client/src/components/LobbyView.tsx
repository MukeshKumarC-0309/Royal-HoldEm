import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUp,
  BookOpen,
  Calculator,
  CheckCircle2,
  ChevronDown,
  Crown,
  Dices,
  KeyRound,
  Keyboard,
  Maximize2,
  Minimize2,
  Palette,
  Play,
  PlusCircle,
  ReceiptText,
  Settings,
  ShieldCheck,
  Skull,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from 'lucide-react';
import type { CreateRoomPayload, RoomSummary } from '@shared/types';
import { socket } from '../socket';
import { ChipStack } from './ChipStack';
import {
  LoungeExplorer,
  type CardBackTheme,
  type FeltTheme,
  type LoungeTab,
} from './LoungeExplorer';
import { PlayingCard } from './PlayingCard';

interface LobbyViewProps {
  connected: boolean;
  feltTheme: FeltTheme;
  cardBackTheme: CardBackTheme;
  muted: boolean;
  onToggleMute: () => void;
  onOpenSettings: () => void;
  onFeltThemeChange: (t: FeltTheme) => void;
  onCardBackThemeChange: (t: CardBackTheme) => void;
  onCreateRoom: (payload: CreateRoomPayload) => void;
  onJoinRoom: (roomId: string, playerName: string, avatar: string) => void;
}

const AVATARS = ['🎩', '♠️', '👑', '💎', '🦅', '🔥', '🍸', '🃏'];

const STAKE_PRESETS = [
  {
    label: 'Low Stakes',
    sb: 10,
    bb: 20,
    stack: 1000,
    desc: 'Relaxed buy-in ideal for casual games with friends.',
  },
  {
    label: 'Classic',
    sb: 25,
    bb: 50,
    stack: 2500,
    desc: 'Balanced Monte Carlo structure with 50BB starting stacks.',
  },
  {
    label: 'High Roller',
    sb: 50,
    bb: 100,
    stack: 5000,
    desc: 'Deep-stack action with big swings and side pots.',
  },
  {
    label: 'VIP Salon',
    sb: 100,
    bb: 200,
    stack: 10000,
    desc: 'Maximum pressure — high blinds and high-stakes showdowns.',
  },
];

export const LobbyView: React.FC<LobbyViewProps> = ({
  connected,
  feltTheme,
  cardBackTheme,
  muted,
  onToggleMute,
  onOpenSettings,
  onFeltThemeChange,
  onCardBackThemeChange,
  onCreateRoom,
  onJoinRoom,
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);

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
  const [playerName, setPlayerName] = useState(
    () => localStorage.getItem('royal_holdem_name') || ''
  );
  const [avatar, setAvatar] = useState(
    () => localStorage.getItem('royal_holdem_avatar') || '🎩'
  );
  const [showCrestMenu, setShowCrestMenu] = useState(false);

  const [codeChars, setCodeChars] = useState<string[]>(['', '', '', '', '', '']);
  const [validatedRoom, setValidatedRoom] = useState<RoomSummary | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [validating, setValidating] = useState(false);

  const [roomName, setRoomName] = useState('Private Monte Carlo Table');
  const [presetIdx, setPresetIdx] = useState(1);
  const [turnTimeoutSec, setTurnTimeoutSec] = useState(25);
  const [showHostModal, setShowHostModal] = useState(false);
  const [loungeTab, setLoungeTab] = useState<LoungeTab>('practice');

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const loungeSectionRef = useRef<HTMLElement>(null);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const fullCode = codeChars.join('').toUpperCase();
  const resolvedName = playerName.trim() || 'High Roller';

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

  const handlePlayNow = () => {
    saveProfile();
    onJoinRoom('ROYALE', resolvedName, avatar);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    saveProfile();
    const preset = STAKE_PRESETS[presetIdx];
    onCreateRoom({
      playerName: resolvedName,
      avatar,
      roomName: roomName.trim() || `${resolvedName}'s Private Table`,
      smallBlind: preset.sb,
      bigBlind: preset.bb,
      startingChips: preset.stack,
      turnTimeoutSec,
    });
  };

  const scrollToLounge = (tab: LoungeTab) => {
    setLoungeTab(tab);
    loungeSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const scrollToTop = () => {
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openHostWithPreset = (idx: number) => {
    setPresetIdx(idx);
    setRoomName(`${STAKE_PRESETS[idx].label} Salon`);
    setShowHostModal(true);
  };

  return (
    <div
      ref={scrollContainerRef}
      className={`poker-home-shell poker-home-shell--scrollable theme-felt--${feltTheme}`}
    >
      {/* Atmospheric Casino Room + Subtle Backlit Felt Oval Backdrop */}
      <div className="room-spotlight" />
      <div className="home-felt-backdrop" />
      <div className="room-vignette" />

      {/* =================================================================
          ABOVE THE FOLD — EXACT ICONIC 100VH POKER HOME SCREEN
          ================================================================= */}
      <div className="home-above-fold">
        {/* Top Minimal Casino Header */}
        <header className="home-topbar">
          <div className="lobby-brand">
            <div className="lobby-logo-badge lobby-logo-badge--sm">
              <Crown size={20} />
            </div>
            <div>
              <span className="home-brand-title">ROYAL CLUB</span>
              <span className="home-brand-sub">MONTE CARLO SALON</span>
            </div>
          </div>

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
                placeholder="Player Name"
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

            <div
              className={`status-indicator-chip ${connected ? 'is-online' : ''}`}
              title={connected ? 'Live Dealer Server Online' : 'Connecting to server...'}
            >
              <span className="status-dot" />
              <span>{connected ? 'Live' : 'Offline'}</span>
            </div>

            <div className="utility-icon-group">
              <button
                type="button"
                className="utility-icon-btn"
                onClick={onToggleMute}
                title={muted ? 'Unmute Casino Sounds' : 'Mute Casino Sounds'}
              >
                {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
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

        {/* Iconic Poker Centerpiece */}
        <main className="home-hero-stage">
          <div className="home-hero-visual">
            <ChipStack amount={1500} size="md" className="home-hero-chips home-hero-chips--left" />
            <div className="home-hero-cards">
              <div className="home-hero-card home-hero-card--left">
                <PlayingCard card={{ rank: 14, suit: 'spades', id: 'As' }} size="lg" />
              </div>
              <div className="home-hero-card home-hero-card--right">
                <PlayingCard card={{ rank: 13, suit: 'hearts', id: 'Kh' }} size="lg" />
              </div>
            </div>
            <ChipStack amount={2500} size="md" className="home-hero-chips home-hero-chips--right" />
          </div>

          <div className="home-hero-copy">
            <span className="home-eyebrow">NO-LIMIT • UP TO 6 REAL-TIME PLAYERS</span>
            <h1 className="home-main-headline">TEXAS HOLD&apos;EM</h1>
            <p className="home-sub-headline">
              Sit at the live felt table, battle friends or smart AI, eliminate $0 stacks, and track every chip in the audited ledger.
            </p>
          </div>

          <div className="home-primary-actions">
            <button
              type="button"
              className="btn-casino btn-casino--gold home-play-btn"
              onClick={handlePlayNow}
              disabled={!connected}
            >
              <Play size={18} fill="currentColor" />
              <span>PLAY NOW</span>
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
                    className={`otp-box otp-box--compact ${validatedRoom ? 'is-valid' : ''} ${
                      codeError ? 'is-invalid' : ''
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
                className="btn-casino btn-casino--gold btn-sm"
                disabled={!connected || fullCode.length !== 6 || Boolean(codeError)}
              >
                <span>Join</span>
                <ArrowRight size={14} />
              </button>
            </form>

            {(validating || codeError || validatedRoom) && (
              <div className="home-code-feedback">
                {validating && <span className="feedback-muted">Verifying access code...</span>}
                {codeError && (
                  <span className="feedback-error">
                    <XCircle size={13} /> {codeError}
                  </span>
                )}
                {validatedRoom && (
                  <span className="feedback-valid">
                    <CheckCircle2 size={13} /> {validatedRoom.name} • $
                    {validatedRoom.smallBlind}/${validatedRoom.bigBlind} ({validatedRoom.playerCount}/
                    {validatedRoom.maxPlayers} seated)
                  </span>
                )}
              </div>
            )}
          </div>
        </main>

        {/* Bottom 4-Card Casino Feature Dock + Scroll Indicator */}
        <div className="home-bottom-cluster">
          <div className="home-feature-dock">
            <button
              type="button"
              className="feature-dock-card"
              onClick={() => scrollToLounge('practice')}
            >
              <div className="feature-dock-icon">
                <Dices size={18} />
              </div>
              <div className="feature-dock-text">
                <span className="feature-dock-title">Warm-Up Table</span>
                <span className="feature-dock-desc">Deal practice flops &amp; live draw reads</span>
              </div>
            </button>

            <button
              type="button"
              className="feature-dock-card"
              onClick={() => scrollToLounge('rankings')}
            >
              <div className="feature-dock-icon">
                <BookOpen size={18} />
              </div>
              <div className="feature-dock-text">
                <span className="feature-dock-title">Hand Rankings</span>
                <span className="feature-dock-desc">Visual 5-card guide &amp; 7-card odds</span>
              </div>
            </button>

            <button
              type="button"
              className="feature-dock-card"
              onClick={() => scrollToLounge('themes')}
            >
              <div className="feature-dock-icon">
                <Palette size={18} />
              </div>
              <div className="feature-dock-text">
                <span className="feature-dock-title">Table &amp; Deck Studio</span>
                <span className="feature-dock-desc">Customize baize felt &amp; card backs</span>
              </div>
            </button>

            <button
              type="button"
              className="feature-dock-card"
              onClick={() => scrollToLounge('odds')}
            >
              <div className="feature-dock-icon">
                <Calculator size={18} />
              </div>
              <div className="feature-dock-text">
                <span className="feature-dock-title">Odds &amp; Strategy</span>
                <span className="feature-dock-desc">Interactive Outs calculator &amp; tiers</span>
              </div>
            </button>
          </div>

          <button
            type="button"
            className="scroll-cue-btn"
            onClick={() => scrollToLounge('practice')}
          >
            <span>Scroll down to explore the Casino Lounge</span>
            <ChevronDown size={15} className="scroll-cue-arrow" />
          </button>
        </div>
      </div>

      {/* =================================================================
          BELOW THE FOLD — SCROLLABLE CASINO LOUNGE & FEATURES
          ================================================================= */}
      <div className="home-scroll-sections">
        {/* Section 1: Interactive Casino Lounge */}
        <section ref={loungeSectionRef} className="scroll-section">
          <div className="scroll-section-header">
            <span className="section-eyebrow">
              <Sparkles size={13} className="gold-icon" /> INTERACTIVE LOUNGE
            </span>
            <h2 className="section-heading">Practice, Customize &amp; Study Before You Sit</h2>
            <p className="section-sub">
              Warm up with instant practice hands, customize your felt and card backs, inspect hand rankings, or calculate live draw odds.
            </p>
          </div>

          <LoungeExplorer
            initialTab={loungeTab}
            feltTheme={feltTheme}
            cardBackTheme={cardBackTheme}
            onFeltThemeChange={onFeltThemeChange}
            onCardBackThemeChange={onCardBackThemeChange}
          />
        </section>

        {/* Section 2: Private Table Stakes & Salons */}
        <section className="scroll-section">
          <div className="scroll-section-header">
            <span className="section-eyebrow">
              <Crown size={13} className="gold-icon" /> PRIVATE SALONS
            </span>
            <h2 className="section-heading">Choose Your Stakes &amp; Launch a Private Table</h2>
            <p className="section-sub">
              Every private table generates a unique 6-character access code for up to 6 real-time players or AI opponents.
            </p>
          </div>

          <div className="salons-showcase-grid">
            {STAKE_PRESETS.map((tier, idx) => (
              <div key={tier.label} className="salon-tier-card">
                <div className="salon-tier-top">
                  <span className="salon-tier-name">{tier.label}</span>
                  <span className="salon-tier-blinds">
                    ${tier.sb} / ${tier.bb}
                  </span>
                </div>
                <div className="salon-tier-stack">
                  Starting Bankroll: <strong>${tier.stack.toLocaleString()}</strong>
                </div>
                <p className="salon-tier-desc">{tier.desc}</p>
                <button
                  type="button"
                  className="btn-casino btn-casino--gold btn-sm salon-tier-btn"
                  disabled={!connected}
                  onClick={() => openHostWithPreset(idx)}
                >
                  <PlusCircle size={14} />
                  <span>Host {tier.label}</span>
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Section 3: How Royal Club Works & House Rules */}
        <section className="scroll-section">
          <div className="scroll-section-header">
            <span className="section-eyebrow">
              <ShieldCheck size={13} className="gold-icon" /> LIVE TABLE ARCHITECTURE
            </span>
            <h2 className="section-heading">Built for Authentic, Zero-Trust Live Play</h2>
          </div>

          <div className="how-it-works-grid">
            <div className="hiw-card">
              <div className="hiw-icon">
                <Users size={20} />
              </div>
              <h3>6-Handed Real-Time Sync</h3>
              <p>
                Server-authoritative Socket.IO engine keeps opponents&apos; hole cards hidden until showdown with proper heads-up and multi-way side pots.
              </p>
            </div>

            <div className="hiw-card">
              <div className="hiw-icon">
                <Skull size={20} />
              </div>
              <h3>Strict $0 Elimination</h3>
              <p>
                Run out of chips and you&apos;re eliminated from the table. Outlast every human and bot opponent to claim the Table Champion crown.
              </p>
            </div>

            <div className="hiw-card">
              <div className="hiw-icon">
                <ReceiptText size={20} />
              </div>
              <h3>Audited Chip Ledger</h3>
              <p>
                Every blind, call, raise, all-in, side pot, and elimination is recorded with exact before-and-after balances filterable by player.
              </p>
            </div>

            <div className="hiw-card">
              <div className="hiw-icon">
                <Keyboard size={20} />
              </div>
              <h3>Pro Table Controls</h3>
              <p>
                Use rapid keyboard shortcuts (<kbd className="btn-hotkey">F</kbd> Fold,{' '}
                <kbd className="btn-hotkey">C</kbd> Check/Call,{' '}
                <kbd className="btn-hotkey">R</kbd> Raise,{' '}
                <kbd className="btn-hotkey">A</kbd> All-In) and custom floating table emotes.
              </p>
            </div>
          </div>
        </section>

        {/* Classy Casino Footer */}
        <footer className="home-scroll-footer">
          <div className="home-footer-brand">
            <Crown size={16} className="gold-icon" />
            <span>ROYAL CLUB • MONTE CARLO NO-LIMIT HOLD&apos;EM</span>
          </div>
          <div className="home-footer-actions">
            <button
              type="button"
              className="btn-casino btn-casino--gold btn-sm"
              onClick={handlePlayNow}
              disabled={!connected}
            >
              <Play size={14} fill="currentColor" />
              <span>Play Now</span>
            </button>
            <button type="button" className="topbar-btn" onClick={scrollToTop}>
              <ArrowUp size={14} />
              <span>Back to Top</span>
            </button>
          </div>
        </footer>
      </div>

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
                className="btn-casino btn-casino--gold create-submit-btn"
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
