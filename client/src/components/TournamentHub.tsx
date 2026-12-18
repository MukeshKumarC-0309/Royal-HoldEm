import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Crown,
  Flame,
  Play,
  RotateCcw,
  Sparkles,
  Swords,
  Trophy,
  Zap,
} from 'lucide-react';
import type { CreateRoomPayload } from '@shared/types';
import { soundEngine } from '../utils/soundEngine';

interface TournamentTier {
  id: 'turbo_sng' | 'bounty_cup' | 'grand_prix';
  name: string;
  tag: string;
  buyIn: number;
  firstPrize: number;
  runnerUpPrize: number;
  xpReward: number;
  desc: string;
  accent: string;
  gameMode: 'turbo' | 'bounty' | 'spin';
  sb: number;
  bb: number;
  stack: number;
}

const TIERS: TournamentTier[] = [
  {
    id: 'turbo_sng',
    name: 'Cyber Turbo SNG',
    tag: 'BLINDS ×1.5 EVERY 4 HANDS',
    buyIn: 500,
    firstPrize: 2200,
    runnerUpPrize: 900,
    xpReward: 180,
    desc: 'Fast 8-player hyper-turbo bracket where aggression wins crowns.',
    accent: 'text-cyan-300 border-cyan-400/45 bg-cyan-500/10',
    gameMode: 'turbo',
    sb: 25,
    bb: 50,
    stack: 2000,
  },
  {
    id: 'bounty_cup',
    name: 'Mystery Bounty Cup',
    tag: 'KNOCKOUT CHESTS ACTIVE',
    buyIn: 1500,
    firstPrize: 6500,
    runnerUpPrize: 2500,
    xpReward: 340,
    desc: 'Hunt knockouts across 3 elimination rounds with mystery bounty payouts.',
    accent: 'text-amber-300 border-amber-400/45 bg-amber-500/10',
    gameMode: 'bounty',
    sb: 50,
    bb: 100,
    stack: 4000,
  },
  {
    id: 'grand_prix',
    name: 'Royal Grand Prix',
    tag: 'SPIN & GOLD CHAMPIONSHIP',
    buyIn: 3000,
    firstPrize: 14000,
    runnerUpPrize: 5000,
    xpReward: 550,
    desc: 'Elite high-roller circuit for massive Arcade bankroll & VIP XP leaps.',
    accent: 'text-purple-300 border-purple-400/45 bg-purple-500/10',
    gameMode: 'spin',
    sb: 100,
    bb: 200,
    stack: 8000,
  },
];

const RIVAL_POOL = [
  'Elena V.',
  'Marcus K.',
  'Viktor R.',
  'Sora T.',
  'Aria M.',
  'Dante X.',
  'Kira Z.',
];

const DRAMATIC_HANDS = [
  'cracked Pocket Kings with A♠ K♠ on the River',
  'flopped a Top Set of Queens and trapped all-in',
  'spiked a Nut Flush on the Turn',
  'pulled off a fearless 3-barrel River bluff',
  'held Pocket Aces through a wet board',
  'rivered a Broadway Straight in a huge pot',
];

interface MatchNode {
  a: string;
  b: string;
  winner: string | null;
  story?: string;
}

interface TournamentHubProps {
  playerName: string;
  avatar: string;
  arcadeBankroll: number;
  connected: boolean;
  onBalanceDelta: (delta: number, xpGain: number) => void;
  onLaunchLiveTable: (payload: CreateRoomPayload) => void;
}

