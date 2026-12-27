# UI 実装メモ

デザインモック（`docs/画面イメージ.png`）をベースにしたフロントエンド。  
**全面 UI リデザイン（Phase R0–R6）完了** ＋ **商用デザイン＆ドーパミン演出リニューアル（Phase V1–V5 / Royal Fever）完了** — 計画正本: `docs/ui-redesign.md` / `docs/commercial-redesign-plan.md`。

## 起動

```bash
npm install
npm run dev
# → http://localhost:5173/
# Worker 付き: npm run worker:dev（別ターミナル）+ フロント
```

## 現状

| 項目 | 状態 |
|------|------|
| トップ（作成 / 参加） | **本番**: オンライン作成/参加のみ。**DEV**: ローカル対戦 + 開発用 mock 導線（`src/config/runtime.ts`）。上段ユーティリティバー（遊び方・サウンド/触覚設定モーダル）・扇形ミニ物理カード装飾（`BidCard`）＋鍛造真鍮ロゴオーブ（`AppLogo hero`）・背景砂塵パーティクル（`FxParticleCanvas`）・招待リンク（`/?code=XXXXXX`）自動参加バナー。PC: プレイヤー設定｜エメラルドフェルト統合プレイカード（作成＋コード参加を1枚に集約・エラー重複解消）の 2 カラム。SP: ファーストビュー重視の縦配置 |
| 待機ロビー | オンライン: エメラルドフェルトのテーブルラウンジ枠（`.rf-surface--table` / 全員準備時 `.rf-surface--table-ready`）に参加者＋準備完了プログレスバーを集約（人数重複解消）。空席は「＋ 友だちを招待」アクション付き1枠＋残り枠数テキストへスマート化。横長コードヒーロー（タップでコードコピー＋招待リンクコピー＋Web Share対応）。自分の席カードとヘッダーアバターからプロフィール編集。下固定ドックは「準備完了＋ゲーム開始＋1行状態ガイド」へスリム化。ホスト「退出」は「退出／解散」選択ダイアログ（設定モーダル下部にも解散導線） |
| ゲーム画面（PC / タブレット） | **md+ (768)** 3 層ラグジュアリー楕円テーブル（鍛造真鍮リム→ダークウッド→織り目エメラルドフェルト＋コンパス透かし＋HEAT 回転リング）・手番スポットライト・物理 3D カード（PC ホバーチルト＆ホロ反射）・ルビー宝石ライフ・HEAT 炎上コア＆3D 操作ドック。**≥1100** 右レール（ログ/チャット）。**md–1099** はボトムナビ＋ドロワー。FHD/短高は density 圧縮 |
| ゲーム画面（スマホ） | **&lt;768** ヘッダ・統一質感カルーセル・中央コアメダル・特殊能力シート・ミニドック・底ナビ（R4） |
| 結果・カード公開 | 3 本爪 COYOTE! 対決カットイン → Balatro 式「1 枚ずつ加算コンボ公開」（`resultShowdown.ts`・音程上昇カウント・`MAX→0` カード粉砕・自札鼓動 3D オープン・`×2`/`1/2` 炎上演出・紙吹雪・ルビー宝石ライフ）→ 合計式（詳細は折りたたみ）。PC `max-w-[1080px]` 2 カラム + 下固定 CTA |
| デザインシステム | Royal Fever トークン（`--rf-*`）・`.rf-surface` / `.rf-lobby-*` / `.field` / `btn-gold` / `btn-coyote` / `btn-teal` / `btn-sm` / `chip-*` / `AppHeader` / `AppToast` / `AppConfirmDialog` / `StatusChip`（R0 / V1–V5） |
| マイクロ演出＆サウンド | 統合軽量 Canvas パーティクルホスト（`FxParticleCanvas` / `fxBus`）・ステッパー連打コンボ・宣言スマッシュ（ズームパンチ/シェイク/WILD ヒットストップ）・空間スキル FX（`prefers-reduced-motion` 対応）+ ハイブリッド SFX エンジン（軽快シンセ `sfxSynth.ts` ＋ `public/sfx/{id}.{mp3,ogg}` 録音優先ローダー `sfxSampleLoader.ts`）+ 触覚（D4、初期 OFF） |
| ドラマ差（第3波） | 結果マージン（ジャスト/ギリギリ/大差）・脱落・自己視点コピー・札強調（self/特殊/極端）・初手/+5 宣言 cut-in |
| データ | Pinia `localGame` / `onlineGame` + mapper。固定モックは `?mock=1`（DEV） |
| ゲームエンジン | ローカル + オンライン（Worker / DO / WS）。再接続・ホスト移譲・再戦・途中抜け込み |
| チャット / スタンプ | オンラインのみ。ルーム履歴 + キャラ別スタンプ WebP |
| ヘルプ | モーダル（遊び方 / 特殊札 / 合計計算 / 操作）。Home は CTA、Lobby は「説明」、Game はヘッダ「説明」メニュー |
| 背景 | `.desert-bg` 夜砂漠 |
| PWA | `vite-plugin-pwa` + `public/icons` |

