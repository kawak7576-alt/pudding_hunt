export type RoleId = 'akugaki' | 'shonen' | 'tensai' | 'hanakiki';

export type PlayerCount = 3 | 4;

export type LocationId =
  | 'room_0'
  | 'room_1'
  | 'room_2'
  | 'room_3'
  | 'shared_living'
  | 'shared_kitchen'
  | 'shared_study'
  | 'shared_bath';

export type GamePhase =
  | 'LOBBY'
  | 'STEP1_ROLE_AND_HIDE'
  | 'STEP2_NIGHT'
  | 'STEP3_MORNING'
  | 'STEP3B_CONFESSION_DECISION'
  | 'STEP3C_CONFESSION_ANNOUNCEMENT'
  | 'STEP4_NOON'
  | 'STEP5_EVENING'
  | 'STEP6_FINAL_VOTE'
  | 'STEP7_RESULTS';

export type PlayMode = 'online' | 'pass_and_play';

export type ExplorationSlot = 'morning' | 'noon' | 'evening';

export interface RoleDefinition {
  id: RoleId;
  name: string;
  team: 'culprit' | 'citizen';
  shortSummary: string;
  abilityDetail: string;
  imagePath: string;
}

export const ROLE_DEFINITIONS: Record<RoleId, RoleDefinition> = {
  akugaki: {
    id: 'akugaki',
    name: '悪ガキ',
    team: 'culprit',
    shortSummary: 'プリンを隠した今回の犯人',
    abilityDetail: '自分の部屋か共有スペースA〜Dのどこかにプリンを隠します。他の人の部屋には隠せません。',
    imagePath: '/src/assets/images/role_akugaki_1797515540632.jpg',
  },
  shonen: {
    id: 'shonen',
    name: '少年',
    team: 'citizen',
    shortSummary: '特殊能力なし・推理の要',
    abilityDetail: '特別な能力はありません。みんなの会話と探索の結果から、プリンの場所と悪ガキを推理します。',
    imagePath: '/src/assets/images/role_shonen_1797515542346.jpg',
  },
  tensai: {
    id: 'tensai',
    name: '天才',
    team: 'citizen',
    shortSummary: '指定した場所をピンポイント調査',
    abilityDetail: '夜に「誰か1人の自室」または「共有スペース2か所」を選び、プリンがあるか調べられます。',
    imagePath: '/src/assets/images/role_tensai_1797515541255.jpg',
  },
  hanakiki: {
    id: 'hanakiki',
    name: '鼻利き',
    team: 'citizen',
    shortSummary: '甘い匂いで大まかな場所を察知',
    abilityDetail: '夜にプリンが「共有スペース」と「誰かの自室」のどちらにあるか分かります。',
    imagePath: '/src/assets/images/role_hanakiki_1797515542237.jpg',
  },
};

export interface LocationMeta {
  id: LocationId;
  category: 'private' | 'shared';
  slotIndex?: number;
  baseLabel: string;
  shortLabel: string;
}

export const LOCATIONS: LocationMeta[] = [
  { id: 'room_0', category: 'private', slotIndex: 0, baseLabel: 'Aさんの部屋', shortLabel: 'Aの部屋' },
  { id: 'room_1', category: 'private', slotIndex: 1, baseLabel: 'Bさんの部屋', shortLabel: 'Bの部屋' },
  { id: 'room_2', category: 'private', slotIndex: 2, baseLabel: 'Cさんの部屋', shortLabel: 'Cの部屋' },
  { id: 'room_3', category: 'private', slotIndex: 3, baseLabel: 'Dさんの部屋', shortLabel: 'Dの部屋' },
  { id: 'shared_living', category: 'shared', baseLabel: '共有スペースA（リビング）', shortLabel: 'リビング' },
  { id: 'shared_kitchen', category: 'shared', baseLabel: '共有スペースB（キッチン）', shortLabel: 'キッチン' },
  { id: 'shared_study', category: 'shared', baseLabel: '共有スペースC（書斎）', shortLabel: '書斎' },
  { id: 'shared_bath', category: 'shared', baseLabel: '共有スペースD（お風呂）', shortLabel: 'お風呂' },
];

export const SHARED_LOCATION_IDS: LocationId[] = [
  'shared_living',
  'shared_kitchen',
  'shared_study',
  'shared_bath',
];

export const ALL_PRIVATE_LOCATION_IDS: LocationId[] = ['room_0', 'room_1', 'room_2', 'room_3'];

export function getPrivateLocationIds(playerCount: PlayerCount): LocationId[] {
  return playerCount === 4 ? ALL_PRIVATE_LOCATION_IDS : ['room_0', 'room_1', 'room_2'];
}

export function getLocationsForPlayerCount(playerCount: PlayerCount): LocationMeta[] {
  return LOCATIONS.filter((loc) => {
    if (loc.category === 'shared') return true;
    return loc.slotIndex !== undefined && loc.slotIndex < playerCount;
  });
}

export function getLocationName(
  locationId: LocationId,
  players: Array<{ slotIndex: number; name: string }>
): string {
  const meta = LOCATIONS.find((l) => l.id === locationId);
  if (!meta) return locationId;
  if (meta.category === 'private' && meta.slotIndex !== undefined) {
    const owner = players.find((p) => p.slotIndex === meta.slotIndex);
    const letter = ['A', 'B', 'C', 'D'][meta.slotIndex] || '';
    return owner ? `${letter}・${owner.name}の部屋` : meta.baseLabel;
  }
  return meta.baseLabel;
}

