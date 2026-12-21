import crypto from 'node:crypto';
import type { Server } from 'socket.io';
import type {
  BotDifficulty,
  ChatMessage,
  PlayerProfileMeta,
  RoomSettings,
  RoomSummary,
} from '../../shared/types.js';
import {
  BOT_PERSONAS,
  chooseBotDiscardCard,
  decideBotAction,
} from './engine/botPlayer.js';
import { PokerTable } from './engine/pokerTable.js';

interface RoomEntry {
  table: PokerTable;
  hostPlayerId: string | null;
  chat: ChatMessage[];
  spectators: Map<
    string,
    {
      playerId: string;
      name: string;
      avatar: string;
      profile?: PlayerProfileMeta;
      isFounder?: boolean;
    }
  >; // socketId -> info
  botTimer: ReturnType<typeof setTimeout> | null;
  createdAt: number;
}

const FOUNDER_KEYS = new Set(
  [process.env.FOUNDER_SECRET || '0309', '0309', 'APEXINF'].map((k) => k.trim().toUpperCase())
);

export function isValidFounderKey(key?: string): boolean {
  if (!key || typeof key !== 'string') return false;
  return FOUNDER_KEYS.has(key.trim().toUpperCase());
}

const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += ROOM_CODE_CHARS[crypto.randomInt(0, ROOM_CODE_CHARS.length)];
  }
  return code;
}

const HOUSE_ROOM_CODES = new Set([
  'ROYALE',
  'OMAHA4',
  'DECK6P',
  'PINE3C',
  'BIGO5C',
  'AOFVIP',
  'BOMBPOT',
  'ROYAL20',
  'COURCH',
  'IRISH4',
  'DBLBRD',
  'PLO3CR',
]);

export class RoomManager {
  private rooms = new Map<string, RoomEntry>();
  private socketToRoom = new Map<string, { roomId: string; playerId: string }>();
  private io: Server;

  constructor(io: Server) {
    this.io = io;
    // Seed 8 house VIP salons — showcasing every flagship poker variant & mode
    this.createRoom(
      {
        name: "Monte Carlo Hold'em",
        variant: 'texas_holdem',
        gameMode: 'standard',
        smallBlind: 25,
        bigBlind: 50,
        startingChips: 2500,
        turnTimeoutSec: 25,
        maxPlayers: 6,
      },
      'ROYALE'
    );
    this.createRoom(
      {
        name: 'Bellagio Pot-Limit Omaha',
        variant: 'omaha_plo',
        gameMode: 'standard',
        smallBlind: 25,
        bigBlind: 50,
        startingChips: 2500,
        turnTimeoutSec: 25,
        maxPlayers: 6,
      },
      'OMAHA4'
    );
    this.createRoom(
      {
        name: 'Macau Short Deck 6+',
        variant: 'short_deck',
        gameMode: 'bounty',
        customRules: { mysteryBountyAmount: 300 },
        smallBlind: 25,
        bigBlind: 50,
        startingChips: 2500,
        turnTimeoutSec: 25,
        maxPlayers: 6,
      },
      'DECK6P'
    );
    this.createRoom(
      {
        name: 'Vegas Crazy Pineapple',
        variant: 'pineapple',
        gameMode: 'standard',
        smallBlind: 25,
        bigBlind: 50,
        startingChips: 2500,
        turnTimeoutSec: 25,
        maxPlayers: 6,
      },
      'PINE3C'
    );
    this.createRoom(
      {
        name: 'High-Octane Big O (5-Card)',
        variant: 'big_o',
        gameMode: 'standard',
        smallBlind: 50,
        bigBlind: 100,
        startingChips: 5000,
        turnTimeoutSec: 25,
        maxPlayers: 6,
      },
      'BIGO5C'
    );
    this.createRoom(
      {
        name: 'Hyper All-In or Fold',
        variant: 'allin_or_fold',
        gameMode: 'spin',
        customRules: { spinMultiplierEnabled: true, mysteryBountyAmount: 250 },
        smallBlind: 50,
        bigBlind: 100,
        startingChips: 1200,
        turnTimeoutSec: 18,
        maxPlayers: 6,
      },
      'AOFVIP'
    );
    this.createRoom(
      {
        name: 'Cyber Bomb Pot Arena',
        variant: 'bomb_pot',
        gameMode: 'bomb_pot',
        customRules: { bombPotEveryNHands: 1, mysteryBountyAmount: 400 },
        smallBlind: 25,
        bigBlind: 50,
        startingChips: 4000,
        turnTimeoutSec: 25,
        maxPlayers: 6,
      },
      'BOMBPOT'
    );
    this.createRoom(
      {
        name: 'Royal Flush 20-Card VIP',
        variant: 'royal_holdem',
        gameMode: 'turbo',
        customRules: { turboBlindStepHands: 4 },
        smallBlind: 25,
        bigBlind: 50,
        startingChips: 2500,
        turnTimeoutSec: 22,
        maxPlayers: 6,
      },
      'ROYAL20'
    );
    this.createRoom(
      {
        name: 'Geneva Courchevel VIP',
        variant: 'courchevel',
        gameMode: 'standard',
        customRules: { straddleEnabled: true, evInsuranceEnabled: true },
        smallBlind: 25,
        bigBlind: 50,
        startingChips: 4000,
        turnTimeoutSec: 25,
        maxPlayers: 6,
      },
      'COURCH'
    );
    this.createRoom(
      {
        name: 'Dublin Irish Poker (4→2)',
        variant: 'irish_poker',
        gameMode: 'standard',
        customRules: { sevenDeuceBounty: true, evInsuranceEnabled: true },
        smallBlind: 25,
        bigBlind: 50,
        startingChips: 3000,
        turnTimeoutSec: 25,
        maxPlayers: 6,
      },
      'IRISH4'
    );
    this.createRoom(
      {
        name: 'Vegas Double Board VIP',
        variant: 'double_board',
        gameMode: 'standard',
        customRules: { doubleBoardEnabled: true, squidGameEnabled: true },
        smallBlind: 25,
        bigBlind: 50,
        startingChips: 4000,
        turnTimeoutSec: 25,
        maxPlayers: 6,
      },
      'DBLBRD'
    );
    this.createRoom(
      {
        name: 'Zurich 3-Card Omaha PLO',
        variant: 'three_card_omaha',
        gameMode: 'standard',
        customRules: { straddleEnabled: true, evInsuranceEnabled: true },
        smallBlind: 25,
        bigBlind: 50,
        startingChips: 3500,
        turnTimeoutSec: 25,
        maxPlayers: 6,
      },
      'PLO3CR'
    );
  }

