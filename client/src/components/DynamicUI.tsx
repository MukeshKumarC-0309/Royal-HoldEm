import React, { useRef, useState } from 'react';
import { motion, useMotionTemplate, useMotionValue, useSpring } from 'framer-motion';

interface MagneticButtonProps {
  children: React.ReactNode;
  className?: string;
  strength?: number;
}

/**
 * Top-rated dynamic interaction: magnetic spring physics button wrapper
 * that pulls subtly toward the user's cursor and snaps back on release.
 */
export const MagneticButton: React.FC<MagneticButtonProps> = ({
  children,
  className = '',
  strength = 0.24,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 320, damping: 20, mass: 0.5 });
  const springY = useSpring(y, { stiffness: 320, damping: 20, mass: 0.5 });

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    x.set(dx * strength);
    y.set(dy * strength);
  };

  const handleLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      style={{ x: springX, y: springY }}
      className={`inline-flex ${className}`}
    >
      {children}
    </motion.div>
  );
};

interface SpotlightBentoCardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  tilt?: boolean;
  spotlightColor?: string;
}

/**
 * Interactive Spotlight Bento Card: tracks cursor coordinates smoothly via
 * MotionValues to cast a localized radial illumination sheen + optional 3D tilt.
 */
export const SpotlightBentoCard: React.FC<SpotlightBentoCardProps> = ({
  children,
  className = '',
  onClick,
  tilt = true,
  spotlightColor = 'rgba(34, 211, 238, 0.16)',
}) => {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const [tiltRot, setTiltRot] = useState({ rx: 0, ry: 0 });

  const background = useMotionTemplate`radial-gradient(280px circle at ${mouseX}px ${mouseY}px, ${spotlightColor}, transparent 75%)`;

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const lx = e.clientX - rect.left;
    const ly = e.clientY - rect.top;
    mouseX.set(lx);
    mouseY.set(ly);
    if (tilt) {
      const px = lx / rect.width - 0.5;
      const py = ly / rect.height - 0.5;
      setTiltRot({ rx: -py * 7, ry: px * 9 });
    }
  };

  const handleLeave = () => {
    setTiltRot({ rx: 0, ry: 0 });
  };

  return (
    <motion.div
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      onClick={onClick}
      animate={{ rotateX: tiltRot.rx, rotateY: tiltRot.ry }}
      transition={{ type: 'spring', stiffness: 320, damping: 24 }}
      style={{ transformStyle: 'preserve-3d' }}
      className={`group relative overflow-hidden ${className}`}
    >
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-0"
        style={{ background }}
      />
      <div className="relative z-10 w-full h-full">{children}</div>
    </motion.div>
  );
};
