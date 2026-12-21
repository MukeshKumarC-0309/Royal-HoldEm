import cors from 'cors';
import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';
import {
  POKER_VARIANTS,
  type BotDifficulty,
  type CreateRoomPayload,
  type JoinRoomPayload,
  type PlayerActionPayload,
  type PlayerProfileMeta,
  type PokerVariant,
} from '../../shared/types.js';

function sanitizeProfile(raw?: PlayerProfileMeta): PlayerProfileMeta | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  return {
    clubTag: raw.clubTag
      ? raw.clubTag.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 4)
      : undefined,
    title: raw.title ? raw.title.trim().slice(0, 26) : undefined,
    frame: raw.frame,
    banner: raw.banner,
    archetype: raw.archetype ? raw.archetype.trim().slice(0, 20) : undefined,
    region: raw.region ? raw.region.replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 6) : undefined,
    bio: raw.bio ? raw.bio.trim().slice(0, 60) : undefined,
  };
}
import { RoomManager } from './roomManager.js';

const PORT = Number(process.env.PORT || 3001);
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';
const app = express();
app.use(cors({ origin: CORS_ORIGIN }));
app.use(express.json());

const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: CORS_ORIGIN,
    methods: ['GET', 'POST'],
  },
});

const roomManager = new RoomManager(io);

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, rooms: roomManager.listRooms().length });
});

app.get('/api/rooms', (_req, res) => {
  res.json(roomManager.listRooms());
});

// Serve built client in production if present
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDistCandidates = [
  path.resolve(__dirname, '../../../../client/dist'),
  path.resolve(__dirname, '../../../client/dist'),
  path.resolve(process.cwd(), 'client/dist'),
  path.resolve(process.cwd(), '../client/dist'),
];
const clientDist = clientDistCandidates.find((p) => fs.existsSync(p));
if (clientDist) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
      return next();
    }
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

