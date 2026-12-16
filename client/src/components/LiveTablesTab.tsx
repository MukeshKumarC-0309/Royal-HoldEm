import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Crown,
  Flame,
  PlusCircle,
  RefreshCw,
  Users,
} from 'lucide-react';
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
  { id: 'all', label: 'All Variants' },
  { id: 'texas_holdem', label: "Texas Hold'em" },
  { id: 'omaha_plo', label: 'Pot-Limit Omaha' },
  { id: 'short_deck', label: 'Short Deck 6+' },
  { id: 'pineapple', label: 'Crazy Pineapple' },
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
    <div className="tab-page-shell">
      <div className="tab-page-header">
        <div>
          <span className="section-eyebrow">
            <Flame size={13} className="gold-icon" /> LIVE CASINO FLOOR
          </span>
          <h2 className="tab-page-title">Active Salons &amp; Private Tables</h2>
          <p className="tab-page-sub">
            {rooms.length} live tables • {totalPlayersOnline} players seated right now
          </p>
        </div>

        <div className="tab-header-actions">
          <button
            type="button"
            className="topbar-btn"
            onClick={onRefresh}
            title="Refresh live tables"
          >
            <RefreshCw size={14} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            className="btn-casino btn-casino--gold btn-sm"
            onClick={onOpenHostModal}
            disabled={!connected}
          >
            <PlusCircle size={15} />
            <span>Host Private Table</span>
          </button>
        </div>
      </div>

      {/* Variant Filter Bar */}
      <div className="live-filter-row">
        {FILTER_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            className={`live-filter-pill ${variantFilter === opt.id ? 'is-active' : ''}`}
            onClick={() => setVariantFilter(opt.id)}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Tables Grid */}
      <div className="live-tables-grid">
        {filteredRooms.map((room) => {
          const vInfo = POKER_VARIANTS[room.variant] ?? POKER_VARIANTS.texas_holdem;
          const isFull = room.playerCount >= room.maxPlayers;
          return (
            <div key={room.roomId} className="live-table-card">
              <div className="live-table-card__top">
                <span className={`variant-chip variant-chip--${room.variant}`}>
                  {vInfo.shortName}
                </span>
                <span className="room-code-tag">{room.roomId}</span>
              </div>

              <h3 className="live-table-card__name">{room.name}</h3>
              <p className="live-table-card__rule">{vInfo.bettingLabel} • {vInfo.holeCards} Hole Cards</p>

              <div className="live-table-card__stats">
                <div className="lt-stat">
                  <span className="lt-stat-label">BLINDS</span>
                  <span className="lt-stat-val">
                    ${room.smallBlind}/${room.bigBlind}
                  </span>
                </div>
                <div className="lt-stat">
                  <span className="lt-stat-label">BUY-IN</span>
                  <span className="lt-stat-val">
                    ${room.startingChips.toLocaleString()}
                  </span>
                </div>
                <div className="lt-stat">
                  <span className="lt-stat-label">STATUS</span>
                  <span className="lt-stat-val lt-stat-val--phase">{room.phase}</span>
                </div>
              </div>

              {/* Visual 6-Seat Occupancy Dots */}
              <div className="live-table-card__footer">
                <div className="seat-dots-wrap" title={`${room.playerCount} of 6 seats taken`}>
                  <Users size={13} className="gold-icon" />
                  <div className="seat-dots">
                    {Array.from({ length: room.maxPlayers }).map((_, idx) => (
                      <span
                        key={idx}
                        className={`seat-dot ${idx < room.playerCount ? 'is-taken' : ''}`}
                      />
                    ))}
                  </div>
                  <span className="seat-dots-count">
                    {room.playerCount}/{room.maxPlayers}
                  </span>
                </div>

                <button
                  type="button"
                  className="btn-casino btn-casino--gold btn-sm"
                  disabled={!connected}
                  onClick={() => onJoinRoom(room.roomId)}
                >
                  <span>{isFull ? 'Spectate' : 'Enter'}</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          );
        })}

        {filteredRooms.length === 0 && (
          <div className="empty-tables-state">
            <Crown size={28} className="gold-icon" />
            <p>No active tables for this variant yet.</p>
            <button
              type="button"
              className="btn-casino btn-casino--gold btn-sm"
              onClick={onOpenHostModal}
            >
              <PlusCircle size={14} />
              <span>Create One Now</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
