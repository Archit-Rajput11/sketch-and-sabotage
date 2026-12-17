import crypto from 'node:crypto';
import { Server, Socket } from 'socket.io';
import {
  BOT_DRAWABLE_WORDS,
  BOT_DRAWINGS,
  BotController,
  BotStrokeTemplate,
  createBotPlayer,
  pickRandomHumanAvatar,
} from './botController';
import {
  EquippedLoadout,
  PlayerMatchProgression,
  REWARD_CATALOG,
  SignableSaveInput,
  SaveKeyPayload,
  calculateMatchXp,
  getAvatarEmojiFromEquipped,
  getLevelFromXp,
  sanitizeEquippedLoadout,
  signSaveKey,
  verifySaveKey,
} from './progression';
import {
  BrushSizeKey,
  BrushStyle,
  CATEGORY_VOTE_DURATION_MS,
  CanvasAction,
  ChatMessage,
  DEFAULT_ROOM_SETTINGS,
  DRAWING_DURATION_MS,
  DifficultyKey,
  FillAction,
  FillPayload,
  GamePhase,
  MAX_PLAYERS_PER_ROOM,
  MIN_PLAYERS_TO_START,
  MaxPlayersOption,
  NormalizedPoint,
  Player,
  PublicPlayer,
  PublicRoomState,
  ROUND_END_DURATION_MS,
  RoomSettings,
  RoundEndSummary,
  StrokeAction,
  StrokeBatchPayload,
  TotalRoundsOption,
  VoteCategoryChoice,
  WORD_SELECT_DURATION_MS,
  WordCategory,
  WordOption,
} from './types';
import {
  VOTE_CATEGORY_CHOICES,
  buildMaskedWord,
  getWordBasePoints,
  levenshteinDistance,
  pickFilteredWordOptions,
  revealOneHintIndex,
} from './words';

interface Room {
  roomCode: string;
  isPrivate: boolean;
  roomSettings: RoomSettings;
  phase: GamePhase;
  phaseEndsAt: number | null;
  roundStartedAt: number;
  players: Player[];
  currentRound: number;
  drawerIndex: number;
  turnsPlayed: number;
  drawerId: string | null;
  matchCategory: VoteCategoryChoice | null;
  currentCategory: WordCategory | null;
  categoryVotes: Record<string, VoteCategoryChoice>;
  secretWord: string;
  secretWordPoints: number;
  drawerBaseAwarded: boolean;
  pendingWordOptions: WordOption[];
  usedWords: Set<string>;
  revealedIndices: Set<number>;
  hint30Sent: boolean;
  hint15Sent: boolean;
  actions: CanvasAction[];
  roundEndSummary: RoundEndSummary | null;
  gameOverProgression: Record<string, PlayerMatchProgression> | null;
  messages: ChatMessage[];
  tickTimer: NodeJS.Timeout | null;
}

const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const DISCONNECT_GRACE_LOBBY_MS = 20_000;
const DISCONNECT_GRACE_ACTIVE_MS = 45_000;
const BRUSH_SIZE_MAP: Record<BrushSizeKey, number> = {
  S: 0.009,
  M: 0.02,
  L: 0.04,
  XL: 0.078,
};

function clamp01(val: number): number {
  if (!Number.isFinite(val)) return 0.5;
  if (val < 0) return 0;
  if (val > 1) return 1;
  return val;
}

function sanitizePoints(points: NormalizedPoint[]): NormalizedPoint[] {
  if (!Array.isArray(points)) return [];
  return points.slice(0, 500).map((pt) => ({
    x: clamp01(Number(pt?.x)),
    y: clamp01(Number(pt?.y)),
  }));
}

function sanitizePlayerName(raw: string): string {
  const cleaned = String(raw ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 18);
  return cleaned.length > 0
    ? cleaned
    : `Player${Math.floor(10 + Math.random() * 90)}`;
}

function deduplicatePlayerName(
  room: Room,
  baseName: string,
  excludePlayerId?: string
): string {
  const taken = new Set(
    room.players
      .filter((p) => p.id !== excludePlayerId)
      .map((p) => p.name.trim().toLowerCase())
  );
  if (!taken.has(baseName.toLowerCase())) {
    return baseName;
  }
  const trimmedBase = baseName.slice(0, 14).trim();
  for (let n = 2; n <= 99; n++) {
    const candidate = `${trimmedBase} #${n}`;
    if (!taken.has(candidate.toLowerCase())) {
      return candidate;
    }
  }
  return `${trimmedBase}#${Math.floor(100 + Math.random() * 900)}`;
}

export class GameManager {
  private io: Server;
  private rooms = new Map<string, Room>();
  private socketToSession = new Map<
    string,
    { roomCode: string; playerId: string }
  >();
  private disconnectTimers = new Map<string, NodeJS.Timeout>();
  private botController: BotController;

  constructor(io: Server) {
    this.io = io;
    this.botController = new BotController({
      getRoomSnapshot: (roomCode) => {
        const room = this.rooms.get(roomCode);
        if (!room) return null;
        return {
          isPrivate: room.isPrivate,
          phase: room.phase,
          drawerId: room.drawerId,
          currentCategory: room.currentCategory,
          secretWord: room.secretWord,
          players: room.players,
        };
      },
      onBotBackfillTrigger: (roomCode) => this.handleBotBackfill(roomCode),
      onBotSelectWord: (roomCode, botId) =>
        this.handleBotSelectWord(roomCode, botId),
      onBotVoteCategory: (roomCode, botId, category) =>
        this.handleBotVoteCategory(roomCode, botId, category),
      onBotStrokeBatch: (
        roomCode,
        botId,
        strokeId,
        template,
        points,
        isStart,
        isEnd
      ) =>
        this.handleBotStrokeBatch(
          roomCode,
          botId,
          strokeId,
          template,
          points,
          isStart,
          isEnd
        ),
      onBotGuess: (roomCode, botId, guessText) =>
        this.handleBotGuess(roomCode, botId, guessText),
    });
  }

  public getActiveRoomCount(): number {
    return this.rooms.size;
  }

  private signPlayerSaveKey(player: Player): {
    saveKey: string;
    profile: SaveKeyPayload;
  } {
    return signSaveKey({
      xp: player.xp,
      level: player.level,
      wordsGuessed: player.wordsGuessedTotal,
      drawingsGuessed: player.drawingsGuessedTotal,
      matchesPlayed: player.matchesPlayedTotal,
      equipped: player.equipped,
    });
  }

