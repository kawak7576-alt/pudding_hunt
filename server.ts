import dotenv from 'dotenv';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import crypto from 'crypto';
import { buildProjectZipBuffer } from './server/zipBuilder.ts';
import {
  SHARED_LOCATION_IDS,
  getLocationName,
  getLocationsForPlayerCount,
  getPrivateLocationIds,
} from './shared/gameTypes.ts';
import type {
  AbilityLogEntry,
  ClientRoomState,
  ClientToServerMessage,
  ExplorationRecord,
  ExplorationSlot,
  FinalReport,
  GamePhase,
  LocationId,
  PhaseResolutionBanner,
  PlayMode,
  PlayerCount,
  RoleId,
  RoundScoreRow,
  ServerToClientMessage,
  TensaiCheckItem,
} from './shared/gameTypes.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface ServerPlayer {
  id: string;
  token: string;
  name: string;
  slotIndex: number;
  isHost: boolean;
  totalScore: number;
  connected: boolean;
  role: RoleId | null;
  hasConfirmedStep1: boolean;
  hasCompletedNight: boolean;
  hasConfirmedConfessionStep: boolean;
  tensaiMode: 'private_room' | 'shared_two' | null;
  tensaiResults: TensaiCheckItem[] | null;
  hanakikiResult: 'shared' | 'private' | null;
  currentVote: string | null;
  hasAckPhaseResult: boolean;
}

interface ServerRoom {
  roomCode: string;
  playMode: PlayMode;
  playerCount: PlayerCount;
  confessionModeEnabled: boolean;
  hasConfessed: boolean;
  confessedCulpritId: string | null;
  roundNumber: number;
  phase: GamePhase;
  phaseStartedAt: number;
  players: ServerPlayer[];
  missingRole: RoleId | null;
  initialPuddingLocationId: LocationId | null;
  puddingLocationId: LocationId | null;
  explorations: ExplorationRecord[];
  isRevote: boolean;
  voteCandidates: string[];
  pendingResult: PhaseResolutionBanner | null;
  arrestedPlayerId: string | null;
  finalVoteMethod: 'vote' | 'revote' | 'no_arrest' | 'confession' | null;
  finalVoteCounts: Record<string, number>;
  finalReport: FinalReport | null;
  lastActivityAt: number;
}

interface SocketMeta {
  ws: WebSocket;
  roomCode: string | null;
  playerId: string | null;
  isPassController: boolean;
}

const rooms = new Map<string, ServerRoom>();
const socketMetas = new Map<WebSocket, SocketMeta>();

function generateRoomCode(): string {
  const twoDigitNonZero: string[] = [];
  for (let n = 10; n <= 99; n++) {
    const code = String(n);
    if (!rooms.has(code)) twoDigitNonZero.push(code);
  }
  if (twoDigitNonZero.length > 0) {
    return twoDigitNonZero[Math.floor(Math.random() * twoDigitNonZero.length)];
  }
  for (let n = 0; n <= 9; n++) {
    const code = String(n).padStart(2, '0');
    if (!rooms.has(code)) return code;
  }
  return String(Math.floor(100 + Math.random() * 900));
}

function generateId(): string {
  return crypto.randomBytes(6).toString('hex');
}

