import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, Coins, Crown, Lock, Sparkles, Star, Trophy, Zap } from 'lucide-react';
import { computeVipRank, type CareerStats } from '../types/careerStats';
import type { StoredPlayerProfile } from '../types/playerProfile';
import { soundEngine } from '../utils/soundEngine';

interface SeasonPassHubProps {
  stats: CareerStats;
  arcadeBankroll: number;
  onClaimReward: (deltaChips: number, xpGain: number) => void;
  onUnlockProfileTitle: (patch: Partial<StoredPlayerProfile>) => void;
}

interface PassTier {
  tier: number;
  xpRequired: number;
  freeReward: { label: string; chips?: number; title?: string; clubTag?: string };
  vipReward: { label: string; chips?: number; title?: string; clubTag?: string };
}

const SEASON_TIERS: PassTier[] = Array.from({ length: 20 }, (_, i) => {
  const tier = i + 1;
  const xpRequired = i * 250;
  const freeTitles: Record<number, string> = {
    4: 'Circuit Grinder',
    10: 'Neon Tactician',
    16: 'Final Table Ace',
    20: 'APEX Immortal',
  };
  const vipTitles: Record<number, string> = {
    2: 'Cyber Shark',
    7: 'Courchevel Baron',
    12: 'GTO Overlord',
    18: 'Obsidian Crown',
    20: 'Season 1 Legend',
  };
  return {
    tier,
    xpRequired,
    freeReward: freeTitles[tier]
      ? { label: `Title: ${freeTitles[tier]}`, title: freeTitles[tier], chips: 500 * tier }
      : { label: `+$${(400 + tier * 150).toLocaleString()} Chips`, chips: 400 + tier * 150 },
    vipReward: vipTitles[tier]
      ? { label: `VIP Title: ${vipTitles[tier]}`, title: vipTitles[tier], chips: 1000 * tier }
      : { label: `+$${(1000 + tier * 350).toLocaleString()} VIP Chips`, chips: 1000 + tier * 350 },
  };
});

const PASS_STORAGE_KEY = 'apex_royale_season_pass_v1';

interface PassState {
  vipUnlocked: boolean;
  claimedFree: number[];
  claimedVip: number[];
}

function loadPassState(): PassState {
  try {
    const raw = localStorage.getItem(PASS_STORAGE_KEY);
    if (!raw) return { vipUnlocked: false, claimedFree: [], claimedVip: [] };
    const p = JSON.parse(raw);
    return {
      vipUnlocked: Boolean(p.vipUnlocked),
      claimedFree: Array.isArray(p.claimedFree) ? p.claimedFree : [],
      claimedVip: Array.isArray(p.claimedVip) ? p.claimedVip : [],
    };
  } catch {
    return { vipUnlocked: false, claimedFree: [], claimedVip: [] };
  }
}

