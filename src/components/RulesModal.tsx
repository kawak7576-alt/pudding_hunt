import { X, Utensils, Search, Eye, ShieldAlert, Home, Megaphone } from 'lucide-react';
import { ROLE_DEFINITIONS } from '../../shared/gameTypes';

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
}

export function RulesModal({ open, onClose }: RulesModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="遊び方とルール"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[88vh] overflow-y-auto bg-[#FBF8F1] text-[#231B15] rounded-t-3xl sm:rounded-2xl border border-[#E5DEC9] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 bg-[#FBF8F1]/95 backdrop-blur-md border-b border-[#E5DEC9]">
          <h2 className="text-lg font-bold tracking-tight">遊び方・ルール</h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#5C4E43] hover:bg-[#EFE8D8] transition-colors"
            aria-label="閉じる"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-6 text-sm leading-relaxed">
          <section className="space-y-2">
            <h3 className="font-bold text-base flex items-center gap-2 text-[#7C3E0E]">
              <Home className="w-4 h-4 shrink-0" />
              ゲームの目的とマップ（3人・4人対応）
            </h3>
            <p className="text-[#4A3F36]">
              共同生活をする家で隠されたプリンを、話し合いと推理で探すゲームです。ゲーム前に<strong>3人プレイ</strong>または<strong>4人プレイ</strong>を選べます。
            </p>
            <ul className="text-xs text-[#6B5D51] space-y-1 list-disc list-inside">
              <li>3人プレイ：自室3か所（A〜C）＋ 共有スペース4か所 ＝ 計7か所</li>
              <li>4人プレイ：自室4か所（A〜D）＋ 共有スペース4か所 ＝ 計8か所</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h3 className="font-bold text-base flex items-center gap-2 text-[#7C3E0E]">
              <Eye className="w-4 h-4 shrink-0" />
              役職カードの配布ルール
            </h3>
            <div className="text-xs text-[#6B5D51] space-y-1">
              <p>・3人プレイ：4枚（悪ガキ1・少年1・天才1・鼻利き1）から悪ガキ＋残り2枚を配布。</p>
              <p>・4人プレイ：5枚（悪ガキ1・少年2・天才1・鼻利き1）から悪ガキ＋残り3枚を配布（少年が2人になることもあります）。</p>
            </div>
            <div className="grid grid-cols-1 gap-2.5">
              {(['akugaki', 'shonen', 'tensai', 'hanakiki'] as const).map((roleId) => {
                const role = ROLE_DEFINITIONS[roleId];
                return (
                  <div
                    key={roleId}
                    className="flex items-start gap-3 p-3 rounded-xl bg-white border border-[#E5DEC9]"
                  >
                    <img
                      src={role.imagePath}
                      alt={role.name}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-lg object-cover shrink-0 border border-[#E5DEC9]"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#231B15]">{role.name}</span>
                        <span className="text-xs text-[#7A6B5D]">
                          · {role.team === 'culprit' ? '悪ガキ陣営' : '市民陣営'}
                        </span>
                      </div>
                      <p className="text-xs text-[#4A3F36] mt-0.5">{role.abilityDetail}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="space-y-2">
            <h3 className="font-bold text-base flex items-center gap-2 text-[#7C3E0E]">
              <Search className="w-4 h-4 shrink-0" />
              ゲームの流れと探索ルール
            </h3>
            <ol className="space-y-1.5 text-xs text-[#4A3F36] list-decimal list-inside">
              <li>
                <strong>役職配布・夜</strong>：悪ガキがプリンを隠し、天才と鼻利きが夜に能力を使います。
              </li>
              <li>
                <strong>朝・昼の探索</strong>：話し合いと投票で<strong>共有スペース</strong>から1か所ずつ調べます。
              </li>
              <li>
                <strong>夕方の探索</strong>：未探索の共有スペースに加えて<strong>他人の自室</strong>も探索対象になります（自分の部屋には投票できません）。
              </li>
              <li>
                <strong>最終投票</strong>：悪ガキだと思う他の人に投票します（自分には投票できません）。同票は再投票、再投票でも同票なら逮捕者なし。
              </li>
            </ol>
            <p className="text-xs text-[#6B5D51] pt-1">
              ※同じ場所は2回探索できません。通常時は途中でプリンが見つかっても、最終投票までゲームは続きます。
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="font-bold text-base flex items-center gap-2 text-[#7C3E0E]">
              <Megaphone className="w-4 h-4 shrink-0" />
              自白ありモード（設定で切り替え）
            </h3>
            <p className="text-xs text-[#4A3F36]">
              「自白ありモード」を有効にすると、<strong>朝の探索終了直後</strong>に悪ガキだけへ「自白する」「自白しない」が表示されます。
            </p>
            <ul className="space-y-1 text-xs text-[#4A3F36] list-disc list-inside">
              <li>自白すると悪ガキの確保が確定し、全員に正体が公開されます。</li>
              <li>プリンは悪ガキの自室または共有スペースA〜Dのどこかにランダムで再配置されます。</li>
              <li>朝の探索結果はリセットされ、昼・夕方の探索を続行します（最終犯人投票は実施しません）。</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h3 className="font-bold text-base flex items-center gap-2 text-[#7C3E0E]">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              勝敗とポイント表
            </h3>
            <div className="overflow-x-auto rounded-xl border border-[#E5DEC9] bg-white">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-[#E5DEC9] bg-[#F5EFE2] text-[#5C4E43]">
                    <th className="py-2 px-3 font-medium">結果</th>
                    <th className="py-2 px-3 font-medium text-right">市民（各自）</th>
                    <th className="py-2 px-3 font-medium text-right">悪ガキ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE8D8] font-mono-nums">
                  <tr>
                    <td className="py-2 px-3 font-sans">プリン発見 · 悪ガキ逮捕</td>
                    <td className="py-2 px-3 text-right font-bold text-[#15803D]">+5</td>
                    <td className="py-2 px-3 text-right font-bold text-[#92400E]">+1</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-sans">プリン発見 · 悪ガキ逃亡</td>
                    <td className="py-2 px-3 text-right font-bold text-[#15803D]">+2</td>
                    <td className="py-2 px-3 text-right font-bold text-[#92400E]">+3</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-sans">プリン未発見 · 悪ガキ逮捕</td>
                    <td className="py-2 px-3 text-right font-bold text-[#15803D]">+2</td>
                    <td className="py-2 px-3 text-right font-bold text-[#92400E]">+2</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-sans">プリン未発見 · 悪ガキ逃亡</td>
                    <td className="py-2 px-3 text-right font-bold text-[#B91C1C]">-1</td>
                    <td className="py-2 px-3 text-right font-bold text-[#92400E]">+2</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-xs text-[#6B5D51] flex items-center gap-1.5">
              <Utensils className="w-3.5 h-3.5 shrink-0 text-[#B45309]" />
              通常モードで悪ガキが自分の部屋にプリンを隠して逃げ切った場合は追加で +2点（自白時は逃亡・自室ボーナスなし）。
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