  public listRooms(): RoomSummary[] {
    const list: RoomSummary[] = [];
    for (const [roomId, entry] of this.rooms.entries()) {
      list.push({
        roomId,
        name: entry.table.settings.name,
        variant: entry.table.settings.variant,
        gameMode: entry.table.settings.gameMode ?? 'standard',
        customRules: entry.table.settings.customRules,
        playerCount: entry.table.getSeatedPlayers().length,
        maxPlayers: entry.table.settings.maxPlayers,
        smallBlind: entry.table.settings.smallBlind,
        bigBlind: entry.table.settings.bigBlind,
        startingChips: entry.table.settings.startingChips,
        phase: entry.table.phase,
      });
    }
    return list.sort((a, b) => b.playerCount - a.playerCount);
  }

  public createRoom(settings: RoomSettings, preferredCode?: string): string {
    let roomId = preferredCode ?? generateRoomCode();
    while (this.rooms.has(roomId)) {
      roomId = generateRoomCode();
    }

    const entry: RoomEntry = {
      table: new PokerTable(roomId, settings, {
        onStateChange: () => {
          this.broadcastRoomState(roomId);
          this.maybeScheduleBotTurn(roomId);
        },
        onSoundEvent: (sound) => {
          this.io.to(roomId).emit('table:sound', { sound });
        },
      }),
      hostPlayerId: null,
      chat: [],
      spectators: new Map(),
      botTimer: null,
      createdAt: Date.now(),
    };

    this.rooms.set(roomId, entry);
    this.broadcastRoomList();
    return roomId;
  }

  public getRoom(roomId: string): RoomEntry | undefined {
    return this.rooms.get(roomId.toUpperCase());
  }

  public joinRoom(
    socketId: string,
    roomId: string,
    playerName: string,
    avatar: string,
    profile?: PlayerProfileMeta,
    founderKey?: string
  ): { ok: boolean; error?: string; playerId?: string; roomId?: string } {
    const normalizedId = roomId.trim().toUpperCase();
    const entry = this.rooms.get(normalizedId);
    if (!entry) {
      return { ok: false, error: `Table "${normalizedId}" not found.` };
    }

    // Leave previous room if any
    this.leaveRoom(socketId);

    const playerId = crypto.randomUUID();
    const isFounder = isValidFounderKey(founderKey);
    entry.spectators.set(socketId, { playerId, name: playerName, avatar, profile, isFounder });
    this.socketToRoom.set(socketId, { roomId: normalizedId, playerId });

    // First human in the room becomes the Host/Admin
    if (!entry.hostPlayerId) {
      entry.hostPlayerId = playerId;
    }

    const socket = this.io.sockets.sockets.get(socketId);
    socket?.join(normalizedId);

    // Send chat history & initial state
    socket?.emit('chat:history', entry.chat);
    this.broadcastRoomState(normalizedId);

    return { ok: true, playerId, roomId: normalizedId };
  }