function generateToken(): string {
  return crypto.randomBytes(16).toString('hex');
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function sendMsg(ws: WebSocket, msg: ServerToClientMessage): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function createServerPlayer(slotIndex: number, name: string, isHost: boolean): ServerPlayer {
  return {
    id: generateId(),
    token: generateToken(),
    name,
    slotIndex,
    isHost,
    totalScore: 0,
    connected: true,
    role: null,
    hasConfirmedStep1: false,
    hasCompletedNight: false,
    hasConfirmedConfessionStep: false,
    tensaiMode: null,
    tensaiResults: null,
    hanakikiResult: null,
    currentVote: null,
    hasAckPhaseResult: false,
  };
}

function filterCandidatesForViewer(
  room: ServerRoom,
  viewer: ServerPlayer,
  candidates: string[]
): string[] {
  if (
    room.phase === 'STEP3_MORNING' ||
    room.phase === 'STEP4_NOON' ||
    room.phase === 'STEP5_EVENING'
  ) {
    const ownRoomId = `room_${viewer.slotIndex}`;
    return candidates.filter((c) => c !== ownRoomId);
  }
  if (room.phase === 'STEP6_FINAL_VOTE') {
    return candidates.filter((c) => c !== viewer.id);
  }
  return candidates;
}

function buildClientState(room: ServerRoom, viewer: ServerPlayer): ClientRoomState {
  const activeExplorations = room.explorations.filter((e) => !e.invalidated);
  const exploredIds = activeExplorations.map((e) => e.locationId);
  const puddingFoundExp = activeExplorations.find((e) => e.foundPudding);
  const step1ReadyCount = room.players.filter((p) => {
    if (p.role === 'akugaki') {
      return p.hasConfirmedStep1 && room.puddingLocationId !== null;
    }
    return p.hasConfirmedStep1;
  }).length;

  const nightReadyCount = room.players.filter((p) => p.hasCompletedNight).length;
  const confessionAckCount = room.players.filter((p) => p.hasAckPhaseResult).length;

  const isVotingPhase =
    room.phase === 'STEP3_MORNING' ||
    room.phase === 'STEP4_NOON' ||
    room.phase === 'STEP5_EVENING' ||
    room.phase === 'STEP6_FINAL_VOTE';

  const votingActive = isVotingPhase && room.pendingResult === null;
  const votedPlayerIds = room.players
    .filter((p) => p.currentVote !== null)
    .map((p) => p.id);
  const votedCount = votedPlayerIds.length;

  const isExplorationPhase =
    room.phase === 'STEP3_MORNING' ||
    room.phase === 'STEP4_NOON' ||
    room.phase === 'STEP5_EVENING';

  const voteCountsByTarget: Record<string, number> = {};
  if (isExplorationPhase) {
    if (room.pendingResult?.kind === 'exploration') {
      for (const item of room.pendingResult.voteBreakdown) {
        voteCountsByTarget[item.targetId] = item.count;
      }
    } else if (room.playMode === 'online') {
      for (const p of room.players) {
        if (p.currentVote) {
          voteCountsByTarget[p.currentVote] = (voteCountsByTarget[p.currentVote] || 0) + 1;
        }
      }
    }
  }

  const secretHidden =
    viewer.role === 'akugaki'
      ? room.hasConfessed
        ? room.initialPuddingLocationId
        : room.puddingLocationId
      : null;

  return {
    roomCode: room.roomCode,
    playMode: room.playMode,
    playerCount: room.playerCount,
    confessionModeEnabled: room.confessionModeEnabled,
    hasConfessed: room.hasConfessed,
    confessedCulpritId: room.hasConfessed ? room.confessedCulpritId : null,
    confessionAckCount,
    roundNumber: room.roundNumber,
    phase: room.phase,
    phaseStartedAt: room.phaseStartedAt,
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      slotIndex: p.slotIndex,
      isHost: p.isHost,
      totalScore: p.totalScore,
      connected: p.connected,
    })),
    myPlayerId: viewer.id,
    mySecret: {
      role: viewer.role,
      hiddenLocationId: secretHidden,
      hasConfirmedStep1: viewer.hasConfirmedStep1,
      hasCompletedNight: viewer.hasCompletedNight,
      hasConfirmedConfessionStep: viewer.hasConfirmedConfessionStep,
      tensaiMode: viewer.tensaiMode,
      tensaiResults: viewer.tensaiResults,
      hanakikiResult: viewer.hanakikiResult,
      myVoteTarget: viewer.currentVote,
      hasAckPhaseResult: viewer.hasAckPhaseResult,
    },
    step1ReadyCount,
    nightReadyCount,
    explorations: room.explorations,
    exploredLocationIds: exploredIds,
    puddingFoundSoFar: Boolean(puddingFoundExp),
    puddingFoundLocationId: puddingFoundExp ? puddingFoundExp.locationId : null,
    voting: {
      active: votingActive,
      isRevote: room.isRevote,
      candidates: filterCandidatesForViewer(room, viewer, room.voteCandidates),
      votedCount,
      totalVoters: room.players.length,
      votedPlayerIds,
      voteCountsByTarget,
    },
    pendingResult: room.pendingResult,
    finalReport: room.phase === 'STEP7_RESULTS' ? room.finalReport : null,
  };
}

function broadcastRoom(room: ServerRoom): void {
  room.lastActivityAt = Date.now();
  for (const meta of socketMetas.values()) {
    if (meta.roomCode !== room.roomCode) continue;
    if (room.playMode === 'pass_and_play' && meta.isPassController) {
      const passStates: Record<string, ClientRoomState> = {};
      for (const p of room.players) {
        passStates[p.id] = buildClientState(room, p);
      }
      const primary = room.players[0];
      sendMsg(meta.ws, {
        type: 'state_sync',
        state: buildClientState(room, primary),
        passStates,
      });
    } else if (meta.playerId) {
      const player = room.players.find((p) => p.id === meta.playerId);
      if (player) {
        sendMsg(meta.ws, {
          type: 'state_sync',
          state: buildClientState(room, player),
        });
      }
    }
  }
}

function startRound(room: ServerRoom): void {
  room.roundNumber += 1;
  room.phase = 'STEP1_ROLE_AND_HIDE';
  room.phaseStartedAt = Date.now();
  room.hasConfessed = false;
  room.confessedCulpritId = null;
  room.initialPuddingLocationId = null;
  room.puddingLocationId = null;
  room.explorations = [];
  room.isRevote = false;
  room.voteCandidates = [];
  room.pendingResult = null;
  room.arrestedPlayerId = null;
  room.finalVoteMethod = null;
  room.finalVoteCounts = {};
  room.finalReport = null;

  let chosenCitizens: RoleId[];
  let missingRole: RoleId;

  if (room.playerCount === 4) {
    const citizenPool: RoleId[] = shuffle(['shonen', 'shonen', 'tensai', 'hanakiki']);
    chosenCitizens = citizenPool.slice(0, 3);
    missingRole = citizenPool[3];
  } else {
    const citizenPool: RoleId[] = shuffle(['shonen', 'tensai', 'hanakiki']);
    chosenCitizens = citizenPool.slice(0, 2);
    missingRole = citizenPool[2];
  }

  room.missingRole = missingRole;
  const dealtRoles = shuffle<RoleId>(['akugaki', ...chosenCitizens]);

  room.players.forEach((p, idx) => {
    p.role = dealtRoles[idx];
    p.hasConfirmedStep1 = false;
    p.hasCompletedNight = false;
    p.hasConfirmedConfessionStep = false;
    p.tensaiMode = null;
    p.tensaiResults = null;
    p.hanakikiResult = null;
    p.currentVote = null;
    p.hasAckPhaseResult = false;
  });
}

