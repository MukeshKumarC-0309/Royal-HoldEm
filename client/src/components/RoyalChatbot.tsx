import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Bot,
  MessageCircleQuestion,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { soundEngine } from '../utils/soundEngine';
import type { GuideTargetTab } from './HelpGuideModal';

export interface BotActionLink {
  label: string;
  targetTab?: GuideTargetTab;
  openSettings?: boolean;
  openHelp?: boolean;
}

interface ChatEntry {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  action?: BotActionLink;
  followUps?: string[];
}

interface FaqItem {
  keywords: string[];
  phrases?: string[];
  answer: string;
  action?: BotActionLink;
  followUps?: string[];
}

const FAQ_KNOWLEDGE: FaqItem[] = [
  {
    keywords: ['host', 'private', 'friend', 'friends', 'code', 'invite', 'room', 'join', 'share'],
    phrases: ['play with friends', 'room code', 'private table', 'create room'],
    answer:
      'Click "Host Private" in the Arena (or open Custom Studio) to generate a unique 6-character Table Access Code. Share that code with up to 5 friends — they type it into the 6-box Access Console on the Arena screen to join immediately. As the table Host, you also have exclusive admin controls to add or remove AI bots!',
    action: { label: 'Open Custom Mode Studio', targetTab: 'custom' },
    followUps: ['How do bots work?', 'What are the 8 poker modes?'],
  },
  {
    keywords: ['bot', 'bots', 'ai', 'solo', 'computer', 'remove', 'add'],
    phrases: ['add bot', 'remove bot'],
    answer:
      'Only the table Host can add or remove AI bots. Click "+ Bot" on any empty seat or "Add Bot" in the top table header to fill seats up to 6-max, or click the small × on a bot’s seat pod to remove them. Bots play with distinct personas and react to equity, raises, and Crazy Pineapple discards!',
    followUps: ['How do I host a private table?', 'How does Time Bank work?'],
  },
  {
    keywords: ['learn', 'teach', 'teacher', 'beginner', 'tutorial', 'academy', 'course', 'start', 'new'],
    phrases: ['learn poker', 'how to play', 'poker teacher', 'start learning'],
    answer:
      'Head to the Academy tab for the 3-Mode Interactive Poker Teacher! Choose your starting point: Mode 1 (Beginner Foundations — rules, positions & hand rankings), Mode 2 (Intermediate Tactics — ranges, C-betting & outs), or Mode 3 (Pro Math & GTO — combinatorics, EV, MDF & live calculators).',
    action: { label: 'Open 3-Mode Poker Teacher', targetTab: 'academy' },
    followUps: ['Explain Pot Odds', 'What is Rule of 4 and 2?', 'What is MDF?'],
  },
  {
    keywords: ['pot', 'odds', 'call', 'break-even', 'breakeven', 'implied'],
    phrases: ['pot odds', 'implied odds', 'when to call'],
    answer:
      'Pot Odds = Call ÷ (Current Pot + Opponent Bet + Call). For example, facing a $100 bet into a $200 pot means paying $100 to win $400 total → you need 25% win equity to break even! On live tables, the right Equity HUD computes both your Monte Carlo Win Equity and Pot Odds automatically and flashes a +EV / -EV badge.',
    action: { label: 'Open Pro Math Lab', targetTab: 'academy' },
    followUps: ['What is Expected Value (EV)?', 'What is Rule of 4 and 2?'],
  },
  {
    keywords: ['rule', '4', '2', 'outs', 'flush', 'draw', 'straight', 'hit'],
    phrases: ['rule of 4', 'count outs', 'flush draw', 'straight draw'],
    answer:
      'The Rule of 4 and 2 estimates draw equity in seconds: on the Flop (2 cards to come), multiply your clean outs by 4%. On the Turn (1 card left), multiply by 2%. Examples: Flush Draw (9 outs ≈ 36% Flop / 18% Turn), Open-Ended Straight (8 outs ≈ 32% / 16%), Combo Draw (15 outs ≈ 54%!).',
    action: { label: 'Try Pro Math Lab', targetTab: 'academy' },
    followUps: ['Explain Pot Odds', 'What is EV?'],
  },
  {
    keywords: ['ev', 'expected', 'value', 'fold', 'equity', 'math', 'probability', 'gto'],
    phrases: ['expected value', 'fold equity', 'poker math'],
    answer:
      'Expected Value (EV) measures average long-term profit: EV(Call) = (Win% × FinalPot) − Call. For bluffs/semi-bluffs, combine Fold Equity: EV = (Fold% × Pot) + ((1−Fold%) × [(Win% × FinalPot) − Bet]). Try the interactive sliders in Mode 3 of the Poker Teacher to test any scenario live!',
    action: { label: 'Open EV & GTO Calculator', targetTab: 'academy' },
    followUps: ['What is MDF?', 'How do blockers and combos work?'],
  },
  {
    keywords: ['mdf', 'minimum', 'defense', 'bluff', 'ratio', 'frequency', 'polarized'],
    phrases: ['minimum defense', 'bluff ratio', 'how often to bluff'],
    answer:
      'GTO Minimum Defense Frequency: MDF = Pot ÷ (Pot + Bet). Against a 100% pot bet, defend at least 50% of your range so villain cannot profit with random bluffs. Optimal River Bluff Share = Bet ÷ (Pot + 2×Bet) — for a pot-sized bet, aim for 2 value hands per 1 bluff (33.3% bluffs).',
    action: { label: 'Open GTO Math Lab', targetTab: 'academy' },
    followUps: ['How do blockers work?', 'Explain Pot Odds'],
  },
  {
    keywords: ['blocker', 'blockers', 'combo', 'combos', 'combinatorics', '1326'],
    phrases: ['card blockers', 'hand combos'],
    answer:
      'A 52-card deck has C(52,2) = 1,326 starting hands: 6 combos per pocket pair, 4 per suited hand, and 12 per offsuit hand. Blockers matter because holding A♠ cuts your opponent’s Pocket Aces in half (from 6 down to 3 combos) and removes 100% of their Nut Flushes on a spade board!',
    action: { label: 'Study Pro Math Track', targetTab: 'academy' },
  },
  {
    keywords: ['short', 'deck', '6+', '36', 'triton'],
    phrases: ['short deck', 'flush beats full house'],
    answer:
      'Short Deck 6+ removes all 2s–5s (36-card deck). Because flushes are mathematically rarer than full houses in a 36-card deck, a FLUSH beats a FULL HOUSE! Also, A-6-7-8-9 counts as the lowest straight and every hand posts Antes. House code: DECK6P.',
    followUps: ['How does Omaha PLO work?', 'What is Crazy Pineapple?'],
  },
  {
    keywords: ['omaha', 'plo', 'big', 'four', 'five', 'pot-limit'],
    phrases: ['pot limit omaha', 'big o'],
    answer:
      'In Pot-Limit Omaha (4 hole cards, code OMAHA4) and Big O (5 hole cards, code BIGO5C), you MUST use EXACTLY 2 cards from your hand and EXACTLY 3 cards from the board — never 1 or 3 from your hand! Raises are capped at the size of the pot.',
    followUps: ['What is Crazy Pineapple?', 'Explain Short Deck 6+'],
  },
  {
    keywords: ['pineapple', 'crazy', 'discard', '3'],
    phrases: ['crazy pineapple'],
    answer:
      'In Crazy Pineapple (code PINE3C), every player is dealt 3 hole cards preflop. Right after the 3-card Flop lands, you click 1 of your 3 cards to discard face-down before Flop betting begins!',
  },
  {
    keywords: ['easter', 'egg', 'eggs', 'secret', 'secrets', 'konami', 'cheat', '72o'],
    phrases: ['easter egg', 'secret commands', 'hidden features'],
    answer:
      'Shhh... 🥚 APEX ROYALE hides 10 secret Easter Eggs! Try the classic Konami Code on your keyboard, play ♠ ♥ ♦ ♣ in order on the loading screen synth pad, tap the loading crown 7×, double-click the pot chips, tap the dealer card shoe 5×, or type /barrelroll, /disco, /confetti, /flip, or /magic8 in live table chat!',
    action: { label: 'Open Settings (Transition Engine & Intro Replay)', openSettings: true },
  },
  {
    keywords: ['transition', 'transitions', 'peel', 'squeeze', 'ambient', 'lounge', 'riffle'],
    phrases: ['card peel', 'screen transitions', 'ambient lounge'],
    answer:
      'Open Settings → Appearance to choose between 4 transition engines (3D Card Flip, Cyber Warp, Holo Iris, Silk Glide) or replay the interactive Loading Screen anytime! You can also enable VIP Card-Peel Squeeze mode under Player POV, toggle the Ambient Lounge Synth under Audio, and click "Riffle" at live tables to shuffle clay chips.',
    action: { label: 'Open Settings Center', openSettings: true },
  },
  {
    keywords: ['bomb', 'royal', '20', 'all-in', 'aof', 'modes', 'variants', '12', 'courchevel', 'irish', 'spit', 'double', 'board', 'plo3'],
    phrases: ['poker modes', 'all 12 modes', 'double board', '3-card omaha', 'courchevel', 'irish poker'],
    answer:
      'APEX ROYALE features 12 live multiplayer variants: Texas Hold’em (ROYALE), Omaha PLO (OMAHA4), Double Board Hold’em (DBLBRD — 2 live boards, 50/50 split!), 3-Card Omaha PLO-3 (PLO3CR), Courchevel 5-Card Spit-Flop (COURCH), Irish Poker 4→2 (IRISH4), Short Deck 6+ (DECK6P), Crazy Pineapple (PINE3C), Big O 5-Card (BIGO5C), All-In or Fold (AOFVIP), Bomb Pot Arena (BOMBPOT), and Royal Flush 20 (ROYAL20)!',
    action: { label: 'Go to 3D Arena', targetTab: 'home' },
  },
  {
    keywords: ['arcade', 'mini', 'minigame', 'games', 'crash', 'mines', 'war', 'blackjack', 'wheel', 'video', 'plinko', 'roulette', 'baccarat', 'keno', 'ultimate', 'dice', '15'],
    phrases: ['mini games', '15 games', '15 mini-games', 'arcade games', 'ultimate holdem', 'cyber dice', 'baccarat', 'cyber keno'],
    answer:
      'The Poker Arcade features 15 instant-play games: Ultimate Texas Hold’em, Cyber Dice 100, Apex Baccarat (Punto Banco), Cyber Keno 80, Cyber Plinko, Cyber Roulette, Video Poker 5-Draw, Cyber Blackjack 21, Royal Crash, Cyber Mines 5×5, Casino War, Three Card Poker, Hi-Lo Streak, Hold’em Flip, and Royal Wheel — all earning VIP XP!',
    action: { label: 'Open 15-Game Arcade', targetTab: 'arcade' },
    followUps: ['How does the Armory Shop work?', 'How does the Season Pass work?'],
  },
  {
    keywords: ['time', 'bank', 'timer', 'clock', 'extra', '15s', 'slow'],
    phrases: ['time bank', 'more time'],
    answer:
      'Every seated player gets a 30-second Pro Time Bank reserve! On your active turn, click the "+15s" clock button in the Action Bar top row to add 15 extra seconds immediately. Your reserve refills on Rebuy or New Tournament.',
  },
  {
    keywords: ['throw', 'throwable', 'tomato', 'champagne', 'bomb', 'crown', 'ice', 'emote', 'zen'],
    phrases: ['throw items', 'table throwables', 'mute emotes'],
    answer:
      'Click any opponent’s seat pod at a live table to open their Smart HUD — at the bottom you’ll find 6 animated Table Throwables (🍅 🥂 🧊 💣 💰 👑) that fly across the table in real time! Want zero distractions? Enable "Zen Focus Mode" under Settings → Gameplay to mute emotes and throwables.',
    action: { label: 'Open Settings Center', openSettings: true },
  },
  {
    keywords: ['replay', 'history', 'hand', 'copy', 'ledger', 'transaction', 'audit'],
    phrases: ['hand replay', 'replay theater', 'copy hand'],
    answer:
      'Click "Replay" in the live table header (or switch to the Replay tab inside the side Drawer) to scrub your last 15 completed hands street-by-street (Preflop → Flop → Turn → River → Showdown) with Play/Pause playback and 1-click "Copy Hand" sharing. The Ledger tab audits every chip move.',
  },
  {
    keywords: ['settings', 'customize', 'theme', 'accent', 'color', 'volume', 'sound', 'audio', 'pov', 'camera', 'cards', 'all-in', 'guard'],
    phrases: ['change theme', 'change cards', 'sound pack', 'confirm all-in', 'camera angle'],
    answer:
      'Open the 5-tab Settings Center (gear icon) to customize Global UI Accent Themes (Cyan, Gold, Emerald, Rose, Violet), 3 Audio Synth Packs + Master Volume, Table Camera POV (0°/9°/15°), Dark Cyber / Royal Gold card faces, 4-Color Deck, Confirm All-In double-tap protection, High-Contrast borders, and JSON config export!',
    action: { label: 'Open Settings Center', openSettings: true },
    followUps: ['How do I customize my avatar & banner?', 'What are the keyboard shortcuts?'],
  },
  {
    keywords: ['avatar', 'emblem', 'banner', 'frame', 'tag', 'title', 'motto', 'profile', 'identity'],
    phrases: ['player profile', 'club tag', 'aura frame'],
    answer:
      'Click your avatar crest in the top-right header for quick swaps, or open the Vault tab for the full Player Identity Studio — pick from 16 Cyber Emblems, 6 animated Aura Frames, 6 Seat Banners, a [CLUB] tag, Prestige Title, Playstyle Archetype, and a Signature Motto you can flash at live tables!',
    action: { label: 'Open Identity Vault', targetTab: 'vault' },
  },
  {
    keywords: ['shortcut', 'shortcuts', 'hotkey', 'hotkeys', 'key', 'keyboard', 'swipe', 'touchpad'],
    phrases: ['keyboard shortcuts', 'touchpad swipe'],
    answer:
      'Lobby: Swipe 2 fingers left/right on touchpad or ←/→ to rotate 10 modes · Ctrl+K opens Command Palette · ? or F1 opens the Help Guide. Live Table: F = Fold · C = Check/Call · R = Bet/Raise · A = All-In · 1–4 = Bet Presets · T = +15s Time Bank · H = Quick Table Hop · Space = Deal Hand · Shift+? = Hotkey Legend.',
    action: { label: 'Open Full Help Guide', openHelp: true },
  },
  {
    keywords: ['side', 'pot', 'split', 'eliminated', 'bust', 'rebuy', 'rabbit', 'hunt', 'bounty', 'spin'],
    phrases: ['side pot', 'rabbit hunt', 'mystery bounty', 'how to rebuy'],
    answer:
      'Eliminated at $0? Click the gold "Rebuy" button in the Action Bar to reload immediately for the next hand. Finished early before the River? Click "Rabbit Hunt" at Showdown to peek at undealt Turn/River cards. Enable Mystery Bounties & Spin Multipliers inside the Custom Mode Studio!',
    action: { label: 'Open Custom Mode Studio', targetTab: 'custom' },
  },
  {
    keywords: ['straddle', '7-2', '72', 'cashout', 'insurance', 'pause', 'host', 'solver', 'pass', 'season', 'clock', 'vault', 'hop', 'topup', 'privacy', 'squid', 'bad', 'beat', 'jackpot', 'chop', 'deal', 'armory', 'shop', 'png', 'coach', 'multiway', 'zen', 'sit'],
    phrases: ['straddle', '7-2 bounty', 'squid game', 'bad beat jackpot', 'deal maker', 'run it 3', 'armory shop', 'playthrough coach', '4p equity', 'png card', 'sit out', 'zen mode'],
    answer:
      'APEX ROYALE Pro Suite includes: Double Board Hold’em, 3-Card PLO, Stand-Up Squid Game (3×BB penalty), Progressive Bad Beat Jackpot, Run It 1×/2×/3×, Live ICM Deal Maker, 7-2 Bounty, UTG Straddle, All-In EV Cash-Out, Sit Out Next Hand, Theater Zen Mode (Z), Scroll-Wheel & BB Bet Sizing, 1200×630 PNG Share Cards, Academy Playthrough Coach & 4P Monte Carlo Equity Lab, Club Wars Boss Duels, and VIP Armory Shop!',
    action: { label: 'Open Full Help Guide', openHelp: true },
  },
  {
    keywords: ['run', 'twice', 'rit', 'flash', 'bluff', 'show', 'icm', 'nash', 'push', 'fold', 'plinko', 'roulette', 'club', 'clubs', 'leak', 'analytics', 'brm', 'invite', 'link'],
    phrases: ['run it twice', 'show cards', 'flash bluff', 'icm calculator', 'push fold', 'cyber plinko', 'royal roulette', 'invite link', 'leak finder'],
    answer:
      'APEX ROYALE includes: Host Run It Twice (RIT 2× dual-board All-In splits), Flash Cards on uncontested wins, 1-click ?join=CODE Invite Links, 13 Arcade Games (including Baccarat, Keno 80, Plinko & Roulette), Academy Post-Flop Solver + Push/Fold Nash Chart + ICM Calculator, Compete Season Pass + MTT Blind Clock + Clubs, and Career Hand Vault & Leak Finder!',
    action: { label: 'Open Full Help Guide', openHelp: true },
  },
  {
    keywords: ['tournament', 'bracket', 'sng', 'championship', 'cup', 'grand', 'prix'],
    phrases: ['sit and go', 'tournament bracket', '8 player'],
    answer:
      'Open the Compete tab and switch to "8-Player Championships" to enter Cyber Turbo SNG, Mystery Bounty Cup, or Royal Grand Prix brackets — play round-by-round elimination brackets for huge chip payouts & VIP XP, or launch a live 6-max Final Table!',
    action: { label: 'Open 8-Player Championships', targetTab: 'compete' },
  },
  {
    keywords: ['blitz', 'speed', 'duel', 'dueler', 'cooler', 'chest', 'chests', 'vault'],
    phrases: ['speed blitz', 'odds dueler', 'mystery chest'],
    answer:
      'Test your pre-flop reflexes in Academy → "Speed Blitz & Odds Dueler" (60-second GTO drill + live 360-rollout Head-to-Head Hand Dueler!), and crack unlockable VIP Mystery Vault Chests in the Career tab for up to +$9,000 bonus Arcade chips!',
    action: { label: 'Open Speed Blitz & Dueler', targetTab: 'academy' },
  },
  {
    keywords: ['streak', 'daily', 'xp', 'vip', 'mission', 'quest', 'leaderboard', 'reload', 'chips'],
    phrases: ['daily streak', 'reload chips', 'vip rank'],
    answer:
      'Claim your 7-Day Daily Check-In Streak in the Career tab for escalating free Arcade chips (+$1,000 up to +$10,000) and VIP XP, and claim completed Daily Missions in the Compete tab. If your Arcade Bankroll dips below $1,000, a free "Reload +$5,000" button appears automatically!',
    action: { label: 'Open Career & Streak', targetTab: 'career' },
  },
];