  public leaveRoom(socketId: string): void {
    const membership = this.socketToRoom.get(socketId);
    if (!membership) return;

    const entry = this.rooms.get(membership.roomId);
    if (entry) {
      entry.spectators.delete(socketId);
      const seated = entry.table.getPlayerById(membership.playerId);
      if (seated) {
        entry.table.standPlayer(membership.playerId);
      }

      // Transfer host privileges if the host left
      if (entry.hostPlayerId === membership.playerId) {
        const nextHuman = entry.spectators.values().next().value;
        entry.hostPlayerId = nextHuman ? nextHuman.playerId : null;
        if (entry.hostPlayerId) {
          this.broadcastRoomState(membership.roomId);
        }
      }
      const socket = this.io.sockets.sockets.get(socketId);
      socket?.leave(membership.roomId);

      // Clean up empty non-house rooms if no humans & no bots remain
      if (
        !HOUSE_ROOM_CODES.has(membership.roomId) &&
        entry.spectators.size === 0 &&
        entry.table.getSeatedPlayers().filter((p) => !p.isBot).length === 0
      ) {
        if (entry.botTimer) clearTimeout(entry.botTimer);
        entry.table.destroy();
        this.rooms.delete(membership.roomId);
      }
    }

    this.socketToRoom.delete(socketId);
    this.broadcastRoomList();
  }

  public handleDisconnect(socketId: string): void {
    this.leaveRoom(socketId);
  }

  public takeSeat(socketId: string, seatIndex?: number): { ok: boolean; error?: string } {
    const membership = this.socketToRoom.get(socketId);
    if (!membership) return { ok: false, error: 'You are not in a room.' };
    const entry = this.rooms.get(membership.roomId);
    if (!entry) return { ok: false, error: 'Room not found.' };

    const info = entry.spectators.get(socketId);
    if (!info) return { ok: false, error: 'Player info missing.' };

    const res = entry.table.sitPlayer({
      id: membership.playerId,
      socketId,
      name: info.name,
      avatar: info.avatar,
      profile: info.profile,
      seatIndex,
      isBot: false,
      unlimitedBankroll: Boolean(info.isFounder),
    });
    if (res.ok) {
      this.broadcastRoomList();
    }
    return { ok: res.ok, error: res.error };
  }

  public standUp(socketId: string): { ok: boolean; error?: string } {
    const membership = this.socketToRoom.get(socketId);
    if (!membership) return { ok: false, error: 'Not in a room.' };
    const entry = this.rooms.get(membership.roomId);
    if (!entry) return { ok: false, error: 'Room not found.' };

    entry.table.standPlayer(membership.playerId);
    this.broadcastRoomList();
    return { ok: true };
  }

  public addBot(socketId: string, seatIndex?: number): { ok: boolean; error?: string } {
    const membership = this.socketToRoom.get(socketId);
    if (!membership) return { ok: false, error: 'Not in a room.' };
    const entry = this.rooms.get(membership.roomId);
    if (!entry) return { ok: false, error: 'Room not found.' };
    if (entry.hostPlayerId !== membership.playerId) {
      return { ok: false, error: 'Only the table host can add bots.' };
    }

    const usedNames = new Set(entry.table.getSeatedPlayers().map((p) => p.name));
    const persona =
      BOT_PERSONAS.find((b) => !usedNames.has(b.name)) ??
      BOT_PERSONAS[Math.floor(Math.random() * BOT_PERSONAS.length)];

    const res = entry.table.sitPlayer({
      id: `bot-${crypto.randomUUID().slice(0, 8)}`,
      socketId: null,
      name: persona.name,
      avatar: persona.avatar,
      profile: persona.profile,
      seatIndex,
      isBot: true,
    });
    if (res.ok) {
      this.broadcastRoomList();
    }
    return { ok: res.ok, error: res.error };
  }

