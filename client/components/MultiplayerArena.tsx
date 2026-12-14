'use client';

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  Award,
  Check,
  Clapperboard,
  Clock,
  Copy,
  Cpu,
  Crown,
  FlaskConical,
  Gamepad2,
  GraduationCap,
  HeartCrack,
  Laugh,
  LogOut,
  Palette,
  Pencil,
  Play,
  RotateCcw,
  Shirt,
  Shuffle,
  Smartphone,
  Sparkles,
  Trophy,
  Users,
  Utensils,
  Volume2,
  VolumeX,
} from 'lucide-react';
import ChatPanel from '@/components/ChatPanel';
import DrawingCanvas, { ReplayConfig } from '@/components/DrawingCanvas';
import DrawingToolbar from '@/components/DrawingToolbar';
import GameOverXpPanel from '@/components/GameOverXpPanel';
import LandingOverlay from '@/components/LandingOverlay';
import LeaderboardPanel from '@/components/LeaderboardPanel';
import ProfileLockerModal from '@/components/ProfileLockerModal';
import SabotageBar from '@/components/SabotageBar';
import SketchWorkspace from '@/components/SketchWorkspace';
import {
  DEFAULT_EQUIPPED_LOADOUT,
  type EquippedLoadout,
  type SaveKeyPayload,
  getLevelFromXp,
  getRewardPreview,
  sanitizeEquippedLoadout,
} from '@/lib/progression';
import { getSocket } from '@/lib/socket';
import {
  playCorrectChime,
  playJoinPop,
  playPodiumFanfare,
  playSabotageGlitch,
  playUrgentTick,
  setSoundMuted,
  unlockAudio,
} from '@/src/utils/sound';
import {
  BrushSizeKey,
  BrushStyle,
  CATEGORY_VOTE_DURATION_MS,
  COLOR_PALETTE,
  CanvasAction,
  ChatMessage,
  DIFFICULTY_OPTIONS,
  DifficultyKey,
  FillAction,
  GHOST_INK_FADE_MS,
  MAX_PLAYERS_OPTIONS,
  PublicRoomState,
  RoomSettings,
  SABOTAGE_LIST,
  SabotageHandCard,
  SabotageId,
  SabotageTimers,
  StrokeAction,
  StrokeBatchPayload,
  TOTAL_ROUNDS_OPTIONS,
  ToolType,
  VOTE_CATEGORY_CHOICES,
  VoteCategoryChoice,
  WordOption,
} from '@/types/drawing';

const EMPTY_SABOTAGE_TIMERS: SabotageTimers = {
  hijackPen: 0,
  inkRoomba: 0,
  slipperyIce: 0,
  kaleidoscope: 0,
  flipWorld: 0,
  double_trouble: 0,
  freebie: 0,
  rush_hour: 0,
};

const STORAGE_PLAYER_ID = 'ss_player_id';
const STORAGE_PLAYER_NAME = 'ss_player_name';
const STORAGE_ROOM_CODE = 'ss_room_code';
const STORAGE_PROFILE = 'ss_profile_v1';

interface StoredProfile {
  xp: number;
  equipped: EquippedLoadout;
  saveKey?: string;
  wordsGuessed?: number;
  drawingsGuessed?: number;
  sabotagesUsed?: number;
  matchesPlayed?: number;
}

function readStoredProfile(): StoredProfile {
  if (typeof window === 'undefined') {
    return { xp: 0, equipped: { ...DEFAULT_EQUIPPED_LOADOUT } };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_PROFILE);
    if (!raw) return { xp: 0, equipped: { ...DEFAULT_EQUIPPED_LOADOUT } };
    const parsed = JSON.parse(raw) as Partial<StoredProfile>;
    const xp = Math.max(0, Math.floor(Number(parsed.xp) || 0));
    const level = getLevelFromXp(xp);
    return {
      xp,
      equipped: sanitizeEquippedLoadout(level, parsed.equipped),
      saveKey: typeof parsed.saveKey === 'string' ? parsed.saveKey : undefined,
      wordsGuessed: Number(parsed.wordsGuessed) || 0,
      drawingsGuessed: Number(parsed.drawingsGuessed) || 0,
      sabotagesUsed: Number(parsed.sabotagesUsed) || 0,
      matchesPlayed: Number(parsed.matchesPlayed) || 0,
    };
  } catch {
    return { xp: 0, equipped: { ...DEFAULT_EQUIPPED_LOADOUT } };
  }
}

function writeStoredProfile(profile: StoredProfile): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_PROFILE, JSON.stringify(profile));
  } catch {
    // ignore storage quota errors
  }
}

const subscribeNoop = () => () => {};