const QUICK_PROMPTS = [
  'How do Pot Odds work?',
  'What are the 12 poker modes?',
  'What are the 15 mini-games?',
  'How do Squid Game & Bad Beat Jackpot work?',
  'How do I learn poker math?',
  'How to customize UI & POV?',
];

function findBestAnswer(query: string): {
  text: string;
  action?: BotActionLink;
  followUps?: string[];
} {
  const q = query.toLowerCase().trim();
  if (!q) {
    return {
      text: 'Ask me anything about APEX ROYALE features, poker rules, probability math, or shortcuts!',
    };
  }

  if (/^(hi|hello|hey|yo|sup|hola)\b/.test(q)) {
    return {
      text: 'Hey! I’m the APEX ROYALE AI Concierge. Ask me about any of the 12 poker modes, 15 Arcade mini-games, Squid Game / Bad Beat Jackpot / Double Board, Playthrough Coach, or poker math!',
      followUps: ['What are the 12 poker modes?', 'What are the 15 mini-games?', 'How do Squid Game & Bad Beat Jackpot work?'],
    };
  }

  const tokens = q.replace(/[^a-z0-9+\-\s]/g, ' ').split(/\s+/).filter(Boolean);
  let bestScore = 0;
  let bestItem: FaqItem | null = null;

  for (const item of FAQ_KNOWLEDGE) {
    let score = 0;
    if (item.phrases) {
      for (const phrase of item.phrases) {
        if (q.includes(phrase)) score += 6;
      }
    }
    for (const kw of item.keywords) {
      if (tokens.includes(kw)) score += 3;
      else if (kw.length >= 4 && q.includes(kw)) score += 1.5;
    }
    if (score > bestScore) {
      bestScore = score;
      bestItem = item;
    }
  }

  if (bestItem && bestScore >= 2.5) {
    return {
      text: bestItem.answer,
      action: bestItem.action,
      followUps: bestItem.followUps,
    };
  }

  return {
    text: 'Great question! I couldn’t find an exact match for that phrase — try asking about Pot Odds, EV/MDF math, hosting private rooms, Time Bank, Table Throwables, Hand Replay, or open the searchable Help Guide for every option.',
    action: { label: 'Open Searchable Help Guide', openHelp: true },
    followUps: ['How do Pot Odds work?', 'What are the 8 poker modes?', 'How to customize UI & POV?'],
  };
}