## ルート

| パス | 画面 |
|------|------|
| `/` | トップ（ルーム作成 / コード参加 / **DEV: ローカルデモ**） |
| `/lobby` | 待機ロビー → host 開始（オンライン）/ ローカル demo 導線（DEV） |
| `/game` | ゲーム画面 |
| `/game?mock=1` | ゲーム画面（DEV 固定モック） |
| `/result` | 結果・カード公開（`pendingResult`） |
| `/result?mock=1` | 結果（DEV 固定モック） |
| `/game-mock` | → `/game` へリダイレクト |

導線:

- **本番**: トップ「ルーム作成/参加」→ ロビー → ゲーム → 結果（オンラインのみ）
- **DEV のみ**: トップ「ローカルデモを開始」→ `startLocalGame` → `/game`；`?mock=1`；オフラインロビー可
- フラグ: `allowLocalPlay` / `allowUiMock` = `import.meta.env.DEV`

## ページシェル契約（R0 / 実装）

| シェル | 用途 | ルール |
|--------|------|--------|
| `page-scroll` | Home | ルートがスクロール |
| `page-fixed` | Lobby / Game / Result | 固定ビューポート。本文 or 領域だけ内部スクロール。Lobby は底 sticky CTA |
| ヘッダ | Lobby / Game / Result | `AppHeader`（同一 blur・border。Game は `compact` 可） |
| safe-area | `safe-top` はヘッダ **または** 切断バナーのどちらか一方 | 二重 padding 禁止。下端 fixed / ボトムシートは `safe-bottom` |
| `safe-x` / `safe-bottom` | 全画面ルート | ノッチ・ホームインジケータ |
| max-width | Home SP `max-w-lg` · PC `max-w-[1080px]` 2 カラム / Lobby PC `max-w-[1100px]` 2 カラム（参加者｜設定+チャット） / Result `max-w-[1080px]`（ヒーロー + カード｜計算 + sticky CTA） / Game full | |

共通クラス: `.panel` / `.rf-surface` / `.rf-lobby-hero` / `.rf-lobby-seat` / `.rf-lobby-dock` / `.btn-gold` / `.btn-coyote` / `.btn-teal` / `.btn-ghost` / `.btn-sm` / `.btn-icon` / `.btn-danger` / `.chip` / `.chip-teal|muted|danger|gold` / `.field` / `.field-label` / `.field-mono` / `.desert-bg` / `.seat-chip-*` / `.bid-chip` / `.game-table-shell` / `.game-table-felt`（PC 卓）

## アーキテクチャ概要

