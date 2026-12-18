import { Check, Lock, Sparkles, XCircle } from 'lucide-react';
import {
  getLocationName,
  getLocationsForPlayerCount,
  type ExplorationRecord,
  type LocationId,
  type PlayerCount,
  type PublicPlayer,
} from '../../shared/gameTypes';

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
}

function RoomIllustration({ id, isNight }: { id: LocationId; isNight: boolean }) {
  const stroke = isNight ? '#A5B4FC' : '#7C5E44';
  if (id === 'room_0' || id === 'room_1' || id === 'room_2' || id === 'room_3') {
    return (
      <svg
        viewBox="0 0 28 28"
        className="w-6 h-6 shrink-0"
        fill="none"
        stroke={stroke}
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 21v-7a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v7" />
        <path d="M4 17h20" />
        <path d="M7 12V8a1.5 1.5 0 0 1 1.5-1.5h4A1.5 1.5 0 0 1 14 8v4" />
        <path d="M16 12v-1.5a1.5 1.5 0 0 1 1.5-1.5h2A1.5 1.5 0 0 1 21 10.5V12" />
      </svg>
    );
  }
  if (id === 'shared_living') {
    return (
      <svg
        viewBox="0 0 28 28"
        className="w-6 h-6 shrink-0"
        fill="none"
        stroke={stroke}
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M5 14v-3a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3" />
        <path d="M3 14h22v5a1.5 1.5 0 0 1-1.5 1.5h-19A1.5 1.5 0 0 1 3 19v-5Z" />
        <path d="M6 20.5V23M22 20.5V23" />
      </svg>
    );
  }
  if (id === 'shared_kitchen') {
    return (
      <svg
        viewBox="0 0 28 28"
        className="w-6 h-6 shrink-0"
        fill="none"
        stroke={stroke}
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M7 12h14v7a3 3 0 0 1-3 3h-8a3 3 0 0 1-3-3v-7Z" />
        <path d="M5 12h18" />
        <path d="M11 8c0-1.2 1-1.8 1-3M16 8c0-1.2 1-1.8 1-3" />
        <path d="M12 16h4" />
      </svg>
    );
  }
  if (id === 'shared_study') {
    return (
      <svg
        viewBox="0 0 28 28"
        className="w-6 h-6 shrink-0"
        fill="none"
        stroke={stroke}
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M5 6.5h6.5a2 2 0 0 1 2 2V22a1.5 1.5 0 0 0-1.5-1.5H5V6.5Z" />
        <path d="M23 6.5h-6.5a2 2 0 0 0-2 2V22a1.5 1.5 0 0 1 1.5-1.5H23V6.5Z" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 28 28"
      className="w-6 h-6 shrink-0"
      fill="none"
      stroke={stroke}
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 14h20v3a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-3Z" />
      <path d="M7 14V8a2.5 2.5 0 0 1 5 0" />
      <path d="M7 22l-1 2M21 22l1 2" />
    </svg>
  );
}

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
}: HouseMapProps) {
  const visibleLocations = getLocationsForPlayerCount(playerCount);
  const privateRooms = visibleLocations.filter((l) => l.category === 'private');
  const sharedRooms = visibleLocations.filter((l) => l.category === 'shared');
  const activeExplorations = explorations.filter((e) => !e.invalidated);

  const renderCard = (locId: LocationId) => {
    const explored = activeExplorations.find((e) => e.locationId === locId);
    const isSelectable = selectableIds.includes(locId) && Boolean(onToggleLocation);
    const isSelected = selectedIds.includes(locId);
    const isSecretHidden = secretHiddenId === locId;
    const isPrivate = locId.startsWith('room_');
    const specificLockHint = lockedReasonByLocation?.[locId];
    const name = getLocationName(locId, players);

    let containerClass = isNightTheme
      ? 'bg-[#21263B] border-[#343C5E] text-[#F4F1EA]'
      : 'bg-white border-[#E5DEC9] text-[#231B15]';

    if (explored?.foundPudding) {
      containerClass = isNightTheme
        ? 'bg-[#422D0B] border-[#F59E0B] text-[#FEF3C7]'
        : 'bg-[#FEF3C7] border-[#D97706] text-[#78350F]';
    } else if (explored) {
      containerClass = isNightTheme
        ? 'bg-[#191D2E] border-[#2A304A] text-[#8B93B3]'
        : 'bg-[#F3EFE6] border-[#DFD7C5] text-[#7D7063]';
    } else if (isSelected) {
      containerClass = isNightTheme
        ? 'bg-[#3D2B10] border-[#FBBF24] text-[#FEF3C7] ring-2 ring-[#FBBF24]/50'
        : 'bg-[#FFFBEB] border-[#D97706] text-[#78350F] ring-2 ring-[#D97706]/35';
    } else if (!isSelectable && onToggleLocation) {
      containerClass = isNightTheme
        ? 'bg-[#1B1F30] border-[#2A304A] text-[#767F9E] opacity-75'
        : 'bg-[#F7F4EC] border-[#E8E2D4] text-[#8D8072] opacity-80';
    }

    const innerContent = (
      <div className="flex items-center justify-between gap-2 w-full">
        <div className="flex items-center gap-2.5 min-w-0">
          <RoomIllustration id={locId} isNight={isNightTheme} />
          <div className="min-w-0 text-left">
            <div className="text-sm font-bold leading-snug truncate">{name}</div>
            <div className="text-xs leading-tight mt-0.5 flex items-center gap-1.5">
              {explored ? (
                explored.foundPudding ? (
                  <span className="font-bold text-[#B45309] dark:text-[#FBBF24] flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    {explored.slotLabel}に探索 · プリン発見！
                  </span>
                ) : (
                  <span className="flex items-center gap-1">
                    <XCircle className="w-3.5 h-3.5 shrink-0" />
                    {explored.slotLabel}に探索 · なし
                  </span>
                )
              ) : isSelectable ? (
                <span
                  className={
                    isSelected
                      ? 'font-bold text-[#B45309]'
                      : isNightTheme
                        ? 'text-[#CBD5E1]'
                        : 'text-[#6B5D51]'
                  }
                >
                  {isSelected ? '選択中' : 'タップして選択'}
                </span>
              ) : specificLockHint ? (
                <span className="flex items-center gap-1">
                  <Lock className="w-3 h-3 shrink-0" />
                  {specificLockHint}
                </span>
              ) : isPrivate && lockedPrivateHint ? (
                <span className="flex items-center gap-1">
                  <Lock className="w-3 h-3 shrink-0" />
                  {lockedPrivateHint}
                </span>
              ) : (
                <span>未探索</span>
              )}
            </div>
          </div>
        </div>

        <div className="shrink-0 flex items-center gap-1.5">
          {isSecretHidden && <span className="text-xs font-bold text-[#B45309]">隠し場所</span>}
          {isSelected && (
            <span className="w-6 h-6 rounded-full bg-[#D97706] text-white flex items-center justify-center">
              <Check className="w-4 h-4" />
            </span>
          )}
        </div>
      </div>
    );

    if (isSelectable) {
      return (
        <button
          key={locId}
          type="button"
          onClick={() => onToggleLocation?.(locId)}
          className={`w-full min-h-[58px] px-3.5 py-2.5 rounded-xl border transition-all duration-150 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-[#D97706] ${containerClass}`}
        >
          {innerContent}
        </button>
      );
    }

    return (
      <div key={locId} className={`w-full min-h-[56px] px-3.5 py-2.5 rounded-xl border ${containerClass}`}>
        {innerContent}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div
          className={`text-xs font-bold tracking-wide ${
            isNightTheme ? 'text-[#9BA4C4]' : 'text-[#6B5D51]'
          }`}
        >
          自室（{privateRooms.length}か所）
        </div>
        <div
          className={`grid grid-cols-1 gap-2 ${
            playerCount === 4 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'
          }`}
        >
          {privateRooms.map((loc) => renderCard(loc.id))}
        </div>
      </div>

      <div className="space-y-2">
        <div
          className={`text-xs font-bold tracking-wide ${
            isNightTheme ? 'text-[#9BA4C4]' : 'text-[#6B5D51]'
          }`}
        >
          共有スペース（4か所）
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {sharedRooms.map((loc) => renderCard(loc.id))}
        </div>
      </div>
    </div>
  );
}
