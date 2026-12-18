import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Camera,
  Dices,
  Eye,
  Globe,
  Palette,
  RotateCcw,
  Sliders,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import {
  AVATAR_FRAMES,
  PLAYER_BANNERS,
  PLAYER_REGIONS,
  PLAYSTYLE_ARCHETYPES,
  PRESTIGE_TITLES,
  getBannerSpec,
  type StoredPlayerProfile,
} from '../types/playerProfile';
import {
  DEFAULT_PREFERENCES,
  type CardFaceStyle,
  type HeroCardScale,
  type RailTheme,
  type StackDisplayMode,
  type TableCameraPov,
  type TableLighting,
  type UserPreferences,
} from '../types/preferences';
import { soundEngine } from '../utils/soundEngine';
import { ChipStack } from './ChipStack';
import { CyberAvatar, PLAYER_EMBLEMS } from './CyberAvatar';
import { SpotlightBentoCard } from './DynamicUI';
import type { CardBackTheme, FeltTheme } from './LoungeExplorer';
import { PlayingCard } from './PlayingCard';

type StudioSection = 'identity' | 'pov' | 'table';

interface CustomizeVaultTabProps {
  prefs: UserPreferences;
  profile: StoredPlayerProfile;
  vipTitle: string;
  onChangeProfile: (patch: Partial<StoredPlayerProfile>) => void;
  onChange: (patch: Partial<UserPreferences>) => void;
  onReset: () => void;
}

const FELT_SWATCHES: { id: FeltTheme; name: string; color: string; desc: string }[] = [
  { id: 'emerald', name: 'Quantum Emerald', color: '#0d5e43', desc: 'Crisp championship baize' },
  { id: 'sapphire', name: 'Cyber Sapphire', color: '#114275', desc: 'Deep electric high-limit blue' },
  { id: 'crimson', name: 'Velvet Crimson', color: '#6b1526', desc: 'Private salon burgundy' },
  { id: 'obsidian', name: 'Stealth Obsidian', color: '#1b202b', desc: 'Minimalist matte carbon felt' },
];

const RAIL_SWATCHES: { id: RailTheme; name: string; color: string }[] = [
  { id: 'espresso', name: 'Espresso Leather', color: '#3b2419' },
  { id: 'mahogany', name: 'Royal Mahogany', color: '#5c2314' },
  { id: 'carbon', name: 'Titanium Carbon', color: '#181d26' },
];

const CARDBACK_SWATCHES: { id: CardBackTheme; name: string; color: string }[] = [
  { id: 'crimson', name: 'Crimson Foil', color: '#8b1425' },
  { id: 'midnight', name: 'Cyber Carbon', color: '#121a2a' },
  { id: 'emerald', name: 'Emerald Matrix', color: '#0f4c32' },
];

const BET_PRESET_PACKS: { label: string; values: [number, number, number] }[] = [
  { label: 'GTO Standard (33% · 66% · 100%)', values: [33, 66, 100] },
  { label: 'Small-Ball (25% · 50% · 75%)', values: [25, 50, 75] },
  { label: 'Hyper Pressure (50% · 100% · 150%)', values: [50, 100, 150] },
  { label: 'Exploitative (40% · 75% · 125%)', values: [40, 75, 125] },
];

