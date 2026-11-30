import React, { useEffect, useState } from 'react';
import { Crown } from 'lucide-react';

interface LoadingScreenProps {
  message?: string;
  onComplete?: () => void;
  durationMs?: number;
}

const LOADING_STEPS = [
  'Inspecting 52-card linen deck...',
  'Preparing full-scale emerald baize & mahogany rail...',
  'Calibrating live chip ledger & elimination engine...',
  'Connecting to Royal Club live dealer...',
];

const ROYAL_FLUSH = [
  { rank: '10', suit: '♠' },
  { rank: 'J', suit: '♠' },
  { rank: 'Q', suit: '♠' },
  { rank: 'K', suit: '♠' },
  { rank: 'A', suit: '♠' },
];

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  message,
  onComplete,
  durationMs = 2100,
}) => {
  const [progress, setProgress] = useState(0);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const start = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const ratio = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - ratio, 2.3);
      setProgress(Math.round(eased * 100));

      if (ratio < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        setFading(true);
        setTimeout(() => {
          onComplete?.();
        }, 420);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [durationMs, onComplete]);

  const stepIndex = Math.min(
    LOADING_STEPS.length - 1,
    Math.floor((progress / 100) * LOADING_STEPS.length)
  );

  return (
    <div className={`loading-screen ${fading ? 'is-fading' : ''}`}>
      <div className="loading-spotlight" />
      <div className="loading-rays" />
      <div className="loading-vignette" />

      <div className="loading-stage">
        {/* Full 5-Card Royal Flush Animated Fan */}
        <div className="loading-cards-fan loading-cards-fan--royal">
          {ROYAL_FLUSH.map((c, idx) => (
            <div key={c.rank} className={`loading-card loading-royal--${idx + 1}`}>
              <span className="lc-rank">{c.rank}</span>
              <span className="lc-suit suit-black">{c.suit}</span>
            </div>
          ))}
        </div>

        <div className="loading-brand">
          <div className="loading-crest">
            <Crown size={24} />
          </div>
          <h1 className="loading-title">ROYAL CLUB</h1>
          <p className="loading-subtitle">MONTE CARLO • NO-LIMIT TEXAS HOLD&apos;EM</p>
        </div>

        <div className="loading-progress-wrap">
          <div className="loading-bar-track">
            <div className="loading-bar-fill" style={{ width: `${progress}%` }} />
          </div>
          <div className="loading-meta">
            <span className="loading-status">
              {message || LOADING_STEPS[stepIndex]}
            </span>
            <span className="loading-pct">{progress}%</span>
          </div>
        </div>
      </div>
    </div>
  );
};