function enterNightPhase(room: ServerRoom): void {
  room.phase = 'STEP2_NIGHT';
  room.phaseStartedAt = Date.now();
  room.players.forEach((p) => {
    p.hasCompletedNight = false;
    p.tensaiMode = null;
    p.tensaiResults = null;
    p.hanakikiResult = null;
  });
}

function enterExplorationPhase(
  room: ServerRoom,
  phase: 'STEP3_MORNING' | 'STEP4_NOON' | 'STEP5_EVENING'
): void {
  room.phase = phase;
  room.phaseStartedAt = Date.now();
  room.isRevote = false;
  room.pendingResult = null;

  const exploredSet = new Set(
    room.explorations.filter((e) => !e.invalidated).map((e) => e.locationId)
  );
  if (phase === 'STEP3_MORNING' || phase === 'STEP4_NOON') {
    room.voteCandidates = SHARED_LOCATION_IDS.filter((id) => !exploredSet.has(id));
  } else {
    room.voteCandidates = getLocationsForPlayerCount(room.playerCount)
      .map((l) => l.id)
      .filter((id) => !exploredSet.has(id));
  }

  room.players.forEach((p) => {
    p.currentVote = null;
    p.hasAckPhaseResult = false;
  });
}

function enterConfessionDecisionPhase(room: ServerRoom): void {
  room.phase = 'STEP3B_CONFESSION_DECISION';
  room.phaseStartedAt = Date.now();
  room.pendingResult = null;
  room.players.forEach((p) => {
    p.hasConfirmedConfessionStep = false;
    p.currentVote = null;
    p.hasAckPhaseResult = false;
  });
}

function enterFinalVotePhase(room: ServerRoom): void {
  room.phase = 'STEP6_FINAL_VOTE';
  room.phaseStartedAt = Date.now();
  room.isRevote = false;
  room.pendingResult = null;
  room.voteCandidates = room.players.map((p) => p.id);
  room.players.forEach((p) => {
    p.currentVote = null;
    p.hasAckPhaseResult = false;
  });
}

function finalizeGameResults(room: ServerRoom): void {
  room.phase = 'STEP7_RESULTS';
  room.phaseStartedAt = Date.now();
  room.pendingResult = null;

  const culprit = room.players.find((p) => p.role === 'akugaki')!;
  const culpritRoomId = `room_${culprit.slotIndex}` as LocationId;
  const puddingLocationId = room.puddingLocationId!;
  const initialPuddingLocationId = room.initialPuddingLocationId!;
  const puddingFound = room.explorations.some((e) => !e.invalidated && e.foundPudding);
  const culpritArrested = room.hasConfessed ? true : room.arrestedPlayerId === culprit.id;
  const hiddenInOwnRoom = puddingLocationId === culpritRoomId;

  let citizenDelta = 0;
  let culpritBaseDelta = 0;

  if (puddingFound && culpritArrested) {
    citizenDelta = 5;
    culpritBaseDelta = 1;
  } else if (puddingFound && !culpritArrested) {
    citizenDelta = 2;
    culpritBaseDelta = 3;
  } else if (!puddingFound && culpritArrested) {
    citizenDelta = 2;
    culpritBaseDelta = 2;
  } else {
    citizenDelta = -1;
    culpritBaseDelta = 2;
  }

  const culpritBonus = !room.hasConfessed && !culpritArrested && hiddenInOwnRoom ? 2 : 0;

  const scores: RoundScoreRow[] = room.players.map((p) => {
    const isCulprit = p.id === culprit.id;
    const roundDelta = isCulprit ? culpritBaseDelta : citizenDelta;
    const bonusDelta = isCulprit ? culpritBonus : 0;
    p.totalScore += roundDelta + bonusDelta;
    return {
      playerId: p.id,
      playerName: p.name,
      role: p.role!,
      roundDelta,
      bonusDelta,
      totalScore: p.totalScore,
    };
  });

  const abilityLogs: AbilityLogEntry[] = [];
  for (const p of room.players) {
    if (p.role === 'akugaki') {
      const summary = room.hasConfessed
        ? `最初に ${getLocationName(initialPuddingLocationId, room.players)} に隠した後、自白して ${getLocationName(puddingLocationId, room.players)} にランダム再配置`
        : `${getLocationName(puddingLocationId, room.players)} にプリンを隠した`;
      abilityLogs.push({
        playerId: p.id,
        playerName: p.name,
        role: 'akugaki',
        summary,
      });
    } else if (p.role === 'tensai') {
      const checks = (p.tensaiResults || [])
        .map(
          (r) =>
            `${getLocationName(r.locationId, room.players)}：${r.hasPudding ? 'プリンあり！' : 'なし'}`
        )
        .join(' ／ ');
      abilityLogs.push({
        playerId: p.id,
        playerName: p.name,
        role: 'tensai',
        summary: checks || '調査未実施',
      });
    } else if (p.role === 'hanakiki') {
      const smell =
        p.hanakikiResult === 'shared'
          ? '「共有スペース」からプリンの匂いを察知'
          : p.hanakikiResult === 'private'
            ? '「誰かの自室」からプリンの匂いを察知'
            : '調査未実施';
      abilityLogs.push({
        playerId: p.id,
        playerName: p.name,
        role: 'hanakiki',
        summary: smell,
      });
    } else if (p.role === 'shonen') {
      abilityLogs.push({
        playerId: p.id,
        playerName: p.name,
        role: 'shonen',
        summary: '特殊能力なし（話し合いと探索で推理）',
      });
    }
  }

  let outcomeHeadline = '';
  let outcomeSubtext = '';
  if (room.hasConfessed) {
    if (puddingFound) {
      outcomeHeadline = '悪ガキが自白 · プリン発見！';
      outcomeSubtext = '悪ガキが名乗り出て確保され、再配置されたプリンも見つかりました。';
    } else {
      outcomeHeadline = '悪ガキが自白 · プリン未発見！';
      outcomeSubtext = '悪ガキは確保できましたが、再配置されたプリンは見つかりませんでした。';
    }
  } else if (puddingFound && culpritArrested) {
    outcomeHeadline = '市民陣営の大勝利！';
    outcomeSubtext = 'プリンを取り戻し、悪ガキも見事に逮捕しました。';
  } else if (puddingFound && !culpritArrested) {
    outcomeHeadline = 'プリン発見・悪ガキ逃亡！';
    outcomeSubtext = 'プリンは見つかりましたが、悪ガキは逃げ切りました。';
  } else if (!puddingFound && culpritArrested) {
    outcomeHeadline = '悪ガキ逮捕・プリン未発見！';
    outcomeSubtext = '犯人は捕まえましたが、プリンは見つかりませんでした。';
  } else {
    outcomeHeadline = '悪ガキの完全勝利！';
    outcomeSubtext = 'プリンも見つからず、悪ガキも逃げ切りました。';
  }

  room.finalReport = {
    puddingLocationId,
    initialPuddingLocationId,
    hasConfessed: room.hasConfessed,
    confessionModeEnabled: room.confessionModeEnabled,
    missingRole: room.missingRole!,
    playerRoles: room.players.map((p) => ({
      playerId: p.id,
      playerName: p.name,
      slotIndex: p.slotIndex,
      role: p.role!,
    })),
    culpritId: culprit.id,
    arrestedPlayerId: room.arrestedPlayerId,
    culpritArrested,
    puddingFound,
    hiddenInOwnRoom,
    finalVoteMethod: room.finalVoteMethod || 'vote',
    finalVoteCounts: room.finalVoteCounts,
    abilityLogs,
    scores,
    outcomeHeadline,
    outcomeSubtext,
  };
}

