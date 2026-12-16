import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Crown,
  Flame,
  PlusCircle,
  RefreshCw,
  Users,
} from 'lucide-react';
import { soundEngine } from '../utils/soundEngine';
import { SpotlightBentoCard } from './DynamicUI';
import {
  POKER_VARIANTS,
  type PokerVariant,
  type RoomSummary,
} from '@shared/types';

interface LiveTablesTabProps {
  rooms: RoomSummary[];
  connected: boolean;
  onRefresh: () => void;
  onJoinRoom: (roomId: string) => void;
  onOpenHostModal: () => void;
}

const FILTER_OPTIONS: { id: 'all' | PokerVariant; label: string }[] = [
  { id: 'all', label: 'All 8 Modes' },
  { id: 'texas_holdem', label: "Hold'em" },
  { id: 'omaha_plo', label: 'Omaha PLO' },
  { id: 'big_o', label: 'Big O 5-Card' },
  { id: 'short_deck', label: 'Short Deck' },
  { id: 'pineapple', label: 'Pineapple' },
  { id: 'allin_or_fold', label: 'All-In / Fold' },
  { id: 'bomb_pot', label: 'Bomb Pot' },
  { id: 'royal_holdem', label: 'Royal 20' },
];

export const LiveTablesTab: React.FC<LiveTablesTabProps> = ({
  rooms,
  connected,
  onRefresh,
  onJoinRoom,
  onOpenHostModal,
}) => {
  const [variantFilter, setVariantFilter] = useState<'all' | PokerVariant>('all');

  const filteredRooms = useMemo(() => {
    if (variantFilter === 'all') return rooms;
    return rooms.filter((r) => r.variant === variantFilter);
  }, [rooms, variantFilter]);

  const totalPlayersOnline = useMemo(
    () => rooms.reduce((sum, r) => sum + r.playerCount, 0),
    [rooms]
  );

  return (
    <div className="w-[min(1280px,100%)] mx-auto flex flex-col gap-5">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold tracking-[0.2em] text-cyan-300 uppercase">
            <Flame size={13} /> Live Arena Floor
          </span>
          <h2
            className="text-2xl sm:text-3xl font-bold text-white mt-1"
            style={{ fontFamily: "'Space Grotesk', sans-serif" }}
          >
            Active Salons &amp; Private Tables
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            {rooms.length} live servers · {totalPlayersOnline} players active across all variants
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onRefresh}
            className="cyber-btn-ghost cyber-btn-sm"
          >
            <RefreshCw size={13} />
            <span>Sync</span>
          </button>
          <div className="cyber-btn-wrap">
            <button
              type="button"
              onClick={onOpenHostModal}
              disabled={!connected}
              className="cyber-btn-primary cyber-btn-sm"
            >
              <PlusCircle size={13} />
              <span>Host Table</span>
            </button>
          </div>
        </div>
      </div>

      {/* Segmented Hardware Filter Rail */}
      <div className="cyber-nav-rail w-fit max-w-full overflow-x-auto">
        {FILTER_OPTIONS.map((opt) => {
          const active = variantFilter === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                soundEngine.play('click');
                setVariantFilter(opt.id);
              }}
              className={`cyber-nav-tab whitespace-nowrap ${active ? 'is-active' : ''}`}
            >
              <span>{opt.label}</span>
              {active && (
                <motion.span
                  layoutId="tables-filter-laser"
                  transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                  className="cyber-nav-laser"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Tables Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredRooms.map((room, i) => {
          const vInfo = POKER_VARIANTS[room.variant] ?? POKER_VARIANTS.texas_holdem;
          const isFull = room.playerCount >= room.maxPlayers;
          return (
            <motion.div
              key={room.roomId}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
            >
              <SpotlightBentoCard className="p-5 rounded-2xl bg-white/[0.035] hover:bg-white/[0.06] border border-white/[0.09] hover:border-cyan-400/45 backdrop-blur-2xl shadow-[0_14px_40px_rgba(0,0,0,0.5)] flex flex-col gap-3 transition-colors h-full">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={`variant-chip variant-chip--${room.variant}`}>
                      {vInfo.shortName}
                    </span>
                    {room.gameMode && room.gameMode !== 'standard' && (
                      <span className="px-2 py-0.5 rounded bg-amber-400/15 border border-amber-400/40 text-amber-200 font-mono text-[9.5px] font-bold uppercase">
                        {room.gameMode}
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-white/[0.06] border border-white/10 text-cyan-300 tracking-widest shrink-0">
                    {room.roomId}
                  </span>
                </div>

              <div>
                <h3
                  className="text-lg font-bold text-white"
                  style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                >
                  {room.name}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {vInfo.bettingLabel} · {vInfo.holeCards} Hole Cards
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-black/35 border border-white/[0.06]">
                <div>
                  <div className="text-[9px] font-mono uppercase tracking-wider text-slate-500">
                    Blinds
                  </div>
                  <div className="font-mono text-xs font-bold text-white mt-0.5">
                    ${room.smallBlind}/${room.bigBlind}
                  </div>
                </div>
                <div>
                  <div className="text-[9px] font-mono uppercase tracking-wider text-slate-500">
                    Buy-In
                  </div>
                  <div className="font-mono text-xs font-bold text-white mt-0.5">
                    ${room.startingChips.toLocaleString()}
                  </div>
                </div>
                <div>
                  <div className="text-[9px] font-mono uppercase tracking-wider text-slate-500">
                    Phase
                  </div>
                  <div className="font-mono text-[11px] font-bold text-cyan-300 mt-0.5">
                    {room.phase}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-2">
                  <Users size={13} className="text-cyan-300" />
                  <div className="flex gap-1">
                    {Array.from({ length: room.maxPlayers }).map((_, idx) => (
                      <span
                        key={idx}
                        className={`w-2 h-2 rounded-full ${
                          idx < room.playerCount
                            ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                            : 'bg-white/15'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="font-mono text-xs text-slate-400">
                    {room.playerCount}/{room.maxPlayers}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={!connected}
                  onClick={() => onJoinRoom(room.roomId)}
                  className="cyber-btn-ghost cyber-btn-sm"
                >
                  <span>{isFull ? 'Spectate' : 'Enter'}</span>
                  <ArrowRight size={13} />
                </button>
              </div>
              </SpotlightBentoCard>
            </motion.div>
          );
        })}

        {filteredRooms.length === 0 && (
          <div className="col-span-full py-12 rounded-2xl bg-white/[0.03] border border-dashed border-white/15 flex flex-col items-center gap-3 text-slate-400">
            <Crown size={26} className="text-cyan-300" />
            <p className="text-sm">No active salons for this variant yet.</p>
            <span className="cyber-btn-wrap">
              <button
                type="button"
                onClick={() => {
                  soundEngine.play('click');
                  onOpenHostModal();
                }}
                className="cyber-btn-primary cyber-btn-sm"
              >
                <PlusCircle size={14} />
                <span>Create Table</span>
              </button>
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
