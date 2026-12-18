import React, { useState } from 'react';
import {
  Check,
  Crown,
  NotebookPen,
  Plus,
  Shield,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { soundEngine } from '../utils/soundEngine';
import {
  OPPONENT_TAG_META,
  deleteOpponentNote,
  listAllOpponentNotes,
  saveOpponentNote,
  type OpponentColorTag,
} from '../utils/playerNotes';

interface ClubDef {
  id: string;
  tag: string;
  name: string;
  members: number;
  vibe: string;
  accent: string;
}

const FEATURED_CLUBS: ClubDef[] = [
  {
    id: 'club-gto',
    tag: 'GTO',
    name: 'Apex GTO Architects',
    members: 1420,
    vibe: 'Balanced 6-max NLH, Solver Study & Deep-Stack Strategy',
    accent: 'border-cyan-400/45 bg-cyan-500/10 text-cyan-200',
  },
  {
    id: 'club-vip',
    tag: 'VIP',
    name: 'Neon High-Roller Syndicate',
    members: 890,
    vibe: 'Bomb Pots, Mystery Bounties & Run It Twice High-Stakes',
    accent: 'border-amber-400/45 bg-amber-500/10 text-amber-200',
  },
  {
    id: 'club-plo',
    tag: 'PLO',
    name: 'Four-Card Wrap Legends',
    members: 640,
    vibe: 'Pot-Limit Omaha, Big O 5-Card & Hyper-Action Salons',
    accent: 'border-emerald-400/45 bg-emerald-500/10 text-emerald-200',
  },
  {
    id: 'club-pro',
    tag: 'PRO',
    name: 'Midnight Tournament Grinders',
    members: 1120,
    vibe: 'Turbo SNGs, ICM Bubble Warfare & Push/Fold Specialists',
    accent: 'border-purple-400/45 bg-purple-500/10 text-purple-200',
  },
];

interface ClubsRivalsHubProps {
  currentClubTag: string;
  onSelectClubTag: (tag: string) => void;
}

export const ClubsRivalsHub: React.FC<ClubsRivalsHubProps> = ({
  currentClubTag,
  onSelectClubTag,
}) => {
  const [rivals, setRivals] = useState(() => listAllOpponentNotes());
  const [filterTag, setFilterTag] = useState<OpponentColorTag | 'all'>('all');
  const [newName, setNewName] = useState('');
  const [newTag, setNewTag] = useState<OpponentColorTag>('shark');
  const [newNote, setNewNote] = useState('');

  const refreshRivals = () => setRivals(listAllOpponentNotes());

  const handleAddRival = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newName.trim();
    if (!clean) return;
    soundEngine.play('claim');
    saveOpponentNote(clean, { tag: newTag, note: newNote.trim() });
    setNewName('');
    setNewNote('');
    refreshRivals();
  };

  const filteredRivals =
    filterTag === 'all'
      ? rivals
      : rivals.filter((r) => r.record.tag === filterTag);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_1.15fr] gap-5">
      {/* LEFT: Poker Clubs Roster */}
      <section className="p-5 rounded-2xl bg-[#070b15]/92 border border-cyan-400/25 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users size={17} className="text-cyan-300" />
            <h3
              className="text-base font-bold text-white"
              style={{ fontFamily: "'Space Grotesk', sans-serif" }}
            >
              Royal Poker Clubs
            </h3>
          </div>
          <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-cyan-400/15 border border-cyan-400/40 text-cyan-200">
            ACTIVE TAG: [{currentClubTag || 'NONE'}]
          </span>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          Join an official APEX ROYALE syndicate to equip its glowing <code className="text-cyan-300">[TAG]</code> across your live seat pod, calling card, and header badge.
        </p>

        <div className="flex flex-col gap-2.5">
          {FEATURED_CLUBS.map((club) => {
            const joined = currentClubTag.toUpperCase() === club.tag;
            return (
              <div
                key={club.id}
                className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 transition ${
                  joined
                    ? club.accent
                    : 'bg-white/[0.03] border-white/10 hover:border-white/25'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="px-1.5 py-0.5 rounded bg-black/50 border border-white/15 font-mono text-[10px] font-black text-white">
                      [{club.tag}]
                    </span>
                    <span className="text-sm font-bold text-white truncate">{club.name}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">{club.vibe}</p>
                  <div className="text-[10px] font-mono text-slate-500 mt-1 flex items-center gap-1.5">
                    <Crown size={10} className="text-amber-300" />
                    <span>{club.members.toLocaleString()} members</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.play('claim');
                    onSelectClubTag(club.tag);
                  }}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-bold shrink-0 cursor-pointer transition inline-flex items-center gap-1 ${
                    joined
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                      : 'bg-white/[0.06] hover:bg-cyan-400/20 border-white/15 text-white'
                  }`}
                >
                  {joined ? (
                    <>
                      <Check size={12} /> Active
                    </>
                  ) : (
                    'Join Club'
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* RIGHT: Rivals & Opponent Scout Notes Directory */}
      <section className="p-5 rounded-2xl bg-[#070b15]/92 border border-amber-400/25 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <NotebookPen size={16} className="text-amber-300" />
            <h3
              className="text-base font-bold text-white"
              style={{ fontFamily: "'Space Grotesk', sans-serif" }}
            >
              Rivals &amp; Scout Notes Directory
            </h3>
          </div>
          <span className="font-mono text-[10px] text-slate-400">
            Synced live with table seat HUDs
          </span>
        </div>

        {/* Add / Update Rival Dossier Form */}
        <form
          onSubmit={handleAddRival}
          className="p-3.5 rounded-xl bg-black/45 border border-white/10 flex flex-col gap-2.5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-[1.2fr_1fr] gap-2">
            <input
              type="text"
              maxLength={24}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Opponent / Bot name (e.g. Elena V.)"
              className="px-3 py-1.5 rounded-lg bg-white/[0.05] border border-white/12 text-xs text-white placeholder:text-slate-500 outline-none focus:border-cyan-400"
            />
            <select
              value={newTag}
              onChange={(e) => setNewTag(e.target.value as OpponentColorTag)}
              className="px-2.5 py-1.5 rounded-lg bg-[#080d18] border border-white/12 text-xs text-white outline-none focus:border-cyan-400"
            >
              {(['shark', 'whale', 'maniac', 'nit', 'reg'] as OpponentColorTag[]).map((k) => (
                <option key={k} value={k}>
                  Tag: {OPPONENT_TAG_META[k].label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              maxLength={70}
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder="Tactical read (e.g. Over-bluffs rivers, folds to 3-bets)..."
              className="flex-1 px-3 py-1.5 rounded-lg bg-white/[0.05] border border-white/12 text-xs text-white placeholder:text-slate-500 outline-none focus:border-cyan-400"
            />
            <button
              type="submit"
              disabled={!newName.trim()}
              className="px-3 py-1.5 rounded-lg bg-cyan-400/20 border border-cyan-400/50 text-cyan-200 text-xs font-bold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
            >
              <Plus size={13} /> Save
            </button>
          </div>
        </form>

        {/* Tag Filter Pills */}
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'shark', 'whale', 'maniac', 'nit', 'reg'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilterTag(t)}
              className={`px-2.5 py-1 rounded-lg border text-[10.5px] font-mono font-bold uppercase cursor-pointer ${
                filterTag === t
                  ? 'bg-cyan-400/20 border-cyan-400 text-cyan-200'
                  : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              {t === 'all' ? `All (${rivals.length})` : OPPONENT_TAG_META[t].label}
            </button>
          ))}
        </div>

        {/* Rivals List */}
        <div className="flex flex-col gap-2 max-h-[260px] overflow-y-auto pr-1">
          {filteredRivals.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500 rounded-xl bg-white/[0.02] border border-dashed border-white/10 flex flex-col items-center gap-1.5">
              <Shield size={18} className="text-slate-600" />
              <span>No opponent dossiers yet. Tag players at live tables or add one above!</span>
            </div>
          ) : (
            filteredRivals.map(({ name, record }) => {
              const meta = OPPONENT_TAG_META[record.tag];
              return (
                <div
                  key={name}
                  className="p-3 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white capitalize">{name}</span>
                      {record.tag !== 'none' && (
                        <span
                          className="px-1.5 py-0.5 rounded font-mono text-[9px] font-black uppercase border"
                          style={{
                            backgroundColor: meta.bg,
                            borderColor: meta.color,
                            color: '#fff',
                          }}
                        >
                          {meta.label}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                      {record.note || 'Tagged on live table'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      deleteOpponentNote(name);
                      refreshRivals();
                    }}
                    title="Delete scout dossier"
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-300 hover:bg-white/5 cursor-pointer shrink-0"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              );
            })
          )}
        </div>

        <div className="text-[10.5px] text-slate-400 flex items-center gap-1.5">
          <Sparkles size={12} className="text-amber-300 shrink-0" />
          <span>Every dossier you save here automatically appears as a live color badge on that player&apos;s seat!</span>
        </div>
      </section>
    </div>
  );
};
