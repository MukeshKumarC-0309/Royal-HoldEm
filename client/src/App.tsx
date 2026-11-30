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
import type { CardBackTheme, FeltTheme } from './components/LoungeExplorer';
import { PokerTableView } from './components/PokerTableView';
import { socket } from './socket';
import { soundEngine, type SoundKind } from './utils/soundEngine';

export const App: React.FC = () => {
  const [bootLoading, setBootLoading] = useState(true);
  const [tableTransitionMsg, setTableTransitionMsg] = useState<string | null>(null);
  const [connected, setConnected] = useState(socket.connected);
  const [tableState, setTableState] = useState<TableState | null>(null);
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [activeEmotes, setActiveEmotes] = useState<Record<number, TableEmoteEvent>>({});
  const [toast, setToast] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);

  const [feltTheme, setFeltTheme] = useState<FeltTheme>(
    () => (localStorage.getItem('royal_holdem_felt') as FeltTheme) || 'emerald'
  );
  const [cardBackTheme, setCardBackTheme] = useState<CardBackTheme>(
    () => (localStorage.getItem('royal_holdem_cardback') as CardBackTheme) || 'crimson'
  );

  const handleFeltChange = (t: FeltTheme) => {
    setFeltTheme(t);
    localStorage.setItem('royal_holdem_felt', t);
  };

  const handleCardBackChange = (t: CardBackTheme) => {
    setCardBackTheme(t);
    localStorage.setItem('royal_holdem_cardback', t);
  };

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
    const next = !muted;
    setMuted(next);
    soundEngine.muted = next;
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
    <div className={`app-theme-root theme-cardback--${cardBackTheme}`}>
      {tableState ? (
        <PokerTableView
          state={tableState}
          chat={chat}
          activeEmotes={activeEmotes}
          feltTheme={feltTheme}
          cardBackTheme={cardBackTheme}
          onFeltThemeChange={handleFeltChange}
          muted={muted}
          onToggleMute={handleToggleMute}
          onTakeSeat={handleTakeSeat}
          onStandUp={handleStandUp}
          onAddBot={handleAddBot}
          onRemoveBot={handleRemoveBot}
          onAction={handleAction}
          onStartHand={handleStartHand}
          onResetTournament={handleResetTournament}
          onSendChat={handleSendChat}
          onSendEmote={handleSendEmote}
          onLeaveRoom={handleLeaveRoom}
        />
      ) : (
        <LobbyView
          connected={connected}
          feltTheme={feltTheme}
          cardBackTheme={cardBackTheme}
          onFeltThemeChange={handleFeltChange}
          onCardBackThemeChange={handleCardBackChange}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
        />
      )}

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