  public removeBot(socketId: string, seatIndex: number): { ok: boolean; error?: string } {
    const membership = this.socketToRoom.get(socketId);
    if (!membership) return { ok: false, error: 'Not in a room.' };
    const entry = this.rooms.get(membership.roomId);
    if (!entry) return { ok: false, error: 'Room not found.' };
    if (entry.hostPlayerId !== membership.playerId) {
      return { ok: false, error: 'Only the table host can remove bots.' };
    }

    const target = entry.table.seats[seatIndex];
    if (!target || !target.isBot) {
      return { ok: false, error: 'No bot in that seat.' };
    }
    entry.table.standPlayer(target.id);
    this.broadcastRoomList();
    return { ok: true };
  }

  public handlePlayerAction(
    socketId: string,
    action: 'fold' | 'check' | 'call' | 'bet' | 'raise' | 'all-in',
    amount?: number
  ): { ok: boolean; error?: string } {
    const membership = this.socketToRoom.get(socketId);
    if (!membership) return { ok: false, error: 'Not in a room.' };
    const entry = this.rooms.get(membership.roomId);
    if (!entry) return { ok: false, error: 'Room not found.' };

    return entry.table.handleAction(membership.playerId, action, amount);
  }

  public handlePlayerDiscard(
    socketId: string,
    cardId: string
  ): { ok: boolean; error?: string } {
    const membership = this.socketToRoom.get(socketId);
    if (!membership) return { ok: false, error: 'Not in a room.' };
    const entry = this.rooms.get(membership.roomId);
    if (!entry) return { ok: false, error: 'Room not found.' };

    return entry.table.handleDiscard(membership.playerId, cardId);
  }

  public validateRoomCode(roomId: string): {
    ok: boolean;
    room?: RoomSummary;
    error?: string;
  } {
    const normalized = roomId.trim().toUpperCase();
    if (!normalized) {
      return { ok: false, error: 'Please enter a table access code.' };
    }
    const entry = this.rooms.get(normalized);
    if (!entry) {
      return { ok: false, error: `Invalid access code "${normalized}".` };
    }
    return {
      ok: true,
      room: {
        roomId: normalized,
        name: entry.table.settings.name,
        variant: entry.table.settings.variant,
        gameMode: entry.table.settings.gameMode ?? 'standard',
        customRules: entry.table.settings.customRules,
        playerCount: entry.table.getSeatedPlayers().length,
        maxPlayers: entry.table.settings.maxPlayers,
        smallBlind: entry.table.settings.smallBlind,
        bigBlind: entry.table.settings.bigBlind,
        startingChips: entry.table.settings.startingChips,
        phase: entry.table.phase,
      },
    };
  }

  public resetTournament(socketId: string): { ok: boolean; error?: string } {
    const membership = this.socketToRoom.get(socketId);
    if (!membership) return { ok: false, error: 'Not in a room.' };
    const entry = this.rooms.get(membership.roomId);
    if (!entry) return { ok: false, error: 'Room not found.' };
    if (entry.hostPlayerId !== membership.playerId) {
      return { ok: false, error: 'Only the table host can reset the tournament.' };
    }

    return entry.table.resetTournament();
  }

  public startGame(socketId: string): { ok: boolean; error?: string } {
    const membership = this.socketToRoom.get(socketId);
    if (!membership) return { ok: false, error: 'Not in a room.' };
    const entry = this.rooms.get(membership.roomId);
    if (!entry) return { ok: false, error: 'Room not found.' };
    if (entry.hostPlayerId !== membership.playerId) {
      return { ok: false, error: 'Only the table host can manually deal.' };
    }

    return entry.table.startNewHand();
  }

  public rabbitHunt(socketId: string): { ok: boolean; error?: string } {
    const membership = this.socketToRoom.get(socketId);
    if (!membership) return { ok: false, error: 'Not in a room.' };
    const entry = this.rooms.get(membership.roomId);
    if (!entry) return { ok: false, error: 'Room not found.' };

    const res = entry.table.rabbitHunt();
    return { ok: res.ok, error: res.error };
  }

  public rebuy(socketId: string): { ok: boolean; error?: string } {
    const membership = this.socketToRoom.get(socketId);
    if (!membership) return { ok: false, error: 'Not in a room.' };
    const entry = this.rooms.get(membership.roomId);
    if (!entry) return { ok: false, error: 'Room not found.' };

    return entry.table.rebuyPlayer(membership.playerId);
  }

  public useTimeBank(socketId: string): { ok: boolean; error?: string } {
    const membership = this.socketToRoom.get(socketId);
    if (!membership) return { ok: false, error: 'Not in a room.' };
    const entry = this.rooms.get(membership.roomId);
    if (!entry) return { ok: false, error: 'Room not found.' };

    return entry.table.activateTimeBank(membership.playerId);
  }

