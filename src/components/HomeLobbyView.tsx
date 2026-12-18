import { useState, useEffect } from 'react';
import {
  Copy,
  Check,
  Users,
  Smartphone,
  BookOpen,
  Play,
  LogOut,
  Trophy,
  Settings2,
  Download,
} from 'lucide-react';
import type { ClientRoomState, PlayMode, PlayerCount } from '../../shared/gameTypes';
import { sound } from '../utils/sound';

interface HomeLobbyViewProps {
  roomState: ClientRoomState | null;
  connected: boolean;
  initialRoomCode: string;
  onCreateRoom: (
    playerName: string,
    playMode: PlayMode,
    playerCount: PlayerCount,
    extraNames?: string[]
  ) => void;
  onJoinRoom: (roomCode: string, playerName: string) => void;
  onStartGame: () => void;
  onUpdateName: (playerId: string, name: string) => void;
  onSetPlayerCount: (playerCount: PlayerCount) => void;
  onSetConfessionMode: (enabled: boolean) => void;
  onLeaveRoom: () => void;
  onOpenRules: () => void;
}

export function HomeLobbyView({
  roomState,
  connected,
  initialRoomCode,
  onCreateRoom,
  onJoinRoom,
  onStartGame,
  onUpdateName,
  onSetPlayerCount,
  onSetConfessionMode,
  onLeaveRoom,
  onOpenRules,
}: HomeLobbyViewProps) {
  const [playModeTab, setPlayModeTab] = useState<'online' | 'pass'>('online');
  const [onlineAction, setOnlineAction] = useState<'create' | 'join'>(
    initialRoomCode ? 'join' : 'create'
  );
  const [selectedPlayerCount, setSelectedPlayerCount] = useState<PlayerCount>(3);
  const [playerName, setPlayerName] = useState('');
  const [joinCode, setJoinCode] = useState(initialRoomCode);
  const [passNames, setPassNames] = useState<[string, string, string, string]>([
    'プレイヤーA',
    'プレイヤーB',
    'プレイヤーC',
    'プレイヤーD',
  ]);
  const [copied, setCopied] = useState(false);
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [zipError, setZipError] = useState<string | null>(null);

  useEffect(() => {
    if (initialRoomCode) {
      setPlayModeTab('online');
      setOnlineAction('join');
      setJoinCode(initialRoomCode);
    }
  }, [initialRoomCode]);

  const handleDownloadZip = async () => {
    if (downloadingZip) return;
    sound.playTap();
    setDownloadingZip(true);
    setZipError(null);
    try {
      const res = await fetch('/api/download-zip', {
        credentials: 'include',
        cache: 'no-store',
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const buffer = await res.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      if (bytes.byteLength < 64 || bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
        throw new Error('ZIPデータが空または不正です');
      }
      const blob = new Blob([bytes], { type: 'application/zip' });
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = 'pudding-hunt-source.zip';
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 15000);
    } catch {
      setZipError('ZIPファイルのダウンロードに失敗しました。もう一度お試しください。');
    } finally {
      setDownloadingZip(false);
    }
  };

  const handleCopyInvite = async () => {
    if (!roomState) return;
    const url = `${window.location.origin}/?room=${roomState.roomCode}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      sound.playTap();
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  if (roomState) {
    const me = roomState.players.find((p) => p.id === roomState.myPlayerId);
    const isHost = me?.isHost || roomState.playMode === 'pass_and_play';
    const readyToStart = roomState.players.length === roomState.playerCount;
    const sortedByScore = [...roomState.players].sort((a, b) => b.totalScore - a.totalScore);
    const slotIndices = roomState.playerCount === 4 ? [0, 1, 2, 3] : [0, 1, 2];

    return (
      <div className="max-w-4xl mx-auto px-4 py-6 pb-24 lg:pb-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Room Code, Players & Settings */}
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white rounded-2xl border border-[#E5DEC9] p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs text-[#7A6B5D] font-medium">
                    {roomState.playMode === 'pass_and_play'
                      ? '1台で順番に遊ぶモード'
                      : 'オンライン対戦ルーム'}
                    {` · ${roomState.playerCount}人プレイ`}
                    {roomState.roundNumber > 0 && ` · 第${roomState.roundNumber}戦終了`}
                  </div>
                  <h1 className="text-2xl font-bold mt-1 text-[#231B15]">
                    {roomState.playMode === 'pass_and_play'
                      ? 'メンバーと設定確認'
                      : 'みんなの参加を待っています'}
                  </h1>
                </div>
                {roomState.playMode === 'online' && (
                  <div className="text-right shrink-0">
                    <div className="text-xs text-[#7A6B5D]">部屋コード</div>
                    <div className="text-2xl font-bold font-mono-nums tracking-wider text-[#92400E]">
                      {roomState.roomCode}
                    </div>
                  </div>
                )}
              </div>

              {roomState.playMode === 'online' && (
                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={handleCopyInvite}
                    className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl border border-[#D9CBB3] bg-[#FBF8F1] hover:bg-[#F3ECE0] text-sm font-bold text-[#4A3F36] flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4 text-[#15803D]" />
                        <span>招待リンクをコピーしました</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>招待リンクをコピー</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              <div className="space-y-2.5 pt-2">
                <div className="flex items-center justify-between text-xs font-bold text-[#6B5D51]">
                  <span>
                    参加プレイヤー（{roomState.players.length} / {roomState.playerCount}人）
                  </span>
                  <span>自室割り当て</span>
                </div>

                {slotIndices.map((slotIdx) => {
                  const player = roomState.players.find((p) => p.slotIndex === slotIdx);
                  const letter = ['A', 'B', 'C', 'D'][slotIdx];
                  const canEdit =
                    player &&
                    (roomState.playMode === 'pass_and_play' || player.id === roomState.myPlayerId);

                  return (
                    <div
                      key={slotIdx}
                      className={`min-h-[58px] px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-3 ${
                        player
                          ? 'bg-[#FBF8F1] border-[#E5DEC9]'
                          : 'bg-[#F7F4EC]/60 border-dashed border-[#D8CEBC] text-[#8C7A6B]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <span className="w-8 h-8 rounded-lg bg-[#EADEC9] text-[#5C3A1E] font-bold text-sm flex items-center justify-center shrink-0">
                          {letter}
                        </span>
                        {player ? (
                          canEdit ? (
                            <input
                              type="text"
                              value={player.name}
                              maxLength={12}
                              onChange={(e) => onUpdateName(player.id, e.target.value)}
                              className="w-full max-w-[180px] bg-white border border-[#D8CEBC] rounded-lg px-2.5 py-1.5 text-sm font-bold text-[#231B15] focus:outline-2 focus:outline-[#D97706]"
                              aria-label={`${letter}さんの名前`}
                            />
                          ) : (
                            <span className="font-bold text-sm text-[#231B15] truncate">
                              {player.name}
                            </span>
                          )
                        ) : (
                          <span className="text-sm">参加待ち…</span>
                        )}
                      </div>

                      <div className="text-xs text-[#7A6B5D] shrink-0 whitespace-nowrap">
                        {player ? (
                          <span>
                            {letter}さんの部屋
                            {roomState.playMode === 'online' && !player.connected && ' · 再接続待ち'}
                          </span>
                        ) : (
                          <span>空き枠</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Game Settings Card: Player Count & Confession Mode */}
            <div className="bg-white rounded-2xl border border-[#E5DEC9] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold flex items-center gap-2 text-[#231B15]">
                  <Settings2 className="w-4 h-4 text-[#B45309]" />
                  ゲーム設定
                </h2>
                {!isHost && <span className="text-xs text-[#7A6B5D]">ホストが設定</span>}
              </div>

              {/* Player Count Selector */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-[#5C4E43]">プレイ人数</div>
                <div className="grid grid-cols-2 gap-2.5">
                  {([3, 4] as const).map((cnt) => {
                    const active = roomState.playerCount === cnt;
                    const disabled =
                      !isHost ||
                      (roomState.playMode === 'online' && cnt === 3 && roomState.players.length > 3);

                    return (
                      <button
                        key={cnt}
                        type="button"
                        disabled={disabled}
                        onClick={() => {
                          sound.playTap();
                          onSetPlayerCount(cnt);
                        }}
                        className={`p-3 rounded-xl border text-left transition-all ${
                          active
                            ? 'bg-[#FFFBEB] border-[#D97706] ring-2 ring-[#D97706]/30'
                            : 'bg-[#FBF8F1] border-[#E5DEC9] opacity-80'
                        } ${disabled ? 'cursor-default' : 'hover:bg-[#FFFBEB]/60'}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-[#231B15]">{cnt}人プレイ</span>
                          {active && <Check className="w-4 h-4 text-[#B45309] shrink-0" />}
                        </div>
                        <p className="text-xs text-[#5C4E43] mt-0.5">
                          {cnt === 3
                            ? '自室3＋共有4（計7か所）'
                            : '自室4＋共有4（計8か所 · 少年2枚入り）'}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Confession Mode Selector */}
              <div className="space-y-2 pt-1 border-t border-[#EFE8D8]">
                <div className="text-xs font-bold text-[#5C4E43]">悪ガキの自白モード</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={!isHost}
                    onClick={() => {
                      sound.playTap();
                      onSetConfessionMode(false);
                    }}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      !roomState.confessionModeEnabled
                        ? 'bg-[#FFFBEB] border-[#D97706] ring-2 ring-[#D97706]/30'
                        : 'bg-[#FBF8F1] border-[#E5DEC9] opacity-80'
                    } ${!isHost ? 'cursor-default' : 'hover:bg-[#FFFBEB]/60'}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#231B15]">
                        自白なしモード（従来）
                      </span>
                      {!roomState.confessionModeEnabled && (
                        <Check className="w-4 h-4 text-[#B45309] shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-[#5C4E43] mt-1 leading-relaxed">
                      朝・昼・夕方の探索後に最終投票で犯人を決める通常ルールです。
                    </p>
                  </button>

                  <button
                    type="button"
                    disabled={!isHost}
                    onClick={() => {
                      sound.playTap();
                      onSetConfessionMode(true);
                    }}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      roomState.confessionModeEnabled
                        ? 'bg-[#FFFBEB] border-[#D97706] ring-2 ring-[#D97706]/30'
                        : 'bg-[#FBF8F1] border-[#E5DEC9] opacity-80'
                    } ${!isHost ? 'cursor-default' : 'hover:bg-[#FFFBEB]/60'}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#231B15]">自白ありモード</span>
                      {roomState.confessionModeEnabled && (
                        <Check className="w-4 h-4 text-[#B45309] shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-[#5C4E43] mt-1 leading-relaxed">
                      朝の探索後に悪ガキが自白可能。確保確定となりプリンをランダム再配置します。
                    </p>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              {isHost ? (
                <button
                  type="button"
                  disabled={!readyToStart}
                  onClick={() => {
                    sound.playPhaseAdvance();
                    onStartGame();
                  }}
                  className="flex-1 min-h-[50px] px-5 py-3 rounded-xl bg-[#B45309] hover:bg-[#92400E] disabled:bg-[#D6CFC2] disabled:text-[#7A7065] text-white font-bold text-base flex items-center justify-center gap-2 transition-colors shadow-sm"
                >
                  <Play className="w-5 h-5" />
                  <span>
                    {readyToStart
                      ? 'ゲームを始める（目標4分）'
                      : `あと${roomState.playerCount - roomState.players.length}人参加すると開始できます`}
                  </span>
                </button>
              ) : (
                <div className="flex-1 min-h-[50px] px-5 py-3 rounded-xl bg-[#F3ECE0] text-[#5C4E43] font-bold text-sm flex items-center justify-center text-center">
                  {readyToStart
                    ? `${roomState.playerCount}人揃いました！ホストがゲームを開始するのをお待ちください`
                    : `あと${roomState.playerCount - roomState.players.length}人の参加を待っています`}
                </div>
              )}

              <button
                type="button"
                onClick={onLeaveRoom}
                className="min-h-[50px] px-4 py-3 rounded-xl border border-[#DFD5C3] bg-white hover:bg-[#F5EFE2] text-sm font-bold text-[#5C4E43] flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <LogOut className="w-4 h-4" />
                <span>部屋を出る</span>
              </button>
            </div>
          </div>

          {/* Right Column: Scoreboard & Quick Summary */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white rounded-2xl border border-[#E5DEC9] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold flex items-center gap-2 text-[#231B15]">
                  <Trophy className="w-4 h-4 text-[#D97706]" />
                  累計ポイント
                </h2>
                <span className="text-xs text-[#7A6B5D] font-mono-nums">
                  {roomState.roundNumber}戦完了
                </span>
              </div>
              <div className="divide-y divide-[#EFE8D8]">
                {sortedByScore.map((p, idx) => (
                  <div key={p.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-xs font-mono-nums font-bold text-[#8C7A6B] w-4">
                        {idx + 1}.
                      </span>
                      <span className="text-sm font-bold truncate">{p.name}</span>
                    </div>
                    <span className="text-base font-bold font-mono-nums text-[#92400E]">
                      {p.totalScore} pt
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#F5EFE2] rounded-2xl border border-[#E5DEC9] p-4 space-y-2 text-xs text-[#5C4E43]">
              <div className="font-bold text-[#231B15]">遊び方のヒント</div>
              <p>
                役職確認や夜の調査結果、投票画面は周囲に見えないよう自分のスマートフォン（または順番回し画面）だけで操作してください。
              </p>
              <button
                type="button"
                onClick={onOpenRules}
                className="inline-flex items-center gap-1.5 font-bold text-[#92400E] hover:underline pt-1"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>詳しいルール・得点表を見る</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Title / Entry Screen
  const passIndices = selectedPlayerCount === 4 ? [0, 1, 2, 3] : [0, 1, 2];

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 sm:py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-between bg-white rounded-3xl border border-[#E5DEC9] overflow-hidden">
          <div className="relative aspect-[16/10] bg-[#EFE6D5] overflow-hidden">
            <img
              src="/src/assets/images/pudding_hero_banner_1797515541750.jpg"
              alt="テーブルの上のカスタードプリンと虫眼鏡"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
            <div className="absolute bottom-4 left-5 right-5 text-white">
              <div className="text-xs font-medium text-amber-200">
                3人・4人対応 · 正体隠匿型宝探しゲーム · 約4分
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold mt-1 tracking-tight">
                プリンを探せ！
              </h1>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-4 flex-1 flex flex-col justify-between">
            <div className="space-y-2.5">
              <p className="text-sm leading-relaxed text-[#4A3F36]">
                共同生活をする家で、楽しみにしていたプリンが何者かに隠された！
                それぞれ配られた役職の能力と会話の推理を駆使して、<strong>プリンの隠し場所</strong>と犯人の<strong>「悪ガキ」</strong>を突き止めよう。
              </p>
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#7A6B5D]">
                <span>3人 / 4人プレイ対応</span>
                <span aria-hidden="true">·</span>
                <span>悪ガキ・少年・天才・鼻利き</span>
                <span aria-hidden="true">·</span>
                <span>自白ありモード選択可</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onOpenRules}
                className="w-full sm:w-auto min-h-[44px] px-4 py-2 rounded-xl border border-[#DFD5C3] bg-[#FBF8F1] hover:bg-[#F3ECE0] text-sm font-bold text-[#4A3F36] inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4 text-[#B45309] shrink-0" />
                <span>ルール・得点表を読む</span>
              </button>
              <button
                type="button"
                disabled={downloadingZip}
                onClick={handleDownloadZip}
                className="w-full sm:w-auto min-h-[44px] px-4 py-2 rounded-xl border border-[#DFD5C3] bg-white hover:bg-[#FBF8F1] disabled:opacity-60 text-sm font-bold text-[#4A3F36] inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <Download className="w-4 h-4 text-[#B45309] shrink-0" />
                <span>{downloadingZip ? 'ZIPを作成中…' : 'ソース一式 (ZIP) を保存'}</span>
              </button>
            </div>
            {zipError ? (
              <p className="text-xs font-bold text-[#991B1B]">{zipError}</p>
            ) : (
              <p className="text-[11px] text-[#7A6B5D]">
                GitHub・Render へアップロードできるソースコード一式をダウンロードできます。
              </p>
            )}
          </div>
        </div>

        <div className="lg:col-span-6 bg-white rounded-3xl border border-[#E5DEC9] p-5 sm:p-7 flex flex-col justify-between space-y-6">
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-[#231B15]">ゲームを始める</h2>
              <p className="text-xs text-[#6B5D51] mt-1">
                各自のスマートフォンで繋ぐか、1台の端末を回して遊べます。
              </p>
            </div>

            <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F3ECE0] rounded-xl">
              <button
                type="button"
                onClick={() => {
                  sound.playTap();
                  setPlayModeTab('online');
                }}
                className={`min-h-[44px] px-3 py-2 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                  playModeTab === 'online'
                    ? 'bg-white text-[#231B15] shadow-xs'
                    : 'text-[#6B5D51] hover:text-[#231B15]'
                }`}
              >
                <Users className="w-4 h-4 shrink-0" />
                <span>各自のスマホで</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playTap();
                  setPlayModeTab('pass');
                }}
                className={`min-h-[44px] px-3 py-2 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                  playModeTab === 'pass'
                    ? 'bg-white text-[#231B15] shadow-xs'
                    : 'text-[#6B5D51] hover:text-[#231B15]'
                }`}
              >
                <Smartphone className="w-4 h-4 shrink-0" />
                <span>1台で順番に</span>
              </button>
            </div>

            {playModeTab === 'online' ? (
              <div className="space-y-4">
                <div className="flex items-center gap-4 border-b border-[#EFE8D8]">
                  <button
                    type="button"
                    onClick={() => setOnlineAction('create')}
                    className={`pb-2.5 text-sm font-bold border-b-2 transition-colors whitespace-nowrap ${
                      onlineAction === 'create'
                        ? 'border-[#B45309] text-[#92400E]'
                        : 'border-transparent text-[#7A6B5D] hover:text-[#231B15]'
                    }`}
                  >
                    新しく部屋をつくる
                  </button>
                  <button
                    type="button"
                    onClick={() => setOnlineAction('join')}
                    className={`pb-2.5 text-sm font-bold border-b-2 transition-colors whitespace-nowrap ${
                      onlineAction === 'join'
                        ? 'border-[#B45309] text-[#92400E]'
                        : 'border-transparent text-[#7A6B5D] hover:text-[#231B15]'
                    }`}
                  >
                    コードで参加する
                  </button>
                </div>

                {onlineAction === 'create' ? (
                  <form
                    className="space-y-4"
                    onSubmit={(e) => {
                      e.preventDefault();
                      sound.playPhaseAdvance();
                      onCreateRoom(
                        playerName.trim() || 'プレイヤーA',
                        'online',
                        selectedPlayerCount
                      );
                    }}
                  >
                    <div className="space-y-1.5">
                      <span className="block text-xs font-bold text-[#4A3F36]">プレイ人数</span>
                      <div className="grid grid-cols-2 gap-2">
                        {([3, 4] as const).map((cnt) => (
                          <button
                            key={cnt}
                            type="button"
                            onClick={() => {
                              sound.playTap();
                              setSelectedPlayerCount(cnt);
                            }}
                            className={`min-h-[44px] px-3 py-2 rounded-xl border text-sm font-bold transition-colors ${
                              selectedPlayerCount === cnt
                                ? 'bg-[#FFFBEB] border-[#D97706] text-[#92400E]'
                                : 'bg-[#FBF8F1] border-[#D8CEBC] text-[#5C4E43]'
                            }`}
                          >
                            {cnt}人プレイ
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="create-name" className="block text-xs font-bold text-[#4A3F36]">
                        あなたのニックネーム
                      </label>
                      <input
                        id="create-name"
                        type="text"
                        maxLength={12}
                        placeholder="例：ゆうた"
                        value={playerName}
                        onChange={(e) => setPlayerName(e.target.value)}
                        className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-[#D8CEBC] bg-[#FBF8F1] text-base text-[#231B15] focus:outline-2 focus:outline-[#D97706]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={!connected}
                      className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-[#B45309] hover:bg-[#92400E] disabled:bg-[#D6CFC2] text-white font-bold text-base transition-colors"
                    >
                      {connected ? `${selectedPlayerCount}人用の部屋をつくる` : 'サーバーに接続中…'}
                    </button>
                  </form>
                ) : (
                  <form
                    className="space-y-4"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!joinCode.trim()) return;
                      sound.playPhaseAdvance();
                      onJoinRoom(joinCode.trim(), playerName.trim() || 'プレイヤー');
                    }}
                  >
                    <div className="space-y-1.5">
                      <label htmlFor="join-code" className="block text-xs font-bold text-[#4A3F36]">
                        部屋コード（2桁の数字）
                      </label>
                      <input
                        id="join-code"
                        type="text"
                        inputMode="numeric"
                        maxLength={3}
                        placeholder="例：42"
                        value={joinCode}
                        onChange={(e) => setJoinCode(e.target.value.replace(/\D/g, ''))}
                        className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-[#D8CEBC] bg-[#FBF8F1] text-lg font-mono-nums tracking-widest text-[#231B15] focus:outline-2 focus:outline-[#D97706]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="join-name" className="block text-xs font-bold text-[#4A3F36]">
                        あなたのニックネーム
                      </label>
                      <input
                        id="join-name"
                        type="text"
                        maxLength={12}
                        placeholder="例：あおい"
                        value={playerName}
                        onChange={(e) => setPlayerName(e.target.value)}
                        className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-[#D8CEBC] bg-[#FBF8F1] text-base text-[#231B15] focus:outline-2 focus:outline-[#D97706]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={!connected || joinCode.trim().length < 2}
                      className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-[#B45309] hover:bg-[#92400E] disabled:bg-[#D6CFC2] text-white font-bold text-base transition-colors"
                    >
                      {connected ? 'この部屋に参加する' : 'サーバーに接続中…'}
                    </button>
                  </form>
                )}
              </div>
            ) : (
              <form
                className="space-y-3.5"
                onSubmit={(e) => {
                  e.preventDefault();
                  sound.playPhaseAdvance();
                  const extras =
                    selectedPlayerCount === 4
                      ? [
                          passNames[1] || 'プレイヤーB',
                          passNames[2] || 'プレイヤーC',
                          passNames[3] || 'プレイヤーD',
                        ]
                      : [passNames[1] || 'プレイヤーB', passNames[2] || 'プレイヤーC'];
                  onCreateRoom(
                    passNames[0] || 'プレイヤーA',
                    'pass_and_play',
                    selectedPlayerCount,
                    extras
                  );
                }}
              >
                <div className="space-y-1.5">
                  <span className="block text-xs font-bold text-[#4A3F36]">プレイ人数</span>
                  <div className="grid grid-cols-2 gap-2">
                    {([3, 4] as const).map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => {
                          sound.playTap();
                          setSelectedPlayerCount(cnt);
                        }}
                        className={`min-h-[44px] px-3 py-2 rounded-xl border text-sm font-bold transition-colors ${
                          selectedPlayerCount === cnt
                            ? 'bg-[#FFFBEB] border-[#D97706] text-[#92400E]'
                            : 'bg-[#FBF8F1] border-[#D8CEBC] text-[#5C4E43]'
                        }`}
                      >
                        {cnt}人プレイ
                      </button>
                    ))}
                  </div>
                </div>

                <p className="text-xs text-[#6B5D51]">
                  {selectedPlayerCount}人の名前を入力してください。役職確認・夜行動・投票時に画面を隠して次の人に回します。
                </p>
                {passIndices.map((i) => {
                  const letter = ['A', 'B', 'C', 'D'][i];
                  return (
                    <div key={letter} className="flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-lg bg-[#EADEC9] text-[#5C3A1E] font-bold text-sm flex items-center justify-center shrink-0">
                        {letter}
                      </span>
                      <input
                        type="text"
                        maxLength={12}
                        value={passNames[i]}
                        onChange={(e) => {
                          const next = [...passNames] as [string, string, string, string];
                          next[i] = e.target.value;
                          setPassNames(next);
                        }}
                        className="flex-1 min-h-[44px] px-3 py-2 rounded-xl border border-[#D8CEBC] bg-[#FBF8F1] text-sm font-bold text-[#231B15] focus:outline-2 focus:outline-[#D97706]"
                        aria-label={`${letter}さんの名前`}
                      />
                    </div>
                  );
                })}
                <button
                  type="submit"
                  disabled={!connected}
                  className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-[#B45309] hover:bg-[#92400E] disabled:bg-[#D6CFC2] text-white font-bold text-base transition-colors mt-2"
                >
                  {connected ? `${selectedPlayerCount}人でゲームを準備する` : 'サーバーに接続中…'}
                </button>
              </form>
            )}
          </div>

          <div className="pt-4 border-t border-[#EFE8D8] text-xs text-[#7A6B5D] leading-relaxed">
            話し合いは声に出して直接会話するため、アプリ内のチャット機能はありません。向かい合って楽しく推理しましょう！
          </div>
        </div>
      </div>
    </div>
  );
}
