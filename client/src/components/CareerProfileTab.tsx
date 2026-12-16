import React from 'react';
import {
  Award,
  BarChart3,
  Crown,
  Flame,
  History,
  RotateCcw,
  Trophy,
} from 'lucide-react';
import { POKER_VARIANTS } from '@shared/types';
import {
  computeVipRank,
  evaluateAchievements,
  type CareerStats,
} from '../types/careerStats';

interface CareerProfileTabProps {
  playerName: string;
  avatar: string;
  stats: CareerStats;
  onResetStats: () => void;
}

export const CareerProfileTab: React.FC<CareerProfileTabProps> = ({
  playerName,
  avatar,
  stats,
  onResetStats,
}) => {
  const rank = computeVipRank(stats);
  const achievements = evaluateAchievements(stats);
  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const winRate =
    stats.handsPlayed > 0
      ? Math.round((stats.handsWon / stats.handsPlayed) * 100)
      : 0;

  return (
    <div className="tab-page-shell">
      {/* Top VIP Rank Hero Banner */}
      <section className={`vip-career-banner vip-tier--${rank.tier}`}>
        <div className="vip-career-identity">
          <div className="vip-career-avatar">{avatar}</div>
          <div>
            <span className="vip-tier-pill">
              <Crown size={12} /> {rank.title.toUpperCase()}
            </span>
            <h2 className="vip-career-name">{playerName || 'High Roller'}</h2>
            <p className="vip-career-sub">
              {rank.xp.toLocaleString()} VIP XP • {unlockedCount}/{achievements.length} Badges Unlocked
            </p>
          </div>
        </div>

        <div className="vip-xp-wrap">
          <div className="vip-xp-meta">
            <span>RANK PROGRESSION</span>
            <span className="vip-xp-pct">{rank.progressPct}%</span>
          </div>
          <div className="loading-bar-track">
            <div
              className="loading-bar-fill"
              style={{ width: `${rank.progressPct}%` }}
            />
          </div>
          <div className="vip-xp-footer">
            <span>{rank.xp.toLocaleString()} XP</span>
            <span>Next Tier: {rank.nextXp.toLocaleString()} XP</span>
          </div>
        </div>
      </section>

      {/* Telemetry Stat Cards */}
      <section className="career-metrics-grid">
        <div className="career-metric-card">
          <span className="career-metric-label">HANDS PLAYED</span>
          <span className="career-metric-value">{stats.handsPlayed}</span>
        </div>
        <div className="career-metric-card">
          <span className="career-metric-label">WIN RATE</span>
          <span className="career-metric-value career-metric-value--green">
            {winRate}%
          </span>
        </div>
        <div className="career-metric-card">
          <span className="career-metric-label">POTS WON</span>
          <span className="career-metric-value">{stats.handsWon}</span>
        </div>
        <div className="career-metric-card">
          <span className="career-metric-label">BIGGEST POT</span>
          <span className="career-metric-value career-metric-value--gold">
            ${stats.biggestPotWon.toLocaleString()}
          </span>
        </div>
        <div className="career-metric-card">
          <span className="career-metric-label">TOTAL CHIPS WON</span>
          <span className="career-metric-value career-metric-value--gold">
            ${stats.totalWonAmount.toLocaleString()}
          </span>
        </div>
        <div className="career-metric-card">
          <span className="career-metric-label">TABLE CROWNS</span>
          <span className="career-metric-value">
            <Trophy size={16} className="gold-icon" style={{ marginRight: 5 }} />
            {stats.tablesWon}
          </span>
        </div>
      </section>

      {/* Two-Column Lower Section: Achievements + Recent Hands */}
      <div className="career-lower-grid">
        <section className="lobby-card career-panel">
          <div className="career-panel-header">
            <div className="lobby-card-header" style={{ marginBottom: 0 }}>
              <Award size={16} className="gold-icon" />
              <h2>Casino Achievements</h2>
            </div>
            <span className="room-code-tag">
              {unlockedCount}/{achievements.length}
            </span>
          </div>

          <div className="achievements-grid">
            {achievements.map((ach) => (
              <div
                key={ach.id}
                className={`achievement-card ${ach.unlocked ? 'is-unlocked' : ''}`}
              >
                <span className="achievement-icon">{ach.icon}</span>
                <div className="achievement-body">
                  <div className="achievement-title">{ach.title}</div>
                  <div className="achievement-desc">{ach.desc}</div>
                  <div className="achievement-progress">{ach.progressText}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="lobby-card career-panel">
          <div className="career-panel-header">
            <div className="lobby-card-header" style={{ marginBottom: 0 }}>
              <History size={16} className="gold-icon" />
              <h2>Recent Session Hands</h2>
            </div>
            {stats.handsPlayed > 0 && (
              <button
                type="button"
                className="topbar-btn"
                onClick={onResetStats}
                title="Reset local career statistics"
              >
                <RotateCcw size={12} />
                <span>Reset</span>
              </button>
            )}
          </div>

          <div className="recent-hands-list">
            {stats.recentHands.length === 0 ? (
              <div className="empty-career-hands">
                <BarChart3 size={24} className="gold-icon" />
                <p>Play hands at any Royal Club table to build your live career stats and unlock VIP badges.</p>
              </div>
            ) : (
              stats.recentHands.map((h) => {
                const vName = POKER_VARIANTS[h.variant]?.shortName ?? "Hold'em";
                return (
                  <div
                    key={h.id}
                    className={`recent-hand-row ${h.won ? 'is-win' : ''}`}
                  >
                    <div className="recent-hand-left">
                      <span className="recent-hand-tag">
                        {vName} • H#{h.handNumber}
                      </span>
                      <span className="recent-hand-desc">{h.handDescription}</span>
                    </div>
                    <span
                      className={`recent-hand-result ${h.won ? 'is-pos' : 'is-muted'}`}
                    >
                      {h.won ? (
                        <>
                          <Flame size={12} /> +${h.amountWon.toLocaleString()}
                        </>
                      ) : (
                        'Played'
                      )}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
