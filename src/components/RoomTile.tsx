import { Check, Lock } from 'lucide-react';
import type { ExplorationRecord, LocationId } from '../../shared/gameTypes';

export interface RoomTileProps {
  locId: LocationId;
  roomTag: string;
  roomName: string;
  doorSide: 'bottom' | 'top';
  exploration?: ExplorationRecord;
  isSelectable: boolean;
  isSelected: boolean;
  isWinningTarget?: boolean;
  isInteractiveMode: boolean;
  showVoteCount?: boolean;
  voteCount?: number;
  isSecretHidden?: boolean;
  isNightTheme?: boolean;
  lockedHint?: string;
  onSelect?: (locationId: LocationId) => void;
}

export function PuddingSvg({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
      <ellipse cx="14" cy="23.5" rx="10.5" ry="2.2" fill="#E7D8BF" stroke="#8C5A2B" strokeWidth="1.2" />
      <path
        d="M6.8 21.5 L9.2 10.5 C9.5 8.8 11.1 7.6 14 7.6 C16.9 7.6 18.5 8.8 18.8 10.5 L21.2 21.5 Z"
        fill="#FCD34D"
        stroke="#8C5A2B"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <path
        d="M8.8 12.2 C10.4 13.4 11.8 12.1 13.8 13.1 C15.7 14 17.5 12.5 19.1 12.1 L18.7 10.2 C18.3 8.6 16.8 7.5 14 7.5 C11.2 7.5 9.7 8.6 9.3 10.2 Z"
        fill="#92400E"
      />
      <circle cx="14" cy="5.6" r="1.9" fill="#EF4444" stroke="#7F1D1D" strokeWidth="1" />
    </svg>
  );
}

function RoomFurnitureIcon({ id, isNight, muted }: { id: LocationId; isNight: boolean; muted: boolean }) {
  const stroke = muted
    ? isNight
      ? '#64748B'
      : '#9C9184'
    : isNight
      ? '#CBD5E1'
      : '#6D4C2F';

  if (id === 'room_0' || id === 'room_1' || id === 'room_2' || id === 'room_3') {
    // ベッド（自室）
    return (
      <svg
        viewBox="0 0 32 32"
        className="w-7 h-7 shrink-0"
        fill="none"
        stroke={stroke}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M5 24v-9a2 2 0 0 1 2-2h18a2 2 0 0 1 2 2v9" />
        <path d="M5 20h22" />
        <path d="M8 13V9.5A1.5 1.5 0 0 1 9.5 8h5A1.5 1.5 0 0 1 16 9.5V13" />
        <path d="M18.5 13v-2a1.5 1.5 0 0 1 1.5-1.5h2.5A1.5 1.5 0 0 1 24 11v2" />
        <path d="M6.5 24v2M25.5 24v2" />
      </svg>
    );
  }

  if (id === 'shared_living') {
    // ソファ（リビング）
    return (
      <svg
        viewBox="0 0 32 32"
        className="w-7 h-7 shrink-0"
        fill="none"
        stroke={stroke}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M7 15v-3.5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2V15" />
        <path d="M4.5 15.5A1.5 1.5 0 0 1 6 14h2a1.5 1.5 0 0 1 1.5 1.5V18h13v-2.5A1.5 1.5 0 0 1 24 14h2a1.5 1.5 0 0 1 1.5 1.5v5a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5v-5Z" />
        <path d="M7.5 22v2.5M24.5 22v2.5" />
      </svg>
    );
  }

  if (id === 'shared_kitchen') {
    // コンロ・冷蔵庫（キッチン）
    return (
      <svg
        viewBox="0 0 32 32"
        className="w-7 h-7 shrink-0"
        fill="none"
        stroke={stroke}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="5" y="6" width="9" height="20" rx="1.5" />
        <path d="M5 14h9" />
        <path d="M11.5 10v1.5M11.5 17v2.5" />
        <rect x="16.5" y="13" width="10.5" height="13" rx="1.5" />
        <path d="M19 10h5.5M19.5 17.5h4.5" />
        <circle cx="19.5" cy="21.5" r="0.8" fill={stroke} />
        <circle cx="24" cy="21.5" r="0.8" fill={stroke} />
      </svg>
    );
  }

  if (id === 'shared_study') {
    // 本棚・机（書斎）
    return (
      <svg
        viewBox="0 0 32 32"
        className="w-7 h-7 shrink-0"
        fill="none"
        stroke={stroke}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="5" y="6" width="22" height="10" rx="1.2" />
        <path d="M10 6v10M15 6v10M21 6v10" />
        <path d="M5 20h22" />
        <path d="M8 20v6M24 20v6" />
      </svg>
    );
  }

  // 浴槽（お風呂）
  return (
    <svg
      viewBox="0 0 32 32"
      className="w-7 h-7 shrink-0"
      fill="none"
      stroke={stroke}
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4.5 16h23v3.5a5 5 0 0 1-5 5h-13a5 5 0 0 1-5-5V16Z" />
      <path d="M7.5 16V9.5a2.5 2.5 0 0 1 5 0" />
      <path d="M11 11.5h3" />
      <path d="M8 24.5l-1 2M24 24.5l1 2" />
    </svg>
  );
}