function resolveCurrentVote(room: ServerRoom): void {
  const counts: Record<string, number> = {};
  for (const c of room.voteCandidates) {
    counts[c] = 0;
  }
  for (const p of room.players) {
    if (p.currentVote && counts[p.currentVote] !== undefined) {
      counts[p.currentVote] += 1;
    }
  }

  const maxVotes = Math.max(...Object.values(counts));
  const topCandidates = Object.entries(counts)
    .filter(([, count]) => count === maxVotes)
    .map(([id]) => id);

  if (room.phase === 'STEP6_FINAL_VOTE') {
    if (topCandidates.length > 1) {
      if (!room.isRevote) {
        room.isRevote = true;
        room.voteCandidates = topCandidates;
        room.players.forEach((p) => {
          p.currentVote = null;
        });
        return;
      } else {
        room.arrestedPlayerId = null;
        room.finalVoteMethod = 'no_arrest';
        room.finalVoteCounts = counts;
        finalizeGameResults(room);
        return;
      }
    } else {
      room.arrestedPlayerId = topCandidates[0];
      room.finalVoteMethod = room.isRevote ? 'revote' : 'vote';
      room.finalVoteCounts = counts;
      finalizeGameResults(room);
      return;
    }
  }

  let chosenLocationId: LocationId;
  let resolutionMethod: 'vote' | 'revote' | 'random';

  if (topCandidates.length > 1) {
    if (!room.isRevote) {
      room.isRevote = true;
      room.voteCandidates = topCandidates;
      room.players.forEach((p) => {
        p.currentVote = null;
      });
      return;
    } else {
      chosenLocationId = topCandidates[Math.floor(Math.random() * topCandidates.length)] as LocationId;
      resolutionMethod = 'random';
    }
  } else {
    chosenLocationId = topCandidates[0] as LocationId;
    resolutionMethod = room.isRevote ? 'revote' : 'vote';
  }

  const slot: ExplorationSlot =
    room.phase === 'STEP3_MORNING' ? 'morning' : room.phase === 'STEP4_NOON' ? 'noon' : 'evening';
  const slotLabel = slot === 'morning' ? '朝' : slot === 'noon' ? '昼' : '夕方';
  const foundPudding = chosenLocationId === room.puddingLocationId;

  room.explorations.push({
    slot,
    slotLabel,
    locationId: chosenLocationId,
    foundPudding,
    resolutionMethod,
    voteCounts: counts,
  });

  room.players.forEach((p) => {
    p.hasAckPhaseResult = false;
  });

  room.pendingResult = {
    kind: 'exploration',
    slot,
    slotLabel,
    locationId: chosenLocationId,
    foundPudding,
    resolutionMethod,
    voteBreakdown: Object.entries(counts)
      .map(([targetId, count]) => ({ targetId, count }))
      .sort((a, b) => b.count - a.count),
    ackCount: 0,
  };
}

