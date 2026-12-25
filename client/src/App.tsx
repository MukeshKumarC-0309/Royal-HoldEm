import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type {
  BotDifficulty,
  ChatMessage,
  CreateRoomPayload,
  PlayerActionType,
  RoomSummary,
  TableEmoteEvent,
  TableState,
  TableThrowableEvent,
  ThrowableKind,
} from '@shared/types';
import { BlackjackPortalTransition } from './blackjack/BlackjackPortalTransition';
import { BlackjackSuiteView } from './blackjack/BlackjackSuiteView';
import { loadBlackjackQoL } from './blackjack/catalog';
import type { PortalTransitionStyle } from './blackjack/types';
import {
  createWindowSyncBridge,
  isStandaloneBlackjackUrl,
  openBlackjackPopoutWindow,
  updateSuiteUrl,
} from './blackjack/windowSync';
import { EasterEggOverlay, type CoinFlipEvent, type EggBannerEvent } from './components/EasterEggOverlay';
import { FounderVaultModal } from './components/FounderVaultModal';
import { HelpGuideModal, type GuideTargetTab } from './components/HelpGuideModal';
import { LoadingScreen } from './components/LoadingScreen';
import { LobbyView } from './components/LobbyView';
import { PokerTableView } from './components/PokerTableView';
import { RoyalChatbot } from './components/RoyalChatbot';
import { SettingsModal } from './components/SettingsModal';
import { socket } from './socket';
import {
  EASTER_EGGS,
  FOUNDER_UNLIMITED_DISPLAY_BANKROLL,
  loadDiscoveredEggs,
  loadFounderVault,
  recordDiscoveredEgg,
  saveFounderVault,
  type FounderVaultState,
} from './utils/founderVault';
import {
  DAILY_STREAK_REWARDS,
  DEFAULT_CAREER_STATS,
  getTodayDateKey,
  loadCareerStats,
  saveCareerStats,
  type CareerStats,
} from './types/careerStats';
import {
  DEFAULT_PREFERENCES,
  loadPreferences,
  savePreferences,
  type UserPreferences,
} from './types/preferences';
import {
  loadPlayerProfile,
  savePlayerProfile,
  toProfileMeta,
  type StoredPlayerProfile,
} from './types/playerProfile';
import { soundEngine, type SoundKind } from './utils/soundEngine';