interface RoyalChatbotProps {
  inLiveTable: boolean;
  showFloatingFab?: boolean;
  externalOpen?: boolean;
  onExternalClose?: () => void;
  onNavigateTab?: (tab: GuideTargetTab) => void;
  onOpenSettings?: () => void;
  onOpenHelp?: () => void;
}

const WELCOME_MSG: ChatEntry = {
  id: 'welcome',
  sender: 'bot',
  text: 'Welcome to APEX ROYALE! I’m your instant FAQ & Poker Coach assistant. Ask me about any game mode, setting, or probability formula (Pot Odds, EV, MDF, Outs) — or tap a topic below!',
  followUps: QUICK_PROMPTS.slice(0, 4),
};

export const RoyalChatbot: React.FC<RoyalChatbotProps> = ({
  inLiveTable,
  showFloatingFab = true,
  externalOpen,
  onExternalClose,
  onNavigateTab,
  onOpenSettings,
  onOpenHelp,
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = inLiveTable ? Boolean(externalOpen) : internalOpen || Boolean(externalOpen);
  const [messages, setMessages] = useState<ChatEntry[]>([WELCOME_MSG]);
  const [draft, setDraft] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, open]);

  const closeChat = () => {
    setInternalOpen(false);
    onExternalClose?.();
  };

  const askQuestion = (rawText: string) => {
    const clean = rawText.trim();
    if (!clean) return;
    soundEngine.play('click');
    const userMsg: ChatEntry = {
      id: `u-${Date.now()}-${Math.random()}`,
      sender: 'user',
      text: clean,
    };
    const reply = findBestAnswer(clean);
    const botMsg: ChatEntry = {
      id: `b-${Date.now()}-${Math.random()}`,
      sender: 'bot',
      text: reply.text,
      action: reply.action,
      followUps: reply.followUps,
    };
    setMessages((prev) => [...prev.slice(-24), userMsg, botMsg]);
    setDraft('');
  };

  const handleAction = (action: BotActionLink) => {
    soundEngine.play('click');
    closeChat();
    if (action.openSettings) {
      onOpenSettings?.();
    } else if (action.openHelp) {
      onOpenHelp?.();
    } else if (action.targetTab && !inLiveTable) {
      onNavigateTab?.(action.targetTab);
    }
  };

  return (
    <>
      {/* Sleek Floating Concierge Launcher on Arena (Header Bot orb launches it cleanly on all other tabs with zero overlap!) */}
      {!inLiveTable && showFloatingFab && !open && (
        <motion.button
          type="button"
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => {
            soundEngine.play('click');
            setInternalOpen(true);
          }}
          title="Ask Royal FAQ & Poker Coach Chatbot"
          className="royal-concierge-fab fixed bottom-[92px] right-5 z-[70] h-10 px-3.5 rounded-full bg-gradient-to-r from-[#0a1326] to-[#0d1c36] border border-cyan-400/55 text-cyan-100 flex items-center gap-2 cursor-pointer backdrop-blur-xl"
        >
          <span className="w-6 h-6 rounded-full bg-cyan-400/20 border border-cyan-400/50 flex items-center justify-center">
            <Bot size={14} className="text-cyan-300" />
          </span>
          <span className="text-xs font-bold tracking-wide pr-0.5">Ask FAQ Bot</span>
        </motion.button>
      )}

      {/* Floating Glass Concierge Window */}
      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label="APEX ROYALE FAQ & Poker Coach Chatbot"
            initial={{ opacity: 0, y: 20, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            className="fixed bottom-5 right-5 z-[92] w-[min(370px,calc(100vw-24px))] h-[min(510px,76vh)] rounded-2xl bg-[#070b15]/97 border border-cyan-400/40 shadow-[0_28px_80px_rgba(0,0,0,0.9),0_0_32px_rgba(34,211,238,0.16)] backdrop-blur-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-4 py-3 border-b border-white/10 bg-white/[0.03] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-cyan-400/15 border border-cyan-400/45 flex items-center justify-center">
                  <MessageCircleQuestion size={16} className="text-cyan-300" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <span>APEX Concierge Bot</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                  </div>
                  <div className="text-[10px] font-mono text-slate-400">
                    Instant FAQs · Rules · Poker Math
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.play('click');
                    setMessages([WELCOME_MSG]);
                  }}
                  title="Reset chat"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <RotateCcw size={13} />
                </button>
                <button
                  type="button"
                  onClick={closeChat}
                  aria-label="Close FAQ Chatbot"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X size={15} />
                </button>
              </div>
            </div>

            {/* Messages Thread */}
            <div className="flex-1 overflow-y-auto p-3.5 flex flex-col gap-3">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col gap-1.5 ${
                    m.sender === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[88%] px-3 py-2.5 rounded-2xl text-xs leading-relaxed ${
                      m.sender === 'user'
                        ? 'bg-cyan-400/20 border border-cyan-400/45 text-cyan-50 rounded-br-sm'
                        : 'bg-white/[0.05] border border-white/10 text-slate-200 rounded-bl-sm'
                    }`}
                  >
                    {m.text}
                  </div>

                  {m.action && (!m.action.targetTab || !inLiveTable) && (
                    <button
                      type="button"
                      onClick={() => handleAction(m.action!)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-400/15 border border-cyan-400/45 text-[11px] font-bold text-cyan-200 hover:bg-cyan-400/25 transition cursor-pointer"
                    >
                      <Sparkles size={11} />
                      <span>{m.action.label}</span>
                      <ArrowRight size={11} />
                    </button>
                  )}

                  {m.followUps && m.followUps.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 max-w-[95%]">
                      {m.followUps.map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => askQuestion(q)}
                          className="px-2.5 py-1 rounded-full bg-white/[0.04] hover:bg-cyan-400/15 border border-white/12 hover:border-cyan-400/40 text-[10.5px] text-slate-300 hover:text-cyan-100 transition cursor-pointer"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              <div ref={endRef} />
            </div>

            {/* Input Footer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                askQuestion(draft);
              }}
              className="p-2.5 border-t border-white/10 bg-black/40 flex items-center gap-2"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Ask a poker or feature FAQ..."
                className="flex-1 bg-white/[0.06] border border-white/12 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500 outline-none focus:border-cyan-400"
              />
              <button
                type="submit"
                disabled={!draft.trim()}
                aria-label="Send FAQ question"
                className="w-8 h-8 rounded-xl bg-cyan-400/20 border border-cyan-400/45 text-cyan-200 hover:bg-cyan-400/30 disabled:opacity-40 flex items-center justify-center cursor-pointer"
              >
                <Send size={13} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
