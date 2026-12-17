import React, { useEffect, useRef } from 'react';

interface SpatialBackdropProps {
  accent?:
    | 'cyan'
    | 'emerald'
    | 'sapphire'
    | 'crimson'
    | 'obsidian'
    | 'amber'
    | 'rose'
    | 'violet';
  showParticles?: boolean;
}

interface SuitParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  rot: number;
  vRot: number;
  suit: string;
  depth: number;
}

const ACCENT_PALETTES = {
  cyan: { primary: [34, 211, 238], secondary: [99, 102, 241] },
  emerald: { primary: [16, 185, 129], secondary: [34, 211, 238] },
  sapphire: { primary: [56, 189, 248], secondary: [129, 140, 248] },
  crimson: { primary: [244, 63, 94], secondary: [245, 158, 11] },
  obsidian: { primary: [148, 163, 184], secondary: [56, 189, 248] },
  amber: { primary: [251, 191, 36], secondary: [249, 115, 22] },
  rose: { primary: [251, 113, 133], secondary: [236, 72, 153] },
  violet: { primary: [167, 139, 250], secondary: [99, 102, 241] },
} as const;

const SUIT_GLYPHS = ['♠', '♥', '♦', '♣'];

export const SpatialBackdrop: React.FC<SpatialBackdropProps> = ({
  accent = 'cyan',
  showParticles = true,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0.5,
    y: 0.4,
    active: false,
  });

  useEffect(() => {
    if (!showParticles) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette = ACCENT_PALETTES[accent] ?? ACCENT_PALETTES.cyan;
    const [pr, pg, pb] = palette.primary;
    const [sr, sg, sb] = palette.secondary;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const particles: SuitParticle[] = Array.from({ length: 34 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.28,
      vy: -0.14 - Math.random() * 0.25,
      size: 10 + Math.random() * 14,
      alpha: 0.08 + Math.random() * 0.16,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.008,
      suit: SUIT_GLYPHS[i % 4],
      depth: 0.5 + Math.random() * 1.1,
    }));

    const onMove = (e: PointerEvent) => {
      pointerRef.current = {
        x: e.clientX,
        y: e.clientY,
        active: true,
      };
    };
    const onLeave = () => {
      pointerRef.current.active = false;
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerleave', onLeave);

    let rafId = 0;
    let tick = 0;

    const render = () => {
      tick += 0.012;
      ctx.clearRect(0, 0, width, height);

      const mx = pointerRef.current.active ? pointerRef.current.x : width * (0.5 + Math.sin(tick * 0.6) * 0.12);
      const my = pointerRef.current.active ? pointerRef.current.y : height * (0.36 + Math.cos(tick * 0.5) * 0.06);

      // Ambient Cursor-Tracking Fluid Volumetric Halo
      const halo = ctx.createRadialGradient(mx, my, 12, mx, my, Math.max(width, height) * 0.42);
      halo.addColorStop(0, `rgba(${pr}, ${pg}, ${pb}, 0.15)`);
      halo.addColorStop(0.45, `rgba(${sr}, ${sg}, ${sb}, 0.06)`);
      halo.addColorStop(1, 'rgba(4, 5, 10, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, width, height);

      // Kinetic Orbital Arena Arcs behind focal region
      const cx = width * 0.5;
      const cy = height * 0.44;
      const baseR = Math.min(width, height) * 0.34;
      ctx.save();
      ctx.translate(cx, cy);

      ctx.strokeStyle = `rgba(${pr}, ${pg}, ${pb}, 0.11)`;
      ctx.lineWidth = 1;
      ctx.setLineDash([14, 18]);
      ctx.beginPath();
      ctx.arc(0, 0, baseR, tick * 0.28, tick * 0.28 + Math.PI * 1.65);
      ctx.stroke();

      ctx.strokeStyle = `rgba(${sr}, ${sg}, ${sb}, 0.09)`;
      ctx.setLineDash([6, 22]);
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 1.24, -tick * 0.22, -tick * 0.22 + Math.PI * 1.5);
      ctx.stroke();
      ctx.restore();

      // Update & draw holographic suit glyphs + magnetic proximity filaments
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (const p of particles) {
        p.x += p.vx * p.depth;
        p.y += p.vy * p.depth;
        p.rot += p.vRot;

        const dx = mx - p.x;
        const dy = my - p.y;
        const dist = Math.hypot(dx, dy);

        if (dist < 190 && dist > 1) {
          const strength = (1 - dist / 190) * 0.45;
          p.x -= (dx / dist) * strength;
          p.y -= (dy / dist) * strength;

          // Subtle Neon Proximity Tether Line
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(mx, my);
          ctx.strokeStyle = `rgba(${pr}, ${pg}, ${pb}, ${(1 - dist / 190) * 0.14})`;
          ctx.lineWidth = 0.75;
          ctx.stroke();
        }

        if (p.y < -30) {
          p.y = height + 30;
          p.x = Math.random() * width;
        }
        if (p.x < -30) p.x = width + 30;
        if (p.x > width + 30) p.x = -30;

        const glowBoost = dist < 210 ? (1 - dist / 210) * 0.28 : 0;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.font = `${Math.round(p.size)}px "Space Grotesk", sans-serif`;
        const isRed = p.suit === '♥' || p.suit === '♦';
        ctx.fillStyle = isRed
          ? `rgba(${sr}, ${sg}, ${sb}, ${p.alpha + glowBoost})`
          : `rgba(${pr}, ${pg}, ${pb}, ${p.alpha + glowBoost})`;
        ctx.fillText(p.suit, 0, 0);
        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerleave', onLeave);
    };
  }, [accent, showParticles]);

  const floorLineColor =
    accent === 'crimson' || accent === 'rose'
      ? 'rgba(244, 63, 94, 0.22)'
      : accent === 'amber'
      ? 'rgba(251, 191, 36, 0.22)'
      : accent === 'violet'
      ? 'rgba(167, 139, 250, 0.22)'
      : accent === 'emerald'
      ? 'rgba(16, 185, 129, 0.22)'
      : accent === 'sapphire'
      ? 'rgba(56, 189, 248, 0.22)'
      : 'rgba(34, 211, 238, 0.2)';

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0 bg-[#03050a]">
      {/* Architectural Deep Stage Atmospheric Lighting */}
      <div
        className="absolute inset-0"
        style={{
          background: `
            radial-gradient(60% 45% at 50% 8%, rgba(99, 102, 241, 0.14) 0%, transparent 72%),
            radial-gradient(75% 55% at 50% 100%, rgba(15, 23, 42, 0.92) 0%, #03050a 78%)
          `,
        }}
      />

      {/* 3D Vanishing-Point Cyber Arena Floor */}
      <div
        className="absolute inset-x-[-20%] bottom-[-8%] h-[52vh] opacity-55"
        style={{
          transform: 'perspective(820px) rotateX(68deg)',
          transformOrigin: '50% 100%',
          backgroundImage: `
            linear-gradient(to right, ${floorLineColor} 1px, transparent 1px),
            linear-gradient(to bottom, ${floorLineColor} 1px, transparent 1px)
          `,
          backgroundSize: '84px 64px',
          maskImage: 'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.95) 55%, black 100%)',
          WebkitMaskImage:
            'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.95) 55%, black 100%)',
          animation: 'cyberFloorDrift 16s linear infinite',
        }}
      />

      {/* Horizon Laser Seam */}
      <div
        className="absolute top-[48%] inset-x-0 h-px opacity-30"
        style={{
          background: `linear-gradient(90deg, transparent 5%, ${floorLineColor} 50%, transparent 95%)`,
        }}
      />

      {/* Interactive 60fps Particle Suit Constellations & Fluid Cursor Halo */}
      {showParticles && (
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
      )}

      {/* Top Horizon Trim */}
      <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-cyan-400/40 to-transparent" />
    </div>
  );
};
