import React, { useMemo, useState } from 'react';
import {
  Archive,
  Check,
  Copy,
  Download,
  Image as ImageIcon,
  Star,
  Tag,
  Trash2,
  Trophy,
} from 'lucide-react';
import { POKER_VARIANTS } from '@shared/types';
import {
  deleteVaultHand,
  formatHandHistoryText,
  HAND_TAG_META,
  loadHandVault,
  updateVaultHandMeta,
  type HandMistakeTag,
  type VaultHandRecord,
} from '../utils/handVault';
import { soundEngine } from '../utils/soundEngine';
import { HandShareCardModal, type ShareCardHandData } from './HandShareCardModal';
import { PlayingCard } from './PlayingCard';

export const HandVaultTab: React.FC = () => {
  const [hands, setHands] = useState<VaultHandRecord[]>(() => loadHandVault());
  const [filter, setFilter] = useState<'all' | 'bookmarked' | 'won' | 'big'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(() => loadHandVault()[0]?.id ?? null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [shareHand, setShareHand] = useState<ShareCardHandData | null>(null);

  const filtered = useMemo(() => {
    return hands.filter((h) => {
      if (filter === 'bookmarked') return h.bookmarked;
      if (filter === 'won') return h.heroWon;
      if (filter === 'big') return h.totalPot >= h.bigBlind * 8;
      return true;
    });
  }, [hands, filter]);

  const active =
    filtered.find((h) => h.id === selectedId) ?? filtered[0] ?? null;

  const toggleBookmark = (h: VaultHandRecord) => {
    soundEngine.play('click');
    const next = updateVaultHandMeta(h.id, { bookmarked: !h.bookmarked });
    setHands(next);
  };

  const setTag = (h: VaultHandRecord, tag: HandMistakeTag) => {
    soundEngine.play('click');
    const next = updateVaultHandMeta(h.id, { tag });
    setHands(next);
  };

  const setNote = (h: VaultHandRecord, note: string) => {
    const next = updateVaultHandMeta(h.id, { note });
    setHands(next);
  };

  const handleDelete = (id: string) => {
    soundEngine.play('click');
    const next = deleteVaultHand(id);
    setHands(next);
    if (selectedId === id) setSelectedId(next[0]?.id ?? null);
  };

  const handleCopy = (h: VaultHandRecord) => {
    const txt = formatHandHistoryText(h);
    navigator.clipboard?.writeText(txt).catch(() => {});
    soundEngine.play('click');
    setCopiedId(h.id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const handleDownloadTxt = (h: VaultHandRecord) => {
    const blob = new Blob([formatHandHistoryText(h)], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `apex-royale-hand-${h.handNumber}-${h.roomId}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[10.5px] font-mono uppercase tracking-[0.2em] text-cyan-300 font-bold inline-flex items-center gap-1.5">
            <Archive size={12} /> Cross-Session Study Archive ({hands.length}/40 Hands Stored)
          </span>
          <h3
            className="text-xl font-bold text-white mt-0.5"
            style={{ fontFamily: "'Space Grotesk', sans-serif" }}
          >
            Hand History Vault &amp; GTO Mistake Tagger
          </h3>
        </div>

        <div className="inline-flex items-center p-1 rounded-xl bg-black/50 border border-white/12 gap-1">
          {(
            [
              { id: 'all', label: `All (${hands.length})` },
              { id: 'bookmarked', label: `★ Saved (${hands.filter((h) => h.bookmarked).length})` },
              { id: 'won', label: 'Hero Wins' },
              { id: 'big', label: 'Big Pots (8×BB+)' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                soundEngine.play('click');
                setFilter(f.id);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                filter === f.id
                  ? 'bg-cyan-400/20 border border-cyan-400/50 text-cyan-200'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[#080c16]/85 border border-white/12 text-center flex flex-col items-center gap-2">
          <Archive size={28} className="text-slate-500" />
          <div className="text-sm font-bold text-white">No Hands Archived Yet</div>
          <p className="text-xs text-slate-400 max-w-md">
            Every live hand you complete across any of the 10 APEX ROYALE salons is automatically archived here so you can bookmark big pots, tag GTO mistakes, and export hand histories.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-4">
          {/* Left Saved Hand List */}
          <div className="flex flex-col gap-2 max-h-[540px] overflow-y-auto pr-1">
            {filtered.map((h) => {
              const isSel = active?.id === h.id;
              const vShort = POKER_VARIANTS[h.variant]?.shortName ?? h.variant;
              const tagMeta = HAND_TAG_META[h.tag];
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => {
                    soundEngine.play('click');
                    setSelectedId(h.id);
                  }}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer flex flex-col gap-1.5 ${
                    isSel
                      ? 'bg-cyan-400/15 border-cyan-400/60'
                      : 'bg-[#080c16]/85 border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10.5px] font-bold text-cyan-300">
                      H#{h.handNumber} · {vShort}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {h.bookmarked && (
                        <Star size={11} className="text-amber-300 fill-amber-300" />
                      )}
                      <span
                        className={`font-mono text-[11px] font-bold ${
                          h.heroDelta >= 0 ? 'text-emerald-300' : 'text-rose-300'
                        }`}
                      >
                        {h.heroDelta >= 0 ? '+' : ''}${h.heroDelta.toLocaleString()}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-300">
                    <span className="truncate">{h.roomName}</span>
                    <span className="font-mono text-amber-200 shrink-0">
                      Pot ${h.totalPot.toLocaleString()}
                    </span>
                  </div>
                  {h.tag !== 'none' && (
                    <span
                      className="self-start px-1.5 py-0.5 rounded font-mono text-[9px] font-bold"
                      style={{ background: tagMeta.bg, color: tagMeta.color }}
                    >
                      {tagMeta.label}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Right Hand Study Inspector */}
          {active && (
            <div className="p-5 rounded-2xl bg-[#080c16]/90 border border-white/12 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
                <div>
                  <div className="font-mono text-[10.5px] text-cyan-300 font-bold">
                    {active.roomName} [{active.roomId}] · ${active.smallBlind}/${active.bigBlind}
                  </div>
                  <h4 className="text-lg font-bold text-white mt-0.5">
                    Hand #{active.handNumber} — {POKER_VARIANTS[active.variant]?.name ?? active.variant}
                  </h4>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => toggleBookmark(active)}
                    className={`cyber-btn-ghost cyber-btn-xs ${
                      active.bookmarked ? 'border-amber-400 text-amber-200 bg-amber-400/15' : ''
                    }`}
                  >
                    <Star
                      size={12}
                      className={active.bookmarked ? 'fill-amber-300 text-amber-300' : ''}
                    />
                    <span>{active.bookmarked ? 'Bookmarked' : 'Bookmark'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy(active)}
                    className="cyber-btn-ghost cyber-btn-xs"
                  >
                    {copiedId === active.id ? (
                      <Check size={12} className="text-emerald-300" />
                    ) : (
                      <Copy size={12} />
                    )}
                    <span>{copiedId === active.id ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      setShareHand({
                        handNumber: active.handNumber,
                        roomName: active.roomName,
                        roomId: active.roomId,
                        variant: active.variant,
                        totalPot: active.totalPot,
                        heroCards: active.heroCards,
                        communityCards: active.communityCards,
                        winners: active.winners,
                      });
                    }}
                    className="cyber-btn-ghost cyber-btn-xs text-cyan-200 border-cyan-400/40"
                  >
                    <ImageIcon size={12} />
                    <span>PNG Card</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadTxt(active)}
                    className="cyber-btn-ghost cyber-btn-xs"
                  >
                    <Download size={12} />
                    <span>.TXT</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(active.id)}
                    className="cyber-btn-ghost cyber-btn-xs text-rose-300 border-rose-500/35"
                    title="Delete from archive"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>

              {/* Cards Showcase */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-black/45 border border-white/10">
                <div className="flex flex-col gap-3">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    Hero Hole Cards
                  </span>
                  <div className="flex items-center gap-2 flex-wrap pt-1">
                    {active.heroCards.length > 0 ? (
                      active.heroCards.map((c) => <PlayingCard key={c.id} card={c} size="sm" />)
                    ) : (
                      <span className="text-xs text-slate-500">Spectated / No cards</span>
                    )}
                  </div>
                </div>
                <div className="flex flex-col gap-3">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    Final Community Board
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap pt-1">
                    {active.communityCards.length > 0 ? (
                      active.communityCards.map((c) => (
                        <PlayingCard key={c.id} card={c} size="xs" />
                      ))
                    ) : (
                      <span className="text-xs text-slate-500">Won Preflop (No Board)</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Winners */}
              {active.winners.length > 0 && (
                <div className="p-3 rounded-xl bg-amber-400/12 border border-amber-400/35 text-xs text-amber-100 flex items-center gap-2">
                  <Trophy size={15} className="text-amber-300 shrink-0" />
                  <div className="flex flex-wrap gap-x-4 gap-y-1">
                    {active.winners.map((w, i) => (
                      <span key={`${w.playerId}-${i}`}>
                        <strong>{w.playerName}</strong> +${w.amountWon.toLocaleString()}
                        {w.hand ? ` (${w.hand.description})` : ''}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* GTO Study Tag Selector */}
              <div className="flex flex-col gap-2">
                <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-300 font-bold inline-flex items-center gap-1.5">
                  <Tag size={11} /> Tag Hand for Leak Review
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(Object.keys(HAND_TAG_META) as HandMistakeTag[]).map((tKey) => {
                    const meta = HAND_TAG_META[tKey];
                    const sel = active.tag === tKey;
                    return (
                      <button
                        key={tKey}
                        type="button"
                        onClick={() => setTag(active, tKey)}
                        className={`px-2.5 py-1 rounded-lg font-mono text-[10.5px] font-bold border transition cursor-pointer ${
                          sel
                            ? 'ring-1 ring-white'
                            : 'opacity-70 hover:opacity-100 border-white/10'
                        }`}
                        style={{
                          background: meta.bg,
                          color: meta.color,
                          borderColor: sel ? meta.color : undefined,
                        }}
                      >
                        {meta.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Study Note Box */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  Personal GTO Study Note
                </label>
                <textarea
                  rows={2}
                  value={active.note}
                  onChange={(e) => setNote(active, e.target.value)}
                  placeholder="Write your takeaway (e.g., 'Should have 3-bet BTN vs CO here; missed river thin value...')"
                  className="w-full p-2.5 rounded-xl bg-black/55 border border-white/12 text-xs text-slate-100 placeholder:text-slate-500 outline-none focus:border-cyan-400/60"
                />
              </div>
            </div>
          )}
        </div>
      )}
      <HandShareCardModal hand={shareHand} onClose={() => setShareHand(null)} />
    </div>
  );
};
