import React, { useCallback, useEffect, useState } from 'react';
import type {
  ChatMessage,
  CreateRoomPayload,
  PlayerActionType,
  TableEmoteEvent,
  TableState,
} from '@shared/types';
import { LoadingScreen } from './components/LoadingScreen';
import { LobbyView } from './components/LobbyView';
import { PokerTableView } from './components/PokerTableView';
import { SettingsModal } from './components/SettingsModal';
import { socket } from './socket';
import {
  DEFAULT_PREFERENCES,
  loadPreferences,
  savePreferences,
  type UserPreferences,
} from './types/preferences';
import { soundEngine, type SoundKind } from './utils/soundEngine';

export const App: React.FC = () => {
  const [bootLoading, setBootLoading] = useState(true);
  const [tableTransitionMsg, setTableTransitionMsg] = useState<string | null>(null);
  const [connected, setConnected] = useState(socket.connected);
  const [tableState, setTableState] = useState<TableState | null>(null);
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [activeEmotes, setActiveEmotes] = useState<Record<number, TableEmoteEvent>>({});
  const [toast, setToast] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [prefs, setPrefs] = useState<UserPreferences>(() => {
    const loaded = loadPreferences();
    soundEngine.muted = loaded.muted;
    return loaded;
  });

  const updatePrefs = useCallback((patch: Partial<UserPreferences>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      soundEngine.muted = next.muted;
      savePreferences(next);
      return next;
    });
  }, []);

  const resetPrefs = useCallback(() => {
    soundEngine.muted = DEFAULT_PREFERENCES.muted;
    savePreferences(DEFAULT_PREFERENCES);
    setPrefs(DEFAULT_PREFERENCES);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3400);
  }, []);

  useEffect(() => {
    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);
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

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('table:state', onTableState);
    socket.on('chat:history', onChatHistory);
    socket.on('chat:message', onChatMessage);
    socket.on('table:sound', onSound);
    socket.on('table:emote', onEmote);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('table:state', onTableState);
      socket.off('chat:history', onChatHistory);
      socket.off('chat:message', onChatMessage);
      socket.off('table:sound', onSound);
      socket.off('table:emote', onEmote);
    };
  }, []);

  const handleToggleMute = () => {
    updatePrefs({ muted: !prefs.muted });
  };

  const handleCreateRoom = (payload: CreateRoomPayload) => {
    setTableTransitionMsg('Preparing your private table & access code...');
    socket.emit(
      'room:create',
      payload,
      (res: { ok: boolean; error?: string }) => {
        if (!res.ok) {
          setTableTransitionMsg(null);
          if (res.error) showToast(res.error);
        }
      }
    );
  };

  const handleJoinRoom = (roomId: string, playerName: string, avatar: string) => {
    setTableTransitionMsg(`Unlocking table ${roomId}...`);
    socket.emit(
      'room:join',
      { roomId, playerName, avatar },
      (res: { ok: boolean; error?: string }) => {
        if (!res.ok) {
          setTableTransitionMsg(null);
          if (res.error) showToast(res.error);
        }
      }
    );
  };

  const handleLeaveRoom = () => {
    socket.emit('room:leave');
    setTableState(null);
    setChat([]);
    setActiveEmotes({});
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

  const handleSendChat = (text: string, isEmote = false) => {
    socket.emit('chat:send', { text, isEmote });
  };

  const handleSendEmote = (emoji: string, label: string) => {
    socket.emit('table:emote', { emoji, label });
  };

  return (
    <div
      className={`app-theme-root theme-cardback--${prefs.cardBackTheme} ${
        prefs.fourColorDeck ? 'deck-4color' : ''
      } ${prefs.reducedMotion ? 'pref-reduced-motion' : ''} ${
        !prefs.showHotkeys ? 'pref-hide-hotkeys' : ''
      }`}
    >
      {tableState ? (
        <PokerTableView
          state={tableState}
          chat={chat}
          activeEmotes={activeEmotes}
          prefs={prefs}
          onFeltThemeChange={(feltTheme) => updatePrefs({ feltTheme })}
          onToggleMute={handleToggleMute}
          onOpenSettings={() => setSettingsOpen(true)}
          onTakeSeat={handleTakeSeat}
          onStandUp={handleStandUp}
          onAddBot={handleAddBot}
          onRemoveBot={handleRemoveBot}
          onAction={handleAction}
          onDiscard={handleDiscard}
          onStartHand={handleStartHand}
          onResetTournament={handleResetTournament}
          onSendChat={handleSendChat}
          onSendEmote={handleSendEmote}
          onLeaveRoom={handleLeaveRoom}
        />
      ) : (
        <LobbyView
          connected={connected}
          feltTheme={prefs.feltTheme}
          cardBackTheme={prefs.cardBackTheme}
          muted={prefs.muted}
          onToggleMute={handleToggleMute}
          onOpenSettings={() => setSettingsOpen(true)}
          onFeltThemeChange={(feltTheme) => updatePrefs({ feltTheme })}
          onCardBackThemeChange={(cardBackTheme) => updatePrefs({ cardBackTheme })}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
        />
      )}

      <SettingsModal
        open={settingsOpen}
        prefs={prefs}
        onChange={updatePrefs}
        onReset={resetPrefs}
        onClose={() => setSettingsOpen(false)}
      />

      {bootLoading && (
        <LoadingScreen
          durationMs={1850}
          onComplete={() => setBootLoading(false)}
        />
      )}

      {tableTransitionMsg && (
        <LoadingScreen
          message={tableTransitionMsg}
          durationMs={950}
          onComplete={() => setTableTransitionMsg(null)}
        />
      )}

      {toast && <div className="casino-toast">{toast}</div>}
    </div>
  );
};

export default App;
