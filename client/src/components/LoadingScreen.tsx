import React, { useEffect, useState } from 'react';
import { Crown } from 'lucide-react';

interface LoadingScreenProps {
  message?: string;
  onComplete?: () => void;
  durationMs?: number;
}

const LOADING_STEPS = [
  'Inspecting 52-card linen deck...',
  'Preparing emerald baize & mahogany rail...',
  'Calibrating live chip ledger & blinds...',
  'Connecting to Royal Club live dealer...',
];

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  message,
  onComplete,
  durationMs = 1900,
}) => {
  const [progress, setProgress] = useState(0);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const start = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const ratio = Math.min(1, elapsed / durationMs);
      // Smooth ease-out curve
      const eased = 1 - Math.pow(1 - ratio, 2.4);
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
      <div className="loading-vignette" />

      <div className="loading-stage">
        {/* Animated 3D Shuffling Card Fan */}
        <div className="loading-cards-fan">
          <div className="loading-card loading-card--1">
            <span className="lc-rank">A</span>
            <span className="lc-suit suit-black">♠</span>
          </div>
          <div className="loading-card loading-card--2">
            <span className="lc-rank">K</span>
            <span className="lc-suit suit-red">♥</span>
          </div>
          <div className="loading-card loading-card--3">
            <span className="lc-rank">Q</span>
            <span className="lc-suit suit-black">♣</span>
          </div>
          <div className="loading-card loading-card--4">
            <span className="lc-rank">J</span>
            <span className="lc-suit suit-red">♦</span>
          </div>
        </div>

        <div className="loading-brand">
          <div className="loading-crest">
            <Crown size={22} />
          </div>
          <h1 className="loading-title">ROYAL CLUB</h1>
          <p className="loading-subtitle">MONTE CARLO • PRIVATE HOLD&apos;EM SALON</p>
        </div>

        <div className="loading-progress-wrap">
          <div className="loading-bar-track">
            <div
              className="loading-bar-fill"
              style={{ width: `${progress}%` }}
            />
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
