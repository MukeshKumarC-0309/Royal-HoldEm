import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Crown,
  KeyRound,
  Keyboard,
  Play,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import type { CreateRoomPayload, RoomSummary } from '@shared/types';
import { socket } from '../socket';
import {
  LoungeExplorer,
  type CardBackTheme,
  type FeltTheme,
} from './LoungeExplorer';

interface LobbyViewProps {
  connected: boolean;
  feltTheme: FeltTheme;
  cardBackTheme: CardBackTheme;
  onFeltThemeChange: (t: FeltTheme) => void;
  onCardBackThemeChange: (t: CardBackTheme) => void;
  onCreateRoom: (payload: CreateRoomPayload) => void;
  onJoinRoom: (roomId: string, playerName: string, avatar: string) => void;
}

const AVATARS = ['🎩', '♠️', '👑', '💎', '🦅', '🔥', '🍸', '🃏'];

const STAKE_PRESETS = [
  { label: 'Low Stakes', sb: 10, bb: 20, stack: 1000 },
  { label: 'Classic', sb: 25, bb: 50, stack: 2500 },
  { label: 'High Roller', sb: 50, bb: 100, stack: 5000 },
  { label: 'VIP Salon', sb: 100, bb: 200, stack: 10000 },
];

export const LobbyView: React.FC<LobbyViewProps> = ({
  connected,
  feltTheme,
  cardBackTheme,
  onFeltThemeChange,
  onCardBackThemeChange,
  onCreateRoom,
  onJoinRoom,
}) => {
  const [playerName, setPlayerName] = useState(
    () => localStorage.getItem('royal_holdem_name') || ''
  );
  const [avatar, setAvatar] = useState(
    () => localStorage.getItem('royal_holdem_avatar') || '🎩'
  );
  const [codeChars, setCodeChars] = useState<string[]>(['', '', '', '', '', '']);
  const [validatedRoom, setValidatedRoom] = useState<RoomSummary | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [validating, setValidating] = useState(false);

  const [roomName, setRoomName] = useState('Private Monte Carlo Table');
  const [presetIdx, setPresetIdx] = useState(1);
  const [turnTimeoutSec, setTurnTimeoutSec] = useState(25);
  const [showHostModal, setShowHostModal] = useState(false);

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

  const fillHouseCode = () => {
    setCodeChars(['R', 'O', 'Y', 'A', 'L', 'E']);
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

  const handleQuickJoinHouse = () => {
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

  return (
    <div className="lobby-shell lobby-shell--full">
      <div className="room-spotlight" />
      <div className="room-vignette" />

      {/* Top Full-Width Navigation & Inline Access Code Bar */}
      <header className="lobby-topbar">
        <div className="lobby-brand">
          <div className="lobby-logo-badge lobby-logo-badge--sm">
            <Crown size={20} />
          </div>
          <div>
            <h1 className="lobby-title lobby-title--sm">ROYAL CLUB</h1>
            <p className="lobby-tagline">Monte Carlo • 6-Handed No-Limit Hold&apos;em</p>
          </div>
        </div>

        {/* Ultra-Compact Inline Access Code Terminal */}
        <div className="lobby-topbar-code-wrap">
          <form className="strip-code-form" onSubmit={handleJoinSubmit}>
            <KeyRound size={15} className="gold-icon" />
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
              <span>Enter</span>
              <ArrowRight size={14} />
            </button>

            <button
              type="button"
              className="house-code-btn"
              onClick={fillHouseCode}
              title="Autofill built-in VIP table code ROYALE"
            >
              ROYALE
            </button>
          </form>

          {(validating || codeError || validatedRoom) && (
            <div className="topbar-code-status">
              {validating && <span className="feedback-muted">Checking code...</span>}
              {codeError && (
                <span className="feedback-error">
                  <XCircle size={12} /> {codeError}
                </span>
              )}
              {validatedRoom && (
                <span className="feedback-valid">
                  <CheckCircle2 size={12} /> {validatedRoom.name} • $
                  {validatedRoom.smallBlind}/${validatedRoom.bigBlind} ({validatedRoom.playerCount}/
                  {validatedRoom.maxPlayers})
                </span>
              )}
            </div>
          )}
        </div>

        <div className="lobby-topbar-actions">
          <div className={`connection-pill ${connected ? 'is-online' : ''}`}>
            <span className="status-dot" />
            <span>{connected ? 'Live' : 'Offline'}</span>
          </div>

          <button
            type="button"
            className="btn-casino btn-casino--gold btn-sm"
            onClick={() => setShowHostModal(true)}
            disabled={!connected}
          >
            <PlusCircle size={15} />
            <span>Host Table</span>
          </button>
        </div>
      </header>

      {/* Full-Viewport Bento Dashboard */}
      <main className="lobby-dashboard">
        {/* Left Sidebar: Player Profile + Quick Play + Rules & Shortcuts */}
        <aside className="lobby-sidebar">
          <section className="lobby-card sidebar-profile-card">
            <div className="lobby-card-header">
              <Sparkles size={15} className="gold-icon" />
              <h2>VIP Player Card</h2>
            </div>

            <div className="vip-badge-preview">
              <div className="vip-avatar-hero">{avatar}</div>
              <div className="vip-identity-fields">
                <label htmlFor="player-name-input" className="vip-field-label">
                  DISPLAY NAME
                </label>
                <input
                  id="player-name-input"
                  type="text"
                  className="casino-input"
                  placeholder="High Roller"
                  value={playerName}
                  maxLength={20}
                  onChange={(e) => setPlayerName(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: 12 }}>
              <label>Table Crest</label>
              <div className="avatar-picker">
                {AVATARS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    className={`avatar-option ${avatar === em ? 'is-selected' : ''}`}
                    onClick={() => setAvatar(em)}
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              className="btn-casino btn-casino--gold create-submit-btn"
              onClick={handleQuickJoinHouse}
              disabled={!connected}
            >
              <Play size={15} />
              <span>Quick Enter Monte Carlo (ROYALE)</span>
            </button>
          </section>

          <section className="lobby-card sidebar-rules-card">
            <div className="vip-rules-title">
              <ShieldCheck size={14} className="gold-icon" />
              <span>Salon Rules</span>
            </div>
            <ul className="vip-rules-list">
              <li>Up to 6 real-time players + smart AI bots</li>
              <li>6-character access code required per salon</li>
              <li>Strict $0 elimination — last stack wins</li>
              <li>Audit-grade chip transaction ledger</li>
            </ul>

            <div className="lobby-divider" style={{ margin: '12px 0' }} />

            <div className="vip-rules-title">
              <Keyboard size={14} className="gold-icon" />
              <span>Table Hotkeys</span>
            </div>
            <div className="hotkey-grid">
              <span><kbd className="btn-hotkey">F</kbd> Fold</span>
              <span><kbd className="btn-hotkey">C</kbd> Check/Call</span>
              <span><kbd className="btn-hotkey">R</kbd> Bet/Raise</span>
              <span><kbd className="btn-hotkey">A</kbd> All-In</span>
            </div>
          </section>
        </aside>

        {/* Right Main Stage: Full-Height Interactive Casino Lounge Explorer */}
        <div className="lobby-stage">
          <LoungeExplorer
            feltTheme={feltTheme}
            cardBackTheme={cardBackTheme}
            onFeltThemeChange={onFeltThemeChange}
            onCardBackThemeChange={onCardBackThemeChange}
          />
        </div>
      </main>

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
