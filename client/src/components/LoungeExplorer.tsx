import React, { useState } from 'react';
import { BookOpen, Dices, Palette, RefreshCw } from 'lucide-react';
import type { Card, Rank, Suit } from '@shared/types';
import { PlayingCard } from './PlayingCard';

export type FeltTheme = 'emerald' | 'sapphire' | 'crimson' | 'obsidian';
export type CardBackTheme = 'crimson' | 'midnight' | 'emerald';

interface LoungeExplorerProps {
  feltTheme: FeltTheme;
  cardBackTheme: CardBackTheme;
  onFeltThemeChange: (t: FeltTheme) => void;
  onCardBackThemeChange: (t: CardBackTheme) => void;
}

interface HandExample {
  name: string;
  odds: string;
  desc: string;
  cards: Card[];
}

function mk(rank: Rank, suit: Suit): Card {
  const r =
    rank === 14 ? 'A' : rank === 13 ? 'K' : rank === 12 ? 'Q' : rank === 11 ? 'J' : String(rank);
  return { rank, suit, id: `${r}${suit[0]}` };
}

const HAND_RANKINGS: HandExample[] = [
  {
    name: 'Royal Flush',
    odds: '0.0032%',
    desc: 'A-K-Q-J-10 all of the same suit. Unbeatable.',
    cards: [mk(14, 'spades'), mk(13, 'spades'), mk(12, 'spades'), mk(11, 'spades'), mk(10, 'spades')],
  },
  {
    name: 'Straight Flush',
    odds: '0.0279%',
    desc: 'Five sequential cards of the same suit.',
    cards: [mk(9, 'hearts'), mk(8, 'hearts'), mk(7, 'hearts'), mk(6, 'hearts'), mk(5, 'hearts')],
  },
  {
    name: 'Four of a Kind',
    odds: '0.168%',
    desc: 'All four cards of the same rank plus one kicker.',
    cards: [mk(14, 'spades'), mk(14, 'hearts'), mk(14, 'diamonds'), mk(14, 'clubs'), mk(13, 'spades')],
  },
  {
    name: 'Full House',
    odds: '2.60%',
    desc: 'Three of a kind paired with a separate pair.',
    cards: [mk(13, 'spades'), mk(13, 'hearts'), mk(13, 'diamonds'), mk(10, 'clubs'), mk(10, 'spades')],
  },
  {
    name: 'Flush',
    odds: '3.03%',
    desc: 'Any five cards of the same suit, not in sequence.',
    cards: [mk(14, 'diamonds'), mk(11, 'diamonds'), mk(9, 'diamonds'), mk(6, 'diamonds'), mk(2, 'diamonds')],
  },
  {
    name: 'Straight',
    odds: '4.62%',
    desc: 'Five sequential cards of mixed suits.',
    cards: [mk(10, 'clubs'), mk(9, 'diamonds'), mk(8, 'hearts'), mk(7, 'spades'), mk(6, 'clubs')],
  },
  {
    name: 'Three of a Kind',
    odds: '4.83%',
    desc: 'Three cards of matching rank plus two kickers.',
    cards: [mk(12, 'spades'), mk(12, 'hearts'), mk(12, 'clubs'), mk(9, 'diamonds'), mk(4, 'spades')],
  },
  {
    name: 'Two Pair',
    odds: '23.5%',
    desc: 'Two different pairs plus the highest kicker.',
    cards: [mk(11, 'spades'), mk(11, 'hearts'), mk(8, 'diamonds'), mk(8, 'clubs'), mk(14, 'hearts')],
  },
  {
    name: 'One Pair',
    odds: '43.8%',
    desc: 'Two cards of the same rank plus three kickers.',
    cards: [mk(14, 'clubs'), mk(14, 'diamonds'), mk(12, 'spades'), mk(7, 'hearts'), mk(3, 'clubs')],
  },
  {
    name: 'High Card',
    odds: '17.4%',
    desc: 'When no hand is made, the highest card plays.',
    cards: [mk(14, 'spades'), mk(12, 'diamonds'), mk(9, 'clubs'), mk(6, 'hearts'), mk(2, 'spades')],
  },
];

const SUITS: Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];
const RANKS: Rank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

