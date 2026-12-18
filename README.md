# プリンを探せ！

3人・4人で遊べる正体隠匿型の宝探し推理ゲーム（React + Vite + Express + WebSocket）。

## GitHub ＆ Render での公開手順

1. タイトル画面の「ソースコード一式 (ZIP) をダウンロード」から ZIP を保存して解凍します。
2. 解凍したフォルダの中身を GitHub のリポジトリにアップロード（プッシュ）します。
3. [Render](https://render.com/) で「New +」→「Web Service」（または `render.yaml` を使った Blueprint）を作成し、GitHub リポジトリを連携します。
   - **Runtime**: Node（Node.js 22.18 以上）
   - **Build Command**: `npm install --legacy-peer-deps && npm run build`
   - **Start Command**: `npm start`
   - **Environment Variables**: `NODE_VERSION=22.24.0`（`render.yaml` をそのまま使う場合は自動設定されます）
4. デプロイ完了後、発行された URL に各自のスマートフォンからアクセスして遊べます。

## ローカル開発

```bash
npm install
npm run dev
```

ブラウザで `http://localhost:3000` を開きます。