export const CustomizeVaultTab: React.FC<CustomizeVaultTabProps> = ({
  prefs,
  profile,
  vipTitle,
  onChangeProfile,
  onChange,
  onReset,
}) => {
  const [section, setSection] = useState<StudioSection>('identity');
  const isDefault = JSON.stringify(prefs) === JSON.stringify(DEFAULT_PREFERENCES);
  const activeBanner = getBannerSpec(profile.banner);

  const randomizePersona = () => {
    soundEngine.play('claim');
    const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
    onChangeProfile({
      avatar: pick(PLAYER_EMBLEMS).id,
      frame: pick(AVATAR_FRAMES).id,
      banner: pick(PLAYER_BANNERS).id,
      title: pick(PRESTIGE_TITLES),
      archetype: pick(PLAYSTYLE_ARCHETYPES),
      region: pick(PLAYER_REGIONS),
      clubTag: pick(['VIP', 'GTO', 'PRO', 'ACE', 'RYL', 'MAX']),
    });
  };

  const povPreviewTilt =
    prefs.tableCameraPov === 'cinematic'
      ? 'perspective(760px) rotateX(18deg) scale(1.03)'
      : prefs.tableCameraPov === 'broadcast'
      ? 'perspective(820px) rotateX(10deg)'
      : 'none';

  const previewStackText =
    prefs.stackDisplayMode === 'bb'
      ? '50.0 BB'
      : prefs.stackDisplayMode === 'both'
      ? '$2,500 · 50 BB'
      : '$2,500';

  return (
    <div className="w-[min(1280px,100%)] mx-auto flex flex-col gap-5">
      {/* Header */}
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold tracking-[0.2em] text-cyan-300 uppercase">
            <UserCheck size={13} /> Player Identity &amp; POV Studio
          </span>
          <h2
            className="text-2xl sm:text-3xl font-bold text-white mt-0.5"
            style={{ fontFamily: "'Space Grotesk', sans-serif" }}
          >
            Personalize Your Identity &amp; Table POV
          </h2>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {section === 'identity' && (
            <button
              type="button"
              onClick={randomizePersona}
              className="cyber-btn-ghost cyber-btn-sm"
            >
              <Dices size={13} className="text-cyan-300" />
              <span>Randomize Look</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              soundEngine.play('click');
              onReset();
            }}
            disabled={isDefault}
            className="cyber-btn-ghost cyber-btn-sm disabled:opacity-40"
          >
            <RotateCcw size={13} />
            <span>Reset POV</span>
          </button>
        </div>
      </div>

      {/* 3-Section Laser Sub-Nav */}
      <div className="cyber-nav-rail w-fit max-w-full overflow-x-auto">
        {[
          { id: 'identity' as const, label: '01 · Player Identity & Banner', icon: <UserCheck size={13} /> },
          { id: 'pov' as const, label: '02 · First-Person POV & Controls', icon: <Camera size={13} /> },
          { id: 'table' as const, label: '03 · Table Felt & Deck Vault', icon: <Palette size={13} /> },
        ].map((tab) => {
          const active = section === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                soundEngine.play('click');
                setSection(tab.id);
              }}
              className={`cyber-nav-tab ${active ? 'is-active' : ''}`}
            >
              {active && <span className="cyber-nav-glow" />}
              {active && (
                <motion.span
                  layoutId="vault-section-laser"
                  transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                  className="cyber-nav-laser"
                />
              )}
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* SECTION 01: PLAYER IDENTITY STUDIO */}
      {section === 'identity' && (
        <div className="grid grid-cols-1 lg:grid-cols-[0.95fr_1.45fr] gap-6 items-start">
          {/* Left: Live 3D VIP Player Card + Live Seat Pod Preview */}
          <div className="flex flex-col gap-4">
            <SpotlightBentoCard
              className="p-6 rounded-2xl border backdrop-blur-2xl shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
              spotlightColor="rgba(34, 211, 238, 0.2)"
            >
              <div
                className="relative p-5 rounded-xl overflow-hidden flex flex-col gap-4"
                style={{
                  background: activeBanner.gradient,
                  border: `1px solid ${activeBanner.borderColor}`,
                  clipPath:
                    'polygon(14px 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%, 0 14px)',
                }}
              >
                <div className="flex items-center justify-between text-[10px] font-mono tracking-widest uppercase">
                  <span style={{ color: activeBanner.accentText }}>
                    LIVE VIP CALLING CARD
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-black/45 border border-white/15 text-slate-200">
                    <Globe size={10} /> {profile.region}
                  </span>
                </div>

                <div className="flex items-center gap-4">
                  <CyberAvatar
                    avatar={profile.avatar}
                    frame={profile.frame}
                    size="xl"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      {profile.clubTag && (
                        <span
                          className="px-1.5 py-0.5 rounded text-[10px] font-mono font-black tracking-wider bg-black/55 border"
                          style={{
                            borderColor: activeBanner.borderColor,
                            color: activeBanner.accentText,
                          }}
                        >
                          [{profile.clubTag}]
                        </span>
                      )}
                      <h3
                        className="text-xl font-bold text-white truncate"
                        style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                      >
                        {profile.name.trim() || 'High Roller'}
                      </h3>
                    </div>

                    <div
                      className="text-xs font-mono font-semibold uppercase tracking-wider mt-1"
                      style={{ color: activeBanner.accentText }}
                    >
                      {profile.title}
                    </div>

                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded bg-black/45 border border-white/10 text-[10px] font-mono text-slate-200">
                        {profile.archetype}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-cyan-400/15 border border-cyan-400/35 text-[10px] font-mono text-cyan-200">
                        {vipTitle}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-white/10 text-xs italic text-slate-200/90">
                  &ldquo;{profile.bio || 'Read the table, own the river.'}&rdquo;
                </div>
              </div>
            </SpotlightBentoCard>

            {/* Live In-Game Table Seat Pod Preview */}
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col items-center gap-3">
              <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-slate-400">
                How Opponents See Your Seat Pod
              </span>
              <div
                className="flex items-center gap-3 px-4 py-2.5 rounded-2xl border shadow-[0_12px_30px_rgba(0,0,0,0.65)] min-w-[235px]"
                style={{
                  background: activeBanner.gradient,
                  borderColor: activeBanner.borderColor,
                }}
              >
                <CyberAvatar
                  avatar={profile.avatar}
                  frame={profile.frame}
                  size="md"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    {profile.clubTag && (
                      <span
                        className="text-[9.5px] font-mono font-black"
                        style={{ color: activeBanner.accentText }}
                      >
                        [{profile.clubTag}]
                      </span>
                    )}
                    <span className="text-xs font-bold text-white truncate">
                      {profile.name.trim() || 'High Roller'}
                    </span>
                    <span className="px-1 py-0.5 rounded bg-cyan-400/20 text-[8.5px] font-mono font-bold text-cyan-200">
                      YOU
                    </span>
                  </div>
                  <div
                    className="text-[9.5px] font-mono truncate"
                    style={{ color: activeBanner.accentText }}
                  >
                    {profile.title}
                  </div>
                  <div className="font-mono text-xs font-extrabold text-emerald-300 mt-0.5">
                    {previewStackText}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Identity Customization Controls */}
          <SpotlightBentoCard
            tilt={false}
            className="p-6 rounded-2xl bg-white/[0.035] border border-white/10 backdrop-blur-2xl flex flex-col gap-6"
          >
            {/* Alias + Club Tag + Region */}
            <div className="grid grid-cols-1 sm:grid-cols-[1.4fr_0.7fr_0.8fr] gap-4">
              <div>
                <label className="block text-[10px] font-mono uppercase tracking-widest text-cyan-300 mb-1.5">
                  Display Alias
                </label>
                <input
                  type="text"
                  maxLength={20}
                  value={profile.name}
                  onChange={(e) => onChangeProfile({ name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs font-semibold text-white outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase tracking-widest text-cyan-300 mb-1.5">
                  Club Tag
                </label>
                <input
                  type="text"
                  maxLength={4}
                  placeholder="VIP"
                  value={profile.clubTag}
                  onChange={(e) =>
                    onChangeProfile({
                      clubTag: e.target.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase(),
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 font-mono text-xs font-bold uppercase text-cyan-200 outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase tracking-widest text-cyan-300 mb-1.5">
                  Region
                </label>
                <select
                  value={profile.region}
                  onChange={(e) => onChangeProfile({ region: e.target.value })}
                  className="w-full px-2.5 py-2 rounded-xl bg-[#070b14] border border-white/15 font-mono text-xs text-white outline-none focus:border-cyan-400"
                >
                  {PLAYER_REGIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Signature Catchphrase / Bio */}
            <div>
              <label className="block text-[10px] font-mono uppercase tracking-widest text-cyan-300 mb-1.5">
                Table Motto / Bio (Visible in Live Smart HUD)
              </label>
              <input
                type="text"
                maxLength={60}
                value={profile.bio}
                onChange={(e) => onChangeProfile({ bio: e.target.value })}
                placeholder="Your signature poker motto..."
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs text-slate-200 outline-none focus:border-cyan-400"
              />
            </div>

            {/* 16 Cyber Emblems */}
            <div className="pt-1 border-t border-white/[0.07]">
              <span className="block text-[10px] font-mono uppercase tracking-widest text-cyan-300 mb-3 mt-2">
                Emblem Crest (16 Designs)
              </span>
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
                {PLAYER_EMBLEMS.map((emb) => {
                  const selected = profile.avatar === emb.id;
                  return (
                    <button
                      key={emb.id}
                      type="button"
                      title={emb.label}
                      onClick={() => {
                        soundEngine.play('click');
                        onChangeProfile({ avatar: emb.id });
                      }}
                      className={`p-1.5 rounded-xl border flex flex-col items-center justify-center transition cursor-pointer ${
                        selected
                          ? 'bg-cyan-400/20 border-cyan-400 shadow-[0_0_16px_rgba(34,211,238,0.25)]'
                          : 'bg-white/[0.03] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <CyberAvatar avatar={emb.id} size="sm" />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 6 Animated Avatar Frames */}
            <div className="pt-1 border-t border-white/[0.07]">
              <span className="block text-[10px] font-mono uppercase tracking-widest text-cyan-300 mb-3 mt-2">
                Avatar Aura Frame
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {AVATAR_FRAMES.map((fr) => (
                  <button
                    key={fr.id}
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      onChangeProfile({ frame: fr.id });
                    }}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                      profile.frame === fr.id
                        ? 'bg-cyan-400/15 border-cyan-400 text-white'
                        : 'bg-white/[0.03] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{
                        backgroundColor: fr.swatch,
                        boxShadow: `0 0 8px ${fr.swatch}`,
                      }}
                    />
                    <span className="truncate">{fr.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 6 Seat Nameplate Banners */}
            <div className="pt-1 border-t border-white/[0.07]">
              <span className="block text-[10px] font-mono uppercase tracking-widest text-cyan-300 mb-3 mt-2">
                Seat Nameplate Banner Skin
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {PLAYER_BANNERS.map((bn) => (
                  <button
                    key={bn.id}
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      onChangeProfile({ banner: bn.id });
                    }}
                    className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                      profile.banner === bn.id ? 'ring-1 ring-cyan-300' : 'opacity-80 hover:opacity-100'
                    }`}
                    style={{
                      background: bn.gradient,
                      borderColor: bn.borderColor,
                    }}
                  >
                    <div
                      className="text-[11px] font-bold truncate"
                      style={{ color: bn.accentText }}
                    >
                      {bn.name}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Prestige Title + Playstyle Archetype */}
            <div className="pt-2 border-t border-white/[0.07] grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <span className="block text-[10px] font-mono uppercase tracking-widest text-cyan-300 mb-2.5 mt-1">
                  Prestige Title
                </span>
                <div className="flex flex-wrap gap-2">
                  {PRESTIGE_TITLES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        soundEngine.play('click');
                        onChangeProfile({ title: t });
                      }}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer transition ${
                        profile.title === t
                          ? 'bg-cyan-400/20 border-cyan-400 text-cyan-200'
                          : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-[10px] font-mono uppercase tracking-widest text-cyan-300 mb-2.5 mt-1">
                  Playstyle Archetype
                </span>
                <div className="flex flex-wrap gap-2">
                  {PLAYSTYLE_ARCHETYPES.map((arch) => (
                    <button
                      key={arch}
                      type="button"
                      onClick={() => {
                        soundEngine.play('click');
                        onChangeProfile({ archetype: arch });
                      }}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer transition ${
                        profile.archetype === arch
                          ? 'bg-emerald-400/20 border-emerald-400 text-emerald-200'
                          : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      {arch}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </SpotlightBentoCard>
        </div>
      )}

      {/* SECTION 02: FIRST-PERSON PLAYER POV & CONTROLS */}
      {section === 'pov' && (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.15fr] gap-6 items-stretch">
          {/* Live First-Person Camera & Card Face Preview */}
          <SpotlightBentoCard
            tilt={false}
            className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 backdrop-blur-2xl flex flex-col items-center justify-between gap-4"
          >
            <div className="w-full flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[10.5px] font-mono uppercase tracking-widest text-cyan-300">
                <Eye size={13} /> Live Player POV Preview
              </span>
              <span className="font-mono text-[11px] text-emerald-300 font-bold">
                Stack: {previewStackText}
              </span>
            </div>

            <div className="w-full py-4 flex items-center justify-center overflow-hidden">
              <div
                className="w-full max-w-md transition-transform duration-500"
                style={{ transform: povPreviewTilt }}
              >
                <div className={`vault-mini-rail theme-rail--${prefs.railTheme}`}>
                  <div className="vault-mini-brass">
                    <div className={`vault-mini-felt theme-felt--${prefs.feltTheme}`}>
                      <div className="felt-texture" />
                      <ChipStack amount={1500} size="sm" label="POT" />
                      <div
                        className={`relative z-10 flex gap-2.5 justify-center transition-transform duration-300 ${
                          prefs.heroCardScale === 'jumbo'
                            ? 'scale-115'
                            : prefs.heroCardScale === 'compact'
                            ? 'scale-90'
                            : 'scale-100'
                        }`}
                      >
                        <PlayingCard card={{ rank: 14, suit: 'spades', id: 'As' }} size="md" highlighted />
                        <PlayingCard card={{ rank: 13, suit: 'hearts', id: 'Kh' }} size="md" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Live Action Bar Quick-Bet Preview */}
            <div className="w-full p-3 rounded-xl bg-black/45 border border-white/10 flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400">
                Your Quick-Raise Triggers:
              </span>
              <div className="flex items-center gap-1.5">
                {prefs.customBetPresets.map((pct, i) => (
                  <span
                    key={i}
                    className="px-2.5 py-1 rounded bg-cyan-400/15 border border-cyan-400/45 font-mono text-[11px] font-bold text-cyan-200"
                  >
                    {pct}% POT
                  </span>
                ))}
              </div>
            </div>
          </SpotlightBentoCard>

          {/* POV Controls */}
          <SpotlightBentoCard
            tilt={false}
            className="p-6 rounded-2xl bg-white/[0.035] border border-white/10 backdrop-blur-2xl flex flex-col gap-6"
          >
            {/* Table Camera POV Angle */}
            <div>
              <span className="block text-[10px] font-mono uppercase tracking-widest text-cyan-300 mb-2">
                Table Camera Perspective (POV)
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'classic', label: 'Overhead', sub: 'Flat 0° Pro' },
                    { id: 'broadcast', label: 'Broadcast', sub: '9° 3D Rail' },
                    { id: 'cinematic', label: 'First-Person', sub: '15° Immersive' },
                  ] as { id: TableCameraPov; label: string; sub: string }[]
                ).map((cam) => (
                  <button
                    key={cam.id}
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      onChange({ tableCameraPov: cam.id });
                    }}
                    className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                      prefs.tableCameraPov === cam.id
                        ? 'bg-cyan-400/15 border-cyan-400 text-white'
                        : 'bg-white/[0.03] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <div className="text-xs font-bold">{cam.label}</div>
                    <div className="text-[10px] text-slate-400">{cam.sub}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Card Face Theme */}
            <div>
              <span className="block text-[10px] font-mono uppercase tracking-widest text-cyan-300 mb-2">
                Card Face Finish
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'classic', label: 'Classic Ivory', sub: 'Crisp casino white' },
                    { id: 'dark_cyber', label: 'Dark Obsidian', sub: 'Stealth neon cards' },
                    { id: 'royal_gold', label: 'Royal Gold', sub: 'Luxury gold trim' },
                  ] as { id: CardFaceStyle; label: string; sub: string }[]
                ).map((cf) => (
                  <button
                    key={cf.id}
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      onChange({ cardFaceStyle: cf.id });
                    }}
                    className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                      prefs.cardFaceStyle === cf.id
                        ? 'bg-cyan-400/15 border-cyan-400 text-white'
                        : 'bg-white/[0.03] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <div className="text-xs font-bold">{cf.label}</div>
                    <div className="text-[10px] text-slate-400">{cf.sub}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Hero Card Size & Stack Unit */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="block text-[10px] font-mono uppercase tracking-widest text-cyan-300 mb-2">
                  Hero Hole-Card Scale
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['compact', 'standard', 'jumbo'] as HeroCardScale[]).map((sc) => (
                    <button
                      key={sc}
                      type="button"
                      onClick={() => {
                        soundEngine.play('click');
                        onChange({ heroCardScale: sc });
                      }}
                      className={`py-2 rounded-lg border text-[11px] font-semibold capitalize cursor-pointer ${
                        prefs.heroCardScale === sc
                          ? 'bg-cyan-400/20 border-cyan-400 text-cyan-200'
                          : 'bg-white/[0.03] border-white/10 text-slate-300'
                      }`}
                    >
                      {sc}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-[10px] font-mono uppercase tracking-widest text-cyan-300 mb-2">
                  Stack Display Unit
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'chips', label: '$ Chips' },
                      { id: 'bb', label: 'BBs' },
                      { id: 'both', label: 'Both' },
                    ] as { id: StackDisplayMode; label: string }[]
                  ).map((unit) => (
                    <button
                      key={unit.id}
                      type="button"
                      onClick={() => {
                        soundEngine.play('click');
                        onChange({ stackDisplayMode: unit.id });
                      }}
                      className={`py-2 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                        prefs.stackDisplayMode === unit.id
                          ? 'bg-emerald-400/20 border-emerald-400 text-emerald-200'
                          : 'bg-white/[0.03] border-white/10 text-slate-300'
                      }`}
                    >
                      {unit.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Custom Action Bar Raise Presets */}
            <div>
              <span className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-cyan-300 mb-2">
                <Sliders size={11} /> Personal Quick-Bet Sizing Buttons
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {BET_PRESET_PACKS.map((pack) => {
                  const isMatch =
                    prefs.customBetPresets[0] === pack.values[0] &&
                    prefs.customBetPresets[1] === pack.values[1] &&
                    prefs.customBetPresets[2] === pack.values[2];
                  return (
                    <button
                      key={pack.label}
                      type="button"
                      onClick={() => {
                        soundEngine.play('click');
                        onChange({ customBetPresets: pack.values });
                      }}
                      className={`px-3 py-2 rounded-xl border text-left text-[11px] font-mono font-semibold cursor-pointer transition ${
                        isMatch
                          ? 'bg-cyan-400/15 border-cyan-400 text-cyan-200'
                          : 'bg-white/[0.03] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {pack.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Ambient Table Lighting */}
            <div>
              <span className="block text-[10px] font-mono uppercase tracking-widest text-cyan-300 mb-2">
                Table Lighting Atmosphere
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'studio', label: 'Studio' },
                    { id: 'neon', label: 'Neon Rim' },
                    { id: 'spotlight', label: 'High-Roller Spot' },
                  ] as { id: TableLighting; label: string }[]
                ).map((lt) => (
                  <button
                    key={lt.id}
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      onChange({ tableLighting: lt.id });
                    }}
                    className={`py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                      prefs.tableLighting === lt.id
                        ? 'bg-cyan-400/20 border-cyan-400 text-cyan-200'
                        : 'bg-white/[0.03] border-white/10 text-slate-300'
                    }`}
                  >
                    {lt.label}
                  </button>
                ))}
              </div>
            </div>
          </SpotlightBentoCard>
        </div>
      )}

      {/* SECTION 03: TABLE FELT, RAIL & DECK VAULT */}
      {section === 'table' && (
        <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_1.15fr] gap-6 items-stretch">
          <section className="p-6 rounded-2xl bg-white/[0.03] border border-white/[0.09] backdrop-blur-2xl flex items-center justify-center">
            <div className="w-full">
              <div className={`vault-mini-rail theme-rail--${prefs.railTheme}`}>
                <div className="vault-mini-brass">
                  <div className={`vault-mini-felt theme-felt--${prefs.feltTheme}`}>
                    <div className="felt-texture" />
                    <div className="relative z-10 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-mono font-bold tracking-[0.16em] bg-black/50 border border-cyan-400/40 text-cyan-300">
                      <Sparkles size={11} /> LIVE PREVIEW
                    </div>
                    <ChipStack amount={1750} size="md" label="POT" />
                    <div className="relative z-10 flex gap-2 flex-wrap justify-center">
                      <PlayingCard card={null} size="sm" />
                      <PlayingCard card={{ rank: 14, suit: 'spades', id: 'As' }} size="sm" />
                      <PlayingCard card={{ rank: 13, suit: 'hearts', id: 'Kh' }} size="sm" />
                      <PlayingCard card={{ rank: 12, suit: 'clubs', id: 'Qc' }} size="sm" />
                      <PlayingCard card={{ rank: 11, suit: 'diamonds', id: 'Jd' }} size="sm" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="p-6 rounded-2xl bg-white/[0.035] border border-white/[0.09] backdrop-blur-2xl flex flex-col gap-6">
            <div>
              <span className="block text-[10px] font-mono font-bold tracking-[0.16em] text-cyan-300 uppercase mb-2.5">
                Spatial Baize Felt
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {FELT_SWATCHES.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      onChange({ feltTheme: f.id });
                    }}
                    className={`flex items-center gap-3 p-3 rounded-xl border text-left transition cursor-pointer ${
                      prefs.feltTheme === f.id
                        ? 'bg-cyan-400/15 border-cyan-400/60'
                        : 'bg-white/[0.035] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <span
                      className="w-5 h-5 rounded-full border-2 border-white/60 shrink-0 shadow"
                      style={{ background: f.color }}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">{f.name}</div>
                      <div className="text-[10.5px] text-slate-400 truncate">{f.desc}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-[10px] font-mono font-bold tracking-[0.16em] text-cyan-300 uppercase mb-2.5">
                Table Rail Finish
              </span>
              <div className="grid grid-cols-3 gap-2">
                {RAIL_SWATCHES.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      onChange({ railTheme: r.id });
                    }}
                    className={`flex items-center justify-center gap-2 py-2.5 px-2.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                      prefs.railTheme === r.id
                        ? 'bg-cyan-400/15 border-cyan-400/60 text-cyan-200'
                        : 'bg-white/[0.035] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-white/50 shrink-0"
                      style={{ background: r.color }}
                    />
                    <span className="truncate">{r.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-[10px] font-mono font-bold tracking-[0.16em] text-cyan-300 uppercase mb-2.5">
                Deck Card Back
              </span>
              <div className="grid grid-cols-3 gap-2">
                {CARDBACK_SWATCHES.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      onChange({ cardBackTheme: b.id });
                    }}
                    className={`flex items-center justify-center gap-2 py-2.5 px-2.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                      prefs.cardBackTheme === b.id
                        ? 'bg-cyan-400/15 border-cyan-400/60 text-cyan-200'
                        : 'bg-white/[0.035] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-white/50 shrink-0"
                      style={{ background: b.color }}
                    />
                    <span className="truncate">{b.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-bold text-white">4-Color Pro Deck</div>
                <div className="text-[11px] text-slate-400">
                  Emerald Clubs &amp; Electric Blue Diamonds for instant flush reads
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={prefs.fourColorDeck}
                className={`toggle-switch ${prefs.fourColorDeck ? 'is-on' : ''}`}
                onClick={() => onChange({ fourColorDeck: !prefs.fourColorDeck })}
              >
                <span className="toggle-thumb" />
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
