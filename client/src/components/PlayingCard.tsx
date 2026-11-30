import React from 'react';
import type { Card, Rank, Suit } from '@shared/types';

interface PlayingCardProps {
  card: Card | null; // null = face-down card back
  size?: 'xs' | 'sm' | 'md' | 'lg';
  highlighted?: boolean;
  dimmed?: boolean;
  dealDelayMs?: number;
  dealFrom?: 'shoe' | 'seat-0' | 'seat-1' | 'seat-2' | 'seat-3' | 'seat-4' | 'seat-5';
  className?: string;
}

const RANK_LABELS: Record<Rank, string> = {
  2: '2',
  3: '3',
  4: '4',
  5: '5',
  6: '6',
  7: '7',
  8: '8',
  9: '9',
  10: '10',
  11: 'J',
  12: 'Q',
  13: 'K',
  14: 'A',
};

/**
 * Custom high-contrast SVG suit icons so Spades (sharp pointed spearhead)
 * and Clubs (3 distinct separated clover lobes) are instantly distinguishable at any size.
 */
export const SuitIcon: React.FC<{ suit: Suit; className?: string }> = ({
  suit,
  className = '',
}) => {
  switch (suit) {
    case 'spades':
      return (
        <svg viewBox="0 0 24 24" className={`suit-svg suit-svg--spades ${className}`} aria-hidden="true">
          <path
            fill="currentColor"
            d="M12 1.5C12 1.5 3.5 9.6 3.5 14.3C3.5 17.4 5.9 19.3 8.4 19.3C9.9 19.3 11.1 18.6 11.7 17.6C11.5 19.5 10.6 21.1 8.8 22.3H15.2C13.4 21.1 12.5 19.5 12.3 17.6C12.9 18.6 14.1 19.3 15.6 19.3C18.1 19.3 20.5 17.4 20.5 14.3C20.5 9.6 12 1.5 12 1.5Z"
          />
        </svg>
      );
    case 'clubs':
      return (
        <svg viewBox="0 0 24 24" className={`suit-svg suit-svg--clubs ${className}`} aria-hidden="true">
          {/* 3 clearly separated rounded clover circles + crisp stem */}
          <circle cx="12" cy="6.6" r="4.3" fill="currentColor" />
          <circle cx="6.7" cy="13.6" r="4.2" fill="currentColor" />
          <circle cx="17.3" cy="13.6" r="4.2" fill="currentColor" />
          <path
            fill="currentColor"
            d="M12 11.2L10.4 16.5C10.1 18.6 9.3 20.7 8.1 22.3H15.9C14.7 20.7 13.9 18.6 13.6 16.5L12 11.2Z"
          />
        </svg>
      );
    case 'hearts':
      return (
        <svg viewBox="0 0 24 24" className={`suit-svg suit-svg--hearts ${className}`} aria-hidden="true">
          <path
            fill="currentColor"
            d="M12 21.6C12 21.6 2.8 14.9 2.8 8.7C2.8 5.4 5.3 3 8.3 3C10.1 3 11.4 3.9 12 5.3C12.6 3.9 13.9 3 15.7 3C18.7 3 21.2 5.4 21.2 8.7C21.2 14.9 12 21.6 12 21.6Z"
          />
        </svg>
      );
    case 'diamonds':
      return (
        <svg viewBox="0 0 24 24" className={`suit-svg suit-svg--diamonds ${className}`} aria-hidden="true">
          <path
            fill="currentColor"
            d="M12 1.6C14.1 6.1 17.5 9.8 21.2 12C17.5 14.2 14.1 17.9 12 22.4C9.9 17.9 6.5 14.2 2.8 12C6.5 9.8 9.9 6.1 12 1.6Z"
          />
        </svg>
      );
  }
};

