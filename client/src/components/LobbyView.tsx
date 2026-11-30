import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Crown,
  KeyRound,
  PlusCircle,
  Sparkles,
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
    <div className="lobby-shell">
      <div className="room-spotlight" />
      <div className="room-vignette" />

      <div className="lobby-container">
        {/* Compact Header */}
        <header className="lobby-header">
          <div className="lobby-brand">
            <div className="lobby-logo-badge">
              <Crown size={22} />
            </div>
            <div>
              <h1 className="lobby-title">ROYAL CLUB</h1>
              <p className="lobby-tagline">
                Private 6-Handed Texas Hold&apos;em • Strict $0 Elimination
              </p>
            </div>
          </div>

          <div className={`connection-pill ${connected ? 'is-online' : ''}`}>
            <span className="status-dot" />
            <span>{connected ? 'Live Dealer Online' : 'Connecting...'}</span>
          </div>
        </header>

        {/* Compact Top Bar: Profile + Sleek Inline Access Code + Host Button */}
        <section className="lobby-card lobby-access-strip">
          <div className="access-strip-row">
            {/* Compact Name & Crest */}
            <div className="strip-identity">
              <div className="strip-avatar-wrap" title="Click a crest below to customize">
                <span className="strip-avatar-current">{avatar}</span>
              </div>
              <input
                type="text"
                className="casino-input strip-name-input"
                placeholder="Your Display Name"
                value={playerName}
                maxLength={20}
                onChange={(e) => setPlayerName(e.target.value)}
              />
            </div>

            {/* Compact 6-Char Access Code Bar */}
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
                <span>Join</span>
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

            {/* Host Toggle */}
            <button
              type="button"
              className={`topbar-btn ${showHostModal ? 'is-active' : ''}`}
              onClick={() => setShowHostModal((v) => !v)}
            >
              <PlusCircle size={15} />
              <span>{showHostModal ? 'Close Host' : 'Host Table'}</span>
            </button>
          </div>

          {/* Compact Secondary Row: Crest Picker + Live Code Validation Status */}
          <div className="access-strip-subrow">
            <div className="inline-crest-bar">
              <Sparkles size={12} className="gold-icon" />
              <span className="inline-crest-label">Crest:</span>
              {AVATARS.map((em) => (
                <button
                  key={em}
                  type="button"
                  className={`mini-avatar-btn ${avatar === em ? 'is-selected' : ''}`}
                  onClick={() => setAvatar(em)}
                >
                  {em}
                </button>
              ))}
            </div>

            <div className="inline-code-feedback">
              {validating && <span className="feedback-muted">Checking code...</span>}
              {codeError && (
                <span className="feedback-error">
                  <XCircle size={13} /> {codeError}
                </span>
              )}
              {validatedRoom && (
                <span className="feedback-valid">
                  <CheckCircle2 size={13} /> {validatedRoom.name} • $
                  {validatedRoom.smallBlind}/${validatedRoom.bigBlind} ({validatedRoom.playerCount}/
                  {validatedRoom.maxPlayers})
                </span>
              )}
            </div>
          </div>

          {/* Collapsible Host Private Table Form */}
          {showHostModal && (
            <form className="host-drawer-form" onSubmit={handleCreate}>
              <div className="host-drawer-grid">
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
                  <label>Shot Clock ({turnTimeoutSec}s)</label>
                  <input
                    type="range"
                    className="bet-slider"
                    style={{ width: '100%', marginTop: 8 }}
                    min={15}
                    max={45}
                    step={5}
                    value={turnTimeoutSec}
                    onChange={(e) => setTurnTimeoutSec(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="stakes-grid stakes-grid--4">
                {STAKE_PRESETS.map((p, idx) => (
                  <button
                    key={p.label}
                    type="button"
                    className={`stake-card ${presetIdx === idx ? 'is-selected' : ''}`}
                    onClick={() => setPresetIdx(idx)}
                  >
                    <span className="stake-card-name">{p.label}</span>
                    <span className="stake-card-blinds">
                      ${p.sb}/${p.bb}
                    </span>
                    <span className="stake-card-stack">
                      ${p.stack.toLocaleString()}
                    </span>
                  </button>
                ))}
              </div>

              <button
                type="submit"
                className="btn-casino btn-casino--gold btn-sm"
                disabled={!connected}
              >
                <Crown size={15} />
                <span>Generate Private Access Code &amp; Open Table</span>
              </button>
            </form>
          )}
        </section>

        {/* Interactive Lounge Explorer (Hand Rankings, Practice Flop, Table & Deck Studio) */}
        <LoungeExplorer
          feltTheme={feltTheme}
          cardBackTheme={cardBackTheme}
          onFeltThemeChange={onFeltThemeChange}
          onCardBackThemeChange={onCardBackThemeChange}
        />
      </div>
    </div>
  );
};