function advanceAfterPendingResult(room: ServerRoom): void {
  if (room.phase === 'STEP3_MORNING') {
    if (room.confessionModeEnabled) {
      enterConfessionDecisionPhase(room);
    } else {
      enterExplorationPhase(room, 'STEP4_NOON');
    }
  } else if (room.phase === 'STEP4_NOON') {
    const foundAfterConfession =
      room.hasConfessed && room.explorations.some((e) => !e.invalidated && e.foundPudding);
    if (foundAfterConfession) {
      finalizeGameResults(room);
    } else {
      enterExplorationPhase(room, 'STEP5_EVENING');
    }
  } else if (room.phase === 'STEP5_EVENING') {
    if (room.hasConfessed) {
      finalizeGameResults(room);
    } else {
      enterFinalVotePhase(room);
    }
  }
}

function sanitizeName(raw: string | undefined, fallback: string): string {
  const trimmed = (raw || '').trim().slice(0, 12);
  return trimmed || fallback;
}

function resolveActingPlayer(
  room: ServerRoom,
  meta: SocketMeta,
  requestedPlayerId?: string
): ServerPlayer | null {
  if (room.playMode === 'pass_and_play' && meta.isPassController) {
    return room.players.find((p) => p.id === requestedPlayerId) || null;
  }
  if (!meta.playerId) return null;
  return room.players.find((p) => p.id === meta.playerId) || null;
}

