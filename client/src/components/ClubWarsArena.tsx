import React, { useState } from 'react';
import { Award, Crown, Flame, Shield, Swords, Trophy, Zap } from 'lucide-react';
import { soundEngine } from '../utils/soundEngine';

interface ClubWarsArenaProps {
  currentClubTag?: string;
  onSelectClubTag: (tag: string) => void;
  onReward: (chips: number, xp: number) => void;
}

interface Syndicate {
  tag: string;
  name: string;
  captain: string;
  basePts: number;
  accent: string;
  buff: string;
}

const SYNDICATES: Syndicate[] = [
  { tag: 'APEX', name: 'Apex Cyber Syndicate', captain: 'Elena V.', basePts: 14820, accent: '#22d3ee', buff: '+15% Blitz XP' },
  { tag: 'GTO', name: 'GTO Solver Cartel', captain: 'Viktor R.', basePts: 14190, accent: '#34d399', buff: '+10% Solver Grade' },
  { tag: 'VIP', name: 'Monte Carlo Whales', captain: 'Marcus K.', basePts: 13640, accent: '#fbbf24', buff: '+10% High-Stakes Chips' },
  { tag: 'ACE', name: 'Tokyo River Assassins', captain: 'Sora T.', basePts: 12980, accent: '#c084fc', buff: '+12% Showdown Bonus' },
  { tag: 'ALL', name: 'Rio Hyper Pushers', captain: 'Dante M.', basePts: 12350, accent: '#fb7185', buff: '+20% All-In Bonus' },
];

const CLUB_WAR_KEY = 'apex_club_wars_pts_v1';

export const ClubWarsArena: React.FC<ClubWarsArenaProps> = ({
  currentClubTag = 'APEX',
  onSelectClubTag,
  onReward,
}) => {
  const [myWarPts, setMyWarPts] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(CLUB_WAR_KEY) || 350);
    } catch {
      return 350;
    }
  });
  const [duelMsg, setDuelMsg] = useState<string | null>(null);
  const [duelWon, setDuelWon] = useState<boolean>(false);

  const activeTag = (currentClubTag || 'APEX').toUpperCase();

  const runBossDuel = (rival: Syndicate) => {
    soundEngine.play('allin');
    const heroPower = 48 + Math.random() * 52;
    const bossPower = 42 + Math.random() * 50;
    const win = heroPower >= bossPower;
    if (win) {
      soundEngine.play('fanfare');
      const nextPts = myWarPts + 250;
      setMyWarPts(nextPts);
      try {
        localStorage.setItem(CLUB_WAR_KEY, String(nextPts));
      } catch {
        // ignore
      }
      onReward(750, 90);
      setDuelWon(true);
      setDuelMsg(
        `VICTORY vs Captain ${rival.captain} [${rival.tag}]! +250 Club War Pts · +$750 Arcade Chips · +90 VIP XP`
      );
    } else {
      soundEngine.play('fold');
      const nextPts = myWarPts + 40;
      setMyWarPts(nextPts);
      try {
        localStorage.setItem(CLUB_WAR_KEY, String(nextPts));
      } catch {
        // ignore
      }
      onReward(0, 20);
      setDuelWon(false);
      setDuelMsg(
        `Captain ${rival.captain} spiked the river! Earned +40 War Effort Pts & +20 XP — challenge again!`
      );
    }
  };

  const standings = [...SYNDICATES]
    .map((s) => ({
      ...s,
      totalPts: s.basePts + (s.tag === activeTag ? myWarPts : 0),
    }))
    .sort((a, b) => b.totalPts - a.totalPts);

  return (
    <div className="p-5 rounded-2xl bg-gradient-to-br from-[#091224]/95 to-[#150c20]/95 border border-fuchsia-400/30 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-fuchsia-300 font-bold inline-flex items-center gap-1.5">
            <Swords size={12} /> Weekly Syndicate Territory War · Live Standings
          </span>
          <h3
            className="text-lg font-bold text-white mt-0.5"
            style={{ fontFamily: "'Space Grotesk', sans-serif" }}
          >
            APEX Club Wars &amp; Rival Captain Boss Duels
          </h3>
        </div>
        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="px-3 py-1 rounded-xl bg-cyan-400/15 border border-cyan-400/45 text-cyan-200 font-bold">
            MY CLUB: [{activeTag}]
          </span>
          <span className="px-3 py-1 rounded-xl bg-amber-400/15 border border-amber-400/45 text-amber-200 font-bold">
            MY WAR PTS: {myWarPts.toLocaleString()}
          </span>
        </div>
      </div>

      {duelMsg && (
        <div
          className={`px-3.5 py-2 rounded-xl border text-xs font-mono font-bold flex items-center gap-2 ${
            duelWon
              ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
              : 'bg-amber-500/15 border-amber-400/45 text-amber-200'
          }`}
        >
          {duelWon ? <Trophy size={14} /> : <Flame size={14} />}
          <span>{duelMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5">
        {standings.map((s, idx) => {
          const isMine = s.tag === activeTag;
          return (
            <div
              key={s.tag}
              className={`p-3.5 rounded-xl border flex flex-col justify-between gap-2.5 ${
                isMine
                  ? 'bg-cyan-400/15 border-cyan-400/60 shadow-[0_0_24px_rgba(34,211,238,0.14)]'
                  : 'bg-black/45 border-white/10'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-black text-amber-300 flex items-center gap-1">
                  {idx === 0 ? <Crown size={12} /> : <Award size={12} />} #{idx + 1}
                </span>
                <span
                  className="px-1.5 py-0.5 rounded font-mono text-[10px] font-black bg-black/60 border"
                  style={{ color: s.accent, borderColor: s.accent }}
                >
                  [{s.tag}]
                </span>
              </div>

              <div>
                <div className="text-xs font-bold text-white truncate">{s.name}</div>
                <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                  Capt. {s.captain} · {s.buff}
                </div>
                <div className="font-mono text-sm font-black text-emerald-300 mt-1">
                  {s.totalPts.toLocaleString()} PTS
                </div>
              </div>

              {isMine ? (
                <div className="py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-center text-[10px] font-mono font-bold text-emerald-200 flex items-center justify-center gap-1">
                  <Shield size={11} /> YOUR SYNDICATE
                </div>
              ) : (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => runBossDuel(s)}
                    className="flex-1 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/50 text-rose-100 text-[10px] font-bold cursor-pointer inline-flex items-center justify-center gap-1"
                  >
                    <Zap size={10} /> Boss Duel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      onSelectClubTag(s.tag);
                    }}
                    className="px-2 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/15 border border-white/10 text-[10px] text-slate-200 cursor-pointer"
                  >
                    Join
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
