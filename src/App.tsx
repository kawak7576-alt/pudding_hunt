import { useEffect, useState } from 'react';
import { BookOpen, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import { useGameSocket } from './hooks/useGameSocket';
import { HomeLobbyView } from './components/HomeLobbyView';
import { ActiveGameView } from './components/ActiveGameView';
import { RulesModal } from './components/RulesModal';
import { sound } from './utils/sound';

export default function App() {
  const {
    connected,
    reconnecting,
    roomState,
    passStates,
    errorMsg,
    dismissError,
    createRoom,
    joinRoom,
    leaveRoom,
    sendMessage,
  } = useGameSocket();

  const [rulesOpen, setRulesOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [initialRoomCode, setInitialRoomCode] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('room');
    if (code) {
      setInitialRoomCode(code.replace(/\D/g, '').slice(0, 3));
    }
  }, []);

  useEffect(() => {
    if (!roomState || roomState.phase === 'LOBBY') {
      setResetModalOpen(false);
    }
  }, [roomState]);

  const isNight = roomState?.phase === 'STEP2_NIGHT';

  const handleToggleMute = () => {
    const next = !muted;
    sound.muted = next;
    setMuted(next);
    if (!next) {
      sound.playTap();
    }
  };

  return (
    <div
      className={`min-h-screen transition-colors duration-300 ${
        isNight ? 'bg-[#161925] text-[#F4F1EA]' : 'bg-[#FBF8F1] text-[#231B15]'
      }`}
    >
      <header
        className={`sticky top-0 z-30 h-13 px-4 border-b backdrop-blur-md transition-colors ${
          isNight
            ? 'bg-[#161925]/90 border-[#2A304A]'
            : 'bg-[#FBF8F1]/90 border-[#E5DEC9]'
        }`}
      >
        <div className="max-w-5xl mx-auto h-full flex items-center justify-between gap-4">
          <span className="font-display font-bold text-lg tracking-tight whitespace-nowrap shrink-0">
            プリンを探せ！
          </span>

          <div className="hidden sm:flex items-center gap-3 text-xs opacity-75 whitespace-nowrap">
            {roomState ? (
              <span>
                部屋 {roomState.roomCode} · {roomState.playerCount}人プレイ
                {roomState.roundNumber > 0 && ` · 第${roomState.roundNumber}戦`}
              </span>
            ) : (
              <span>3人・4人用正体隠匿宝探しゲーム</span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {roomState && roomState.phase !== 'LOBBY' && (
              <button
                type="button"
                onClick={() => {
                  sound.playTap();
                  setResetModalOpen(true);
                }}
                className={`min-h-[40px] px-2.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  isNight
                    ? 'bg-[#2B2027] hover:bg-[#3D2B35] text-[#FCA5A5] border border-[#5B2D39]'
                    : 'bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#991B1B] border border-[#FECACA]'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>リセット</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleToggleMute}
              className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg transition-colors ${
                isNight ? 'hover:bg-[#2A304A]' : 'hover:bg-[#EFE8D8]'
              }`}
              aria-label={muted ? '効果音をオンにする' : '効果音をミュートする'}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                setRulesOpen(true);
              }}
              className={`min-h-[40px] px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                isNight
                  ? 'bg-[#21263B] hover:bg-[#2F3757] text-[#F4F1EA]'
                  : 'bg-[#EFE8D8] hover:bg-[#E4DAC3] text-[#3B2E25]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span>ルール</span>
            </button>
          </div>
        </div>
      </header>

      {(reconnecting || errorMsg) && (
        <div className="max-w-5xl mx-auto px-4 pt-3">
          {reconnecting && !errorMsg && (
            <div className="px-4 py-2.5 rounded-xl bg-[#FEF3C7] border border-[#F59E0B] text-xs font-bold text-[#78350F]">
              サーバーへ再接続しています…
            </div>
          )}
          {errorMsg && (
            <div className="px-4 py-2.5 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] text-xs font-bold text-[#991B1B] flex items-center justify-between gap-3">
              <span>{errorMsg}</span>
              <button
                type="button"
                onClick={dismissError}
                className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg hover:bg-red-100"
                aria-label="エラーを閉じる"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      <main>
        {!roomState || roomState.phase === 'LOBBY' ? (
          <HomeLobbyView
            roomState={roomState}
            connected={connected}
            initialRoomCode={initialRoomCode}
            onCreateRoom={createRoom}
            onJoinRoom={joinRoom}
            onStartGame={() => sendMessage({ type: 'start_game' })}
            onUpdateName={(playerId, name) =>
              sendMessage({ type: 'update_player_name', playerId, name })
            }
            onSetPlayerCount={(playerCount) =>
              sendMessage({ type: 'set_player_count', playerCount })
            }
            onSetConfessionMode={(enabled) =>
              sendMessage({ type: 'set_confession_mode', enabled })
            }
            onLeaveRoom={leaveRoom}
            onOpenRules={() => setRulesOpen(true)}
          />
        ) : (
          <ActiveGameView
            roomState={roomState}
            passStates={passStates}
            onSend={sendMessage}
            onLeaveRoom={leaveRoom}
          />
        )}
      </main>

      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />

      {resetModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-dialog-title"
          onClick={() => setResetModalOpen(false)}
        >
          <div
            className="w-full max-w-sm bg-[#FBF8F1] text-[#231B15] rounded-2xl border border-[#DFD5C3] p-5 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1.5">
              <h2 id="reset-dialog-title" className="text-lg font-bold text-[#231B15]">
                ゲームをリセットしますか？
              </h2>
              <p className="text-sm leading-relaxed text-[#5C4E43]">
                現在の進行状況とスコアをリセットして、全員でマッチング画面（ロビー）に戻ります。
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  sound.playTap();
                  setResetModalOpen(false);
                }}
                className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[#DFD5C3] bg-white hover:bg-[#F3ECE0] text-sm font-bold text-[#4A3F36] transition-colors"
              >
                キャンセル
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playPhaseAdvance();
                  sendMessage({ type: 'reset_game' });
                  setResetModalOpen(false);
                }}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-sm font-bold text-white transition-colors"
              >
                リセットする
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
