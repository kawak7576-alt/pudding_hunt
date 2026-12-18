import { useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';
import {
  ROLE_DEFINITIONS,
  getLocationName,
  type MySecretState,
  type PublicPlayer,
} from '../../shared/gameTypes';
import { sound } from '../utils/sound';

interface SecretCardDrawerProps {
  mySecret: MySecretState;
  players: PublicPlayer[];
  isNightTheme?: boolean;
  hasConfessed?: boolean;
}

export function SecretCardDrawer({
  mySecret,
  players,
  isNightTheme = false,
  hasConfessed = false,
}: SecretCardDrawerProps) {
  const [revealed, setRevealed] = useState(false);

  if (!mySecret.role) return null;
  const roleDef = ROLE_DEFINITIONS[mySecret.role];

  const handleToggle = () => {
    sound.playFlip();
    setRevealed((prev) => !prev);
  };

  return (
    <div
      className={`rounded-2xl border overflow-hidden transition-colors ${
        isNightTheme
          ? 'bg-[#1D2235] border-[#343C5E] text-[#F4F1EA]'
          : 'bg-white border-[#E5DEC9] text-[#231B15]'
      }`}
    >
      <button
        type="button"
        onClick={handleToggle}
        className="w-full min-h-[52px] px-4 py-3 flex items-center justify-between gap-3 text-left focus-visible:outline-2 focus-visible:outline-[#D97706]"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {revealed ? (
            <EyeOff className="w-4 h-4 shrink-0 text-[#D97706]" />
          ) : (
            <Lock className="w-4 h-4 shrink-0 text-[#D97706]" />
          )}
          <span className="text-sm font-bold truncate">
            {revealed ? '秘密情報を隠す' : '自分の役職・能力結果をこっそり確認'}
          </span>
        </div>
        <span className="text-xs font-medium text-[#D97706] whitespace-nowrap shrink-0 flex items-center gap-1">
          <Eye className="w-3.5 h-3.5" />
          {revealed ? '閉じる' : '表示'}
        </span>
      </button>

      {revealed && (
        <div
          className={`px-4 pb-4 pt-2 border-t space-y-3 ${
            isNightTheme ? 'border-[#2D3554]' : 'border-[#EFE8D8]'
          }`}
        >
          <div className="flex items-center gap-3.5">
            <img
              src={roleDef.imagePath}
              alt={roleDef.name}
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-xl object-cover shrink-0 border border-[#E5DEC9]"
            />
            <div className="min-w-0">
              <div className="text-xs text-[#8C7A6B]">
                {roleDef.team === 'culprit' ? '悪ガキ陣営' : '市民陣営'}
              </div>
              <div className="text-lg font-bold font-display">{roleDef.name}</div>
              <p className={`text-xs mt-0.5 ${isNightTheme ? 'text-[#B9C2DF]' : 'text-[#5C4E43]'}`}>
                {roleDef.shortSummary}
              </p>
            </div>
          </div>

          {mySecret.role === 'akugaki' && mySecret.hiddenLocationId && (
            <div
              className={`px-3 py-2.5 rounded-xl text-xs font-medium ${
                isNightTheme ? 'bg-[#35260C] text-[#FDE68A]' : 'bg-[#FEF3C7] text-[#78350F]'
              }`}
            >
              {hasConfessed
                ? `最初に隠した場所：${getLocationName(mySecret.hiddenLocationId, players)}（自白後はランダムで再配置されました）`
                : `隠した場所：${getLocationName(mySecret.hiddenLocationId, players)}`}
            </div>
          )}

          {mySecret.role === 'tensai' && mySecret.tensaiResults && (
            <div
              className={`px-3 py-2.5 rounded-xl text-xs space-y-1 ${
                isNightTheme ? 'bg-[#17253B] text-[#DBEAFE]' : 'bg-[#EFF6FF] text-[#1E3A8A]'
              }`}
            >
              <div className="font-bold">夜の調査結果：</div>
              {mySecret.tensaiResults.map((res) => (
                <div key={res.locationId} className="flex items-center justify-between gap-2">
                  <span>{getLocationName(res.locationId, players)}</span>
                  <span className="font-bold">
                    {res.hasPudding ? 'プリンあり！' : 'プリンなし'}
                  </span>
                </div>
              ))}
            </div>
          )}

          {mySecret.role === 'hanakiki' && mySecret.hanakikiResult && (
            <div
              className={`px-3 py-2.5 rounded-xl text-xs font-medium ${
                isNightTheme ? 'bg-[#172F24] text-[#D1FAE5]' : 'bg-[#ECFDF5] text-[#065F46]'
              }`}
            >
              夜の嗅覚結果：プリンは「
              <strong>
                {mySecret.hanakikiResult === 'shared' ? '共有スペース' : '誰かの自室'}
              </strong>
              」にあります
            </div>
          )}
        </div>
      )}
    </div>
  );
}