export function getLocationShortName(
  locationId: LocationId,
  players: Array<{ slotIndex: number; name: string }>
): string {
  const meta = LOCATIONS.find((l) => l.id === locationId);
  if (!meta) return locationId;
  if (meta.category === 'private' && meta.slotIndex !== undefined) {
    const owner = players.find((p) => p.slotIndex === meta.slotIndex);
    return owner ? `${owner.name}の部屋` : meta.shortLabel;
  }
  return meta.shortLabel;
}

export interface PublicPlayer {
  id: string;
  name: string;
  slotIndex: number;
  isHost: boolean;
  totalScore: number;
  connected: boolean;
}

export interface ExplorationRecord {
  slot: ExplorationSlot;
  slotLabel: string;
  locationId: LocationId;
  foundPudding: boolean;
  resolutionMethod: 'vote' | 'revote' | 'random';
  voteCounts: Record<string, number>;
  invalidated?: boolean;
}

export interface TensaiCheckItem {
  locationId: LocationId;
  hasPudding: boolean;
}

export interface MySecretState {
  role: RoleId | null;
  hiddenLocationId: LocationId | null;
  hasConfirmedStep1: boolean;
  hasCompletedNight: boolean;
  hasConfirmedConfessionStep: boolean;
  tensaiMode: 'private_room' | 'shared_two' | null;
  tensaiResults: TensaiCheckItem[] | null;
  hanakikiResult: 'shared' | 'private' | null;
  myVoteTarget: string | null;
  hasAckPhaseResult: boolean;
}

export interface PhaseResolutionBanner {
  kind: 'exploration' | 'final_vote_tie_none';
  slot?: ExplorationSlot;
  slotLabel?: string;
  locationId?: LocationId;
  foundPudding?: boolean;
  resolutionMethod: 'vote' | 'revote' | 'random';
  voteBreakdown: Array<{ targetId: string; count: number }>;
  ackCount: number;
}

export interface AbilityLogEntry {
  playerId: string;
  playerName: string;
  role: RoleId;
  summary: string;
}

export interface RoundScoreRow {
  playerId: string;
  playerName: string;
  role: RoleId;
  roundDelta: number;
  bonusDelta: number;
  totalScore: number;
}

export interface FinalReport {
  puddingLocationId: LocationId;
  initialPuddingLocationId: LocationId;
  hasConfessed: boolean;
  confessionModeEnabled: boolean;
  missingRole: RoleId;
  playerRoles: Array<{ playerId: string; playerName: string; slotIndex: number; role: RoleId }>;
  culpritId: string;
  arrestedPlayerId: string | null;
  culpritArrested: boolean;
  puddingFound: boolean;
  hiddenInOwnRoom: boolean;
  finalVoteMethod: 'vote' | 'revote' | 'no_arrest' | 'confession';
  finalVoteCounts: Record<string, number>;
  abilityLogs: AbilityLogEntry[];
  scores: RoundScoreRow[];
  outcomeHeadline: string;
  outcomeSubtext: string;
}

export interface ClientRoomState {
  roomCode: string;
  playMode: PlayMode;
  playerCount: PlayerCount;
  confessionModeEnabled: boolean;
  hasConfessed: boolean;
  confessedCulpritId: string | null;
  confessionAckCount: number;
  roundNumber: number;
  phase: GamePhase;
  phaseStartedAt: number;
  players: PublicPlayer[];
  myPlayerId: string;
  mySecret: MySecretState;
  step1ReadyCount: number;
  nightReadyCount: number;
  explorations: ExplorationRecord[];
  exploredLocationIds: LocationId[];
  puddingFoundSoFar: boolean;
  puddingFoundLocationId: LocationId | null;
  voting: {
    active: boolean;
    isRevote: boolean;
    candidates: string[];
    votedCount: number;
    totalVoters: number;
    votedPlayerIds: string[];
    voteCountsByTarget: Record<string, number>;
  };
  pendingResult: PhaseResolutionBanner | null;
  finalReport: FinalReport | null;
}

export type ClientToServerMessage =
  | {
      type: 'create_room';
      playerName: string;
      playMode: PlayMode;
      playerCount?: PlayerCount;
      extraNames?: string[];
    }
  | { type: 'join_room'; roomCode: string; playerName: string }
  | { type: 'reconnect_room'; roomCode: string; playerToken: string }
  | { type: 'update_player_name'; playerId: string; name: string }
  | { type: 'set_player_count'; playerCount: PlayerCount }
  | { type: 'set_confession_mode'; enabled: boolean }
  | { type: 'start_game' }
  | { type: 'return_to_lobby' }
  | { type: 'reset_game' }
  | { type: 'step1_hide_pudding'; playerId: string; locationId: LocationId }
  | { type: 'step1_confirm_role'; playerId: string }
  | { type: 'night_tensai_inspect'; playerId: string; mode: 'private_room' | 'shared_two'; targets: LocationId[] }
  | { type: 'night_hanakiki_sniff'; playerId: string }
  | { type: 'night_confirm_ready'; playerId: string }
  | { type: 'confession_decide'; playerId: string; confess: boolean }
  | { type: 'confession_confirm_wait'; playerId: string }
  | { type: 'ack_confession'; playerId: string }
  | { type: 'cast_vote'; playerId: string; target: string }
  | { type: 'ack_phase_result'; playerId: string }
  | { type: 'next_round' }
  | { type: 'leave_room' };

export type ServerToClientMessage =
  | {
      type: 'session_established';
      roomCode: string;
      playerId: string;
      playerToken: string;
      allPassTokens?: Array<{ playerId: string; playerToken: string }>;
    }
  | { type: 'state_sync'; state: ClientRoomState; passStates?: Record<string, ClientRoomState> }
  | { type: 'error'; message: string };
