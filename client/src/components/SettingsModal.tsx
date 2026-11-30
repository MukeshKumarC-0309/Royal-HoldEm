import React from 'react';
import {
  Eye,
  Palette,
  RotateCcw,
  Settings,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  DEFAULT_PREFERENCES,
  type UserPreferences,
} from '../types/preferences';
import { soundEngine } from '../utils/soundEngine';
import type { CardBackTheme, FeltTheme } from './LoungeExplorer';

interface SettingsModalProps {
  open: boolean;
  prefs: UserPreferences;
  onChange: (patch: Partial<UserPreferences>) => void;
  onReset: () => void;
  onClose: () => void;
}

const FELT_OPTIONS: { id: FeltTheme; name: string; color: string }[] = [
  { id: 'emerald', name: 'Emerald', color: '#11583a' },
  { id: 'sapphire', name: 'Sapphire', color: '#133e6e' },
  { id: 'crimson', name: 'Burgundy', color: '#6b1526' },
  { id: 'obsidian', name: 'Obsidian', color: '#1e2430' },
];

const CARDBACK_OPTIONS: { id: CardBackTheme; name: string; color: string }[] = [
  { id: 'crimson', name: 'Royal Crimson', color: '#8b1425' },
  { id: 'midnight', name: 'Obsidian Gold', color: '#151b28' },
  { id: 'emerald', name: 'Emerald Gold', color: '#0f4c32' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  prefs,
  onChange,
  onReset,
  onClose,
}) => {
  if (!open) return null;

  const isDefault =
    JSON.stringify(prefs) === JSON.stringify(DEFAULT_PREFERENCES);

  const testAudio = () => {
    const wasMuted = soundEngine.muted;
    soundEngine.muted = false;
    soundEngine.play('chip');
    soundEngine.muted = wasMuted;
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card settings-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div className="lobby-card-header" style={{ marginBottom: 0 }}>
            <Settings size={18} className="gold-icon" />
            <h2>Table &amp; UI Settings</h2>
          </div>
          <button
            type="button"
            className="drawer-close"
            onClick={onClose}
            aria-label="Close settings"
          >
            <X size={18} />
          </button>
        </div>

        <div className="settings-sections">
          {/* Section 1: Table & Deck Appearance */}
          <div className="settings-group">
            <div className="settings-group-title">
              <Palette size={13} className="gold-icon" />
              <span>TABLE &amp; DECK APPEARANCE</span>
            </div>

            <div className="settings-row-block">
              <span className="settings-label">Baize Felt Theme</span>
              <div className="settings-pill-grid settings-pill-grid--4">
                {FELT_OPTIONS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={`settings-swatch-btn ${
                      prefs.feltTheme === f.id ? 'is-selected' : ''
                    }`}
                    onClick={() => onChange({ feltTheme: f.id })}
                  >
                    <span
                      className="swatch-dot"
                      style={{ background: f.color }}
                    />
                    <span>{f.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="settings-row-block">
              <span className="settings-label">Card Back Pattern</span>
              <div className="settings-pill-grid settings-pill-grid--3">
                {CARDBACK_OPTIONS.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    className={`settings-swatch-btn ${
                      prefs.cardBackTheme === b.id ? 'is-selected' : ''
                    }`}
                    onClick={() => onChange({ cardBackTheme: b.id })}
                  >
                    <span
                      className="swatch-dot"
                      style={{ background: b.color }}
                    />
                    <span>{b.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="settings-toggle-row">
              <div>
                <span className="settings-label">4-Color Pro Deck</span>
                <span className="settings-desc">
                  Green Clubs (♣) &amp; Blue Diamonds (♦) for instant flush reads
                </span>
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
          </div>

          {/* Section 2: Audio & Motion */}
          <div className="settings-group">
            <div className="settings-group-title">
              <Sparkles size={13} className="gold-icon" />
              <span>AUDIO &amp; ANIMATIONS</span>
            </div>

            <div className="settings-toggle-row">
              <div>
                <span className="settings-label">Casino Sound Effects</span>
                <span className="settings-desc">
                  Card flicks, clay chip clinks, wood check taps &amp; showdown chimes
                </span>
              </div>
              <div className="settings-audio-controls">
                <button
                  type="button"
                  className="topbar-btn"
                  onClick={testAudio}
                  title="Play test chip sound"
                >
                  {prefs.muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
                  <span>Test</span>
                </button>
                <button
                  type="button"
                  role="switch"
                  aria-checked={!prefs.muted}
                  className={`toggle-switch ${!prefs.muted ? 'is-on' : ''}`}
                  onClick={() => onChange({ muted: !prefs.muted })}
                >
                  <span className="toggle-thumb" />
                </button>
              </div>
            </div>

            <div className="settings-toggle-row">
              <div>
                <span className="settings-label">Reduced Motion</span>
                <span className="settings-desc">
                  Faster, minimal card dealing &amp; transition animations
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={prefs.reducedMotion}
                className={`toggle-switch ${prefs.reducedMotion ? 'is-on' : ''}`}
                onClick={() => onChange({ reducedMotion: !prefs.reducedMotion })}
              >
                <span className="toggle-thumb" />
              </button>
            </div>
          </div>

          {/* Section 3: HUD & Table Overlays */}
          <div className="settings-group">
            <div className="settings-group-title">
              <Eye size={13} className="gold-icon" />
              <span>IN-GAME HUD OVERLAYS</span>
            </div>

            <div className="settings-toggle-row">
              <div>
                <span className="settings-label">Live Bankroll Counter</span>
                <span className="settings-desc">
                  Floating leaderboard showing every player&apos;s live stack
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={prefs.showBankrollHud}
                className={`toggle-switch ${prefs.showBankrollHud ? 'is-on' : ''}`}
                onClick={() => onChange({ showBankrollHud: !prefs.showBankrollHud })}
              >
                <span className="toggle-thumb" />
              </button>
            </div>

            <div className="settings-toggle-row">
              <div>
                <span className="settings-label">Table Intel &amp; Pot Odds HUD</span>
                <span className="settings-desc">
                  Live pot odds percentage, biggest pot &amp; quick felt switcher
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={prefs.showIntelHud}
                className={`toggle-switch ${prefs.showIntelHud ? 'is-on' : ''}`}
                onClick={() => onChange({ showIntelHud: !prefs.showIntelHud })}
              >
                <span className="toggle-thumb" />
              </button>
            </div>

            <div className="settings-toggle-row">
              <div>
                <span className="settings-label">Keyboard Hotkey Badges</span>
                <span className="settings-desc">
                  Display F / C / R / A shortcut hints on action buttons
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={prefs.showHotkeys}
                className={`toggle-switch ${prefs.showHotkeys ? 'is-on' : ''}`}
                onClick={() => onChange({ showHotkeys: !prefs.showHotkeys })}
              >
                <span className="toggle-thumb" />
              </button>
            </div>
          </div>
        </div>

        <div className="settings-footer">
          <button
            type="button"
            className="topbar-btn"
            onClick={onReset}
            disabled={isDefault}
          >
            <RotateCcw size={13} />
            <span>Reset Defaults</span>
          </button>
          <button
            type="button"
            className="btn-casino btn-casino--gold btn-sm"
            onClick={onClose}
          >
            <span>Done</span>
          </button>
        </div>
      </div>
    </div>
  );
};
