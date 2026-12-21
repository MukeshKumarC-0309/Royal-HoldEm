import React, { useState } from 'react';
import { Check, Coins, Crown, Lock, ShoppingBag, Sparkles, Star } from 'lucide-react';
import type { AvatarFrameId, PlayerBannerId } from '@shared/types';
import type { StoredPlayerProfile } from '../types/playerProfile';
import type { UserPreferences } from '../types/preferences';
import { soundEngine } from '../utils/soundEngine';

interface VaultArmoryShopProps {
  arcadeBankroll: number;
  isFounderUnlimited?: boolean;
  profile: StoredPlayerProfile;
  prefs: UserPreferences;
  onSpendChips: (cost: number, xpBonus: number) => void;
  onEquipProfile: (patch: Partial<StoredPlayerProfile>) => void;
  onEquipPrefs: (patch: Partial<UserPreferences>) => void;
}

interface ShopItem {
  id: string;
  name: string;
  category: 'Title' | 'Aura Frame' | 'Seat Banner' | 'Card & Lighting';
  cost: number;
  rarity: 'RARE' | 'EPIC' | 'MYTHIC';
  desc: string;
  profilePatch?: Partial<StoredPlayerProfile>;
  prefsPatch?: Partial<UserPreferences>;
}

const ARMORY_ITEMS: ShopItem[] = [
  {
    id: 'title-squid',
    name: 'Squid Survivor',
    category: 'Title',
    cost: 1200,
    rarity: 'RARE',
    desc: 'Exclusive Stand-Up Squid Game prestige title for your seat pod.',
    profilePatch: { title: 'Squid Survivor' },
  },
  {
    id: 'title-dbl',
    name: 'Double-Board Sovereign',
    category: 'Title',
    cost: 1800,
    rarity: 'EPIC',
    desc: 'Earned by masters who scoop both boards in Double Board Hold’em.',
    profilePatch: { title: 'Double-Board Sovereign' },
  },
  {
    id: 'title-bbj',
    name: 'Bad Beat Immortal',
    category: 'Title',
    cost: 2500,
    rarity: 'MYTHIC',
    desc: 'Ultra-rare golden table title celebrating legendary cooler victories.',
    profilePatch: { title: 'Bad Beat Immortal' },
  },
  {
    id: 'frame-prism',
    name: 'Royal Prism Aura Ring',
    category: 'Aura Frame',
    cost: 1500,
    rarity: 'EPIC',
    desc: 'Prismatic animated holographic avatar border across every salon.',
    profilePatch: { frame: 'royal_prism' as AvatarFrameId },
  },
  {
    id: 'frame-gold',
    name: 'Solar Gold Sovereign Ring',
    category: 'Aura Frame',
    cost: 2000,
    rarity: 'MYTHIC',
    desc: 'Radiant high-roller gold halo ring.',
    profilePatch: { frame: 'solar_gold' as AvatarFrameId },
  },
  {
    id: 'banner-gold',
    name: 'Gold Foil VIP Nameplate',
    category: 'Seat Banner',
    cost: 1600,
    rarity: 'EPIC',
    desc: 'Brushed luxury gold seat nameplate banner.',
    profilePatch: { banner: 'gold_foil' as PlayerBannerId },
  },
  {
    id: 'style-royal-gold',
    name: 'Royal Gold Cards + High-Roller Spot',
    category: 'Card & Lighting',
    cost: 2200,
    rarity: 'MYTHIC',
    desc: 'Equips Royal Gold card faces + dramatic High-Roller Spotlight table atmosphere.',
    prefsPatch: { cardFaceStyle: 'royal_gold', tableLighting: 'spotlight', feltTheme: 'obsidian' },
  },
  {
    id: 'style-dark-cyber',
    name: 'Obsidian Cyber Deck + Neon Rim',
    category: 'Card & Lighting',
    cost: 1400,
    rarity: 'RARE',
    desc: 'Equips sleek Dark Cyber card faces + Neon Rim lighting + Sapphire felt.',
    prefsPatch: { cardFaceStyle: 'dark_cyber', tableLighting: 'neon', feltTheme: 'sapphire' },
  },
];

const OWNED_KEY = 'apex_armory_owned_v1';