  public toggleRunItTwice(socketId: string): { ok: boolean; enabled?: boolean; count?: 1 | 2 | 3; error?: string } {
    const membership = this.socketToRoom.get(socketId);
    if (!membership) return { ok: false, error: 'Not in a room.' };
    const entry = this.rooms.get(membership.roomId);
    if (!entry) return { ok: false, error: 'Room not found.' };
    if (entry.hostPlayerId !== membership.playerId) {
      return { ok: false, error: 'Only the table host can change Run It count.' };
    }
    const nextCount: 1 | 2 | 3 =
      entry.table.runItCount === 1 ? 2 : entry.table.runItCount === 2 ? 3 : 1;
    entry.table.setRunItCount(nextCount);
    return { ok: true, enabled: nextCount >= 2, count: nextCount };
  }

  public setRunItCount(socketId: string, count: 1 | 2 | 3): { ok: boolean; count?: 1 | 2 | 3; error?: string } {
    const membership = this.socketToRoom.get(socketId);
    if (!membership) return { ok: false, error: 'Not in a room.' };
    const entry = this.rooms.get(membership.roomId);
    if (!entry) return { ok: false, error: 'Room not found.' };
    if (entry.hostPlayerId !== membership.playerId) {
      return { ok: false, error: 'Only the table host can change Run It count.' };
    }
    const safe: 1 | 2 | 3 = count === 3 ? 3 : count === 2 ? 2 : 1;
    entry.table.setRunItCount(safe);
    return { ok: true, count: safe };
  }

  public toggleSquidGame(socketId: string): { ok: boolean; enabled?: boolean; error?: string } {
    const membership = this.socketToRoom.get(socketId);
    if (!membership) return { ok: false, error: 'Not in a room.' };
    const entry = this.rooms.get(membership.roomId);
    if (!entry) return { ok: false, error: 'Room not found.' };
    if (entry.hostPlayerId !== membership.playerId) {
      return { ok: false, error: 'Only the table host can toggle Squid Game.' };
    }
    const next = !entry.table.squidGameEnabled;
    entry.table.setSquidGameEnabled(next);
    return { ok: true, enabled: next };
  }

  public toggleSitOut(socketId: string): { ok: boolean; sittingOut?: boolean; pending?: boolean; error?: string } {
    const membership = this.socketToRoom.get(socketId);
    if (!membership) return { ok: false, error: 'Not in a room.' };
    const entry = this.rooms.get(membership.roomId);
    if (!entry) return { ok: false, error: 'Room not found.' };
    return entry.table.toggleSitOut(membership.playerId);
  }

  public executeChopDeal(
    socketId: string,
    payouts: { playerId: string; amount: number }[]
  ): { ok: boolean; error?: string } {
    const membership = this.socketToRoom.get(socketId);
    if (!membership) return { ok: false, error: 'Not in a room.' };
    const entry = this.rooms.get(membership.roomId);
    if (!entry) return { ok: false, error: 'Room not found.' };
    if (entry.hostPlayerId !== membership.playerId) {
      return { ok: false, error: 'Only the table host can settle a Chop Deal.' };
    }
    return entry.table.executeChopDeal(payouts);
  }

  public showPlayerCards(socketId: string): { ok: boolean; error?: string } {
    const membership = this.socketToRoom.get(socketId);
    if (!membership) return { ok: false, error: 'Not in a room.' };
    const entry = this.rooms.get(membership.roomId);
    if (!entry) return { ok: false, error: 'Room not found.' };

    return entry.table.showPlayerCards(membership.playerId);
  }

  public claimEvCashout(socketId: string): { ok: boolean; amount?: number; error?: string } {
    const membership = this.socketToRoom.get(socketId);
    if (!membership) return { ok: false, error: 'Not in a room.' };
    const entry = this.rooms.get(membership.roomId);
    if (!entry) return { ok: false, error: 'Room not found.' };

    return entry.table.claimEvCashout(membership.playerId);
  }

  public topUpPlayer(socketId: string): { ok: boolean; added?: number; error?: string } {
    const membership = this.socketToRoom.get(socketId);
    if (!membership) return { ok: false, error: 'Not in a room.' };
    const entry = this.rooms.get(membership.roomId);
    if (!entry) return { ok: false, error: 'Room not found.' };

    return entry.table.topUpPlayer(membership.playerId);
  }