export const SeasonPassHub: React.FC<SeasonPassHubProps> = ({
  stats,
  arcadeBankroll,
  onClaimReward,
  onUnlockProfileTitle,
}) => {
  const [pass, setPass] = useState<PassState>(() => loadPassState());
  const [toast, setToast] = useState<string | null>(null);
  const totalXp = computeVipRank(stats).xp;

  const savePass = (next: PassState) => {
    setPass(next);
    try {
      localStorage.setItem(PASS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const currentTier = useMemo(() => {
    let highest = 1;
    for (const t of SEASON_TIERS) {
      if (totalXp >= t.xpRequired) highest = t.tier;
    }
    return highest;
  }, [totalXp]);

  const nextTierObj = SEASON_TIERS.find((t) => t.tier === currentTier + 1);
  const progressToNext = nextTierObj
    ? Math.min(
        100,
        Math.round(
          ((totalXp - SEASON_TIERS[currentTier - 1].xpRequired) /
            Math.max(1, nextTierObj.xpRequired - SEASON_TIERS[currentTier - 1].xpRequired)) *
            100
        )
      )
    : 100;

  const VIP_PASS_COST = 3500;

  const unlockVipTrack = () => {
    if (pass.vipUnlocked || arcadeBankroll < VIP_PASS_COST) return;
    soundEngine.play('fanfare');
    onClaimReward(-VIP_PASS_COST, 150);
    savePass({ ...pass, vipUnlocked: true });
    setToast('APEX VIP Season Circuit UNLOCKED! Claim all reached VIP tiers now.');
    setTimeout(() => setToast(null), 3500);
  };

  const claimTier = (tier: PassTier, track: 'free' | 'vip') => {
    if (totalXp < tier.xpRequired) return;
    if (track === 'vip' && !pass.vipUnlocked) return;
    const claimedArr = track === 'free' ? pass.claimedFree : pass.claimedVip;
    if (claimedArr.includes(tier.tier)) return;

    const reward = track === 'free' ? tier.freeReward : tier.vipReward;
    soundEngine.play('claim');
    onClaimReward(reward.chips ?? 0, 25);
    if (reward.title) {
      onUnlockProfileTitle({ title: reward.title });
    }
    const next: PassState =
      track === 'free'
        ? { ...pass, claimedFree: [...pass.claimedFree, tier.tier] }
        : { ...pass, claimedVip: [...pass.claimedVip, tier.tier] };
    savePass(next);
    setToast(
      `Claimed Tier ${tier.tier} (${track.toUpperCase()}): ${reward.label}${
        reward.title ? ' — Equipped!' : ''
      }`
    );
    setTimeout(() => setToast(null), 3200);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Season Header Hero Banner */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-[#091224]/95 via-[#0e152c]/95 to-[#1a1127]/95 border border-amber-400/35 shadow-[0_18px_50px_rgba(0,0,0,0.65)] flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-amber-400/20 border border-amber-400/50 font-mono text-[10px] font-black text-amber-200 tracking-widest">
              SEASON 01 · CYBER ROYALE
            </span>
            <span className="font-mono text-xs text-cyan-300 font-bold">
              TIER {currentTier} / 20
            </span>
          </div>
          <h3
            className="text-xl sm:text-2xl font-bold text-white"
            style={{ fontFamily: "'Space Grotesk', sans-serif" }}
          >
            APEX 20-Tier Season Battle Pass
          </h3>
          <div className="flex items-center gap-3 text-xs text-slate-300">
            <span className="font-mono text-amber-300 font-bold">
              {totalXp.toLocaleString()} Total XP
            </span>
            <span>·</span>
            <span>
              {nextTierObj
                ? `${(nextTierObj.xpRequired - totalXp).toLocaleString()} XP to Tier ${nextTierObj.tier}`
                : 'MAX TIER ACHIEVED!'}
            </span>
          </div>
          <div className="w-64 sm:w-80 h-2 rounded-full bg-white/10 overflow-hidden mt-1">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 via-amber-400 to-rose-400 rounded-full transition-all duration-500"
              style={{
                width: `${Math.min(
                  100,
                  Math.max(4, Math.round(((currentTier - 1 + progressToNext / 100) / 20) * 100))
                )}%`,
              }}
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          {pass.vipUnlocked ? (
            <div className="px-4 py-2.5 rounded-xl bg-amber-400/15 border border-amber-400/55 text-amber-200 font-mono text-xs font-black flex items-center gap-2">
              <Crown size={16} className="text-amber-300" />
              <span>VIP CIRCUIT ACTIVE</span>
            </div>
          ) : (
            <button
              type="button"
              disabled={arcadeBankroll < VIP_PASS_COST}
              onClick={unlockVipTrack}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 font-bold text-xs shadow-[0_8px_28px_rgba(251,191,36,0.35)] hover:brightness-110 disabled:opacity-45 cursor-pointer inline-flex items-center gap-2 transition"
            >
              <Crown size={15} />
              <span>Unlock VIP Circuit (${VIP_PASS_COST.toLocaleString()} Arcade Chips)</span>
            </button>
          )}
        </div>
      </div>

      {toast && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-mono font-bold flex items-center gap-2">
          <Sparkles size={14} />
          <span>{toast}</span>
        </div>
      )}

      {/* 20-Tier Dual Reward Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {SEASON_TIERS.map((t) => {
          const unlocked = totalXp >= t.xpRequired;
          const freeDone = pass.claimedFree.includes(t.tier);
          const vipDone = pass.claimedVip.includes(t.tier);

          return (
            <div
              key={t.tier}
              className={`p-3.5 rounded-2xl border flex flex-col gap-2.5 transition ${
                unlocked
                  ? 'bg-[#080e1c]/95 border-cyan-400/40 shadow-[0_8px_24px_rgba(0,0,0,0.45)]'
                  : 'bg-[#060912]/70 border-white/10 opacity-75'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-black text-white flex items-center gap-1.5">
                  <Trophy
                    size={13}
                    className={unlocked ? 'text-amber-300' : 'text-slate-500'}
                  />
                  TIER {t.tier}
                </span>
                <span className="font-mono text-[10px] text-slate-400">
                  {t.xpRequired.toLocaleString()} XP
                </span>
              </div>

              {/* Free Reward Row */}
              <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-[9.5px] font-mono text-cyan-300 uppercase">
                  <span>FREE CIRCUIT</span>
                  {freeDone && <CheckCircle2 size={12} className="text-emerald-400" />}
                </div>
                <div className="text-xs font-bold text-white flex items-center gap-1.5">
                  {t.freeReward.title ? (
                    <Award size={12} className="text-cyan-300 shrink-0" />
                  ) : (
                    <Coins size={12} className="text-emerald-300 shrink-0" />
                  )}
                  <span className="truncate">{t.freeReward.label}</span>
                </div>
                <button
                  type="button"
                  disabled={!unlocked || freeDone}
                  onClick={() => claimTier(t, 'free')}
                  className={`mt-0.5 py-1 rounded-lg text-[10.5px] font-bold transition ${
                    freeDone
                      ? 'bg-emerald-500/15 text-emerald-300 cursor-default'
                      : unlocked
                      ? 'bg-cyan-400/20 hover:bg-cyan-400/35 border border-cyan-400/50 text-cyan-100 cursor-pointer'
                      : 'bg-black/40 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {freeDone ? 'Claimed' : unlocked ? 'Claim Free' : 'Locked'}
                </button>
              </div>

              {/* VIP Reward Row */}
              <div className="p-2.5 rounded-xl bg-amber-400/[0.06] border border-amber-400/25 flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-[9.5px] font-mono text-amber-300 uppercase">
                  <span className="inline-flex items-center gap-1">
                    <Star size={10} /> VIP CIRCUIT
                  </span>
                  {vipDone ? (
                    <CheckCircle2 size={12} className="text-emerald-400" />
                  ) : !pass.vipUnlocked ? (
                    <Lock size={11} className="text-amber-300/70" />
                  ) : null}
                </div>
                <div className="text-xs font-bold text-amber-100 flex items-center gap-1.5">
                  <Zap size={12} className="text-amber-300 shrink-0" />
                  <span className="truncate">{t.vipReward.label}</span>
                </div>
                <button
                  type="button"
                  disabled={!unlocked || !pass.vipUnlocked || vipDone}
                  onClick={() => claimTier(t, 'vip')}
                  className={`mt-0.5 py-1 rounded-lg text-[10.5px] font-bold transition ${
                    vipDone
                      ? 'bg-emerald-500/15 text-emerald-300 cursor-default'
                      : unlocked && pass.vipUnlocked
                      ? 'bg-amber-400/25 hover:bg-amber-400/40 border border-amber-400/60 text-amber-100 cursor-pointer'
                      : 'bg-black/40 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {vipDone ? 'Claimed' : !pass.vipUnlocked ? 'VIP Locked' : unlocked ? 'Claim VIP' : 'Locked'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
