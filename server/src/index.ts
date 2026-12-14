import http from 'node:http';
import cors from 'cors';
import express from 'express';
import { Server } from 'socket.io';
import { GameManager } from './gameManager';
import type { EquippedLoadout } from './progression';
import {
  FillPayload,
  RoomSettings,
  SabotageId,
  StrokeBatchPayload,
  VoteCategoryChoice,
} from './types';

const PORT = Number(process.env.PORT || 4000);
const RAW_CLIENT_URLS = [
  process.env.CLIENT_URL,
  process.env.CLIENT_ORIGIN,
  'http://localhost:3000',
]
  .filter(Boolean)
  .join(',');

const ALLOWED_ORIGINS = Array.from(
  new Set(
    RAW_CLIENT_URLS.split(',')
      .map((origin) => origin.trim().replace(/\/+$/, ''))
      .filter(Boolean)
  )
);

const app = express();
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) {
        callback(null, true);
        return;
      }
      const normalized = origin.trim().replace(/\/+$/, '');
      if (ALLOWED_ORIGINS.includes(normalized) || ALLOWED_ORIGINS.includes('*')) {
        callback(null, true);
      } else {
        callback(new Error(`CORS origin blocked: ${origin}`));
      }
    },
    methods: ['GET', 'POST'],
  })
);
app.use(express.json());

const httpServer = http.createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: ALLOWED_ORIGINS,
    methods: ['GET', 'POST'],
  },
});

const gameManager = new GameManager(io);

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    activeRooms: gameManager.getActiveRoomCount(),
  });
});

io.on('connection', (socket) => {
  console.log(`[socket] connected: ${socket.id}`);

  socket.on(
    'room:quickPlay',
    (payload: {
      playerName: string;
      playerId?: string;
      saveKey?: string;
      xp?: number;
      equipped?: Partial<EquippedLoadout> | null;
    }) => {
      gameManager.handleQuickPlay(socket, payload ?? { playerName: '' });
    }
  );

  socket.on(
    'room:create',
    (payload: {
      playerName: string;
      playerId?: string;
      isPrivate?: boolean;
      saveKey?: string;
      xp?: number;
      equipped?: Partial<EquippedLoadout> | null;
    }) => {
      gameManager.handleCreateRoom(socket, payload ?? { playerName: '' });
    }
  );

  socket.on(
    'room:join',
    (payload: {
      roomCode: string;
      playerName: string;
      playerId?: string;
      saveKey?: string;
      xp?: number;
      equipped?: Partial<EquippedLoadout> | null;
    }) => {
      gameManager.handleJoinRoom(
        socket,
        payload ?? { roomCode: '', playerName: '' }
      );
    }
  );

  socket.on(
    'profile:updateEquipped',
    (payload: {
      equipped?: Partial<EquippedLoadout> | null;
      saveKey?: string;
      xp?: number;
      wordsGuessed?: number;
      drawingsGuessed?: number;
      sabotagesUsed?: number;
      matchesPlayed?: number;
    }) => {
      gameManager.handleUpdateEquipped(socket, payload ?? {});
    }
  );

  socket.on(
    'profile:exportKey',
    (payload?: {
      saveKey?: string;
      xp?: number;
      equipped?: Partial<EquippedLoadout> | null;
      wordsGuessed?: number;
      drawingsGuessed?: number;
      sabotagesUsed?: number;
      matchesPlayed?: number;
    }) => {
      gameManager.handleExportKey(socket, payload ?? {});
    }
  );

  socket.on('profile:importKey', (payload: { key?: string }) => {
    gameManager.handleImportKey(socket, payload ?? {});
  });

  socket.on('room:leave', () => {
    gameManager.handleLeaveRoom(socket);
  });

  socket.on('room:updateSettings', (payload: Partial<RoomSettings>) => {
    gameManager.handleUpdateSettings(socket, payload ?? {});
  });

  socket.on(
    'room:voteCategory',
    (payload: { category: VoteCategoryChoice }) => {
      if (!payload) return;
      gameManager.handleVoteCategory(socket, payload);
    }
  );

  socket.on('game:start', () => {
    gameManager.handleStartGame(socket);
  });

  socket.on('game:playAgain', () => {
    gameManager.handlePlayAgain(socket);
  });

  socket.on('game:selectWord', (payload: { word: string }) => {
    gameManager.handleSelectWord(socket, payload ?? { word: '' });
  });

  socket.on('draw:stroke', (payload: StrokeBatchPayload) => {
    if (!payload) return;
    gameManager.handleStrokeBatch(socket, payload);
  });

  socket.on('draw:fill', (payload: FillPayload) => {
    if (!payload) return;
    gameManager.handleFill(socket, payload);
  });

  socket.on('draw:undo', () => {
    gameManager.handleUndo(socket);
  });

  socket.on('draw:clear', () => {
    gameManager.handleClearCanvas(socket);
  });

  socket.on('chat:guess', (payload: { text: string }) => {
    gameManager.handleChatGuess(socket, payload ?? { text: '' });
  });

  socket.on(
    'sabotage:trigger',
    (payload: { slotIndex?: number; sabotageId?: SabotageId }) => {
      if (!payload) return;
      gameManager.handleTriggerSabotage(socket, payload);
    }
  );

  socket.on('sabotage:testSelf', (payload: { sabotageId: SabotageId }) => {
    if (!payload) return;
    gameManager.handleTestSelfSabotage(socket, payload);
  });

  socket.on('sabotage:squashRoomba', () => {
    gameManager.handleSquashRoomba(socket);
  });

  socket.on('disconnect', (reason) => {
    console.log(`[socket] disconnected: ${socket.id} (${reason})`);
    gameManager.handleDisconnect(socket);
  });
});

httpServer.listen(PORT, () => {
  console.log(
    `[server] Sketch & Sabotage server listening on http://localhost:${PORT}`
  );
});