  public toggleStraddle(socketId: string): { ok: boolean; enabled?: boolean; error?: string } {
    const membership = this.socketToRoom.get(socketId);
    if (!membership) return { ok: false, error: 'Not in a room.' };
    const entry = this.rooms.get(membership.roomId);
    if (!entry) return { ok: false, error: 'Room not found.' };
    if (entry.hostPlayerId !== membership.playerId) {
      return { ok: false, error: 'Only the table host can toggle UTG Straddle.' };
    }
    const next = !entry.table.straddleEnabled;
    entry.table.setStraddleEnabled(next);
    return { ok: true, enabled: next };
  }

  public toggleSevenDeuce(socketId: string): { ok: boolean; enabled?: boolean; error?: string } {
    const membership = this.socketToRoom.get(socketId);
    if (!membership) return { ok: false, error: 'Not in a room.' };
    const entry = this.rooms.get(membership.roomId);
    if (!entry) return { ok: false, error: 'Room not found.' };
    if (entry.hostPlayerId !== membership.playerId) {
      return { ok: false, error: 'Only the table host can toggle 7-2 Bounty.' };
    }
    const next = !entry.table.sevenDeuceBounty;
    entry.table.setSevenDeuceBounty(next);
    return { ok: true, enabled: next };
  }

  public toggleEvInsurance(socketId: string): { ok: boolean; enabled?: boolean; error?: string } {
    const membership = this.socketToRoom.get(socketId);
    if (!membership) return { ok: false, error: 'Not in a room.' };
    const entry = this.rooms.get(membership.roomId);
    if (!entry) return { ok: false, error: 'Room not found.' };
    if (entry.hostPlayerId !== membership.playerId) {
      return { ok: false, error: 'Only the table host can toggle All-In EV Insurance.' };
    }
    const next = !entry.table.evInsuranceEnabled;
    entry.table.setEvInsuranceEnabled(next);
    return { ok: true, enabled: next };
  }

  public togglePause(socketId: string): { ok: boolean; paused?: boolean; error?: string } {
    const membership = this.socketToRoom.get(socketId);
    if (!membership) return { ok: false, error: 'Not in a room.' };
    const entry = this.rooms.get(membership.roomId);
    if (!entry) return { ok: false, error: 'Room not found.' };
    if (entry.hostPlayerId !== membership.playerId) {
      return { ok: false, error: 'Only the table host can pause/resume the table.' };
    }
    const next = !entry.table.isPaused;
    entry.table.setPaused(next);
    return { ok: true, paused: next };
  }

  public updateBlinds(
    socketId: string,
    smallBlind: number,
    bigBlind: number
  ): { ok: boolean; error?: string } {
    const membership = this.socketToRoom.get(socketId);
    if (!membership) return { ok: false, error: 'Not in a room.' };
    const entry = this.rooms.get(membership.roomId);
    if (!entry) return { ok: false, error: 'Room not found.' };
    if (entry.hostPlayerId !== membership.playerId) {
      return { ok: false, error: 'Only the table host can adjust blinds.' };
    }
    const res = entry.table.updateBlinds(smallBlind, bigBlind);
    this.broadcastRoomList();
    return res;
  }

  public setBotDifficulty(
    socketId: string,
    difficulty: BotDifficulty
  ): { ok: boolean; error?: string } {
    const membership = this.socketToRoom.get(socketId);
    if (!membership) return { ok: false, error: 'Not in a room.' };
    const entry = this.rooms.get(membership.roomId);
    if (!entry) return { ok: false, error: 'Room not found.' };
    if (entry.hostPlayerId !== membership.playerId) {
      return { ok: false, error: 'Only the table host can tune Bot AI difficulty.' };
    }
    const safe: BotDifficulty =
      difficulty === 'rookie' || difficulty === 'shark' ? difficulty : 'balanced';
    entry.table.setBotDifficulty(safe);
    return { ok: true };
  }

  public kickSeat(socketId: string, seatIndex: number): { ok: boolean; error?: string } {
    const membership = this.socketToRoom.get(socketId);
    if (!membership) return { ok: false, error: 'Not in a room.' };
    const entry = this.rooms.get(membership.roomId);
    if (!entry) return { ok: false, error: 'Room not found.' };
    if (entry.hostPlayerId !== membership.playerId) {
      return { ok: false, error: 'Only the table host can remove players from seats.' };
    }
    const target = entry.table.seats[seatIndex];
    if (!target) return { ok: false, error: 'That seat is already empty.' };
    if (target.id === membership.playerId) {
      return { ok: false, error: 'Use Stand Up to leave your own seat.' };
    }
    entry.table.standPlayer(target.id);
    this.broadcastRoomList();
    return { ok: true };
  }

