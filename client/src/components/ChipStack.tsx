import React, { useMemo } from 'react';

interface ChipStackProps {
  amount: number;
  size?: 'sm' | 'md';
  label?: string;
  className?: string;
}

interface ChipDenom {
  value: number;
  primary: string;
  accent: string;
  rim: string;
}

const DENOMS: ChipDenom[] = [
  { value: 5000, primary: '#d4af37', accent: '#fff4c2', rim: '#8f6b11' }, // Gold
  { value: 1000, primary: '#6c2bd9', accent: '#e9d8fd', rim: '#3b1278' }, // Purple
  { value: 500, primary: '#1e222a', accent: '#f3d179', rim: '#0d0f13' },  // Obsidian
  { value: 100, primary: '#147a4c', accent: '#f5f5f0', rim: '#0a4a2d' },  // Emerald
  { value: 50, primary: '#1d5bbf', accent: '#e8f1ff', rim: '#0f3473' },   // Cobalt
  { value: 25, primary: '#b82534', accent: '#fdf2f2', rim: '#6e111b' },   // Crimson
  { value: 5, primary: '#ebe6dc', accent: '#b82534', rim: '#b5ada0' },    // Ivory
];

function decomposeChips(amount: number): ChipDenom[] {
  let rem = Math.max(0, Math.floor(amount));
  const chips: ChipDenom[] = [];
  for (const denom of DENOMS) {
    while (rem >= denom.value && chips.length < 9) {
      chips.push(denom);
      rem -= denom.value;
    }
  }
  if (chips.length === 0 && amount > 0) {
    chips.push(DENOMS[DENOMS.length - 1]);
  }
  return chips;
}

export const ChipStack: React.FC<ChipStackProps> = ({
  amount,
  size = 'sm',
  label,
  className = '',
}) => {
  const chips = useMemo(() => decomposeChips(amount), [amount]);
  if (amount <= 0) return null;

  const chipW = size === 'md' ? 28 : 22;
  const chipH = size === 'md' ? 18 : 14;
  const stepY = size === 'md' ? 4 : 3;

  return (
    <div className={`chip-stack chip-stack--${size} ${className}`}>
      <div
        className="chip-stack__pile"
        style={{
          width: chipW,
          height: chipH + (chips.length - 1) * stepY,
        }}
      >
        {chips.map((chip, idx) => (
          <svg
            key={`${chip.value}-${idx}`}
            className="casino-chip-svg"
            width={chipW}
            height={chipH + 4}
            viewBox="0 0 28 22"
            style={{ bottom: idx * stepY }}
          >
            {/* 3D Chip Edge */}
            <ellipse cx="14" cy="12.5" rx="12.5" ry="7.5" fill={chip.rim} />
            {/* Chip Top Surface */}
            <ellipse cx="14" cy="9.5" rx="12.5" ry="7.2" fill={chip.primary} />
            {/* Edge Spots */}
            <path
              d="M3.2 8.2 L6.8 8.8 M24.8 8.2 L21.2 8.8 M14 2.4 L14 4.8 M14 14.2 L14 16.5 M6.8 4.4 L8.8 5.9 M21.2 4.4 L19.2 5.9"
              stroke={chip.accent}
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            {/* Inner Inlay Ring */}
            <ellipse
              cx="14"
              cy="9.5"
              rx="7.5"
              ry="4.2"
              fill="none"
              stroke={chip.accent}
              strokeWidth="0.9"
              strokeDasharray="2.2 1.8"
              opacity="0.85"
            />
            <ellipse cx="14" cy="9.5" rx="5.2" ry="2.8" fill={chip.accent} opacity="0.22" />
          </svg>
        ))}
      </div>
      <span className="chip-stack__amount">
        {label ? `${label} ` : ''}${amount.toLocaleString()}
      </span>
    </div>
  );
};
