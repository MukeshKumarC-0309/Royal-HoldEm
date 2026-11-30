import React, { useState } from 'react';
import { Plus, Send, Smile, X } from 'lucide-react';

interface EmoteOption {
  emoji: string;
  label: string;
}

const DEFAULT_EMOTES: EmoteOption[] = [
  { emoji: '🔥', label: 'All-In!' },
  { emoji: '😎', label: 'Poker Face' },
  { emoji: '😤', label: 'Nice Bluff' },
  { emoji: '👏', label: 'Nice Hand' },
  { emoji: '🍀', label: 'Lucky River' },
  { emoji: '💀', label: 'Rekt' },
  { emoji: '🥂', label: 'Cheers' },
  { emoji: '🤔', label: 'Hmm...' },
  { emoji: '👑', label: 'Royalty' },
];

const EMOJI_CHOICES = ['😈', '💎', '🚀', '🥶', '🤡', '💰', '🫡', '⚡', '🎯', '🃏'];

interface EmoteBarProps {
  disabled: boolean;
  onSendEmote: (emoji: string, label: string) => void;
}

export const EmoteBar: React.FC<EmoteBarProps> = ({ disabled, onSendEmote }) => {
  const [open, setOpen] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [customEmoji, setCustomEmoji] = useState('😈');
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
    const nextItem = { emoji: customEmoji, label };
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

  const allEmotes = [...savedEmotes, ...DEFAULT_EMOTES];

  return (
    <div className="emote-dock">
      {open && (
        <div className="emote-popover">
          <div className="emote-popover__header">
            <span>TABLE EMOTES</span>
            <div className="emote-popover__actions">
              <button
                type="button"
                className={`emote-mini-btn ${customOpen ? 'is-active' : ''}`}
                onClick={() => setCustomOpen((v) => !v)}
                title="Create your own custom emote"
              >
                <Plus size={12} />
                <span>Custom</span>
              </button>
              <button
                type="button"
                className="emote-mini-btn"
                onClick={() => setOpen(false)}
                aria-label="Close emotes"
              >
                <X size={13} />
              </button>
            </div>
          </div>

          {customOpen && (
            <form className="custom-emote-form" onSubmit={handleCustomSubmit}>
              <div className="custom-emoji-row">
                {EMOJI_CHOICES.map((em) => (
                  <button
                    key={em}
                    type="button"
                    className={`custom-emoji-opt ${customEmoji === em ? 'is-selected' : ''}`}
                    onClick={() => setCustomEmoji(em)}
                  >
                    {em}
                  </button>
                ))}
              </div>
              <div className="custom-emote-input-row">
                <input
                  type="text"
                  className="chat-input"
                  placeholder="Custom text (e.g. Trap set!)"
                  maxLength={24}
                  value={customLabel}
                  onChange={(e) => setCustomLabel(e.target.value)}
                />
                <button
                  type="submit"
                  className="chat-send-btn"
                  disabled={!customLabel.trim()}
                >
                  <Send size={13} />
                </button>
              </div>
            </form>
          )}

          <div className="emote-grid">
            {allEmotes.map((em, idx) => (
              <button
                key={`${em.emoji}-${em.label}-${idx}`}
                type="button"
                className="emote-tile"
                onClick={() => fireEmote(em.emoji, em.label)}
              >
                <span className="emote-tile__emoji">{em.emoji}</span>
                <span className="emote-tile__label">{em.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <button
        type="button"
        className={`emote-trigger-btn ${open ? 'is-open' : ''}`}
        onClick={() => setOpen((v) => !v)}
        title="Send a live table emote"
      >
        <Smile size={18} />
        <span>Emote</span>
      </button>
    </div>
  );
};