```
src/
├── stores/localGame.ts       # Pinia: ローカル GameState・ボット・pendingResult
├── stores/onlineGame.ts      # Worker WS クライアント
├── online/                   # protocol / workerUrl / resumeStorage / clockDisplay
├── mappers/
│   ├── toGameView.ts
│   └── toResultView.ts
├── localGame/                # bot / profiles / avatarCatalog
├── domain/game/              # 純粋エンジン（Vue 非依存）
├── components/
│   ├── common/               # AppHeader, AppToast, AppConfirmDialog, StatusChip, HelpModal, …
│   ├── game/                 # GameDesktop/MobileLayout, SeatContent, BidControls, …
│   └── lobby/                # Deck / ExtraRules / TimeControl
└── views/
    ├── HomeView.vue
    ├── LobbyView.vue
    ├── GameView.vue          # 状態機械 + レイアウト切替（薄い）
    └── ResultView.vue
```

オンライン詳細: `docs/phase1-multiplayer.md` · Worker: `worker/` · デプロイ: `docs/deploy.md`

### チャレンジ後の結果表示

- チャレンジ直前の `hands` / `round` をスナップショット
- `applyAction(CHALLENGE)` 後の `lastOutcome` と合わせて `pendingResult`
- 結果画面は `pendingResult` のみ参照
- オンラインは全員 `dismiss_result` まで次ラウンド開始しない

## 画面別コンポーネント（要点）

| 画面 | 主な部品 |
|------|----------|
| Home | `AppLogo` / `AvatarPicker` / `StatusChip` / `AppToast` / `HelpModal` |
| Lobby | `AppHeader` + sticky CTA / `DeckSettingsPanel` / `ExtraRulesPanel` / `TimeControlPanel` / `ChatPanel` |
| Game | `GameHeader`（設定・説明メニュー + 退出）/ `PlayerCircle`+`PlayerSeat`+`SeatContent` / `MobilePlayerCarousel` / `CurrentBidDisplay` / `BidControls` / `EventLog` / `ChatPanel` / cut-ins |
| Result | `AppHeader` / 結果ヒーロー（数値比較・ライフバー）/ `RevealCardTile` 横並び / 簡潔な合計式 + 詳細折りたたみ / sticky CTA / `FxConfetti` |

席表示の hand / status / bid は **`SeatContent`** に集約（PC 席と SP カルーセルで共有）。

## デザイン方針

- Royal Fever（月夜カジノ×夜砂漠）テーマ（`night` / `gold` / `teal` / `sand` + `--rf-*` トークン — `tailwind.config.js` / `src/styles/main.css`）
- フォント: 本文 Noto Sans JP / ロゴ Cinzel / 数字 Outfit（`font-num`）
- アバター・スタンプはオリジナル WebP（失敗時絵文字フォールバック）、録音 SFX は `public/sfx/` 任意差し替え（自動シンセフォールバック）
- PC: `md+` 楕円席レイアウト（グリッド化しない） / 未満はモバイル（`≥1100` で右サイドレール、`768–1099` は底ナビ＋ドロワー）
- 日本語 UI を正（ブランド英語: Wild Count / COYOTE カットイン等のみ）
- 演出は内容の強調。常時クロムの代わりにしない（`prefers-reduced-motion`・モバイル GPU 配慮を維持）

## ローカルデモ UX（DEV）

- ボット: 他者カードの粗い合計推定で宣言・チャレンジ
- 設定: 3/4 人・表示名・任意シード
- 終了: 勝者表示 → もう一度遊ぶ
- 思考ペース: 3–5 秒（`botDelayMs` でテスト上書き可）

## 関連ドキュメント

| ドキュメント | 内容 |
|--------------|------|
| `docs/commercial-redesign-plan.md` | 商用デザイン＆ドーパミン演出リニューアル計画（Phase V1–V5 完了） |
| `docs/ui-redesign.md` | Phase R 計画・受け入れ（正本） |
| `docs/design-polish-plan.md` | Phase B 見た目磨き（アバター等・完了） |
| `docs/design-overview.md` | 全体設計 |
| `docs/backlog.md` | 残タスク |
| `docs/phase1-multiplayer.md` | オンライン仕様 |
| `docs/extra-rules.md` | エクストラルール |