io.on('connection', (socket) => {
  socket.emit('rooms:list', roomManager.listRooms());

  socket.on('rooms:fetch', () => {
    socket.emit('rooms:list', roomManager.listRooms());
  });

  socket.on(
    'room:create',
    (payload: CreateRoomPayload, cb?: (res: { ok: boolean; roomId?: string; error?: string }) => void) => {
      try {
        const playerName = (payload.playerName || 'Player').trim().slice(0, 20) || 'Player';
        const variant: PokerVariant =
          payload.variant && payload.variant in POKER_VARIANTS
            ? payload.variant
            : 'texas_holdem';
        const roomName = (payload.roomName || `${playerName}'s Table`).trim().slice(0, 32);
        const smallBlind = Math.max(5, Math.min(5000, Math.floor(payload.smallBlind || 25)));
        const bigBlind = Math.max(smallBlind * 2, Math.min(10000, Math.floor(payload.bigBlind || smallBlind * 2)));
        const startingChips = Math.max(bigBlind * 20, Math.min(500000, Math.floor(payload.startingChips || 2500)));
        const turnTimeoutSec = Math.max(10, Math.min(60, Math.floor(payload.turnTimeoutSec || 25)));

        const gameMode = payload.gameMode ?? 'standard';
        const customRules = payload.customRules
          ? {
              holeCardsOverride: payload.customRules.holeCardsOverride,
              deckType: payload.customRules.deckType,
              bettingStructure: payload.customRules.bettingStructure,
              bombPotEveryNHands: Math.max(
                0,
                Math.min(10, Math.floor(payload.customRules.bombPotEveryNHands || 0))
              ),
              anteMultiplierBB: Math.max(
                0,
                Math.min(4, Number(payload.customRules.anteMultiplierBB || 0))
              ),
              mysteryBountyAmount: Math.max(
                0,
                Math.min(50000, Math.floor(payload.customRules.mysteryBountyAmount || 0))
              ),
              turboBlindStepHands: Math.max(
                0,
                Math.min(12, Math.floor(payload.customRules.turboBlindStepHands || 0))
              ),
              rabbitHuntEnabled: payload.customRules.rabbitHuntEnabled ?? true,
              spinMultiplierEnabled: Boolean(payload.customRules.spinMultiplierEnabled),
              straddleEnabled: Boolean(payload.customRules.straddleEnabled),
              sevenDeuceBounty: Boolean(payload.customRules.sevenDeuceBounty),
              evInsuranceEnabled: payload.customRules.evInsuranceEnabled ?? true,
              doubleBoardEnabled: Boolean(payload.customRules.doubleBoardEnabled),
              squidGameEnabled: Boolean(payload.customRules.squidGameEnabled),
            }
          : undefined;

        const roomId = roomManager.createRoom({
          name: roomName,
          variant,
          gameMode,
          customRules,
          smallBlind,
          bigBlind,
          startingChips,
          turnTimeoutSec,
          maxPlayers: 6,
        });

        const joinRes = roomManager.joinRoom(
          socket.id,
          roomId,
          playerName,
          payload.avatar || 'crest-apex',
          sanitizeProfile(payload.profile),
          payload.founderKey
        );
        if (joinRes.ok) {
          roomManager.takeSeat(socket.id, 0);
          const botTotal = Math.max(0, Math.min(5, Math.floor(payload.botCount || 0)));
          for (let b = 0; b < botTotal; b++) {
            roomManager.addBot(socket.id);
          }
        }
        cb?.({ ok: true, roomId });
      } catch (err) {
        cb?.({ ok: false, error: err instanceof Error ? err.message : 'Failed to create room.' });
      }
    }
  );

  socket.on(
    'room:validateCode',
    (
      payload: { roomId: string },
      cb?: (res: { ok: boolean; room?: unknown; error?: string }) => void
    ) => {
      const res = roomManager.validateRoomCode(payload?.roomId || '');
      cb?.(res);
    }
  );

  socket.on(
    'room:join',
    (payload: JoinRoomPayload, cb?: (res: { ok: boolean; roomId?: string; error?: string }) => void) => {
      const code = (payload.roomId || '').trim().toUpperCase();
      if (!code) {
        cb?.({ ok: false, error: 'An access code is required to join a table.' });
        return;
      }
      const playerName = (payload.playerName || 'Player').trim().slice(0, 20) || 'Player';
      const res = roomManager.joinRoom(
        socket.id,
        code,
        playerName,
        payload.avatar || 'crest-apex',
        sanitizeProfile(payload.profile),
        payload.founderKey
      );
      cb?.(res);
    }
  );

  socket.on('room:leave', () => {
    roomManager.leaveRoom(socket.id);
  });

  socket.on(
    'seat:take',
    (payload: { seatIndex?: number }, cb?: (res: { ok: boolean; error?: string }) => void) => {
      const res = roomManager.takeSeat(socket.id, payload?.seatIndex);
      cb?.(res);
    }
  );

  socket.on('seat:stand', (cb?: (res: { ok: boolean; error?: string }) => void) => {
    const res = roomManager.standUp(socket.id);
    cb?.(res);
  });

  socket.on(
    'seat:addBot',
    (payload: { seatIndex?: number }, cb?: (res: { ok: boolean; error?: string }) => void) => {
      const res = roomManager.addBot(socket.id, payload?.seatIndex);
      cb?.(res);
    }
  );

  socket.on(
    'seat:removeBot',
    (payload: { seatIndex: number }, cb?: (res: { ok: boolean; error?: string }) => void) => {
      const res = roomManager.removeBot(socket.id, payload.seatIndex);
      cb?.(res);
    }
  );

  socket.on(
    'player:action',
    (payload: PlayerActionPayload, cb?: (res: { ok: boolean; error?: string }) => void) => {
      const res = roomManager.handlePlayerAction(socket.id, payload.action, payload.amount);
      cb?.(res);
    }
  );

  socket.on(
    'player:discard',
    (payload: { cardId: string }, cb?: (res: { ok: boolean; error?: string }) => void) => {
      const res = roomManager.handlePlayerDiscard(socket.id, payload?.cardId || '');
      cb?.(res);
    }
  );

  socket.on('game:resetTournament', (cb?: (res: { ok: boolean; error?: string }) => void) => {
    const res = roomManager.resetTournament(socket.id);
    cb?.(res);
  });

  socket.on('game:start', (cb?: (res: { ok: boolean; error?: string }) => void) => {
    const res = roomManager.startGame(socket.id);
    cb?.(res);
  });

  socket.on('table:rabbitHunt', (cb?: (res: { ok: boolean; error?: string }) => void) => {
    const res = roomManager.rabbitHunt(socket.id);
    cb?.(res);
  });

  socket.on('table:rebuy', (cb?: (res: { ok: boolean; error?: string }) => void) => {
    const res = roomManager.rebuy(socket.id);
    cb?.(res);
  });

  socket.on('table:timeBank', (cb?: (res: { ok: boolean; error?: string }) => void) => {
    const res = roomManager.useTimeBank(socket.id);
    cb?.(res);
  });

  socket.on(
    'table:toggleRunItTwice',
    (cb?: (res: { ok: boolean; enabled?: boolean; error?: string }) => void) => {
      const res = roomManager.toggleRunItTwice(socket.id);
      cb?.(res);
    }
  );

  socket.on('table:showCards', (cb?: (res: { ok: boolean; error?: string }) => void) => {
    const res = roomManager.showPlayerCards(socket.id);
    cb?.(res);
  });

  socket.on('table:claimEvCashout', (cb?: (res: { ok: boolean; amount?: number; error?: string }) => void) => {
    const res = roomManager.claimEvCashout(socket.id);
    cb?.(res);
  });

  socket.on('table:topUp', (cb?: (res: { ok: boolean; added?: number; error?: string }) => void) => {
    const res = roomManager.topUpPlayer(socket.id);
    cb?.(res);
  });

  socket.on('table:toggleStraddle', (cb?: (res: { ok: boolean; enabled?: boolean; error?: string }) => void) => {
    const res = roomManager.toggleStraddle(socket.id);
    cb?.(res);
  });

  socket.on('table:toggleSevenDeuce', (cb?: (res: { ok: boolean; enabled?: boolean; error?: string }) => void) => {
    const res = roomManager.toggleSevenDeuce(socket.id);
    cb?.(res);
  });

  socket.on('table:toggleEvInsurance', (cb?: (res: { ok: boolean; enabled?: boolean; error?: string }) => void) => {
    const res = roomManager.toggleEvInsurance(socket.id);
    cb?.(res);
  });

  socket.on('table:toggleSquidGame', (cb?: (res: { ok: boolean; enabled?: boolean; error?: string }) => void) => {
    const res = roomManager.toggleSquidGame(socket.id);
    cb?.(res);
  });

  socket.on(
    'table:setRunItCount',
    (
      payload: { count: 1 | 2 | 3 },
      cb?: (res: { ok: boolean; count?: 1 | 2 | 3; error?: string }) => void
    ) => {
      const res = roomManager.setRunItCount(socket.id, payload?.count ?? 1);
      cb?.(res);
    }
  );

  socket.on('player:toggleSitOut', (cb?: (res: { ok: boolean; sittingOut?: boolean; pending?: boolean; error?: string }) => void) => {
    const res = roomManager.toggleSitOut(socket.id);
    cb?.(res);
  });

  socket.on(
    'player:activateFounderVault',
    (
      payload: { secretKey: string; enabled?: boolean },
      cb?: (res: { ok: boolean; unlimited?: boolean; error?: string }) => void
    ) => {
      const res = roomManager.activateFounderVault(
        socket.id,
        String(payload?.secretKey || ''),
        payload?.enabled ?? true
      );
      cb?.(res);
    }
  );

  socket.on(
    'player:founderMint',
    (
      payload: { secretKey: string; amount?: number },
      cb?: (res: { ok: boolean; chips?: number; error?: string }) => void
    ) => {
      const res = roomManager.founderMintChips(
        socket.id,
        String(payload?.secretKey || ''),
        Number(payload?.amount || 1_000_000)
      );
      cb?.(res);
    }
  );

  socket.on(
    'host:executeChopDeal',
    (
      payload: { payouts: { playerId: string; amount: number }[] },
      cb?: (res: { ok: boolean; error?: string }) => void
    ) => {
      const res = roomManager.executeChopDeal(socket.id, Array.isArray(payload?.payouts) ? payload.payouts : []);
      cb?.(res);
    }
  );

  socket.on('host:togglePause', (cb?: (res: { ok: boolean; paused?: boolean; error?: string }) => void) => {
    const res = roomManager.togglePause(socket.id);
    cb?.(res);
  });

  socket.on(
    'host:updateBlinds',
    (
      payload: { smallBlind: number; bigBlind: number },
      cb?: (res: { ok: boolean; error?: string }) => void
    ) => {
      const res = roomManager.updateBlinds(
        socket.id,
        Number(payload?.smallBlind || 25),
        Number(payload?.bigBlind || 50)
      );
      cb?.(res);
    }
  );

  socket.on(
    'host:setBotDifficulty',
    (
      payload: { difficulty: BotDifficulty },
      cb?: (res: { ok: boolean; error?: string }) => void
    ) => {
      const res = roomManager.setBotDifficulty(socket.id, payload?.difficulty || 'balanced');
      cb?.(res);
    }
  );

  socket.on(
    'host:kickSeat',
    (payload: { seatIndex: number }, cb?: (res: { ok: boolean; error?: string }) => void) => {
      const res = roomManager.kickSeat(socket.id, Number(payload?.seatIndex));
      cb?.(res);
    }
  );

  socket.on(
    'host:transferHost',
    (payload: { seatIndex: number }, cb?: (res: { ok: boolean; error?: string }) => void) => {
      const res = roomManager.transferHost(socket.id, Number(payload?.seatIndex));
      cb?.(res);
    }
  );

  socket.on('ping:echo', (cb?: (ts: number) => void) => {
    cb?.(Date.now());
  });

  socket.on(
    'table:throw',
    (
      payload: { targetSeatIndex: number; item: string },
      cb?: (res: { ok: boolean; error?: string }) => void
    ) => {
      const res = roomManager.sendThrowable(
        socket.id,
        Number(payload?.targetSeatIndex),
        String(payload?.item || 'tomato')
      );
      cb?.(res);
    }
  );

  socket.on('chat:send', (payload: { text: string; isEmote?: boolean }) => {
    roomManager.sendChat(socket.id, payload.text, Boolean(payload.isEmote));
  });

  socket.on('table:emote', (payload: { emoji: string; label?: string }) => {
    roomManager.sendEmote(socket.id, payload?.emoji || '😎', payload?.label || '');
  });

  socket.on('disconnect', () => {
    roomManager.handleDisconnect(socket.id);
  });
});

httpServer.listen(PORT, () => {
  console.log(`Royal Hold'em server listening on http://localhost:${PORT}`);
});