function handleMessage(ws: WebSocket, rawData: string): void {
  let msg: ClientToServerMessage;
  try {
    msg = JSON.parse(rawData) as ClientToServerMessage;
  } catch {
    sendMsg(ws, { type: 'error', message: '不正なリクエスト形式です。' });
    return;
  }

  const meta = socketMetas.get(ws);
  if (!meta) return;

  if (msg.type === 'create_room') {
    const roomCode = generateRoomCode();
    const playMode: PlayMode = msg.playMode === 'pass_and_play' ? 'pass_and_play' : 'online';
    const playerCount: PlayerCount = msg.playerCount === 4 ? 4 : 3;
    const hostPlayer = createServerPlayer(0, sanitizeName(msg.playerName, 'プレイヤーA'), true);

    const players: ServerPlayer[] = [hostPlayer];
    if (playMode === 'pass_and_play') {
      const defaults = ['プレイヤーB', 'プレイヤーC', 'プレイヤーD'];
      for (let i = 1; i < playerCount; i++) {
        const extraName = sanitizeName(msg.extraNames?.[i - 1], defaults[i - 1]);
        players.push(createServerPlayer(i, extraName, false));
      }
    }

    const room: ServerRoom = {
      roomCode,
      playMode,
      playerCount,
      confessionModeEnabled: false,
      hasConfessed: false,
      confessedCulpritId: null,
      roundNumber: 0,
      phase: 'LOBBY',
      phaseStartedAt: Date.now(),
      players,
      missingRole: null,
      initialPuddingLocationId: null,
      puddingLocationId: null,
      explorations: [],
      isRevote: false,
      voteCandidates: [],
      pendingResult: null,
      arrestedPlayerId: null,
      finalVoteMethod: null,
      finalVoteCounts: {},
      finalReport: null,
      lastActivityAt: Date.now(),
    };

    rooms.set(roomCode, room);
    meta.roomCode = roomCode;
    meta.playerId = hostPlayer.id;
    meta.isPassController = playMode === 'pass_and_play';

    sendMsg(ws, {
      type: 'session_established',
      roomCode,
      playerId: hostPlayer.id,
      playerToken: hostPlayer.token,
      allPassTokens:
        playMode === 'pass_and_play'
          ? players.map((p) => ({ playerId: p.id, playerToken: p.token }))
          : undefined,
    });
    broadcastRoom(room);
    return;
  }

  if (msg.type === 'join_room') {
    const code = (msg.roomCode || '').trim();
    const room = rooms.get(code);
    if (!room) {
      sendMsg(ws, { type: 'error', message: '指定された部屋コードが見つかりません。' });
      return;
    }
    if (room.playMode === 'pass_and_play') {
      sendMsg(ws, { type: 'error', message: 'この部屋は「1台で順番に遊ぶ」モードです。' });
      return;
    }
    if (room.players.length >= room.playerCount) {
      sendMsg(ws, {
        type: 'error',
        message: `この部屋はすでに${room.playerCount}人揃っています。`,
      });
      return;
    }
    if (room.phase !== 'LOBBY') {
      sendMsg(ws, { type: 'error', message: 'ゲームがすでに進行中です。' });
      return;
    }

    const slotIndex = room.players.length;
    const fallbacks = ['プレイヤーA', 'プレイヤーB', 'プレイヤーC', 'プレイヤーD'];
    const player = createServerPlayer(
      slotIndex,
      sanitizeName(msg.playerName, fallbacks[slotIndex] || 'プレイヤー'),
      false
    );

    room.players.push(player);
    meta.roomCode = code;
    meta.playerId = player.id;
    meta.isPassController = false;

    sendMsg(ws, {
      type: 'session_established',
      roomCode: code,
      playerId: player.id,
      playerToken: player.token,
    });
    broadcastRoom(room);
    return;
  }

  if (msg.type === 'reconnect_room') {
    const room = rooms.get((msg.roomCode || '').trim());
    if (!room) {
      sendMsg(ws, { type: 'error', message: '部屋のセッションが終了しました。' });
      return;
    }
    const player = room.players.find((p) => p.token === msg.playerToken);
    if (!player) {
      sendMsg(ws, { type: 'error', message: 'プレイヤー情報が見つかりません。' });
      return;
    }
    player.connected = true;
    meta.roomCode = room.roomCode;
    meta.playerId = player.id;
    meta.isPassController = room.playMode === 'pass_and_play';

    sendMsg(ws, {
      type: 'session_established',
      roomCode: room.roomCode,
      playerId: player.id,
      playerToken: player.token,
    });
    broadcastRoom(room);
    return;
  }

  if (!meta.roomCode) {
    sendMsg(ws, { type: 'error', message: '部屋に参加していません。' });
    return;
  }

  const room = rooms.get(meta.roomCode);
  if (!room) {
    sendMsg(ws, { type: 'error', message: '部屋が見つかりません。' });
    return;
  }

  if (msg.type === 'leave_room') {
    if (room.phase === 'LOBBY' && room.playMode === 'online' && meta.playerId) {
      room.players = room.players.filter((p) => p.id !== meta.playerId);
      room.players.forEach((p, idx) => {
        p.slotIndex = idx;
        if (idx === 0) p.isHost = true;
      });
      if (room.players.length === 0) {
        rooms.delete(room.roomCode);
      } else {
        broadcastRoom(room);
      }
    }
    meta.roomCode = null;
    meta.playerId = null;
    meta.isPassController = false;
    return;
  }

  if (msg.type === 'update_player_name') {
    if (room.phase !== 'LOBBY') return;
    const target = resolveActingPlayer(room, meta, msg.playerId);
    if (!target) return;
    const fallback =
      ['プレイヤーA', 'プレイヤーB', 'プレイヤーC', 'プレイヤーD'][target.slotIndex] || 'プレイヤー';
    target.name = sanitizeName(msg.name, fallback);
    broadcastRoom(room);
    return;
  }

  if (msg.type === 'set_player_count') {
    if (room.phase !== 'LOBBY') return;
    const actor = room.players.find((p) => p.id === meta.playerId);
    if (!actor || (!actor.isHost && !meta.isPassController)) {
      sendMsg(ws, { type: 'error', message: 'ホストのみが人数設定を変更できます。' });
      return;
    }
    const nextCount: PlayerCount = msg.playerCount === 4 ? 4 : 3;
    if (nextCount === room.playerCount) return;

    if (room.playMode === 'online' && nextCount === 3 && room.players.length > 3) {
      sendMsg(ws, {
        type: 'error',
        message: 'すでに4人が参加しているため、3人プレイに変更できません。',
      });
      return;
    }

    room.playerCount = nextCount;
    if (room.playMode === 'pass_and_play') {
      if (nextCount === 4 && room.players.length === 3) {
        room.players.push(createServerPlayer(3, 'プレイヤーD', false));
      } else if (nextCount === 3 && room.players.length === 4) {
        room.players = room.players.slice(0, 3);
      }
    }
    broadcastRoom(room);
    return;
  }

  if (msg.type === 'set_confession_mode') {
    if (room.phase !== 'LOBBY' && room.phase !== 'STEP7_RESULTS') return;
    const actor = room.players.find((p) => p.id === meta.playerId);
    if (!actor || (!actor.isHost && !meta.isPassController)) {
      sendMsg(ws, { type: 'error', message: 'ホストのみがモードを変更できます。' });
      return;
    }
    room.confessionModeEnabled = Boolean(msg.enabled);
    broadcastRoom(room);
    return;
  }

  if (msg.type === 'return_to_lobby') {
    if (room.phase !== 'STEP7_RESULTS') return;
    const actor = room.players.find((p) => p.id === meta.playerId);
    if (!actor || (!actor.isHost && !meta.isPassController)) {
      sendMsg(ws, { type: 'error', message: 'ホストのみがロビーへ戻せます。' });
      return;
    }
    room.phase = 'LOBBY';
    room.phaseStartedAt = Date.now();
    broadcastRoom(room);
    return;
  }

  if (msg.type === 'reset_game') {
    if (room.phase === 'LOBBY') return;
    const actor = room.players.find((p) => p.id === meta.playerId);
    if (!actor && !meta.isPassController) {
      sendMsg(ws, { type: 'error', message: 'ルーム内のプレイヤーのみがリセットできます。' });
      return;
    }
    room.phase = 'LOBBY';
    room.phaseStartedAt = Date.now();
    room.roundNumber = 0;
    room.hasConfessed = false;
    room.confessedCulpritId = null;
    room.missingRole = null;
    room.initialPuddingLocationId = null;
    room.puddingLocationId = null;
    room.explorations = [];
    room.isRevote = false;
    room.voteCandidates = [];
    room.pendingResult = null;
    room.arrestedPlayerId = null;
    room.finalVoteMethod = null;
    room.finalVoteCounts = {};
    room.finalReport = null;
    for (const p of room.players) {
      p.totalScore = 0;
      p.role = null;
      p.hasConfirmedStep1 = false;
      p.hasCompletedNight = false;
      p.hasConfirmedConfessionStep = false;
      p.tensaiMode = null;
      p.tensaiResults = null;
      p.hanakikiResult = null;
      p.currentVote = null;
      p.hasAckPhaseResult = false;
    }
    broadcastRoom(room);
    return;
  }

  if (msg.type === 'start_game') {
    if (room.phase !== 'LOBBY') return;
    const actor = room.players.find((p) => p.id === meta.playerId);
    if (!actor || (!actor.isHost && !meta.isPassController)) {
      sendMsg(ws, { type: 'error', message: 'ホストのみがゲームを開始できます。' });
      return;
    }
    if (room.players.length !== room.playerCount) {
      sendMsg(ws, {
        type: 'error',
        message: `ゲーム開始には${room.playerCount}人のプレイヤーが必要です。`,
      });
      return;
    }
    startRound(room);
    broadcastRoom(room);
    return;
  }

  if (msg.type === 'step1_hide_pudding') {
    if (room.phase !== 'STEP1_ROLE_AND_HIDE') return;
    const player = resolveActingPlayer(room, meta, msg.playerId);
    if (!player || player.role !== 'akugaki') {
      sendMsg(ws, { type: 'error', message: '悪ガキのみがプリンを隠せます。' });
      return;
    }
    const ownRoomId = `room_${player.slotIndex}` as LocationId;
    const allowed = msg.locationId === ownRoomId || SHARED_LOCATION_IDS.includes(msg.locationId);
    if (!allowed) {
      sendMsg(ws, { type: 'error', message: '他のプレイヤーの部屋には隠せません。' });
      return;
    }
    room.initialPuddingLocationId = msg.locationId;
    room.puddingLocationId = msg.locationId;
    player.hasConfirmedStep1 = true;

    const allDone = room.players.every((p) => p.hasConfirmedStep1);
    if (allDone && room.puddingLocationId) {
      enterNightPhase(room);
    }
    broadcastRoom(room);
    return;
  }

  if (msg.type === 'step1_confirm_role') {
    if (room.phase !== 'STEP1_ROLE_AND_HIDE') return;
    const player = resolveActingPlayer(room, meta, msg.playerId);
    if (!player) return;
    if (player.role === 'akugaki' && !room.puddingLocationId) {
      sendMsg(ws, { type: 'error', message: '先にプリンの隠し場所を選択してください。' });
      return;
    }
    player.hasConfirmedStep1 = true;

    const allDone = room.players.every((p) => p.hasConfirmedStep1);
    if (allDone && room.puddingLocationId) {
      enterNightPhase(room);
    }
    broadcastRoom(room);
    return;
  }

  if (msg.type === 'night_tensai_inspect') {
    if (room.phase !== 'STEP2_NIGHT') return;
    const player = resolveActingPlayer(room, meta, msg.playerId);
    if (!player || player.role !== 'tensai' || player.tensaiResults !== null) return;

    const uniqueTargets = Array.from(new Set(msg.targets));
    const allowedPrivate = getPrivateLocationIds(room.playerCount);

    if (msg.mode === 'private_room') {
      if (uniqueTargets.length !== 1 || !allowedPrivate.includes(uniqueTargets[0])) {
        sendMsg(ws, { type: 'error', message: '誰か1人の自室を選択してください。' });
        return;
      }
    } else if (msg.mode === 'shared_two') {
      if (
        uniqueTargets.length !== 2 ||
        !uniqueTargets.every((t) => SHARED_LOCATION_IDS.includes(t))
      ) {
        sendMsg(ws, { type: 'error', message: '共有スペースを2か所選択してください。' });
        return;
      }
    } else {
      return;
    }

    player.tensaiMode = msg.mode;
    player.tensaiResults = uniqueTargets.map((locId) => ({
      locationId: locId,
      hasPudding: locId === room.puddingLocationId,
    }));
    broadcastRoom(room);
    return;
  }

  if (msg.type === 'night_hanakiki_sniff') {
    if (room.phase !== 'STEP2_NIGHT') return;
    const player = resolveActingPlayer(room, meta, msg.playerId);
    if (!player || player.role !== 'hanakiki' || player.hanakikiResult !== null) return;

    const isShared = SHARED_LOCATION_IDS.includes(room.puddingLocationId!);
    player.hanakikiResult = isShared ? 'shared' : 'private';
    broadcastRoom(room);
    return;
  }

  if (msg.type === 'night_confirm_ready') {
    if (room.phase !== 'STEP2_NIGHT') return;
    const player = resolveActingPlayer(room, meta, msg.playerId);
    if (!player) return;

    if (player.role === 'tensai' && player.tensaiResults === null) {
      sendMsg(ws, { type: 'error', message: '先に能力で場所を調べてください。' });
      return;
    }
    if (player.role === 'hanakiki' && player.hanakikiResult === null) {
      sendMsg(ws, { type: 'error', message: '先に匂いを嗅いで結果を確認してください。' });
      return;
    }

    player.hasCompletedNight = true;
    const allNightDone = room.players.every((p) => p.hasCompletedNight);
    if (allNightDone) {
      enterExplorationPhase(room, 'STEP3_MORNING');
    }
    broadcastRoom(room);
    return;
  }

  if (msg.type === 'confession_decide') {
    if (
      !room.confessionModeEnabled ||
      room.phase !== 'STEP3B_CONFESSION_DECISION' ||
      room.hasConfessed
    ) {
      return;
    }
    const player = resolveActingPlayer(room, meta, msg.playerId);
    if (!player || player.role !== 'akugaki') {
      sendMsg(ws, { type: 'error', message: '悪ガキのみが自白を選択できます。' });
      return;
    }
    if (msg.confess) {
      room.hasConfessed = true;
      room.confessedCulpritId = player.id;
      room.arrestedPlayerId = player.id;
      room.finalVoteMethod = 'confession';

      // Randomly relocate pudding to culprit's own room or shared spaces A-D
      const ownRoomId = `room_${player.slotIndex}` as LocationId;
      const rehideCandidates: LocationId[] = [ownRoomId, ...SHARED_LOCATION_IDS];
      room.puddingLocationId =
        rehideCandidates[Math.floor(Math.random() * rehideCandidates.length)];

      // Invalidate morning exploration
      room.explorations = room.explorations.map((e) =>
        e.slot === 'morning' ? { ...e, invalidated: true } : e
      );

      room.players.forEach((p) => {
        p.hasAckPhaseResult = false;
      });
      room.phase = 'STEP3C_CONFESSION_ANNOUNCEMENT';
      room.phaseStartedAt = Date.now();
    } else {
      player.hasConfirmedConfessionStep = true;
      if (room.playMode === 'online' || room.players.every((p) => p.hasConfirmedConfessionStep)) {
        enterExplorationPhase(room, 'STEP4_NOON');
      }
    }
    broadcastRoom(room);
    return;
  }

  if (msg.type === 'confession_confirm_wait') {
    if (
      !room.confessionModeEnabled ||
      room.phase !== 'STEP3B_CONFESSION_DECISION' ||
      room.hasConfessed
    ) {
      return;
    }
    const player = resolveActingPlayer(room, meta, msg.playerId);
    if (!player) return;
    player.hasConfirmedConfessionStep = true;
    if (room.players.every((p) => p.hasConfirmedConfessionStep)) {
      enterExplorationPhase(room, 'STEP4_NOON');
    }
    broadcastRoom(room);
    return;
  }

  if (msg.type === 'ack_confession') {
    if (room.phase !== 'STEP3C_CONFESSION_ANNOUNCEMENT') return;
    const player = resolveActingPlayer(room, meta, msg.playerId);
    if (!player) return;
    player.hasAckPhaseResult = true;
    if (room.players.every((p) => p.hasAckPhaseResult)) {
      enterExplorationPhase(room, 'STEP4_NOON');
    }
    broadcastRoom(room);
    return;
  }

  if (msg.type === 'cast_vote') {
    const isVotePhase =
      room.phase === 'STEP3_MORNING' ||
      room.phase === 'STEP4_NOON' ||
      room.phase === 'STEP5_EVENING' ||
      room.phase === 'STEP6_FINAL_VOTE';
    if (!isVotePhase || room.pendingResult !== null) return;

    const player = resolveActingPlayer(room, meta, msg.playerId);
    if (!player) return;

    if (
      room.phase === 'STEP3_MORNING' ||
      room.phase === 'STEP4_NOON' ||
      room.phase === 'STEP5_EVENING'
    ) {
      const ownRoomId = `room_${player.slotIndex}`;
      if (msg.target === ownRoomId) {
        sendMsg(ws, { type: 'error', message: '自分の部屋には投票できません。' });
        return;
      }
    } else if (room.phase === 'STEP6_FINAL_VOTE') {
      if (msg.target === player.id) {
        sendMsg(ws, { type: 'error', message: '自分自身には投票できません。' });
        return;
      }
    }

    if (!room.voteCandidates.includes(msg.target)) {
      sendMsg(ws, { type: 'error', message: '選択できない投票先です。' });
      return;
    }

    player.currentVote = msg.target;
    const allVoted = room.players.every((p) => p.currentVote !== null);
    if (allVoted) {
      resolveCurrentVote(room);
    }
    broadcastRoom(room);
    return;
  }

  if (msg.type === 'ack_phase_result') {
    if (!room.pendingResult) return;
    const player = resolveActingPlayer(room, meta, msg.playerId);
    if (!player) return;
    player.hasAckPhaseResult = true;
    const ackCount = room.players.filter((p) => p.hasAckPhaseResult).length;
    room.pendingResult.ackCount = ackCount;
    if (ackCount === room.players.length) {
      advanceAfterPendingResult(room);
    }
    broadcastRoom(room);
    return;
  }

  if (msg.type === 'next_round') {
    if (room.phase !== 'STEP7_RESULTS') return;
    const actor = room.players.find((p) => p.id === meta.playerId);
    if (!actor || (!actor.isHost && !meta.isPassController)) {
      sendMsg(ws, { type: 'error', message: 'ホストのみが次のゲームを開始できます。' });
      return;
    }
    if (room.players.length !== room.playerCount) {
      sendMsg(ws, {
        type: 'error',
        message: `開始には${room.playerCount}人のプレイヤーが必要です。`,
      });
      return;
    }
    startRound(room);
    broadcastRoom(room);
  }
}