function DoorThreshold({ side, isNight, active }: { side: 'top' | 'bottom'; isNight: boolean; active: boolean }) {
  const doorColor = active
    ? '#D97706'
    : isNight
      ? '#475569'
      : '#B7A992';
  const fillBg = isNight ? '#191D2E' : '#EFE7D6';

  if (side === 'bottom') {
    return (
      <div
        className="pointer-events-none absolute -bottom-[2px] left-1/2 -translate-x-1/2 flex items-end justify-center"
        aria-hidden="true"
      >
        <svg width="28" height="10" viewBox="0 0 28 10" fill="none">
          <rect x="4" y="6" width="20" height="4" fill={fillBg} />
          <path d="M5 9 V2 A14 7 0 0 1 22 9" stroke={doorColor} strokeWidth="1.4" strokeDasharray="2 2" />
          <line x1="5" y1="9" x2="5" y2="2" stroke={doorColor} strokeWidth="1.8" />
        </svg>
      </div>
    );
  }

  return (
    <div
      className="pointer-events-none absolute -top-[2px] left-1/2 -translate-x-1/2 flex items-start justify-center"
      aria-hidden="true"
    >
      <svg width="28" height="10" viewBox="0 0 28 10" fill="none">
        <rect x="4" y="0" width="20" height="4" fill={fillBg} />
        <path d="M5 1 V8 A14 7 0 0 0 22 1" stroke={doorColor} strokeWidth="1.4" strokeDasharray="2 2" />
        <line x1="5" y1="1" x2="5" y2="8" stroke={doorColor} strokeWidth="1.8" />
      </svg>
    </div>
  );
}

