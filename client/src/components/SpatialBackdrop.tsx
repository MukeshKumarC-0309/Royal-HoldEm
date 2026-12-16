import React, { useEffect, useState } from 'react';

interface SpatialBackdropProps {
  accent?: 'cyan' | 'emerald' | 'sapphire' | 'crimson' | 'obsidian';
}

export const SpatialBackdrop: React.FC<SpatialBackdropProps> = ({
  accent = 'cyan',
}) => {
  const [mouse, setMouse] = useState({ x: 50, y: 38 });

  useEffect(() => {
    let raf = 0;
    const onMove = (e: MouseEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        setMouse({
          x: Math.round((e.clientX / window.innerWidth) * 100),
          y: Math.round((e.clientY / window.innerHeight) * 100),
        });
      });
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('mousemove', onMove);
    };
  }, []);

  const auraColor =
    accent === 'emerald'
      ? 'rgba(16, 185, 129, 0.14)'
      : accent === 'sapphire'
      ? 'rgba(56, 189, 248, 0.16)'
      : accent === 'crimson'
      ? 'rgba(244, 63, 94, 0.15)'
      : accent === 'obsidian'
      ? 'rgba(148, 163, 184, 0.12)'
      : 'rgba(34, 211, 238, 0.14)';

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0 bg-[#040509]">
      {/* Deep Titanium Mesh Gradient */}
      <div
        className="absolute inset-0 transition-[background] duration-500"
        style={{
          background: `
            radial-gradient(65% 55% at ${mouse.x}% ${mouse.y}%, ${auraColor} 0%, transparent 65%),
            radial-gradient(50% 45% at 50% 10%, rgba(99, 102, 241, 0.12) 0%, transparent 70%),
            radial-gradient(60% 50% at 50% 100%, rgba(6, 182, 212, 0.08) 0%, transparent 75%)
          `,
        }}
      />

      {/* Precision Cyber Micro-Grid with Radial Mask */}
      <div
        className="absolute inset-0 opacity-[0.22]"
        style={{
          backgroundImage:
            'radial-gradient(rgba(148, 163, 184, 0.45) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          maskImage:
            'radial-gradient(ellipse 75% 70% at 50% 45%, black 25%, transparent 85%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 75% 70% at 50% 45%, black 25%, transparent 85%)',
        }}
      />

      {/* Subtle Cyber Horizon Light Beam */}
      <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-cyan-400/35 to-transparent" />

      {/* Ultra-fine Film Grain Overlay */}
      <div
        className="absolute inset-0 opacity-[0.035] mix-blend-overlay"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 140 140' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
        }}
      />
    </div>
  );
};