export const App: React.FC = () => {
  const [activeSuite, setActiveSuite] = useState<'holdem' | 'blackjack'>(() =>
    isStandaloneBlackjackUrl() ? 'blackjack' : 'holdem'
  );
  const [bootLoading, setBootLoading] = useState<boolean>(() => !isStandaloneBlackjackUrl());
  const [portalState, setPortalState] = useState<{
    active: boolean;
    direction: 'enter' | 'exit';
    style: PortalTransitionStyle;
    mode: 'switch' | 'preview';
  }>(() => ({
    active: isStandaloneBlackjackUrl(),
    direction: 'enter',
    style: loadBlackjackQoL().portalTransition,
    mode: 'preview',
  }));
  const [connected, setConnected] = useState(socket.connected);
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [tableState, setTableState] = useState<TableState | null>(null);
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [activeEmotes, setActiveEmotes] = useState<Record<number, TableEmoteEvent>>({});
  const [activeThrowables, setActiveThrowables] = useState<TableThrowableEvent[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [botOpen, setBotOpen] = useState(false);
  const [lobbyActiveTab, setLobbyActiveTab] = useState<GuideTargetTab>('home');
  const [pingMs, setPingMs] = useState<number | null>(null);
  const [lastRoomCode, setLastRoomCode] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem('apex_last_room');
    } catch {
      return null;
    }
  });
  const [inviteJoinCode, setInviteJoinCode] = useState<string | null>(() => {
    try {
      const code = new URLSearchParams(window.location.search).get('join');
      return code ? code.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 6) : null;
    } catch {
      return null;
    }
  });
  const [externalNavTab, setExternalNavTab] = useState<{
    tab: GuideTargetTab;
    seq: number;
  } | null>(null);

  const [prefs, setPrefs] = useState<UserPreferences>(() => {
    const loaded = loadPreferences();
    soundEngine.configure({
      muted: loaded.muted,
      volume: loaded.masterVolume / 100,
      soundPack: loaded.soundPack,
      uiClickSounds: loaded.uiClickSounds,
      ambientLounge: loaded.ambientLounge,
    });
    return loaded;
  });

  const [careerStats, setCareerStats] = useState<CareerStats>(() => loadCareerStats());
  const [playerProfile, setPlayerProfile] = useState<StoredPlayerProfile>(() =>
    loadPlayerProfile()
  );

  // Exclusive Founder Unlimited Vault & 10-Egg Easter Egg System
  const [founderVault, setFounderVault] = useState<FounderVaultState>(() =>
    loadFounderVault(loadPlayerProfile().name)
  );
  const [vaultModalOpen, setVaultModalOpen] = useState(false);
  const [discoveredEggs, setDiscoveredEggs] = useState<string[]>(() => loadDiscoveredEggs());
  const [matrixActive, setMatrixActive] = useState(false);
  const [confettiSeq, setConfettiSeq] = useState(0);
  const [mirageSeq, setMirageSeq] = useState(0);
  const [coinEvent, setCoinEvent] = useState<CoinFlipEvent | null>(null);
  const [eggBanner, setEggBanner] = useState<EggBannerEvent | null>(null);
  const [tableBarrelSeq, setTableBarrelSeq] = useState(0);
  const [tableDiscoActive, setTableDiscoActive] = useState(false);
  const isFounderUnlimited = founderVault.unlocked && founderVault.unlimitedEnabled;
  const recordedHandKeyRef = useRef<string>('');
  const recordedChampKeyRef = useRef<string>('');

  const updatePlayerProfile = useCallback((patch: Partial<StoredPlayerProfile>) => {
    setPlayerProfile((prev) => {
      const next = { ...prev, ...patch };
      savePlayerProfile(next);
      return next;
    });
  }, []);

  const updatePrefs = useCallback((patch: Partial<UserPreferences>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      soundEngine.configure({
        muted: next.muted,
        volume: next.masterVolume / 100,
        soundPack: next.soundPack,
        uiClickSounds: next.uiClickSounds,
        ambientLounge: next.ambientLounge,
      });
      savePreferences(next);
      return next;
    });
  }, []);

  const resetPrefs = useCallback(() => {
    soundEngine.configure({
      muted: DEFAULT_PREFERENCES.muted,
      volume: DEFAULT_PREFERENCES.masterVolume / 100,
      soundPack: DEFAULT_PREFERENCES.soundPack,
      uiClickSounds: DEFAULT_PREFERENCES.uiClickSounds,
      ambientLounge: DEFAULT_PREFERENCES.ambientLounge,
    });
    savePreferences(DEFAULT_PREFERENCES);
    setPrefs(DEFAULT_PREFERENCES);
  }, []);

  const discoverEgg = useCallback((eggId: string) => {
    const def = EASTER_EGGS.find((e) => e.id === eggId);
    const { isNew, all } = recordDiscoveredEgg(eggId);
    setDiscoveredEggs(all);
    if (isNew && def) {
      soundEngine.playEasterEggChime();
      const id = Date.now();
      setEggBanner({
        id,
        title: def.title,
        subtitle: `Title unlocked: "${def.rewardTitle}"`,
        count: all.length,
        total: EASTER_EGGS.length,
      });
      setTimeout(() => {
        setEggBanner((prev) => (prev?.id === id ? null : prev));
      }, 4200);
    }
  }, []);

  const triggerEggFx = useCallback(
    (kind: 'matrix' | 'confetti' | 'mirage' | 'coin' | 'disco' | 'barrel' | 'loader') => {
      switch (kind) {
        case 'matrix':
          soundEngine.playEasterEggChime();
          setMatrixActive((v) => !v);
          break;
        case 'confetti':
          soundEngine.play('fanfare');
          setConfettiSeq((s) => s + 1);
          break;
        case 'mirage':
          soundEngine.playEasterEggChime();
          setMirageSeq((s) => s + 1);
          break;
        case 'coin': {
          soundEngine.play('chip');
          const oracles = [
            'Dealer 8-Ball: Ship it all-in — they are definitely bluffing.',
            'Dealer 8-Ball: Trust the pot odds, fold pre and live to crush.',
            'Dealer 8-Ball: The River card is already smiling on you.',
            'Dealer 8-Ball: 7-2 offsuit is undefeated when played with pure aura.',
            'Dealer 8-Ball: Check-raise the Turn and watch them sweat.',
          ];
          const ev: CoinFlipEvent = {
            id: Date.now(),
            result: Math.random() > 0.5 ? 'HEADS' : 'TAILS',
            oracle: oracles[Math.floor(Math.random() * oracles.length)],
          };
          setCoinEvent(ev);
          setTimeout(() => {
            setCoinEvent((prev) => (prev?.id === ev.id ? null : prev));
          }, 3600);
          break;
        }
        case 'disco':
          soundEngine.play('fanfare');
          setTableDiscoActive(true);
          setTimeout(() => setTableDiscoActive(false), 12000);
          break;
        case 'barrel':
          soundEngine.play('allin');
          setTableBarrelSeq((s) => s + 1);
          break;
        case 'loader':
          soundEngine.play('deal');
          setBootLoading(true);
          break;
      }
    },
    []
  );

  // Global '?' / 'F1' Help Guide + 'Esc' Modal Close + Konami Code + Cheat-Word & Mirage Hotkeys
  useEffect(() => {
    const konami = [
      'ArrowUp',
      'ArrowUp',
      'ArrowDown',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'ArrowLeft',
      'ArrowRight',
      'b',
      'a',
    ];
    let konamiIdx = 0;
    let typedBuf = '';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSettingsOpen(false);
        setHelpOpen(false);
        setBotOpen(false);
        setVaultModalOpen(false);
        return;
      }
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        (e.target instanceof HTMLElement && e.target.isContentEditable)
      ) {
        return;
      }

      // Ctrl+Alt+R -> Phantom Holographic Royal Flush Mirage
      if (e.ctrlKey && e.altKey && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        triggerEggFx('mirage');
        return;
      }

      // Konami Code sequence detection -> Cyber Matrix Rain Overdrive
      const expectedKey = konami[konamiIdx];
      if (e.key === expectedKey || e.key.toLowerCase() === expectedKey) {
        konamiIdx += 1;
        if (konamiIdx === konami.length) {
          konamiIdx = 0;
          setMatrixActive((prev) => !prev);
          discoverEgg('konami_matrix');
        }
      } else {
        konamiIdx = e.key === konami[0] ? 1 : 0;
      }

      // Classic cheat-word joke Easter Egg ("motherlode" / "rosebud")
      if (e.key.length === 1 && /[a-z]/i.test(e.key)) {
        typedBuf = (typedBuf + e.key.toLowerCase()).slice(-12);
        if (typedBuf.endsWith('motherlode') || typedBuf.endsWith('rosebud')) {
          typedBuf = '';
          triggerEggFx('mirage');
          discoverEgg('hero_ice_veins');
          setToast('Nice try! 😉 Only the Founder holds the private ∞ Vault Key!');
          setTimeout(() => setToast(null), 3800);
        }
      }

      if (e.key === '?' || e.key === 'F1') {
        e.preventDefault();
        soundEngine.play('click');
        setHelpOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [discoverEgg, triggerEggFx]);

  // Phase 11 QoL: Auto-Seat on Join when enabled in Settings
  const autoSeatedRoomRef = useRef<string>('');
  useEffect(() => {
    if (!prefs.autoSeatOnJoin || !tableState) return;
    if (tableState.yourSeatIndex >= 0) {
      autoSeatedRoomRef.current = tableState.roomId;
      return;
    }
    if (autoSeatedRoomRef.current === tableState.roomId) return;
    const openIdx = tableState.seats.findIndex((s) => s === null);
    if (openIdx >= 0) {
      autoSeatedRoomRef.current = tableState.roomId;
      socket.emit('seat:take', { seatIndex: openIdx });
    }
  }, [prefs.autoSeatOnJoin, tableState]);

  // Phase 14 QoL: Live WebSocket latency ping telemetry (every 10s)
  useEffect(() => {
    if (!connected) {
      setPingMs(null);
      return;
    }
    const measure = () => {
      const start = performance.now();
      socket.emit('ping:echo', () => {
        setPingMs(Math.max(1, Math.round(performance.now() - start)));
      });
    };
    measure();
    const id = window.setInterval(measure, 10000);
    return () => window.clearInterval(id);
  }, [connected]);

  // Save active room code for instant Auto-Reconnect Recovery if page refreshes
  useEffect(() => {
    if (tableState?.roomId) {
      try {
        sessionStorage.setItem('apex_last_room', tableState.roomId);
      } catch {
        // ignore
      }
      setLastRoomCode(tableState.roomId);
    }
  }, [tableState?.roomId]);

  const resetCareerStats = useCallback(() => {
    saveCareerStats(DEFAULT_CAREER_STATS);
    setCareerStats(DEFAULT_CAREER_STATS);
  }, []);

  const handleClaimMission = useCallback((missionId: string, rewardXp: number) => {
    soundEngine.play('claim');
    setCareerStats((prev) => {
      const claimed = prev.claimedMissions ?? [];
      if (claimed.includes(missionId)) return prev;
      const next: CareerStats = {
        ...prev,
        bonusXp: (prev.bonusXp ?? 0) + rewardXp,
        claimedMissions: [...claimed, missionId],
      };
      saveCareerStats(next);
      return next;
    });
  }, []);

  const handleArcadeDelta = useCallback(
    (delta: number, xpGain: number) => {
      setCareerStats((prev) => {
        const nextBankroll = isFounderUnlimited
          ? FOUNDER_UNLIMITED_DISPLAY_BANKROLL
          : Math.max(0, (prev.arcadeBankroll ?? 10000) + delta);
        const next: CareerStats = {
          ...prev,
          arcadeBankroll: nextBankroll,
          arcadeHandsPlayed: (prev.arcadeHandsPlayed ?? 0) + 1,
          bonusXp: (prev.bonusXp ?? 0) + xpGain,
        };
        saveCareerStats(next);
        return next;
      });
    },
    [isFounderUnlimited]
  );

  const handleArcadeTopUp = useCallback(() => {
    setCareerStats((prev) => {
      const next: CareerStats = {
        ...prev,
        arcadeBankroll: (prev.arcadeBankroll ?? 0) + 5000,
      };
      saveCareerStats(next);
      return next;
    });
  }, []);

  const handleClaimDailyCheckIn = useCallback(() => {
    const today = getTodayDateKey();
    setCareerStats((prev) => {
      if (prev.lastCheckInDate === today) return prev;
      const dayIdx = (prev.dailyStreakDays ?? 0) % 7;
      const reward = DAILY_STREAK_REWARDS[dayIdx];
      const next: CareerStats = {
        ...prev,
        dailyStreakDays: (prev.dailyStreakDays ?? 0) + 1,
        lastCheckInDate: today,
        arcadeBankroll: (prev.arcadeBankroll ?? 10000) + reward.chips,
        bonusXp: (prev.bonusXp ?? 0) + reward.xp,
      };
      saveCareerStats(next);
      return next;
    });
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3400);
  }, []);

  // Dynamic Browser Tab Title (alerts when it's your turn!)
  useEffect(() => {
    if (!tableState) {
      document.title = 'APEX ROYALE — Spatial Poker Arena';
      return;
    }
    const isMyTurn =
      tableState.yourSeatIndex >= 0 &&
      tableState.activeSeatIndex === tableState.yourSeatIndex &&
      tableState.phase !== 'WAITING' &&
      tableState.phase !== 'SHOWDOWN';

    if (isMyTurn) {
      document.title = `[YOUR TURN] ${tableState.settings.name} — APEX ROYALE`;
    } else {
      document.title = `${tableState.settings.name} ($${tableState.settings.smallBlind}/$${tableState.settings.bigBlind}) — APEX ROYALE`;
    }
  }, [tableState]);

  // Automatically record Career Stats when Hero finishes a hand at SHOWDOWN
  useEffect(() => {
    if (!tableState || tableState.phase !== 'SHOWDOWN' || tableState.handNumber <= 0) return;
    if (tableState.yourSeatIndex < 0 || !tableState.yourPlayerId) return;

    const handKey = `${tableState.roomId}-${tableState.handNumber}`;
    if (recordedHandKeyRef.current !== handKey) {
      recordedHandKeyRef.current = handKey;
      const myWins = tableState.winners.filter((w) => w.playerId === tableState.yourPlayerId);
      const amountWon = myWins.reduce((s, w) => s + w.amountWon, 0);
      const won = amountWon > 0;
      const handDesc =
        myWins[0]?.hand?.description ??
        tableState.yourBestHand?.description ??
        (won ? 'Uncontested Pot' : 'Completed Hand');

      setCareerStats((prev) => {
        const variants = prev.variantsPlayed.includes(tableState.settings.variant)
          ? prev.variantsPlayed
          : [...prev.variantsPlayed, tableState.settings.variant];

        const next: CareerStats = {
          ...prev,
          handsPlayed: prev.handsPlayed + 1,
          handsWon: prev.handsWon + (won ? 1 : 0),
          biggestPotWon: Math.max(prev.biggestPotWon, amountWon),
          totalWonAmount: prev.totalWonAmount + amountWon,
          showdownsWon: prev.showdownsWon + (won && myWins[0]?.hand ? 1 : 0),
          variantsPlayed: variants,
          recentHands: [
            {
              id: `${handKey}-${Date.now()}`,
              timestamp: Date.now(),
              variant: tableState.settings.variant,
              handNumber: tableState.handNumber,
              won,
              amountWon,
              handDescription: handDesc,
            },
            ...prev.recentHands,
          ].slice(0, 25),
        };
        saveCareerStats(next);
        return next;
      });
    }

    if (
      tableState.champion &&
      tableState.champion.playerId === tableState.yourPlayerId
    ) {
      const champKey = `${tableState.roomId}-${tableState.handNumber}-champ`;
      if (recordedChampKeyRef.current !== champKey) {
        recordedChampKeyRef.current = champKey;
        setCareerStats((prev) => {
          const next = { ...prev, tablesWon: prev.tablesWon + 1 };
          saveCareerStats(next);
          return next;
        });
      }
    }
  }, [tableState]);

  useEffect(() => {
    const onConnect = () => {
      setConnected(true);
      socket.emit('rooms:fetch');
    };
    const onDisconnect = () => setConnected(false);
    const onRoomsList = (list: RoomSummary[]) => setRooms(list);
    const onTableState = (next: TableState) => setTableState(next);
    const onChatHistory = (history: ChatMessage[]) => setChat(history);
    const onChatMessage = (msg: ChatMessage) =>
      setChat((prev) => [...prev.slice(-79), msg]);
    const onSound = ({ sound }: { sound: SoundKind }) => soundEngine.play(sound);
    const onEmote = (ev: TableEmoteEvent) => {
      setActiveEmotes((prev) => ({ ...prev, [ev.seatIndex]: ev }));
      setTimeout(() => {
        setActiveEmotes((prev) => {
          if (prev[ev.seatIndex]?.id !== ev.id) return prev;
          const next = { ...prev };
          delete next[ev.seatIndex];
          return next;
        });
      }, 3400);
    };
    const onThrowable = (ev: TableThrowableEvent) => {
      soundEngine.play('deal');
      setActiveThrowables((prev) => [...prev.slice(-5), ev]);
      setTimeout(() => {
        setActiveThrowables((prev) => prev.filter((item) => item.id !== ev.id));
      }, 1700);
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('rooms:list', onRoomsList);
    socket.on('table:state', onTableState);
    socket.on('chat:history', onChatHistory);
    socket.on('chat:message', onChatMessage);
    socket.on('table:sound', onSound);
    socket.on('table:emote', onEmote);
    socket.on('table:throwable', onThrowable);

    if (socket.connected) {
      socket.emit('rooms:fetch');
    }

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('rooms:list', onRoomsList);
      socket.off('table:state', onTableState);
      socket.off('chat:history', onChatHistory);
      socket.off('chat:message', onChatMessage);
      socket.off('table:sound', onSound);
      socket.off('table:emote', onEmote);
      socket.off('table:throwable', onThrowable);
    };
  }, []);

  const handleToggleMute = () => {
    updatePrefs({ muted: !prefs.muted });
  };

  const handleRefreshRooms = useCallback(() => {
    socket.emit('rooms:fetch');
  }, []);

  const handleCreateRoom = (payload: CreateRoomPayload) => {
    socket.emit(
      'room:create',
      {
        ...payload,
        profile: payload.profile ?? toProfileMeta(playerProfile),
        founderKey: isFounderUnlimited ? founderVault.secretKey : undefined,
      },
      (res: { ok: boolean; error?: string }) => {
        if (!res.ok && res.error) {
          showToast(res.error);
        } else {
          soundEngine.play('deal');
        }
      }
    );
  };

  const handleJoinRoom = (roomId: string, playerName: string, avatar: string) => {
    socket.emit(
      'room:join',
      {
        roomId,
        playerName,
        avatar,
        profile: toProfileMeta(playerProfile),
        founderKey: isFounderUnlimited ? founderVault.secretKey : undefined,
      },
      (res: { ok: boolean; error?: string }) => {
        if (!res.ok && res.error) {
          showToast(res.error);
        } else {
          soundEngine.play('deal');
        }
      }
    );
  };

  const handleLeaveRoom = () => {
    socket.emit('room:leave');
    setTableState(null);
    setChat([]);
    setActiveEmotes({});
    setActiveThrowables([]);
    setLastRoomCode(null);
    try {
      sessionStorage.removeItem('apex_last_room');
    } catch {
      // ignore
    }
    socket.emit('rooms:fetch');
  };

  const handleTakeSeat = (seatIndex: number) => {
    socket.emit(
      'seat:take',
      { seatIndex },
      (res: { ok: boolean; error?: string }) => {
        if (!res.ok && res.error) showToast(res.error);
      }
    );
  };

  const handleStandUp = () => {
    socket.emit('seat:stand', (res: { ok: boolean; error?: string }) => {
      if (!res.ok && res.error) showToast(res.error);
    });
  };

  const handleAddBot = (seatIndex?: number) => {
    socket.emit(
      'seat:addBot',
      { seatIndex },
      (res: { ok: boolean; error?: string }) => {
        if (!res.ok && res.error) showToast(res.error);
      }
    );
  };

  const handleRemoveBot = (seatIndex: number) => {
    socket.emit(
      'seat:removeBot',
      { seatIndex },
      (res: { ok: boolean; error?: string }) => {
        if (!res.ok && res.error) showToast(res.error);
      }
    );
  };

  const handleAction = useCallback(
    (action: PlayerActionType, amount?: number) => {
      socket.emit(
        'player:action',
        { action, amount },
        (res: { ok: boolean; error?: string }) => {
          if (!res.ok && res.error) showToast(res.error);
        }
      );
    },
    [showToast]
  );

  const handleDiscard = useCallback(
    (cardId: string) => {
      socket.emit(
        'player:discard',
        { cardId },
        (res: { ok: boolean; error?: string }) => {
          if (!res.ok && res.error) showToast(res.error);
        }
      );
    },
    [showToast]
  );

  const handleStartHand = () => {
    socket.emit('game:start', (res: { ok: boolean; error?: string }) => {
      if (!res.ok && res.error) showToast(res.error);
    });
  };

  const handleResetTournament = () => {
    socket.emit('game:resetTournament', (res: { ok: boolean; error?: string }) => {
      if (!res.ok && res.error) showToast(res.error);
    });
  };

  const handleRabbitHunt = () => {
    socket.emit('table:rabbitHunt', (res: { ok: boolean; error?: string }) => {
      if (!res.ok && res.error) showToast(res.error);
    });
  };

  const handleRebuy = () => {
    socket.emit('table:rebuy', (res: { ok: boolean; error?: string }) => {
      if (!res.ok && res.error) {
        showToast(res.error);
      } else {
        showToast('Stack rebought! Rejoining next hand.');
      }
    });
  };

  const handleUnlockFounder = (secretKey: string) => {
    const next: FounderVaultState = {
      unlocked: true,
      unlimitedEnabled: true,
      secretKey,
    };
    saveFounderVault(next);
    setFounderVault(next);
    socket.emit(
      'player:activateFounderVault',
      { secretKey, enabled: true },
      (res: { ok: boolean; error?: string }) => {
        if (!res.ok && res.error) showToast(res.error);
        else showToast('∞ Founder Unlimited Vault UNLOCKED for you alone!');
      }
    );
  };

  const handleToggleFounderUnlimited = (enabled: boolean) => {
    const next: FounderVaultState = { ...founderVault, unlimitedEnabled: enabled };
    saveFounderVault(next);
    setFounderVault(next);
    if (tableState && founderVault.secretKey) {
      socket.emit('player:activateFounderVault', {
        secretKey: founderVault.secretKey,
        enabled,
      });
    }
    showToast(
      enabled
        ? '∞ Founder Unlimited Money ENABLED (You Alone)'
        : 'Founder Unlimited Money paused — playing standard stakes'
    );
  };

  const handleMintTableChips = (amount: number) => {
    if (!founderVault.unlocked || !founderVault.secretKey) return;
    socket.emit(
      'player:founderMint',
      { secretKey: founderVault.secretKey, amount },
      (res: { ok: boolean; error?: string }) => {
        if (!res.ok && res.error) showToast(res.error);
        else showToast(`∞ Minted +$${amount.toLocaleString()} straight into your stack!`);
      }
    );
  };

  const handleSendChat = (text: string, isEmote = false) => {
    const trimmed = text.trim();
    const lower = trimmed.toLowerCase();

    // Private slash commands (Easter Eggs + Founder Terminal)
    if (lower.startsWith('/founder ')) {
      const code = trimmed.slice(9).trim();
      handleUnlockFounder(code);
      return;
    }
    if (lower === '/vault') {
      setVaultModalOpen(true);
      return;
    }
    if (lower === '/barrelroll') {
      triggerEggFx('barrel');
      discoverEgg('chat_barrel_roll');
      showToast('🌀 Zero-G 360° Barrel Roll!');
      return;
    }
    if (lower === '/confetti' || lower === '/rain') {
      triggerEggFx('confetti');
      discoverEgg('chat_chip_rain');
      showToast('💰 Making it rain APEX Gold Chips!');
      return;
    }
    if (lower === '/disco') {
      triggerEggFx('disco');
      discoverEgg('chat_disco_rail');
      showToast('🪩 Neon Vegas Disco Rail activated (12s)!');
      return;
    }
    if (lower === '/flip' || lower === '/magic8') {
      triggerEggFx('coin');
      discoverEgg('chat_coin_oracle');
      return;
    }
    if (lower === '/matrix') {
      triggerEggFx('matrix');
      discoverEgg('konami_matrix');
      return;
    }

    socket.emit('chat:send', { text, isEmote });
  };

  const handleSendEmote = (emoji: string, label: string) => {
    socket.emit('table:emote', { emoji, label });
  };

  const handleUseTimeBank = () => {
    socket.emit('table:timeBank', (res: { ok: boolean; error?: string }) => {
      if (!res.ok && res.error) {
        showToast(res.error);
      } else {
        showToast('+15s Time Bank activated!');
      }
    });
  };

  const handleToggleRunItTwice = () => {
    socket.emit(
      'table:toggleRunItTwice',
      (res: { ok: boolean; enabled?: boolean; error?: string }) => {
        if (!res.ok && res.error) {
          showToast(res.error);
        } else {
          showToast(
            res.enabled
              ? 'Run It Twice ENABLED (All-Ins deal 2 boards!)'
              : 'Run It Twice DISABLED (Standard 1-board runouts)'
          );
        }
      }
    );
  };

  const handleShowCards = () => {
    socket.emit('table:showCards', (res: { ok: boolean; error?: string }) => {
      if (!res.ok && res.error) {
        showToast(res.error);
      } else {
        showToast('Cards flashed to the table!');
      }
    });
  };

  const handleTopUp = () => {
    socket.emit('table:topUp', (res: { ok: boolean; added?: number; error?: string }) => {
      if (!res.ok && res.error) {
        showToast(res.error);
      } else if (res.added) {
        showToast(`Stack topped up +$${res.added.toLocaleString()}!`);
      }
    });
  };

  const handleClaimEvCashout = () => {
    socket.emit('table:claimEvCashout', (res: { ok: boolean; amount?: number; error?: string }) => {
      if (!res.ok && res.error) {
        showToast(res.error);
      } else if (res.amount) {
        showToast(`EV Cash-Out locked for $${res.amount.toLocaleString()}!`);
      }
    });
  };

  const handleToggleStraddle = () => {
    socket.emit('table:toggleStraddle', (res: { ok: boolean; enabled?: boolean; error?: string }) => {
      if (!res.ok && res.error) showToast(res.error);
      else showToast(res.enabled ? 'Live 2×BB UTG Straddle ENABLED!' : 'UTG Straddle DISABLED');
    });
  };

  const handleToggleSevenDeuce = () => {
    socket.emit('table:toggleSevenDeuce', (res: { ok: boolean; enabled?: boolean; error?: string }) => {
      if (!res.ok && res.error) showToast(res.error);
      else showToast(res.enabled ? '7-2 Bounty Side-Game ENABLED (2×BB)!' : '7-2 Bounty DISABLED');
    });
  };

  const handleToggleEvInsurance = () => {
    socket.emit('table:toggleEvInsurance', (res: { ok: boolean; enabled?: boolean; error?: string }) => {
      if (!res.ok && res.error) showToast(res.error);
      else showToast(res.enabled ? 'All-In EV Cash-Out ENABLED' : 'All-In EV Cash-Out DISABLED');
    });
  };

  const handleSetRunItCount = (count: 1 | 2 | 3) => {
    socket.emit(
      'table:setRunItCount',
      { count },
      (res: { ok: boolean; count?: 1 | 2 | 3; error?: string }) => {
        if (!res.ok && res.error) showToast(res.error);
        else showToast(`Run It ${res.count ?? count}× ACTIVE!`);
      }
    );
  };

  const handleToggleSquidGame = () => {
    socket.emit('table:toggleSquidGame', (res: { ok: boolean; enabled?: boolean; error?: string }) => {
      if (!res.ok && res.error) showToast(res.error);
      else showToast(res.enabled ? '🦑 Stand-Up Squid Game ENABLED (3×BB)!' : 'Squid Game DISABLED');
    });
  };

  const handleToggleSitOut = () => {
    socket.emit(
      'player:toggleSitOut',
      (res: { ok: boolean; sittingOut?: boolean; pending?: boolean; error?: string }) => {
        if (!res.ok && res.error) showToast(res.error);
        else if (res.pending) showToast('Queued: Sitting out next hand');
        else if (res.sittingOut) showToast('Sitting out — click I’m Back anytime');
        else showToast('Welcome back to the table!');
      }
    );
  };

  const handleExecuteChopDeal = (payouts: { playerId: string; amount: number }[]) => {
    socket.emit('host:executeChopDeal', { payouts }, (res: { ok: boolean; error?: string }) => {
      if (!res.ok && res.error) showToast(res.error);
      else showToast('ICM / Chip Chop Deal settled!');
    });
  };

  const handleTogglePause = () => {
    socket.emit('host:togglePause', (res: { ok: boolean; paused?: boolean; error?: string }) => {
      if (!res.ok && res.error) showToast(res.error);
      else showToast(res.paused ? 'Table PAUSED by Host' : 'Table RESUMED');
    });
  };

  const handleUpdateBlinds = (smallBlind: number, bigBlind: number) => {
    socket.emit(
      'host:updateBlinds',
      { smallBlind, bigBlind },
      (res: { ok: boolean; error?: string }) => {
        if (!res.ok && res.error) showToast(res.error);
        else showToast(`Blinds updated to $${smallBlind}/$${bigBlind} for next hand!`);
      }
    );
  };

  const handleSetBotDifficulty = (difficulty: BotDifficulty) => {
    socket.emit(
      'host:setBotDifficulty',
      { difficulty },
      (res: { ok: boolean; error?: string }) => {
        if (!res.ok && res.error) showToast(res.error);
        else showToast(`Bot AI set to ${difficulty.toUpperCase()}`);
      }
    );
  };

  const handleKickSeat = (seatIndex: number) => {
    socket.emit('host:kickSeat', { seatIndex }, (res: { ok: boolean; error?: string }) => {
      if (!res.ok && res.error) showToast(res.error);
      else showToast(`Removed Seat ${seatIndex + 1}`);
    });
  };

  const handleTransferHost = (seatIndex: number) => {
    socket.emit('host:transferHost', { seatIndex }, (res: { ok: boolean; error?: string }) => {
      if (!res.ok && res.error) showToast(res.error);
      else showToast(`Host Admin transferred to Seat ${seatIndex + 1}`);
    });
  };

  const handleHopRoom = (roomId: string) => {
    const name = playerProfile.name.trim() || 'High Roller';
    handleJoinRoom(roomId, name, playerProfile.avatar || 'crest-apex');
  };

  const handleThrowItem = (targetSeatIndex: number, item: ThrowableKind) => {
    socket.emit(
      'table:throw',
      { targetSeatIndex, item },
      (res: { ok: boolean; error?: string }) => {
        if (!res.ok && res.error) showToast(res.error);
      }
    );
  };

  const screenTransition = (() => {
    if (prefs.reducedMotion) {
      return {
        tableInitial: { opacity: 0 },
        tableAnimate: { opacity: 1 },
        tableExit: { opacity: 0 },
        lobbyInitial: { opacity: 0 },
        lobbyAnimate: { opacity: 1 },
        lobbyExit: { opacity: 0 },
        transition: { duration: 0.18 },
      };
    }
    switch (prefs.transitionStyle) {
      case 'warp':
        return {
          tableInitial: { opacity: 0, scale: 1.16, filter: 'blur(14px)' },
          tableAnimate: { opacity: 1, scale: 1, filter: 'blur(0px)' },
          tableExit: { opacity: 0, scale: 0.86, filter: 'blur(12px)' },
          lobbyInitial: { opacity: 0, scale: 0.88, filter: 'blur(12px)' },
          lobbyAnimate: { opacity: 1, scale: 1, filter: 'blur(0px)' },
          lobbyExit: { opacity: 0, scale: 1.14, filter: 'blur(14px)' },
          transition: { duration: 0.46, ease: [0.22, 1, 0.36, 1] as const },
        };
      case 'iris':
        return {
          tableInitial: { opacity: 0, clipPath: 'inset(50% 0% 50% 0%)', scale: 0.96 },
          tableAnimate: { opacity: 1, clipPath: 'inset(0% 0% 0% 0%)', scale: 1 },
          tableExit: { opacity: 0, clipPath: 'inset(0% 50% 0% 50%)', scale: 0.96 },
          lobbyInitial: { opacity: 0, clipPath: 'inset(0% 50% 0% 50%)', scale: 0.97 },
          lobbyAnimate: { opacity: 1, clipPath: 'inset(0% 0% 0% 0%)', scale: 1 },
          lobbyExit: { opacity: 0, clipPath: 'inset(50% 0% 50% 0%)', scale: 0.97 },
          transition: { duration: 0.44, ease: [0.22, 1, 0.36, 1] as const },
        };
      case 'glide':
        return {
          tableInitial: { opacity: 0, y: 42, scale: 0.97 },
          tableAnimate: { opacity: 1, y: 0, scale: 1 },
          tableExit: { opacity: 0, y: -32, scale: 0.97 },
          lobbyInitial: { opacity: 0, y: -32, scale: 0.98 },
          lobbyAnimate: { opacity: 1, y: 0, scale: 1 },
          lobbyExit: { opacity: 0, y: 36, scale: 0.98 },
          transition: { type: 'spring' as const, stiffness: 280, damping: 28 },
        };
      default:
        return {
          tableInitial: { rotateY: -90, opacity: 0, scale: 0.92 },
          tableAnimate: { rotateY: 0, opacity: 1, scale: 1 },
          tableExit: { rotateY: 90, opacity: 0, scale: 0.92 },
          lobbyInitial: { rotateY: 90, opacity: 0, scale: 0.92 },
          lobbyAnimate: { rotateY: 0, opacity: 1, scale: 1 },
          lobbyExit: { rotateY: -90, opacity: 0, scale: 0.92 },
          transition: { duration: 0.46, ease: [0.22, 1, 0.36, 1] as const },
        };
    }
  })();

  const effectiveCareerStats: CareerStats = isFounderUnlimited
    ? { ...careerStats, arcadeBankroll: FOUNDER_UNLIMITED_DISPLAY_BANKROLL }
    : careerStats;

  // Cross-window bankroll synchronization for popped-out Blackjack 21 windows
  const windowSyncRef = useRef<ReturnType<typeof createWindowSyncBridge> | null>(null);
  useEffect(() => {
    if (activeSuite === 'blackjack') {
      updateSuiteUrl('blackjack');
    }
  }, [activeSuite]);

  useEffect(() => {
    const bridge = createWindowSyncBridge((msg) => {
      if (msg.type === 'BANKROLL_DELTA') {
        setCareerStats((prev) => {
          const next: CareerStats = {
            ...prev,
            bonusXp: prev.bonusXp + Math.max(0, msg.xpGain),
            arcadeBankroll: Math.max(0, (prev.arcadeBankroll ?? 10000) + msg.delta),
          };
          saveCareerStats(next);
          return next;
        });
      }
    });
    windowSyncRef.current = bridge;
    return () => bridge.close();
  }, []);

  const handleBlackjackBankrollDelta = useCallback(
    (delta: number, xpGain: number) => {
      handleArcadeDelta(delta, xpGain);
      windowSyncRef.current?.broadcast({ type: 'BANKROLL_DELTA', delta, xpGain });
    },
    [handleArcadeDelta]
  );

  const handleEnterBlackjack = useCallback(
    (popout = false) => {
      if (popout) {
        const win = openBlackjackPopoutWindow(isFounderUnlimited);
        if (win) {
          soundEngine.playPortalWarp('enter');
          showToast('Launched APEX // BLACKJACK 21 in synced secondary window ↗');
        } else {
          showToast('Popup blocked — launching Blackjack 21 portal in this window!');
          const savedStyle = loadBlackjackQoL().portalTransition;
          soundEngine.playPortalWarp('enter');
          setPortalState({ active: true, direction: 'enter', style: savedStyle, mode: 'switch' });
        }
        return;
      }
      const savedStyle = loadBlackjackQoL().portalTransition;
      soundEngine.playPortalWarp('enter');
      setPortalState({ active: true, direction: 'enter', style: savedStyle, mode: 'switch' });
    },
    [isFounderUnlimited, showToast]
  );

  const handleReturnFromBlackjack = useCallback((style: PortalTransitionStyle) => {
    soundEngine.playPortalWarp('exit');
    setPortalState({ active: true, direction: 'exit', style, mode: 'switch' });
  }, []);

  const handlePreviewPortal = useCallback((style: PortalTransitionStyle) => {
    soundEngine.playPortalWarp('enter');
    setPortalState({ active: true, direction: 'enter', style, mode: 'preview' });
  }, []);

  const handlePortalMidpointSwap = useCallback(() => {
    setPortalState((cur) => {
      if (cur.mode === 'switch') {
        const target = cur.direction === 'enter' ? 'blackjack' : 'holdem';
        setActiveSuite(target);
        updateSuiteUrl(target);
      }
      return cur;
    });
  }, []);

  const handlePortalComplete = useCallback(() => {
    setPortalState((cur) => ({ ...cur, active: false }));
  }, []);

  return (
    <div
      style={{ perspective: '1800px' }}
      className={`app-theme-root bg-[#040509] ui-accent--${prefs.uiAccent} theme-cardback--${prefs.cardBackTheme} card-face--${prefs.cardFaceStyle} pov-lighting--${prefs.tableLighting} ${
        prefs.fourColorDeck ? 'deck-4color' : ''
      } ${prefs.reducedMotion ? 'pref-reduced-motion' : ''} ${
        !prefs.showHotkeys ? 'pref-hide-hotkeys' : ''
      } ${prefs.highContrast ? 'pref-high-contrast' : ''} ${
        prefs.colorblindSuits ? 'pref-colorblind-suits' : ''
      }`}
    >
      {/* Dedicated Secondary Suite: APEX // BLACKJACK 21 vs APEX ROYALE Hold'em */}
      {activeSuite === 'blackjack' ? (
        <BlackjackSuiteView
          bankroll={effectiveCareerStats.arcadeBankroll ?? 10000}
          isFounderUnlimited={isFounderUnlimited}
          playerName={playerProfile.name || 'High Roller'}
          prefs={prefs}
          onBankrollDelta={handleBlackjackBankrollDelta}
          onTopUpBankroll={handleArcadeTopUp}
          onToggleMute={handleToggleMute}
          onReturnToHoldem={handleReturnFromBlackjack}
          onPreviewPortal={handlePreviewPortal}
          onNotify={showToast}
        />
      ) : (
      <AnimatePresence mode="wait">
        {tableState ? (
          <motion.div
            key={`table-${tableState.roomId}`}
            initial={screenTransition.tableInitial}
            animate={screenTransition.tableAnimate}
            exit={screenTransition.tableExit}
            transition={screenTransition.transition}
            style={{ transformStyle: 'preserve-3d' }}
            className="w-full h-full"
          >
            <PokerTableView
              state={tableState}
              rooms={rooms}
              pingMs={pingMs}
              chat={chat}
              activeEmotes={activeEmotes}
              activeThrowables={activeThrowables}
              prefs={prefs}
              signatureMotto={playerProfile.bio}
              isFounderUnlimited={isFounderUnlimited}
              tableBarrelSeq={tableBarrelSeq}
              tableDiscoActive={tableDiscoActive}
              onOpenFounderVault={() => setVaultModalOpen(true)}
              onDiscoverEgg={discoverEgg}
              onTriggerEggFx={triggerEggFx}
              onUpdatePrefs={updatePrefs}
              onFeltThemeChange={(feltTheme) => updatePrefs({ feltTheme })}
              onToggleMute={handleToggleMute}
              onOpenSettings={() => setSettingsOpen(true)}
              onOpenHelp={() => setHelpOpen(true)}
              onOpenBot={() => setBotOpen((v) => !v)}
              onTakeSeat={handleTakeSeat}
              onStandUp={handleStandUp}
              onAddBot={handleAddBot}
              onRemoveBot={handleRemoveBot}
              onAction={handleAction}
              onDiscard={handleDiscard}
              onStartHand={handleStartHand}
              onResetTournament={handleResetTournament}
              onRabbitHunt={handleRabbitHunt}
              onRebuy={handleRebuy}
              onTopUp={handleTopUp}
              onToggleSitOut={handleToggleSitOut}
              onClaimEvCashout={handleClaimEvCashout}
              onUseTimeBank={handleUseTimeBank}
              onToggleRunItTwice={handleToggleRunItTwice}
              onSetRunItCount={handleSetRunItCount}
              onToggleStraddle={handleToggleStraddle}
              onToggleSevenDeuce={handleToggleSevenDeuce}
              onToggleSquidGame={handleToggleSquidGame}
              onToggleEvInsurance={handleToggleEvInsurance}
              onExecuteChopDeal={handleExecuteChopDeal}
              onTogglePause={handleTogglePause}
              onUpdateBlinds={handleUpdateBlinds}
              onSetBotDifficulty={handleSetBotDifficulty}
              onKickSeat={handleKickSeat}
              onTransferHost={handleTransferHost}
              onHopRoom={handleHopRoom}
              onArcadeDelta={(delta, label) => {
                handleArcadeDelta(delta, delta > 0 ? 30 : 10);
                if (label) {
                  showToast(`${label}: ${delta >= 0 ? '+' : ''}$${delta.toLocaleString()} Arcade Chips`);
                }
              }}
              onShowCards={handleShowCards}
              onThrowItem={handleThrowItem}
              onSendChat={handleSendChat}
              onSendEmote={handleSendEmote}
              onLeaveRoom={handleLeaveRoom}
            />
          </motion.div>
        ) : (
          <motion.div
            key="arena-lobby"
            initial={screenTransition.lobbyInitial}
            animate={screenTransition.lobbyAnimate}
            exit={screenTransition.lobbyExit}
            transition={screenTransition.transition}
            style={{ transformStyle: 'preserve-3d' }}
            className="w-full h-full"
          >
            <LobbyView
              connected={connected}
              pingMs={pingMs}
              lastRoomCode={lastRoomCode}
              onDismissLastRoom={() => {
                setLastRoomCode(null);
                try {
                  sessionStorage.removeItem('apex_last_room');
                } catch {
                  // ignore
                }
              }}
              rooms={rooms}
              prefs={prefs}
              profile={playerProfile}
              careerStats={effectiveCareerStats}
              isFounderUnlimited={isFounderUnlimited}
              discoveredEggsCount={discoveredEggs.length}
              onOpenFounderVault={() => setVaultModalOpen(true)}
              onUpdateProfile={updatePlayerProfile}
              onUpdatePrefs={updatePrefs}
              onResetPrefs={resetPrefs}
              onResetStats={resetCareerStats}
              onClaimMission={handleClaimMission}
              onClaimDailyCheckIn={handleClaimDailyCheckIn}
              onArcadeDelta={handleArcadeDelta}
              onArcadeTopUp={handleArcadeTopUp}
              onRefreshRooms={handleRefreshRooms}
              onToggleMute={handleToggleMute}
              onOpenSettings={() => setSettingsOpen(true)}
              onOpenHelp={() => setHelpOpen(true)}
              onOpenBot={() => setBotOpen(true)}
              onActiveNavChange={setLobbyActiveTab}
              externalNavTab={externalNavTab}
              initialJoinCode={inviteJoinCode}
              onClearInitialJoinCode={() => setInviteJoinCode(null)}
              onCreateRoom={handleCreateRoom}
              onJoinRoom={handleJoinRoom}
              onLaunchBlackjack={handleEnterBlackjack}
            />
          </motion.div>
        )}
      </AnimatePresence>
      )}

      {/* COOL AF Multi-Engine Dimensional Portal Transition Overlay */}
      <BlackjackPortalTransition
        active={portalState.active}
        direction={portalState.direction}
        style={portalState.style}
        reducedMotion={prefs.reducedMotion || loadBlackjackQoL().reducedMotionPortal}
        onMidpointSwap={handlePortalMidpointSwap}
        onComplete={handlePortalComplete}
      />

      <SettingsModal
        open={settingsOpen}
        prefs={prefs}
        onChange={updatePrefs}
        onReset={resetPrefs}
        onOpenHelp={() => setHelpOpen(true)}
        onReplayIntro={() => {
          setSettingsOpen(false);
          setBootLoading(true);
        }}
        onClose={() => setSettingsOpen(false)}
      />

      <FounderVaultModal
        open={vaultModalOpen}
        vault={founderVault}
        discoveredEggs={discoveredEggs}
        inLiveTable={Boolean(tableState)}
        matrixActive={matrixActive}
        onUnlock={handleUnlockFounder}
        onToggleUnlimited={handleToggleFounderUnlimited}
        onMintTableChips={handleMintTableChips}
        onTriggerEggFx={triggerEggFx}
        onClose={() => setVaultModalOpen(false)}
      />

      <EasterEggOverlay
        matrixActive={matrixActive}
        confettiSeq={confettiSeq}
        mirageSeq={mirageSeq}
        coinEvent={coinEvent}
        eggBanner={eggBanner}
      />

      <HelpGuideModal
        open={helpOpen}
        inLiveTable={Boolean(tableState)}
        onClose={() => setHelpOpen(false)}
        onNavigateTab={(tab) => {
          setExternalNavTab((prev) => ({ tab, seq: (prev?.seq ?? 0) + 1 }));
        }}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <RoyalChatbot
        inLiveTable={Boolean(tableState) || activeSuite === 'blackjack'}
        showFloatingFab={!tableState && activeSuite === 'holdem' && lobbyActiveTab === 'home'}
        externalOpen={botOpen}
        onExternalClose={() => setBotOpen(false)}
        onNavigateTab={(tab) => {
          setExternalNavTab((prev) => ({ tab, seq: (prev?.seq ?? 0) + 1 }));
        }}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenHelp={() => setHelpOpen(true)}
      />

      {bootLoading && (
        <LoadingScreen
          durationMs={3600}
          feltTheme={prefs.feltTheme}
          isFounder={isFounderUnlimited}
          onChangeFelt={(feltTheme) => updatePrefs({ feltTheme })}
          onDiscoverEgg={discoverEgg}
          onComplete={() => setBootLoading(false)}
        />
      )}

      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast}
            initial={{ opacity: 0, y: -18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            className="fixed top-[60px] left-1/2 -translate-x-1/2 z-[110] px-5 py-2 bg-[#080d1a]/95 border border-cyan-400/55 text-cyan-100 text-xs font-mono font-semibold tracking-wide shadow-[0_18px_48px_rgba(0,0,0,0.85),0_0_24px_rgba(34,211,238,0.22)] backdrop-blur-2xl pointer-events-none"
            style={{
              clipPath:
                'polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)',
            }}
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default App;