function dealPracticeCards(): { hole: Card[]; board: Card[] } {
  const deck: Card[] = [];
  for (const s of SUITS) {
    for (const r of RANKS) {
      deck.push(mk(r, s));
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return {
    hole: [deck[0], deck[1]],
    board: [deck[2], deck[3], deck[4], deck[5], deck[6]],
  };
}

function quickEvaluatePractice(cards: Card[]): string {
  const counts = new Map<number, number>();
  const suitCounts = new Map<Suit, number>();
  for (const c of cards) {
    counts.set(c.rank, (counts.get(c.rank) || 0) + 1);
    suitCounts.set(c.suit, (suitCounts.get(c.suit) || 0) + 1);
  }
  const freqs = Array.from(counts.values()).sort((a, b) => b - a);
  const hasFlush = Array.from(suitCounts.values()).some((v) => v >= 5);
  if (freqs[0] === 4) return 'Four of a Kind!';
  if (freqs[0] === 3 && freqs[1] >= 2) return 'Full House!';
  if (hasFlush) return 'Flush!';
  if (freqs[0] === 3) return 'Three of a Kind';
  if (freqs[0] === 2 && freqs[1] === 2) return 'Two Pair';
  if (freqs[0] === 2) return 'One Pair';
  const high = Math.max(...cards.map((c) => c.rank));
  const label = high === 14 ? 'Ace' : high === 13 ? 'King' : high === 12 ? 'Queen' : high === 11 ? 'Jack' : String(high);
  return `${label} High`;
}

export const LoungeExplorer: React.FC<LoungeExplorerProps> = ({
  feltTheme,
  cardBackTheme,
  onFeltThemeChange,
  onCardBackThemeChange,
}) => {
  const [subTab, setSubTab] = useState<'rankings' | 'practice' | 'themes'>('rankings');
  const [selectedHandIdx, setSelectedHandIdx] = useState(0);
  const [practice, setPractice] = useState(() => dealPracticeCards());
  const [revealedBoard, setRevealedBoard] = useState(3);

  const selectedHand = HAND_RANKINGS[selectedHandIdx];
  const visiblePracticeCards = [...practice.hole, ...practice.board.slice(0, revealedBoard)];

  const handleDealNewPractice = () => {
    setPractice(dealPracticeCards());
    setRevealedBoard(3);
  };

  return (
    <section className="lobby-card lounge-explorer-card">
      <div className="explorer-header">
        <div className="explorer-tabs">
          <button
            className={`explorer-tab ${subTab === 'rankings' ? 'is-active' : ''}`}
            onClick={() => setSubTab('rankings')}
          >
            <BookOpen size={14} />
            <span>Hand Rankings</span>
          </button>
          <button
            className={`explorer-tab ${subTab === 'practice' ? 'is-active' : ''}`}
            onClick={() => setSubTab('practice')}
          >
            <Dices size={14} />
            <span>Warm-Up Flop</span>
          </button>
          <button
            className={`explorer-tab ${subTab === 'themes' ? 'is-active' : ''}`}
            onClick={() => setSubTab('themes')}
          >
            <Palette size={14} />
            <span>Table &amp; Deck Studio</span>
          </button>
        </div>
      </div>

      {subTab === 'rankings' && (
        <div className="rankings-explorer">
          <div className="rankings-pills">
            {HAND_RANKINGS.map((h, idx) => (
              <button
                key={h.name}
                className={`ranking-pill ${selectedHandIdx === idx ? 'is-active' : ''}`}
                onClick={() => setSelectedHandIdx(idx)}
              >
                <span className="ranking-num">#{idx + 1}</span>
                <span>{h.name}</span>
              </button>
            ))}
          </div>

          <div className="ranking-showcase">
            <div className="ranking-showcase-meta">
              <div>
                <h3 className="ranking-showcase-title">{selectedHand.name}</h3>
                <p className="ranking-showcase-desc">{selectedHand.desc}</p>
              </div>
              <span className="ranking-odds-badge">7-Card Odds: {selectedHand.odds}</span>
            </div>
            <div className="ranking-cards-row">
              {selectedHand.cards.map((card, i) => (
                <PlayingCard
                  key={`${selectedHand.name}-${card.id}`}
                  card={card}
                  size="sm"
                  dealDelayMs={i * 55}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === 'practice' && (
        <div className="practice-trainer">
          <div className="practice-top">
            <div>
              <span className="practice-label">CURRENT HAND READ</span>
              <div className="practice-readout">
                {quickEvaluatePractice(visiblePracticeCards)}
              </div>
            </div>
            <div className="practice-controls">
              {revealedBoard < 5 && (
                <button
                  className="topbar-btn"
                  onClick={() => setRevealedBoard((v) => Math.min(5, v + 1))}
                >
                  <span>Deal {revealedBoard === 3 ? 'Turn' : 'River'}</span>
                </button>
              )}
              <button className="btn-casino btn-casino--gold btn-sm" onClick={handleDealNewPractice}>
                <RefreshCw size={13} />
                <span>New Hand</span>
              </button>
            </div>
          </div>

          <div className="practice-table-strip">
            <div className="practice-group">
              <span className="practice-group-label">YOUR HOLE CARDS</span>
              <div className="practice-cards">
                {practice.hole.map((c, i) => (
                  <PlayingCard key={`h-${c.id}`} card={c} size="sm" dealDelayMs={i * 70} />
                ))}
              </div>
            </div>
            <div className="practice-divider" />
            <div className="practice-group">
              <span className="practice-group-label">COMMUNITY BOARD</span>
              <div className="practice-cards">
                {practice.board.map((c, i) => (
                  <PlayingCard
                    key={`b-${c.id}-${i < revealedBoard}`}
                    card={i < revealedBoard ? c : null}
                    size="sm"
                    dealDelayMs={i * 60}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'themes' && (
        <div className="theme-studio">
          <div className="theme-section">
            <span className="practice-group-label">CASINO BAIZE FELT COLOR</span>
            <div className="theme-swatches">
              {(
                [
                  { id: 'emerald', name: 'Monte Carlo Emerald', color: '#11583a' },
                  { id: 'sapphire', name: 'Bellagio Sapphire', color: '#133e6e' },
                  { id: 'crimson', name: 'VIP Burgundy', color: '#6b1526' },
                  { id: 'obsidian', name: 'Midnight Velvet', color: '#1e2430' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  className={`theme-swatch ${feltTheme === t.id ? 'is-selected' : ''}`}
                  onClick={() => onFeltThemeChange(t.id)}
                >
                  <span className="swatch-dot" style={{ background: t.color }} />
                  <span>{t.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="theme-section">
            <span className="practice-group-label">DECK CARD BACK DESIGN</span>
            <div className="theme-swatches">
              {(
                [
                  { id: 'crimson', name: 'Royal Crimson', color: '#8b1425' },
                  { id: 'midnight', name: 'Obsidian Gold', color: '#151b28' },
                  { id: 'emerald', name: 'Emerald Filigree', color: '#0f4c32' },
                ] as const
              ).map((b) => (
                <button
                  key={b.id}
                  className={`theme-swatch ${cardBackTheme === b.id ? 'is-selected' : ''}`}
                  onClick={() => onCardBackThemeChange(b.id)}
                >
                  <span className="swatch-dot" style={{ background: b.color }} />
                  <span>{b.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
