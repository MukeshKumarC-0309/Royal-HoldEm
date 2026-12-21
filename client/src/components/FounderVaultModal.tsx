import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Coins,
  Crown,
  Infinity as InfinityIcon,
  KeyRound,
  Lock,
  Play,
  RotateCcw,
  Sparkles,
  Unlock,
  X,
} from 'lucide-react';
import {
  EASTER_EGGS,
  verifyFounderPasscode,
  type FounderVaultState,
} from '../utils/founderVault';
import { soundEngine } from '../utils/soundEngine';

interface FounderVaultModalProps {
  open: boolean;
  vault: FounderVaultState;
  discoveredEggs: string[];
  inLiveTable: boolean;
  matrixActive: boolean;
  onUnlock: (secretKey: string) => void;
  onToggleUnlimited: (enabled: boolean) => void;
  onMintTableChips: (amount: number) => void;
  onTriggerEggFx: (
    kind: 'matrix' | 'confetti' | 'mirage' | 'coin' | 'disco' | 'barrel' | 'loader'
  ) => void;
  onClose: () => void;
}

export const FounderVaultModal: React.FC<FounderVaultModalProps> = ({
  open,
  vault,
  discoveredEggs,
  inLiveTable,
  matrixActive,
  onUnlock,
  onToggleUnlimited,
  onMintTableChips,
  onTriggerEggFx,
  onClose,
}) => {
  const [tab, setTab] = useState<'vault' | 'eggs'>(vault.unlocked ? 'vault' : 'vault');
  const [keyInput, setKeyInput] = useState('');
  const [keyError, setKeyError] = useState<string | null>(null);

  const handleSubmitKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyFounderPasscode(keyInput)) {
      soundEngine.play('fold');
      setKeyError('Access denied — invalid Founder Key.');
      return;
    }
    soundEngine.play('fanfare');
    setKeyError(null);
    onUnlock(keyInput.trim().toUpperCase());
    setKeyInput('');
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[96] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 10 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="w-[min(660px,96vw)] max-h-[88vh] flex flex-col rounded-2xl p-5 bg-[#070b15]/96 border border-amber-400/45 shadow-[0_32px_90px_rgba(0,0,0,0.94),0_0_40px_rgba(251,191,36,0.16)] backdrop-blur-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400/25 to-cyan-400/15 border border-amber-400/55 flex items-center justify-center text-amber-300">
                  {vault.unlocked ? <Crown size={19} /> : <Lock size={18} />}
                </div>
                <div>
                  <h2
                    className="text-base sm:text-lg font-bold text-white leading-tight flex items-center gap-2"
                    style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                  >
                    <span>APEX Founder Vault &amp; Secret Codex</span>
                    {vault.unlocked && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/60 font-mono text-[9.5px] text-amber-200">
                        ∞ VERIFIED
                      </span>
                    )}
                  </h2>
                  <p className="text-[11px] font-mono text-slate-400">
                    Private owner controls &amp; hidden easter egg collection ({discoveredEggs.length}/
                    {EASTER_EGGS.length} found)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                aria-label="Close Founder Vault"
              >
                <X size={18} />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex items-center gap-2 my-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  soundEngine.play('click');
                  setTab('vault');
                }}
                className={`px-3.5 py-1.5 rounded-xl font-mono text-xs font-bold border transition cursor-pointer inline-flex items-center gap-1.5 ${
                  tab === 'vault'
                    ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                    : 'bg-white/[0.04] border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                <InfinityIcon size={14} />
                <span>Founder ∞ Bankroll</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.play('click');
                  setTab('eggs');
                }}
                className={`px-3.5 py-1.5 rounded-xl font-mono text-xs font-bold border transition cursor-pointer inline-flex items-center gap-1.5 ${
                  tab === 'eggs'
                    ? 'bg-cyan-400/20 border-cyan-400 text-cyan-200'
                    : 'bg-white/[0.04] border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                <Sparkles size={13} />
                <span>
                  Easter Egg Codex ({discoveredEggs.length}/{EASTER_EGGS.length})
                </span>
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto pr-1">
              {tab === 'vault' ? (
                vault.unlocked ? (
                  <div className="flex flex-col gap-4">
                    {/* Master Founder Unlimited Switch */}
                    <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-400/12 via-black/50 to-cyan-400/10 border border-amber-400/45 flex items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 text-sm font-bold text-amber-200">
                          <InfinityIcon size={17} className="text-amber-300" />
                          <span>Unlimited Founder Bankroll (You Alone)</span>
                        </div>
                        <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                          Grants YOU alone infinite Arcade chips (with $5K–$100K VIP stakes), free VIP
                          Armory unlocks, and an auto-refilling $10,000,000 live table stack. Bots
                          and other players remain on standard buy-ins and still bust at $0.
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={vault.unlimitedEnabled}
                        onClick={() => {
                          soundEngine.play('chip');
                          onToggleUnlimited(!vault.unlimitedEnabled);
                        }}
                        className={`toggle-switch shrink-0 ${vault.unlimitedEnabled ? 'is-on' : ''}`}
                      >
                        <span className="toggle-thumb" />
                      </button>
                    </div>

                    {/* Live Table Chip Printer */}
                    <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col gap-3">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10.5px] font-bold uppercase tracking-widest text-cyan-300 inline-flex items-center gap-1.5">
                          <Coins size={12} /> Live Table Chip Mint (Owner Only)
                        </span>
                        <span className="font-mono text-[10px] text-slate-400">
                          {inLiveTable ? 'SEATED / READY' : 'JOIN A TABLE TO MINT'}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { label: '+$100,000', amt: 100_000 },
                          { label: '+$1,000,000', amt: 1_000_000 },
                          { label: '+$10,000,000 ∞', amt: 10_000_000 },
                        ].map((m) => (
                          <button
                            key={m.label}
                            type="button"
                            disabled={!inLiveTable}
                            onClick={() => {
                              soundEngine.play('claim');
                              onMintTableChips(m.amt);
                            }}
                            className="py-2 px-3 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 disabled:opacity-35 border border-amber-400/45 text-amber-200 font-mono text-xs font-bold transition cursor-pointer"
                          >
                            {m.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Secret FX Sandbox & Intro Replay */}
                    <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col gap-3">
                      <span className="font-mono text-[10.5px] font-bold uppercase tracking-widest text-amber-300">
                        Founder FX &amp; Cinematic Controls
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <button
                          type="button"
                          onClick={() => onTriggerEggFx('matrix')}
                          className={`py-2 px-2.5 rounded-xl border font-mono text-[11px] font-bold cursor-pointer transition ${
                            matrixActive
                              ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                              : 'bg-white/[0.04] border-white/12 text-slate-200 hover:border-emerald-400/60'
                          }`}
                        >
                          {matrixActive ? 'Matrix: ON' : 'Matrix Rain'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onTriggerEggFx('confetti')}
                          className="py-2 px-2.5 rounded-xl bg-white/[0.04] border border-white/12 hover:border-amber-400/60 text-amber-200 font-mono text-[11px] font-bold cursor-pointer transition"
                        >
                          Chip Rain
                        </button>
                        <button
                          type="button"
                          onClick={() => onTriggerEggFx('mirage')}
                          className="py-2 px-2.5 rounded-xl bg-white/[0.04] border border-white/12 hover:border-cyan-400/60 text-cyan-200 font-mono text-[11px] font-bold cursor-pointer transition"
                        >
                          Royal Mirage
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onTriggerEggFx('loader');
                          }}
                          className="py-2 px-2.5 rounded-xl bg-cyan-400/15 border border-cyan-400/50 hover:bg-cyan-400/25 text-cyan-200 font-mono text-[11px] font-bold cursor-pointer transition inline-flex items-center justify-center gap-1"
                        >
                          <RotateCcw size={11} />
                          <span>Replay Intro</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSubmitKey}
                    className="p-5 rounded-2xl bg-black/45 border border-white/10 flex flex-col items-center gap-4 text-center"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-400/45 flex items-center justify-center text-amber-300">
                      <KeyRound size={22} />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white">
                        Restricted Founder Access Terminal
                      </h3>
                      <p className="text-xs text-slate-400 mt-1 max-w-sm">
                        Enter the private Founder Passcode to unlock exclusive ∞ Unlimited Bankroll
                        privileges on this browser.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 w-full max-w-xs">
                      <input
                        type="password"
                        value={keyInput}
                        onChange={(e) => {
                          setKeyInput(e.target.value);
                          setKeyError(null);
                        }}
                        placeholder="Enter Founder Key..."
                        className="flex-1 px-3.5 py-2 rounded-xl bg-white/[0.06] border border-white/15 focus:border-amber-400 text-sm font-mono text-white outline-none"
                      />
                      <button type="submit" className="cyber-btn-primary cyber-btn-sm shrink-0">
                        <Unlock size={13} />
                        <span>Unlock</span>
                      </button>
                    </div>
                    {keyError && (
                      <div className="text-xs font-mono text-rose-300">{keyError}</div>
                    )}
                  </form>
                )
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {EASTER_EGGS.map((egg) => {
                    const found = discoveredEggs.includes(egg.id);
                    return (
                      <div
                        key={egg.id}
                        className={`p-3 rounded-xl border flex flex-col justify-between gap-2 transition ${
                          found
                            ? 'bg-gradient-to-br from-amber-400/12 to-cyan-400/8 border-amber-400/45'
                            : 'bg-black/40 border-white/10 opacity-80'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1.5">
                              {found ? (
                                <CheckCircle2 size={13} className="text-emerald-400 shrink-0" />
                              ) : (
                                <Lock size={12} className="text-slate-500 shrink-0" />
                              )}
                              <span className="text-xs font-bold text-white">
                                {found ? egg.title : 'Hidden Secret ???'}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                              {egg.hint}
                            </p>
                          </div>
                          <span className="px-1.5 py-0.5 rounded bg-white/[0.07] font-mono text-[9px] font-bold text-amber-300 shrink-0">
                            {egg.badge}
                          </span>
                        </div>
                        {found && egg.triggerType !== 'none' && (
                          <button
                            type="button"
                            onClick={() => {
                              if (egg.triggerType === 'loader') onClose();
                              onTriggerEggFx(
                                egg.triggerType as
                                  | 'matrix'
                                  | 'confetti'
                                  | 'mirage'
                                  | 'coin'
                                  | 'disco'
                                  | 'barrel'
                                  | 'loader'
                              );
                            }}
                            className="self-start inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-cyan-400/15 hover:bg-cyan-400/25 border border-cyan-400/40 text-cyan-200 font-mono text-[10px] font-bold cursor-pointer"
                          >
                            <Play size={10} />
                            <span>Replay FX</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