function getOrCreatePlayerId(): string {
  if (typeof window === 'undefined') return '';
  let existing = window.sessionStorage.getItem(STORAGE_PLAYER_ID);
  if (!existing) {
    existing =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `p-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    window.sessionStorage.setItem(STORAGE_PLAYER_ID, existing);
  }
  return existing;
}

const CATEGORY_ICONS: Record<
  VoteCategoryChoice,
  React.ComponentType<{ className?: string }>
> = {
  'Gaming & Esports': Gamepad2,
  'Memes & Brainrot': Laugh,
  'Social Media': Smartphone,
  'Desi Gen Z': Sparkles,
  'College & Hostel': GraduationCap,
  'Anime & OTT': Clapperboard,
  'Dating & Red Flags': HeartCrack,
  'Tech & AI': Cpu,
  'Cravings & Street Food': Utensils,
  'Drip & Vibes': Shirt,
  'Random Mix': Shuffle,
};

const CATEGORY_ACCENTS: Record<VoteCategoryChoice, string> = {
  'Gaming & Esports': '#8B5CF6',
  'Memes & Brainrot': '#FACC15',
  'Social Media': '#38BDF8',
  'Desi Gen Z': '#F97316',
  'College & Hostel': '#10B981',
  'Anime & OTT': '#EC4899',
  'Dating & Red Flags': '#F43F5E',
  'Tech & AI': '#6366F1',
  'Cravings & Street Food': '#EF4444',
  'Drip & Vibes': '#14B8A6',
  'Random Mix': '#A855F7',
};

function CategoryPill({ category }: { category: VoteCategoryChoice }) {
  const Icon = CATEGORY_ICONS[category] ?? Sparkles;
  const accent = CATEGORY_ACCENTS[category] ?? '#C4B5FD';
  return (
    <span className="inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-full border-2 border-[#18181B] bg-[#FFFDF7] py-0.5 pr-2.5 pl-1 font-display text-[11px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B]">
      <span
        style={{ backgroundColor: accent }}
        className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#18181B] text-white"
      >
        <Icon className="h-3 w-3 stroke-[2.5]" />
      </span>
      <span className="max-w-[110px] truncate sm:max-w-[160px]">{category}</span>
    </span>
  );
}

function WordTileRow({
  maskedOrWord,
  isSecret,
}: {
  maskedOrWord: string;
  isSecret: boolean;
}) {
  const words = isSecret
    ? maskedOrWord.trim().split(/\s+/)
    : maskedOrWord.split('   ').map((w) => w.trim());

  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      {words.map((wordToken, wIdx) => {
        const chars = isSecret ? Array.from(wordToken) : wordToken.split(' ');
        return (
          <div key={wIdx} className="flex items-center gap-1">
            {chars.map((ch, cIdx) => {
              const isBlank = ch === '_';
              return (
                <span
                  key={`${wIdx}-${cIdx}`}
                  className={`flex h-7 w-6 items-center justify-center rounded-md border-2 border-[#18181B] font-display text-sm font-bold uppercase shadow-[2px_2px_0px_#18181B] sm:h-8 sm:w-7 sm:text-base ${
                    isSecret
                      ? 'bg-[#86EFAC] text-[#18181B]'
                      : isBlank
                        ? 'bg-[#FFFDF7] text-transparent'
                        : 'bg-[#FDE047] text-[#18181B]'
                  }`}
                >
                  {isBlank ? '_' : ch}
                </span>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

export default function MultiplayerArena() {
  const isHydrated = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );

  const [mode, setMode] = useState<'landing' | 'multiplayer' | 'sandbox'>(
    'landing'
  );
  const [isSocketConnected, setIsSocketConnected] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);

  const [nameOverride, setNameOverride] = useState<string | null>(null);
  const [playerIdOverride, setPlayerIdOverride] = useState<string | null>(null);
  const [xpOverride, setXpOverride] = useState<number | null>(null);
  const [equippedOverride, setEquippedOverride] =
    useState<EquippedLoadout | null>(null);
  const [saveKeyOverride, setSaveKeyOverride] = useState<string | null>(null);
  const [lockerOpen, setLockerOpen] = useState<boolean>(false);

  const [roomState, setRoomState] = useState<PublicRoomState | null>(null);
  const [secretWord, setSecretWord] = useState<string>('');
  const [wordOptions, setWordOptions] = useState<WordOption[]>([]);
  const [wordSelectCategory, setWordSelectCategory] =
    useState<VoteCategoryChoice | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const [actions, setActions] = useState<CanvasAction[]>([]);
  const [ghostActions, setGhostActions] = useState<CanvasAction[]>([]);
  const [remoteActiveMap, setRemoteActiveMap] = useState<
    Record<string, StrokeAction>
  >({});
  const [dealtHand, setDealtHand] = useState<SabotageHandCard[]>([]);
  const [handDealNonce, setHandDealNonce] = useState<number>(0);

  const [activeTool, setActiveTool] = useState<ToolType>('brush');
  const [activeColor, setActiveColor] = useState<string>(COLOR_PALETTE[0].hex);
  const [brushSize, setBrushSize] = useState<BrushSizeKey>('M');
  const [brushStyle, setBrushStyle] = useState<BrushStyle>('solid');

  const [now, setNow] = useState<number>(0);
  const [replayStartedAt, setReplayStartedAt] = useState<number>(0);
  const [clockOffset, setClockOffset] = useState<number>(0);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [showSelfTestBar, setShowSelfTestBar] = useState<boolean>(false);
  const lastPhaseRef = useRef<string | null>(null);
  const prevPlayerCountRef = useRef<number>(0);
  const lastTickSecondRef = useRef<number | null>(null);
  const remoteStrokeAccRef = useRef<Record<string, StrokeAction>>({});
  const sabotageTimersRef = useRef<SabotageTimers>(EMPTY_SABOTAGE_TIMERS);
  const clockOffsetRef = useRef<number>(0);
  const latestRoomSettingsRef = useRef<RoomSettings | null>(null);

  const initialName = useMemo(() => {
    if (nameOverride !== null) return nameOverride;
    if (!isHydrated) return '';
    return window.sessionStorage.getItem(STORAGE_PLAYER_NAME) ?? '';
  }, [isHydrated, nameOverride]);

  const initialRoomCode = useMemo(() => {
    if (!isHydrated) return '';
    const params = new URLSearchParams(window.location.search);
    return (params.get('room') ?? '').trim().toUpperCase().slice(0, 5);
  }, [isHydrated]);

  const playerId = useMemo(() => {
    if (playerIdOverride) return playerIdOverride;
    if (!isHydrated) return '';
    return getOrCreatePlayerId();
  }, [isHydrated, playerIdOverride]);

  const playerXp = useMemo(() => {
    if (xpOverride !== null) return xpOverride;
    if (!isHydrated) return 0;
    return readStoredProfile().xp;
  }, [isHydrated, xpOverride]);

  const playerLevel = useMemo(() => getLevelFromXp(playerXp), [playerXp]);

  const equipped = useMemo(() => {
    if (equippedOverride !== null) {
      return sanitizeEquippedLoadout(playerLevel, equippedOverride);
    }
    if (!isHydrated) return { ...DEFAULT_EQUIPPED_LOADOUT };
    return sanitizeEquippedLoadout(playerLevel, readStoredProfile().equipped);
  }, [equippedOverride, isHydrated, playerLevel]);

  const savedKey = useMemo(() => {
    if (saveKeyOverride !== null) return saveKeyOverride;
    if (!isHydrated) return null;
    return readStoredProfile().saveKey ?? null;
  }, [isHydrated, saveKeyOverride]);

  // Connect Socket.io & register authoritative listeners
  useEffect(() => {
    const socket = getSocket();

    const attemptAutoReconnect = () => {
      const savedRoom = window.sessionStorage.getItem(STORAGE_ROOM_CODE);
      const savedName = window.sessionStorage.getItem(STORAGE_PLAYER_NAME);
      const pid = getOrCreatePlayerId();
      const stored = readStoredProfile();
      if (savedRoom && savedName) {
        socket.emit('room:join', {
          roomCode: savedRoom,
          playerName: savedName,
          playerId: pid,
          saveKey: stored.saveKey,
          xp: stored.xp,
          equipped: stored.equipped,
        });
      }
    };

    const onConnect = () => {
      setIsSocketConnected(true);
      setErrorMessage(null);
      attemptAutoReconnect();
    };

    const onDisconnect = () => {
      setIsSocketConnected(false);
    };

    const onRoomJoined = (payload: {
      roomCode: string;
      playerId: string;
      state: PublicRoomState;
    }) => {
      window.sessionStorage.setItem(STORAGE_ROOM_CODE, payload.roomCode);
      window.sessionStorage.setItem(STORAGE_PLAYER_ID, payload.playerId);
      setPlayerIdOverride(payload.playerId);
      const localNow = Date.now();
      const offset = payload.state.serverNow - localNow;
      clockOffsetRef.current = offset;
      sabotageTimersRef.current = payload.state.sabotageTimers;
      setNow(localNow);
      setClockOffset(offset);
      prevPlayerCountRef.current = payload.state.players.length;
      lastPhaseRef.current = payload.state.phase;
      setRoomState(payload.state);
      setErrorMessage(null);
      setMode('multiplayer');

      const url = new URL(window.location.href);
      url.searchParams.set('room', payload.roomCode);
      window.history.replaceState({}, '', url.toString());
    };

    const onRoomState = (state: PublicRoomState) => {
      const localNow = Date.now();
      const offset = state.serverNow - localNow;
      clockOffsetRef.current = offset;
      sabotageTimersRef.current = state.sabotageTimers;
      latestRoomSettingsRef.current = state.roomSettings;
      setNow(localNow);
      setClockOffset(offset);
      setRoomState(state);

      if (
        prevPlayerCountRef.current > 0 &&
        state.players.length > prevPlayerCountRef.current
      ) {
        playJoinPop();
      }
      prevPlayerCountRef.current = state.players.length;

      if (lastPhaseRef.current !== state.phase) {
        lastPhaseRef.current = state.phase;
        lastTickSecondRef.current = null;
        if (state.phase === 'ROUND_END') {
          setReplayStartedAt(localNow);
          remoteStrokeAccRef.current = {};
          setRemoteActiveMap({});
        } else if (state.phase === 'WORD_SELECT') {
          setSecretWord('');
          setActions([]);
          setGhostActions([]);
          setDealtHand([]);
          remoteStrokeAccRef.current = {};
          setRemoteActiveMap({});
        } else if (state.phase === 'DRAWING') {
          setWordOptions([]);
        } else if (state.phase === 'LOBBY') {
          setSecretWord('');
          setWordOptions([]);
          setDealtHand([]);
        } else if (state.phase === 'GAME_OVER') {
          setSecretWord('');
          setWordOptions([]);
          setDealtHand([]);
          playPodiumFanfare();
          const myPid = window.sessionStorage.getItem(STORAGE_PLAYER_ID);
          const myProg = myPid ? state.gameOverProgression?.[myPid] : undefined;
          if (myProg) {
            const stored = readStoredProfile();
            const safeNewXp = Math.max(stored.xp, myProg.newXp);
            const safeNewLevel = getLevelFromXp(safeNewXp);
            const nextEq = sanitizeEquippedLoadout(safeNewLevel, stored.equipped);
            writeStoredProfile({
              ...stored,
              xp: safeNewXp,
              equipped: nextEq,
              saveKey: myProg.saveKey ?? stored.saveKey,
            });
            setXpOverride(safeNewXp);
            setEquippedOverride(nextEq);
            if (myProg.saveKey) {
              setSaveKeyOverride(myProg.saveKey);
            }
          }
        }
      }
    };

    const onRoomError = (payload: { message: string }) => {
      const msg = payload?.message ?? 'Action failed.';
      if (!window.sessionStorage.getItem(STORAGE_ROOM_CODE)) {
        setErrorMessage(msg);
      } else {
        setToastMessage(msg);
      }
    };

    const onDrawerWordOptions = (payload: {
      category?: VoteCategoryChoice;
      options: WordOption[];
    }) => {
      setWordSelectCategory(payload.category ?? null);
      setWordOptions(payload.options ?? []);
    };

    const onDrawerSecretWord = (payload: { secretWord: string }) => {
      setSecretWord(payload.secretWord ?? '');
    };

    const onCanvasSync = (payload: {
      actions: CanvasAction[];
      ghostActions: CanvasAction[];
    }) => {
      const offset = clockOffsetRef.current;
      const syncedGhosts = (payload.ghostActions ?? []).map((g) => ({
        ...g,
        createdAt: g.createdAt - offset,
      }));
      remoteStrokeAccRef.current = {};
      setActions(payload.actions ?? []);
      setGhostActions(syncedGhosts);
      setRemoteActiveMap({});
    };

    const onDrawStroke = (batch: StrokeBatchPayload) => {
      const localNow = Date.now();
      const existing = remoteStrokeAccRef.current[batch.strokeId];
      const combinedPoints = existing
        ? [...existing.points, ...batch.points]
        : [...batch.points];

      const updatedStroke: StrokeAction = {
        id: batch.strokeId,
        type: 'stroke',
        tool: batch.tool,
        color: batch.color,
        sizeKey: batch.sizeKey,
        normalizedSize: batch.normalizedSize,
        brushStyle: batch.brushStyle ?? 'solid',
        points: combinedPoints,
        isGhost: false,
        createdAt: existing ? existing.createdAt : localNow,
      };

      if (batch.isEnd) {
        delete remoteStrokeAccRef.current[batch.strokeId];
        setRemoteActiveMap({ ...remoteStrokeAccRef.current });
        setActions((aPrev) => [...aPrev, updatedStroke]);
      } else {
        remoteStrokeAccRef.current[batch.strokeId] = updatedStroke;
        setRemoteActiveMap({ ...remoteStrokeAccRef.current });
      }
    };

    const onDrawFill = (fill: FillAction) => {
      const normalizedFill: FillAction = fill.isGhost
        ? { ...fill, createdAt: Date.now() }
        : fill;
      if (normalizedFill.isGhost) {
        setGhostActions((prev) => [...prev, normalizedFill]);
      } else {
        setActions((prev) => [...prev, normalizedFill]);
      }
    };

    const onChatHistory = (payload: { messages: ChatMessage[] }) => {
      setMessages(payload.messages ?? []);
    };

    const onChatMessage = (msg: ChatMessage) => {
      if (msg.type === 'correct') {
        playCorrectChime();
      }
      setMessages((prev) => [...prev.slice(-99), msg]);
    };

    const onSabotageTriggered = (payload?: {
      sabotageId?: SabotageId;
      triggeredById?: string;
      triggeredByName?: string;
      expiresAt?: number;
      cooldownEndsAt?: number;
    }) => {
      playSabotageGlitch();
      if (payload?.sabotageId && payload.expiresAt) {
        const sabId = payload.sabotageId;
        const expiresAt = payload.expiresAt;
        sabotageTimersRef.current = {
          ...sabotageTimersRef.current,
          [sabId]: expiresAt,
        };
        setRoomState((prev) =>
          prev
            ? {
                ...prev,
                sabotageTimers: {
                  ...prev.sabotageTimers,
                  [sabId]: expiresAt,
                },
                sabotageCooldownEndsAt:
                  payload.cooldownEndsAt ?? prev.sabotageCooldownEndsAt,
                ...(sabId === 'hijackPen'
                  ? {
                      hijackedById: payload.triggeredById ?? prev.hijackedById,
                      hijackedByName:
                        payload.triggeredByName ?? prev.hijackedByName,
                    }
                  : {}),
              }
            : prev
        );
      }
    };

    const onRoombaEnded = (payload?: {
      stroke?: StrokeAction;
      squashed?: boolean;
    }) => {
      if (payload?.stroke) {
        const roombaStroke = payload.stroke;
        setActions((prev) =>
          prev.some((a) => a.id === roombaStroke.id)
            ? prev
            : [...prev, roombaStroke]
        );
      }
      setRoomState((prev) =>
        prev
          ? {
              ...prev,
              sabotageTimers: { ...prev.sabotageTimers, inkRoomba: 0 },
              roombaState: null,
            }
          : prev
      );
    };

    const onSabotageHandDealt = (payload?: { hand?: SabotageHandCard[] }) => {
      const nextHand = payload?.hand ?? [];
      setDealtHand(nextHand);
      if (nextHand.length > 0 && nextHand.every((c) => !c.used)) {
        setHandDealNonce((n) => n + 1);
      }
    };

    const onProfileSaveKey = (payload?: {
      saveKey?: string;
      profile?: SaveKeyPayload;
    }) => {
      if (!payload?.saveKey || !payload.profile) return;
      const p = payload.profile;
      const sanitizedEq = sanitizeEquippedLoadout(
        getLevelFromXp(p.xp),
        p.equipped
      );
      writeStoredProfile({
        xp: p.xp,
        equipped: sanitizedEq,
        saveKey: payload.saveKey,
        wordsGuessed: p.wordsGuessed,
        drawingsGuessed: p.drawingsGuessed,
        sabotagesUsed: p.sabotagesUsed,
        matchesPlayed: p.matchesPlayed,
      });
      setXpOverride(p.xp);
      setEquippedOverride(sanitizedEq);
      setSaveKeyOverride(payload.saveKey);
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('room:joined', onRoomJoined);
    socket.on('room:state', onRoomState);
    socket.on('room:error', onRoomError);
    socket.on('drawer:wordOptions', onDrawerWordOptions);
    socket.on('drawer:secretWord', onDrawerSecretWord);
    socket.on('canvas:sync', onCanvasSync);
    socket.on('draw:stroke', onDrawStroke);
    socket.on('draw:fill', onDrawFill);
    socket.on('chat:history', onChatHistory);
    socket.on('chat:message', onChatMessage);
    socket.on('sabotage:triggered', onSabotageTriggered);
    socket.on('sabotage:roombaEnded', onRoombaEnded);
    socket.on('sabotage:handDealt', onSabotageHandDealt);
    socket.on('profile:saveKey', onProfileSaveKey);

    if (socket.connected) {
      onConnect();
    }

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('room:joined', onRoomJoined);
      socket.off('room:state', onRoomState);
      socket.off('room:error', onRoomError);
      socket.off('drawer:wordOptions', onDrawerWordOptions);
      socket.off('drawer:secretWord', onDrawerSecretWord);
      socket.off('canvas:sync', onCanvasSync);
      socket.off('draw:stroke', onDrawStroke);
      socket.off('draw:fill', onDrawFill);
      socket.off('chat:history', onChatHistory);
      socket.off('chat:message', onChatMessage);
      socket.off('sabotage:triggered', onSabotageTriggered);
      socket.off('sabotage:roombaEnded', onRoombaEnded);
      socket.off('sabotage:handDealt', onSabotageHandDealt);
      socket.off('profile:saveKey', onProfileSaveKey);
    };
  }, []);

  // Auto-dismiss transient toast messages
  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  // Smooth timer tick while in multiplayer room
  useEffect(() => {
    if (mode !== 'multiplayer') return;
    const id = window.setInterval(() => {
      setNow(Date.now());
    }, 100);
    return () => window.clearInterval(id);
  }, [mode]);

  const estimatedServerNow = now + clockOffset;

  const currentPlayer = useMemo(
    () => roomState?.players.find((p) => p.id === playerId) ?? null,
    [playerId, roomState]
  );

  const isDrawer = Boolean(
    roomState && roomState.drawerId && roomState.drawerId === playerId
  );

  const isHost = Boolean(currentPlayer?.isHost);

  const sabotageTimers = roomState?.sabotageTimers ?? EMPTY_SABOTAGE_TIMERS;
  const isChonkyBrush = false;
  const isHijacker = Boolean(
    roomState &&
      sabotageTimers.hijackPen > estimatedServerNow &&
      roomState.hijackedById &&
      roomState.hijackedById === playerId
  );

  const handleSquashRoomba = useCallback(() => {
    getSocket().emit('sabotage:squashRoomba');
  }, []);

  const remoteActiveStrokes = useMemo(
    () => Object.values(remoteActiveMap),
    [remoteActiveMap]
  );

  const replayConfig: ReplayConfig | null = useMemo(() => {
    if (
      !roomState ||
      roomState.phase !== 'ROUND_END' ||
      !roomState.roundEndSummary
    ) {
      return null;
    }
    return {
      actions: roomState.roundEndSummary.replayActions,
      roundDurationMs: roomState.roundEndSummary.roundDurationMs,
      startedAt: replayStartedAt,
    };
  }, [replayStartedAt, roomState]);

  const handleQuickPlay = useCallback(
    (name: string) => {
      unlockAudio();
      window.sessionStorage.setItem(STORAGE_PLAYER_NAME, name);
      setNameOverride(name);
      const stored = readStoredProfile();
      getSocket().emit('room:quickPlay', {
        playerName: name,
        playerId: getOrCreatePlayerId(),
        saveKey: stored.saveKey,
        xp: stored.xp,
        equipped: stored.equipped,
      });
    },
    []
  );

  const handleCreatePrivate = useCallback((name: string) => {
    unlockAudio();
    window.sessionStorage.setItem(STORAGE_PLAYER_NAME, name);
    setNameOverride(name);
    const stored = readStoredProfile();
    getSocket().emit('room:create', {
      playerName: name,
      playerId: getOrCreatePlayerId(),
      isPrivate: true,
      saveKey: stored.saveKey,
      xp: stored.xp,
      equipped: stored.equipped,
    });
  }, []);

  const handleJoinCode = useCallback((name: string, code: string) => {
    unlockAudio();
    window.sessionStorage.setItem(STORAGE_PLAYER_NAME, name);
    setNameOverride(name);
    const stored = readStoredProfile();
    getSocket().emit('room:join', {
      roomCode: code,
      playerName: name,
      playerId: getOrCreatePlayerId(),
      saveKey: stored.saveKey,
      xp: stored.xp,
      equipped: stored.equipped,
    });
  }, []);

  const handleUpdateRoomSettings = useCallback(
    (patch: Partial<RoomSettings>) => {
      const base = latestRoomSettingsRef.current ?? roomState?.roomSettings;
      if (!base) return;
      const merged: RoomSettings = {
        ...base,
        ...patch,
      };
      latestRoomSettingsRef.current = merged;
      setRoomState((prev) => (prev ? { ...prev, roomSettings: merged } : prev));
      getSocket().emit('room:updateSettings', patch);
    },
    [roomState?.roomSettings]
  );

  const handleToggleDifficultyTier = useCallback(
    (tier: DifficultyKey) => {
      const base = latestRoomSettingsRef.current ?? roomState?.roomSettings;
      if (!base) return;
      const nextSet = new Set<DifficultyKey>(base.allowedDifficulties);
      if (nextSet.has(tier)) {
        nextSet.delete(tier);
      } else {
        nextSet.add(tier);
      }
      const next = DIFFICULTY_OPTIONS.map((d) => d.key).filter((k) =>
        nextSet.has(k)
      );
      if (next.length === 0) return;
      handleUpdateRoomSettings({ allowedDifficulties: next });
    },
    [handleUpdateRoomSettings, roomState?.roomSettings]
  );

  const handleUpdateEquipped = useCallback(
    (next: EquippedLoadout) => {
      const sanitized = sanitizeEquippedLoadout(playerLevel, next);
      const stored = readStoredProfile();
      writeStoredProfile({ ...stored, xp: playerXp, equipped: sanitized });
      setEquippedOverride(sanitized);
      const socket = getSocket();
      if (socket.connected) {
        socket.emit('profile:updateEquipped', {
          equipped: sanitized,
          saveKey: stored.saveKey,
        });
      }
    },
    [playerLevel, playerXp]
  );

  const handleExportSaveKey = useCallback((): Promise<string | null> => {
    const socket = getSocket();
    const stored = readStoredProfile();
    if (!socket.connected) {
      return Promise.resolve(stored.saveKey ?? null);
    }

    return new Promise((resolve) => {
      const timer = window.setTimeout(() => {
        socket.off('profile:exportKeyResult', onResult);
        resolve(stored.saveKey ?? null);
      }, 4000);

      const onResult = (res?: { ok?: boolean; saveKey?: string }) => {
        window.clearTimeout(timer);
        socket.off('profile:exportKeyResult', onResult);
        resolve(res?.ok && res.saveKey ? res.saveKey : stored.saveKey ?? null);
      };

      socket.on('profile:exportKeyResult', onResult);
      socket.emit('profile:exportKey', {
        saveKey: stored.saveKey,
        equipped: stored.equipped,
      });
    });
  }, []);

  const handleImportSaveKey = useCallback(
    (
      key: string
    ): Promise<{ ok: boolean; level?: number; error?: string }> => {
      const socket = getSocket();
      if (!socket.connected) {
        return Promise.resolve({
          ok: false,
          error: 'Server offline — reconnect to verify Save Key.',
        });
      }

      return new Promise((resolve) => {
        const timer = window.setTimeout(() => {
          socket.off('profile:importResult', onResult);
          resolve({ ok: false, error: 'Verification timed out.' });
        }, 4000);

        const onResult = (res?: {
          ok?: boolean;
          profile?: SaveKeyPayload;
          error?: string;
        }) => {
          window.clearTimeout(timer);
          socket.off('profile:importResult', onResult);
          if (res?.ok && res.profile) {
            resolve({ ok: true, level: res.profile.level });
          } else {
            resolve({
              ok: false,
              error: res?.error || 'Invalid or tampered Save Key.',
            });
          }
        };

        socket.on('profile:importResult', onResult);
        socket.emit('profile:importKey', { key });
      });
    },
    []
  );

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      setSoundMuted(next);
      if (!next) unlockAudio();
      return next;
    });
  }, []);

  const handleLeaveRoom = useCallback(() => {
    window.sessionStorage.removeItem(STORAGE_ROOM_CODE);
    getSocket().emit('room:leave');
    setRoomState(null);
    setMessages([]);
    setActions([]);
    setGhostActions([]);
    setSecretWord('');
    setWordOptions([]);
    setMode('landing');

    const url = new URL(window.location.href);
    url.searchParams.delete('room');
    window.history.replaceState({}, '', url.toString());
  }, []);

  const handleCopyInvite = useCallback(() => {
    if (!roomState) return;
    const url = `${window.location.origin}/?room=${roomState.roomCode}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedInvite(true);
    window.setTimeout(() => setCopiedInvite(false), 1800);
  }, [roomState]);

  const handleCommitAction = useCallback(
    (action: CanvasAction) => {
      if (action.isGhost) {
        setGhostActions((prev) => [...prev, action]);
      } else {
        setActions((prev) => [...prev, action]);
      }

      if (action.type === 'fill' && roomState) {
        getSocket().emit('draw:fill', {
          roomCode: roomState.roomCode,
          actionId: action.id,
          point: action.point,
          color: action.color,
          isGhost: action.isGhost,
          createdAt: action.createdAt,
        });
      }
    },
    [roomState]
  );

  const handleStrokeBatch = useCallback((batch: StrokeBatchPayload) => {
    getSocket().emit('draw:stroke', batch);
  }, []);

  const handlePruneExpiredGhosts = useCallback((cutoffMs: number) => {
    setGhostActions((prev) => {
      const filtered = prev.filter((g) => g.createdAt > cutoffMs);
      return filtered.length === prev.length ? prev : filtered;
    });
  }, []);

  const handleUndo = useCallback(() => {
    if (!isDrawer || roomState?.phase !== 'DRAWING') return;
    const current = Date.now();
    const visibleGhosts = ghostActions.filter(
      (g) => current - g.createdAt < GHOST_INK_FADE_MS
    );
    const lastGhost = visibleGhosts[visibleGhosts.length - 1];
    const lastPerm = actions[actions.length - 1];

    if (lastGhost && (!lastPerm || lastGhost.createdAt > lastPerm.createdAt)) {
      setGhostActions((prev) => prev.filter((g) => g.id !== lastGhost.id));
    } else if (lastPerm) {
      setActions((prev) => prev.slice(0, -1));
    }

    getSocket().emit('draw:undo');
  }, [actions, ghostActions, isDrawer, roomState?.phase]);

  const handleClear = useCallback(() => {
    if (!isDrawer || roomState?.phase !== 'DRAWING') return;
    setActions([]);
    setGhostActions([]);
    getSocket().emit('draw:clear');
  }, [isDrawer, roomState?.phase]);

  const handleTriggerCard = useCallback(
    (slotIndex: number, powerId: SabotageId) => {
      getSocket().emit('sabotage:trigger', { slotIndex, sabotageId: powerId });
    },
    []
  );

  const handleSendGuess = useCallback((text: string) => {
    getSocket().emit('chat:guess', { text });
  }, []);

  const phaseSecondsLeft = roomState?.phaseEndsAt
    ? Math.max(0, Math.ceil((roomState.phaseEndsAt - estimatedServerNow) / 1000))
    : null;

  // Urgent ticking sound during final 10 seconds of DRAWING
  useEffect(() => {
    if (
      roomState?.phase !== 'DRAWING' ||
      phaseSecondsLeft === null ||
      phaseSecondsLeft > 10 ||
      phaseSecondsLeft <= 0
    ) {
      return;
    }
    if (lastTickSecondRef.current !== phaseSecondsLeft) {
      lastTickSecondRef.current = phaseSecondsLeft;
      playUrgentTick(phaseSecondsLeft);
    }
  }, [phaseSecondsLeft, roomState?.phase]);

  if (!isHydrated) {
    return (
      <div className="tabletop-bg flex h-dvh w-screen items-center justify-center overflow-hidden p-4 text-[#18181B]">
        <div className="rounded-2xl border-[2.5px] border-[#18181B] bg-[#FFFDF7] px-6 py-4 shadow-[4px_4px_0px_#18181B]">
          <span className="font-display text-sm font-bold tracking-wide uppercase">
            Setting up the tabletop...
          </span>
        </div>
      </div>
    );
  }

  if (mode === 'sandbox') {
    return <SketchWorkspace onBackToMultiplayer={() => setMode('landing')} />;
  }

  if (mode === 'landing' || !roomState) {
    return (
      <>
        <LandingOverlay
          initialName={initialName}
          initialRoomCode={initialRoomCode}
          isConnected={isSocketConnected}
          errorMessage={errorMessage}
          playerXp={playerXp}
          equipped={equipped}
          onQuickPlay={handleQuickPlay}
          onCreatePrivate={handleCreatePrivate}
          onJoinCode={handleJoinCode}
          onOpenSandbox={() => setMode('sandbox')}
          onOpenLocker={() => setLockerOpen(true)}
        />
        <ProfileLockerModal
          isOpen={lockerOpen}
          xp={playerXp}
          equipped={equipped}
          saveKey={savedKey}
          onUpdateEquipped={handleUpdateEquipped}
          onExportSaveKey={handleExportSaveKey}
          onImportSaveKey={handleImportSaveKey}
          onClose={() => setLockerOpen(false)}
        />
      </>
    );
  }

  const drawerPlayer = roomState.players.find((p) => p.id === roomState.drawerId);
  const canUndo =
    isDrawer &&
    roomState.phase === 'DRAWING' &&
    (actions.length > 0 ||
      ghostActions.some((g) => now - g.createdAt < GHOST_INK_FADE_MS));
  const canClear =
    isDrawer &&
    roomState.phase === 'DRAWING' &&
    (actions.length > 0 || ghostActions.length > 0);

  const sortedPodium = [...roomState.players].sort((a, b) => b.score - a.score);

  return (
    <div className="tabletop-bg flex h-dvh w-screen flex-col overflow-hidden p-2 text-[#18181B] select-none lg:p-3">
      {/* Floating Physical Cardstock Top Bar */}
      <header className="flex min-h-12 shrink-0 items-center justify-between gap-1 sm:gap-2 rounded-2xl border-[2.5px] border-[#18181B] bg-[#FFFDF7] px-2 py-1.5 shadow-[4px_4px_0px_#18181B] lg:min-h-14 lg:px-4">
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-[#18181B] bg-[#FACC15] text-[#18181B] shadow-[2px_2px_0px_#18181B] sm:flex">
            <Palette className="h-4 w-4 stroke-[2.5]" />
          </div>

          <button
            type="button"
            onClick={handleCopyInvite}
            title="Copy invite URL"
            className="flex shrink-0 items-center gap-1 rounded-full border-2 border-[#18181B] bg-[#F4EFE6] px-2 py-1 text-[11px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B] transition-all hover:bg-[#FEF08A] active:translate-y-0.5 sm:gap-1.5 sm:px-2.5 sm:text-xs"
          >
            <span className="font-mono tracking-wider">{roomState.roomCode}</span>
            {copiedInvite ? (
              <Check className="h-3.5 w-3.5 text-[#16A34A] stroke-[2.75]" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-[#18181B]" />
            )}
          </button>

          {roomState.totalTurns > 0 && (
            <span className="hidden items-center gap-1 rounded-full border-2 border-[#18181B] bg-[#BFDBFE] px-2.5 py-0.5 font-display text-[11px] font-bold text-[#18181B] sm:inline-flex">
              <Pencil className="h-3 w-3 stroke-[2.5]" />
              {roomState.turnNumber}/{roomState.totalTurns}
            </span>
          )}
        </div>

        {/* Center Word / Tile Slot Header + Category Pill */}
        <div className="flex min-w-0 flex-1 items-center justify-center gap-1.5 px-1 sm:gap-2">
          {roomState.phase === 'DRAWING' && (
            <>
              {roomState.currentCategory && (
                <div className="hidden md:block">
                  <CategoryPill category={roomState.currentCategory} />
                </div>
              )}
              <div className="flex items-center gap-2 rounded-xl border-2 border-[#18181B] bg-[#F4EFE6] px-2.5 py-1 shadow-[2px_2px_0px_#18181B]">
                <WordTileRow
                  maskedOrWord={
                    isDrawer
                      ? secretWord
                      : roomState.maskedWord || '_ _ _'
                  }
                  isSecret={isDrawer}
                />
                {!isDrawer && roomState.wordLength > 0 && (
                  <span className="rounded-full border-[1.5px] border-[#18181B] bg-[#FACC15] px-1.5 py-0.5 font-display text-[10px] font-bold text-[#18181B]">
                    {roomState.wordLength}
                  </span>
                )}
              </div>
            </>
          )}

          {roomState.phase === 'WORD_SELECT' && (
            <div className="flex min-w-0 max-w-full items-center justify-center gap-1.5 sm:gap-2">
              {(roomState.currentCategory || roomState.matchCategory) && (
                <CategoryPill
                  category={
                    roomState.currentCategory ??
                    roomState.matchCategory ??
                    'Random Mix'
                  }
                />
              )}
              <span className="hidden shrink-0 rounded-full border-2 border-[#18181B] bg-[#FEF08A] px-3 py-1 font-display text-xs font-bold text-[#18181B] uppercase shadow-[2px_2px_0px_#18181B] sm:inline-flex">
                {isDrawer
                  ? 'Pick Word!'
                  : `${drawerPlayer?.name ?? 'Drawer'} picking...`}
              </span>
            </div>
          )}

          {roomState.phase === 'CATEGORY_VOTE' && (
            <span className="max-w-[110px] shrink-0 truncate rounded-full border-2 border-[#18181B] bg-[#C4B5FD] px-2 py-0.5 font-display text-[10px] font-bold text-[#18181B] uppercase shadow-[2px_2px_0px_#18181B] sm:max-w-none sm:px-3 sm:py-1 sm:text-xs">
              <span className="min-[400px]:hidden">Vote</span>
              <span className="hidden min-[400px]:inline">Category Vote</span>
            </span>
          )}

          {roomState.phase === 'ROUND_END' && roomState.roundEndSummary && (
            <div className="flex items-center gap-2 rounded-xl border-2 border-[#18181B] bg-[#DCFCE7] px-3 py-1 shadow-[2px_2px_0px_#18181B]">
              <span className="font-display text-xs font-bold text-[#18181B] uppercase sm:text-sm">
                {roomState.roundEndSummary.secretWord.toUpperCase()}
              </span>
            </div>
          )}

          {roomState.phase === 'LOBBY' && (
            <span className="rounded-full border-2 border-[#18181B] bg-[#F4EFE6] px-3 py-1 font-display text-xs font-bold text-[#18181B] uppercase">
              {roomState.players.length}/{roomState.roomSettings.maxPlayers}
            </span>
          )}

          {roomState.phase === 'GAME_OVER' && (
            <span className="rounded-full border-2 border-[#18181B] bg-[#FACC15] px-3 py-1 font-display text-xs font-bold text-[#18181B] uppercase shadow-[2px_2px_0px_#18181B]">
              Podium
            </span>
          )}
        </div>

        {/* Right: Profile Locker + Chunky Amber Timer Pill + Mute + Leave */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setLockerOpen(true)}
            title="Profile & 50-Level Locker"
            className="inline-flex h-8 items-center gap-1 rounded-xl border-2 border-[#18181B] bg-[#FDE047] px-2 font-display text-xs font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B] transition-all hover:bg-[#FEF08A] active:translate-y-0.5"
          >
            <span>{getRewardPreview(equipped.avatar) ?? '✏️'}</span>
            <span className="hidden sm:inline">L{playerLevel}</span>
            <Award className="h-3.5 w-3.5" />
          </button>

          {phaseSecondsLeft !== null && (() => {
            const rushActive =
              roomState.phase === 'DRAWING' &&
              sabotageTimers.rush_hour > estimatedServerNow;
            return (
              <div
                className={`flex items-center gap-1 rounded-full border-2 px-3 py-1 font-display text-xs font-bold tabular-nums shadow-[2px_2px_0px_#18181B] sm:text-sm ${
                  rushActive
                    ? 'animate-rush-heartbeat border-[#991B1B] bg-[#FCA5A5] text-[#7F1D1D]'
                    : phaseSecondsLeft <= 10
                      ? 'border-[#18181B] bg-[#FCA5A5] text-[#18181B]'
                      : 'border-[#18181B] bg-[#FACC15] text-[#18181B]'
                }`}
              >
                <Clock className="h-3.5 w-3.5 stroke-[2.5]" />
                <span>{phaseSecondsLeft}s</span>
                {rushActive && (
                  <span className="rounded bg-[#991B1B] px-1 py-px text-[9px] leading-none text-white uppercase">
                    RUSH
                  </span>
                )}
              </div>
            );
          })()}

          <button
            type="button"
            onClick={handleToggleMute}
            title={isMuted ? 'Unmute sound effects' : 'Mute sound effects'}
            aria-label={isMuted ? 'Unmute sound effects' : 'Mute sound effects'}
            className={`flex h-8 w-8 items-center justify-center rounded-xl border-2 border-[#18181B] shadow-[2px_2px_0px_#18181B] transition-all active:translate-y-0.5 ${
              isMuted
                ? 'bg-[#FCA5A5] text-[#18181B]'
                : 'bg-[#5EEAD4] text-[#18181B] hover:bg-[#99F6E4]'
            }`}
          >
            {isMuted ? (
              <VolumeX className="h-4 w-4 stroke-[2.5]" />
            ) : (
              <Volume2 className="h-4 w-4 stroke-[2.5]" />
            )}
          </button>

          <button
            type="button"
            onClick={handleLeaveRoom}
            title="Leave room"
            aria-label="Leave room"
            className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-[#18181B] bg-[#F4EFE6] text-[#18181B] shadow-[2px_2px_0px_#18181B] transition-all hover:bg-[#FCA5A5] active:translate-y-0.5"
          >
            <LogOut className="h-4 w-4 stroke-[2.5]" />
          </button>
        </div>
      </header>

      {/* Toast alert */}
      {toastMessage && (
        <div className="pointer-events-none fixed top-16 left-1/2 z-50 -translate-x-1/2 rounded-xl border-2 border-[#18181B] bg-[#FEF08A] px-4 py-1.5 font-sans text-xs font-bold text-[#18181B] shadow-[3px_3px_0px_#18181B]">
          {toastMessage}
        </div>
      )}

      {/* 3-Column Desktop / Stacked Mobile Arena */}
      <main className="mt-2 flex min-h-0 flex-1 flex-col gap-2 lg:mt-3 lg:flex-row lg:items-stretch lg:gap-3">
        {/* Left/Top: Player Sticker Cards */}
        <div className="shrink-0 lg:flex">
          <LeaderboardPanel
            players={roomState.players}
            currentPlayerId={playerId}
            drawerId={roomState.drawerId}
          />
        </div>

        {/* Center: Sketchbook Canvas + Modals + Drawer Tools OR Sabotage Deck */}
        <section
          aria-label="Game Stage"
          className="flex min-h-0 min-w-0 flex-1 flex-col gap-1.5"
        >
          {roomState.phase === 'DRAWING' && roomState.currentCategory && (
            <div className="flex shrink-0 justify-center md:hidden">
              <CategoryPill category={roomState.currentCategory} />
            </div>
          )}
          <div className="relative flex min-h-0 flex-1 items-center justify-center">
            <DrawingCanvas
              actions={actions}
              ghostActions={ghostActions}
              remoteActiveStrokes={remoteActiveStrokes}
              activeTool={activeTool}
              activeColor={activeColor}
              brushSize={brushSize}
              brushStyle={brushStyle}
              sabotageTimers={sabotageTimers}
              now={estimatedServerNow}
              readOnly={!isDrawer || roomState.phase !== 'DRAWING'}
              isDrawer={isDrawer}
              isBotDrawer={Boolean(drawerPlayer?.isBot)}
              currentPlayerId={playerId}
              hijackedById={roomState.hijackedById}
              hijackedByName={roomState.hijackedByName}
              roombaState={roomState.roombaState}
              roomCode={roomState.roomCode}
              replayConfig={replayConfig}
              onCommitAction={handleCommitAction}
              onStrokeBatch={
                roomState.phase === 'DRAWING' && (isDrawer || isHijacker)
                  ? handleStrokeBatch
                  : undefined
              }
              onPruneExpiredGhosts={handlePruneExpiredGhosts}
              onSquashRoomba={handleSquashRoomba}
            />

            {/* LOBBY Overlay (Invite + Host Settings + Start) */}
            {roomState.phase === 'LOBBY' && (
              <div className="absolute inset-0 z-30 flex items-center justify-center p-2 sm:p-3">
                <div className="w-full max-w-xl rounded-2xl border-[2.5px] border-[#18181B] bg-[#FFFDF7] p-3.5 shadow-[6px_6px_0px_#18181B] sm:p-5">
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-[195px_1fr]">
                    {/* Left: Room Code + Copy Invite */}
                    <div className="flex flex-col items-center justify-between rounded-xl border-2 border-[#18181B] bg-[#F4EFE6] p-3 text-center">
                      <div className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#18181B] bg-[#BFDBFE] px-2.5 py-0.5 font-display text-[11px] font-bold text-[#18181B] uppercase">
                        <Users className="h-3 w-3 stroke-[2.5]" />
                        {roomState.isPrivate ? 'Private' : 'Public'} •{' '}
                        {roomState.players.length}/
                        {roomState.roomSettings.maxPlayers}
                      </div>

                      <div className="my-2 rounded-xl border-2 border-[#18181B] bg-[#FEF08A] px-3.5 py-1.5 font-mono text-2xl font-bold tracking-[0.2em] text-[#18181B] shadow-[2px_2px_0px_#18181B]">
                        {roomState.roomCode}
                      </div>

                      {!roomState.isPrivate && roomState.players.length < 3 && (
                        <span className="mb-2 font-sans text-[11px] font-bold text-[#3B4CCA]">
                          Bots joining shortly...
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={handleCopyInvite}
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl border-2 border-[#18181B] bg-[#FFFDF7] px-3 py-2 font-display text-xs font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B] transition-all hover:bg-[#FEF08A] active:translate-y-0.5"
                      >
                        {copiedInvite ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[#16A34A] stroke-[2.75]" />
                            Copied!
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copy Link
                          </>
                        )}
                      </button>
                    </div>

                    {/* Center/Right: Host Room Settings */}
                    <div className="flex flex-col justify-between gap-2.5 rounded-xl border-2 border-[#18181B] bg-[#F4EFE6] p-3">
                      <div className="flex items-center justify-between">
                        <span className="font-display text-xs font-bold text-[#18181B] uppercase">
                          Match Rules
                        </span>
                        {!isHost && (
                          <span className="rounded-md border border-[#18181B] bg-[#FFFDF7] px-1.5 py-0.5 font-sans text-[10px] font-bold text-zinc-600">
                            Host only
                          </span>
                        )}
                      </div>

                      {/* Max Players */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-sans text-xs font-bold text-[#18181B]">
                          Players
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {MAX_PLAYERS_OPTIONS.map((cap) => {
                            const selected =
                              roomState.roomSettings.maxPlayers === cap;
                            return (
                              <button
                                key={cap}
                                type="button"
                                disabled={!isHost}
                                onClick={() =>
                                  handleUpdateRoomSettings({ maxPlayers: cap })
                                }
                                className={`min-w-[28px] rounded-lg border-2 border-[#18181B] px-2 py-0.5 font-display text-xs font-bold transition-all ${
                                  selected
                                    ? 'bg-[#FACC15] text-[#18181B] shadow-[2px_2px_0px_#18181B]'
                                    : 'bg-[#FFFDF7] text-zinc-700 hover:bg-[#FEF08A]'
                                } disabled:cursor-default`}
                              >
                                {cap}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Rounds */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-sans text-xs font-bold text-[#18181B]">
                          Rounds
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {TOTAL_ROUNDS_OPTIONS.map((rnd) => {
                            const selected =
                              roomState.roomSettings.totalRounds === rnd;
                            return (
                              <button
                                key={rnd}
                                type="button"
                                disabled={!isHost}
                                onClick={() =>
                                  handleUpdateRoomSettings({ totalRounds: rnd })
                                }
                                className={`min-w-[28px] rounded-lg border-2 border-[#18181B] px-2 py-0.5 font-display text-xs font-bold transition-all ${
                                  selected
                                    ? 'bg-[#5EEAD4] text-[#18181B] shadow-[2px_2px_0px_#18181B]'
                                    : 'bg-[#FFFDF7] text-zinc-700 hover:bg-[#CCFBF1]'
                                } disabled:cursor-default`}
                              >
                                {rnd}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Difficulty Filters */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-sans text-xs font-bold text-[#18181B]">
                          Tiers
                        </span>
                        <div className="flex flex-wrap items-center justify-end gap-1">
                          {DIFFICULTY_OPTIONS.map((diff) => {
                            const active =
                              roomState.roomSettings.allowedDifficulties.includes(
                                diff.key
                              );
                            const isLastActive =
                              active &&
                              roomState.roomSettings.allowedDifficulties
                                .length === 1;
                            return (
                              <button
                                key={diff.key}
                                type="button"
                                disabled={!isHost || isLastActive}
                                aria-pressed={active}
                                onClick={() => handleToggleDifficultyTier(diff.key)}
                                className={`rounded-lg border-2 border-[#18181B] px-2 py-0.5 font-display text-[11px] font-bold transition-all ${
                                  active
                                    ? `${diff.bgClass} text-[#18181B] shadow-[2px_2px_0px_#18181B]`
                                    : 'bg-[#FFFDF7] text-zinc-400 line-through opacity-75 hover:opacity-100'
                                } ${
                                  isHost && !isLastActive
                                    ? 'cursor-pointer active:translate-y-0.5'
                                    : 'cursor-default'
                                }`}
                              >
                                {diff.label}
                              </button>
                            );
                          })}

                          {isHost && (
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateRoomSettings({
                                  allowedDifficulties: [
                                    'easy',
                                    'medium',
                                    'hard',
                                  ],
                                })
                              }
                              className={`rounded-lg border-2 border-[#18181B] px-2 py-0.5 font-display text-[11px] font-bold transition-all active:translate-y-0.5 ${
                                roomState.roomSettings.allowedDifficulties
                                  .length === 3
                                  ? 'bg-[#C4B5FD] text-[#18181B] shadow-[2px_2px_0px_#18181B]'
                                  : 'bg-[#FFFDF7] text-[#18181B] hover:bg-[#DDD6FE]'
                              }`}
                            >
                              All
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Bottom: Big Start Game Button */}
                  <div className="mt-3.5">
                    {isHost ? (
                      <button
                        type="button"
                        disabled={
                          roomState.players.filter((p) => p.connected).length < 2
                        }
                        onClick={() => {
                          unlockAudio();
                          getSocket().emit('game:start');
                        }}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border-[2.5px] border-[#18181B] bg-[#FACC15] px-4 py-3 font-display text-sm font-bold text-[#18181B] uppercase shadow-[4px_4px_0px_#18181B] transition-all hover:bg-[#FDE047] active:translate-y-1 active:shadow-[1px_1px_0px_#18181B] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Play className="h-4 w-4 fill-current" />
                        {roomState.players.filter((p) => p.connected).length < 2
                          ? 'Need 2+ Players to Start'
                          : 'Start Game'}
                      </button>
                    ) : (
                      <div className="rounded-xl border-2 border-[#18181B] bg-[#F4EFE6] px-3 py-2.5 text-center font-sans text-xs font-bold text-zinc-700">
                        Waiting for host to start...
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* CATEGORY_VOTE Overlay (10s Group Vote) */}
            {roomState.phase === 'CATEGORY_VOTE' && (
              <div className="fixed inset-x-2 top-16 bottom-3 z-40 flex items-center justify-center sm:absolute sm:inset-0 sm:z-30 sm:bg-[#18181B]/40 sm:p-3">
                <div className="flex max-h-full w-full max-w-2xl flex-col rounded-2xl border-[2.5px] border-[#18181B] bg-[#FFFDF7] p-3 shadow-[6px_6px_0px_#18181B] sm:p-4">
                  {/* Vote Header + 10s Countdown Bar */}
                  <div className="mb-2.5 flex shrink-0 flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-bold text-[#18181B] uppercase sm:text-base">
                        Vote Match Category
                      </span>
                      <span className="rounded-full border-2 border-[#18181B] bg-[#FACC15] px-2.5 py-0.5 font-display text-xs font-bold text-[#18181B] tabular-nums shadow-[2px_2px_0px_#18181B]">
                        {phaseSecondsLeft ?? 10}s
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full border-2 border-[#18181B] bg-[#F4EFE6]">
                      <div
                        style={{
                          width: `${
                            roomState.phaseEndsAt
                              ? Math.min(
                                  100,
                                  Math.max(
                                    0,
                                    ((roomState.phaseEndsAt -
                                      estimatedServerNow) /
                                      CATEGORY_VOTE_DURATION_MS) *
                                      100
                                  )
                                )
                              : 0
                          }%`,
                        }}
                        className="h-full bg-[#8B5CF6] transition-[width] duration-100 linear"
                      />
                    </div>
                  </div>

                  {/* 10 Categories + Random Mix Grid (always displays icon + full readable name on mobile) */}
                  <div className="grid auto-rows-max grid-cols-2 gap-1.5 overflow-y-auto pr-0.5 sm:grid-cols-3 md:grid-cols-4 sm:gap-2">
                    {VOTE_CATEGORY_CHOICES.map((choice) => {
                      const Icon = CATEGORY_ICONS[choice] ?? Sparkles;
                      const accent = CATEGORY_ACCENTS[choice] ?? '#8B5CF6';
                      const myVote = roomState.categoryVotes[playerId];
                      const isSelected = myVote === choice;
                      const voters = roomState.players.filter(
                        (p) => roomState.categoryVotes[p.id] === choice
                      );
                      const isRandom = choice === 'Random Mix';

                      return (
                        <button
                          key={choice}
                          type="button"
                          onClick={() =>
                            getSocket().emit('room:voteCategory', {
                              category: choice,
                            })
                          }
                          className={`relative flex min-h-[76px] shrink-0 flex-col items-center justify-center gap-1 rounded-xl border-2 border-[#18181B] px-2 pt-3 pb-2 text-center transition-all active:translate-y-0.5 sm:min-h-[84px] ${
                            isSelected
                              ? 'bg-[#FEF08A] shadow-[3px_3px_0px_#18181B]'
                              : isRandom
                                ? 'bg-[#EDE9FE] shadow-[2px_2px_0px_#18181B] hover:bg-[#DDD6FE]'
                                : 'bg-[#F4EFE6] shadow-[2px_2px_0px_#18181B] hover:bg-[#FFFDF7]'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            style={{ backgroundColor: accent }}
                            className="absolute inset-x-0 top-0 h-1.5 rounded-t-[10px] border-b border-[#18181B]"
                          />
                          <span
                            style={{ backgroundColor: accent }}
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-[#18181B] text-white shadow-[1px_1px_0px_#18181B]"
                          >
                            <Icon className="h-4 w-4 stroke-[2.5]" />
                          </span>
                          <span className="block w-full break-words font-display text-[11px] leading-tight font-bold text-[#18181B] sm:text-xs">
                            {choice}
                          </span>

                          {/* Voter avatar dots */}
                          {voters.length > 0 && (
                            <div className="flex flex-wrap items-center justify-center gap-0.5">
                              {voters.map((v) => (
                                <span
                                  key={v.id}
                                  title={v.name}
                                  className="flex h-4.5 w-4.5 items-center justify-center rounded-full border border-[#18181B] bg-[#FFFDF7] text-[10px]"
                                >
                                  {v.avatar || '🎨'}
                                </span>
                              ))}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* WORD_SELECT Overlay */}
            {roomState.phase === 'WORD_SELECT' && (
              <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#18181B]/35 p-3">
                {isDrawer ? (
                  <div className="w-full max-w-lg rounded-2xl border-[2.5px] border-[#18181B] bg-[#FFFDF7] p-4 text-center shadow-[6px_6px_0px_#18181B]">
                    {(wordSelectCategory ||
                      roomState.currentCategory ||
                      roomState.matchCategory) && (
                      <div className="mb-2.5 inline-flex items-center gap-1.5 rounded-xl border-2 border-[#18181B] bg-[#C4B5FD] px-3.5 py-1 font-display text-xs font-bold tracking-wide text-[#18181B] uppercase shadow-[2px_2px_0px_#18181B]">
                        <Sparkles className="h-3.5 w-3.5 stroke-[2.5]" />
                        Category:{' '}
                        {wordSelectCategory ??
                          roomState.currentCategory ??
                          roomState.matchCategory}
                      </div>
                    )}

                    <div className="mb-3 font-display text-sm font-bold text-[#18181B] uppercase">
                      Pick a Word ({phaseSecondsLeft ?? 7}s)
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      {wordOptions.map((opt) => {
                        const cardColor =
                          opt.difficulty === 'Easy'
                            ? 'bg-[#86EFAC] hover:bg-[#4ADE80]'
                            : opt.difficulty === 'Medium'
                              ? 'bg-[#FDE047] hover:bg-[#FACC15]'
                              : 'bg-[#FDA4AF] hover:bg-[#FB7185]';

                        return (
                          <button
                            key={opt.word}
                            type="button"
                            onClick={() =>
                              getSocket().emit('game:selectWord', {
                                word: opt.word,
                              })
                            }
                            className={`flex flex-col items-center justify-between gap-1.5 rounded-xl border-[2.5px] border-[#18181B] px-3 py-3.5 shadow-[4px_4px_0px_#18181B] transition-all hover:-translate-y-0.5 active:translate-y-1 active:shadow-[1px_1px_0px_#18181B] ${cardColor}`}
                          >
                            <span className="rounded-full border-[1.5px] border-[#18181B] bg-[#FFFDF7] px-2.5 py-0.5 font-display text-[10px] font-bold text-[#18181B] uppercase">
                              {opt.difficulty}
                            </span>
                            <span className="font-display text-base font-bold text-[#18181B] uppercase">
                              {opt.word}
                            </span>
                            <span className="rounded-lg border-[1.5px] border-[#18181B] bg-[#FFFDF7] px-2 py-0.5 font-display text-xs font-bold text-[#18181B]">
                              +{opt.points ?? 100} pts
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border-[2.5px] border-[#18181B] bg-[#FFFDF7] px-6 py-4 text-center shadow-[5px_5px_0px_#18181B]">
                    {roomState.currentCategory && (
                      <div className="mb-2 flex justify-center">
                        <CategoryPill category={roomState.currentCategory} />
                      </div>
                    )}
                    <p className="font-display text-base font-bold text-[#18181B] uppercase">
                      {drawerPlayer?.name ?? 'Drawer'} picking...
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* ROUND_END Recap Card */}
            {roomState.phase === 'ROUND_END' && roomState.roundEndSummary && (
              <div className="pointer-events-none absolute right-3 bottom-3 left-3 z-30 flex flex-col gap-1.5 rounded-xl border-[2.5px] border-[#18181B] bg-[#FFFDF7] p-2.5 shadow-[4px_4px_0px_#18181B]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-xs font-bold text-[#18181B] uppercase sm:text-sm">
                    Word:{' '}
                    <span className="rounded border border-[#18181B] bg-[#FACC15] px-1.5 py-0.5">
                      {roomState.roundEndSummary.secretWord.toUpperCase()}
                    </span>
                  </span>
                  <span className="rounded-full border border-[#18181B] bg-[#FEF08A] px-2 py-0.5 font-display text-[11px] font-bold text-[#18181B] uppercase">
                    Next turn in {phaseSecondsLeft ?? 0}s
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {roomState.roundEndSummary.underFireBonus && (
                    <span className="rounded-lg border-[1.5px] border-[#18181B] bg-[#FDBA74] px-2 py-0.5 font-display text-[11px] font-bold text-[#18181B]">
                      🔥 Under Fire +50
                    </span>
                  )}
                  {roomState.roundEndSummary.rushHourBonus && (
                    <span className="rounded-lg border-[1.5px] border-[#18181B] bg-[#FCA5A5] px-2 py-0.5 font-display text-[11px] font-bold text-[#18181B]">
                      ⏱️ Rush Clutch +50
                    </span>
                  )}
                  {roomState.roundEndSummary.roundScores
                    .filter((s) => s.roundPoints > 0)
                    .map((s) => (
                      <span
                        key={s.playerId}
                        className="rounded-lg border-[1.5px] border-[#18181B] bg-[#86EFAC] px-2 py-0.5 font-sans text-[11px] font-bold text-[#18181B]"
                      >
                        {s.name} +{s.roundPoints}
                      </span>
                    ))}
                </div>
              </div>
            )}

            {/* GAME_OVER Podium Overlay */}
            {roomState.phase === 'GAME_OVER' && (() => {
              const myProg = roomState.gameOverProgression?.[playerId] ?? null;
              const showMythicConfetti =
                equipped.aura === 'aura-mythic' ||
                myProg?.newLevel === 50 ||
                sortedPodium.some((p) => p.equipped?.aura === 'aura-mythic');

              return (
                <div className="absolute inset-0 z-30 flex items-center justify-center overflow-hidden bg-[#18181B]/45 p-3">
                  {showMythicConfetti && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 overflow-hidden"
                    >
                      {[
                        { left: '8%', bg: '#FACC15', delay: '0s' },
                        { left: '18%', bg: '#EC4899', delay: '0.4s' },
                        { left: '29%', bg: '#38BDF8', delay: '0.8s' },
                        { left: '42%', bg: '#22C55E', delay: '0.2s' },
                        { left: '54%', bg: '#F97316', delay: '1.1s' },
                        { left: '66%', bg: '#A855F7', delay: '0.6s' },
                        { left: '78%', bg: '#FACC15', delay: '1.4s' },
                        { left: '90%', bg: '#EC4899', delay: '0.9s' },
                      ].map((piece, idx) => (
                        <span
                          key={idx}
                          style={{
                            left: piece.left,
                            backgroundColor: piece.bg,
                            animationDelay: piece.delay,
                          }}
                          className="animate-confetti-fall absolute -top-4 h-3 w-2 rounded-sm border border-[#18181B]"
                        />
                      ))}
                    </div>
                  )}

                  <div className="relative max-h-full w-full max-w-md overflow-y-auto rounded-2xl border-[2.5px] border-[#18181B] bg-[#FFFDF7] p-4 text-center shadow-[6px_6px_0px_#18181B] sm:p-5">
                    <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[#18181B] bg-[#FACC15] text-[#18181B] shadow-[3px_3px_0px_#18181B]">
                      <Trophy className="h-5 w-5 stroke-[2.5]" />
                    </div>
                    <h2 className="font-display text-xl font-bold text-[#18181B] uppercase sm:text-2xl">
                      Match Podium
                    </h2>

                    <div className="my-3 space-y-1.5 text-left">
                      {sortedPodium.slice(0, 5).map((p, idx) => (
                        <div
                          key={p.id}
                          className={`flex items-center justify-between rounded-xl border-2 border-[#18181B] px-3 py-1.5 shadow-[2px_2px_0px_#18181B] ${
                            idx === 0 ? 'bg-[#FEF08A]' : 'bg-[#F4EFE6]'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className={`rounded-md border border-[#18181B] px-1.5 py-0.5 font-display text-xs font-bold ${
                                idx === 0 ? 'bg-[#FACC15]' : 'bg-white'
                              }`}
                            >
                              #{idx + 1}
                            </span>
                            {idx === 0 && (
                              <Crown className="h-4 w-4 fill-[#FACC15] text-[#18181B]" />
                            )}
                            <span className="font-sans text-sm font-bold text-[#18181B]">
                              {p.name}
                            </span>
                          </div>
                          <span className="font-display text-sm font-bold text-[#3B4CCA] tabular-nums">
                            {p.score} pts
                          </span>
                        </div>
                      ))}
                    </div>

                    {myProg && (
                      <GameOverXpPanel
                        progression={myProg}
                        onOpenLocker={() => setLockerOpen(true)}
                      />
                    )}

                    {isHost ? (
                      <button
                        type="button"
                        onClick={() => {
                          unlockAudio();
                          getSocket().emit('game:playAgain');
                        }}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border-[2.5px] border-[#18181B] bg-[#5EEAD4] px-4 py-2.5 font-display text-sm font-bold text-[#18181B] uppercase shadow-[4px_4px_0px_#18181B] transition-all hover:bg-[#99F6E4] active:translate-y-1 active:shadow-[1px_1px_0px_#18181B]"
                      >
                        <RotateCcw className="h-4 w-4 stroke-[2.5]" />
                        Play Again
                      </button>
                    ) : (
                      <p className="font-sans text-xs font-bold text-zinc-600">
                        Waiting for host to start a rematch...
                      </p>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Bottom of Center Column: Drawer Tools (+ Quick Test Sabotage in bot rooms) OR Sabotage Deck during DRAWING */}
          {roomState.phase === 'DRAWING' && (
            <div className="flex shrink-0 flex-col gap-1.5">
              {isDrawer &&
                (roomState.players.some((p) => p.isBot) ||
                  roomState.players.filter((p) => !p.isBot).length <= 1) && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowSelfTestBar((v) => !v)}
                      className={`inline-flex items-center gap-1 rounded-lg border-2 border-[#18181B] px-2.5 py-0.5 font-display text-[11px] font-bold shadow-[2px_2px_0px_#18181B] transition-all active:translate-y-0.5 ${
                        showSelfTestBar
                          ? 'bg-[#F472B6] text-[#18181B]'
                          : 'bg-[#FFFDF7] text-[#18181B] hover:bg-[#FEF08A]'
                      }`}
                    >
                      <FlaskConical className="h-3 w-3 stroke-[2.5]" />
                      Test Sabotage
                    </button>

                    {showSelfTestBar &&
                      SABOTAGE_LIST.map((sab) => {
                        const active =
                          sabotageTimers[sab.id] > estimatedServerNow;
                        return (
                          <button
                            key={sab.id}
                            type="button"
                            onClick={() =>
                              getSocket().emit('sabotage:testSelf', {
                                sabotageId: sab.id,
                              })
                            }
                            style={{
                              backgroundColor: active
                                ? sab.accentColor
                                : '#FFFDF7',
                              color: active ? '#FFFFFF' : '#18181B',
                            }}
                            className="rounded-lg border-2 border-[#18181B] px-2 py-0.5 font-display text-[11px] font-bold shadow-[2px_2px_0px_#18181B] transition-all active:translate-y-0.5"
                          >
                            {sab.shortLabel}
                          </button>
                        );
                      })}
                  </div>
                )}

              {isDrawer ? (
                <DrawingToolbar
                  variant="dock"
                  activeTool={activeTool}
                  activeColor={activeColor}
                  brushSize={brushSize}
                  brushStyle={brushStyle}
                  playerLevel={playerLevel}
                  isChonkyBrush={isChonkyBrush}
                  canUndo={canUndo}
                  canClear={canClear}
                  onSelectTool={setActiveTool}
                  onSelectColor={setActiveColor}
                  onSelectSize={setBrushSize}
                  onSelectBrushStyle={setBrushStyle}
                  onUndo={handleUndo}
                  onClear={handleClear}
                />
              ) : (
                <SabotageBar
                  hand={dealtHand}
                  dealNonce={handDealNonce}
                  inkCoins={currentPlayer?.inkCoins ?? 0}
                  sabotageTimers={sabotageTimers}
                  cooldownEndsAt={roomState.sabotageCooldownEndsAt}
                  now={estimatedServerNow}
                  onTriggerCard={handleTriggerCard}
                />
              )}
            </div>
          )}
        </section>

        {/* Right/Bottom: Live Guess & Chaos Feed */}
        <div className="shrink-0 lg:flex">
          <ChatPanel
            messages={messages}
            isDrawer={isDrawer}
            hasGuessed={Boolean(currentPlayer?.hasGuessed)}
            isDrawingPhase={roomState.phase === 'DRAWING'}
            onSendGuess={handleSendGuess}
          />
        </div>
      </main>

      <ProfileLockerModal
        isOpen={lockerOpen}
        xp={playerXp}
        equipped={equipped}
        saveKey={savedKey}
        onUpdateEquipped={handleUpdateEquipped}
        onExportSaveKey={handleExportSaveKey}
        onImportSaveKey={handleImportSaveKey}
        onClose={() => setLockerOpen(false)}
      />
    </div>
  );
}