async function createServer(): Promise<void> {
  const app = express();
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    socketMetas.set(ws, {
      ws,
      roomCode: null,
      playerId: null,
      isPassController: false,
    });

    ws.on('message', (data) => {
      handleMessage(ws, data.toString());
    });

    ws.on('close', () => {
      const meta = socketMetas.get(ws);
      if (meta?.roomCode && meta.playerId) {
        const room = rooms.get(meta.roomCode);
        if (room) {
          const p = room.players.find((pl) => pl.id === meta.playerId);
          if (p) {
            p.connected = false;
            broadcastRoom(room);
          }
        }
      }
      socketMetas.delete(ws);
    });
  });

  setInterval(() => {
    const cutoff = Date.now() - 4 * 60 * 60 * 1000;
    for (const [code, room] of rooms.entries()) {
      if (room.lastActivityAt < cutoff) {
        rooms.delete(code);
      }
    }
  }, 15 * 60 * 1000);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/download-zip', async (_req, res) => {
    try {
      const zipBuffer = await buildProjectZipBuffer(__dirname);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="pudding-hunt-source.zip"');
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Length', String(zipBuffer.length));
      res.send(zipBuffer);
    } catch (err) {
      console.error('Failed to build ZIP archive:', err);
      res.status(500).json({ error: 'ZIPファイルの生成に失敗しました。' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  server.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
