import React from 'react';
import {
  Anchor,
  Compass,
  Cpu,
  Crosshair,
  Crown,
  Diamond,
  Eye,
  Flame,
  Ghost,
  Hexagon,
  Moon,
  Orbit,
  Shield,
  Skull,
  Spade,
  Swords,
  Zap,
} from 'lucide-react';
import type { AvatarFrameId } from '@shared/types';
import { getFrameSpec } from '../types/playerProfile';

export interface EmblemOption {
  id: string;
  label: string;
  accent: string;
}

export const PLAYER_EMBLEMS: EmblemOption[] = [
  { id: 'crest-apex', label: 'Apex Shield', accent: 'from-cyan-400 to-blue-600' },
  { id: 'crest-spade', label: 'Royal Spade', accent: 'from-slate-100 to-slate-400' },
  { id: 'crest-crown', label: 'Sovereign', accent: 'from-amber-300 to-amber-600' },
  { id: 'crest-prism', label: 'Prism Gem', accent: 'from-violet-400 to-fuchsia-600' },
  { id: 'crest-orbit', label: 'Orbital', accent: 'from-teal-300 to-emerald-500' },
  { id: 'crest-volt', label: 'Volt Strike', accent: 'from-sky-300 to-indigo-500' },
  { id: 'crest-nova', label: 'Nova Flame', accent: 'from-rose-400 to-orange-500' },
  { id: 'crest-cyber', label: 'Matrix Core', accent: 'from-emerald-300 to-cyan-500' },
  { id: 'crest-swords', label: 'Duelist', accent: 'from-red-400 to-amber-500' },
  { id: 'crest-sniper', label: 'Deadeye', accent: 'from-cyan-300 to-teal-500' },
  { id: 'crest-phantom', label: 'Phantom', accent: 'from-indigo-300 to-purple-600' },
  { id: 'crest-reaper', label: 'Reaper', accent: 'from-rose-400 to-red-700' },
  { id: 'crest-eclipse', label: 'Eclipse', accent: 'from-amber-200 to-indigo-500' },
  { id: 'crest-oracle', label: 'Oracle Eye', accent: 'from-fuchsia-300 to-cyan-400' },
  { id: 'crest-navigator', label: 'Navigator', accent: 'from-sky-300 to-emerald-400' },
  { id: 'crest-anchor', label: 'Ironclad', accent: 'from-slate-300 to-cyan-500' },
];

interface CyberAvatarProps {
  avatar: string;
  frame?: AvatarFrameId;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_MAP = {
  xs: { box: 'w-6 h-6', icon: 12 },
  sm: { box: 'w-8 h-8', icon: 15 },
  md: { box: 'w-11 h-11', icon: 19 },
  lg: { box: 'w-16 h-16', icon: 28 },
  xl: { box: 'w-20 h-20', icon: 34 },
};

export const CyberAvatar: React.FC<CyberAvatarProps> = ({
  avatar,
  frame,
  size = 'md',
  className = '',
}) => {
  const { box, icon } = SIZE_MAP[size];
  const frameSpec = frame ? getFrameSpec(frame) : null;

  const renderGlyph = () => {
    switch (avatar) {
      case 'crest-apex':
      case '🎩':
        return <Shield size={icon} strokeWidth={2} className="text-cyan-300 drop-shadow-[0_0_8px_rgba(34,211,238,0.7)]" />;
      case 'crest-spade':
      case '♠️':
        return <Spade size={icon} strokeWidth={2} className="text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.55)]" />;
      case 'crest-crown':
      case '👑':
        return <Crown size={icon} strokeWidth={2} className="text-amber-300 drop-shadow-[0_0_8px_rgba(252,211,77,0.65)]" />;
      case 'crest-prism':
      case '💎':
        return <Diamond size={icon} strokeWidth={2} className="text-violet-300 drop-shadow-[0_0_8px_rgba(196,181,253,0.7)]" />;
      case 'crest-orbit':
      case '🦅':
        return <Orbit size={icon} strokeWidth={2} className="text-emerald-300 drop-shadow-[0_0_8px_rgba(110,231,183,0.65)]" />;
      case 'crest-volt':
      case '🍸':
        return <Zap size={icon} strokeWidth={2} className="text-sky-300 drop-shadow-[0_0_8px_rgba(125,211,252,0.7)]" />;
      case 'crest-nova':
      case '🔥':
        return <Flame size={icon} strokeWidth={2} className="text-rose-300 drop-shadow-[0_0_8px_rgba(253,164,175,0.7)]" />;
      case 'crest-cyber':
      case '🃏':
        return <Cpu size={icon} strokeWidth={2} className="text-teal-300 drop-shadow-[0_0_8px_rgba(94,234,212,0.7)]" />;
      case 'crest-swords':
        return <Swords size={icon} strokeWidth={2} className="text-orange-300 drop-shadow-[0_0_8px_rgba(251,146,60,0.75)]" />;
      case 'crest-sniper':
        return <Crosshair size={icon} strokeWidth={2} className="text-cyan-200 drop-shadow-[0_0_8px_rgba(103,232,249,0.75)]" />;
      case 'crest-phantom':
        return <Ghost size={icon} strokeWidth={2} className="text-indigo-300 drop-shadow-[0_0_8px_rgba(165,180,252,0.75)]" />;
      case 'crest-reaper':
        return <Skull size={icon} strokeWidth={2} className="text-rose-400 drop-shadow-[0_0_8px_rgba(251,113,133,0.75)]" />;
      case 'crest-eclipse':
        return <Moon size={icon} strokeWidth={2} className="text-amber-200 drop-shadow-[0_0_8px_rgba(253,230,138,0.7)]" />;
      case 'crest-oracle':
        return <Eye size={icon} strokeWidth={2} className="text-fuchsia-300 drop-shadow-[0_0_8px_rgba(240,171,252,0.75)]" />;
      case 'crest-navigator':
        return <Compass size={icon} strokeWidth={2} className="text-emerald-300 drop-shadow-[0_0_8px_rgba(110,231,183,0.7)]" />;
      case 'crest-anchor':
        return <Anchor size={icon} strokeWidth={2} className="text-slate-200 drop-shadow-[0_0_8px_rgba(226,232,240,0.65)]" />;
      default:
        return <Hexagon size={icon} strokeWidth={2} className="text-cyan-200" />;
    }
  };

  return (
    <div
      className={`relative inline-flex items-center justify-center rounded-full bg-gradient-to-b from-white/[0.14] to-white/[0.03] border border-white/15 shadow-[inset_0_1px_1px_rgba(255,255,255,0.28),0_4px_14px_rgba(0,0,0,0.6)] overflow-hidden shrink-0 ${box} ${
        frameSpec ? frameSpec.ringStyle : ''
      } ${className}`}
    >
      {frame === 'royal_prism' && (
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-35 animate-[spin_6s_linear_infinite]"
          style={{
            background:
              'conic-gradient(from 0deg, #22d3ee, #a855f7, #f43f5e, #fbbf24, #22d3ee)',
          }}
        />
      )}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,rgba(56,189,248,0.2),transparent_68%)] pointer-events-none" />
      <span className="relative z-10 flex items-center justify-center">{renderGlyph()}</span>
    </div>
  );
};
