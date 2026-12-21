import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Camera,
  ChevronLeft,
  ChevronRight,
  Compass,
  Dices,
  Keyboard,
  Search,
  Settings,
  Shield,
  Sliders,
  Sparkles,
  Spade,
  UserCheck,
  X,
} from 'lucide-react';
import { soundEngine } from '../utils/soundEngine';

export type GuideTargetTab =
  | 'home'
  | 'tables'
  | 'arcade'
  | 'custom'
  | 'compete'
  | 'academy'
  | 'career'
  | 'vault';

interface HelpGuideModalProps {
  open: boolean;
  initialMode?: 'tour' | 'reference';
  inLiveTable?: boolean;
  onClose: () => void;
  onNavigateTab?: (tab: GuideTargetTab) => void;
  onOpenSettings?: () => void;
}

interface TourStep {
  num: string;
  title: string;
  subtitle: string;
  desc: string;
  highlights: string[];
  targetTab?: GuideTargetTab;
  targetLabel?: string;
  icon: React.ReactNode;
}

const TOUR_STEPS: TourStep[] = [
  {
    num: '01',
    title: '3D Mode Carousel & Instant Navigation',
    subtitle: 'ARENA SHOWCASE',
    desc: 'Cycle smoothly through all 12 real-time multiplayer poker variants directly on the 3D orbital stage—no clutter or scrolling required.',
    highlights: [
      'Swipe left/right with two fingers on your touchpad, drag with mouse, or press ← / → arrow keys.',
      'Press keys 1–9 & 0 to jump straight to any poker mode, or press Ctrl+K anytime to open the Command Palette.',
      'Enter any 6-character table code right below the carousel to join a friend’s private salon.',
    ],
    targetTab: 'home',
    targetLabel: 'Explore Arena',
    icon: <Compass size={20} className="text-cyan-300" />,
  },
  {
    num: '02',
    title: '12 Poker Variants + Custom Mode Studio',
    subtitle: 'GAMEPLAY & SANDBOX',
    desc: 'Play Texas Hold’em, Omaha PLO, Double Board Hold’em, 3-Card Omaha, Short Deck 6+, Crazy Pineapple, Big O, All-In or Fold, Bomb Pot, Royal 20, Courchevel Spit-Flop, or Irish Poker (4→2)!',
    highlights: [
      'Use Custom Mode Studio to combine Double Board (2×), Stand-Up Squid Game, UTG Straddles, 7-2 Bounties, All-In EV Cash-Out, Bomb Pots & Mystery Bounties.',
      'Add up to 5 AI bots with tunable difficulty (Rookie/Balanced/Shark) or invite friends via your 6-character room code.',
    ],
    targetTab: 'custom',
    targetLabel: 'Open Custom Studio',
    icon: <Sliders size={20} className="text-indigo-300" />,
  },
  {
    num: '03',
    title: 'Player Identity & First-Person POV Studio',
    subtitle: 'PERSONALIZATION',
    desc: 'Stand out at every table with a custom VIP Calling Card, animated avatar ring, and tailored first-person table perspective.',
    highlights: [
      'Pick from 16 Cyber Emblems, 6 Aura Frames, 6 Seat Nameplate Banners, Club Tags ([VIP], [GTO]), Prestige Titles, and a Signature Motto.',
      'Customize your First-Person Camera Angle (0° / 9° / 15°), Dark Obsidian or Royal Gold card faces, Jumbo hole cards, $ vs BB stacks, and custom Pot-% raise buttons.',
    ],
    targetTab: 'vault',
    targetLabel: 'Open Player Studio',
    icon: <UserCheck size={20} className="text-emerald-300" />,
  },
  {
    num: '04',
    title: 'Live Table Pro Tools & Smart HUD',
    subtitle: 'TABLE TELEMETRY',
    desc: 'Every live table includes broadcast-grade analytics, anti-misclick guards, and zero-wait quality-of-life controls.',
    highlights: [
      'Click any opponent’s seat pod to view VPIP%, PFR%, Knockouts, tag them (Shark / Loose / Aggro / Tight), and save private scout notes.',
      'Use Pre-Action buttons (Check/Fold, Auto Check, Call Any) while waiting, watch live All-In TV Win Equity %, trigger Rabbit Hunt after early folds, or Rebuy at $0.',
    ],
    targetTab: 'tables',
    targetLabel: 'Browse Live Tables',
    icon: <Shield size={20} className="text-amber-300" />,
  },
  {
    num: '05',
    title: '15-Game Instant Poker Arcade & Season Pass',
    subtitle: 'ARCADE & REWARDS',
    desc: 'Play 15 instant solo poker & casino games anytime to grow your Arcade Bankroll, earn VIP XP, unlock Armory cosmetics, and climb the 20-Tier Season Battle Pass.',
    highlights: [
      '15 playable Arcade games: Ultimate Texas Hold’em, Cyber Dice 100, Apex Baccarat, Cyber Keno 80, Plinko, Roulette, Video Poker, Blackjack 21, Crash, Mines, War, Three Card, Hi-Lo, Flip & Wheel.',
      'Visit Career for your 3D Trophy Cabinet & Hand Vault (with PNG Share Cards), or Compete for Season Pass, Club Wars Boss Duels & MTT Blind Clock.',
    ],
    targetTab: 'arcade',
    targetLabel: 'Open Poker Arcade',
    icon: <Dices size={20} className="text-rose-300" />,
  },
  {
    num: '06',
    title: 'Settings, Audio Packs & Pro Shortcuts',
    subtitle: 'FULL CONTROL',
    desc: 'Fine-tune global accent colors, audio synth profiles, All-In confirmation guard, Zen Mode (mute emotes), and high-contrast borders.',
    highlights: [
      'Table Action Hotkeys: F (Fold), C (Check/Call), R (Raise), A (All-In), 1–4 (Bet Sizing), T (+15s Time Bank), H (Quick Table Hop), Shift+? (Legend).',
      'Lobby Shortcuts: Ctrl+K (Command Center), ←/→ or 2-finger swipe (Mode Carousel), 1–0 (Direct Mode), ? (Help Guide).',
    ],
    targetLabel: 'Open Settings Center',
    icon: <Settings size={20} className="text-cyan-300" />,
  },
];

