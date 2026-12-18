import { useEffect, useState } from 'react';
import {
  Clock,
  Eye,
  EyeOff,
  Moon,
  Search,
  Sparkles,
  Sun,
  Sunset,
  Trophy,
  UserCheck,
  Vote,
  ArrowRight,
  ShieldAlert,
  HelpCircle,
  Megaphone,
  RotateCcw,
  Lock,
  Check,
  Settings2,
} from 'lucide-react';
import {
  ROLE_DEFINITIONS,
  SHARED_LOCATION_IDS,
  getLocationName,
  getPrivateLocationIds,
  type ClientRoomState,
  type ClientToServerMessage,
  type LocationId,
} from '../../shared/gameTypes';
import { HouseMap } from './HouseMap';
import { SecretCardDrawer } from './SecretCardDrawer';
import { sound } from '../utils/sound';

interface ActiveGameViewProps {
  roomState: ClientRoomState;
  passStates: Record<string, ClientRoomState> | null;
  onSend: (msg: ClientToServerMessage) => void;
  onLeaveRoom: () => void;
}

function useElapsedSeconds(sinceTimestamp: number): string {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const update = () => {
      setElapsed(Math.max(0, Math.floor((Date.now() - sinceTimestamp) / 1000)));
    };
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [sinceTimestamp]);

  const mins = String(Math.floor(elapsed / 60)).padStart(2, '0');
  const secs = String(elapsed % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export function ActiveGameView({
  roomState,
  passStates,
  onSend,
  onLeaveRoom,
}: ActiveGameViewProps) {
  const isPassMode = roomState.playMode === 'pass_and_play' && passStates !== null;

  const [passActivePlayerId, setPassActivePlayerId] = useState<string | null>(null);
  const [curtainOpen, setCurtainOpen] = useState(false);

  const [roleFlipped, setRoleFlipped] = useState(false);
  const [selectedLocations, setSelectedLocations] = useState<LocationId[]>([]);
  const [tensaiMode, setTensaiMode] = useState<'private_room' | 'shared_two'>('private_room');
  const [selectedVoteTarget, setSelectedVoteTarget] = useState<string | null>(null);

  useEffect(() => {
    setSelectedLocations([]);
    setSelectedVoteTarget(null);
    setRoleFlipped(false);
    setCurtainOpen(false);
    setPassActivePlayerId(null);

    if (roomState.phase === 'STEP2_NIGHT') {
      sound.playNight();
    } else if (
      roomState.phase === 'STEP7_RESULTS' ||
      roomState.phase === 'STEP3C_CONFESSION_ANNOUNCEMENT'
    ) {
      sound.playFoundPudding();
    }
  }, [roomState.phase, roomState.roundNumber]);

  useEffect(() => {
    setSelectedVoteTarget(null);
    setCurtainOpen(false);
    setPassActivePlayerId(null);
  }, [roomState.voting.isRevote]);

  useEffect(() => {
    if (roomState.pendingResult?.kind === 'exploration') {
      if (roomState.pendingResult.foundPudding) {
        sound.playFoundPudding();
      } else {
        sound.playEmptySearch();
      }
    }
  }, [roomState.pendingResult?.slot, roomState.pendingResult?.locationId]);

  const effectiveState: ClientRoomState = (() => {
    if (!isPassMode) return roomState;
    if (passActivePlayerId && passStates[passActivePlayerId]) {
      return passStates[passActivePlayerId];
    }
    return roomState;
  })();

  const totalPlayers = effectiveState.players.length;
  const isNight = effectiveState.phase === 'STEP2_NIGHT';
  const elapsedLabel = useElapsedSeconds(effectiveState.phaseStartedAt);
  const myPlayer = effectiveState.players.find((p) => p.id === effectiveState.myPlayerId)!;
  const isHost = roomState.players.find((p) => p.id === roomState.myPlayerId)?.isHost || isPassMode;

  const nextPassActorStep1 = isPassMode
    ? roomState.players.find((p) => {
        const st = passStates[p.id];
        if (!st) return false;
        if (st.mySecret.role === 'akugaki') {
          return !st.mySecret.hasConfirmedStep1 || st.mySecret.hiddenLocationId === null;
        }
        return !st.mySecret.hasConfirmedStep1;
      })
    : undefined;

  const nextPassActorStep2 = isPassMode
    ? roomState.players.find((p) => !passStates[p.id]?.mySecret.hasCompletedNight)
    : undefined;

  const nextPassActorConfession = isPassMode
    ? roomState.players.find((p) => !passStates[p.id]?.mySecret.hasConfirmedConfessionStep)
    : undefined;

  const passTargetInSequential =
    effectiveState.phase === 'STEP1_ROLE_AND_HIDE'
      ? nextPassActorStep1
      : effectiveState.phase === 'STEP2_NIGHT'
        ? nextPassActorStep2
        : effectiveState.phase === 'STEP3B_CONFESSION_DECISION'
          ? nextPassActorConfession
          : undefined;

  // Sequential Pass & Play Privacy Curtain for Step 1, Step 2, and Step 3B
  if (
    isPassMode &&
    (effectiveState.phase === 'STEP1_ROLE_AND_HIDE' ||
      effectiveState.phase === 'STEP2_NIGHT' ||
      effectiveState.phase === 'STEP3B_CONFESSION_DECISION') &&
    passTargetInSequential &&
    (!curtainOpen || passActivePlayerId !== passTargetInSequential.id)
  ) {
    const stepBadge =
      effectiveState.phase === 'STEP1_ROLE_AND_HIDE'
        ? 'STEP 1 · 役職確認'
        : effectiveState.phase === 'STEP2_NIGHT'
          ? 'STEP 2 · 夜の行動'
          : '朝の探索後 · 確認タイム';

    return (
      <div
        className={`min-h-[calc(100vh-56px)] flex items-center justify-center px-4 py-8 ${
          isNight ? 'bg-[#161925] text-[#F4F1EA]' : ''
        }`}
      >
        <div
          className={`w-full max-w-md rounded-3xl border p-6 text-center space-y-5 ${
            isNight ? 'bg-[#21263B] border-[#343C5E]' : 'bg-white border-[#E5DEC9]'
          }`}
        >
          <div className="text-xs font-bold text-[#D97706]">{stepBadge}</div>
          <h2 className="text-2xl font-bold leading-snug">
            {passTargetInSequential.name} さんに
            <br />
            端末を渡してください
          </h2>
          <p className={`text-sm ${isNight ? 'text-[#B9C2DF]' : 'text-[#5C4E43]'}`}>
            他の人に見られないように画面を開いてください。
          </p>
          <button
            type="button"
            onClick={() => {
              sound.playFlip();
              setPassActivePlayerId(passTargetInSequential.id);
              setCurtainOpen(true);
              setRoleFlipped(true);
              setSelectedLocations([]);
            }}
            className="w-full min-h-[52px] px-5 py-3 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white font-bold text-base transition-colors"
          >
            私は {passTargetInSequential.name} です（開く）
          </button>
        </div>
      </div>
    );
  }

  // Pass & Play Secret Vote Overlay
  const activeVotingPassPlayer =
    isPassMode && passActivePlayerId && effectiveState.voting.active
      ? roomState.players.find((p) => p.id === passActivePlayerId)
      : null;

  if (isPassMode && effectiveState.voting.active && activeVotingPassPlayer && !curtainOpen) {
    return (
      <div className="min-h-[calc(100vh-56px)] flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md rounded-3xl border border-[#E5DEC9] bg-white p-6 text-center space-y-5">
          <div className="text-xs font-bold text-[#B45309]">秘密の投票</div>
          <h2 className="text-2xl font-bold">{activeVotingPassPlayer.name} さんの投票</h2>
          <p className="text-sm text-[#5C4E43]">
            他の人に見られないように端末を持って開いてください。
          </p>
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                setCurtainOpen(true);
                setSelectedVoteTarget(null);
              }}
              className="w-full min-h-[52px] px-5 py-3 rounded-xl bg-[#B45309] hover:bg-[#92400E] text-white font-bold text-base"
            >
              投票画面を開く
            </button>
            <button
              type="button"
              onClick={() => {
                setPassActivePlayerId(null);
                setCurtainOpen(false);
              }}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-[#E5DEC9] text-sm font-bold text-[#5C4E43]"
            >
              話し合い画面に戻る
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleToggleSelectLocation = (locId: LocationId, maxSelect: number) => {
    sound.playTap();
    setSelectedLocations((prev) => {
      if (prev.includes(locId)) {
        return prev.filter((id) => id !== locId);
      }
      if (maxSelect === 1) {
        return [locId];
      }
      if (prev.length >= maxSelect) {
        return [...prev.slice(1), locId];
      }
      return [...prev, locId];
    });
  };

  const phaseHeaderInfo = (() => {
    switch (effectiveState.phase) {
      case 'STEP1_ROLE_AND_HIDE':
        return { step: 'STEP 1', title: '役職配布とプリンの隠蔽', icon: Eye };
      case 'STEP2_NIGHT':
        return { step: 'STEP 2', title: '夜（特殊能力の時間）', icon: Moon };
      case 'STEP3_MORNING':
        return { step: 'STEP 3', title: '朝の探索', icon: Sun };
      case 'STEP3B_CONFESSION_DECISION':
        return { step: '自白確認', title: '朝の探索終了', icon: Megaphone };
      case 'STEP3C_CONFESSION_ANNOUNCEMENT':
        return { step: '自白発生', title: '悪ガキが名乗り出た！', icon: Megaphone };
      case 'STEP4_NOON':
        return { step: 'STEP 4', title: '昼の探索', icon: Search };
      case 'STEP5_EVENING':
        return { step: 'STEP 5', title: '夕方の探索', icon: Sunset };
      case 'STEP6_FINAL_VOTE':
        return { step: 'STEP 6', title: '最終投票（悪ガキ逮捕）', icon: Vote };
      case 'STEP7_RESULTS':
        return { step: 'STEP 7', title: '結果発表', icon: Trophy };
      default:
        return { step: '', title: '', icon: HelpCircle };
    }
  })();

  const PhaseIcon = phaseHeaderInfo.icon;

  // STEP 7: Final Results View
  if (effectiveState.phase === 'STEP7_RESULTS' && effectiveState.finalReport) {
    const report = effectiveState.finalReport;
    const missingRoleDef = ROLE_DEFINITIONS[report.missingRole];
    const arrestedPlayer = report.arrestedPlayerId
      ? effectiveState.players.find((p) => p.id === report.arrestedPlayerId)
      : null;

    return (
      <div className="max-w-4xl mx-auto px-4 py-6 pb-24 space-y-6">
        <div
          className={`rounded-3xl border p-6 text-center space-y-2 ${
            report.culpritArrested && report.puddingFound
              ? 'bg-[#FFFBEB] border-[#D97706] text-[#78350F]'
              : !report.culpritArrested && !report.puddingFound
                ? 'bg-[#2B1D16] border-[#78350F] text-[#FEF3C7]'
                : 'bg-white border-[#E5DEC9] text-[#231B15]'
          }`}
        >
          <div className="text-xs font-bold tracking-wide opacity-80">
            第{effectiveState.roundNumber}戦 結果発表 · {effectiveState.playerCount}人プレイ
          </div>
          {report.hasConfessed && (
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#92400E] bg-[#FEF3C7] border border-[#F59E0B] rounded-lg px-3 py-1">
              <Megaphone className="w-3.5 h-3.5" />
              <span>悪ガキが自ら名乗り出ました！</span>
            </div>
          )}
          <h1 className="text-2xl sm:text-3xl font-bold">{report.outcomeHeadline}</h1>
          <p className="text-sm opacity-90">{report.outcomeSubtext}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column: Answer Key, Roles, Exploration History */}
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white rounded-2xl border border-[#E5DEC9] p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[#231B15]">事件の真相</h2>
                <span className="text-xs font-bold text-[#7A6B5D]">
                  自白の有無：{report.hasConfessed ? '自白あり' : '自白なし'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="p-3.5 rounded-xl bg-[#FBF8F1] border border-[#EFE8D8] space-y-1">
                  <div className="text-xs text-[#7A6B5D]">
                    {report.hasConfessed ? '最終的なプリンの場所（再配置後）' : 'プリンの隠し場所'}
                  </div>
                  <div className="font-bold text-base text-[#92400E]">
                    {getLocationName(report.puddingLocationId, effectiveState.players)}
                  </div>
                  <div className="text-xs text-[#5C4E43]">
                    最初にプリンを隠した場所：
                    <strong>
                      {getLocationName(report.initialPuddingLocationId, effectiveState.players)}
                    </strong>
                  </div>
                  <div className="text-xs text-[#5C4E43]">
                    {report.puddingFound ? '探索で発見されました' : '最後まで見つかりませんでした'}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#FBF8F1] border border-[#EFE8D8] space-y-1">
                  <div className="text-xs text-[#7A6B5D]">
                    {report.hasConfessed ? '悪ガキの逮捕結果（自白）' : '悪ガキの逮捕結果（最終投票）'}
                  </div>
                  <div className="font-bold text-base text-[#231B15]">
                    {arrestedPlayer
                      ? `${arrestedPlayer.name} を${report.hasConfessed ? '確保（自白）' : '逮捕'}`
                      : '逮捕者なし（同票決着）'}
                  </div>
                  <div className="text-xs text-[#5C4E43]">
                    {report.hasConfessed
                      ? '悪ガキが自ら自白して確保されました'
                      : report.culpritArrested
                        ? '見事、悪ガキを逮捕しました！'
                        : '悪ガキは逃げ切りました！'}
                  </div>
                </div>
              </div>

              <div className="text-xs text-[#6B5D51] pt-1">
                欠けた役職：<strong>{missingRoleDef.name}</strong>
                {effectiveState.playerCount === 4 &&
                  report.missingRole === 'shonen' &&
                  '（2枚のうち1枚欠け）'}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#E5DEC9] p-5 space-y-3">
              <h2 className="text-base font-bold text-[#231B15]">
                全プレイヤーの役職と能力使用結果
              </h2>
              <div className="space-y-2.5">
                {report.playerRoles.map((pr) => {
                  const roleDef = ROLE_DEFINITIONS[pr.role];
                  const log = report.abilityLogs.find((l) => l.playerId === pr.playerId);
                  const isCulprit = pr.role === 'akugaki';
                  const wasArrested = report.arrestedPlayerId === pr.playerId;

                  return (
                    <div
                      key={pr.playerId}
                      className={`p-3 rounded-xl border flex items-start gap-3 ${
                        isCulprit
                          ? 'bg-[#FFFBEB] border-[#EAB308]'
                          : 'bg-[#FBF8F1] border-[#EFE8D8]'
                      }`}
                    >
                      <img
                        src={roleDef.imagePath}
                        alt={roleDef.name}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-lg object-cover shrink-0 border border-[#E5DEC9]"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="font-bold text-sm text-[#231B15]">{pr.playerName}</span>
                          <span className="text-xs font-bold text-[#92400E]">· {roleDef.name}</span>
                          {wasArrested && (
                            <span className="text-xs font-bold text-[#B91C1C]">
                              · {report.hasConfessed ? '自白により確保' : '逮捕'}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#4A3F36] mt-1">{log?.summary}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#E5DEC9] p-5 space-y-3">
              <h2 className="text-base font-bold text-[#231B15]">朝・昼・夕方の探索履歴</h2>
              <div className="divide-y divide-[#EFE8D8]">
                {effectiveState.explorations.map((exp, idx) => (
                  <div
                    key={`${exp.slot}-${idx}`}
                    className={`py-2.5 flex items-center justify-between gap-2 text-sm ${
                      exp.invalidated ? 'opacity-65' : ''
                    }`}
                  >
                    <div>
                      <span className="font-bold text-[#6B5D51] mr-2">
                        {exp.slotLabel}
                        {exp.invalidated && '（自白により無効）'}
                      </span>
                      <span
                        className={`font-bold text-[#231B15] ${exp.invalidated ? 'line-through' : ''}`}
                      >
                        {getLocationName(exp.locationId, effectiveState.players)}
                      </span>
                      {exp.resolutionMethod === 'random' && (
                        <span className="text-xs text-[#7A6B5D] ml-1.5">（ランダム決定）</span>
                      )}
                    </div>
                    <span
                      className={`text-xs font-bold shrink-0 ${
                        exp.invalidated
                          ? 'text-[#7A6B5D]'
                          : exp.foundPudding
                            ? 'text-[#B45309]'
                            : 'text-[#7A6B5D]'
                      }`}
                    >
                      {exp.invalidated
                        ? exp.foundPudding
                          ? '発見（無効）'
                          : 'なし（無効）'
                        : exp.foundPudding
                          ? 'プリン発見！'
                          : 'なし'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Points & Next Round */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white rounded-2xl border border-[#E5DEC9] p-5 space-y-3">
              <h2 className="text-base font-bold text-[#231B15] flex items-center gap-2">
                <Trophy className="w-4 h-4 text-[#D97706]" />
                今回の獲得ポイント・累計順位
              </h2>
              <div className="divide-y divide-[#EFE8D8]">
                {[...report.scores]
                  .sort((a, b) => b.totalScore - a.totalScore)
                  .map((row) => {
                    const totalGain = row.roundDelta + row.bonusDelta;
                    return (
                      <div key={row.playerId} className="py-3 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-[#231B15] truncate">
                            {row.playerName}
                          </div>
                          <div className="text-xs text-[#6B5D51]">
                            {ROLE_DEFINITIONS[row.role].name} · 今回{' '}
                            <span
                              className={`font-mono-nums font-bold ${
                                totalGain >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
                              }`}
                            >
                              {totalGain >= 0 ? `+${totalGain}` : totalGain}
                            </span>
                            {row.bonusDelta > 0 && '（自室逃げ切り+2含む）'}
                          </div>
                        </div>
                        <div className="text-lg font-bold font-mono-nums text-[#92400E] shrink-0">
                          {row.totalScore} pt
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            {isHost && (
              <div className="bg-white rounded-2xl border border-[#E5DEC9] p-4 space-y-2.5">
                <div className="text-xs font-bold text-[#5C4E43]">次戦の自白モード設定</div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playTap();
                      onSend({ type: 'set_confession_mode', enabled: false });
                    }}
                    className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1 ${
                      !effectiveState.confessionModeEnabled
                        ? 'bg-[#FFFBEB] border-[#D97706] text-[#92400E]'
                        : 'bg-[#FBF8F1] border-[#E5DEC9] text-[#6B5D51]'
                    }`}
                  >
                    {!effectiveState.confessionModeEnabled && <Check className="w-3.5 h-3.5" />}
                    <span>自白なし</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playTap();
                      onSend({ type: 'set_confession_mode', enabled: true });
                    }}
                    className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1 ${
                      effectiveState.confessionModeEnabled
                        ? 'bg-[#FFFBEB] border-[#D97706] text-[#92400E]'
                        : 'bg-[#FBF8F1] border-[#E5DEC9] text-[#6B5D51]'
                    }`}
                  >
                    {effectiveState.confessionModeEnabled && <Check className="w-3.5 h-3.5" />}
                    <span>自白あり</span>
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              {isHost ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playPhaseAdvance();
                      onSend({ type: 'next_round' });
                    }}
                    className="w-full min-h-[52px] px-5 py-3 rounded-xl bg-[#B45309] hover:bg-[#92400E] text-white font-bold text-base flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>次のゲームに進む（第{effectiveState.roundNumber + 1}戦）</span>
                    <ArrowRight className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playTap();
                      onSend({ type: 'return_to_lobby' });
                    }}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-[#D8CEBC] bg-[#FBF8F1] hover:bg-[#F3ECE0] text-sm font-bold text-[#4A3F36] flex items-center justify-center gap-1.5"
                  >
                    <Settings2 className="w-4 h-4" />
                    <span>設定・人数変更のためロビーに戻る</span>
                  </button>
                </>
              ) : (
                <div className="w-full min-h-[50px] px-4 py-3 rounded-xl bg-[#F3ECE0] text-[#5C4E43] text-sm font-bold flex items-center justify-center text-center">
                  ホストが「次のゲーム」を開始するのを待っています…
                </div>
              )}

              <button
                type="button"
                onClick={onLeaveRoom}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-[#DFD5C3] bg-white hover:bg-[#F5EFE2] text-sm font-bold text-[#5C4E43]"
              >
                部屋を退出する
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const activeExplorations = effectiveState.explorations.filter((e) => !e.invalidated);
  const totalLocationsCount = effectiveState.playerCount === 4 ? 8 : 7;
  const exploredCount = activeExplorations.length;
  const unexploredCount = Math.max(0, totalLocationsCount - exploredCount);
  const visibleCulpritSecretLocationId =
    (!isPassMode || curtainOpen) &&
    effectiveState.mySecret.role === 'akugaki' &&
    !effectiveState.hasConfessed
      ? effectiveState.mySecret.hiddenLocationId
      : null;
  const confessedCulprit = effectiveState.confessedCulpritId
    ? effectiveState.players.find((p) => p.id === effectiveState.confessedCulpritId)
    : null;
  const ownRoomId = `room_${myPlayer.slotIndex}` as LocationId;

  return (
    <div
      className={`min-h-[calc(100vh-56px)] transition-colors duration-300 ${
        isNight ? 'bg-[#161925] text-[#F4F1EA]' : 'bg-[#FBF8F1] text-[#231B15]'
      }`}
    >
      <div className="max-w-5xl mx-auto px-4 py-4 pb-24 lg:pb-10 space-y-4">
        <div
          className={`rounded-2xl border px-4 py-3 flex items-center justify-between gap-3 ${
            isNight ? 'bg-[#21263B] border-[#343C5E]' : 'bg-white border-[#E5DEC9]'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                isNight ? 'bg-[#2F3757] text-[#FBBF24]' : 'bg-[#FEF3C7] text-[#B45309]'
              }`}
            >
              <PhaseIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className={`text-xs font-bold ${isNight ? 'text-[#A5B4FC]' : 'text-[#92400E]'}`}>
                第{effectiveState.roundNumber}戦 · {effectiveState.playerCount}人 ·{' '}
                {phaseHeaderInfo.step}
                {effectiveState.puddingFoundSoFar && ' · プリン発見済み'}
                {effectiveState.hasConfessed && ' · 自白済み'}
              </div>
              <h1 className="text-base sm:text-lg font-bold truncate">{phaseHeaderInfo.title}</h1>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-xs font-mono-nums shrink-0 opacity-80">
            <Clock className="w-3.5 h-3.5" />
            <span>{elapsedLabel}</span>
          </div>
        </div>

        {effectiveState.hasConfessed &&
          (effectiveState.phase === 'STEP4_NOON' || effectiveState.phase === 'STEP5_EVENING') && (
            <div className="rounded-2xl border border-[#F59E0B] bg-[#FFFBEB] px-4 py-3 text-xs text-[#78350F] flex items-start gap-2.5">
              <RotateCcw className="w-4 h-4 shrink-0 mt-0.5 text-[#B45309]" />
              <div>
                <strong>
                  悪ガキ（{confessedCulprit?.name}）が自白して確保されました！
                </strong>
                <span className="block mt-0.5">
                  朝の探索結果は無効になり、プリンは悪ガキの自室または共有スペースのどこかにランダムで再配置されています。昼・夕方の探索でプリンを見つけ出しましょう（最終投票はありません）。
                </span>
              </div>
            </div>
          )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 space-y-4">
            {!isPassMode &&
              effectiveState.phase !== 'STEP1_ROLE_AND_HIDE' &&
              effectiveState.phase !== 'STEP3C_CONFESSION_ANNOUNCEMENT' && (
                <SecretCardDrawer
                  mySecret={effectiveState.mySecret}
                  players={effectiveState.players}
                  isNightTheme={isNight}
                  hasConfessed={effectiveState.hasConfessed}
                />
              )}

            {/* STEP 1: ROLE DISTRIBUTION & HIDE PUDDING */}
            {effectiveState.phase === 'STEP1_ROLE_AND_HIDE' && effectiveState.mySecret.role && (
              <div className="space-y-4">
                {(() => {
                  const roleDef = ROLE_DEFINITIONS[effectiveState.mySecret.role];
                  const isCulprit = effectiveState.mySecret.role === 'akugaki';
                  const hideChoices: LocationId[] = [ownRoomId, ...SHARED_LOCATION_IDS];

                  if (!roleFlipped && !isPassMode) {
                    return (
                      <div className="bg-white rounded-3xl border border-[#E5DEC9] p-6 text-center space-y-4">
                        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center">
                          <Eye className="w-7 h-7" />
                        </div>
                        <div className="space-y-1">
                          <h2 className="text-xl font-bold">{myPlayer.name} さんの役職カード</h2>
                          <p className="text-sm text-[#5C4E43]">
                            他の人に画面を見られない状態でタップしてください。
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            sound.playFlip();
                            setRoleFlipped(true);
                          }}
                          className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-[#B45309] hover:bg-[#92400E] text-white font-bold text-base transition-colors"
                        >
                          タップして役職を見る
                        </button>
                      </div>
                    );
                  }

                  return (
                    <div className="bg-white rounded-3xl border border-[#E5DEC9] p-5 space-y-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <img
                            src={roleDef.imagePath}
                            alt={roleDef.name}
                            referrerPolicy="no-referrer"
                            className="w-20 h-20 rounded-2xl object-cover shrink-0 border border-[#E5DEC9]"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#92400E]">
                              {myPlayer.name} さんの役職 ·{' '}
                              {roleDef.team === 'culprit' ? '悪ガキ陣営' : '市民陣営'}
                            </div>
                            <h2 className="text-2xl font-bold mt-0.5">{roleDef.name}</h2>
                            <p className="text-xs text-[#4A3F36] mt-1 leading-relaxed">
                              {roleDef.abilityDetail}
                            </p>
                          </div>
                        </div>

                        {!isPassMode && (
                          <button
                            type="button"
                            onClick={() => setRoleFlipped(false)}
                            className="min-h-[40px] px-2.5 rounded-lg border border-[#E5DEC9] text-xs font-bold text-[#5C4E43] flex items-center gap-1 shrink-0"
                          >
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>隠す</span>
                          </button>
                        )}
                      </div>

                      {isCulprit ? (
                        effectiveState.mySecret.hasConfirmedStep1 ? (
                          <div className="p-4 rounded-2xl bg-[#FEF3C7] border border-[#D97706] text-sm font-bold text-[#78350F] space-y-1">
                            <div>プリンを隠しました！</div>
                            <div className="text-xs font-normal">
                              隠し場所：
                              {getLocationName(
                                effectiveState.mySecret.hiddenLocationId!,
                                effectiveState.players
                              )}
                            </div>
                            <div className="text-xs font-normal pt-1">
                              他のプレイヤーの確認完了を待っています（
                              {effectiveState.step1ReadyCount} / {totalPlayers}人完了）
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-3 pt-2 border-t border-[#EFE8D8]">
                            <div className="text-sm font-bold text-[#231B15]">
                              プリンを隠す場所を1つ選んでください
                            </div>
                            <p className="text-xs text-[#6B5D51]">
                              自分の部屋（{getLocationName(ownRoomId, effectiveState.players)}
                              ）または共有スペース4か所から選べます。他の人の部屋には隠せません。
                            </p>
                            <HouseMap
                              playerCount={effectiveState.playerCount}
                              players={effectiveState.players}
                              explorations={[]}
                              selectableIds={hideChoices}
                              selectedIds={selectedLocations}
                              onToggleLocation={(id) => handleToggleSelectLocation(id, 1)}
                              lockedPrivateHint="他人の部屋には隠せません"
                            />
                            <button
                              type="button"
                              disabled={selectedLocations.length !== 1}
                              onClick={() => {
                                sound.playPhaseAdvance();
                                onSend({
                                  type: 'step1_hide_pudding',
                                  playerId: myPlayer.id,
                                  locationId: selectedLocations[0],
                                });
                                if (isPassMode) {
                                  setCurtainOpen(false);
                                  setPassActivePlayerId(null);
                                }
                              }}
                              className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-[#B45309] hover:bg-[#92400E] disabled:bg-[#D6CFC2] text-white font-bold text-base transition-colors"
                            >
                              ここにプリンを隠す
                            </button>
                          </div>
                        )
                      ) : effectiveState.mySecret.hasConfirmedStep1 ? (
                        <div className="p-4 rounded-2xl bg-[#F5EFE2] text-sm font-bold text-[#4A3F36]">
                          確認完了！他のプレイヤーを待っています（{effectiveState.step1ReadyCount} /{' '}
                          {totalPlayers}人完了）
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            sound.playPhaseAdvance();
                            onSend({ type: 'step1_confirm_role', playerId: myPlayer.id });
                            if (isPassMode) {
                              setCurtainOpen(false);
                              setPassActivePlayerId(null);
                            }
                          }}
                          className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-[#B45309] hover:bg-[#92400E] text-white font-bold text-base transition-colors"
                        >
                          役職を確認した（次へ）
                        </button>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}

            {/* STEP 2: NIGHT PHASE */}
            {effectiveState.phase === 'STEP2_NIGHT' && effectiveState.mySecret.role && (
              <div className="bg-[#21263B] rounded-3xl border border-[#343C5E] p-5 space-y-5">
                {effectiveState.mySecret.role === 'tensai' && (
                  <div className="space-y-4">
                    <div>
                      <div className="text-xs font-bold text-[#FBBF24]">
                        天才の能力 · {myPlayer.name}
                      </div>
                      <h2 className="text-xl font-bold mt-1">今夜、どこを調査しますか？</h2>
                    </div>

                    {effectiveState.mySecret.tensaiResults ? (
                      <div className="space-y-4">
                        <div className="p-4 rounded-2xl bg-[#17253B] border border-[#3B82F6]/40 space-y-2">
                          <div className="text-xs font-bold text-[#93C5FD]">
                            調査結果（あなただけに公開）
                          </div>
                          {effectiveState.mySecret.tensaiResults.map((res) => (
                            <div
                              key={res.locationId}
                              className="flex items-center justify-between py-1.5 border-b border-white/10 last:border-0 text-sm"
                            >
                              <span>{getLocationName(res.locationId, effectiveState.players)}</span>
                              <span
                                className={`font-bold ${
                                  res.hasPudding ? 'text-[#FBBF24]' : 'text-[#94A3B8]'
                                }`}
                              >
                                {res.hasPudding ? 'プリンあり！' : 'プリンなし'}
                              </span>
                            </div>
                          ))}
                        </div>

                        {effectiveState.mySecret.hasCompletedNight ? (
                          <div className="p-3.5 rounded-xl bg-[#191D2E] text-sm text-[#B9C2DF]">
                            完了！朝になるのを待っています（{effectiveState.nightReadyCount} /{' '}
                            {totalPlayers}人完了）
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              sound.playPhaseAdvance();
                              onSend({ type: 'night_confirm_ready', playerId: myPlayer.id });
                              if (isPassMode) {
                                setCurtainOpen(false);
                                setPassActivePlayerId(null);
                              }
                            }}
                            className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white font-bold text-base"
                          >
                            結果を確認した（朝を待つ）
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#161925] rounded-xl">
                          <button
                            type="button"
                            onClick={() => {
                              sound.playTap();
                              setTensaiMode('private_room');
                              setSelectedLocations([]);
                            }}
                            className={`min-h-[44px] px-2.5 py-2 rounded-lg text-xs font-bold transition-colors ${
                              tensaiMode === 'private_room'
                                ? 'bg-[#343C5E] text-white'
                                : 'text-[#9BA4C4] hover:text-white'
                            }`}
                          >
                            誰か1人の自室
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              sound.playTap();
                              setTensaiMode('shared_two');
                              setSelectedLocations([]);
                            }}
                            className={`min-h-[44px] px-2.5 py-2 rounded-lg text-xs font-bold transition-colors ${
                              tensaiMode === 'shared_two'
                                ? 'bg-[#343C5E] text-white'
                                : 'text-[#9BA4C4] hover:text-white'
                            }`}
                          >
                            共有スペース2か所
                          </button>
                        </div>

                        <HouseMap
                          playerCount={effectiveState.playerCount}
                          players={effectiveState.players}
                          explorations={[]}
                          selectableIds={
                            tensaiMode === 'private_room'
                              ? getPrivateLocationIds(effectiveState.playerCount)
                              : SHARED_LOCATION_IDS
                          }
                          selectedIds={selectedLocations}
                          onToggleLocation={(id) =>
                            handleToggleSelectLocation(id, tensaiMode === 'private_room' ? 1 : 2)
                          }
                          isNightTheme
                        />

                        <button
                          type="button"
                          disabled={
                            selectedLocations.length !== (tensaiMode === 'private_room' ? 1 : 2)
                          }
                          onClick={() => {
                            sound.playFlip();
                            onSend({
                              type: 'night_tensai_inspect',
                              playerId: myPlayer.id,
                              mode: tensaiMode,
                              targets: selectedLocations,
                            });
                          }}
                          className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-[#D97706] hover:bg-[#B45309] disabled:bg-[#323852] disabled:text-[#7E87A8] text-white font-bold text-base"
                        >
                          {tensaiMode === 'private_room'
                            ? '選んだ自室を調べる（1か所）'
                            : `選んだ共有スペースを調べる（${selectedLocations.length}/2か所）`}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {effectiveState.mySecret.role === 'hanakiki' && (
                  <div className="space-y-4">
                    <div>
                      <div className="text-xs font-bold text-[#34D399]">
                        鼻利きの能力 · {myPlayer.name}
                      </div>
                      <h2 className="text-xl font-bold mt-1">甘いプリンの匂いを辿る</h2>
                    </div>

                    {effectiveState.mySecret.hanakikiResult ? (
                      <div className="space-y-4">
                        <div className="p-5 rounded-2xl bg-[#132A22] border border-[#10B981]/40 space-y-1.5">
                          <div className="text-xs font-bold text-[#6EE7B7]">
                            嗅覚の結果（あなただけに公開）
                          </div>
                          <div className="text-lg font-bold text-white">
                            プリンは「
                            {effectiveState.mySecret.hanakikiResult === 'shared'
                              ? '共有スペース'
                              : '誰かの自室'}
                            」にあります！
                          </div>
                        </div>

                        {effectiveState.mySecret.hasCompletedNight ? (
                          <div className="p-3.5 rounded-xl bg-[#191D2E] text-sm text-[#B9C2DF]">
                            完了！朝になるのを待っています（{effectiveState.nightReadyCount} /{' '}
                            {totalPlayers}人完了）
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              sound.playPhaseAdvance();
                              onSend({ type: 'night_confirm_ready', playerId: myPlayer.id });
                              if (isPassMode) {
                                setCurtainOpen(false);
                                setPassActivePlayerId(null);
                              }
                            }}
                            className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white font-bold text-base"
                          >
                            結果を確認した（朝を待つ）
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <p className="text-sm text-[#B9C2DF]">
                          家の中に漂う匂いから、プリンが「共有スペース」にあるか「誰かの自室」にあるかを判別します。
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            sound.playFlip();
                            onSend({ type: 'night_hanakiki_sniff', playerId: myPlayer.id });
                          }}
                          className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white font-bold text-base"
                        >
                          匂いを嗅いでみる
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {(effectiveState.mySecret.role === 'akugaki' ||
                  effectiveState.mySecret.role === 'shonen') && (
                  <div className="space-y-4">
                    <div>
                      <div className="text-xs font-bold text-[#A5B4FC]">
                        夜の時間 · {myPlayer.name}
                      </div>
                      <h2 className="text-xl font-bold mt-1">夜が更けています…</h2>
                    </div>
                    <p className="text-sm text-[#B9C2DF] leading-relaxed">
                      今夜使える特殊能力はありません。他のプレイヤーの行動と合わせるため、準備ができたら下のボタンを押してください。
                    </p>
                    {effectiveState.mySecret.hasCompletedNight ? (
                      <div className="p-3.5 rounded-xl bg-[#191D2E] text-sm text-[#B9C2DF]">
                        待機中…（{effectiveState.nightReadyCount} / {totalPlayers}人完了）
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          sound.playPhaseAdvance();
                          onSend({ type: 'night_confirm_ready', playerId: myPlayer.id });
                          if (isPassMode) {
                            setCurtainOpen(false);
                            setPassActivePlayerId(null);
                          }
                        }}
                        className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-[#3B446B] hover:bg-[#495482] text-white font-bold text-base"
                      >
                        朝を迎える準備OK
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* STEP 3B: CONFESSION DECISION */}
            {effectiveState.phase === 'STEP3B_CONFESSION_DECISION' && (
              <div className="bg-white rounded-3xl border border-[#E5DEC9] p-6 space-y-4">
                {effectiveState.mySecret.role === 'akugaki' ? (
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <div className="text-xs font-bold text-[#B45309]">
                        悪ガキ専用選択 · {myPlayer.name}
                      </div>
                      <h2 className="text-2xl font-bold">自白しますか？</h2>
                      <p className="text-sm text-[#5C4E43] leading-relaxed">
                        自白すると全員に正体が公開されて確保確定となりますが、プリンが自分の部屋または共有スペースA〜Dのどこかにランダムで再配置され、朝の探索結果が無効になります。
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          sound.playFoundPudding();
                          onSend({
                            type: 'confession_decide',
                            playerId: myPlayer.id,
                            confess: true,
                          });
                          if (isPassMode) {
                            setCurtainOpen(false);
                            setPassActivePlayerId(null);
                          }
                        }}
                        className="min-h-[52px] px-5 py-3 rounded-xl bg-[#B45309] hover:bg-[#92400E] text-white font-bold text-base"
                      >
                        自白する
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          sound.playPhaseAdvance();
                          onSend({
                            type: 'confession_decide',
                            playerId: myPlayer.id,
                            confess: false,
                          });
                          if (isPassMode) {
                            setCurtainOpen(false);
                            setPassActivePlayerId(null);
                          }
                        }}
                        className="min-h-[52px] px-5 py-3 rounded-xl border border-[#D8CEBC] bg-[#FBF8F1] hover:bg-[#F3ECE0] text-[#231B15] font-bold text-base"
                      >
                        自白しない
                      </button>
                    </div>
                  </div>
                ) : isPassMode ? (
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <div className="text-xs font-bold text-[#6B5D51]">
                        確認画面 · {myPlayer.name}
                      </div>
                      <h2 className="text-xl font-bold">朝の探索が終わりました</h2>
                      <p className="text-sm text-[#5C4E43]">
                        あなたは市民陣営のため、特別な選択はありません。下のボタンを押して次の人に渡してください。
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playPhaseAdvance();
                        onSend({ type: 'confession_confirm_wait', playerId: myPlayer.id });
                        setCurtainOpen(false);
                        setPassActivePlayerId(null);
                      }}
                      className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-[#B45309] hover:bg-[#92400E] text-white font-bold text-base"
                    >
                      確認して次へ
                    </button>
                  </div>
                ) : (
                  <div className="text-center py-4 space-y-2">
                    <div className="text-xs font-bold text-[#92400E]">自白ありモード</div>
                    <h2 className="text-xl font-bold">次のフェーズへ進む準備をしています…</h2>
                    <p className="text-sm text-[#5C4E43]">
                      悪ガキが自白するかどうかを判断しています。そのままお待ちください。
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* STEP 3C: CONFESSION ANNOUNCEMENT */}
            {effectiveState.phase === 'STEP3C_CONFESSION_ANNOUNCEMENT' && (
              <div className="rounded-3xl border-2 border-[#D97706] bg-[#FFFBEB] p-6 space-y-4 text-[#78350F]">
                <div className="flex items-center gap-2 text-xs font-bold text-[#B45309]">
                  <Megaphone className="w-4 h-4 shrink-0" />
                  <span>緊急発表</span>
                </div>
                <h2 className="text-2xl font-bold">悪ガキが自ら名乗り出た！</h2>
                <blockquote className="p-4 rounded-2xl bg-white border border-[#F59E0B]/50 text-sm sm:text-base font-bold leading-relaxed text-[#231B15]">
                  「僕が犯人だよごめんなさい！でもどこにプリンを隠したか忘れちゃった！」
                </blockquote>
                <div className="text-xs space-y-1 leading-relaxed">
                  <p className="font-bold">
                    悪ガキは <strong>{confessedCulprit?.name}</strong> さんでした！（確保が確定しました）
                  </p>
                  <p>
                    プリンは悪ガキの自室または共有スペースA〜Dのどこかにランダムで再配置され、朝の探索結果は無効になりました。これから昼・夕方の探索を続けます。
                  </p>
                </div>

                {isPassMode ? (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playPhaseAdvance();
                      for (const p of roomState.players) {
                        onSend({ type: 'ack_confession', playerId: p.id });
                      }
                    }}
                    className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-[#B45309] hover:bg-[#92400E] text-white font-bold text-base"
                  >
                    全員で確認して昼の探索へ進む
                  </button>
                ) : effectiveState.mySecret.hasAckPhaseResult ? (
                  <div className="p-3.5 rounded-xl bg-black/5 text-sm font-bold text-center">
                    他のプレイヤーの確認を待っています（{effectiveState.confessionAckCount} /{' '}
                    {totalPlayers}人）
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playPhaseAdvance();
                      onSend({ type: 'ack_confession', playerId: myPlayer.id });
                    }}
                    className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-[#B45309] hover:bg-[#92400E] text-white font-bold text-base"
                  >
                    確認して昼の探索へ進む
                  </button>
                )}
              </div>
            )}

            {/* PENDING EXPLORATION RESULT BANNER */}
            {effectiveState.pendingResult?.kind === 'exploration' && (
              <div
                className={`rounded-3xl border p-5 sm:p-6 space-y-4 ${
                  effectiveState.pendingResult.foundPudding
                    ? 'bg-[#FFFBEB] border-[#D97706] text-[#78350F]'
                    : 'bg-white border-[#E5DEC9] text-[#231B15]'
                }`}
              >
                <div className="space-y-1">
                  <div className="text-xs font-bold">
                    {effectiveState.pendingResult.slotLabel}の探索結果
                    {effectiveState.pendingResult.resolutionMethod === 'revote' && ' · 再投票で決定'}
                    {effectiveState.pendingResult.resolutionMethod === 'random' &&
                      ' · 同票のためランダム決定'}
                  </div>
                  <h2 className="text-2xl font-bold flex items-center gap-2">
                    {effectiveState.pendingResult.foundPudding && (
                      <Sparkles className="w-6 h-6 text-[#D97706] shrink-0" />
                    )}
                    <span>
                      {getLocationName(
                        effectiveState.pendingResult.locationId!,
                        effectiveState.players
                      )}
                    </span>
                  </h2>
                  <p className="text-base font-bold pt-1">
                    {effectiveState.pendingResult.foundPudding
                      ? effectiveState.hasConfessed
                        ? 'プリンを発見しました！！（悪ガキも確保済みのため結果発表へ進みます）'
                        : 'プリンを発見しました！！（ゲームは最後まで続行します）'
                      : 'ここにはプリンはありませんでした…'}
                  </p>
                </div>

                <HouseMap
                  playerCount={effectiveState.playerCount}
                  players={effectiveState.players}
                  explorations={effectiveState.explorations}
                  showVoteCounts
                  voteCountsByTarget={effectiveState.voting.voteCountsByTarget}
                  winningLocationId={effectiveState.pendingResult.locationId || null}
                  secretHiddenId={visibleCulpritSecretLocationId}
                />

                <div className="p-3.5 rounded-xl bg-black/5 space-y-1 text-xs">
                  <div className="font-bold opacity-75">投票内訳</div>
                  {effectiveState.pendingResult.voteBreakdown.map((vb) => (
                    <div key={vb.targetId} className="flex items-center justify-between">
                      <span>{getLocationName(vb.targetId as LocationId, effectiveState.players)}</span>
                      <span className="font-mono-nums font-bold">{vb.count} 票</span>
                    </div>
                  ))}
                </div>

                {isPassMode ? (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playPhaseAdvance();
                      for (const p of roomState.players) {
                        onSend({ type: 'ack_phase_result', playerId: p.id });
                      }
                    }}
                    className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-[#B45309] hover:bg-[#92400E] text-white font-bold text-base"
                  >
                    全員で確認して次へ進む
                  </button>
                ) : effectiveState.mySecret.hasAckPhaseResult ? (
                  <div className="p-3.5 rounded-xl bg-black/5 text-sm font-bold text-center">
                    他のプレイヤーの確認を待っています（{effectiveState.pendingResult.ackCount} /{' '}
                    {totalPlayers}人）
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playPhaseAdvance();
                      onSend({ type: 'ack_phase_result', playerId: myPlayer.id });
                    }}
                    className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-[#B45309] hover:bg-[#92400E] text-white font-bold text-base"
                  >
                    確認して次へ進む
                  </button>
                )}
              </div>
            )}

            {/* STEP 3 / STEP 4 / STEP 5: EXPLORATION VOTING */}
            {(effectiveState.phase === 'STEP3_MORNING' ||
              effectiveState.phase === 'STEP4_NOON' ||
              effectiveState.phase === 'STEP5_EVENING') &&
              !effectiveState.pendingResult && (
                <div className="bg-white rounded-3xl border border-[#E5DEC9] p-4 sm:p-5 space-y-4">
                  <div className="space-y-2">
                    {effectiveState.voting.isRevote && (
                      <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] text-xs font-bold text-[#991B1B]">
                        同票のため再投票を行います！（もう一度同票の場合はランダムで決定します）
                      </div>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B5D51] pb-2 border-b border-[#EFE8D8]">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <span className="font-bold text-[#92400E]">
                          現在のフェーズ：
                          {effectiveState.phase === 'STEP3_MORNING'
                            ? '朝'
                            : effectiveState.phase === 'STEP4_NOON'
                              ? '昼'
                              : '夕方'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-nums">
                          探索済み <strong>{exploredCount}</strong>か所 / 未探索{' '}
                          <strong>{unexploredCount}</strong>か所
                        </span>
                      </div>
                      <span className="font-mono-nums font-bold text-[#4A3F36]">
                        投票 {effectiveState.voting.votedCount} / {totalPlayers}人完了
                      </span>
                    </div>

                    <h2 className="text-base sm:text-lg font-bold text-[#231B15]">
                      探索する場所をマップから1つ選んで投票してください
                    </h2>
                    <p className="text-xs text-[#6B5D51] leading-relaxed">
                      {effectiveState.phase === 'STEP5_EVENING'
                        ? '夕方は未探索の共有スペースと自分以外の自室をタップできます（自室には投票不可）。'
                        : '朝と昼は未探索の共有スペースのみタップして投票できます。'}
                      {!isPassMode && ' 投票完了前なら別の部屋を選んで変更できます。'}
                    </p>
                  </div>

                  {isPassMode && !curtainOpen ? (
                    <div className="space-y-4">
                      <HouseMap
                        playerCount={effectiveState.playerCount}
                        players={effectiveState.players}
                        explorations={effectiveState.explorations}
                        lockedPrivateHint="夕方から探索可"
                      />
                      <div className="pt-2 border-t border-[#EFE8D8] space-y-2.5">
                        <div className="text-xs font-bold text-[#6B5D51]">
                          話し合いが終わったら、各自のボタンから順番に投票してください（
                          {effectiveState.voting.votedCount} / {totalPlayers}人完了）
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {roomState.players.map((p) => {
                            const hasVoted = passStates[p.id]?.mySecret.myVoteTarget !== null;
                            return (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => {
                                  sound.playTap();
                                  setPassActivePlayerId(p.id);
                                  setCurtainOpen(false);
                                }}
                                className={`min-h-[48px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-bold transition-colors truncate ${
                                  hasVoted
                                    ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
                                    : 'bg-[#FBF8F1] border-[#D8CEBC] text-[#231B15] hover:bg-[#F3ECE0]'
                                }`}
                              >
                                {p.name}：{hasVoted ? '済' : '投票'}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <HouseMap
                        playerCount={effectiveState.playerCount}
                        players={effectiveState.players}
                        explorations={effectiveState.explorations}
                        selectableIds={effectiveState.voting.candidates as LocationId[]}
                        selectedIds={
                          selectedVoteTarget
                            ? [selectedVoteTarget as LocationId]
                            : effectiveState.mySecret.myVoteTarget
                              ? [effectiveState.mySecret.myVoteTarget as LocationId]
                              : []
                        }
                        onToggleLocation={(id) => {
                          sound.playTap();
                          setSelectedVoteTarget(id);
                        }}
                        secretHiddenId={visibleCulpritSecretLocationId}
                        showVoteCounts={!isPassMode}
                        voteCountsByTarget={effectiveState.voting.voteCountsByTarget}
                        lockedPrivateHint="夕方から可"
                        lockedReasonByLocation={
                          effectiveState.phase === 'STEP5_EVENING'
                            ? { [ownRoomId]: '自室不可' }
                            : undefined
                        }
                      />

                      {!isPassMode && (
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6B5D51] px-1">
                          <span className="font-bold text-[#4A3F36]">投票状況：</span>
                          {effectiveState.players.map((p) => {
                            const done = effectiveState.voting.votedPlayerIds.includes(p.id);
                            return (
                              <span
                                key={p.id}
                                className={`inline-flex items-center gap-1 ${
                                  done ? 'font-bold text-[#15803D]' : 'text-[#8C7A6B]'
                                }`}
                              >
                                <span>{p.name}</span>
                                <span>({done ? '投票済' : '未'})</span>
                              </span>
                            );
                          })}
                        </div>
                      )}

                      {effectiveState.mySecret.myVoteTarget &&
                      !isPassMode &&
                      (!selectedVoteTarget ||
                        selectedVoteTarget === effectiveState.mySecret.myVoteTarget) ? (
                        <div className="p-3.5 rounded-xl bg-[#F5EFE2] text-sm font-bold text-[#4A3F36] text-center space-y-0.5">
                          <div>
                            {getLocationName(
                              effectiveState.mySecret.myVoteTarget as LocationId,
                              effectiveState.players
                            )}{' '}
                            に投票しました（{effectiveState.voting.votedCount} / {totalPlayers}
                            人完了）
                          </div>
                          <div className="text-xs font-normal text-[#6B5D51]">
                            別の部屋をタップすると投票先を変更できます
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={!selectedVoteTarget}
                          onClick={() => {
                            if (!selectedVoteTarget) return;
                            sound.playPhaseAdvance();
                            onSend({
                              type: 'cast_vote',
                              playerId: myPlayer.id,
                              target: selectedVoteTarget,
                            });
                            if (isPassMode) {
                              setCurtainOpen(false);
                              setPassActivePlayerId(null);
                            }
                          }}
                          className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-[#B45309] hover:bg-[#92400E] disabled:bg-[#D6CFC2] text-white font-bold text-base transition-colors"
                        >
                          {effectiveState.mySecret.myVoteTarget && !isPassMode && selectedVoteTarget
                            ? `${getLocationName(selectedVoteTarget as LocationId, effectiveState.players)} に投票を変更する`
                            : 'この場所に投票する'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

            {/* STEP 6: FINAL VOTE */}
            {effectiveState.phase === 'STEP6_FINAL_VOTE' && (
              <div className="bg-white rounded-3xl border border-[#E5DEC9] p-5 space-y-4">
                <div className="space-y-1">
                  {effectiveState.voting.isRevote && (
                    <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] text-xs font-bold text-[#991B1B] mb-2">
                      同票のため再投票を行います！（もう一度同票の場合は逮捕者なしになります）
                    </div>
                  )}
                  <h2 className="text-lg font-bold flex items-center gap-2">
                    <ShieldAlert className="w-5 h-5 text-[#B45309]" />
                    <span>悪ガキだと思う人に投票してください</span>
                  </h2>
                  <p className="text-xs text-[#6B5D51]">
                    これまでの探索結果とみんなの証言をもとに、自分以外の犯人候補を1人選びます（自分には投票できません）。
                  </p>
                </div>

                {isPassMode && !curtainOpen ? (
                  <div className="space-y-3">
                    <div className="text-xs font-bold text-[#6B5D51]">
                      話し合いが終わったら、各自のボタンから秘密に投票してください（
                      {effectiveState.voting.votedCount} / {totalPlayers}人完了）
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {roomState.players.map((p) => {
                        const hasVoted = passStates[p.id]?.mySecret.myVoteTarget !== null;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              sound.playTap();
                              setPassActivePlayerId(p.id);
                              setCurtainOpen(false);
                            }}
                            className={`min-h-[50px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-bold transition-colors truncate ${
                              hasVoted
                                ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
                                : 'bg-[#FBF8F1] border-[#D8CEBC] text-[#231B15] hover:bg-[#F3ECE0]'
                            }`}
                          >
                            {p.name}：{hasVoted ? '済' : '投票'}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="space-y-2">
                      {effectiveState.players.map((candidate) => {
                        const isSelf = candidate.id === myPlayer.id;
                        const isCandidate = effectiveState.voting.candidates.includes(candidate.id);
                        if (!isCandidate && !isSelf) return null;

                        const isSelected =
                          (selectedVoteTarget || effectiveState.mySecret.myVoteTarget) ===
                          candidate.id;
                        const letter = ['A', 'B', 'C', 'D'][candidate.slotIndex];
                        const alreadyVoted = Boolean(
                          effectiveState.mySecret.myVoteTarget && !isPassMode
                        );
                        const disabled = isSelf || alreadyVoted || !isCandidate;

                        return (
                          <button
                            key={candidate.id}
                            type="button"
                            disabled={disabled}
                            onClick={() => {
                              if (disabled) return;
                              sound.playTap();
                              setSelectedVoteTarget(candidate.id);
                            }}
                            className={`w-full min-h-[60px] px-4 py-3 rounded-xl border flex items-center justify-between gap-3 text-left transition-all ${
                              isSelf
                                ? 'bg-[#F7F4EC] border-[#E8E2D4] text-[#8D8072] opacity-75 cursor-not-allowed'
                                : isSelected
                                  ? 'bg-[#FFFBEB] border-[#D97706] ring-2 ring-[#D97706]/35'
                                  : 'bg-[#FBF8F1] border-[#E5DEC9] hover:bg-[#F3ECE0]'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="w-8 h-8 rounded-lg bg-[#EADEC9] text-[#5C3A1E] font-bold text-sm flex items-center justify-center shrink-0">
                                {letter}
                              </span>
                              <div className="min-w-0">
                                <div className="font-bold text-sm truncate">
                                  {candidate.name}
                                  {isSelf && '（自分）'}
                                </div>
                                <div className="text-xs opacity-80">
                                  {isSelf ? '自分には投票できません' : `${letter}さんの部屋`}
                                </div>
                              </div>
                            </div>
                            {isSelf ? (
                              <Lock className="w-4 h-4 shrink-0 opacity-70" />
                            ) : (
                              isSelected && <UserCheck className="w-5 h-5 text-[#D97706] shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {effectiveState.mySecret.myVoteTarget && !isPassMode ? (
                      <div className="p-4 rounded-xl bg-[#F5EFE2] text-sm font-bold text-[#4A3F36] text-center">
                        投票完了！（{effectiveState.voting.votedCount} / {totalPlayers}人完了）
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={!selectedVoteTarget}
                        onClick={() => {
                          if (!selectedVoteTarget) return;
                          sound.playPhaseAdvance();
                          onSend({
                            type: 'cast_vote',
                            playerId: myPlayer.id,
                            target: selectedVoteTarget,
                          });
                          if (isPassMode) {
                            setCurtainOpen(false);
                            setPassActivePlayerId(null);
                          }
                        }}
                        className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-[#B45309] hover:bg-[#92400E] disabled:bg-[#D6CFC2] text-white font-bold text-base"
                      >
                        この人に投票する
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Secondary / Sidebar Zone */}
          <div className="lg:col-span-5 space-y-4">
            <div
              className={`rounded-2xl border p-4 space-y-3 ${
                isNight ? 'bg-[#21263B] border-[#343C5E]' : 'bg-white border-[#E5DEC9]'
              }`}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold">探索の記録</h2>
                <span
                  className={`text-xs font-mono-nums ${
                    isNight ? 'text-[#9BA4C4]' : 'text-[#7A6B5D]'
                  }`}
                >
                  有効 {activeExplorations.length} 回
                </span>
              </div>

              {effectiveState.explorations.length === 0 ? (
                <p className={`text-xs ${isNight ? 'text-[#8B93B3]' : 'text-[#7A6B5D]'}`}>
                  まだ探索は行われていません。朝から夕方にかけて探索を行います。
                </p>
              ) : (
                <div className={`divide-y ${isNight ? 'divide-[#2D3554]' : 'divide-[#EFE8D8]'}`}>
                  {effectiveState.explorations.map((exp, idx) => (
                    <div
                      key={`${exp.slot}-${idx}`}
                      className={`py-2 flex items-center justify-between gap-2 text-xs ${
                        exp.invalidated ? 'opacity-60' : ''
                      }`}
                    >
                      <div className="min-w-0 truncate">
                        <span className="font-bold mr-1.5">
                          {exp.slotLabel}
                          {exp.invalidated && '（無効）'}
                        </span>
                        <span className={exp.invalidated ? 'line-through' : ''}>
                          {getLocationName(exp.locationId, effectiveState.players)}
                        </span>
                      </div>
                      <span
                        className={`font-bold shrink-0 ${
                          exp.invalidated
                            ? 'text-[#7A6B5D]'
                            : exp.foundPudding
                              ? 'text-[#D97706]'
                              : isNight
                                ? 'text-[#8B93B3]'
                                : 'text-[#7A6B5D]'
                        }`}
                      >
                        {exp.invalidated
                          ? 'リセット済み'
                          : exp.foundPudding
                            ? 'プリン発見！'
                            : 'なし'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div
              className={`rounded-2xl border p-4 space-y-3 ${
                isNight ? 'bg-[#21263B] border-[#343C5E]' : 'bg-white border-[#E5DEC9]'
              }`}
            >
              <h2 className="text-sm font-bold">参加メンバーと累計ポイント</h2>
              <div className={`divide-y ${isNight ? 'divide-[#2D3554]' : 'divide-[#EFE8D8]'}`}>
                {effectiveState.players.map((p) => {
                  const letter = ['A', 'B', 'C', 'D'][p.slotIndex];
                  const isConfessed = effectiveState.confessedCulpritId === p.id;
                  return (
                    <div key={p.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-6 h-6 rounded-md font-bold flex items-center justify-center shrink-0 ${
                            isNight
                              ? 'bg-[#2F3757] text-[#E2E8F0]'
                              : 'bg-[#EADEC9] text-[#5C3A1E]'
                          }`}
                        >
                          {letter}
                        </span>
                        <span className="font-bold truncate">
                          {p.name}
                          {!isPassMode && p.id === effectiveState.myPlayerId && '（自分）'}
                          {isConfessed && ' · 悪ガキ（自白確保）'}
                        </span>
                      </div>
                      <span className="font-mono-nums font-bold text-[#D97706] shrink-0">
                        {p.totalScore} pt
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {effectiveState.phase === 'STEP6_FINAL_VOTE' && (
              <div className="bg-white rounded-2xl border border-[#E5DEC9] p-4 space-y-3">
                <h2 className="text-sm font-bold">家の間取り図確認</h2>
                <HouseMap
                  playerCount={effectiveState.playerCount}
                  players={effectiveState.players}
                  explorations={effectiveState.explorations}
                  secretHiddenId={visibleCulpritSecretLocationId}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
