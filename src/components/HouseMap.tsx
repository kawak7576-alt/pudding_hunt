import {
  getLocationShortName,
  getLocationsForPlayerCount,
  type ExplorationRecord,
  type LocationId,
  type PlayerCount,
  type PublicPlayer,
} from '../../shared/gameTypes';
import { PuddingSvg, RoomTile } from './RoomTile';

interface HouseMapProps {
  playerCount: PlayerCount;
  players: PublicPlayer[];
  explorations: ExplorationRecord[];
  selectableIds?: LocationId[];
  selectedIds?: LocationId[];
  onToggleLocation?: (locationId: LocationId) => void;
  secretHiddenId?: LocationId | null;
  isNightTheme?: boolean;
  lockedPrivateHint?: string;
  lockedReasonByLocation?: Partial<Record<LocationId, string>>;
  showVoteCounts?: boolean;
  voteCountsByTarget?: Record<string, number>;
  winningLocationId?: LocationId | null;
}

const SHARED_TAGS: Record<string, string> = {
  shared_living: '共有A',
  shared_kitchen: '共有B',
  shared_study: '共有C',
  shared_bath: '共有D',
};

export function HouseMap({
  playerCount,
  players,
  explorations,
  selectableIds = [],
  selectedIds = [],
  onToggleLocation,
  secretHiddenId = null,
  isNightTheme = false,
  lockedPrivateHint,
  lockedReasonByLocation,
  showVoteCounts = false,
  voteCountsByTarget = {},
  winningLocationId = null,
}: HouseMapProps) {
  const visibleLocations = getLocationsForPlayerCount(playerCount);
  const privateRooms = visibleLocations.filter((l) => l.category === 'private');
  const sharedRooms = visibleLocations.filter((l) => l.category === 'shared');
  const activeExplorations = explorations.filter((e) => !e.invalidated);
  const isInteractiveMode = Boolean(onToggleLocation);

  const renderRoom = (locId: LocationId, doorSide: 'bottom' | 'top') => {
    const explored = activeExplorations.find((e) => e.locationId === locId);
    const isSelectable = !explored && selectableIds.includes(locId) && Boolean(onToggleLocation);
    const isSelected = selectedIds.includes(locId);
    const isSecretHidden = secretHiddenId === locId;
    const isPrivate = locId.startsWith('room_');
    const slotMatch = isPrivate ? Number(locId.replace('room_', '')) : -1;
    const roomTag = isPrivate
      ? `自室${['A', 'B', 'C', 'D'][slotMatch] || ''}`
      : SHARED_TAGS[locId] || '共有';
    const roomName = getLocationShortName(locId, players);

    const lockedHint =
      lockedReasonByLocation?.[locId] ||
      (isPrivate && lockedPrivateHint ? lockedPrivateHint : undefined);

    const voteCount = voteCountsByTarget[locId] ?? 0;

    return (
      <RoomTile
        key={locId}
        locId={locId}
        roomTag={roomTag}
        roomName={roomName}
        doorSide={doorSide}
        exploration={explored}
        isSelectable={isSelectable}
        isSelected={isSelected}
        isWinningTarget={winningLocationId === locId}
        isInteractiveMode={isInteractiveMode}
        showVoteCount={showVoteCounts && (!explored || winningLocationId === locId || voteCount > 0)}
        voteCount={voteCount}
        isSecretHidden={isSecretHidden}
        isNightTheme={isNightTheme}
        lockedHint={lockedHint}
        onSelect={onToggleLocation}
      />
    );
  };

  return (
    <div
      className={`rounded-2xl border-2 p-3 sm:p-4 space-y-3 transition-colors ${
        isNightTheme
          ? 'bg-[#171B2A] border-[#343C5E]'
          : 'bg-[#F8F3E8] border-[#D4C7AE]'
      }`}
    >
      {/* Blueprint Top Label */}
      <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
        <span className={isNightTheme ? 'text-[#A5B4FC]' : 'text-[#6D563F]'}>
          家の間取り図（{playerCount}人用 · 全{visibleLocations.length}部屋）
        </span>
        <span className={isNightTheme ? 'text-[#8B93B3]' : 'text-[#857564]'}>
          上：自室 / 下：共有
        </span>
      </div>

      {/* Upper Wing: Private Rooms */}
      <div
        className={`grid gap-2.5 ${
          playerCount === 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'
        }`}
      >
        {privateRooms.map((loc) => renderRoom(loc.id, 'bottom'))}
      </div>

      {/* Central Hallway / Corridor */}
      <div
        className={`relative h-10 rounded-lg border flex items-center justify-center px-3 overflow-hidden ${
          isNightTheme
            ? 'bg-[#222840] border-[#384166] text-[#A5B4FC]'
            : 'bg-[#EFE7D6] border-[#D8CCB7] text-[#6B5744]'
        }`}
        aria-hidden="true"
      >
        <svg
          className="absolute inset-0 w-full h-full opacity-35"
          preserveAspectRatio="none"
          viewBox="0 0 400 40"
        >
          <line
            x1="12"
            y1="20"
            x2="388"
            y2="20"
            stroke={isNightTheme ? '#818CF8' : '#A68D70'}
            strokeWidth="1.2"
            strokeDasharray="6 6"
          />
        </svg>
        <span
          className={`relative z-10 px-2.5 py-0.5 text-[11px] font-bold tracking-wider ${
            isNightTheme ? 'bg-[#222840]' : 'bg-[#EFE7D6]'
          }`}
        >
          廊下・通路
        </span>
      </div>

      {/* Lower Wing: Shared Spaces */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {sharedRooms.map((loc) => renderRoom(loc.id, 'top'))}
      </div>

      {/* Quiet Map Legend */}
      <div
        className={`pt-2 border-t flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] ${
          isNightTheme
            ? 'border-[#2C334F] text-[#9BA4C4]'
            : 'border-[#E2D8C5] text-[#6B5D51]'
        }`}
      >
        <span className="inline-flex items-center gap-1.5">
          <span
            className={`w-2.5 h-2.5 rounded-xs border ${
              isNightTheme ? 'bg-[#21263B] border-[#485382]' : 'bg-white border-[#D8CCB7]'
            }`}
          />
          未探索
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#FFFBEB] border border-[#D97706]" />
          選択中・最多票
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#EAE6DD] border border-[#CFC7B7]" />
          探索済み
        </span>
        <span className="inline-flex items-center gap-1">
          <PuddingSvg className="w-3.5 h-3.5" />
          発見・隠し場所
        </span>
      </div>
    </div>
  );
}