interface GuideChapter {
  id: string;
  title: string;
  icon: React.ReactNode;
  entries: { name: string; detail: string; tag?: string }[];
}

const GUIDE_CHAPTERS: GuideChapter[] = [
  {
    id: 'arena',
    title: 'Arena & Controls',
    icon: <Compass size={13} />,
    entries: [
      {
        name: '2-Finger Touchpad Swipe & Drag',
        detail: 'Swipe horizontally with two fingers on a trackpad, drag left/right, scroll, or use ←/→ arrow keys to rotate the 3D mode carousel.',
        tag: 'GESTURE',
      },
      {
        name: 'Ctrl+K / ⌘K Command Palette',
        detail: 'Instant fuzzy search to jump into any of the 8 poker modes, open any tab, switch felt themes, or toggle audio from anywhere in the lobby.',
        tag: 'SHORTCUT',
      },
      {
        name: '6-Character Room Code Gate',
        detail: 'Type or paste a 6-character code (e.g. ROYALE, OMAHA4, BIGO5C, BOMBPOT) to validate occupancy and join instantly.',
        tag: 'MULTIPLAYER',
      },
      {
        name: 'Quick Identity Popover',
        detail: 'Click your avatar in the top-right header to swap Aura Frames, pick from 16 Emblems, edit your alias, or open the full Player Studio.',
        tag: 'IDENTITY',
      },
    ],
  },
  {
    id: 'variants',
    title: '8 Poker Modes',
    icon: <Spade size={13} />,
    entries: [
      { name: "Texas Hold'em (ROYALE)", detail: 'Classic 2 hole cards, 52-card deck, No-Limit betting. Best 5 of 7 cards wins.' },
      { name: 'Pot-Limit Omaha (OMAHA4)', detail: '4 hole cards; must use EXACTLY 2 hole + 3 board cards. Raises capped at pot size.' },
      { name: 'Short Deck 6+ (DECK6P)', detail: '36-card deck (6–A). Flush beats Full House, A-6-7-8-9 low straight, mandatory Antes.' },
      { name: 'Crazy Pineapple (PINE3C)', detail: 'Dealt 3 hole cards—discard 1 face-down right after the Flop before betting.' },
      { name: 'Big O 5-Card PLO (BIGO5C)', detail: '5 hole cards per player, Pot-Limit, exact 2 hole + 3 board cards for huge draws.' },
      { name: 'All-In or Fold (AOFVIP)', detail: 'Hyper-speed adrenaline format: only two actions exist—shove ALL-IN or FOLD.' },
      { name: 'Bomb Pot Arena (BOMBPOT)', detail: 'Every seated player posts 4×BB ante and skips Preflop directly to a multi-way Flop.' },
      { name: 'Royal Flush 20 (ROYAL20)', detail: 'Stripped 20-card 10-J-Q-K-A deck where Full Houses, Quads, and Royal Flushes collide.' },
    ],
  },
  {
    id: 'custom',
    title: 'Custom Studio',
    icon: <Sliders size={13} />,
    entries: [
      { name: 'Deck & Hole Card Rules', detail: 'Freely mix 52 / 36 / 20-card decks with 2, 3 (Flop Discard), 4 (Omaha), or 5 (Big-O) hole cards.' },
      { name: 'Bomb Pot Schedule', detail: 'Trigger automatic 4×BB Flop Bomb Pots every hand or every 3rd hand.' },
      { name: 'Mystery Bounty Chests', detail: 'Knocking out an opponent opens a Silver, Gold, or Royal Bounty Chest for bonus chips.' },
      { name: 'Turbo Escalating Blinds & Spin & Gold', detail: 'Escalate blinds 1.5× every 4–6 hands or enable 2×–25× Spin & Gold jackpot boosts.' },
    ],
  },
  {
    id: 'pov',
    title: 'Identity & POV',
    icon: <Camera size={13} />,
    entries: [
      { name: '16 Emblems, 6 Aura Frames & 6 Banners', detail: 'Customize your calling card and live table seat pod appearance—visible to every opponent.' },
      { name: 'Table Camera POV (0° / 9° / 15°)', detail: 'Switch between Overhead, 3D Broadcast Tilt, and First-Person Rail perspective—even mid-hand from the table header.' },
      { name: 'Card Face Finishes', detail: 'Choose Classic Ivory, Stealth Dark Obsidian neon cards, or Royal Gold luxury trim cards.' },
      { name: 'Stack Display ($ / BB / Both)', detail: 'View table chip stacks in raw dollars, Big Blinds (BB), or both simultaneously.' },
      { name: 'Custom Pot-% Raise Buttons', detail: 'Choose your 3 preferred quick-raise buttons (e.g. 33/66/100% or 50/100/150%) in Action Bar.' },
    ],
  },
  {
    id: 'table',
    title: 'Live Table Tools',
    icon: <Shield size={13} />,
    entries: [
      { name: '12 Live Variants (incl. Double Board & 3-Card PLO)', detail: 'Play Texas Hold’em, Omaha PLO, Double Board Hold’em (2 simultaneous 5-card boards, 50/50 split), 3-Card Omaha (PLO-3), Courchevel Spit-Flop, Irish 4→2, Short Deck 6+, Pineapple, Big O, AoF, Bomb Pot & Royal 20!', tag: '12 MODES' },
      { name: 'Squid Game, Bad Beat Jackpot, Run It 3× & Deal Maker', detail: 'Enable Stand-Up Squid Game (last without a win pays 3×BB), watch the progressive Bad Beat Jackpot grow on every hand, run All-Ins 1×/2×/3×, and settle tables with the live ICM Deal Maker!', tag: 'NEW' },
      { name: 'UTG 2× Straddle, 7-2 Bounty & All-In EV Cash-Out', detail: 'Enable Live 2×BB UTG Straddles, the legendary 7-2 Bounty Side-Game (win with 7-2 to collect 2×BB from everyone), and instant All-In EV Cash-Out Insurance before the River!', tag: 'NEW' },
      { name: 'Host Admin Control Center & Quick Table Hop (H)', detail: 'Hosts can Pause/Resume the table clock, scale blinds live, tune Bot AI difficulty (Rookie/Balanced/Shark), and kick/transfer Host. Press H anywhere on a table to Quick Hop across all 10 salons!', tag: 'HOST PRO' },
      { name: 'Run It Twice (Dual-Board All-In Splits)', detail: 'Hosts can toggle RIT 2× so All-In runouts deal 2 independent boards and split every pot 50/50 between Board 1 and Board 2.', tag: 'APEX PRO' },
      { name: 'Flash Cards, Live Flop Props & Rail Predictions', detail: 'Click Flash Cards at uncontested Showdowns, and stake free Arcade chips on Flop Props (Red 7×, Pair 5×, Ace+ 4×, Mono 16×) or Rail Winner Picks inside the right Equity HUD!', tag: 'TABLE' },
      { name: 'Custom Bet Typing, Auto-Top-Up & Live Ping', detail: 'Click the bet dollar readout to type any exact bet via keyboard, enable Auto-Top-Up in Settings, and monitor live WebSocket latency (ms) & auto-reconnect room recovery.', tag: 'QOL' },
      { name: 'Shareable Invite URLs (?join=CODE) & Auto-Rebuy', detail: 'Copy a direct ?join=CODE table invite URL from the table header, or enable Auto-Rebuy on Bust inside Settings → Gameplay.', tag: 'PRO' },
      { name: 'Live Monte Carlo Equity & +EV Advisor', detail: 'The right Equity HUD simulates 200+ rollouts in real time against active opponents, showing Win %, Tie %, detailed outs, and live +EV Call / Value Raise / -EV Fold edge badges.', tag: 'PRO HUD' },
      { name: 'Pro Time Bank (+15s)', detail: 'Every player receives a 30s Time Bank reserve—click +15s on tough turns to extend your live shot clock in real time.', tag: 'PRO' },
      { name: 'Multiplayer Animated Table Throwables', detail: 'Click any opponent seat pod to throw Tomatoes, Champagne, Ice Cubes, Bombs, Cash Rain, or Crowns in a live 3D arc visible to the entire table (muted in Zen Mode).', tag: 'SOCIAL' },
      { name: 'Hand Replay Theater & Copy Summary', detail: 'Open the Replay tab in the side drawer to step street-by-street through completed hands (Preflop → Showdown) with Play/Pause controls and 1-click Copy Hand Summary.', tag: 'REPLAY' },
      { name: 'Live Session Chip Sparkline', detail: 'Track your real-time bankroll curve, net session profit/loss, and peak stack directly inside the left Bankroll HUD.', tag: 'ANALYTICS' },
      { name: 'Smart HUD & Opponent Scout Notes', detail: 'Click any opponent’s seat pod to view live VPIP%, PFR%, KO count, assign a color tag (Shark/Loose/Aggro/Tight), and save private notes.' },
      { name: 'TV-Broadcast All-In Win Equity %', detail: 'When players are all-in, hole cards flip early and live Monte Carlo win percentages update across Flop, Turn, and River.' },
      { name: 'Pre-Action Auto-Controls', detail: 'Toggle Check/Fold, Auto Check, or Call Any while waiting for your turn to act instantly when action reaches you.' },
      { name: 'Rabbit Hunt & Instant Rebuy', detail: 'Click Rabbit Hunt during early showdowns to peek at undealt board cards, or Rebuy immediately if you bust to $0.' },
      { name: 'Signature Motto Emotes & Audited Ledger', detail: 'Drop your custom motto from the Emote dock and inspect every chip movement in the side Ledger.' },
    ],
  },
  {
    id: 'arcade',
    title: 'Arcade & Career',
    icon: <Dices size={13} />,
    entries: [
      { name: '15 Instant Arcade Games (Ultimate Hold’em & Cyber Dice)', detail: 'Play Ultimate Texas Hold’em, Cyber Dice 100, Apex Baccarat, Cyber Keno 80, Cyber Plinko, Cyber Roulette, Video Poker, Blackjack 21, Royal Crash, Cyber Mines, Casino War, Three Card, Hi-Lo, Flip & Royal Wheel.', tag: '15 GAMES' },
      { name: 'Playthrough Coach, 4P Equity Lab & Post-Flop Solver', detail: 'Inside Academy, train Flop→Turn→River decisions with EV grading in Playthrough Coach, run 500-trial 4-Player Monte Carlo simulations, and inspect 13×13 Post-Flop GTO strategies.', tag: 'ACADEMY PRO' },
      { name: 'Club Wars Boss Duels, VIP Armory Shop & PNG Share Cards', detail: 'Battle rival Club Captains in Compete → Clubs, unlock rare titles & themes with Arcade chips in Vault → Armory Shop, and render 1200×630 PNG Hand Share Cards from Replay & Hand Vault!', tag: 'APEX' },
      { name: '20-Tier Season Battle Pass & MTT Blind Clock', detail: 'Climb 20 Free & VIP Season Pass tiers in Compete for chips & exclusive prestige titles, or run a ticking Home-Game Tournament Director Blind Clock & Payout Architect.', tag: 'COMPETE' },
      { name: 'Persistent Hand History Vault & Mistake Tagger', detail: 'Every live hand is saved across sessions in Career → Hand Vault — bookmark great hands, tag GTO leaks (Hero Call / Bad Beat / Value Missed), add notes, and export .TXT histories.', tag: 'VAULT' },
      { name: 'Push/Fold Nash Chart & Exact ICM Calculator', detail: 'Inside Academy → Push/Fold & ICM, explore 6-max short-stack Nash shove grids (5BB–20BB) and compute exact Malmuth-Harville ICM prize-pool dollar equity.', tag: 'GTO SOLVER' },
      { name: 'Pro Leak-Finder, Clubs & Saved Custom Presets', detail: 'Diagnose leaks & Bankroll Risk-of-Ruin in Career, join Clubs & manage opponent scout dossiers in Compete, and save custom ruleset presets in Custom Studio.', tag: 'APEX' },
      { name: '3-Mode Poker Teacher & Speed Blitz', detail: 'Open Academy for Beginner, Intermediate & Pro GTO Math tracks (live EV/MDF sliders), plus the 60s Pre-Flop Speed Blitz reflex drill and Head-to-Head Odds Dueler.', tag: 'ACADEMY' },
      { name: '8-Player Championship Brackets', detail: 'Switch to Championships in Compete to play Cyber Turbo SNG, Mystery Bounty Cup, and Royal Grand Prix 8-player elimination brackets or launch a live Final Table.', tag: 'TOURNEY' },
      { name: 'VIP Mystery Vault Chests', detail: 'Unlock and crack Welcome, High-Roller Gold, and Quantum Crown Vault Chests in Career as you earn VIP XP.', tag: 'REWARDS' },
      { name: 'Royal Concierge FAQ Chatbot', detail: 'Tap "Ask FAQ Bot" in the bottom-right corner (or inside the table Rules menu) for instant answers on rules, math formulas, modes, and 1-click navigation.', tag: 'BOT' },
      { name: '7-Day VIP Check-In Streak', detail: 'Claim escalating daily rewards in the Career tab (+$1,000 up to +$10,000 Arcade chips + VIP XP) and monitor your Session Trajectory sparkline.' },
      { name: 'Daily Missions & Season 01 Leaderboard', detail: 'Complete live & arcade quests in Compete to claim bonus VIP XP and climb global rankings.' },
    ],
  },
  {
    id: 'shortcuts',
    title: 'Settings & Keys',
    icon: <Keyboard size={13} />,
    entries: [
      { name: 'Global UI Accent & Audio Packs', detail: 'Pick from 5 UI accent themes (Cyan, Gold, Emerald, Rose, Violet), adjust Master Volume (0–100%), and swap Casino/Cyber/Soft synth packs.' },
      { name: 'Confirm All-In Guard & Zen Mode', detail: 'Enable double-click All-In protection to prevent misclicks, or Zen Mode to hide opponent emote popups.' },
      { name: 'In-Game Hotkeys, Scroll Sizing & Theater Focus (Z)', detail: 'F=Fold · C=Check/Call · R=Raise · A=All-In · 1–4=Sizing · Mouse Wheel on slider = fine-step · $ / BB toggle · Z = Theater Zen Mode · H = Quick Table Hop · Esc = Close Modals.' },
    ],
  },
];