// Classic playing card pip coordinates [x%, y%, inverted?]
const PIP_LAYOUTS: Partial<Record<Rank, [number, number, boolean?][]>> = {
  2: [
    [50, 22],
    [50, 78, true],
  ],
  3: [
    [50, 20],
    [50, 50],
    [50, 80, true],
  ],
  4: [
    [32, 22],
    [68, 22],
    [32, 78, true],
    [68, 78, true],
  ],
  5: [
    [32, 22],
    [68, 22],
    [50, 50],
    [32, 78, true],
    [68, 78, true],
  ],
  6: [
    [32, 20],
    [68, 20],
    [32, 50],
    [68, 50],
    [32, 80, true],
    [68, 80, true],
  ],
  7: [
    [32, 20],
    [68, 20],
    [50, 35],
    [32, 50],
    [68, 50],
    [32, 80, true],
    [68, 80, true],
  ],
  8: [
    [32, 19],
    [68, 19],
    [50, 34],
    [32, 50],
    [68, 50],
    [50, 66, true],
    [32, 81, true],
    [68, 81, true],
  ],
  9: [
    [32, 18],
    [68, 18],
    [32, 39],
    [68, 39],
    [50, 50],
    [32, 61, true],
    [68, 61, true],
    [32, 82, true],
    [68, 82, true],
  ],
  10: [
    [32, 18],
    [68, 18],
    [50, 29],
    [32, 39],
    [68, 39],
    [32, 61, true],
    [68, 61, true],
    [50, 71, true],
    [32, 82, true],
    [68, 82, true],
  ],
};

const COURT_TITLES: Partial<Record<Rank, { crest: string; label: string }>> = {
  11: { crest: '⚔', label: 'VALET' },
  12: { crest: '♛', label: 'DAME' },
  13: { crest: '♚', label: 'ROI' },
};

export const PlayingCard: React.FC<PlayingCardProps> = ({
  card,
  size = 'md',
  highlighted = false,
  dimmed = false,
  dealDelayMs = 0,
  dealFrom = 'shoe',
  className = '',
}) => {
  const isFaceUp = card !== null;
  const isRed = card ? card.suit === 'hearts' || card.suit === 'diamonds' : false;
  const rankLabel = card ? RANK_LABELS[card.rank] : '';
  const isCourt = card ? card.rank >= 11 && card.rank <= 13 : false;
  const isAce = card ? card.rank === 14 : false;
  const showFullPips = size === 'lg' || size === 'md';
  const pipCoords = card && showFullPips ? PIP_LAYOUTS[card.rank] : undefined;

  return (
    <div
      className={`playing-card playing-card--${size} deal-from-${dealFrom} ${
        isFaceUp ? 'is-face-up' : 'is-face-down'
      } ${highlighted ? 'is-highlighted' : ''} ${dimmed ? 'is-dimmed' : ''} ${className}`}
      style={{ animationDelay: `${dealDelayMs}ms` }}
    >
      <div className="playing-card__inner">
        {/* Card Back */}
        <div className="playing-card__face playing-card__back">
          <div className="card-back-frame">
            <div className="card-back-pattern" />
            <div className="card-back-emblem">
              <SuitIcon suit="spades" className="back-emblem-svg" />
            </div>
          </div>
        </div>

        {/* Card Front */}
        <div
          className={`playing-card__face playing-card__front ${
            isRed ? 'suit-red' : 'suit-black'
          } ${card ? `suit-${card.suit}` : ''}`}
        >
          <div className="card-linen-sheen" />
          {card && (
            <>
              <div className="card-corner card-corner--tl">
                <span className="card-rank">{rankLabel}</span>
                <SuitIcon suit={card.suit} className="card-suit-mini-svg" />
              </div>

              {isAce ? (
                <div className="card-center">
                  <div
                    className={`ace-emblem ${
                      card.suit === 'spades' ? 'ace-emblem--spades' : ''
                    }`}
                  >
                    <SuitIcon suit={card.suit} className="ace-suit-svg" />
                  </div>
                </div>
              ) : isCourt ? (
                <div className="card-center">
                  <div className="court-frame">
                    <span className="court-crest">{COURT_TITLES[card.rank]?.crest}</span>
                    <SuitIcon suit={card.suit} className="court-suit-svg" />
                    {size === 'lg' && (
                      <span className="court-label">{COURT_TITLES[card.rank]?.label}</span>
                    )}
                  </div>
                </div>
              ) : pipCoords ? (
                <div className="card-pips-field">
                  {pipCoords.map(([x, y, inv], idx) => (
                    <span
                      key={idx}
                      className={`card-pip ${inv ? 'is-inverted' : ''}`}
                      style={{ left: `${x}%`, top: `${y}%` }}
                    >
                      <SuitIcon suit={card.suit} className="pip-svg" />
                    </span>
                  ))}
                </div>
              ) : (
                <div className="card-center">
                  <SuitIcon suit={card.suit} className="card-suit-hero-svg" />
                </div>
              )}

              <div className="card-corner card-corner--br">
                <span className="card-rank">{rankLabel}</span>
                <SuitIcon suit={card.suit} className="card-suit-mini-svg" />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