export const VaultArmoryShop: React.FC<VaultArmoryShopProps> = ({
  arcadeBankroll,
  isFounderUnlimited = false,
  onSpendChips,
  onEquipProfile,
  onEquipPrefs,
}) => {
  const [owned, setOwned] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(OWNED_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [status, setStatus] = useState<string | null>(null);

  const buyOrEquip = (item: ShopItem) => {
    const isOwned = owned.includes(item.id);
    if (!isOwned) {
      if (!isFounderUnlimited && arcadeBankroll < item.cost) return;
      soundEngine.play('fanfare');
      onSpendChips(isFounderUnlimited ? 0 : -item.cost, 80);
      const next = [...owned, item.id];
      setOwned(next);
      try {
        localStorage.setItem(OWNED_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      setStatus(`Unlocked & Equipped "${item.name}" (+80 VIP XP)!`);
    } else {
      soundEngine.play('click');
      setStatus(`Equipped "${item.name}"!`);
    }
    if (item.profilePatch) onEquipProfile(item.profilePatch);
    if (item.prefsPatch) onEquipPrefs(item.prefsPatch);
    setTimeout(() => setStatus(null), 3000);
  };

  return (
    <div className="p-5 rounded-2xl bg-[#080c16]/90 border border-amber-400/30 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-amber-300 font-bold inline-flex items-center gap-1.5">
            <ShoppingBag size={12} /> Free Earned Arcade-Chip Cosmetics Marketplace
          </span>
          <h3
            className="text-lg font-bold text-white mt-0.5"
            style={{ fontFamily: "'Space Grotesk', sans-serif" }}
          >
            VIP Cosmetic Armory Shop ({owned.length}/{ARMORY_ITEMS.length} Unlocked)
          </h3>
        </div>
        <div className="px-3.5 py-1.5 rounded-xl bg-black/55 border border-amber-400/45 font-mono text-xs font-bold text-amber-200 flex items-center gap-1.5">
          {isFounderUnlimited ? (
            <Crown size={13} className="text-amber-300" />
          ) : (
            <Coins size={13} className="text-amber-300" />
          )}
          <span>
            {isFounderUnlimited ? '∞ UNLIMITED (FOUNDER)' : `$${arcadeBankroll.toLocaleString()} Chips`}
          </span>
        </div>
      </div>

      {status && (
        <div className="px-3.5 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-mono font-bold flex items-center gap-1.5">
          <Sparkles size={13} /> {status}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {ARMORY_ITEMS.map((item) => {
          const isOwned = owned.includes(item.id);
          const canAfford = isFounderUnlimited || arcadeBankroll >= item.cost;
          const rarityColor =
            item.rarity === 'MYTHIC'
              ? 'text-amber-300 border-amber-400/50 bg-amber-400/15'
              : item.rarity === 'EPIC'
              ? 'text-fuchsia-300 border-fuchsia-400/50 bg-fuchsia-400/15'
              : 'text-cyan-300 border-cyan-400/45 bg-cyan-400/12';

          return (
            <div
              key={item.id}
              className="p-4 rounded-xl bg-white/[0.03] border border-white/10 hover:border-amber-400/45 transition flex flex-col justify-between gap-3"
            >
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className={`px-1.5 py-0.5 rounded font-mono text-[9px] font-black border ${rarityColor}`}>
                    {item.rarity}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">{item.category}</span>
                </div>
                <div className="text-sm font-bold text-white flex items-start gap-1.5 leading-snug">
                  {item.rarity === 'MYTHIC' ? (
                    <Crown size={13} className="text-amber-300 shrink-0 mt-0.5" />
                  ) : (
                    <Star size={13} className="text-cyan-300 shrink-0 mt-0.5" />
                  )}
                  <span>{item.name}</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">{item.desc}</p>
              </div>

              <button
                type="button"
                disabled={!isOwned && !canAfford}
                onClick={() => buyOrEquip(item)}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition flex items-center justify-center gap-1.5 ${
                  isOwned
                    ? 'bg-emerald-500/20 hover:bg-emerald-500/30 border-emerald-400/50 text-emerald-200 cursor-pointer'
                    : canAfford
                    ? 'bg-amber-400/20 hover:bg-amber-400/35 border-amber-400/60 text-amber-100 cursor-pointer'
                    : 'bg-black/40 border-white/10 text-slate-500 cursor-not-allowed'
                }`}
              >
                {isOwned ? (
                  <>
                    <Check size={13} /> Equip Now
                  </>
                ) : (
                  <>
                    <Lock size={12} />{' '}
                    {isFounderUnlimited ? 'Unlock · ∞ FREE' : `Unlock · $${item.cost.toLocaleString()}`}
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