export const TournamentHub: React.FC<TournamentHubProps> = ({
  playerName,
  avatar,
  arcadeBankroll,
  connected,
  onBalanceDelta,
  onLaunchLiveTable,
}) => {
  const [selectedTierId, setSelectedTierId] = useState<TournamentTier['id']>('turbo_sng');
  const [round, setRound] = useState<0 | 1 | 2 | 3>(0); // 0=idle, 1=QF done, 2=SF done, 3=Final done
  const [qf, setQf] = useState<MatchNode[]>([]);
  const [sf, setSf] = useState<MatchNode[]>([]);
  const [finalMatch, setFinalMatch] = useState<MatchNode | null>(null);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  const tier = TIERS.find((t) => t.id === selectedTierId) ?? TIERS[0];
  const hero = playerName.trim() || 'High Roller';

  const enterBracket = () => {
    if (arcadeBankroll < tier.buyIn) return;
    soundEngine.play('deal');
    onBalanceDelta(-tier.buyIn, 30);

    const rivals = [...RIVAL_POOL].sort(() => Math.random() - 0.5);
    const matches: MatchNode[] = [
      { a: hero, b: rivals[0], winner: null },
      { a: rivals[1], b: rivals[2], winner: null },
      { a: rivals[3], b: rivals[4], winner: null },
      { a: rivals[5], b: rivals[6], winner: null },
    ];
    setQf(matches);
    setSf([]);
    setFinalMatch(null);
    setRound(1);
    setBannerMsg(`Entered ${tier.name} ($${tier.buyIn.toLocaleString()} buy-in) — Play Quarterfinals!`);
  };

  const resolveMatch = (m: MatchNode, heroBoost: number): MatchNode => {
    const heroInMatch = m.a === hero || m.b === hero;
    const pA = m.a === hero ? 0.5 + heroBoost : m.b === hero ? 0.5 - heroBoost : 0.5;
    const winA = Math.random() < pA;
    const winner = winA ? m.a : m.b;
    const loser = winA ? m.b : m.a;
    const story = heroInMatch
      ? `${winner} ${DRAMATIC_HANDS[Math.floor(Math.random() * DRAMATIC_HANDS.length)]} vs ${loser}.`
      : `${winner} eliminated ${loser}.`;
    return { ...m, winner, story };
  };

  const playNextRound = () => {
    if (round === 1) {
      soundEngine.play('chip');
      const solvedQf = qf.map((m) => resolveMatch(m, 0.14));
      setQf(solvedQf);
      const nextSf: MatchNode[] = [
        { a: solvedQf[0].winner!, b: solvedQf[1].winner!, winner: null },
        { a: solvedQf[2].winner!, b: solvedQf[3].winner!, winner: null },
      ];
      setSf(nextSf);
      setRound(2);
      const heroAdvanced = solvedQf[0].winner === hero;
      setBannerMsg(
        heroAdvanced
          ? `Quarterfinal Victory! ${solvedQf[0].story}`
          : `Knocked out in Quarterfinals — ${solvedQf[0].story}`
      );
      if (!heroAdvanced) soundEngine.play('fold');
      else soundEngine.play('win');
    } else if (round === 2) {
      soundEngine.play('chip');
      const solvedSf = sf.map((m) => resolveMatch(m, 0.1));
      setSf(solvedSf);
      const fin: MatchNode = {
        a: solvedSf[0].winner!,
        b: solvedSf[1].winner!,
        winner: null,
      };
      setFinalMatch(fin);
      setRound(3);
      const heroInFinal = fin.a === hero || fin.b === hero;
      setBannerMsg(
        heroInFinal
          ? `CHAMPIONSHIP FINAL REACHED! ${solvedSf[0].story}`
          : `Semifinals complete — ${fin.a} vs ${fin.b} advance to the Final.`
      );
      if (heroInFinal) soundEngine.play('win');
    } else if (round === 3 && finalMatch && !finalMatch.winner) {
      const solvedFin = resolveMatch(finalMatch, 0.08);
      setFinalMatch(solvedFin);
      if (solvedFin.winner === hero) {
        soundEngine.play('fanfare');
        onBalanceDelta(tier.firstPrize, tier.xpReward);
        setBannerMsg(
          `🏆 CHAMPION! Won $${tier.firstPrize.toLocaleString()} + ${tier.xpReward} VIP XP! ${solvedFin.story}`
        );
      } else if (solvedFin.a === hero || solvedFin.b === hero) {
        soundEngine.play('claim');
        onBalanceDelta(tier.runnerUpPrize, Math.round(tier.xpReward * 0.45));
        setBannerMsg(
          `🥈 Runner-Up Finish! Won $${tier.runnerUpPrize.toLocaleString()}! ${solvedFin.story}`
        );
      } else {
        soundEngine.play('check');
        setBannerMsg(`Tournament Complete — ${solvedFin.winner} lifted the ${tier.name} trophy!`);
      }
    }
  };

  const launchLiveTournamentTable = () => {
    soundEngine.play('allin');
    onLaunchLiveTable({
      playerName: hero,
      avatar,
      roomName: `${tier.name} Final Table`,
      variant: 'texas_holdem',
      gameMode: tier.gameMode,
      smallBlind: tier.sb,
      bigBlind: tier.bb,
      startingChips: tier.stack,
      turnTimeoutSec: 25,
      botCount: 5,
    });
  };

  return (
    <div className="flex flex-col gap-5">
      {/* 3 Championship Tier Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {TIERS.map((t) => {
          const active = t.id === selectedTierId;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                soundEngine.play('click');
                setSelectedTierId(t.id);
                setRound(0);
                setBannerMsg(null);
              }}
              className={`p-4 rounded-2xl border text-left transition cursor-pointer flex flex-col gap-2 ${
                active
                  ? `${t.accent} shadow-[0_14px_36px_rgba(0,0,0,0.55)]`
                  : 'bg-[#080c16]/85 border-white/10 hover:border-white/25'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[9.5px] font-bold tracking-widest opacity-90">
                  {t.tag}
                </span>
                <Trophy size={15} className="shrink-0" />
              </div>
              <div className="text-base font-bold text-white">{t.name}</div>
              <p className="text-xs text-slate-400 leading-relaxed">{t.desc}</p>
              <div className="mt-1 pt-2 border-t border-white/10 flex items-center justify-between font-mono text-[11px]">
                <span className="text-slate-300">Buy-In ${t.buyIn.toLocaleString()}</span>
                <span className="text-emerald-300 font-bold">
                  1st ${t.firstPrize.toLocaleString()}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Action Control Bar */}
      <div className="p-4 rounded-2xl bg-[#070b15]/92 border border-white/12 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs font-bold text-white flex items-center gap-2">
            <Crown size={14} className="text-amber-300" />
            <span>{tier.name} · 8-Player Elimination Circuit</span>
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            Arcade Balance:{' '}
            <strong className="font-mono text-emerald-300">
              ${arcadeBankroll.toLocaleString()}
            </strong>{' '}
            · Or launch a real 6-max Final Table with live AI sharks!
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            disabled={!connected}
            onClick={launchLiveTournamentTable}
            className="cyber-btn-ghost cyber-btn-sm"
          >
            <Play size={13} className="text-cyan-300" />
            <span>Play Live 6-Max Table</span>
          </button>

          {round === 0 || (round === 3 && finalMatch?.winner) ? (
            <div className="cyber-btn-wrap">
              <button
                type="button"
                disabled={arcadeBankroll < tier.buyIn}
                onClick={enterBracket}
                className="cyber-btn-primary cyber-btn-sm"
              >
                <Swords size={13} />
                <span>
                  {round === 3 ? 'Re-Enter Bracket' : 'Enter 8-Max Bracket'} ($
                  {tier.buyIn.toLocaleString()})
                </span>
              </button>
            </div>
          ) : (
            <div className="cyber-btn-wrap">
              <button
                type="button"
                onClick={playNextRound}
                className="cyber-btn-primary cyber-btn-sm"
              >
                <Zap size={13} />
                <span>
                  {round === 1
                    ? 'Deal Quarterfinals'
                    : round === 2
                    ? 'Deal Semifinals'
                    : 'Deal Championship Final'}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>

      {bannerMsg && (
        <motion.div
          key={bannerMsg}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-3.5 rounded-xl bg-cyan-400/12 border border-cyan-400/40 text-xs font-semibold text-cyan-100 flex items-center justify-between gap-3"
        >
          <span className="flex items-center gap-2">
            <Sparkles size={14} className="text-amber-300 shrink-0" />
            <span>{bannerMsg}</span>
          </span>
          {round === 3 && finalMatch?.winner && (
            <button
              type="button"
              onClick={() => {
                setRound(0);
                setBannerMsg(null);
              }}
              className="text-[10px] font-mono text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <RotateCcw size={11} /> Reset
            </button>
          )}
        </motion.div>
      )}

      {/* Visual 3-Column Elimination Bracket */}
      {round > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-2xl bg-[#060912]/90 border border-white/10">
          {/* Quarterfinals */}
          <div className="flex flex-col gap-2.5">
            <div className="text-[10px] font-mono uppercase tracking-widest text-slate-400">
              Quarterfinals (Top 8)
            </div>
            {qf.map((m, i) => (
              <div
                key={i}
                className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col gap-1 text-xs"
              >
                {[m.a, m.b].map((name) => {
                  const isWin = m.winner === name;
                  const isHero = name === hero;
                  return (
                    <div
                      key={name}
                      className={`px-2 py-1 rounded flex items-center justify-between ${
                        isWin
                          ? 'bg-emerald-500/18 text-emerald-200 font-bold'
                          : m.winner
                          ? 'opacity-45 line-through text-slate-400'
                          : isHero
                          ? 'bg-cyan-400/15 text-cyan-200 font-bold'
                          : 'text-slate-200'
                      }`}
                    >
                      <span>{name}</span>
                      {isWin && <Flame size={11} className="text-emerald-300" />}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          {/* Semifinals */}
          <div className="flex flex-col gap-2.5 justify-center">
            <div className="text-[10px] font-mono uppercase tracking-widest text-cyan-300">
              Semifinals (Top 4)
            </div>
            {sf.length === 0 ? (
              <div className="p-6 rounded-xl border border-dashed border-white/12 text-center text-xs text-slate-500">
                Awaiting Quarterfinal winners...
              </div>
            ) : (
              sf.map((m, i) => (
                <div
                  key={i}
                  className="p-3 rounded-xl bg-white/[0.04] border border-cyan-400/25 flex flex-col gap-1.5 text-xs"
                >
                  {[m.a, m.b].map((name) => {
                    const isWin = m.winner === name;
                    const isHero = name === hero;
                    return (
                      <div
                        key={name}
                        className={`px-2.5 py-1.5 rounded flex items-center justify-between ${
                          isWin
                            ? 'bg-emerald-500/20 text-emerald-200 font-bold'
                            : m.winner
                            ? 'opacity-45 line-through text-slate-400'
                            : isHero
                            ? 'bg-cyan-400/15 text-cyan-200 font-bold'
                            : 'text-slate-200'
                        }`}
                      >
                        <span>{name}</span>
                        {isWin && <Crown size={11} className="text-amber-300" />}
                      </div>
                    );
                  })}
                </div>
              ))
            )}
          </div>

          {/* Championship Final */}
          <div className="flex flex-col gap-2.5 justify-center">
            <div className="text-[10px] font-mono uppercase tracking-widest text-amber-300">
              Championship Final
            </div>
            {!finalMatch ? (
              <div className="p-6 rounded-xl border border-dashed border-amber-400/20 text-center text-xs text-slate-500">
                Awaiting Finalists...
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-gradient-to-b from-amber-500/12 to-black/60 border border-amber-400/45 flex flex-col gap-2">
                {[finalMatch.a, finalMatch.b].map((name) => {
                  const isWin = finalMatch.winner === name;
                  return (
                    <div
                      key={name}
                      className={`px-3 py-2 rounded-xl flex items-center justify-between text-xs ${
                        isWin
                          ? 'bg-amber-400/25 border border-amber-300/60 text-amber-100 font-extrabold'
                          : finalMatch.winner
                          ? 'opacity-45 text-slate-400'
                          : 'bg-white/[0.05] text-white font-bold'
                      }`}
                    >
                      <span>{name}</span>
                      {isWin && <Trophy size={14} className="text-amber-300" />}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