export function RoomTile({
  locId,
  roomTag,
  roomName,
  doorSide,
  exploration,
  isSelectable,
  isSelected,
  isWinningTarget = false,
  isInteractiveMode,
  showVoteCount = false,
  voteCount = 0,
  isSecretHidden = false,
  isNightTheme = false,
  lockedHint,
  onSelect,
}: RoomTileProps) {
  const isExplored = Boolean(exploration);
  const foundPudding = Boolean(exploration?.foundPudding);
  const isMutedState = (isExplored && !foundPudding) || (!isSelectable && isInteractiveMode && !isWinningTarget);

  let surfaceClass = isNightTheme
    ? 'bg-[#21263B] border-[#3B446B] text-[#F4F1EA]'
    : 'bg-white border-[#DDD3BF] text-[#231B15]';

  if (foundPudding) {
    surfaceClass = isNightTheme
      ? 'bg-[#452D08] border-[#F59E0B] text-[#FEF3C7] ring-2 ring-[#F59E0B]/50'
      : 'bg-[#FEF3C7] border-[#D97706] text-[#78350F] ring-2 ring-[#F59E0B]/55';
  } else if (isExplored) {
    surfaceClass = isNightTheme
      ? 'bg-[#191D2D] border-[#2C334D] text-[#858FAD]'
      : 'bg-[#EAE6DD] border-[#CFC7B7] text-[#73695C]';
  } else if (isWinningTarget) {
    surfaceClass = isNightTheme
      ? 'bg-[#45230A] border-[#FB923C] text-[#FFEDD5] ring-2 ring-[#FB923C]/55'
      : 'bg-[#FFEDD5] border-[#EA580C] text-[#7C2D12] ring-2 ring-[#EA580C]/50';
  } else if (isSelected) {
    surfaceClass = isNightTheme
      ? 'bg-[#3D2B10] border-[#FBBF24] text-[#FEF3C7] ring-2 ring-[#FBBF24]/55'
      : 'bg-[#FFFBEB] border-[#D97706] text-[#78350F] ring-2 ring-[#D97706]/45';
  } else if (!isSelectable && isInteractiveMode) {
    surfaceClass = isNightTheme
      ? 'bg-[#1B1F30] border-[#2D344F] text-[#7781A1] opacity-85'
      : 'bg-[#F4F0E7] border-[#E5DEC9] text-[#8A7E71]';
  } else if (isSelectable) {
    surfaceClass = isNightTheme
      ? 'bg-[#21263B] border-[#485382] text-[#F4F1EA] hover:border-[#FBBF24] hover:bg-[#272D47]'
      : 'bg-[#FFFDF9] border-[#D8CCB7] text-[#231B15] hover:border-[#D97706] hover:bg-[#FFFBEB]/50';
  }

  const countBadgeClass =
    isWinningTarget || (voteCount > 0 && isSelected)
      ? 'bg-[#EA580C] text-white border border-[#C2410C]'
      : voteCount > 0
        ? isNightTheme
          ? 'bg-[#7C2D12] text-[#FFEDD5] border border-[#FB923C]/60'
          : 'bg-[#FFEDD5] text-[#9A3412] border border-[#FB923C]'
        : isNightTheme
          ? 'bg-[#161925]/70 text-[#8B93B3] border border-[#343C5E]'
          : 'bg-[#F5EFE2] text-[#6B5D51] border border-[#E0D6C3]';

  const statusLine = (() => {
    if (foundPudding) {
      return (
        <span className="inline-flex items-center gap-1 font-bold text-[#B45309] dark:text-[#FCD34D]">
          <span>プリン発見！</span>
        </span>
      );
    }
    if (isExplored) {
      return (
        <span className="inline-flex items-center gap-1 font-medium">
          <Check className="w-3 h-3 shrink-0" />
          <span>探索済み</span>
        </span>
      );
    }
    if (isWinningTarget) {
      return <span className="font-bold text-[#C2410C]">最多票で決定</span>;
    }
    if (isSelected) {
      return <span className="font-bold text-[#B45309]">選択中</span>;
    }
    if (isSelectable) {
      return (
        <span className={isNightTheme ? 'text-[#B9C2DF]' : 'text-[#6B5D51]'}>
          未探索 · 選択可
        </span>
      );
    }
    if (lockedHint) {
      return (
        <span className="inline-flex items-center gap-1">
          <Lock className="w-2.5 h-2.5 shrink-0" />
          <span className="truncate">{lockedHint}</span>
        </span>
      );
    }
    return <span>未探索</span>;
  })();

  const content = (
    <div className="relative flex flex-col justify-between h-full min-h-[108px] p-2.5 sm:p-3 text-left">
      {/* Top Row: Room tag & Vote badge */}
      <div className="flex items-start justify-between gap-1.5 w-full">
        <span
          className={`text-[10px] font-bold tracking-wide leading-none pt-0.5 ${
            isMutedState
              ? isNightTheme
                ? 'text-[#64748B]'
                : 'text-[#8F8478]'
              : isNightTheme
                ? 'text-[#A5B4FC]'
                : 'text-[#8C6D4F]'
          }`}
        >
          {roomTag}
        </span>

        <div className="flex items-center gap-1 shrink-0">
          {showVoteCount && (
            <span
              className={`px-1.5 py-0.5 rounded-md text-[11px] font-mono-nums font-bold leading-none ${countBadgeClass}`}
            >
              {voteCount}票
            </span>
          )}
          {isSelected && !showVoteCount && (
            <span className="w-5 h-5 rounded-md bg-[#D97706] text-white flex items-center justify-center">
              <Check className="w-3.5 h-3.5" />
            </span>
          )}
        </div>
      </div>

      {/* Center: Icon + Name */}
      <div className="flex flex-col items-center text-center gap-1.5 my-1.5">
        {foundPudding ? (
          <PuddingSvg className="w-8 h-8 shrink-0" />
        ) : (
          <RoomFurnitureIcon id={locId} isNight={isNightTheme} muted={isMutedState} />
        )}
        <div className="text-xs sm:text-[13px] font-bold leading-tight line-clamp-2 w-full">
          {roomName}
        </div>
      </div>

      {/* Bottom: Status & Culprit-only hidden indicator */}
      <div className="space-y-1">
        {isSecretHidden && (
          <div className="flex items-center justify-center gap-1 px-1.5 py-0.5 rounded-md bg-[#FEF3C7] border border-[#D97706] text-[#92400E] text-[10px] font-bold">
            <PuddingSvg className="w-3.5 h-3.5 shrink-0" />
            <span>隠し場所</span>
          </div>
        )}
        <div className="text-[11px] leading-tight flex items-center justify-center text-center">
          {statusLine}
        </div>
      </div>

      <DoorThreshold side={doorSide} isNight={isNightTheme} active={isSelected || isWinningTarget} />
    </div>
  );

  if (isSelectable && onSelect) {
    return (
      <button
        id={`map-room-${locId}`}
        data-location-id={locId}
        type="button"
        onClick={() => onSelect(locId)}
        aria-pressed={isSelected}
        className={`relative w-full h-full rounded-xl border-2 transition-all duration-150 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-[#D97706] cursor-pointer ${surfaceClass}`}
      >
        {content}
      </button>
    );
  }

  return (
    <div
      id={`map-room-${locId}`}
      data-location-id={locId}
      aria-disabled={isInteractiveMode ? 'true' : undefined}
      className={`relative w-full h-full rounded-xl border-2 transition-colors duration-150 ${surfaceClass}`}
    >
      {content}
    </div>
  );
}
