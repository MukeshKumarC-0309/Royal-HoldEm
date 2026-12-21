import React, { useEffect, useMemo, useState } from 'react';
import {
  Clock,
  Coins,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Trophy,
  Users,
} from 'lucide-react';
import { soundEngine } from '../utils/soundEngine';

interface BlindLevel {
  level: number;
  sb: number;
  bb: number;
  ante: number;
  isBreak?: boolean;
}

const SCHEDULE: BlindLevel[] = [
  { level: 1, sb: 25, bb: 50, ante: 0 },
  { level: 2, sb: 50, bb: 100, ante: 0 },
  { level: 3, sb: 75, bb: 150, ante: 25 },
  { level: 4, sb: 100, bb: 200, ante: 25 },
  { level: 0, sb: 0, bb: 0, ante: 0, isBreak: true },
  { level: 5, sb: 150, bb: 300, ante: 50 },
  { level: 6, sb: 200, bb: 400, ante: 50 },
  { level: 7, sb: 300, bb: 600, ante: 100 },
  { level: 8, sb: 500, bb: 1000, ante: 150 },
  { level: 9, sb: 800, bb: 1600, ante: 200 },
  { level: 10, sb: 1200, bb: 2400, ante: 400 },
];

export const TournamentDirectorClock: React.FC = () => {
  const [players, setPlayers] = useState(12);
  const [buyIn, setBuyIn] = useState(100);
  const [levelMins, setLevelMins] = useState(10);
  const [levelIdx, setLevelIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(10 * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          soundEngine.play('fanfare');
          setLevelIdx((idx) => Math.min(SCHEDULE.length - 1, idx + 1));
          return levelMins * 60;
        }
        if (prev <= 6) {
          soundEngine.play('click');
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, levelMins]);

  const current = SCHEDULE[levelIdx] ?? SCHEDULE[0];
  const next = SCHEDULE[levelIdx + 1] ?? null;

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formattedClock = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const totalPool = players * buyIn;
  const payouts = useMemo(() => {
    if (players <= 5) {
      return [
        { place: '1st Place', pct: 65, amount: Math.round(totalPool * 0.65) },
        { place: '2nd Place', pct: 35, amount: Math.round(totalPool * 0.35) },
      ];
    }
    if (players <= 12) {
      return [
        { place: '1st Place', pct: 50, amount: Math.round(totalPool * 0.5) },
        { place: '2nd Place', pct: 30, amount: Math.round(totalPool * 0.3) },
        { place: '3rd Place', pct: 20, amount: Math.round(totalPool * 0.2) },
      ];
    }
    return [
      { place: '1st Place', pct: 45, amount: Math.round(totalPool * 0.45) },
      { place: '2nd Place', pct: 27, amount: Math.round(totalPool * 0.27) },
      { place: '3rd Place', pct: 18, amount: Math.round(totalPool * 0.18) },
      { place: '4th Place', pct: 10, amount: Math.round(totalPool * 0.1) },
    ];
  }, [players, totalPool]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-5 items-stretch">
      {/* Live Director Wall Clock */}
      <div className="h-full p-6 rounded-2xl bg-gradient-to-b from-[#081020]/95 to-[#050812]/95 border border-cyan-400/35 shadow-[0_20px_55px_rgba(0,0,0,0.7)] flex flex-col items-center justify-between gap-5 text-center">
        <div className="w-full flex items-center justify-between">
          <span className="text-[10.5px] font-mono uppercase tracking-[0.2em] text-cyan-300 font-bold flex items-center gap-1.5">
            <Clock size={13} /> APEX MTT Director Wall Clock
          </span>
          <span
            className={`px-2.5 py-0.5 rounded font-mono text-[10px] font-bold border ${
              running
                ? 'bg-emerald-500/20 border-emerald-400/55 text-emerald-200'
                : 'bg-amber-500/15 border-amber-400/45 text-amber-200'
            }`}
          >
            {running ? 'LIVE CLOCK' : 'PAUSED'}
          </span>
        </div>

        <div className="flex flex-col items-center gap-1 py-2">
          <div className="text-xs font-mono uppercase tracking-[0.28em] text-amber-300 font-bold">
            {current.isBreak ? 'COLOR-UP BREAK' : `LEVEL ${current.level} BLINDS`}
          </div>
          <div
            className="text-6xl sm:text-7xl font-mono font-black tracking-tight text-white drop-shadow-[0_0_24px_rgba(34,211,238,0.32)]"
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {formattedClock}
          </div>
          {current.isBreak ? (
            <div className="text-lg font-bold text-amber-200 mt-1">
              10-Minute Chip Color-Up &amp; Rest
            </div>
          ) : (
            <div className="flex items-center gap-4 mt-2 font-mono">
              <div className="px-4 py-1.5 rounded-xl bg-cyan-400/15 border border-cyan-400/45 text-cyan-100 text-lg font-black">
                ${current.sb.toLocaleString()} / ${current.bb.toLocaleString()}
              </div>
              {current.ante > 0 && (
                <div className="px-3 py-1.5 rounded-xl bg-amber-400/15 border border-amber-400/45 text-amber-200 text-sm font-bold">
                  ANTE ${current.ante.toLocaleString()}
                </div>
              )}
            </div>
          )}
          {next && (
            <div className="text-xs font-mono text-slate-400 mt-2">
              Next:{' '}
              {next.isBreak
                ? 'Color-Up Break'
                : `Level ${next.level} ($${next.sb}/$${next.bb}${next.ante ? ` + $${next.ante} ante` : ''})`}
            </div>
          )}
        </div>

        {/* Transport Controls */}
        <div className="flex items-center gap-2.5 flex-wrap justify-center">
          <button
            type="button"
            onClick={() => {
              soundEngine.play('click');
              setRunning((v) => !v);
            }}
            className="cyber-btn-primary cyber-btn-sm"
          >
            {running ? <Pause size={14} /> : <Play size={14} />}
            <span>{running ? 'Pause Clock' : 'Start Clock'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.play('click');
              setLevelIdx((idx) => Math.min(SCHEDULE.length - 1, idx + 1));
              setSecondsLeft(levelMins * 60);
            }}
            className="cyber-btn-ghost cyber-btn-sm"
          >
            <SkipForward size={14} />
            <span>Next Level</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.play('click');
              setRunning(false);
              setLevelIdx(0);
              setSecondsLeft(levelMins * 60);
            }}
            className="cyber-btn-ghost cyber-btn-sm text-slate-300"
          >
            <RotateCcw size={13} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Right: Structure Config & Prize Pool Payout Calculator */}
      <div className="p-5 rounded-2xl bg-[#080c16]/90 border border-white/12 flex flex-col gap-4">
        <div className="text-xs font-mono uppercase tracking-widest text-amber-300 font-bold flex items-center gap-1.5">
          <Trophy size={13} /> Home-Game Payout Architect
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <label className="flex flex-col gap-1">
            <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
              <Users size={10} /> Entrants
            </span>
            <input
              type="number"
              min={2}
              max={100}
              value={players}
              onChange={(e) => setPlayers(Math.max(2, Math.min(100, Number(e.target.value) || 2)))}
              className="px-2.5 py-1.5 rounded-lg bg-black/55 border border-white/15 font-mono text-xs text-white"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
              <Coins size={10} /> Buy-In ($)
            </span>
            <input
              type="number"
              min={5}
              max={100000}
              value={buyIn}
              onChange={(e) => setBuyIn(Math.max(5, Number(e.target.value) || 5))}
              className="px-2.5 py-1.5 rounded-lg bg-black/55 border border-white/15 font-mono text-xs text-white"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
              <Clock size={10} /> Mins/Lvl
            </span>
            <input
              type="number"
              min={1}
              max={60}
              value={levelMins}
              onChange={(e) => {
                const m = Math.max(1, Math.min(60, Number(e.target.value) || 1));
                setLevelMins(m);
                if (!running) setSecondsLeft(m * 60);
              }}
              className="px-2.5 py-1.5 rounded-lg bg-black/55 border border-white/15 font-mono text-xs text-white"
            />
          </label>
        </div>

        <div className="p-3 rounded-xl bg-emerald-500/12 border border-emerald-400/35 flex items-center justify-between">
          <span className="text-xs font-semibold text-emerald-200">Total Prize Pool</span>
          <span className="font-mono text-lg font-black text-emerald-300">
            ${totalPool.toLocaleString()}
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          {payouts.map((p) => (
            <div
              key={p.place}
              className="px-3 py-2 rounded-xl bg-black/45 border border-white/10 flex items-center justify-between font-mono text-xs"
            >
              <span className="text-slate-200 font-bold">{p.place}</span>
              <span className="text-slate-400">{p.pct}%</span>
              <span className="text-amber-300 font-black">${p.amount.toLocaleString()}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