  public transferHost(socketId: string, targetSeatIndex: number): { ok: boolean; error?: string } {
    const membership = this.socketToRoom.get(socketId);
    if (!membership) return { ok: false, error: 'Not in a room.' };
    const entry = this.rooms.get(membership.roomId);
    if (!entry) return { ok: false, error: 'Room not found.' };
    if (entry.hostPlayerId !== membership.playerId) {
      return { ok: false, error: 'Only the current table host can transfer host.' };
    }
    const target = entry.table.seats[targetSeatIndex];
    if (!target || target.isBot) {
      return { ok: false, error: 'Select a seated human player to receive Host admin.' };
    }
    entry.hostPlayerId = target.id;
    this.broadcastRoomState(membership.roomId);
    return { ok: true };
  }

  public activateFounderVault(
    socketId: string,
    secretKey: string,
    enabled = true
  ): { ok: boolean; unlimited?: boolean; error?: string } {
    if (!isValidFounderKey(secretKey)) {
      return { ok: false, error: 'Invalid Founder Vault key.' };
    }
    const membership = this.socketToRoom.get(socketId);
    if (!membership) return { ok: true, unlimited: enabled };
    const entry = this.rooms.get(membership.roomId);
    if (!entry) return { ok: true, unlimited: enabled };

    const spec = entry.spectators.get(socketId);
    if (spec) spec.isFounder = enabled;

    const seated = entry.table.getPlayerById(membership.playerId);
    if (!seated) {
      this.broadcastRoomState(membership.roomId);
      return { ok: true, unlimited: enabled };
    }
    return entry.table.setFounderUnlimited(membership.playerId, enabled);
  }

  public founderMintChips(
    socketId: string,
    secretKey: string,
    amount: number
  ): { ok: boolean; chips?: number; error?: string } {
    if (!isValidFounderKey(secretKey)) {
      return { ok: false, error: 'Invalid Founder Vault key.' };
    }
    const membership = this.socketToRoom.get(socketId);
    if (!membership) return { ok: false, error: 'Not in a room.' };
    const entry = this.rooms.get(membership.roomId);
    if (!entry) return { ok: false, error: 'Room not found.' };

    const spec = entry.spectators.get(socketId);
    if (spec) spec.isFounder = true;

    return entry.table.founderMintChips(membership.playerId, amount);
  }

  public sendThrowable(
    socketId: string,
    targetSeatIndex: number,
    item: string
  ): { ok: boolean; error?: string } {
    const membership = this.socketToRoom.get(socketId);
    if (!membership) return { ok: false, error: 'Not in a room.' };
    const entry = this.rooms.get(membership.roomId);
    if (!entry) return { ok: false, error: 'Room not found.' };

    const sender = entry.table.getPlayerById(membership.playerId);
    if (!sender) return { ok: false, error: 'You must be seated to throw table items.' };
    const target = entry.table.seats[targetSeatIndex];
    if (!target) return { ok: false, error: 'No player in that seat.' };
    if (target.seatIndex === sender.seatIndex) {
      return { ok: false, error: 'Pick another player to throw at.' };
    }

    const allowed = new Set(['tomato', 'champagne', 'ice', 'bomb', 'cash', 'crown']);
    const safeItem = allowed.has(item) ? item : 'tomato';

    this.io.to(membership.roomId).emit('table:throwable', {
      id: crypto.randomUUID(),
      fromSeatIndex: sender.seatIndex,
      toSeatIndex: target.seatIndex,
      senderId: sender.id,
      senderName: sender.name,
      targetName: target.name,
      item: safeItem,
      timestamp: Date.now(),
    });
    return { ok: true };
  }

  public sendEmote(socketId: string, emoji: string, label: string): void {
    const membership = this.socketToRoom.get(socketId);
    if (!membership) return;
    const entry = this.rooms.get(membership.roomId);
    if (!entry) return;
    const seated = entry.table.getPlayerById(membership.playerId);
    if (!seated) return;

    const cleanEmoji = (emoji || '😎').trim().slice(0, 8);
    const cleanLabel = (label || '').trim().slice(0, 26);

    this.io.to(membership.roomId).emit('table:emote', {
      id: crypto.randomUUID(),
      seatIndex: seated.seatIndex,
      playerId: seated.id,
      playerName: seated.name,
      emoji: cleanEmoji,
      label: cleanLabel,
      timestamp: Date.now(),
    });
  }