  private generateRoomCode(): string {
    for (let attempt = 0; attempt < 50; attempt++) {
      let code = '';
      for (let i = 0; i < 5; i++) {
        code +=
          ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)];
      }
      if (!this.rooms.has(code)) return code;
    }
    return crypto.randomBytes(3).toString('hex').toUpperCase().slice(0, 5);
  }

  private createRoomInstance(isPrivate: boolean): Room {
    const roomCode = this.generateRoomCode();
    const room: Room = {
      roomCode,
      isPrivate,
      roomSettings: {
        maxPlayers: DEFAULT_ROOM_SETTINGS.maxPlayers,
        totalRounds: DEFAULT_ROOM_SETTINGS.totalRounds,
        allowedDifficulties: [...DEFAULT_ROOM_SETTINGS.allowedDifficulties],
      },
      phase: 'LOBBY',
      phaseEndsAt: null,
      roundStartedAt: 0,
      players: [],
      currentRound: 0,
      drawerIndex: -1,
      turnsPlayed: 0,
      drawerId: null,
      matchCategory: null,
      currentCategory: null,
      categoryVotes: {},
      secretWord: '',
      secretWordPoints: 100,
      drawerBaseAwarded: false,
      pendingWordOptions: [],
      usedWords: new Set<string>(),
      revealedIndices: new Set<number>(),
      hint30Sent: false,
      hint15Sent: false,
      actions: [],
      roundEndSummary: null,
      gameOverProgression: null,
      messages: [],
      tickTimer: null,
    };
    this.rooms.set(roomCode, room);
    return room;
  }

  private serializePublicPlayer(p: Player): PublicPlayer {
    return {
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      isBot: p.isBot,
      score: p.score,
      roundPoints: p.roundPoints,
      hasGuessed: p.hasGuessed,
      isHost: p.isHost,
      connected: p.connected,
      xp: p.xp,
      level: p.level,
      equipped: p.equipped,
    };
  }

  private serializeRoomState(room: Room): PublicRoomState {
    const now = Date.now();
    const maskedWord =
      room.phase === 'DRAWING' && room.secretWord
        ? buildMaskedWord(room.secretWord, room.revealedIndices)
        : '';

    let remainingAfterCurrent = 0;
    if (
      room.currentRound > 0 &&
      room.phase !== 'LOBBY' &&
      room.phase !== 'CATEGORY_VOTE' &&
      room.phase !== 'GAME_OVER'
    ) {
      const connectedAfterInRound =
        room.drawerIndex > 0
          ? room.players
              .slice(0, room.drawerIndex)
              .filter((p) => p.connected).length
          : 0;
      const connectedTotal = room.players.filter((p) => p.connected).length;
      const futureRounds = Math.max(
        0,
        room.roomSettings.totalRounds - room.currentRound
      );
      remainingAfterCurrent =
        connectedAfterInRound + futureRounds * connectedTotal;
    }
    const turnNumber =
      room.phase === 'LOBBY' || room.phase === 'CATEGORY_VOTE'
        ? 0
        : room.turnsPlayed;
    const totalTurns =
      turnNumber > 0 ? room.turnsPlayed + remainingAfterCurrent : 0;

    return {
      roomCode: room.roomCode,
      isPrivate: room.isPrivate,
      roomSettings: {
        ...room.roomSettings,
        allowedDifficulties: [...room.roomSettings.allowedDifficulties],
      },
      phase: room.phase,
      phaseEndsAt: room.phaseEndsAt,
      serverNow: now,
      players: room.players.map((p) => this.serializePublicPlayer(p)),
      drawerId: room.drawerId,
      matchCategory: room.matchCategory,
      currentCategory: room.currentCategory,
      categoryVotes: { ...room.categoryVotes },
      turnNumber,
      totalTurns,
      maskedWord,
      wordLength: room.secretWord ? room.secretWord.replace(/ /g, '').length : 0,
      roundEndSummary: room.roundEndSummary,
      gameOverProgression: room.gameOverProgression,
    };
  }

  private broadcastState(room: Room): void {
    this.io.to(room.roomCode).emit('room:state', this.serializeRoomState(room));
  }

  private emitSystemMessage(
    room: Room,
    text: string,
    type: ChatMessage['type'] = 'system',
    extra?: {
      senderId?: string;
      senderName?: string;
      senderLevel?: number;
      senderEquipped?: EquippedLoadout;
    }
  ): void {
    const msg: ChatMessage = {
      id: crypto.randomUUID(),
      type,
      senderId: extra?.senderId,
      senderName: extra?.senderName,
      senderLevel: extra?.senderLevel,
      senderEquipped: extra?.senderEquipped,
      text,
      timestamp: Date.now(),
    };
    room.messages.push(msg);
    if (room.messages.length > 100) {
      room.messages.shift();
    }
    this.io.to(room.roomCode).emit('chat:message', msg);
  }

  private emitPrivateNotice(
    socketId: string,
    text: string,
    type: ChatMessage['type'] = 'close'
  ): void {
    if (!socketId) return;
    const msg: ChatMessage = {
      id: crypto.randomUUID(),
      type,
      text,
      timestamp: Date.now(),
    };
    this.io.to(socketId).emit('chat:message', msg);
  }

  private ensureRoomLoop(room: Room): void {
    if (room.tickTimer) return;
    room.tickTimer = setInterval(() => {
      this.tickRoom(room);
    }, 400);
  }

  private stopRoomLoop(room: Room): void {
    if (room.tickTimer) {
      clearInterval(room.tickTimer);
      room.tickTimer = null;
    }
  }

  private clearDisconnectTimer(playerId: string): void {
    const existing = this.disconnectTimers.get(playerId);
    if (existing) {
      clearTimeout(existing);
      this.disconnectTimers.delete(playerId);
    }
  }

  private leavePreviousSession(socket: Socket): void {
    const prev = this.socketToSession.get(socket.id);
    if (!prev) return;
    socket.leave(prev.roomCode);
    this.socketToSession.delete(socket.id);
    const room = this.rooms.get(prev.roomCode);
    if (room) {
      this.removePlayerPermanently(room, prev.playerId);
    }
  }

  private attachPlayerToRoom(
    socket: Socket,
    room: Room,
    playerName: string,
    providedPlayerId?: string,
    profileData?: {
      saveKey?: string;
      xp?: number;
      equipped?: Partial<EquippedLoadout> | null;
    }
  ): Player {
    const cleanName = sanitizePlayerName(playerName);
    const existing = providedPlayerId
      ? room.players.find((p) => p.id === providedPlayerId)
      : undefined;
    const uniqueName = deduplicatePlayerName(room, cleanName, existing?.id);

    if (existing) {
      this.clearDisconnectTimer(existing.id);
      if (existing.socketId && existing.socketId !== socket.id) {
        this.socketToSession.delete(existing.socketId);
      }
      existing.socketId = socket.id;
      existing.name = uniqueName;
      existing.connected = true;
      existing.disconnectedAt = null;

      socket.join(room.roomCode);
      this.socketToSession.set(socket.id, {
        roomCode: room.roomCode,
        playerId: existing.id,
      });
      return existing;
    }

    const playerId = providedPlayerId || crypto.randomUUID();
    const hasHumanHost = room.players.some((p) => !p.isBot && p.isHost);
    const isHost = !hasHumanHost;

    const verified = profileData?.saveKey
      ? verifySaveKey(profileData.saveKey)
      : null;

    let safeXp = 0;
    let level = 1;
    let equipped: EquippedLoadout;
    let wordsGuessedTotal = 0;
    let drawingsGuessedTotal = 0;
    let matchesPlayedTotal = 0;

    if (verified && verified.valid) {
      safeXp = verified.profile.xp;
      level = verified.profile.level;
      equipped = verified.profile.equipped;
      wordsGuessedTotal = verified.profile.wordsGuessed;
      drawingsGuessedTotal = verified.profile.drawingsGuessed;
      matchesPlayedTotal = verified.profile.matchesPlayed;
    } else {
      safeXp = Math.max(
        0,
        Math.min(5_000_000, Math.floor(Number(profileData?.xp) || 0))
      );
      level = getLevelFromXp(safeXp);
      equipped = sanitizeEquippedLoadout(level, profileData?.equipped);
    }

    const avatar = getAvatarEmojiFromEquipped(
      equipped,
      pickRandomHumanAvatar()
    );
    const player: Player = {
      id: playerId,
      socketId: socket.id,
      name: uniqueName,
      avatar,
      isBot: false,
      score: 0,
      roundPoints: 0,
      hasGuessed: false,
      isHost,
      connected: true,
      disconnectedAt: null,
      xp: safeXp,
      level,
      equipped,
      wordsGuessedCount: 0,
      drawingsGuessedCount: 0,
      wordsGuessedTotal,
      drawingsGuessedTotal,
      matchesPlayedTotal,
    };

    room.players.push(player);
    socket.join(room.roomCode);
    this.socketToSession.set(socket.id, {
      roomCode: room.roomCode,
      playerId: player.id,
    });

    return player;
  }

  /**
   * Removes a player at array index `idx` while keeping `room.drawerIndex` aligned
   * so bottom-to-top rotation never skips or repeats a player when indices shift.
   */
  private removePlayerAtIndex(room: Room, idx: number): Player | null {
    if (idx < 0 || idx >= room.players.length) return null;
    const [removed] = room.players.splice(idx, 1);
    if (idx < room.drawerIndex) {
      room.drawerIndex -= 1;
    }
    return removed ?? null;
  }

  private syncPlayerAfterJoin(socket: Socket, room: Room, player: Player): void {
    socket.emit('room:joined', {
      roomCode: room.roomCode,
      playerId: player.id,
      state: this.serializeRoomState(room),
    });

    const signed = this.signPlayerSaveKey(player);
    socket.emit('profile:saveKey', signed);

    socket.emit('canvas:sync', {
      actions: room.actions,
    });

    socket.emit('chat:history', {
      messages: room.messages.slice(-50),
    });

    if (room.drawerId === player.id) {
      if (room.phase === 'WORD_SELECT' && room.pendingWordOptions.length > 0) {
        socket.emit('drawer:wordOptions', {
          category: room.matchCategory ?? 'Random Mix',
          options: room.pendingWordOptions,
        });
      } else if (room.phase === 'DRAWING' && room.secretWord) {
        socket.emit('drawer:secretWord', {
          secretWord: room.secretWord,
        });
      }
    }
  }

  private maybeSchedulePublicBackfill(room: Room): void {
    if (room.isPrivate) return;
    const hasHumans = room.players.some((p) => !p.isBot && p.connected);
    if (!hasHumans) return;
    if (room.players.length < 3) {
      this.botController.scheduleBackfill(room.roomCode, 4000);
    }
  }

  private handleBotBackfill(roomCode: string): void {
    const room = this.rooms.get(roomCode);
    if (!room || room.isPrivate || room.phase === 'GAME_OVER') return;

    const hasHuman = room.players.some((p) => !p.isBot && p.connected);
    if (!hasHuman || room.players.length >= 3) return;

    const desiredAdd = room.players.length === 1 ? 3 : 2;
    const roomSpace = MAX_PLAYERS_PER_ROOM - room.players.length;
    const countToAdd = Math.min(desiredAdd, roomSpace);
    if (countToAdd <= 0) return;

    const existingNames = new Set(room.players.map((p) => p.name));
    const addedBots: Player[] = [];

    for (let i = 0; i < countToAdd; i++) {
      const bot = createBotPlayer(existingNames);
      existingNames.add(bot.name);
      room.players.push(bot);
      addedBots.push(bot);
    }

    this.broadcastState(room);
    for (const bot of addedBots) {
      this.emitSystemMessage(room, `${bot.avatar} ${bot.name} joined`);
    }
  }

  private maybeRemoveOneBot(room: Room, reasonText: string): boolean {
    if (room.isPrivate) return false;
    const humans = room.players.filter((p) => !p.isBot && p.connected);
    const bots = room.players.filter((p) => p.isBot);
    if (bots.length === 0) return false;

    const shouldRemove =
      humans.length >= 3 || (humans.length >= 2 && room.players.length > 3);
    if (!shouldRemove) return false;

    // Prefer removing a bot that is not the next immediate drawer (drawerIndex - 1)
    const nextDrawerIdx =
      room.drawerIndex > 0 ? room.drawerIndex - 1 : room.players.length - 1;
    const nextTurnPlayerId = room.players[nextDrawerIdx]?.id ?? null;
    const targetBot =
      bots.find((b) => b.id !== room.drawerId && b.id !== nextTurnPlayerId) ??
      bots.find((b) => b.id !== nextTurnPlayerId) ??
      bots[bots.length - 1];

    const targetIdx = room.players.findIndex((p) => p.id === targetBot.id);
    if (targetIdx !== -1) {
      this.removePlayerAtIndex(room, targetIdx);
    }

    this.emitSystemMessage(room, `${targetBot.name} ${reasonText}`);
    return true;
  }

  public handleQuickPlay(
    socket: Socket,
    payload: {
      playerName: string;
      playerId?: string;
      saveKey?: string;
      xp?: number;
      equipped?: Partial<EquippedLoadout> | null;
    }
  ): void {
    this.leavePreviousSession(socket);

    let targetRoom: Room | undefined;
    if (payload.playerId) {
      for (const room of this.rooms.values()) {
        if (
          !room.isPrivate &&
          room.players.some((p) => p.id === payload.playerId)
        ) {
          targetRoom = room;
          break;
        }
      }
    }

    if (!targetRoom) {
      for (const room of this.rooms.values()) {
        const humanCount = room.players.filter((p) => !p.isBot).length;
        if (
          !room.isPrivate &&
          room.phase !== 'GAME_OVER' &&
          (room.players.length < MAX_PLAYERS_PER_ROOM ||
            (humanCount < MAX_PLAYERS_PER_ROOM &&
              room.players.some((p) => p.isBot)))
        ) {
          targetRoom = room;
          break;
        }
      }
    }

    if (!targetRoom) {
      targetRoom = this.createRoomInstance(false);
    } else if (
      targetRoom.players.length >= MAX_PLAYERS_PER_ROOM &&
      targetRoom.players.some((p) => p.isBot)
    ) {
      // Make space immediately only if at 8/8 capacity due to bots
      const botIdx = targetRoom.players.findIndex((p) => p.isBot);
      if (botIdx !== -1) {
        this.removePlayerAtIndex(targetRoom, botIdx);
      }
    }

    const isReconnecting = Boolean(
      payload.playerId &&
        targetRoom.players.some((p) => p.id === payload.playerId)
    );
    const player = this.attachPlayerToRoom(
      socket,
      targetRoom,
      payload.playerName,
      payload.playerId,
      { saveKey: payload.saveKey, xp: payload.xp, equipped: payload.equipped }
    );

    // If in lobby and a human joined, trim excess bot immediately if 3+ humans
    if (targetRoom.phase === 'LOBBY') {
      this.maybeRemoveOneBot(targetRoom, 'stepped out for human players.');
    }

    this.syncPlayerAfterJoin(socket, targetRoom, player);
    this.broadcastState(targetRoom);

    if (!isReconnecting) {
      this.emitSystemMessage(targetRoom, `${player.avatar} ${player.name} joined`);
      this.maybeSchedulePublicBackfill(targetRoom);
    } else {
      this.emitSystemMessage(targetRoom, `↻ ${player.name}`);
    }
  }

  public handleCreateRoom(
    socket: Socket,
    payload: {
      playerName: string;
      playerId?: string;
      isPrivate?: boolean;
      saveKey?: string;
      xp?: number;
      equipped?: Partial<EquippedLoadout> | null;
    }
  ): void {
    this.leavePreviousSession(socket);

    const room = this.createRoomInstance(payload.isPrivate !== false);
    const player = this.attachPlayerToRoom(
      socket,
      room,
      payload.playerName,
      payload.playerId,
      { saveKey: payload.saveKey, xp: payload.xp, equipped: payload.equipped }
    );

    this.syncPlayerAfterJoin(socket, room, player);
    this.broadcastState(room);
    this.emitSystemMessage(room, `${player.avatar} ${player.name} joined`);

    if (!room.isPrivate) {
      this.maybeSchedulePublicBackfill(room);
    }
  }

  public handleJoinRoom(
    socket: Socket,
    payload: {
      roomCode: string;
      playerName: string;
      playerId?: string;
      saveKey?: string;
      xp?: number;
      equipped?: Partial<EquippedLoadout> | null;
    }
  ): void {
    const code = String(payload.roomCode ?? '')
      .trim()
      .toUpperCase();
    const room = this.rooms.get(code);

    if (!room) {
      socket.emit('room:error', {
        message: `Room "${code}" not found. Check the code or start a new room.`,
      });
      return;
    }

    const existingPlayer = payload.playerId
      ? room.players.find((p) => p.id === payload.playerId)
      : undefined;

    if (!existingPlayer && room.players.length >= room.roomSettings.maxPlayers) {
      if (!room.isPrivate && room.players.some((p) => p.isBot)) {
        const botIdx = room.players.findIndex((p) => p.isBot);
        if (botIdx !== -1) {
          this.removePlayerAtIndex(room, botIdx);
        }
      } else {
        socket.emit('room:error', {
          message: `Room ${code} is full (${room.roomSettings.maxPlayers}/${room.roomSettings.maxPlayers} players).`,
        });
        return;
      }
    }

    const currentSession = this.socketToSession.get(socket.id);
    if (currentSession && currentSession.roomCode !== code) {
      this.leavePreviousSession(socket);
    }

    const player = this.attachPlayerToRoom(
      socket,
      room,
      payload.playerName,
      payload.playerId,
      { saveKey: payload.saveKey, xp: payload.xp, equipped: payload.equipped }
    );

    if (room.phase === 'LOBBY') {
      this.maybeRemoveOneBot(room, 'stepped out for human players.');
    }

    this.syncPlayerAfterJoin(socket, room, player);
    this.broadcastState(room);

    if (existingPlayer) {
      this.emitSystemMessage(room, `↻ ${player.name}`);
    } else {
      this.emitSystemMessage(room, `${player.avatar} ${player.name} joined`);
      this.maybeSchedulePublicBackfill(room);
    }
  }

  public handleUpdateEquipped(
    socket: Socket,
    payload: {
      equipped?: Partial<EquippedLoadout> | null;
      saveKey?: string;
      xp?: number;
      wordsGuessed?: number;
      drawingsGuessed?: number;
      matchesPlayed?: number;
    }
  ): void {
    const session = this.socketToSession.get(socket.id);
    if (session) {
      const room = this.rooms.get(session.roomCode);
      const player = room?.players.find((p) => p.id === session.playerId);
      if (room && player) {
        player.equipped = sanitizeEquippedLoadout(player.level, payload.equipped);
        player.avatar = getAvatarEmojiFromEquipped(player.equipped, player.avatar);
        this.broadcastState(room);
        socket.emit('profile:saveKey', this.signPlayerSaveKey(player));
        return;
      }
    }

    const verified = payload.saveKey ? verifySaveKey(payload.saveKey) : null;
    const baseProfile: SignableSaveInput =
      verified && verified.valid
        ? { ...verified.profile, equipped: payload.equipped ?? undefined }
        : {
            xp: 0,
            wordsGuessed: 0,
            drawingsGuessed: 0,
            matchesPlayed: 0,
            equipped: payload.equipped ?? undefined,
          };

    const signed = signSaveKey(baseProfile);
    socket.emit('profile:saveKey', signed);
  }

  public handleExportKey(
    socket: Socket,
    payload?: {
      saveKey?: string;
      equipped?: Partial<EquippedLoadout> | null;
    }
  ): void {
    const session = this.socketToSession.get(socket.id);
    if (session) {
      const room = this.rooms.get(session.roomCode);
      const player = room?.players.find((p) => p.id === session.playerId);
      if (player) {
        const signed = this.signPlayerSaveKey(player);
        socket.emit('profile:saveKey', signed);
        socket.emit('profile:exportKeyResult', { ok: true, ...signed });
        return;
      }
    }

    const verified = payload?.saveKey ? verifySaveKey(payload.saveKey) : null;
    const signed =
      verified && verified.valid
        ? { saveKey: verified.saveKey, profile: verified.profile }
        : signSaveKey({ xp: 0, equipped: payload?.equipped ?? undefined });
    socket.emit('profile:saveKey', signed);
    socket.emit('profile:exportKeyResult', { ok: true, ...signed });
  }

  public handleImportKey(
    socket: Socket,
    payload: { key?: string }
  ): void {
    const result = verifySaveKey(payload?.key ?? '');
    if (!result.valid) {
      socket.emit('profile:importResult', {
        ok: false,
        error: result.error,
      });
      return;
    }

    const { saveKey, profile } = result;
    const session = this.socketToSession.get(socket.id);
    if (session) {
      const room = this.rooms.get(session.roomCode);
      const player = room?.players.find((p) => p.id === session.playerId);
      if (room && player) {
        player.xp = profile.xp;
        player.level = profile.level;
        player.equipped = profile.equipped;
        player.avatar = getAvatarEmojiFromEquipped(player.equipped, player.avatar);
        player.wordsGuessedTotal = profile.wordsGuessed;
        player.drawingsGuessedTotal = profile.drawingsGuessed;
        player.matchesPlayedTotal = profile.matchesPlayed;
        this.broadcastState(room);
      }
    }

    socket.emit('profile:saveKey', { saveKey, profile });
    socket.emit('profile:importResult', {
      ok: true,
      saveKey,
      profile,
    });
  }

  public handleStartGame(socket: Socket): void {
    const session = this.socketToSession.get(socket.id);
    if (!session) return;
    const room = this.rooms.get(session.roomCode);
    if (!room) return;

    const player = room.players.find((p) => p.id === session.playerId);
    if (!player || !player.isHost) {
      socket.emit('room:error', {
        message: 'Only the host can start the game.',
      });
      return;
    }

    if (room.phase !== 'LOBBY' && room.phase !== 'GAME_OVER') return;

    const connected = room.players.filter((p) => p.connected);
    if (connected.length < MIN_PLAYERS_TO_START) {
      socket.emit('room:error', {
        message: `Need at least ${MIN_PLAYERS_TO_START} players to start.`,
      });
      return;
    }

    this.startMatch(room);
  }

  public handlePlayAgain(socket: Socket): void {
    const session = this.socketToSession.get(socket.id);
    if (!session) return;
    const room = this.rooms.get(session.roomCode);
    if (!room || room.phase !== 'GAME_OVER') return;

    const player = room.players.find((p) => p.id === session.playerId);
    if (!player || !player.isHost) {
      socket.emit('room:error', {
        message: 'Only the host can restart the match.',
      });
      return;
    }

    const connected = room.players.filter((p) => p.connected);
    if (connected.length < MIN_PLAYERS_TO_START) {
      room.phase = 'LOBBY';
      room.phaseEndsAt = null;
      room.drawerId = null;
      room.roundEndSummary = null;
      this.stopRoomLoop(room);
      this.broadcastState(room);
      this.emitSystemMessage(
        room,
        'Returned to lobby — waiting for at least 2 players.'
      );
      this.maybeSchedulePublicBackfill(room);
      return;
    }

    this.startMatch(room);
  }

  public handleUpdateSettings(
    socket: Socket,
    payload: Partial<RoomSettings>
  ): void {
    const session = this.socketToSession.get(socket.id);
    if (!session) return;
    const room = this.rooms.get(session.roomCode);
    if (!room || room.phase !== 'LOBBY') return;

    const player = room.players.find((p) => p.id === session.playerId);
    if (!player || !player.isHost) {
      socket.emit('room:error', {
        message: 'Only the host can change room settings.',
      });
      return;
    }

    const validMaxPlayers: MaxPlayersOption[] = [4, 6, 8, 10, 12];
    const validRounds: TotalRoundsOption[] = [2, 3, 5, 7];
    const validDiffs: DifficultyKey[] = ['easy', 'medium', 'hard'];

    if (
      payload.maxPlayers !== undefined &&
      validMaxPlayers.includes(payload.maxPlayers as MaxPlayersOption)
    ) {
      room.roomSettings.maxPlayers = payload.maxPlayers as MaxPlayersOption;
    }

    if (
      payload.totalRounds !== undefined &&
      validRounds.includes(payload.totalRounds as TotalRoundsOption)
    ) {
      room.roomSettings.totalRounds = payload.totalRounds as TotalRoundsOption;
    }

    if (Array.isArray(payload.allowedDifficulties)) {
      const requested = new Set(
        payload.allowedDifficulties
          .map((d) => String(d).trim().toLowerCase())
          .filter((d): d is DifficultyKey =>
            validDiffs.includes(d as DifficultyKey)
          )
      );
      const cleaned = validDiffs.filter((d) => requested.has(d));
      if (cleaned.length > 0) {
        room.roomSettings.allowedDifficulties = cleaned;
      }
    }

    this.broadcastState(room);
  }

  public handleVoteCategory(
    socket: Socket,
    payload: { category: VoteCategoryChoice }
  ): void {
    const session = this.socketToSession.get(socket.id);
    if (!session) return;
    const room = this.rooms.get(session.roomCode);
    if (!room || room.phase !== 'CATEGORY_VOTE') return;

    this.processCategoryVote(room, session.playerId, payload.category);
  }

  private handleBotVoteCategory(
    roomCode: string,
    botId: string,
    category: VoteCategoryChoice
  ): void {
    const room = this.rooms.get(roomCode);
    if (!room || room.phase !== 'CATEGORY_VOTE') return;
    this.processCategoryVote(room, botId, category);
  }

  private processCategoryVote(
    room: Room,
    playerId: string,
    category: VoteCategoryChoice
  ): void {
    if (room.phase !== 'CATEGORY_VOTE') return;
    if (!VOTE_CATEGORY_CHOICES.includes(category)) return;
    const player = room.players.find((p) => p.id === playerId && p.connected);
    if (!player) return;

    room.categoryVotes[playerId] = category;
    this.broadcastState(room);

    const connectedPlayers = room.players.filter((p) => p.connected);
    if (
      connectedPlayers.length > 0 &&
      connectedPlayers.every((p) => Boolean(room.categoryVotes[p.id]))
    ) {
      this.resolveCategoryVoteAndStartMatch(room);
    }
  }

  private resolveCategoryVoteAndStartMatch(room: Room): void {
    if (room.phase !== 'CATEGORY_VOTE') return;
    this.botController.stopRoundActions(room.roomCode);

    const counts = new Map<VoteCategoryChoice, number>();
    for (const choice of VOTE_CATEGORY_CHOICES) {
      counts.set(choice, 0);
    }

    const activePlayerIds = new Set(room.players.map((p) => p.id));
    for (const [pid, choice] of Object.entries(room.categoryVotes)) {
      if (activePlayerIds.has(pid) && counts.has(choice)) {
        counts.set(choice, (counts.get(choice) ?? 0) + 1);
      }
    }

    let maxVotes = -1;
    let winners: VoteCategoryChoice[] = [];
    for (const [choice, count] of counts.entries()) {
      if (count > maxVotes) {
        maxVotes = count;
        winners = [choice];
      } else if (count === maxVotes) {
        winners.push(choice);
      }
    }

    const chosenCategory =
      winners[Math.floor(Math.random() * winners.length)] ?? 'Random Mix';
    room.matchCategory = chosenCategory;
    room.currentCategory =
      chosenCategory === 'Random Mix' ? null : chosenCategory;

    room.currentRound = 1;
    room.drawerIndex = room.players.length - 1;
    room.turnsPlayed = 0;

    this.emitSystemMessage(room, `🎯 ${chosenCategory}`);
    this.startTurnAtDrawerIndex(room);
  }

  private startMatch(room: Room): void {
    this.botController.clearBackfill(room.roomCode);
    this.botController.stopRoundActions(room.roomCode);

    for (const p of room.players) {
      p.score = 0;
      p.roundPoints = 0;
      p.hasGuessed = false;
      p.wordsGuessedCount = 0;
      p.drawingsGuessedCount = 0;
    }

    room.currentRound = 0;
    room.drawerIndex = -1;
    room.turnsPlayed = 0;
    room.drawerId = null;
    room.matchCategory = null;
    room.currentCategory = null;
    room.categoryVotes = {};
    room.usedWords.clear();
    room.messages = [];
    room.roundEndSummary = null;
    room.gameOverProgression = null;

    room.phase = 'CATEGORY_VOTE';
    room.phaseEndsAt = Date.now() + CATEGORY_VOTE_DURATION_MS;

    this.ensureRoomLoop(room);
    this.broadcastState(room);

    const botIds = room.players.filter((p) => p.isBot).map((p) => p.id);
    if (botIds.length > 0) {
      this.botController.startBotCategoryVote(room.roomCode, botIds);
    }
  }

  private advanceToNextTurn(room: Room): void {
    room.drawerIndex -= 1;
    this.startTurnAtDrawerIndex(room);
  }

  private startTurnAtDrawerIndex(room: Room): void {
    while (true) {
      while (room.drawerIndex >= 0) {
        const candidate = room.players[room.drawerIndex];
        if (candidate && candidate.connected) {
          this.beginWordSelect(room, candidate);
          return;
        }
        room.drawerIndex -= 1;
      }

      if (room.currentRound >= room.roomSettings.totalRounds) {
        this.beginGameOver(room);
        return;
      }

      if (!room.players.some((p) => p.connected)) {
        this.beginGameOver(room);
        return;
      }

      room.currentRound += 1;
      room.drawerIndex = room.players.length - 1;
    }
  }

  private beginWordSelect(room: Room, drawer: Player): void {
    const now = Date.now();
    this.botController.stopRoundActions(room.roomCode);

    const matchCat: VoteCategoryChoice = room.matchCategory ?? 'Random Mix';
    room.currentCategory = matchCat === 'Random Mix' ? null : matchCat;

    room.phase = 'WORD_SELECT';
    room.phaseEndsAt = now + WORD_SELECT_DURATION_MS;
    room.turnsPlayed += 1;
    room.drawerId = drawer.id;
    room.secretWord = '';
    room.secretWordPoints = 100;
    room.drawerBaseAwarded = false;
    const enabledDifficulties: DifficultyKey[] = room.isPrivate
      ? room.roomSettings.allowedDifficulties
      : ['easy', 'medium', 'hard'];
    room.pendingWordOptions = pickFilteredWordOptions(
      matchCat,
      enabledDifficulties,
      room.usedWords,
      drawer.isBot ? BOT_DRAWABLE_WORDS : undefined
    );
    room.revealedIndices.clear();
    room.hint30Sent = false;
    room.hint15Sent = false;
    room.actions = [];
    room.roundEndSummary = null;

    for (const p of room.players) {
      p.hasGuessed = false;
      p.roundPoints = 0;
    }

    this.io.to(room.roomCode).emit('canvas:sync', {
      actions: [],
    });

    this.broadcastState(room);
    this.emitSystemMessage(room, `🎨 ${drawer.name} picking...`);

    if (drawer.isBot) {
      this.botController.startBotWordSelect(room.roomCode, drawer.id);
    } else if (drawer.socketId) {
      this.io.to(drawer.socketId).emit('drawer:wordOptions', {
        category: matchCat,
        options: room.pendingWordOptions,
      });
    }
  }

  private handleBotSelectWord(roomCode: string, botId: string): void {
    const room = this.rooms.get(roomCode);
    if (!room || room.phase !== 'WORD_SELECT' || room.drawerId !== botId) {
      return;
    }
    const drawableOpt =
      room.pendingWordOptions.find(
        (o) => o.word.toLowerCase() in BOT_DRAWINGS
      ) ?? room.pendingWordOptions[0];
    if (drawableOpt) {
      this.beginDrawing(room, drawableOpt);
    }
  }

  public handleSelectWord(socket: Socket, payload: { word: string }): void {
    const session = this.socketToSession.get(socket.id);
    if (!session) return;
    const room = this.rooms.get(session.roomCode);
    if (!room || room.phase !== 'WORD_SELECT') return;
    if (room.drawerId !== session.playerId) return;

    const chosen = room.pendingWordOptions.find(
      (opt) =>
        opt.word.toLowerCase() === String(payload.word ?? '').toLowerCase()
    );
    if (!chosen) return;

    this.beginDrawing(room, chosen);
  }

  private beginDrawing(room: Room, wordOrOpt: string | WordOption): void {
    const word = typeof wordOrOpt === 'string' ? wordOrOpt : wordOrOpt.word;
    const basePoints =
      typeof wordOrOpt === 'string'
        ? getWordBasePoints(wordOrOpt)
        : wordOrOpt.points;
    if (typeof wordOrOpt !== 'string') {
      room.currentCategory = wordOrOpt.category;
    }

    const now = Date.now();
    room.phase = 'DRAWING';
    room.secretWord = word;
    room.secretWordPoints = basePoints;
    room.drawerBaseAwarded = false;
    room.usedWords.add(word.toLowerCase());
    room.pendingWordOptions = [];
    room.roundStartedAt = now;
    room.phaseEndsAt = now + DRAWING_DURATION_MS;

    const drawer = room.players.find((p) => p.id === room.drawerId);
    this.broadcastState(room);

    if (drawer && !drawer.isBot && drawer.connected && drawer.socketId) {
      this.io.to(drawer.socketId).emit('drawer:secretWord', {
        secretWord: word,
      });
    }

    this.botController.startBotRound(room.roomCode);
  }

  private applyStrokeBatch(
    room: Room,
    payload: StrokeBatchPayload,
    excludeSocket?: Socket
  ): void {
    const cleanPoints = sanitizePoints(payload.points);
    if (cleanPoints.length === 0) return;

    const now = Date.now();
    const effectiveSizeKey = payload.sizeKey;
    const effectiveTool = payload.tool;
    const effectiveColor = payload.color;
    const effectiveNormalizedSize = Math.min(
      0.12,
      Math.max(0.004, Number(payload.normalizedSize) || 0.02)
    );

    const drawer = room.players.find((p) => p.id === room.drawerId);
    const drawerLevel = drawer?.level ?? 1;
    let effectiveBrushStyle: BrushStyle = 'solid';
    if (effectiveTool === 'brush') {
      if (payload.brushStyle === 'rainbow' && drawerLevel >= 15) {
        effectiveBrushStyle = 'rainbow';
      } else if (payload.brushStyle === 'neon' && drawerLevel >= 30) {
        effectiveBrushStyle = 'neon';
      } else if (payload.brushStyle === 'galaxy' && drawerLevel >= 45) {
        effectiveBrushStyle = 'galaxy';
      }
    }

    const existingStroke = room.actions.find(
      (a): a is StrokeAction =>
        a.type === 'stroke' && a.id === payload.strokeId
    );

    if (existingStroke) {
      existingStroke.points.push(...cleanPoints);
    } else {
      const created: StrokeAction = {
        id: payload.strokeId,
        type: 'stroke',
        tool: effectiveTool,
        color: effectiveColor,
        sizeKey: effectiveSizeKey,
        normalizedSize: effectiveNormalizedSize,
        brushStyle: effectiveBrushStyle,
        points: cleanPoints,
        createdAt: now,
        relativeTimeMs: Math.max(0, now - room.roundStartedAt),
      };
      room.actions.push(created);
    }

    const sanitizedBatch: StrokeBatchPayload = {
      roomCode: room.roomCode,
      strokeId: payload.strokeId,
      tool: effectiveTool,
      color: effectiveColor,
      sizeKey: effectiveSizeKey,
      normalizedSize: effectiveNormalizedSize,
      brushStyle: effectiveBrushStyle,
      createdAt: now,
      points: cleanPoints,
      isStart: Boolean(payload.isStart),
      isEnd: Boolean(payload.isEnd),
    };

    if (excludeSocket) {
      excludeSocket.to(room.roomCode).emit('draw:stroke', sanitizedBatch);
    } else {
      this.io.to(room.roomCode).emit('draw:stroke', sanitizedBatch);
    }
  }

  private handleBotStrokeBatch(
    roomCode: string,
    botId: string,
    strokeId: string,
    template: BotStrokeTemplate,
    points: NormalizedPoint[],
    isStart: boolean,
    isEnd: boolean
  ): void {
    const room = this.rooms.get(roomCode);
    if (!room || room.phase !== 'DRAWING' || room.drawerId !== botId) return;

    const now = Date.now();
    this.applyStrokeBatch(room, {
      roomCode,
      strokeId,
      tool: 'brush',
      color: template.color,
      sizeKey: template.sizeKey,
      normalizedSize: BRUSH_SIZE_MAP[template.sizeKey],
      createdAt: now,
      points,
      isStart,
      isEnd,
    });
  }

  public handleStrokeBatch(socket: Socket, payload: StrokeBatchPayload): void {
    const session = this.socketToSession.get(socket.id);
    if (!session) return;
    const room = this.rooms.get(session.roomCode);
    if (!room || room.phase !== 'DRAWING') return;
    if (room.drawerId !== session.playerId) return;

    this.applyStrokeBatch(room, payload, socket);
  }

  public handleFill(socket: Socket, payload: FillPayload): void {
    const session = this.socketToSession.get(socket.id);
    if (!session) return;
    const room = this.rooms.get(session.roomCode);
    if (!room || room.phase !== 'DRAWING') return;
    if (room.drawerId !== session.playerId) return;

    const now = Date.now();
    const cleanPoint: NormalizedPoint = {
      x: clamp01(Number(payload.point?.x)),
      y: clamp01(Number(payload.point?.y)),
    };

    const action: FillAction = {
      id: payload.actionId || crypto.randomUUID(),
      type: 'fill',
      point: cleanPoint,
      color: payload.color,
      createdAt: now,
      relativeTimeMs: Math.max(0, now - room.roundStartedAt),
    };

    room.actions.push(action);
    socket.to(room.roomCode).emit('draw:fill', action);
  }

  public handleUndo(socket: Socket): void {
    const session = this.socketToSession.get(socket.id);
    if (!session) return;
    const room = this.rooms.get(session.roomCode);
    if (!room || room.phase !== 'DRAWING') return;
    if (room.drawerId !== session.playerId) return;

    if (room.actions.length > 0) {
      room.actions.pop();
    }

    this.io.to(room.roomCode).emit('canvas:sync', {
      actions: room.actions,
    });
  }

  public handleClearCanvas(socket: Socket): void {
    const session = this.socketToSession.get(socket.id);
    if (!session) return;
    const room = this.rooms.get(session.roomCode);
    if (!room || room.phase !== 'DRAWING') return;
    if (room.drawerId !== session.playerId) return;

    room.actions = [];

    this.io.to(room.roomCode).emit('canvas:sync', {
      actions: [],
    });
  }

  private processGuess(room: Room, player: Player, text: string): void {
    const rawText = String(text ?? '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 80);
    if (!rawText) return;

    const now = Date.now();

    if (room.phase !== 'DRAWING') {
      const msg: ChatMessage = {
        id: crypto.randomUUID(),
        type: 'guess',
        senderId: player.id,
        senderName: player.name,
        senderLevel: player.level,
        senderEquipped: player.equipped,
        text: rawText,
        timestamp: now,
      };
      room.messages.push(msg);
      this.io.to(room.roomCode).emit('chat:message', msg);
      return;
    }

    if (player.id === room.drawerId) {
      this.emitPrivateNotice(player.socketId, 'Drawing — chat muted');
      return;
    }

    if (player.hasGuessed) {
      this.emitPrivateNotice(player.socketId, 'Guessed — chat muted');
      return;
    }

    const normalizedGuess = rawText.toLowerCase();
    const normalizedSecret = room.secretWord.trim().toLowerCase();

    if (normalizedGuess === normalizedSecret) {
      const remainingSec = room.phaseEndsAt
        ? Math.max(1, Math.ceil((room.phaseEndsAt - now) / 1000))
        : 1;
      const basePts = room.secretWordPoints;
      const speedBonus = Math.round(
        (remainingSec / (DRAWING_DURATION_MS / 1000)) * 50
      );
      const pointsEarned = basePts + speedBonus;

      player.hasGuessed = true;
      player.roundPoints += pointsEarned;
      player.score += pointsEarned;
      player.wordsGuessedCount += 1;

      const drawer = room.players.find((p) => p.id === room.drawerId);
      if (drawer) {
        const drawerBonus = room.drawerBaseAwarded ? 25 : basePts;
        if (!room.drawerBaseAwarded) {
          drawer.drawingsGuessedCount += 1;
        }
        room.drawerBaseAwarded = true;
        drawer.roundPoints += drawerBonus;
        drawer.score += drawerBonus;
      }

      const correctMsg: ChatMessage = {
        id: crypto.randomUUID(),
        type: 'correct',
        senderId: player.id,
        senderName: player.name,
        senderLevel: player.level,
        senderEquipped: player.equipped,
        text: `✓ ${player.name} (+${pointsEarned})`,
        timestamp: now,
      };
      room.messages.push(correctMsg);
      this.io.to(room.roomCode).emit('chat:message', correctMsg);
      this.broadcastState(room);

      const connectedGuessers = room.players.filter(
        (p) => p.connected && p.id !== room.drawerId
      );
      if (
        connectedGuessers.length > 0 &&
        connectedGuessers.every((p) => p.hasGuessed)
      ) {
        this.beginRoundEnd(room);
      }
      return;
    }

    const dist = levenshteinDistance(normalizedGuess, normalizedSecret);

    const guessMsg: ChatMessage = {
      id: crypto.randomUUID(),
      type: 'guess',
      senderId: player.id,
      senderName: player.name,
      senderLevel: player.level,
      senderEquipped: player.equipped,
      text: rawText,
      timestamp: now,
    };
    room.messages.push(guessMsg);
    this.io.to(room.roomCode).emit('chat:message', guessMsg);

    if (dist === 1 || dist === 2) {
      this.emitPrivateNotice(player.socketId, "You're close!", 'close');
    }
  }

  private handleBotGuess(
    roomCode: string,
    botId: string,
    guessText: string
  ): void {
    const room = this.rooms.get(roomCode);
    if (!room || room.phase !== 'DRAWING') return;
    const bot = room.players.find((p) => p.id === botId && p.isBot);
    if (!bot || bot.hasGuessed || bot.id === room.drawerId) return;

    this.processGuess(room, bot, guessText);
  }

  public handleChatGuess(socket: Socket, payload: { text: string }): void {
    const session = this.socketToSession.get(socket.id);
    if (!session) return;
    const room = this.rooms.get(session.roomCode);
    if (!room) return;

    const player = room.players.find((p) => p.id === session.playerId);
    if (!player) return;

    this.processGuess(room, player, payload.text);
  }

  private beginRoundEnd(room: Room): void {
    const now = Date.now();
    this.botController.stopRoundActions(room.roomCode);

    room.phase = 'ROUND_END';
    room.phaseEndsAt = now + ROUND_END_DURATION_MS;

    const drawer = room.players.find((p) => p.id === room.drawerId);

    room.roundEndSummary = {
      secretWord: room.secretWord,
      drawerName: drawer?.name ?? 'Drawer',
      roundScores: room.players.map((p) => ({
        playerId: p.id,
        name: p.name,
        roundPoints: p.roundPoints,
        totalScore: p.score,
        hasGuessed: p.hasGuessed,
      })),
      replayActions: room.actions.slice(),
      roundDurationMs: Math.max(1000, now - room.roundStartedAt),
    };

    this.broadcastState(room);
    this.emitSystemMessage(room, `Word: ${room.secretWord.toUpperCase()}`);
  }

  private beginGameOver(room: Room): void {
    this.botController.stopRoundActions(room.roomCode);
    room.phase = 'GAME_OVER';
    room.phaseEndsAt = null;
    room.drawerId = null;
    room.currentCategory = null;
    room.secretWord = '';
    room.pendingWordOptions = [];

    const roundsPlayed = room.roomSettings.totalRounds;
    const progressionRecord: Record<string, PlayerMatchProgression> = {};
    for (const p of room.players) {
      const previousXp = p.xp;
      const previousLevel = p.level;
      const xpCalc = calculateMatchXp({
        wordsGuessedCount: p.wordsGuessedCount,
        drawingsGuessedCount: p.drawingsGuessedCount,
        roundsPlayed,
      });
      const newXp = previousXp + xpCalc.totalXp;
      const newLevel = getLevelFromXp(newXp);
      p.xp = newXp;
      p.level = newLevel;
      p.wordsGuessedTotal += p.wordsGuessedCount;
      p.drawingsGuessedTotal += p.drawingsGuessedCount;
      p.matchesPlayedTotal += 1;

      const unlockedRewards = REWARD_CATALOG.filter(
        (r) => r.level > previousLevel && r.level <= newLevel
      );
      const signed = this.signPlayerSaveKey(p);
      progressionRecord[p.id] = {
        playerId: p.id,
        previousXp,
        xpEarned: xpCalc.totalXp,
        newXp,
        previousLevel,
        newLevel,
        wordsGuessedCount: p.wordsGuessedCount,
        drawingsGuessedCount: p.drawingsGuessedCount,
        roundsPlayed,
        guessXp: xpCalc.guessXp,
        drawXp: xpCalc.drawXp,
        completionXp: xpCalc.completionXp,
        unlockedRewards,
        saveKey: signed.saveKey,
      };

      if (!p.isBot && p.connected && p.socketId) {
        this.io.to(p.socketId).emit('profile:saveKey', signed);
      }
    }
    room.gameOverProgression = progressionRecord;

    this.stopRoomLoop(room);
    this.broadcastState(room);
    this.emitSystemMessage(room, '🏆 Final podium!');
  }

  private tickRoom(room: Room): void {
    const now = Date.now();

    if (
      room.phase === 'CATEGORY_VOTE' &&
      room.phaseEndsAt &&
      now >= room.phaseEndsAt
    ) {
      this.resolveCategoryVoteAndStartMatch(room);
      return;
    }

    if (
      room.phase === 'WORD_SELECT' &&
      room.phaseEndsAt &&
      now >= room.phaseEndsAt
    ) {
      const autoOpt =
        room.pendingWordOptions[1] ??
        room.pendingWordOptions[0] ??
        'robot';
      this.beginDrawing(room, autoOpt);
      return;
    }

    if (room.phase === 'DRAWING' && room.phaseEndsAt) {
      const remainingMs = room.phaseEndsAt - now;
      let stateChanged = false;

      if (!room.hint30Sent && remainingMs <= 30_000) {
        room.hint30Sent = true;
        if (revealOneHintIndex(room.secretWord, room.revealedIndices) !== null) {
          stateChanged = true;
        }
      }

      if (!room.hint15Sent && remainingMs <= 15_000) {
        room.hint15Sent = true;
        if (revealOneHintIndex(room.secretWord, room.revealedIndices) !== null) {
          stateChanged = true;
        }
      }

      if (now >= room.phaseEndsAt) {
        this.beginRoundEnd(room);
        return;
      }

      if (stateChanged) {
        this.broadcastState(room);
      }
      return;
    }

    if (
      room.phase === 'ROUND_END' &&
      room.phaseEndsAt &&
      now >= room.phaseEndsAt
    ) {
      // Seamlessly remove 1 bot at the end of a round when real humans have joined
      this.maybeRemoveOneBot(room, 'left');
      this.advanceToNextTurn(room);
    }
  }

  public handleDisconnect(socket: Socket): void {
    const session = this.socketToSession.get(socket.id);
    if (!session) return;
    this.socketToSession.delete(socket.id);

    const room = this.rooms.get(session.roomCode);
    if (!room) return;

    const player = room.players.find((p) => p.id === session.playerId);
    if (!player) return;

    player.connected = false;
    player.disconnectedAt = Date.now();
    this.broadcastState(room);

    const graceMs =
      room.phase === 'LOBBY' || room.phase === 'GAME_OVER'
        ? DISCONNECT_GRACE_LOBBY_MS
        : DISCONNECT_GRACE_ACTIVE_MS;

    this.clearDisconnectTimer(player.id);
    const timer = setTimeout(() => {
      this.disconnectTimers.delete(player.id);
      const currentRoom = this.rooms.get(room.roomCode);
      if (!currentRoom) return;
      const target = currentRoom.players.find((p) => p.id === player.id);
      if (target && !target.connected) {
        this.removePlayerPermanently(currentRoom, player.id);
      }
    }, graceMs);

    this.disconnectTimers.set(player.id, timer);
  }

  public handleLeaveRoom(socket: Socket): void {
    this.leavePreviousSession(socket);
  }

  private removePlayerPermanently(room: Room, playerId: string): void {
    this.clearDisconnectTimer(playerId);
    const idx = room.players.findIndex((p) => p.id === playerId);
    if (idx === -1) return;

    const removed = this.removePlayerAtIndex(room, idx);
    if (!removed) return;

    const remainingHumans = room.players.filter((p) => !p.isBot);
    if (remainingHumans.length === 0) {
      this.stopRoomLoop(room);
      this.botController.cleanupRoom(room.roomCode);
      this.rooms.delete(room.roomCode);
      return;
    }

    if (removed.isHost) {
      const nextHost =
        remainingHumans.find((p) => p.connected) ?? remainingHumans[0];
      if (nextHost) nextHost.isHost = true;
    }

    this.emitSystemMessage(room, `- ${removed.name}`);

    const connectedCount = room.players.filter((p) => p.connected).length;
    if (
      room.phase !== 'LOBBY' &&
      room.phase !== 'GAME_OVER' &&
      connectedCount < MIN_PLAYERS_TO_START
    ) {
      this.botController.stopRoundActions(room.roomCode);
      room.phase = 'LOBBY';
      room.phaseEndsAt = null;
      room.currentRound = 0;
      room.drawerIndex = -1;
      room.turnsPlayed = 0;
      room.drawerId = null;
      room.secretWord = '';
      room.roundEndSummary = null;
      this.stopRoomLoop(room);
      this.broadcastState(room);
      this.emitSystemMessage(
        room,
        'Match paused — returned to lobby (need at least 2 players).'
      );
      this.maybeSchedulePublicBackfill(room);
      return;
    }

    if (
      (room.phase === 'WORD_SELECT' || room.phase === 'DRAWING') &&
      room.drawerId === playerId
    ) {
      this.beginRoundEnd(room);
      return;
    }

    this.broadcastState(room);
  }
}
