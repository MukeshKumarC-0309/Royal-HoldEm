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

const SUIT_SYMBOLS: Record<Suit, string> = {
  spades: '♠',
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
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
  const suitSymbol = card ? SUIT_SYMBOLS[card.suit] : '';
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
        {/* Card Back: Ornate Royal Crimson & Antique Gold Guilloche */}
        <div className="playing-card__face playing-card__back">
          <div className="card-back-frame">
            <div className="card-back-pattern" />
            <div className="card-back-emblem">
              <span>♠</span>
            </div>
          </div>
        </div>

        {/* Card Front: Authentic Linen-Stock Casino Playing Card */}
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
                <span className="card-suit-mini">{suitSymbol}</span>
              </div>

              {isAce ? (
                <div className="card-center">
                  <div
                    className={`ace-emblem ${
                      card.suit === 'spades' ? 'ace-emblem--spades' : ''
                    }`}
                  >
                    <span className="ace-suit-symbol">{suitSymbol}</span>
                  </div>
                </div>
              ) : isCourt ? (
                <div className="card-center">
                  <div className="court-frame">
                    <span className="court-crest">{COURT_TITLES[card.rank]?.crest}</span>
                    <span className="court-suit">{suitSymbol}</span>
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
                      {suitSymbol}
                    </span>
                  ))}
                </div>
              ) : (
                <div className="card-center">
                  <span className="card-suit-hero">{suitSymbol}</span>
                </div>
              )}

              <div className="card-corner card-corner--br">
                <span className="card-rank">{rankLabel}</span>
                <span className="card-suit-mini">{suitSymbol}</span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