export const HelpGuideModal: React.FC<HelpGuideModalProps> = ({
  open,
  initialMode = 'tour',
  inLiveTable = false,
  onClose,
  onNavigateTab,
  onOpenSettings,
}) => {
  const [mode, setMode] = useState<'tour' | 'reference'>(initialMode);
  const [stepIdx, setStepIdx] = useState(0);
  const [chapterId, setChapterId] = useState<string>(inLiveTable ? 'table' : 'arena');
  const [search, setSearch] = useState('');

  const currentStep = TOUR_STEPS[stepIdx];

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) {
      const ch = GUIDE_CHAPTERS.find((c) => c.id === chapterId) ?? GUIDE_CHAPTERS[0];
      return ch.entries.map((e) => ({ ...e, chapter: ch.title }));
    }
    const matches: { name: string; detail: string; tag?: string; chapter: string }[] = [];
    for (const ch of GUIDE_CHAPTERS) {
      for (const e of ch.entries) {
        if (
          e.name.toLowerCase().includes(q) ||
          e.detail.toLowerCase().includes(q) ||
          ch.title.toLowerCase().includes(q)
        ) {
          matches.push({ ...e, chapter: ch.title });
        }
      }
    }
    return matches;
  }, [chapterId, search]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[96] bg-black/78 backdrop-blur-md flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="APEX ROYALE Interactive Help Guide"
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="w-[min(820px,96vw)] max-h-[88vh] flex flex-col rounded-2xl p-5 bg-[#070b15]/97 border border-cyan-400/35 shadow-[0_32px_95px_rgba(0,0,0,0.92)] backdrop-blur-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10 flex-wrap">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-cyan-400/15 border border-cyan-400/40 flex items-center justify-center">
                  <BookOpen size={16} className="text-cyan-300" />
                </div>
                <div>
                  <h2
                    className="text-base sm:text-lg font-bold text-white leading-tight"
                    style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                  >
                    APEX ROYALE Interactive Guide
                  </h2>
                  <p className="text-[10.5px] font-mono text-slate-400">
                    Walkthrough of every mode, customization studio, table tool &amp; shortcut
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="cyber-nav-rail">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      setMode('tour');
                    }}
                    className={`cyber-nav-tab ${mode === 'tour' ? 'is-active' : ''}`}
                  >
                    {mode === 'tour' && <span className="cyber-nav-laser" />}
                    <Sparkles size={12} />
                    <span>6-Step Tour</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.play('click');
                      setMode('reference');
                    }}
                    className={`cyber-nav-tab ${mode === 'reference' ? 'is-active' : ''}`}
                  >
                    {mode === 'reference' && <span className="cyber-nav-laser" />}
                    <BookOpen size={12} />
                    <span>All Features</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close help guide"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* MODE 1: INTERACTIVE 6-STEP GUIDED WALKTHROUGH */}
            {mode === 'tour' && (
              <div className="flex-1 flex flex-col justify-between gap-4 pt-4 overflow-y-auto">
                {/* Step Indicator Strip */}
                <div className="grid grid-cols-6 gap-1.5">
                  {TOUR_STEPS.map((s, idx) => (
                    <button
                      key={s.num}
                      type="button"
                      onClick={() => {
                        soundEngine.play('click');
                        setStepIdx(idx);
                      }}
                      className={`py-1.5 px-2 rounded-lg border font-mono text-[10px] font-bold transition cursor-pointer ${
                        idx === stepIdx
                          ? 'bg-cyan-400/20 border-cyan-400 text-cyan-200 shadow-[0_0_14px_rgba(34,211,238,0.2)]'
                          : idx < stepIdx
                          ? 'bg-emerald-400/10 border-emerald-400/35 text-emerald-300'
                          : 'bg-white/[0.03] border-white/10 text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      STEP {s.num}
                    </button>
                  ))}
                </div>

                {/* Active Step Showcase Card */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentStep.num}
                    initial={{ opacity: 0, x: 18 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -18 }}
                    transition={{ duration: 0.2 }}
                    className="p-5 rounded-2xl bg-gradient-to-br from-white/[0.06] via-white/[0.025] to-transparent border border-cyan-400/30 flex flex-col gap-4"
                  >
                    <div className="flex items-start justify-between gap-4 flex-wrap">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-cyan-400/10 border border-cyan-400/35 flex items-center justify-center shrink-0">
                          {currentStep.icon}
                        </div>
                        <div>
                          <span className="font-mono text-[10px] font-bold tracking-[0.2em] text-cyan-300 uppercase">
                            {currentStep.num} // {currentStep.subtitle}
                          </span>
                          <h3
                            className="text-xl font-bold text-white mt-0.5"
                            style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                          >
                            {currentStep.title}
                          </h3>
                        </div>
                      </div>

                      {!inLiveTable && (currentStep.targetTab || currentStep.num === '06') && (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.play('click');
                            onClose();
                            if (currentStep.targetTab && onNavigateTab) {
                              onNavigateTab(currentStep.targetTab);
                            } else if (currentStep.num === '06' && onOpenSettings) {
                              onOpenSettings();
                            }
                          }}
                          className="cyber-btn-ghost cyber-btn-xs"
                        >
                          <span>{currentStep.targetLabel}</span>
                          <ArrowRight size={12} />
                        </button>
                      )}
                    </div>

                    <p className="text-sm text-slate-300 leading-relaxed">
                      {currentStep.desc}
                    </p>

                    <ul className="flex flex-col gap-2">
                      {currentStep.highlights.map((item, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2.5 p-2.5 rounded-xl bg-black/40 border border-white/[0.07] text-xs text-slate-200 leading-relaxed"
                        >
                          <span className="w-5 h-5 rounded-md bg-cyan-400/15 text-cyan-300 font-mono text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                            {i + 1}
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                </AnimatePresence>

                {/* Step Navigation Footer */}
                <div className="flex items-center justify-between pt-2 border-t border-white/10">
                  <button
                    type="button"
                    disabled={stepIdx === 0}
                    onClick={() => {
                      soundEngine.play('click');
                      setStepIdx((i) => Math.max(0, i - 1));
                    }}
                    className="cyber-btn-ghost cyber-btn-xs disabled:opacity-35"
                  >
                    <ChevronLeft size={13} />
                    <span>Previous</span>
                  </button>

                  <span className="font-mono text-xs text-slate-400">
                    {stepIdx + 1} / {TOUR_STEPS.length}
                  </span>

                  {stepIdx < TOUR_STEPS.length - 1 ? (
                    <div className="cyber-btn-wrap">
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.play('click');
                          setStepIdx((i) => Math.min(TOUR_STEPS.length - 1, i + 1));
                        }}
                        className="cyber-btn-primary cyber-btn-sm"
                      >
                        <span>Next Step</span>
                        <ChevronRight size={13} />
                      </button>
                    </div>
                  ) : (
                    <div className="cyber-btn-wrap">
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.play('claim');
                          onClose();
                        }}
                        className="cyber-btn-primary cyber-btn-sm"
                      >
                        <span>Got It — Ready to Play</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* MODE 2: SEARCHABLE COMPLETE FEATURE ENCYCLOPEDIA */}
            {mode === 'reference' && (
              <div className="flex-1 flex flex-col gap-3 pt-3 min-h-0 overflow-hidden">
                <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-black/50 border border-white/15 focus-within:border-cyan-400">
                  <Search size={14} className="text-cyan-300 shrink-0" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search any option, poker mode, shortcut, or POV setting..."
                    className="flex-1 bg-transparent text-xs text-white placeholder:text-slate-500 outline-none"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch('')}
                      className="text-[10px] font-mono text-slate-400 hover:text-white cursor-pointer"
                    >
                      CLEAR
                    </button>
                  )}
                </div>

                {!search && (
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {GUIDE_CHAPTERS.map((ch) => (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => {
                          soundEngine.play('click');
                          setChapterId(ch.id);
                        }}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[10.5px] font-semibold whitespace-nowrap cursor-pointer transition ${
                          chapterId === ch.id
                            ? 'bg-cyan-400/20 border-cyan-400 text-cyan-200'
                            : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white'
                        }`}
                      >
                        {ch.icon}
                        <span>{ch.title}</span>
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex-1 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5 pr-1 content-start">
                  {filteredEntries.length === 0 ? (
                    <div className="col-span-full py-10 text-center text-xs font-mono text-slate-500">
                      No matching guide entries for &ldquo;{search}&rdquo;.
                    </div>
                  ) : (
                    filteredEntries.map((entry) => (
                      <div
                        key={`${entry.chapter}-${entry.name}`}
                        className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.09] flex flex-col gap-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-white">{entry.name}</span>
                          <span className="px-1.5 py-0.5 rounded bg-cyan-400/10 border border-cyan-400/30 font-mono text-[9px] text-cyan-300 shrink-0">
                            {entry.tag ?? entry.chapter}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 leading-relaxed">
                          {entry.detail}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