  public sendChat(socketId: string, text: string, isEmote = false): void {
    const membership = this.socketToRoom.get(socketId);
    if (!membership) return;
    const entry = this.rooms.get(membership.roomId);
    if (!entry) return;
    const info = entry.spectators.get(socketId);
    if (!info) return;

    const clean = text.trim().slice(0, 220);
    if (!clean) return;

    const msg: ChatMessage = {
      id: crypto.randomUUID(),
      senderId: membership.playerId,
      senderName: info.name,
      avatar: info.avatar,
      text: clean,
      timestamp: Date.now(),
      isEmote,
    };

    entry.chat.push(msg);
    if (entry.chat.length > 80) {
      entry.chat = entry.chat.slice(-80);
    }

    this.io.to(membership.roomId).emit('chat:message', msg);
  }

  private maybeScheduleBotTurn(roomId: string): void {
    const entry = this.rooms.get(roomId);
    if (!entry) return;

    if (entry.botTimer) {
      clearTimeout(entry.botTimer);
      entry.botTimer = null;
    }

    if (entry.table.isPaused) return;

    // Crazy Pineapple: auto-discard for any bot awaiting post-flop discard
    if (entry.table.phase === 'DISCARD') {
      const botNeedingDiscard = entry.table
        .getSeatedPlayers()
        .find((p) => p.isBot && p.needsDiscard && !p.folded && !p.eliminated);
      if (botNeedingDiscard) {
        entry.botTimer = setTimeout(() => {
          entry.botTimer = null;
          if (entry.table.phase !== 'DISCARD' || !botNeedingDiscard.needsDiscard) return;
          const cardId = chooseBotDiscardCard(
            botNeedingDiscard.holeCards,
            entry.table.communityCards
          );
          entry.table.handleDiscard(botNeedingDiscard.id, cardId);
        }, 700 + Math.floor(Math.random() * 650));
      }
      return;
    }

    const activeIdx = entry.table.activeSeatIndex;
    if (activeIdx < 0) return;

    const activePlayer = entry.table.seats[activeIdx];
    if (!activePlayer || !activePlayer.isBot) return;

    const delayMs = 850 + Math.floor(Math.random() * 950);
    entry.botTimer = setTimeout(() => {
      entry.botTimer = null;
      if (entry.table.activeSeatIndex !== activeIdx) return;
      const currentBot = entry.table.seats[activeIdx];
      if (!currentBot || !currentBot.isBot || currentBot.folded || currentBot.allIn || currentBot.eliminated) {
        return;
      }
      const decision = decideBotAction(entry.table, currentBot);
      const res = entry.table.handleAction(currentBot.id, decision.action, decision.amount);
      if (!res.ok) {
        // Guaranteed safe fallback so bots can never stall
        const toCall = Math.max(0, entry.table.currentBet - currentBot.currentBet);
        entry.table.handleAction(currentBot.id, toCall === 0 ? 'check' : 'fold');
      } else if (decision.action === 'all-in') {
        this.io.to(roomId).emit('table:emote', {
          id: crypto.randomUUID(),
          seatIndex: currentBot.seatIndex,
          playerId: currentBot.id,
          playerName: currentBot.name,
          emoji: '🔥',
          label: 'All-In!',
          timestamp: Date.now(),
        });
      } else if ((decision.action === 'raise' || decision.action === 'bet') && Math.random() < 0.22) {
        const botEmotes = [
          { emoji: '😎', label: 'Your move' },
          { emoji: '💰', label: 'Raise it up' },
          { emoji: '🃏', label: 'Poker face' },
        ];
        const pick = botEmotes[Math.floor(Math.random() * botEmotes.length)];
        this.io.to(roomId).emit('table:emote', {
          id: crypto.randomUUID(),
          seatIndex: currentBot.seatIndex,
          playerId: currentBot.id,
          playerName: currentBot.name,
          emoji: pick.emoji,
          label: pick.label,
          timestamp: Date.now(),
        });
      }
    }, delayMs);
  }

  private broadcastRoomState(roomId: string): void {
    const entry = this.rooms.get(roomId);
    if (!entry) return;

    for (const [socketId, info] of entry.spectators.entries()) {
      const socket = this.io.sockets.sockets.get(socketId);
      if (socket) {
        socket.emit(
          'table:state',
          entry.table.getStateForPlayer(info.playerId, entry.hostPlayerId)
        );
      }
    }
  }

  private broadcastRoomList(): void {
    this.io.emit('rooms:list', this.listRooms());
  }
}
