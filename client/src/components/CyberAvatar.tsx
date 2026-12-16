import React from 'react';
import {
  Cpu,
  Crown,
  Diamond,
  Flame,
  Hexagon,
  Orbit,
  Shield,
  Sparkles,
  Spade,
  Zap,
} from 'lucide-react';

export interface EmblemOption {
  id: string;
  label: string;
  accent: string;
}

export const PLAYER_EMBLEMS: EmblemOption[] = [
  { id: 'crest-apex', label: 'Apex', accent: 'from-cyan-400 to-blue-600' },
  { id: 'crest-spade', label: 'Ace', accent: 'from-slate-100 to-slate-400' },
  { id: 'crest-crown', label: 'Sovereign', accent: 'from-amber-300 to-amber-600' },
  { id: 'crest-prism', label: 'Prism', accent: 'from-violet-400 to-fuchsia-600' },
  { id: 'crest-orbit', label: 'Orbital', accent: 'from-teal-300 to-emerald-500' },
  { id: 'crest-volt', label: 'Volt', accent: 'from-sky-300 to-indigo-500' },
  { id: 'crest-nova', label: 'Nova', accent: 'from-rose-400 to-orange-500' },
  { id: 'crest-cyber', label: 'Matrix', accent: 'from-emerald-300 to-cyan-500' },
];

interface CyberAvatarProps {
  avatar: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  xs: { box: 'w-6 h-6', icon: 12 },
  sm: { box: 'w-8 h-8', icon: 15 },
  md: { box: 'w-11 h-11', icon: 19 },
  lg: { box: 'w-16 h-16', icon: 28 },
};

export const CyberAvatar: React.FC<CyberAvatarProps> = ({
  avatar,
  size = 'md',
  className = '',
}) => {
  const { box, icon } = SIZE_MAP[size];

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
      default:
        return <Hexagon size={icon} strokeWidth={2} className="text-cyan-200" />;
    }
  };

  return (
    <div
      className={`relative inline-flex items-center justify-center rounded-full bg-gradient-to-b from-white/[0.12] to-white/[0.02] border border-white/15 shadow-[inset_0_1px_1px_rgba(255,255,255,0.28),0_4px_14px_rgba(0,0,0,0.6)] overflow-hidden shrink-0 ${box} ${className}`}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,rgba(56,189,248,0.18),transparent_65%)] pointer-events-none" />
      <span className="relative z-10 flex items-center justify-center">{renderGlyph()}</span>
      <Sparkles size={0} className="hidden" />
    </div>
  );
};
