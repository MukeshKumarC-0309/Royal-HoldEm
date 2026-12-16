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
  { id: 'emerald', name: 'Monte Carlo Emerald', color: '#11583a', desc: 'Classic European championship baize' },
  { id: 'sapphire', name: 'Bellagio Sapphire', color: '#133e6e', desc: 'Deep Vegas high-limit blue felt' },
  { id: 'crimson', name: 'VIP Burgundy', color: '#6b1526', desc: 'Private salon royal velvet red' },
  { id: 'obsidian', name: 'Midnight Velvet', color: '#1e2430', desc: 'Stealth matte charcoal tournament felt' },
];

const RAIL_SWATCHES: { id: RailTheme; name: string; color: string }[] = [
  { id: 'espresso', name: 'Espresso Leather', color: '#3b2419' },
  { id: 'mahogany', name: 'Royal Mahogany', color: '#5c2314' },
  { id: 'carbon', name: 'Obsidian Carbon', color: '#181d26' },
];

const CARDBACK_SWATCHES: { id: CardBackTheme; name: string; color: string }[] = [
  { id: 'crimson', name: 'Royal Crimson', color: '#8b1425' },
  { id: 'midnight', name: 'Obsidian Gold', color: '#151b28' },
  { id: 'emerald', name: 'Emerald Filigree', color: '#0f4c32' },
];

export const CustomizeVaultTab: React.FC<CustomizeVaultTabProps> = ({
  prefs,
  onChange,
  onReset,
}) => {
  const isDefault = JSON.stringify(prefs) === JSON.stringify(DEFAULT_PREFERENCES);

  return (
    <div className="tab-page-shell">
      <div className="tab-page-header">
        <div>
          <span className="section-eyebrow">
            <Palette size={13} className="gold-icon" /> ROYAL VAULT
          </span>
          <h2 className="tab-page-title">Table, Rail &amp; Deck Customizer</h2>
          <p className="tab-page-sub">
            Every change previews live below and syncs instantaneously to your poker table.
          </p>
        </div>

        <button
          type="button"
          className="topbar-btn"
          onClick={onReset}
          disabled={isDefault}
        >
          <RotateCcw size={14} />
          <span>Reset Defaults</span>
        </button>
      </div>

      <div className="vault-grid">
        {/* Live Interactive Mini Table Preview */}
        <section className="lobby-card vault-preview-card">
          <div className="vault-preview-stage">
            <div className={`vault-mini-rail theme-rail--${prefs.railTheme}`}>
              <div className="vault-mini-brass">
                <div className={`vault-mini-felt theme-felt--${prefs.feltTheme}`}>
                  <div className="felt-texture" />
                  <div className="vault-preview-badge">
                    <Sparkles size={12} /> LIVE PREVIEW
                  </div>
                  <ChipStack amount={1750} size="md" label="POT" />
                  <div className="vault-preview-cards">
                    <PlayingCard card={null} size="md" />
                    <PlayingCard card={{ rank: 14, suit: 'spades', id: 'As' }} size="md" />
                    <PlayingCard card={{ rank: 13, suit: 'hearts', id: 'Kh' }} size="md" />
                    <PlayingCard card={{ rank: 12, suit: 'clubs', id: 'Qc' }} size="md" />
                    <PlayingCard card={{ rank: 11, suit: 'diamonds', id: 'Jd' }} size="md" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Controls Panel */}
        <section className="lobby-card vault-controls-card">
          <div className="vault-group">
            <span className="practice-group-label">CASINO BAIZE FELT</span>
            <div className="vault-felt-grid">
              {FELT_SWATCHES.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`vault-choice-card ${prefs.feltTheme === f.id ? 'is-selected' : ''}`}
                  onClick={() => onChange({ feltTheme: f.id })}
                >
                  <span className="swatch-dot" style={{ background: f.color }} />
                  <div className="vault-choice-text">
                    <span className="vault-choice-name">{f.name}</span>
                    <span className="vault-choice-desc">{f.desc}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="vault-group">
            <span className="practice-group-label">TABLE RAIL FINISH</span>
            <div className="settings-pill-grid settings-pill-grid--3">
              {RAIL_SWATCHES.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  className={`settings-swatch-btn ${prefs.railTheme === r.id ? 'is-selected' : ''}`}
                  onClick={() => onChange({ railTheme: r.id })}
                >
                  <span className="swatch-dot" style={{ background: r.color }} />
                  <span>{r.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="vault-group">
            <span className="practice-group-label">DECK CARD BACK</span>
            <div className="settings-pill-grid settings-pill-grid--3">
              {CARDBACK_SWATCHES.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  className={`settings-swatch-btn ${prefs.cardBackTheme === b.id ? 'is-selected' : ''}`}
                  onClick={() => onChange({ cardBackTheme: b.id })}
                >
                  <span className="swatch-dot" style={{ background: b.color }} />
                  <span>{b.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="vault-toggles">
            <div className="settings-toggle-row">
              <div>
                <span className="settings-label">4-Color Pro Deck</span>
                <span className="settings-desc">
                  Emerald Clubs (♣) &amp; Royal Blue Diamonds (♦)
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
        </section>
      </div>
    </div>
  );
};
