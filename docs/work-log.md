# Wild Count 作業ログ

時系列で作業内容を残すメモ。詳細な設計は各仕様書を参照。

---

## 2026-07-12 — UI モック着手（ゲーム画面）

### 背景・目的

- プロジェクト概要（README / `docs/design-overview.md` / ルール・カード仕様）を確認したうえで、**画面デザインモック（`docs/画面イメージ.png`）から実装に入る**方針で着手。
- ゲームエンジンや Durable Objects より先に、見た目と画面骨格を固定する。

### 実施内容

1. **フロント足場**
   - Vite + Vue 3 + TypeScript + Pinia + Vue Router
   - Tailwind CSS v3（夜砂漠テーマのデザイントークン）
   - 既存 `package.json` / `wrangler.jsonc` に合わせて構成

2. **ゲーム画面 UI モック**
   - 参照: `docs/画面イメージ.png`（PC + スマホ並置）
   - モック状態: ルーム `AB7KQ2` / 10 players / Round 3 / 現在宣言 `18`
   - データ: `src/data/mockGame.ts`（固定値・ロジック未接続）

3. **レイアウト**
   - **PC (`lg+`)**: 10人楕円配置、中央「現在の宣言」、下部操作バー、右サイド「イベントログ」
   - **モバイル**: 横スクロール席、中央宣言パネル、下部操作、タブ（チャット / プレイヤー / ログ）
   - 宣言ステッパー（±1, +1, +5）、「宣言する」「コヨーテ！」→ トーストのみ

4. **ドキュメント**
   - `docs/ui-mock.md` … UI モックの構成・起動方法・次画面候補

### 追加・変更した主なパス

| パス | 内容 |
|------|------|
| `index.html` / `vite.config.ts` / `tsconfig*.json` / `env.d.ts` | ビルド設定 |
| `tailwind.config.js` / `postcss.config.js` | Tailwind |
| `src/main.ts` / `src/App.vue` / `src/router/index.ts` | アプリ入口 |
| `src/styles/main.css` | テーマ・コンポーネント用ユーティリティ |
| `src/types/game.ts` | UI 用型（後で domain と揃える想定） |
| `src/data/mockGame.ts` | デザインモック相当の固定データ |
| `src/views/GameView.vue` | ゲーム画面（レスポンシブ親） |
| `src/components/game/*` | Header / Seat / Circle / Bid / Log / Mobile など |
| `public/favicon.svg` | 仮ファビコン |
| `docs/ui-mock.md` | UI モック説明 |
| `docs/work-log.md` | 本作業ログ |

### 明示的にやっていないこと

- ゲームエンジン（`src/domain/game/`）
- Cloudflare Workers / Durable Objects 実装
- ルーム作成・参加・ロビー
- 結果・カード公開画面
- オリジナル動物イラスト（アバターは絵文字暫定）
- チャット本体（UI のみ、MVP 外のまま）
- Playwright によるスクショ自動取得（実行環境の共有ライブラリ不足で未実施）

### 確認結果

- `npm run dev` → `http://localhost:5173/` で表示
- `npm run build` 成功

### 次に考えられる作業

1. 他画面モック（トップ / 参加 / ロビー / 結果）
2. 見た目の詰め（アバター・背景・席配置）
3. Phase 0 ゲームエンジン（純粋関数）

---

## 2026-07-12 — .gitignore 追加と初回コミット

### 背景・目的

- 作業状態を Git に残す。`node_modules` 等はリポジトリに含めない。

### 実施内容

1. `.gitignore` を追加（`node_modules/`, `dist/`, Wrangler/環境変数/ログなど）
2. 初回コミット（ソース・docs・設定・lockfile を含む）

### 主なパス変更

| パス | 内容 |
|------|------|
| `.gitignore` | 依存・ビルド成果物・秘密情報の除外 |
| （一式） | 初回コミット対象 |

### 確認結果

- `node_modules` / `dist` がコミット対象外であること

---

## 2026-07-12 — AGENTS.md に作業ログ必須ルールを追加

### 背景・目的

- 毎回作業ログを残す運用をエージェント指示に固定するため。

### 実施内容

1. 空だった `AGENTS.md` に作業ログ必須ルールを記載
2. 書き方テンプレ・追記方針（上書き禁止）・スキップ条件を明記
3. 本ファイルへの追記

### 主なパス変更

| パス | 内容 |
|------|------|
| `AGENTS.md` | 作業ログ必須のエージェント指示 |
| `docs/work-log.md` | 本エントリ |

### 確認結果

- なし（ドキュメントのみ）

---

## 2026-07-12 — 非ゲーム画面 UI モック（トップ / ロビー / 結果）

### 背景・目的

- ゲーム画面以外の UI 骨格を揃え、ルーム作成〜待機〜対局〜結果の画面遷移をモックで確認できるようにする。
- 方針: `docs/画面イメージ.png` / `docs/ui-mock.md` / `docs/design-overview.md`（夜砂漠トークン、ロジック未接続）

### 実施内容

1. **トップ**（`/`）— ルーム作成 / コード入力で参加。モック導線リンク付き
2. **待機ロビー**（`/lobby`）— ルームコード表示・コピー、参加者一覧、ホストの開始ボタン
3. **結果・カード公開**（`/result`）— 勝敗バナー、全カード公開、合計計算過程の仮置き（game-rules 順序）
4. **ルーティング** — `/` `/lobby` `/game` `/result`（`/game-mock` → `/game`）
5. ゲーム画面の「コヨーテ！」から結果へモック遷移。共通 `AppLogo` / `MockBadge`
6. `docs/ui-mock.md` 更新

### 主なパス変更

| パス | 内容 |
|------|------|
| `src/views/HomeView.vue` | トップ |
| `src/views/LobbyView.vue` | 待機ロビー |
| `src/views/ResultView.vue` | 結果・公開 |
| `src/views/GameView.vue` | 結果遷移・モックナビ |
| `src/router/index.ts` | ルート定義 |
| `src/data/mockLobby.ts` / `mockResult.ts` | 固定モック |
| `src/types/game.ts` | Lobby / Result 型 |
| `src/components/common/*` | ロゴ・バッジ |
| `docs/ui-mock.md` / `docs/work-log.md` | ドキュメント |

### 明示的にやっていないこと

- ゲームエンジン・Worker / WebSocket 接続
- ルームコード生成・参加の実ロジック
- ゲーム終了（勝者表示）画面
- 計算過程の実エンジン連携（仮置きデータのまま）

### 確認結果

- `npm run build` 成功

### 次に考えられる作業

1. ゲーム終了（勝者表示）モック
2. 見た目の詰め（アバター・背景）
3. Phase 0 ゲームエンジン接続

---

## 2026-07-12 — Phase 0: 純粋ゲームエンジン実装

### 背景・目的

- UI・通信から分離したゲームコア（合計計算・チャレンジ・ラウンド進行）を `src/domain/game/` に実装する。
- 仕様の正本は `docs/game-rules.md` + `docs/card-design.md`（overview と食い違う箇所は rules 優先）。

### 実施内容

1. **vitest** 導入（`npm test` / `npm run test:watch`）
2. **型・デッキ・乱数**
   - `types.ts` … Card / Player / GameState / Action / CalculationResult 等
   - `deck.ts` … `createDeck`（表どおり 36 枚）+ `shuffle`
   - `random.ts` … `RandomSource` / `seedRandom`（mulberry32）
3. **合計計算** `calculate.ts` — game-rules の順序（MAX→0 → 数値合計 → DOUBLE 累積）。過程付き `CalculationResult`
4. **チャレンジ** `resolve.ts` — `actualTotal >= bid` なら宣言側勝ち（同値含む）→ 敗者ライフ −1
5. **状態機械** `engine.ts` + `validate.ts` — START_GAME / PLACE_BID / CHALLENGE（チャレンジ後は自動で次ラウンド or game_over）
6. **テスト** `tests/domain/game/` — 計算表形式・同値チャレンジ・脱落/終了・シード固定 10,000 ゲームシミュレーション
7. **docs** — 本ログ + `game-rules.md` に Phase 0 確定細部を追記

### 仕様判断（あいまい点の採用）

| 項目 | 判断 |
|------|------|
| 合計値0化（overview §3） | **未採用 / 保留**（card-design に該当カードなし） |
| パス | **なし**（宣言 or チャレンジのみ） |
| 初手宣言下限 | **0** |
| REDRAW `?` | 配ったら即捨てて再ドロー（手札に残さない） |
| ZERO_MIX | 合計は 0。配札後に捨て札を山へ戻してシャッフル |
| デッキ枚数 | 表合計 **36**（ドキュメントヘッダの 54 は表と不一致 → 表を正） |

### 主なパス変更

| パス | 内容 |
|------|------|
| `src/domain/game/*` | エンジン本体（types / deck / random / calculate / resolve / engine / validate / index） |
| `tests/domain/game/*` | 単体 + シミュレーション |
| `package.json` / `vite.config.ts` | vitest |
| `docs/game-rules.md` | Phase 0 確定細部 |
| `docs/work-log.md` | 本エントリ |

### 明示的にやっていないこと

- Vue / Pinia / モック画面との接続
- Cloudflare Worker / Durable Object / WebSocket
- ルームコード・ホスト移譲・再接続
- パス手番・合計値0化カード
- E2E（Playwright）

### 確認結果

- `npm test` — 29 tests passed（内 10,000 ゲームシミュレーション）
- `npm run build` — 成功（UI モック非破壊）

### 次に考えられる作業

1. エンジン結果を Result 画面モックに接続（`CalculationResult` 変換）
2. Worker 側で `applyAction` を正本状態として保持
3. パス / 合計値0化など保留ルールの正式採用
4. デッキ 54 枚プリセット追加・ルーム作成 UI でデッキ選択

---

## 2026-07-12 — デッキ構成を拡張可能に（DeckComposition）

### 背景・目的

- 将来ルーム作成時にカード枚数・構成を選べるようにするため、固定 36 枚直書きから宣言的な構成に変更する。

### 実施内容

1. `DeckComposition` / `NumberCount` / `SpecialCounts` 型を追加
2. `STANDARD_DECK` + `DECK_PRESETS`（当面 `standard` のみ）
3. `createDeck(composition?)` / `countCards` / `validateDeckComposition` / `resolveDeckComposition` / `defineDeckComposition`
4. `GameConfig.deck` に構成を保持。`startGame({ config: { deck: 'standard' | DeckComposition } })`
5. テスト `tests/domain/game/deck.test.ts` と docs 追記

### 主なパス変更

| パス | 内容 |
|------|------|
| `src/domain/game/deck.ts` | 構成ベースのデッキ生成 |
| `src/domain/game/types.ts` | DeckComposition / GameConfig.deck |
| `src/domain/game/engine.ts` | START_GAME で config.deck を使用 |
| `tests/domain/game/deck.test.ts` | プリセット・カスタム構成 |

### 明示的にやっていないこと

- ルーム作成 UI のデッキ選択
- 54 枚などの追加プリセット本体（枠だけ用意）

### 確認結果

- `npm test` — 36 passed
- `npm run build` — 成功

### 次に考えられる作業

1. 追加プリセット（large 等）を card-design 更新とセットで定義
2. ロビー設定から `config.deck` を渡す

---

## 2026-07-12 — Phase 0.5: ゲームエンジンを UI モックにローカル接続

### 背景・目的

- Worker / WebSocket なしで、既存 Vue UI から `src/domain/game` を動かし、
  **宣言 → チャレンジ → 結果画面（実計算）→ 次ラウンド** をブラウザだけで通す。

### 実施内容

1. **ローカルセッション（Pinia）** `src/stores/localGame.ts`
   - `startLocalGame`（self + ボット3 / lives:3 / deck:standard / seedRandom）
   - `placeBid` / `challenge` → `applyAction`、ボット手番は同期で自動消化
   - イベントログ・宣言履歴はセッション側で保持

2. **チャレンジ後の結果表示方針（明記）**
   - エンジンはチャレンジ後に自動で次ラウンド or `game_over`
   - **方針**: チャレンジ直前の `hands` + `round` をスナップショットし、
     `lastOutcome` と合わせて `pendingResult` を構築。結果画面はこれだけ参照。
     次ラウンド state は裏で保持し、「次のラウンドへ」で `clearPendingResult` → `/game`

3. **Mapper**
   - `toGameView`: GameState → UI ViewModel（席・ライフ・手番・合法手フラグ・自分カード表示）
   - `toResultView`: ChallengeOutcome + hands → カード公開・`calculation.steps`

4. **ボット** `src/localGame/bot.ts`
   - 宣言なし → min で PLACE_BID
   - 宣言あり → 30% CHALLENGE、否则 min〜min+3 で RAISE

5. **画面接続**
   - GameView / ResultView を store 購読。`?mock=1` で旧固定モック分岐
   - ロビー「ゲームを開始」・トップ「ローカルデモを開始」→ `startLocalGame`
   - ライフ表示（♥）・脱落グレーアウト・ゲーム終了バナー

6. **テスト** mapper + store 薄単体。domain テストは維持

### 主なパス変更

| パス | 内容 |
|------|------|
| `src/stores/localGame.ts` | ローカルセッション / ボット / pendingResult |
| `src/mappers/toGameView.ts` / `toResultView.ts` | domain → UI |
| `src/localGame/bot.ts` / `profiles.ts` | ボットポリシー・表示名 |
| `src/views/GameView.vue` / `ResultView.vue` | store 接続 |
| `src/views/LobbyView.vue` / `HomeView.vue` | 開始導線 |
| `src/components/game/PlayerSeat.vue` 他 | ライフ表示・minBid |
| `tests/mappers/*` / `tests/stores/localGame.test.ts` | 接続層テスト |
| `docs/ui-mock.md` | エンジン接続済み（ローカル）に更新 |

### 明示的にやっていないこと

- Cloudflare Worker / Durable Object / WebSocket
- ルームコード本実装・参加・再接続
- domain エンジン本体の改修（outcome 保持はセッション側で対応）
- デッキ選択 UI / パス手番 / 本格 Pinia 永続化
- Playwright E2E

### 確認結果

- `npm test` — 46 passed
- `npm run build` — 成功

### 次に考えられる作業

1. Worker 側で `applyAction` を正本状態として保持
2. ボット遅延演出（300–500ms）や手番ハイライト強化
3. デッキ選択 UI

---

## 2026-07-12 — カード見え方をインディアンポーカー式に修正

### 背景・目的

- ルール上は **自分の手札は見えない / 他プレイヤーのカードは見える**（コヨーテ・インディアンポーカー式）。
- Phase 0.5 ではローカルデモ用に「自分のカードを表示」していたが誤りだった。

### 実施内容

1. `PlayerSeat.handLabel` / `handHidden` を UI 型に追加
2. `toGameView`: self → `handHidden: true`、他プレイヤー → 表向き `cardLabel`
3. 席 UI は手札タイル + 宣言チップを分離。GameView の「あなたのカード」表示を削除
4. `docs/game-rules.md` に見え方セクションを追記

### 確認結果

- `npm test` / `npm run build` で確認

---

## 2026-07-12 — ローカルデモのボット進行にペース付け

### 背景・目的

- ボットが同期で一気に手を打つため、デモで何が起きたか追えない。

### 実施内容

1. ボット手番ごとに **約 600ms** の遅延 + 宣言後の短い間
2. チャレンジ後、結果画面へ行く前に **約 900ms** の間（「コヨーテ！」を見せる）
3. 上部ステータス「🦉 ○○ の手番…」/ ボット進行中は操作ボタン無効
4. 単体テストは `botDelayMs: 0` / `resultPauseMs: 0` で即時

### 確認結果

- `npm test` / `npm run build`

---

## 2026-07-12 — 初手宣言の下限を 1 に変更

- `DEFAULT_CONFIG.minOpeningBid`: 0 → **1**
- `docs/game-rules.md` と domain テストを追随

---

## 2026-07-12 — ボット思考 3–5 秒 / 結果は手動遷移

### 実施内容

1. ボット手番: 乱数で **3〜5 秒** 考える（テストは `botDelayMs: 0`）
2. コヨーテ後は結果画面へ自動遷移しない → ゲーム画面にバナー + **「結果を見る」** ボタン

---

## 2026-07-12 — デザイン磨きプラン文書（Phase B）

- `docs/design-polish-plan.md` を追加
- B0〜B7（アセット仕様 → アバター → ブランド → UI 接続 → 席/結果/UX）と生成プロンプトを phase 分けで記載

---

## 2026-07-12 — フル 10 体アバター完了 + B0–B3 まとめコミット

### 背景・目的

- 残り 6 体を生成し、モック 10 人席でも画像表示できるようにする。
- B0〜B3（仕様・生成・UI 接続）を一括コミット。

### 実施内容

1. スタイル見本（クマ）参照で raccoon / fox / deer / falcon / squirrel / coyote を生成
2. 256×256 WebP を `public/avatars/` に追加
3. `mockGame` / `mockResult` / `mockLobby` の全席に `avatarSrc` を付与
4. プラン・README・作業ログ更新

### 主なパス変更

| パス | 内容 |
|------|------|
| `public/avatars/{raccoon,fox,deer,falcon,squirrel,coyote}.webp` | 追加 6 体 |
| `src/data/mock*.ts` | フルセット src |
| `docs/design-polish-plan.md` | B1 フル完了 |

### 確認結果

- `public/avatars/` に 10 WebP + README
- `npm test` / `npm run build`（コミット前に実行）

### 次に考えられる作業

1. B2 favicon / ブランド
2. B4 席 UI ブラッシュアップ

---

## 2026-07-12 — Phase B3 アバター UI 接続

### 背景・目的

- B1 の WebP をゲーム・ロビー・結果・ログで表示し、失敗時は絵文字に戻す。

### 実施内容

1. `PlayerProfile.avatarSrc` + `DEFAULT_PROFILES` を `avatarCatalog` から構築
2. `PlayerAvatar.vue`: `src` があれば `<img>`、`onerror` で絵文字フォールバック。`hideName` でログ等に再利用
3. mapper / store イベントログ / Lobby / Result / mock データへ `avatarSrc` 伝播
4. `MobilePlayerCarousel`・`EventLog` も画像対応

### 主なパス変更

| パス | 内容 |
|------|------|
| `src/localGame/profiles.ts` | avatarSrc 付きプロファイル |
| `src/components/game/PlayerAvatar.vue` | 画像 + フォールバック |
| `src/types/game.ts` | avatarSrc フィールド追加 |
| `src/mappers/toGameView.ts` / `toResultView.ts` | 伝播 |
| `src/components/game/EventLog.vue` / `MobilePlayerCarousel.vue` / `PlayerSeat.vue` | 接続 |
| `src/views/LobbyView.vue` / `ResultView.vue` | 接続 |
| `src/data/mock*.ts` | デモ資産がある席のみ src |
| `tests/mappers/*` | avatarSrc 断言 |

### 明示的にやっていないこと

- フル 10 体画像
- favicon（B2）
- 席 UI ブラッシュアップ（B4）

### 確認結果

- `npm test` 46 件パス
- `npm run build` 成功（`dist/avatars/*.webp` コピー確認）

### 次に考えられる作業

1. B2 favicon / ロゴ
2. B4 席・手番演出
3. 残り 6 アバター生成

---

## 2026-07-12 — Phase B1 デモ 4 体アバター生成

### 背景・目的

- B0 仕様に沿い、ローカルデモ用オリジナル動物ポートレートを揃える。

### 実施内容

1. 共通スタイルで `self`（クマ）をスタイル見本として生成
2. 見本を参照して `owl`（カウボーイハット付きフクロウ）/ `kit`（子ギツネ）/ `wolf` を量産
3. 白余白トリム → **256×256 WebP** で `public/avatars/` に配置

### 主なパス変更

| パス | 内容 |
|------|------|
| `public/avatars/self.webp` | あなた（クマ） |
| `public/avatars/owl.webp` | フクロウ |
| `public/avatars/kit.webp` | キタロー |
| `public/avatars/wolf.webp` | オオカミ |
| `public/avatars/README.md` | 配置状況更新 |
| `docs/design-polish-plan.md` | B1 完了条件チェック |

### 明示的にやっていないこと

- フル 10 体
- UI 接続（B3）
- favicon（B2）

### 確認結果

- 4 ファイルとも 256×256 WebP
- シルエットで個体判別可能

### 次に考えられる作業

1. **B3** `PlayerAvatar` + `profiles` で画像表示
2. （任意）残り 6 体生成

---

## 2026-07-12 — Phase B0 アセット仕様の固定

### 背景・目的

- デザイン磨き（Phase B）の最初のステップとして、アバター生成・UI 接続でブレないパス / ID / サイズを確定する。

### 実施内容

1. `docs/design-polish-plan.md` の B0 を正本として拡充・確定
   - 表示サイズ（sm 36 / md 44 / lg 56）、マスター 512 → 出荷 256 WebP
   - 配置 `public/avatars/{assetId}.webp`、URL `/avatars/{assetId}.webp`
   - デモ 4: `self` / `owl` / `kit` / `wolf`（旧案デモ `fox` は不採用 → キタローは `kit`）
   - player id（`bot1` 等）↔ assetId 対応表、10 人モック対応目安
2. `src/localGame/avatarCatalog.ts` に ID / パス / emoji / デモ対応をコード化（UI 未接続）
3. `public/avatars/README.md` でディレクトリを確保

### 主なパス変更

| パス | 内容 |
|------|------|
| `docs/design-polish-plan.md` | B0 確定、B1/次アクション追随 |
| `src/localGame/avatarCatalog.ts` | アセットカタログ（B0） |
| `public/avatars/README.md` | 配置ルール |
| `docs/work-log.md` | 本エントリ |

### 明示的にやっていないこと

- 画像生成・配置（B1）
- `PlayerAvatar` / `profiles.ts` の画像接続（B3）
- favicon / ブランド（B2）

### 確認結果

- 仕様をドキュメント + カタログに固定
- UI は従来どおり絵文字のまま（破壊的変更なし）

### 次に考えられる作業

1. **B1** デモ 4 体（self / owl / kit / wolf）を生成し `public/avatars/` へ
2. **B3** `avatarSrc` + フォールバック接続
3. 余力で B2 favicon

---

## 2026-07-12 — Phase B2 ブランドアイコン

### 背景・目的

- デザイン磨き Phase **B2**: favicon / アプリアイコン / ヘッダーロゴを、夜砂漠テーマのオリジナルマークに差し替える。

### 実施内容

1. **画像生成**（Imagine）
   - アプリアイコン: 月下で遠吠えするコヨーテ／オオカミ + 砂漠
   - favicon 素: 金コヨーテ頭シルエット on 紺円
   - ヘッダー用円形バッジ: 遠吠え + 三日月 + 砂丘
2. **配置**
   - `public/favicon.svg` … タブ用（SVG・単純シルエット）
   - `public/favicon-32.png` / `public/icons/apple-touch-icon.png`
   - `public/icons/app-192.png` / `app-512.png`（PWA 用・マニフェスト未接続）
   - `public/brand/logo-mark.webp`（256）
3. **UI 接続**
   - `AppLogo` … 絵文字 → ロゴマーク画像 + テキスト「Wild Count」
   - `GameHeader` … PC / モバイルともマーク表示
   - `index.html` … favicon / apple-touch / application-name
4. **ドキュメント**
   - `design-polish-plan.md` B2 完了条件チェック
   - `public/brand/README.md` / `public/icons/README.md`

### 主なパス変更

| パス | 内容 |
|------|------|
| `public/favicon.svg` | 差し替え（金コヨーテ頭） |
| `public/favicon-32.png` | PNG フォールバック |
| `public/brand/logo-mark.webp` | ヘッダーマーク |
| `public/icons/app-*.png` | PWA 用 192/512 |
| `src/components/common/AppLogo.vue` | 画像マーク |
| `src/components/game/GameHeader.vue` | 画像マーク |
| `index.html` | icon リンク追加 |
| `docs/design-polish-plan.md` | B2 完了 |

### 明示的にやっていないこと

- PWA マニフェスト / `vite-plugin-pwa`（B7）
- 席 UI ブラッシュアップ（B4）
- 結果画面演出（B5）

### 確認結果

- `npm run build` 成功
- ホーム・ロビー・結果の `AppLogo`、ゲームヘッダーでマーク表示

### 次に考えられる作業

1. **B4** 席・ゲーム画面のブラッシュアップ
2. **B5** 結果・カード演出
3. 任意 **B7** マニフェストと `icons/` 接続

---

## 2026-07-12 — Phase B4 席・ゲーム画面ブラッシュアップ

### 背景・目的

- `docs/画面イメージ.png` に寄せて、席・手番・宣言・ステータスの「仮モック感」を一段下げる（大幅リデザインはしない）。
- インディアンポーカー見え方（他人表 / 自分 `?`）は維持。

### 実施内容

1. **手番強調** — `PlayerAvatar` 金リング 3px + `shadow-turn-glow` + パルスアニメ（`avatar-turn-ring`）。self は teal リングを維持。
2. **状態チップ** — 宣言済み / 現在の手番 / あなた / 待機中 / 脱落を `seat-chip-*` で統一。
3. **手札・宣言** — `card-tile` 質感改善、self・手番で `emphasized`。手札下に金枠 `bid-chip`。
4. **ライフ** — ♥ を rose で明示（PC 最大 5、超過は ×N）。
5. **モバイル席** — カルーセルに手番ハイライト枠・済チップ・bid-chip を追加。
6. **ステータスバー / コヨーテバナー** — ボット思考・手番・結果待ちで色分け。「結果を見る」の余白・階層を整理。

### 主なパス変更

| パス | 内容 |
|------|------|
| `src/components/game/PlayerAvatar.vue` | 手番 glow / self teal |
| `src/components/game/PlayerSeat.vue` | チップ・ライフ・bid-chip |
| `src/components/game/BidCard.vue` | emphasized 枠 |
| `src/components/game/MobilePlayerCarousel.vue` | モバイル席の整合 |
| `src/components/game/CurrentBidDisplay.vue` | 中央宣言の見た目 |
| `src/views/GameView.vue` | ステータスバー・コヨーテバナー |
| `src/styles/main.css` | seat-chip / bid-chip / turn pulse |
| `tailwind.config.js` | `shadow-turn-glow` |
| `docs/design-polish-plan.md` | B4 完了 |

### 明示的にやっていないこと

- 結果画面の公開アニメ・特殊札 CSS（B5）
- ボット賢さ・人数設定（B6）
- 砂漠背景イラスト / PWA マニフェスト（B7）
- ドメインロジック変更

### 確認結果

- `npm test` 46 件すべて成功
- `npm run build` 成功

### 次に考えられる作業

1. **B5** 結果・カード演出
2. **B6** ローカルデモ UX
3. 任意 **B7** 背景・PWA

---

## 2026-07-12 — Phase B5 結果・カード演出

### 背景・目的

- コヨーテ後の結果画面を「仮置き」から脱し、めくり・計算の気持ちよさを出す（`docs/design-polish-plan.md` B5）。
- 特殊札は AI 画像ではなく **CSS/SVG タイル**。合計過程は引き続きエンジン `calculation` 由来。

### 実施内容

1. **`RevealCardTile`** — 数字（金）/ ×2（teal）/ MAX→0（amber）/ ?（redraw）/ 捨札混 を CSS+SVG で描画。
2. **カード公開スタッガー** — 席順に flip-in（約 90ms 間隔）。ヘッダー「スキップ」で即時全公開。
3. **計算ステップ演出** — 公開後に steps を順ハイライト（active / done）。完了時に最終合計 vs 宣言バー。
4. **バナー** — 勝敗パネル入場、ライフ −1 コールアウト（`life-lost-pulse`）。
5. **docs** — polish plan B5 完了、ui-mock 追記。

### 主なパス変更

| パス | 内容 |
|------|------|
| `src/components/game/RevealCardTile.vue` | 結果用札タイル（新規） |
| `src/views/ResultView.vue` | スタッガー・ステップ演出・バナー |
| `src/styles/main.css` | reveal-card / calc-step / アニメ |
| `docs/design-polish-plan.md` | B5 完了 |
| `docs/ui-mock.md` | 結果 UI メモ |
| `docs/work-log.md` | 本エントリ |

### 明示的にやっていないこと

- ボット賢さ・人数設定（B6）
- 砂漠背景イラスト / PWA マニフェスト（B7）
- ドメインロジック変更
- 結果画面の自動スクショ検証

### 確認結果

- `npm test` 46 件すべて成功
- `npm run build` 成功

### 次に考えられる作業

1. **B6** ローカルデモ UX
2. 任意 **B7** 背景・PWA
3. `/result?mock=1` で特殊札見た目の目視確認

---

## 2026-07-12 — コヨーテ！カットイン演出

### 背景・目的

- チャレンジ成立の瞬間をワクワクさせるフルスクリーン・カットインを追加（B5 結果画面の手前）。

### 実施内容

1. **`CoyoteCutIn.vue`** — フラッシュ / 斜めスラッシュ帯 / スピード線 / アバター衝撃 / 「コヨーテ！」スラム / 画面シェイク。約 2.4s で自動退場、タップでスキップ。
2. **`GameView`** — `pendingResult` 成立時に一度だけ再生 → 終了後に「結果を見る」バナー。モック (`?mock=1`) のコヨーテボタンでもプレビュー可。
3. **CSS** — `main.css` に cut-in キーフレーム（`prefers-reduced-motion` 対応）。

### 主なパス変更

| パス | 内容 |
|------|------|
| `src/components/game/CoyoteCutIn.vue` | カットイン（新規） |
| `src/views/GameView.vue` | 発火・バナー連携 |
| `src/styles/main.css` | 演出キーフレーム |

### 明示的にやっていないこと

- 効果音 / Web Audio
- 結果画面側の追加カットイン
- ドメイン変更

### 確認結果

- `npm test` 46 件成功 / `npm run build` 成功

### 次に考えられる作業

1. カットインに短い SE（任意）
2. **B6** ローカルデモ UX

---

## 2026-07-12 — コヨーテ後導線: カード公開 → 結果

### 背景・目的

- 「結果を見る」が先だとカードめくりの気持ちよさが結果画面に埋もれる。  
  **カットイン → 札公開（ゲーム画面）→ 結果（勝敗・計算）** の順に直す。

### 実施内容

1. **GameView** — カットイン後に `RevealCardTile` でスタッガー公開。「すべて公開」可。公開完了後に「結果を見る」を有効化。
2. **ResultView** — カードは再掲（アニメなし）。計算ステップ段階ハイライトを本編に。
3. モック `?mock=1` のコヨーテも同じ導線でプレビュー。

### 確認結果

- `npm test` 46 件成功 / `npm run build` 成功

### 追記（同日）

- カード公開パネルがヘッダーより上に出ていた → **ヘッダー直下のメイン領域**に移動（PC / モバイルとも）。

---

## 2026-07-12 — 画面見切れ / レイアウト崩れの修正

### 背景・目的

- 画面の一部がビューポートに収まらずクリップされる問題を横断修正。

### 実施内容

1. **App shell** — `html/body/#app` を `100dvh` + `overflow: hidden`。各画面が内部スクロール or flex 領域を持つ。
2. **スクロールページ** — Home / Lobby は `.page-scroll`、Result はヘッダー固定 + 本文 `overflow-y-auto`。
3. **ゲーム席** — `PlayerCircle` を container query で親にフィット。楕円半径を下げ席のアバター/札が見切れないように。
4. **GameView flex** — `min-h-0` / `shrink-0` を明示。イベントログ列とモバイルオーバーレイを高さ内に収める。
5. **safe-area** — top/x/bottom 用ユーティリティを追加。

### 主なパス変更

| パス | 内容 |
|------|------|
| `src/styles/main.css` | shell / page-scroll / player-circle-stage |
| `src/components/game/PlayerCircle.vue` | フィット楕円 |
| `src/views/GameView.vue` 他 | 高さチェーン・スクロール |

### 確認結果

- `npm test` 53 件成功 / `npm run build` 成功

---

## 2026-07-12 — Phase B6 ローカルデモ UX

### 背景・目的

- 見た目以外の「遊び心地」を上げ、友人に URL なしで一人デモとして見せられる状態にする（`docs/design-polish-plan.md` B6）。

### 実施内容

1. **ボット賢さ** — 他者の見える札 + 自分カード期待値で概算合計。宣言・チャレンジ確率を調整（`localGame/bot.ts`）。
2. **デモ設定** — トップで人数 3/4・表示名・任意シード。`buildDemoLineup`。シード空は毎回ランダム。
3. **終了導線** — 勝者バナー説明 +「もう一度遊ぶ」（`restartLastGame` で設定維持）/「トップへ」（セッション破棄）。
4. **モック導線** — `?mock=1` リンクをトップの開発用 details に折りたたみ。ローカル対戦を主導線に。
5. **テスト** — bot 単体 + 3 人ラインナップ / restartLastGame。

### 主なパス変更

| パス | 内容 |
|------|------|
| `src/localGame/bot.ts` | 概算ポリシー |
| `src/localGame/profiles.ts` | `buildDemoLineup` / 人数型 |
| `src/stores/localGame.ts` | `restartLastGame`・シード既定 |
| `src/views/HomeView.vue` | デモ設定 UI |
| `src/views/ResultView.vue` | 終了 CTA |
| `src/views/LobbyView.vue` | lineup 明示 |
| `tests/localGame/bot.test.ts` | ボット単体テスト |
| `docs/design-polish-plan.md` | B6 完了 |
| `docs/ui-mock.md` | 導線メモ |
| `docs/work-log.md` | 本エントリ |

### 明示的にやっていないこと

- 砂漠背景イラスト / PWA マニフェスト（B7）
- ボットの高度なブラフ・相手モデル
- ドメインロジック変更
- マルチプレイ / Worker

### 確認結果

- `npm test` 53 件すべて成功
- `npm run build` 成功

### 次に考えられる作業

1. 任意 **B7** 背景・PWA
2. ボット思考時間の UI 調整スライダー（任意）
3. Phase 1 マルチプレイ

---

## 2026-07-12 — 0 (mix) 表示サイズ調整

### 背景・目的

- 手札タイル / 結果公開で `0 (mix)` だけ文字がはみ出て大きく見えていた。

### 実施内容

1. `cardLabel(zero_mix)` を `0*` に短縮（通常 0 は `+0` のまま区別）
2. 結果 `RevealCardTile` はヒーロー `0` + サブ `捨札混`（長いラベルを載さない）
3. `.card-tile` に overflow クリップを追加

### 確認結果

- `npm test` 53 件成功

---

## 2026-07-12 — Phase B7 背景・PWA

### 背景・目的

- デザイン磨きプランの任意フェーズ B7：夜砂漠背景の強化と PWA（マニフェスト + アプリアイコン接続）。

### 実施内容

1. **砂漠夜背景** — `.desert-bg` を CSS のみで強化（月光・多層砂丘・星・地平線ヘイズ・左右サボテンシルエット）。UI 可読性のため低コントラスト。
2. **PWA** — 既に依存にあった `vite-plugin-pwa` を `vite.config.ts` で有効化。B2 の `app-192` / `app-512` を manifest に接続。`autoUpdate` + SPA `navigateFallback`。
3. **HTML メタ** — description / apple-mobile-web-app / theme-color 周りを整備。
4. **ドキュメント** — `design-polish-plan` / `ui-mock` / icons README を B7 完了に更新。

### 主なパス変更

| パス | 内容 |
|------|------|
| `src/styles/main.css` | `.desert-bg` 強化 |
| `vite.config.ts` | `VitePWA` 設定 |
| `index.html` | PWA / 説明メタ |
| `docs/design-polish-plan.md` | B7 完了 |
| `docs/ui-mock.md` | 背景・PWA 行 |
| `docs/work-log.md` | 本エントリ |

### 明示的にやっていないこと

- 背景イラスト画像の生成（CSS のみ）
- 勝利・脱落用の追加アバターポーズ
- Service Worker のオフラインゲームロジック拡張
- マルチプレイ / Worker

### 確認結果

- `npm test` 53 件すべて成功
- `npm run build` 成功（`dist/manifest.webmanifest` / `dist/sw.js` 生成確認）

### 次に考えられる作業

1. Phase 1 マルチプレイ（Worker / DO）
2. 細部 UX（ボット思考時間スライダー等）
3. オフラインキャッシュ戦略の見直し（必要なら）

---

## 2026-07-12 — Phase 1 P1-0 / P1-1（設計メモ + Worker 足場）

### 背景・目的

- 身内招待制マルチプレイの Phase 1 を開始。まず設計を固定し、Worker / DO / WebSocket の起動可能な足場を置く。

### 実施内容

1. **P1-0** — `docs/phase1-multiplayer.md` を追加（メッセージ型、ルームコード 6 文字、再接続、host 移譲 60s、idle TTL、domain 呼び出し表）。
2. **P1-1** — `worker/index.ts` + `worker/GameRoom.ts`（Hibernation WS accept、ping/pong、`POST /api/rooms`、meta）。
3. `wrangler.jsonc` に DO migration（`GameRoom` SQLite class）。
4. Vite `server.proxy` で `/api` → wrangler（既定 `127.0.0.1:8787`）。`VITE_WORKER_URL` を `env.d.ts` に宣言。
5. `roomCode` 単体テスト。ローカルデモコードは未変更。

### 主なパス変更

| パス | 内容 |
|------|------|
| `docs/phase1-multiplayer.md` | Phase 1 設計メモ（新設） |
| `worker/index.ts` | Worker エントリ・HTTP ルーティング |
| `worker/GameRoom.ts` | DO + WS scaffold |
| `worker/types.ts` / `roomCode.ts` / `env.d.ts` | 型・コード生成・最小 CF 型 |
| `worker/roomCode.test.ts` | ルームコード単体テスト |
| `wrangler.jsonc` | DO migrations |
| `vite.config.ts` | `/api` proxy + worker テスト include |
| `docs/ui-mock.md` | 次工程を Phase 1 に更新 |
| `docs/work-log.md` | 本エントリ |

### 明示的にやっていないこと

- join / ロビー同期 / ゲーム進行（P1-2 / P1-3）
- フロント `onlineGame` store・トップ UI 本接続
- resume / ホスト移譲 / idle 削除の実装
- 本番 `wrangler deploy`

### 確認結果

- `npm test` 56 件すべて成功（roomCode 3 件追加）
- `npm run build` 成功
- `npm run worker:dev` 起動後:
  - `GET /api/health` → ok
  - `POST /api/rooms` → 6 文字 roomCode
  - `GET /api/rooms/:code` → meta
  - WS `/api/rooms/:code/ws` → CONNECTED event + JSON `ping`→`pong`

### 次に考えられる作業

1. **P1-2** — join / メンバー一覧 broadcast / host 開始ボタン（フロント online 接続）
2. **P1-3** — domain `startGame` / `applyAction` + マスク済み view
3. P1-4 再接続 → P1-5 host/TTL → P1-6 磨ぎ

---

## 2026-07-12 — Phase 1 P1-2（ルーム作成・参加・ロビー同期）

### 背景・目的

- 身内招待で複数ブラウザが同一ルームに入り、メンバー一覧がリアルタイム更新され、ホストが開始できるところまで。

### 実施内容

1. **GameRoom** — `join` / `ready` / `start` / 切断時 `connected` 更新、`view` broadcast、`hello` + resumeToken 発行。
2. **start** — host のみ・2 人以上で domain `startGame`（状態は DO に保存）。action は P1-3。
3. **roomLogic** — 純粋ヘルパ + 単体テスト（表示名、canStart、parse）。
4. **フロント** — `stores/onlineGame.ts`、`src/online/*`（URL・resumeStorage・protocol）。
5. **HomeView** — ルーム作成/参加を Worker 本線に接続（ローカルデモは維持）。
6. **LobbyView** — オンライン参加者一覧・準備トグル・host 開始。開始後 `/game?online=1`。
7. **GameView** — オンライン時はローカル bots を起動しない。P1-3 までのプレースホルダ席一覧。

### 主なパス変更

| パス | 内容 |
|------|------|
| `worker/GameRoom.ts` | ロビー + start 本実装 |
| `worker/roomLogic.ts` | 状態ヘルパ・view 生成 |
| `worker/roomLogic.test.ts` | 単体テスト |
| `src/stores/onlineGame.ts` | WS クライアント store |
| `src/online/*` | protocol / workerUrl / resumeStorage |
| `src/views/HomeView.vue` | オンライン作成・参加 |
| `src/views/LobbyView.vue` | オンラインロビー UI |
| `src/views/GameView.vue` | オンライン時 bots 抑止 + 仮画面 |
| `docs/work-log.md` | 本エントリ |

### 明示的にやっていないこと

- bid / challenge の同期操作と手札マスク view（P1-3）
- リロード再接続の磨き（token 保存は済、P1-4 で完成）
- ホスト移譲 60s・idle TTL（P1-5）
- 本番 deploy

### 確認結果

- `npm test` 60 件成功 / `npm run build` 成功
- wrangler 上の 2 WS クライアント: join 同期・ready 同期・host start → phase playing・guest start 拒否・開始後 join 拒否

### 次に考えられる作業

1. **P1-3** — `action` + マスク済み PlayerView + Result UI
2. P1-4 再接続磨き
3. P1-5 host 移譲 / 空ルーム削除

---

## 2026-07-12 — Phase 1 P1-3（ゲーム進行・マスク view・結果）

### 背景・目的

- ホスト開始後、宣言 / コヨーテを domain 経由で同期し、手札マスクと結果 UI を既存画面に載せる。

### 実施内容

1. **maskedView** — 自分の Card を送らない seats、`pendingResult` では全札公開。単体テストで JSON リーク検証。
2. **GameRoom.handleAction** — `actionId` + `expectedRevision`、冪等、`applyAction`（PLACE_BID / CHALLENGE）、bidHistory、チャレンジ前 hands スナップショット。
3. **onlineGame** — `placeBid` / `challenge` / `gameView` / `pendingResult` / `clearPendingResult`。
4. **mappers** — `onlineToGameView` / `onlineToResultView`。
5. **GameView / ResultView** — オンライン時は localGame ではなく online store。ボット非起動。カットイン〜結果〜次ラウンド。

### 主なパス変更

| パス | 内容 |
|------|------|
| `worker/maskedView.ts` | マスク済み game / pendingResult |
| `worker/GameRoom.ts` | action 処理 |
| `worker/roomLogic.ts` | view にフル game payload |
| `src/stores/onlineGame.ts` | 操作 API + view モデル |
| `src/mappers/onlineTo*.ts` | UI 接続 |
| `src/views/GameView.vue` / `ResultView.vue` | オンライン分岐 |
| `docs/work-log.md` | 本エントリ |

### 明示的にやっていないこと

- リロード再接続の完全磨き（P1-4）
- ホスト移譲 60s / idle TTL（P1-5）
- オンライン「もう一度遊ぶ」のサーバー再戦（ホームへ戻る）

### 確認結果

- `npm test` 64 件成功 / `npm run build` 成功
- wrangler 2 クライアント: start → mask 確認 → bid → challenge → pendingResult（自分の札含む）→ 結果 phase

### 次に考えられる作業

1. **P1-4** — resume 磨き
2. **P1-5** — host 移譲・空ルーム
3. **P1-6** — エラー UI / 切断バナー / docs 仕上げ

---

## 2026-07-12 — Phase 1 P1-4（resumeToken 再接続）

### 背景・目的

- リロード・一時切断後に同一席へ復帰できるようにする（`docs/phase1-multiplayer.md` §7.4）。

### 実施内容

1. **resumeStorage** — `wc:lastRoom` とトークン連動、`loadLastRoomCode` / `hasResumableSession`。
2. **onlineGame** — `ensureSession`（リロード復帰）、`reconnect`（手動）、切断時の指数バックオフ自動再接続（最大 8 回）、socketGen で stale close を無効化。view 保持オプション。
3. **GameRoom** — 再接続成功時に `RESUME` イベント broadcast。
4. **UI** — Home「前回のルームに戻る」、Lobby/Game 切断バナー、`/lobby|/game|/result` の mount 時 ensureSession。クエリに `code` を載せて deep-link しやすく。

### 主なパス変更

| パス | 内容 |
|------|------|
| `src/online/resumeStorage.ts` | lastRoom / helpers |
| `src/stores/onlineGame.ts` | ensureSession / reconnect / auto-reconnect |
| `worker/GameRoom.ts` | RESUME イベント |
| `src/views/HomeView.vue` 他 | 復帰 UI |
| `tests/online/resumeStorage.test.ts` | 単体テスト |
| `docs/phase1-multiplayer.md` | 変更履歴 |

### 明示的にやっていないこと

- ホスト移譲 60s / idle TTL（P1-5）
- エラーコード別の丁寧な UI（P1-6）
- 本番 deploy

### 確認結果

- `npm test` 70 件成功（resumeStorage 4 + roomLogic resume 2 追加）
- `npm run build` 成功
- wrangler 手動 WS スモークは本環境で workerd が accept せずタイムアウトしたため未実施（実装は既存 join/resume 経路の延長）

### 次に考えられる作業

1. **P1-5** — host 移譲・空ルーム alarm
2. **P1-6** — エラー UI 磨き・docs 仕上げ

---

## 2026-07-12 — ルーム作成が「接続中」のまま進まない調査

### 背景・目的

- ホームの「ルームを作成する」が接続中から進まない報告への対応。

### 実施内容

1. 原因切り分け: workerd が 8787 で LISTEN しているが HTTP を accept せずハング（Recv-Q 滞留）。`POST /api/rooms` が完了せず `onlineBusy` が true のまま。
2. ハングしていた wrangler/workerd を PID で落として再起動 → health / create / WS join は正常。
3. **再発時の UX**: `createRoom` の fetch に 8s タイムアウト、失敗理由を `lastError` とホームに表示。join 送信失敗も fail に落とす。

### 主なパス変更

| パス | 内容 |
|------|------|
| `src/stores/onlineGame.ts` | createRoom AbortSignal.timeout / エラー文言 |
| `src/views/HomeView.vue` | 接続中ヒント・lastError 表示 |

### 確認結果

- 再起動後: `GET /api/health` ok、`POST /api/rooms` で roomCode、WS join → hello + view
- Vite proxy (`:5173/api/health`) も ok

### 次に考えられる作業

1. P1-5 へ戻る
2. wrangler 長時間稼働時のハング再現条件調査（必要なら）

---

## 2026-07-12 — 結果表示のローカル保持 + コミット前メモ

### 背景・目的

- 動確で、結果表示中に他プレイヤーが次宣言すると `pendingResult` が消え結果 UI が消える問題を指摘された。
- ゲーム開始の「全員そろえてから」は **待機（後回し）**。

### 実施内容

1. `onlineGame` に `heldPendingResult` — サーバが次 `PLACE_BID` で pending を消しても、クライアントが dismiss するまで結果を保持。
2. 本セッションの P1-4 / 接続タイムアウト改善と合わせてコミット。

### 明示的にやっていないこと（待機）

- ホスト開始前に全員 ready を必須にする同期開始
- サーバ側での pendingResult 全員 ACK 待ち

→ 一覧の正本: **`docs/backlog.md`**（HOLD-1 / HOLD-2 ほか）

---

## 2026-07-12 — 残タスク一覧 docs/backlog.md

### 背景・目的

- work-log 以外で、積み残し・hold を一覧できるようにする。

### 実施内容

1. `docs/backlog.md` を新設（P1-5/6 todo、開始同期・結果 ACK 等 hold、改善 idea）
2. `phase1-multiplayer.md` §10 に状態列 + backlog へのリンク
3. `AGENTS.md` に backlog 参照を追加

### 主なパス変更

| パス | 内容 |
|------|------|
| `docs/backlog.md` | 残タスク正本（新設） |
| `docs/phase1-multiplayer.md` | スライス状態 |
| `AGENTS.md` | Related に backlog |

---

## 2026-07-12 — Phase 1 P1-5（ホスト移譲・空ルーム削除）

### 背景・目的

- ホスト切断後の 60s 猶予 → 最長参加者へ移譲、および空 / idle ルームの DO storage 削除（`docs/phase1-multiplayer.md` §7.5–7.6）。

### 実施内容

1. **roomLogic** — `disconnectDeadlines`、`markPlayerDisconnected` / `applyDueHostTransfer` / `pickNextHost`、`shouldPurgeRoom` / `nextAlarmAt` / `idleTtlMs`（open 10m・playing 30m・closed 即時）。
2. **GameRoom** — `webSocketClose` で host に 60s deadline + alarm。`alarm()` で移譲（`HOST_TRANSFERRED` イベント）または `storage.deleteAll()`。resume 時に deadline 解除。init / WS upgrade でも idle alarm を設定。
3. 単体テスト 13 件追加（lifecycle）。

### 主なパス変更

| パス | 内容 |
|------|------|
| `worker/roomLogic.ts` | ライフサイクル純粋関数 + RoomState.disconnectDeadlines |
| `worker/GameRoom.ts` | alarm / purge / host grace |
| `worker/roomLogic.test.ts` | host 移譲・idle TTL テスト |
| `docs/backlog.md` / `phase1-multiplayer.md` | P1-5 → done |

### 明示的にやっていないこと

- UX-2（切断中ホストの「移譲まであと N 秒」表示）— idea のまま
- エラーコード別 UI（P1-6）
- ゲーム中の長時間切断キック（UX-3）
- 本番 deploy

### 確認結果

- `npm test` 83 件成功
- `npm run build` 成功

### 次に考えられる作業

1. **P1-6** — エラー UI・docs / テスト締め
2. UX-2 カウントダウン表示（任意）

---

## 2026-07-12 — Phase 1 P1-6（エラー UI・テスト・docs 仕上げ）

### 背景・目的

- Phase 1 本線の締め。サーバ error code をプレイヤー向け日本語で表示し、test/build 緑と docs を揃える。

### 実施内容

1. **`src/online/errorMessages.ts`** — §11 の主要 code → 日本語。`ILLEGAL_ACTION` はサーバ英語 detail を手番/終了等に refine。`room_closed` / HTTP body も同系。
2. **`onlineGame` store** — `lastErrorCode` + `setError` / `clearError`。error / room_closed / 切断 / 作成失敗をマッパ経由に。soft エラー（`REVISION_MISMATCH` / `ILLEGAL_ACTION`）はイベントログにも残す。
3. **HomeView** — 参加セクションでも `lastError` を表示。
4. **テスト** — `tests/online/errorMessages.test.ts`（10 件）。
5. **docs** — backlog / phase1 §11・スライス / work-log。UX-1 を done に。

### 主なパス変更

| パス | 内容 |
|------|------|
| `src/online/errorMessages.ts` | code→日本語（新設） |
| `src/stores/onlineGame.ts` | lastErrorCode / setError |
| `src/views/HomeView.vue` | join 時エラー表示 |
| `tests/online/errorMessages.test.ts` | 単体テスト |
| `docs/backlog.md` / `phase1-multiplayer.md` | P1-6 done |

### 明示的にやっていないこと

- Playwright E2E（TEST-1）
- UX-2 ホスト移譲カウントダウン
- サーバ側 message の日本語化（ワイヤは code 正本のまま）
- 本番 deploy（HOLD-5）

### 確認結果

- `npm test` 93 件成功
- `npm run build` 成功

### 次に考えられる作業

1. HOLD-1（開始同期）が必要なら設計から
2. UX-2 カウントダウン（任意）

---

## 2026-07-12 — HOLD-1〜4 解消（HOLD-5 は確認待ち）

### 背景・目的

- backlog の HOLD-1〜5 を片付ける。HOLD-5（本番 deploy）は phase1 非交渉どおりユーザー確認が必要。

### 実施内容

1. **HOLD-1 開始同期** — host `start` は全員 `ready` 必須。`canStart` / `PLAYERS_NOT_READY`。ロビー UI に準備人数表示。
2. **HOLD-2 結果 ACK** — `dismiss_result` + `resultAcks`。接続中全員が閉じるまでサーバが `pendingResult` を保持。view は個人ごとに ACK 済みなら隠す。次 `PLACE_BID` では消さない。切断席は待たない。
3. **HOLD-3 rematch** — game_over 後 `rematch` で同席のままロビー復帰（ready クリア）。Result「もう一度遊ぶ」から送信。Game/Result は `status===open` でロビーへ遷移。
4. **HOLD-4 wrangler ハング** — ローカル workerd 既知問題として README に復旧手順を記載。クライアント 8s タイムアウトは既存。深掘りは打ち切り。
5. テスト追加（roomLogic ready / dismiss / rematch）・errorMessages に `PLAYERS_NOT_READY`。

### 主なパス変更

| パス | 内容 |
|------|------|
| `worker/types.ts` / `roomLogic.ts` / `GameRoom.ts` | ready 開始・dismiss・rematch |
| `src/online/protocol.ts` / `errorMessages.ts` | ワイヤ型・日本語 code |
| `src/stores/onlineGame.ts` | dismiss 送信・requestRematch |
| `src/views/LobbyView.vue` / `ResultView.vue` / `GameView.vue` | UI 連動 |
| `worker/roomLogic.test.ts` | HOLD 系単体 |
| `docs/*` / `README.md` | 仕様・backlog・復旧手順 |

### 明示的にやっていないこと

- **HOLD-5 本番 `wrangler deploy`**（要ユーザー確認・Cloudflare 認証）
- Playwright E2E / UX-2 カウントダウン
- workerd ハングの上流修正（ローカル再起動で十分と判断）

### 確認結果

- `npm test` 98 件成功
- `npm run build` 成功

### 次に考えられる作業

1. ユーザー確認後に HOLD-5（`npm run deploy`）
2. UX-2 / TEST-1 など idea 枠

---

## 2026-07-12 — backlog: ヘルプ差し込み・チャット未実装を明示

- **UX-5** ヘルプ機能を `todo`（差し込み）で追加
- **UX-6** チャットは UI シェルのみ・未実装を `idea` で明記
- 直近着手順にヘルプを上位

---

## 2026-07-12 — 本番サーフェス整理（A: オンラインのみ）

### 背景・目的

- 本番リリース想定で mock / ローカル対戦 / 開発用コピーがユーザーに出ないようにする（方針 A + ローカルは本番非掲載）。

### 実施内容

1. `src/config/runtime.ts` — `allowLocalPlay` / `allowUiMock` = `import.meta.env.DEV`
2. Home: ローカル対戦セクション・開発用 mock 導線を DEV のみ
3. Game / Result / Lobby: 本番で offline local・`?mock=1` はホームへリダイレクト
4. Router: 本番で `mock` クエリを strip；`/game-mock` は home
5. MockBadge は DEV のみ表示；結果計算の docs パス文言を製品コピーに；MVP 外 → 準備中

### 明示的にやっていないこと

- localGame コードの prod バンドル完全除外（動的 import 化は未）
- HOLD-5 本番 deploy

### 確認結果

- `npm run build` / `npm test` 成功

---

## 2026-07-12 — ドーパミン系マイクロ演出（bid / 結果 / 手番）

### 背景・目的

- 既存のコヨーテ・カットイン／カード公開に加え、宣言更新・結果確定・手番到来など「報酬感」のある瞬間に CSS 中心の演出を足す。

### 実施内容

1. **中央宣言** — 数値ポップ／グロー／`+N` 浮上（`CurrentBidDisplay`）
2. **操作** — ステッパー tick、宣言・コヨーテボタンの press フラッシュ（`BidControls`）
3. **席** — 宣言チップ pop-in（PC / モバイル）
4. **手番** — 「あなたの手番」バーの turn-arrive パルス
5. **結果** — 合計カウントアップ → スラム、紙吹雪（`FxConfetti`）、ライフ −1 の heart crack、計算完了バッジ
6. **a11y** — `prefers-reduced-motion: reduce` で主要アニメ無効

### 主なパス変更

| パス | 内容 |
|------|------|
| `src/components/game/CurrentBidDisplay.vue` | 宣言数字 FX |
| `src/components/common/FxConfetti.vue` | CSS 紙吹雪 |
| `src/components/game/BidControls.vue` | ステッパー / ボタン FX |
| `src/components/game/PlayerSeat.vue` / `MobilePlayerCarousel.vue` | bid-chip pop |
| `src/views/ResultView.vue` / `GameView.vue` | 結果・手番演出接続 |
| `src/styles/main.css` | keyframes / reduced-motion |
| `docs/ui-mock.md` / `docs/backlog.md` | メモ |

### 明示的にやっていないこと

- 効果音 / 触覚（Web Audio・vibration）
- canvas パーティクルや外部ライブラリ
- カードめくり一枚ごとのキラキラ強化

### 確認結果

- `npm run build` 成功

### 次に考えられる作業

1. 任意: 効果音（宣言 / コヨーテ / 勝敗）トグル
2. カード公開時の special 札ハイライト強化

---

## 2026-07-12 — UX-5 ヘルプ機能

### 背景・目的

- ルール・特殊札・操作をアプリ内で見られるようにする（リリース前の導線）。正本は `docs/game-rules.md` / `card-design.md`。

### 実施内容

1. `src/data/helpContent.ts` — タブ別コピー（遊び方 / 特殊札 / 合計計算 / 操作）
2. `src/components/common/HelpModal.vue` — モーダル（タブ・Esc / 外側タップで閉じる）
3. 導線: Home「遊び方・ルール」、Lobby / Game ヘッダ `?`
4. GameHeader: 未使用の設定ボタンをヘルプ・チャット emit に整理
5. backlog UX-5 → done、`ui-mock.md` 更新

### 主なパス変更

| パス | 内容 |
|------|------|
| `src/data/helpContent.ts` | ヘルプ本文 |
| `src/components/common/HelpModal.vue` | モーダル UI |
| `src/components/game/GameHeader.vue` | `help` / `chat` emit |
| `src/views/HomeView.vue` 他 | オープン導線 |
| `docs/backlog.md` | UX-5 done |

### 明示的にやっていないこと

- 専用ルート `/help`、Result 画面からの導線
- ドキュメント全文の自動同期（UI は要約）
- 初回訪問時の自動表示

### 確認結果

- `npm test` 98 件成功
- `npm run build` 成功（HelpModal はチャンク分割）

### 次に考えられる作業

1. HOLD-5 本番 deploy（ユーザー確認後）
2. 結果画面からのヘルプ（計算タブ直開き）など任意 UX

---

## 2026-07-12 — ロビー切断が「切断席」として残る不具合

### 背景・目的
- ロビー退出後も `ddd / 切断 / 待機中` の席が残る報告
- `leave` 送信直後に socket close すると、サーバが close を先に処理して markDisconnected していた

### 実施内容
1. `webSocketClose`: `status === 'open'` のときは **席削除**（`removePlayerFromRoom`）に統一
2. 対戦中のみ従来どおり切断席を保持（resume 用）

### 主なパス変更
| パス | 内容 |
|------|------|
| `worker/GameRoom.ts` | ロビー close → 席削除 |

### 明示的にやっていないこと
- クライアント側の leave 待ち ACK

### 確認結果
- 単体テストは既存の remove 系でカバー

---

## 2026-07-12 — 表示名入力・ロビー退出・リアクション課題

### 背景・目的
- 参加時に表示名が分かりにくかった / ロビー退出が「切断」席として残る
- チャット・リアクションは課題として積み、メンション・未読は不要

### 実施内容
1. ホーム: 作成/参加を1パネルにまとめ、**共通の表示名フィールド**を上部に配置
2. ロビー: 表示名編集 +「名前を反映」（既存 join 再送でリネーム）
3. 意図的退出: Client `leave` → ロビーは席削除・ホスト即移譲、対戦中は従来どおり切断扱い
4. backlog **UX-7** リアクション idea（メンション/未読は対象外）

### 主なパス変更
| パス | 内容 |
|------|------|
| `worker/roomLogic.ts` / `GameRoom.ts` | `removePlayerFromRoom` / `handleLeave` |
| `src/stores/onlineGame.ts` | `leave` で leave 送信、`updateDisplayName` |
| `src/views/HomeView.vue` / `LobbyView.vue` | 表示名 UI |
| `docs/backlog.md` | UX-7 idea / UX-8・9 done |

### 明示的にやっていないこと
- ゲーム中の席削除（中断キックは UX-3）
- チャット・リアクション本体（UX-7）
- メンション / 未読

### 確認結果
- `npm test` 100 件成功
- `npm run build` 成功

### 次に考えられる作業
1. UX-7 リアクション（着手時）
2. HOLD-5 本番 deploy

---

## 2026-07-12 — UX-6 ルーム内チャット

### 背景・目的
- バックログ UX-6。UI シェルのみだったチャットをオンラインルームで使えるようにする

### 実施内容
1. プロトコル: Client `chat` / Server `chat` + `chat_history`（game revision 非連動）
2. DO: `chatLog` リングバッファ（50）・本文 sanitize（120 字）・クールダウン 800ms
3. フロント: `onlineGame.chatMessages` / `sendChat`、共通 `ChatPanel.vue`
4. UI: ロビー（オンライン時）、ゲーム右レール（ログ|チャット）、モバイル下部タブ
5. エラー: `RATE_LIMITED` / `CHAT_REJECTED` の日本語メッセージ

### 主なパス変更
| パス | 内容 |
|------|------|
| `worker/types.ts` / `roomLogic.ts` / `GameRoom.ts` | ワイヤ型・append・handler |
| `src/online/protocol.ts` / `errorMessages.ts` | クライアント同期 |
| `src/stores/onlineGame.ts` | chat 状態 |
| `src/components/game/ChatPanel.vue` | UI |
| `src/views/GameView.vue` / `LobbyView.vue` | 配線 |
| `docs/backlog.md` 他 | UX-6 done |

### 明示的にやっていないこと
- ローカル対戦ボット向けチャット
- 既読・メンション・絵文字リアクション
- モデレーション / NG ワードリスト
- チャットの E2E（手動 2 タブ想定）

### 確認結果
- `npm test` 99 件成功
- `npm run build` 成功（ChatPanel チャンク分割）

### 次に考えられる作業
1. HOLD-5 本番 deploy（ユーザー確認後）
2. 未読バッジ、ホスト移譲カウントダウン（UX-2）

---

## 2026-07-12 — wrangler dev ハング修正（IPv4/IPv6）

### 背景・目的
- `npm run worker:dev` が Ready 後も HTTP 無応答（8787 LISTEN のみ）になりオンラインが使えない

### 実施内容
1. 再現: workerd が CPU 100%、`Recv-Q` 滞留、health タイムアウト
2. 原因: Node 内部 loopback が `[::1]` のみ、workerd が `localhost`→`127.0.0.1` へ Connection refused を無 backoff 連打（[workers-sdk#12910](https://github.com/cloudflare/workers-sdk/issues/12910)）
3. `worker:dev` に `NODE_OPTIONS=--dns-result-order=ipv4first` を付与
4. README / backlog HOLD-4 を原因・対策付きで更新

### 主なパス変更
| パス | 内容 |
|------|------|
| `package.json` | `worker:dev` に ipv4first |
| `README.md` | ハング原因と対策 |
| `docs/backlog.md` | HOLD-4 説明更新 |

### 明示的にやっていないこと
- wrangler 4 へのメジャー更新
- 上流 wrangler 本体のパッチ

### 確認結果
- `curl http://127.0.0.1:8787/api/health` → `{"ok":true,...}`
- `POST /api/rooms` → roomCode 返却
- Vite proxy (`:5173/api/health`) も成功
- workerd CPU ~0%（修正前 100%）
- Node loopback が `127.0.0.1` に bind

### 次に考えられる作業
1. 必要なら wrangler 4 へ更新（同様の workaround が残る可能性あり）
2. HOLD-5 本番 deploy

---

## 2026-07-12 — UX-7 スタンプリアクション

### 背景・目的
- ルーム内でスタンプ的なリアクションを送りたい（UX-7）
- 方針: 固定パレット + 画面浮遊 + チャット履歴に残す

### 実施内容
1. プロトコル: Client `reaction` / `ChatMessage.kind: 'stamp'` + `stampId`（allowlist 10 種）
2. DO: `appendStampReaction` — チャットと同一 800ms クールダウン、revision 非連動
3. フロント: `sendReaction` / `floatingReactions`、`ChatPanel` スタンプパレット、`ReactionOverlay`
4. ロビー・ゲーム双方に配線。履歴再送時は浮遊しない（live `chat` のみ）
5. backlog UX-7 done / phase1 プロトコル追記

### 主なパス変更
| パス | 内容 |
|------|------|
| `worker/types.ts` / `roomLogic.ts` / `GameRoom.ts` | STAMP_CATALOG・reaction handler |
| `src/online/stamps.ts` / `protocol.ts` | クライアント同期 |
| `src/stores/onlineGame.ts` | floating queue + sendReaction |
| `src/components/game/ChatPanel.vue` | パレット UI・大きなスタンプ表示 |
| `src/components/game/ReactionOverlay.vue` | 浮遊アニメ |
| `src/views/GameView.vue` / `LobbyView.vue` | 配線 |
| `docs/backlog.md` / `phase1-multiplayer.md` | UX-7 done |

### 明示的にやっていないこと
- 自由入力絵文字 / カスタムスタンプ画像
- メッセージ単位の Discord 風リアクション
- ローカル対戦向けスタンプ
- サウンド / ハプティクス

### 確認結果
- `npm test` 101 件成功
- `npm run build` 成功

### 次に考えられる作業
1. HOLD-5 本番 deploy（ユーザー確認後）
2. UX-2 ホスト移譲カウントダウン 等

---

## 2026-07-12 — モバイル向けスタンプ導線（チャット不要）

### 背景・目的
- スマホではチャット画面が使いづらいため、チャットを開かずにスタンプを送り浮遊表示したい

### 実施内容
1. `StampPickerSheet`（ボトムシート）を追加
2. ゲーム: 下部ナビ「スタンプ」＋ヘッダ 😀 からシートを開く
3. ロビー: スマホ幅のみクイック送信ボタン
4. 浮遊アニメをやや大きく・長めに調整

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/components/game/StampPickerSheet.vue` | 新規 |
| `src/components/game/GameHeader.vue` | stamp イベント |
| `src/components/game/ReactionOverlay.vue` | 見えやすさ |
| `src/views/GameView.vue` / `LobbyView.vue` | 配線 |

### 明示的にやっていないこと
- チャット全文のフローティング化
- デスクトップ専用 FAB

### 確認結果
- `npm run build` 成功

### 次に考えられる作業
1. チャット履歴のモバイル見やすさ改善（任意）

---

## 2026-07-12 — 宣言表示・チャット入力のコンパクト化

### 背景・目的
- チャット入力が大きすぎる / 現在の宣言もそこまで大きくなくてよい

### 実施内容
1. `ChatPanel` compact: 入力・ヘッダ・行間を縮小（プレースホルダ「メッセージ…」）
2. `CurrentBidDisplay`: compact / 通常とも数字サイズを一段下げ
3. モバイル宣言パネルを `max-w-[12rem]` 程度に
4. `BidControls` モバイルの余白・ボタン高さを詰める

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/components/game/ChatPanel.vue` | compact UI |
| `src/components/game/CurrentBidDisplay.vue` | 数字縮小 |
| `src/components/game/BidControls.vue` | モバイル密度 |
| `src/views/GameView.vue` / `LobbyView.vue` | compact 指定 |

### 確認結果
- `npm run build` 成功

---

## 2026-07-12 — モバイルチャットをボトムシート化

### 背景・目的
- 全画面モーダルではなく、現在の宣言の余白を活かして下からスライド表示したい

### 実施内容
1. チャット／ログを `translate-y` ボトムシートに変更（高さ ~58% / max 24rem）
2. 宣言数字は上部に残し、シート表示中は少し縮小
3. 薄い scrim タップで閉じる。宣言操作はシート中非表示
4. `ChatPanel` に `embedded` / `hideHeader`

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/views/GameView.vue` | シート UI |
| `src/components/game/ChatPanel.vue` | embedded モード |

### 確認結果
- `npm run build` 成功

---

## 2026-07-12 — テキストチャットも浮遊表示

### 背景・目的
- チャット着信時もスタンプ同様に画面上へふわっと出したい

### 実施内容
1. live `chat` は stamp / text とも `floatingReactions` に積む（history は対象外）
2. `ReactionOverlay`: stamp=大絵文字、text=吹き出し+名前

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/stores/onlineGame.ts` | FloatingReaction kind |
| `src/components/game/ReactionOverlay.vue` | テキスト吹き出し |

### 確認結果
- ビルド確認

---

## 2026-07-12 — 再接続メッセージが消えない不具合修正

### 背景・目的
- ゲーム画面で「〇〇 が再接続しました」がヘッダ下ステータスに残り続ける

### 実施内容
1. `onlineGame.lastEvent` を約 3.2 秒で自動クリア（`setLastEvent`）
2. イベントログ: サーバ全文（`Name が …`）を name/message に分割し「ルームが太郎 が…」表記を解消
3. leave 時も `lastEvent` をクリア

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/stores/onlineGame.ts` | setLastEvent TTL / pushLog 分割 |

### 確認結果
- `npm run build` 成功

### 明示的にやっていないこと
- 宣言イベントのトースト化（ゲーム中はステータスバー短表示のみ）

---

## 2026-07-12 — ロビー／結果ヘッダー上ずれ修正

### 背景・目的
- ルーム待機画面でヘッダーが上に寄って見える

### 実施内容
1. `.safe-top` が `py-3` の `padding-top` を上書きしていたため、外側に safe-top・内側に py-3 の二重構造に変更（GameView と同じ）
2. ResultView も同様に修正

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/views/LobbyView.vue` | ヘッダー構造 |
| `src/views/ResultView.vue` | 同上 |

---

## 2026-07-12 — ロビー sticky ヘッダーがコンテンツ下に潜る修正

### 背景・目的
- スクロール時に待機画面ヘッダーが本体の下に描画される

### 実施内容
1. `.desert-bg > * { z-index: 1 }` が Tailwind の z-20 より特異性が高く、sticky と本文が同階層になって後続が勝っていた
2. 装飾を `z-index: -1` + `isolation: isolate` に変更し、子の z-index 強制を削除
3. ロビーヘッダー `z-30`、本文の不要な `z-10` を削除

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/styles/main.css` | desert-bg スタッキング |
| `src/views/LobbyView.vue` | z-index 整理 |

---

## 2026-07-12 — 本番デプロイ手順ドキュメント

### 背景・目的
- リリース前に「Worker と Pages のどちらに何を載せるか」と手順を文書化する

### 実施内容
1. `docs/deploy.md` を追加（Worker = API/DO、Pages = SPA）
2. 本番 URL を **`https://wildcount.rysh.dev`** に決定し、同一オリジン（Pages + Worker `/api/*`）を本線に記載
3. README / backlog（HOLD-5）からリンク

### 主なパス変更
| パス | 内容 |
|------|------|
| `docs/deploy.md` | デプロイ手順・本番 URL |
| `README.md` / `docs/backlog.md` | 参照更新 |

### 明示的にやっていないこと
- 実際の `wrangler deploy` / Pages 公開 / DNS 設定（HOLD-5・要確認）

---

## 2026-07-12 — ロビー切断・lint/typecheck 品質ゲート

### 背景・目的
- レビュー指摘: ロビーでの予期しない切断が即席削除になり、resumeToken / ready / ホスト 60s 猶予と矛盾
- `npm run lint` が flat config 不在で失敗、`tsc -b` も型エラー 11 件のままビルド成功していた

### 実施内容
1. **GameRoom `webSocketClose`**: ロビー含む全 status で `markPlayerDisconnected`（席・token 維持）。意図的退出は従来どおり `leave` → `removePlayerFromRoom`（attachment クリアで close が no-op）
2. **ESLint 9 flat config**（`eslint.config.js`）+ `globals` 依存追加。`npm run lint` 復旧
3. **typecheck**: `tsconfig.worker.json` で Worker を分離、`package.json` に `typecheck` スクリプト。型エラー修正（localGame `GameAction`、ResponseInit.webSocket、chat id: string、未使用 import）
4. **onlineGame**: 接続切替時に旧 `connectAndJoin` Promise がハングしないよう `activeConnectFail` で supersede。ストア単体テスト 6 件追加
5. phase1 仕様 §7.5 を leave vs unexpected close に合わせて明文化

### 主なパス変更
| パス | 内容 |
|------|------|
| `worker/GameRoom.ts` | ロビー close → markDisconnected |
| `worker/env.d.ts` / `roomLogic.ts` | CF ResponseInit.webSocket、chat id 型 |
| `src/stores/localGame.ts` / `onlineGame.ts` | 型修正・接続 supersede |
| `eslint.config.js` / `tsconfig.worker.json` / `package.json` | lint + typecheck ゲート |
| `tests/stores/onlineGame.test.ts` | 再接続・leave・socketGen 等 |
| `docs/phase1-multiplayer.md` | §7.5 更新 |

### 明示的にやっていないこと
- CI ワークフロー YAML の追加（リポジトリに `.github` なし）
- ロビー切断席の自動キック（idle TTL に依存）
- onlineGame の完全な統合 E2E

### 確認結果
- `npm run lint` 成功
- `npm run typecheck` 成功
- `npm test` 16 ファイル・108 テスト成功
- `npm run build` 成功

### 次に考えられる作業
1. CI（GitHub Actions 等）で `lint` / `typecheck` / `test` を必須化
2. ロビー切断席のホスト向け UI（再接続待ちの明示）
3. HOLD-5 本番 deploy

---

## 2026-07-12 — MAX→0 表示の可読性改善

### 背景・目的
- 手札タイル / 結果公開で `MAX→0` が幅不足で潰れて見づらかった（`0 (mix)` → `0*` と同種）。

### 実施内容
1. `cardLabel(max_to_zero)` を `M→0` に短縮（計算過程タイトルの「MAX→0 適用」はそのまま）
2. 結果 `RevealCardTile` は 2 行スタック（`MAX` + `→0`）に変更
3. 手札 `BidCard` は 3 文字超ラベルに `card-tile--dense`（やや小さい字）
4. ヘルプ特殊札の face を `M→0`、正式名は「最大値0化（MAX→0）」

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/domain/game/deck.ts` | cardLabel → `M→0` |
| `src/components/game/RevealCardTile.vue` | 2 行レイアウト |
| `src/components/game/BidCard.vue` | dense クラス |
| `src/styles/main.css` | stack / dense スタイル |
| `src/data/helpContent.ts` | face / name 表記 |

### 明示的にやっていないこと
- 手札タイルに特殊札カラー（amber 等）を付けること
- 計算ステップ文言の変更

### 確認結果
- `npm test` 16 ファイル・108 テスト成功

### 次に考えられる作業
1. 特殊札（×2 / M→0）の手札面にも結果と同系の色分け
2. モバイルでの実機確認

---

## 2026-07-12 — 席ステータスをカード下へ

### 背景・目的
- 手番 / 済 / 待機などがアバター直下にあり、カードとの対応が分かりにくかった。

### 実施内容
1. **PC `PlayerSeat`**: ステータスチップを手札カードの下へ移動（ライフはアバター下のまま）
2. **モバイル `MobilePlayerCarousel`**: 同様にカード下へ。待機・あなた・脱落も表示
3. 表記を短く統一: `手番` / `済` / `待機` / `あなた` / `脱落`
4. 並び: アバター → ライフ → 手札 → ステータス → 宣言数値

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/components/game/PlayerSeat.vue` | ステータスをカード下へ |
| `src/components/game/MobilePlayerCarousel.vue` | 同上 + 待機等 |
| `docs/ui-mock.md` | 席 UI メモ更新 |

### 明示的にやっていないこと
- ステータス用共通コンポーネント抽出
- 宣言済と bid チップの統合

### 確認結果
- レイアウト変更のみ（テスト対象のロジック変更なし）

### 次に考えられる作業
1. 特殊札の手札面カラー
2. 席縦スペースが足りる場合の実機確認

---

## 2026-07-12 — イベントログにラウンド区切り

### 背景・目的
- コヨーテ後に次ラウンドへ進んでもログが連続して見え、区切りが分かりにくかった。

### 実施内容
1. `EventLogItem.kind`: `entry` | `separator`
2. `EventLog.vue`: 区切りは横線＋「第Nラウンド開始」チップ
3. **ローカル**: 開始時・チャレンジ後（続行なら次ラウンド、終了なら「ゲーム終了」）
4. **オンライン**: Worker が `ROUND_START` / `GAME_ENDED` を broadcast。クライアントは separator として記録
5. mock ログにも第3ラウンド区切りをサンプル追加

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/types/game.ts` | `kind` 追加 |
| `src/components/game/EventLog.vue` | separator UI |
| `src/stores/localGame.ts` | `pushSeparator` |
| `src/stores/onlineGame.ts` | ROUND_START 処理 |
| `worker/GameRoom.ts` | 開始・チャレンジ後イベント |
| `tests/stores/localGame.test.ts` | 区切りの検証 |

### 明示的にやっていないこと
- ログ全文ビュー（「ログをすべて表示」は未実装のまま）
- チャレンジ結果詳細のサーバー側ログ行（現状はコヨーテ＋区切り）

### 確認結果
- `npm test` 16 ファイル・109 テスト成功

### 次に考えられる作業
1. オンライン側に合計・敗者ログ行を足す（ローカルと揃える）
2. ログの古いエントリ折りたたみ

---

## 2026-07-12 — 結果画面から「トップへ」を削除

### 背景・目的
- 結果画面の「トップへ」は「次のラウンドへ」「もう一度遊ぶ」と誤タップしやすい。

### 実施内容
1. `ResultView` の「トップへ」ボタンと `goHome` を削除
2. 終了時は「もう一度遊ぶ」のみ、続行時は「次のラウンドへ」のみ
3. 勝者バナー文言を更新。`docs/ui-mock.md` も追随

### 明示的にやっていないこと
- ロビー／ヘッダ経由の退出導線の変更（ロゴ等は従来どおり）

### 確認結果
- UI のみの変更

---

## 2026-07-12 — 結果画面のスクロールバー非表示

### 背景・目的
- PC の結果画面で本文エリアにスクロールバーが出て見た目が邪魔だった。

### 実施内容
1. `.scrollbar-none` を追加し結果のスクロール領域に適用（スクロール自体は維持）
2. 余白を少し詰め、`safe-bottom` の二重付与を解消

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/styles/main.css` | `.scrollbar-none` |
| `src/views/ResultView.vue` | 適用 + 余白調整 |

### 確認結果
- UI のみ

---

## 2026-07-12 — 途中抜け（方針A）+ 結果画面ゲート

### 背景・目的
- 対戦中の切断/退出で手番が止まり、ゲームが成立しなくなる問題
- 結果画面を早く閉じた人が次ラウンドを進められてしまう問題

### 実施内容
1. **domain** `forceEliminatePlayer` — 即脱落・手番繰り上げ・生存1人で game_over。当ラウンド手札は残す
2. **domain** チャレンジ後は `round_end` で停止（自動 START_ROUND 廃止）。START_ROUND は結果確認後
3. **Worker** 切断 60s で自動脱落 + host 移譲。意図的 leave は即脱落
4. **Worker** 全員 `dismiss_result` 後に `START_ROUND`。pending / round_end 中は bid 拒否
5. **local** `clearPendingResult` で START_ROUND + ログ区切り
6. **UI** 席「切断」チップ、結果待ちバナー、エラー文言

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/domain/game/engine.ts` | forceEliminate / round_end |
| `worker/roomLogic.ts` | applyDueDisconnectPolicies |
| `worker/GameRoom.ts` | leave forfeit / dismiss → START_ROUND |
| `src/stores/localGame.ts` | 結果後に次ラウンド |
| `src/views/GameView.vue` | 待ちバナー |
| `docs/phase1-multiplayer.md` | §7.5 / 7.5.1 |

### 明示的にやっていないこと
- ホストによる手動キック UI
- 切断カウントダウン秒数のリアルタイム表示

### 確認結果
- `npm test` 16 ファイル・113 テスト成功

---

## 2026-07-12 — ゲーム画面「退出」ボタン接続

### 背景・目的
- ゲーム中に終了してホームへ戻る導線が欲しい
- ヘッダに退出アイコンはあったが未接続だった

### 実施内容
1. **GameHeader** PC/モバイルとも「退出」ボタンを配置し `leave` を emit
2. **GameView** 確認モーダル（オンラインは即脱落の説明）→ 確定で leave / local `resetSession` → ホーム
3. 同期待ち画面の退出も同じ確認フローに統一
4. **BidCard** テンプレート内コメントの引用符が Vue ビルドを壊していたため修正

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/components/game/GameHeader.vue` | leave emit・退出ラベル |
| `src/views/GameView.vue` | 確認モーダル・終了処理 |
| `src/components/game/BidCard.vue` | ビルドエラー修正 |

### 明示的にやっていないこと
- ホストによるルーム全体の強制終了
- 結果画面への「トップへ」（誤タップ回避の既存方針のまま）
- ヘルプ本文への退出説明追記

### 確認結果
- `npm run build` 成功

### 次に考えられる作業
1. ヘルプ「操作」タブに退出・脱落の説明を足す
2. 切断カウントダウン秒数表示（UX-2）

---

## 2026-07-12 — ホストによるルーム強制解散

### 背景・目的
- 個人退出だけでなく、ホストがルーム全体を終了できる必要がある

### 実施内容
1. **プロトコル** Client `end_room`（host only）
2. **Worker** 認証後に event + `room_closed` を全員へ送信し storage 削除
3. **onlineGame** `endRoom()` / `room_closed` 時のセッション全クリア（再接続なし）
4. **UI** ゲーム退出モーダルにホスト向け「ルームを解散」；ロビーにも「ルームを解散」
5. 結果画面でも `ROOM_CLOSED` を監視してホームへ

### 主なパス変更
| パス | 内容 |
|------|------|
| `worker/types.ts` / `roomLogic.ts` / `GameRoom.ts` | end_room |
| `src/online/protocol.ts` / `errorMessages.ts` | 型・解散文言 |
| `src/stores/onlineGame.ts` | endRoom / room_closed 処理 |
| `src/views/GameView.vue` / `LobbyView.vue` / `ResultView.vue` | UI |
| `docs/phase1-multiplayer.md` | プロトコル追記 |
| `tests/**` | parse / endRoom / 文言 |

### 明示的にやっていないこと
- ホスト以外によるキック（個別）
- 解散理由の自由入力
- ヘルプ本文への追記

### 確認結果
- `npm test` 16 ファイル・116 テスト成功
- `npm run build` 成功

### 次に考えられる作業
1. ヘルプに退出・解散の説明
2. 切断カウントダウン表示（UX-2）

---

## 2026-07-12 — DO teardown 整理（end_room / idle purge）

### 背景・目的
- ルーム解散を足したとき Durable Object の破棄パスが二重・不完全だった
- `webSocketClose` が purge 後に storage を書き戻すレース、alarm 残留の可能性

### 実施内容
1. `teardownRoom` に共通化（`end_room` / idle `purgeRoom`）
2. close 前に attachment クリア → close ハンドラが再 save しない
3. `deleteAlarm()` のあと `deleteAll()`（compat 2024-10-01 では deleteAll だけでは alarm が残る）
4. phase1 §7.6 に DO ライフサイクル（idFromName 再利用）を明記

### 主なパス変更
| パス | 内容 |
|------|------|
| `worker/GameRoom.ts` | `teardownRoom` |
| `docs/phase1-multiplayer.md` | §7.6 拡充 |

### 明示的にやっていないこと
- `compatibility_date` の 2026-02-24 以降への引き上げ
- ルームコード再利用の明示的ブラックリスト
- 本番での DO 課金モニタ

### 確認結果
- `npm test` 16 ファイル・116 テスト成功
- `npm run build` 成功

### 次に考えられる作業
1. compat date 更新で deleteAll が alarm も消す前提に寄せる（要確認）
2. ヘルプに退出・解散の説明

---

## 2026-07-12 — 切断・退出による終了 UI（結果画面誘導をやめる）

### 背景・目的
- 切断タイムアウト／意図的退出で sole survivor になると `isGameOver` になり、「結果画面で勝者を確認」と出るが、コヨーテ結果は無い

### 実施内容
1. チャレンジ無しの game_over は **退出終了パネル**（勝者・説明・もう一度遊ぶ／退出）
2. イベントログも「退出・切断」と分かる文言に
3. モバイルにも同パネルを追加

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/views/GameView.vue` | forfeit end UI |
| `worker/GameRoom.ts` | GAME_ENDED 文言 |

---

## 2026-07-12 — Connected to room 診断イベントを非表示

### 背景・目的
- WS 接続時の英語メッセージ `Connected to room …. Send join to enter.` がイベントログ／ステータスに出ていた

### 実施内容
1. Worker: upgrade 時の `CONNECTED` イベント送信を削除（クライアントは open 後に join するだけ）
2. クライアント: `CONNECTED` / 空メッセージの event は lastEvent・ログに載せない

### 主なパス変更
| パス | 内容 |
|------|------|
| `worker/GameRoom.ts` | welcome event 削除 |
| `src/stores/onlineGame.ts` | event フィルタ |

---

## 2026-07-12 — ルーム解散後のゲスト再接続 / worker メッセージ修正

### 背景・目的
- ホスト解散後もゲストが再接続できそうに見え、押すと `npm run worker:dev` 系の文言が出る

### 実施内容
1. close code 4001/4002（purge / host end）を `room_closed` 相当として処理（メッセージ欠落時も）
2. resume 失敗時はトークン破棄・`ROOM_CLOSED` 文言（dev の worker ヒントは新規作成時のみ）
3. 再接続 UI は `canAttemptResume` のときだけ表示
4. ホームの「前回のルーム」は解散検知で消す

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/stores/onlineGame.ts` | applyRoomClosed / close code / resume 失敗 |
| `src/views/GameView.vue` / `LobbyView.vue` / `HomeView.vue` | 再接続導線 |
| `tests/stores/onlineGame.test.ts` | 解散・close code テスト |

### 確認結果
- `npm test -- tests/stores/onlineGame.test.ts` 12 tests 成功
- 全テスト・build 成功

---

## 2026-07-12 — カード公開 PC 見出しの改行崩れ修正

### 背景・目的
- PC のカード公開で「→ 数字（プレイヤー名）」が改行して見える

### 実施内容
1. 原因: `<p>` 内に `PlayerAvatar`（block の `div`）があり、ブラウザが段落を途中で閉じて後続テキストが別行になる
2. 見出しを `flex` の `div` に変更し、「→ 数字（名）」を `whitespace-nowrap` で一塊に

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/views/GameView.vue` | カード公開サブタイトルのマークアップ |

### 確認結果
- マークアップ修正（見た目はブラウザ幅で確認）

---

## 2026-07-12 — 結果画面を他プレイヤー操作から隔離

### 背景・目的
- 結果表示中に他プレイヤーの dismiss / 切断などで `view` が更新されると、`pendingResult` が毎回再生成され計算演出がやり直されるなど、自分の画面が揺れていた

### 実施内容
1. `onlineGame`: チャレンジ単位で `heldResultView` を固定。同一 round/bid/challenger では再マップしない
2. ロビー/rematch（`status===open`）時のみ hold をクリア。サーバが pending を消しても閲覧中は維持
3. `ResultView` / `GameView`: 演出 watch をチャレンジ identity キーに変更
4. テスト: peer view noise でも `pendingResult` 参照が不変

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/stores/onlineGame.ts` | frozen result hold |
| `src/views/ResultView.vue` | identity watch / isGameOver はスナップ優先 |
| `src/views/GameView.vue` | cut-in identity watch |
| `tests/stores/onlineGame.test.ts` | 安定性テスト |

### 明示的にやっていないこと
- 結果中のチャット/スタンプ表示追加
- サーバ側プロトコル変更（ACK ゲートはそのまま）

### 確認結果
- `npm test -- tests/stores/onlineGame.test.ts` 10 tests 成功
- `npm run build` 成功

### 次に考えられる作業
1. 結果画面に「他○人が確認中」程度の軽い共有ステータス（任意）

---

## 2026-07-12 — モバイル「プレイヤー」タブ削除

### 背景・目的
- スマホ下部ナビの「プレイヤー」は席一覧ではなく、チャット/ログを閉じるだけの擬似タブだった
- 席・札は常時 `MobilePlayerCarousel` に出るため、タブとして不要

### 実施内容
1. 下部ナビを **スタンプ / チャット / ログ** の 3 項目に整理
2. `mobileTab` を `'chat' | 'log' | null` に変更（`null` = プレイ画面）
3. ログ開閉を `toggleMobileLog` に統一。閉じるはシート「閉じる」＋背景タップ

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/views/GameView.vue` | プレイヤータブ削除・状態型整理 |

### 明示的にやっていないこと
- カルーセル自体の変更
- デスクトップ右レールのタブ構成

### 確認結果
- `npm run build` 成功

### 次に考えられる作業
1. 実機・狭い幅でのナビ余白確認

---

## 2026-07-12 — ルーム解散メッセージを画面に出さない

### 背景・目的
- ホスト解散後にホーム等へ遷移したあと「ホストがルームを解散しました」が赤文字で残り、冗長

### 実施内容
1. `applyRoomClosed` / `endRoom` フォールバックで `lastErrorCode = ROOM_CLOSED` は維持し、`lastError` は null（トースト・ホームの sticky 文言を出さない）
2. 関連テストを更新

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/stores/onlineGame.ts` | 解散時 UI メッセージ抑制 |
| `tests/stores/onlineGame.test.ts` | lastError null を期待 |

### 明示的にやっていないこと
- `formatRoomClosedReason` 自体の削除（マッパは残置）
- アイドル purge など他経路の文言整理以外の UI 変更

### 確認結果
- `vitest` onlineGame / errorMessages 23 tests 成功

---

## 2026-07-12 — ロビー山札カスタマイズ（UX-10）

### 背景・目的
- ルーム作成後、ホストが山札の枚数・構成を変えられるようにする（ドメインの `DeckComposition` をオンラインに接続）

### 実施内容
1. `RoomState.deck` + `PlayerView.deck`、WS `set_deck`（host / ロビーのみ）
2. `start` 時に `config.deck: room.deck` を渡して配札
3. ロビー UI `DeckSettingsPanel`（数字・特殊の ±、スタンダード復帰、適用）
4. 10〜120 枚バリデーション、旧 DO スナップショットは standard へ migrate
5. テスト（deck / roomLogic）と docs 更新

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/domain/game/deck.ts` | clone / editor / room validate / summary |
| `worker/types.ts` · `roomLogic.ts` · `GameRoom.ts` | set_deck / deck 同期 / start 適用 |
| `src/online/protocol.ts` · `src/stores/onlineGame.ts` | クライアント wire + `setDeck` |
| `src/components/lobby/DeckSettingsPanel.vue` · `LobbyView.vue` | 山札 UI |
| `docs/phase1-multiplayer.md` · `game-rules.md` · `backlog.md` | 仕様・UX-10 done |

### 明示的にやっていないこと
- 追加プリセット（54 枚 large 等）
- ホーム作成時の事前デッキ選択
- ローカル対戦ロビーからのカスタム山札 UI

### 確認結果
- `npm test` — 124 passed
- `npm run typecheck` / `lint` / `build` — 成功

### 次に考えられる作業
1. large プリセット追加（card-design と整合）
2. ゲーム画面に「この山札 N 枚」チップ表示

---

## 2026-07-12 — 山札サマリー（カスタマイズ前）UI 磨き

### 背景・目的
- カスタマイズ画面を開く前の折りたたみ表示がプレーンだったので、夜砂漠テーマに寄せて見栄えを上げる

### 実施内容
1. カード山のファンプレビュー、総枚数ヒーロー、数字/特殊の内訳バッジ
2. 横スクロールの構成プレビュー（ミニタイル × 枚数）
3. ホスト向け CTA「山札をカスタマイズ」、ゲストは詳細閲覧
4. エディタ側も数字・特殊をミニカード面で表示

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/components/lobby/DeckSettingsPanel.vue` | 折りたたみサマリーのデザイン強化 |

### 確認結果
- lint / typecheck / build 成功

---

## 2026-07-12 — ゲーム中の山札構成確認

### 背景・目的
- プレイ中に「この山札何枚構成だっけ」を確認できるようにする（残り山札・捨て札は対象外。開始時構成の総数）

### 実施内容
1. `DeckInfoModal` … 総枚数 + 数字/特殊内訳 + 構成タイル
2. `GameHeader` に「山」ボタン（desktop / mobile）
3. オンラインは `PlayerView.deck`、ローカルは `state.config.deck`

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/components/game/DeckInfoModal.vue` | 新規 |
| `src/components/game/GameHeader.vue` | deck emit |
| `src/views/GameView.vue` | モーダル接続 |

### 確認結果
- lint / typecheck / test (124) / build 成功

---

## 2026-07-12 — 日本語UI文言のユーザフレンドリ化

### 背景・目的
- PR スコープは広がるが、全体の日本語説明をわかりやすく・ユーザ向けの口調に揃える

### 実施内容
1. **ヘルプ** (`helpContent.ts` / `HelpModal`) — 専門用語を減らし、話し言葉に近い説明へ。タブ「合計計算」→「合計の出し方」
2. **合計計算ステップ** (`calculate.ts` / 結果画面) — 「カード収集」「MAX→0 適用」等を「場のカード」「M→0（最大値をゼロに）」などへ
3. **山札UI** (ロビー・ゲーム中モーダル) — 「構成プレビュー」「山札を適用」等を「入っている札」「この内容で反映」などへ。標準ラベルから内部名 `card-design` を除去
4. **ホーム / ロビー / 結果 / ゲーム** — 作成・参加・復帰・勝敗・退出確認などのコピーを平易に
5. **エラー文言** (`errorMessages.ts` / roomLogic 山札バリデーション) — 技術的な表現を避け、次に何をすべきか分かるように

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/data/helpContent.ts` | ヘルプ本文の全面見直し |
| `src/domain/game/calculate.ts` | 計算過程タイトル・詳細 |
| `src/domain/game/deck.ts` | スタンダード表示名 |
| `src/components/lobby/DeckSettingsPanel.vue` | 山札編集UI文言 |
| `src/components/game/DeckInfoModal.vue` | 対戦中山札説明 |
| `src/views/{Home,Lobby,Game,Result}View.vue` | 画面コピー |
| `src/online/errorMessages.ts` | オンラインエラー |
| `worker/roomLogic.ts` / `GameRoom.ts` | サーバ側日本語メッセージ |

### 明示的にやっていないこと
- 開発者向けドキュメント (`docs/*.md`) の文体統一
- 英語の内部コード・コメントの日本語化
- ボット名・アバター名の変更

### 確認結果
- test 124 件すべて成功
- typecheck / lint 成功

### 次に考えられる作業
1. 実機でヘルプ・結果・山札モーダルを通し読みして違和感チェック
2. 必要ならイベントログ（宣言・コヨーテ）の文面も統一

---

## 2026-07-12 — エクストラルール仕様合意と実装フェーズ分割

### 背景・目的
- 1/2・リバース・ショット・セイム・ドロー1・ダブルを任意ルールとして導入する方針を固める
- 実装を壊しにくい順のスライス（ER-0〜7）に分ける

### 実施内容
1. 合意事項を `docs/extra-rules.md` に正本化
2. `docs/game-rules.md` に概要リンクを追記
3. `docs/backlog.md` に Phase E（ER-0〜7）と推奨着手順を追加

### 確定ルール（要約）
- 宣言付随は **1 つのみ**
- 付随アクションは **1 人 1 ラウンド 1 回**（次ラウンドで復活）
- ドロー1 のみ **ラウンド全体 1 回**・対象は **自分以外**
- 1/2 は **0 方向の整数切り捨て**
- ダブル名称はそのまま（札の ×2 と UI 文脈で区別）

### 主なパス変更
| パス | 内容 |
|------|------|
| `docs/extra-rules.md` | 新設（仕様・状態スケッチ・フェーズ） |
| `docs/game-rules.md` | エクストラ概要表 |
| `docs/backlog.md` | ER-0〜7 |

### 明示的にやっていないこと
- エンジン / UI / Worker の実装（次セッション ER-0 から）

### 確認結果
- ドキュメントのみ（コード変更なし）

### 次に考えられる作業
1. ER-0 設定スケルトン
2. ER-1（1/2）と ER-2（セイム）を並列着手可

---

## 2026-07-12 — エクストラルールにチェンジを追加

### 背景・目的
- 直前宣言者に数字の付け直しを強制する「チェンジ」をエクストラに含める

### 実施内容
1. `docs/extra-rules.md` にチェンジ仕様を追記（7→9→チェンジ → 8 または 10+）
2. 個人アクション枠を「付随 + チェンジ」共有に更新
3. フェーズ **ER-3b** を追加。`game-rules` / `backlog` / 本ログを更新

### 確定ルール（チェンジ要約）
- 単独アクション。個人枠 1 消費
- 同じ数字不可。ひとつ前の宣言より大きい整数（初手のみなら minOpeningBid 以上）
- 強制再宣言は付随・セイム・チャレンジ不可
- 再宣言後の次手番はチェンジ使用者の次
- ダブルはチェンジで消滅

### 明示的にやっていないこと
- エンジン実装

### 次に考えられる作業
1. ER-0 から実装

---

## 2026-07-12 — エクストラルール説明をやさしく・遊び方に追記

### 実施内容
- `helpContent` / ヘルプ「遊び方」にエクストラのやさしい説明ブロックを追加
- ロビー `ExtraRulesPanel` のヒント文言を口語寄りに
- 特殊札タブ・操作タブの文言も合わせて緩和

---

## 2026-07-12 — 再戦で他プレイヤーを強制ロビー遷移しない

### 背景・目的
- 「もう一度遊ぶ」でルームはロビーに戻るが、他席まで結果画面から強制遷移していた

### 実施内容
1. 再戦押下者だけ `rematchNavigateToken` で自動ロビー遷移
2. 他席は結果 UI を保持し `pendingLobbyReturn` バナー → 任意で「ロビーへ」
3. GameView の `status===open` 一斉遷移を削除

---

## 2026-07-12 — 結果画面のライフ減少をダブル時 −2 表示

### 実施内容
- `ResultMock.lifeLoss` / mappers で `outcome.lifeLoss` を渡す
- `ResultView` の「ライフ −N」「N 失いました」を動的化（2 のとき「ダブル」表示）

---

## 2026-07-12 — セイムも個人アクション枠を消費

### 背景・目的
- セイム / チェンジ / リバース / ショット / ドロー / ダブルはすべて特殊能力
- セイムが何回も使えてしまっていたのを修正

### 実施内容
1. `canSame` / `doSame` で `extraActionUsedThisRound` を共有枠として消費
2. 仕様・ヘルプ・UI 文言を「このラウンド1回」に更新
3. テスト: セイム後に同ラウンドでセイム/リバース/チェンジ不可

---

## 2026-07-12 — 表記を「特殊能力」に統一

### 実施内容
- プレイヤー向け文言を「ひと技」→ **特殊能力** に変更（BidControls / ヘルプ / ロビー / 仕様要約）

---

## 2026-07-12 — ひと技 UI とエクストラ演出

### 背景・目的
- 「付随」表記が分かりづらい → プレイヤー向け言い換え（後に **特殊能力** に確定）
- セイム / チェンジ / 特殊能力に短いカットイン演出が欲しい

### 実施内容
1. `BidControls`: セレクト廃止 → チップ選択（なし / リバース / ショット / ドロー / ダブル）+ 対象チップ
2. `ExtraActionCutIn.vue`: 斜めスラッシュ + 絵文字カードの短尺演出
3. Worker `event.fx` で全クライアントに演出同期。ローカルは自分の操作で発火
4. ヘルプ・ロビー文言を更新

---

## 2026-07-12 — 1/2 をエクストラトグルから外す（山札のみ）

### 背景・目的
- 1/2 カードは Extra の ON/OFF ではなく、山札カスタム（`specials.half`）だけで枚数を決める方針に寄せる

### 実施内容
1. `ExtraRulesConfig` / ワイヤ / ロビーパネルから `halfCard` を削除
2. `applyHalfCardExtra` 注入を廃止（開始時は構成どおりの枚数のみ）
3. ヘルプ・仕様（`extra-rules` / `game-rules`）を更新
4. テスト: 山札に `half: 2` を載せたケースに差し替え

### 確認結果
- 計算ロジック（1/2）とデッキ編集の 1/2 行は維持

---

## 2026-07-12 — エクストラルール実装（ER-0〜ER-7）

### 背景・目的
- `docs/extra-rules.md` に従い、ホスト任意のエクストラルールをドメイン〜オンラインまで実装する
- デフォルト全 OFF で既存 MVP と同一挙動を維持

### 実施内容
1. **ER-0** `ExtraRulesConfig` / `GameConfig.extraRules` / GameState 拡張フィールド
2. **ER-1** `half` カード種・計算 `trunc(sum * 2^d / 2^h)`・halfCard ON 時に山へ 1 枚注入
3. **ER-2〜ER-5** SAME / REVERSE / CHANGE（強制再宣言）/ SHOT / life_double
4. **ER-6** DRAW1・`hands: Record<Id, Card[]>` 化・ラウンド全体 1 回
5. **ER-7** ロビー `ExtraRulesPanel`・WS `set_extra_rules`・ゲーム UI（セイム/チェンジ/付随セレクト）・ヘルプ追記
6. Worker / maskedView / mappers / デッキ編集（1/2 行）を連動
7. 単体テスト `tests/domain/game/extraRules.test.ts` ほか回帰

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/domain/game/*` | 型・計算・検証・エンジン本体 |
| `tests/domain/game/extraRules.test.ts` | エクストラ受け入れテスト |
| `worker/*` | hands[]・アクション・extraRules 同期 |
| `src/components/lobby/ExtraRulesPanel.vue` | ロビー host トグル |
| `src/components/game/BidControls.vue` | セイム/チェンジ/付随 UI |
| `docs/backlog.md` | ER-0〜7 を done |

### 明示的にやっていないこと
- 複数札の個別タイル UI（ラベル結合表示のみ）
- 結果画面の「ライフ −2」専用文言
- ローカルデモからの extras トグル（オンライン ロビー設定が主）
- 本番デプロイ（HOLD-5）

### 確認結果
- `npm test` 146 件緑
- `npm run build` 成功
- `npm run typecheck` 成功

### 次に考えられる作業
1. HOLD-5 本番デプロイ（ユーザー確認後）
2. 複数札 UI / ライフ −2 文言の磨き
3. ローカルデモでの extras 設定

---

## 2026-07-13 — ドーパミン演出 第2波（ビジュアルのみ）

### 背景・目的
- 第1波（宣言ポップ / 手番バー / confetti / カットイン）の薄い箇所を埋め、各所に「報酬感」のある CSS 演出を足す。
- スコープ: **ビジュアルのみ**（効果音・触覚は対象外）。

### 実施内容
1. **ROUND スラム** — `RoundStartBanner`（round 増分 / 入場時）
2. **手番エッジグロウ** — 自分の手番中 `turn-edge-glow`
3. **特殊札キラキラ** — `RevealCardTile` + `FxSparkleBurst` / ring flash
4. **ライフ♥** — `LifeHearts`（割れ + 残り pulse）を席・モバイルカルーセルに接続
5. **結果** — 勝敗 vignette / Winner title slam
6. **スタンプ** — 放射バースト + 強い pop
7. **ロビー** — ready pop / join-in / copy sparkle
8. **ホーム** — 主 CTA の `btn-fx-press`
9. **a11y** — 新規クラスを `prefers-reduced-motion` で無効化
10. **ライフ喪失パネル強化** — 結果のアイコン(lg)・名前・大♥を中央配置。割れ graysale 終了で「失った感」
11. **宣言演出** — 中央: リング ripple / 数字エコー / キラキラ / 「宣言！」バッジ。操作バー: 宣言ボタンから数字が飛ぶ（のちサイズ拡大: 本体〜8xl / バッジ・launch 大きめ）
12. **宣言枠レイアウト固定** — フォントサイズ固定・バッジ absolute でチカチカ解消
13. ~~SP 宣言パネル absolute 重ね~~ → ユーザー指摘で**元の中央配置に戻した**

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/components/common/FxSparkleBurst.vue` | 局所キラキラ |
| `src/components/game/RoundStartBanner.vue` | ROUND N バナー |
| `src/components/game/LifeHearts.vue` | ライフ FX |
| `src/styles/main.css` | wave-2 + life-lost panel keyframes |
| `src/views/GameView.vue` | round + turn edge |
| `src/components/game/RevealCardTile.vue` | 特殊札 sparkle |
| `src/views/ResultView.vue` | vignette / slam / **life-lost 大型パネル** |
| `src/components/game/CurrentBidDisplay.vue` | 宣言バースト（ripple / echo / バッジ） |
| `src/components/game/BidControls.vue` | 宣言ボタンから数字 launch |
| `src/components/game/ReactionOverlay.vue` | stamp burst |
| `src/views/LobbyView.vue` / `HomeView.vue` | 周辺 UI |
| `docs/ui-mock.md` / `docs/backlog.md` | メモ |

### 明示的にやっていないこと
- 効果音 / Web Audio / vibration
- canvas パーティクル・外部ライブラリ
- エンジン / Worker / プロトコル変更
- 残りライフ数の before/after 数値表示（喪失枚数の大♥のみ）

### 確認結果
- `npm run build` 成功

### 次に考えられる作業
1. 任意: 効果音トグル（宣言 / コヨーテ / 勝敗）
2. HOLD-5 本番デプロイ

---

## 2026-07-13 — アバター選択・変更 + バリデーション（UX-11）

### 背景・目的
- オンライン席のアバターは `nextAvatarIndex` の自動割当のみで、表示名と違い変更できなかった。
- クライアント任意の `avatarIndex` を受け付けるなら、範囲外・非整数の厳密な拒否が必要。

### 実施内容
1. **カタログ** — `AVATAR_COUNT` / `isValidAvatarIndex` / `sanitizeAvatarIndex`（UI は clamp）/ `avatarByIndex`
2. **Worker** — `join.avatarIndex` を任意受付。`parseOptionalAvatarIndex` は不正値を **捨てる**（silent clamp しない）。ロビー再 join と resume で変更可。未指定時は従来どおり round-robin
3. **クライアント** — `wc:avatarIndex` 永続、`updateAvatarIndex`、join に付与
4. **UI** — `AvatarPicker`（10 種グリッド）。Home オンライン欄 + Lobby（タップ即反映）。ローカルデモは同じ選択を self に反映可
5. **テスト** — catalog / resumeStorage / roomLogic parse

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/localGame/avatarCatalog.ts` | 検証・sanitize・byIndex |
| `src/components/common/AvatarPicker.vue` | 新規ピッカー |
| `src/online/resumeStorage.ts` / `protocol.ts` | 永続 + join 型 |
| `src/stores/onlineGame.ts` | avatarIndex 状態・送信 |
| `src/views/HomeView.vue` / `LobbyView.vue` | 選択 UI |
| `worker/types.ts` / `roomLogic.ts` / `GameRoom.ts` | wire + handleJoin |
| `tests/**` | 単体テスト |
| `docs/backlog.md` | UX-11 done |

### 明示的にやっていないこと
- ゲーム中のアバター変更（ロビー / 入室時のみ）
- アバター重複禁止
- アップロード自前画像

### 確認結果
- `npm test` 155 件パス
- `npm run build` 成功

### 次に考えられる作業
1. 任意: ヘルプにアイコン変更の一文
2. HOLD-5 本番デプロイ

---

## 2026-07-13 — キャラ別スタンプ素材（UX-12）

### 背景・目的
- チャットスタンプを「送信者の動物アバター」でスキンすると遊び心が増える（いいね → その人のフクロウ版 など）。
- まず素材フルセットを生成し、表示配線まで入れて体感できる状態にする。

### 実施内容
1. **素材生成** — 既存 `public/avatars/{id}.webp` を参照に image_edit で感情差分。10 動物 × 9 感情 = **90** 枚
2. **配置** — `public/stamps/{avatarId}/{stampId}.webp`（256×256 WebP）+ `README.md`
3. **解決 API** — `characterStampSrc` / `CHARACTER_STAMP_IDS`（`src/online/stamps.ts`）。ワイヤの `stampId` は不変
4. **UI** — ピッカーは自分の動物でプレビュー、浮遊・履歴は送信者の動物。ブランド `coyote` スタンプは絵文字のまま
5. **docs** — backlog UX-12 done、単体テスト追加

### 主なパス変更
| パス | 内容 |
|------|------|
| `public/stamps/**` | 90 WebP + README |
| `src/online/stamps.ts` | characterStampSrc |
| `src/stores/onlineGame.ts` | FloatingReaction.stampSrc |
| `src/components/game/ReactionOverlay.vue` | 画像スタンプ |
| `src/components/game/ChatPanel.vue` / `StampPickerSheet.vue` | プレビュー・履歴 |
| `src/views/LobbyView.vue` / `GameView.vue` | avatarId 受け渡し |
| `tests/online/stamps.test.ts` | 解決テスト |
| `docs/backlog.md` | UX-12 |

### 明示的にやっていないこと
- ブランド `coyote` スタンプの動物差分
- Worker プロトコル変更（text は従来どおり絵文字）
- 効果音・アニメ差し替え

### 確認結果
- `tests/online/stamps.test.ts` パス
- 90 ファイル欠落なし

### 次に考えられる作業
1. ヘルプに「スタンプは自分のキャラ姿になる」一文
2. ブランド coyote スタンプも動物差分にするか検討

---

## 2026-07-13 — 浮遊チャットの z-index 修正

### 背景・目的
- 画面を流れるスタンプ／テキストチャットが、ボトムナビや宣言パネル等の下に描画されることがあった

### 実施内容
1. `ReactionOverlay` を `Teleport to="body"` し、`.desert-bg { isolation: isolate }` のスタッキング文脈から外す
2. `z-[50]`（ゲーム UI より上、退出確認 60 / スタンプシート 70 / ヘルプ 80 より下）

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/components/game/ReactionOverlay.vue` | body Teleport + z-index |

### 明示的にやっていないこと
- Coyote / ExtraAction カットイン側の Teleport 化
- 他オーバーレイの z 値の全面見直し

### 確認結果
- 変更はコンポーネント内に閉じる（ビルド未実行）

### 次に考えられる作業
1. 実機でロビー／ゲーム双方の浮遊表示を目視確認

---

## 2026-07-13 — 手札2枚表示＋カード見た目リッチ化

### 背景・目的
- ドロー1などで **2枚持ち** になったとき、ラベルを1枚のタイルに結合して出していた（例: `+5 ×2`）
- 2枚を別タイルとして表示したい。ついでに手札・公開カードを少し大きくリッチに

### 実施内容
1. **ViewModel** — `handLabels: string[]` / `handCount` を追加（`handLabel` は結合文字列として維持）
2. **HandTiles** — 複数枚は扇状（fan）の2タイル。自分（hidden）も `handCount` 分の `?` を表示
3. **BidCard** — 種別別フレーム（数字 / マイナス / ×2 / MAX→0 / 1/2 / 0* / ？）、シーン・コーナーpip、やや大型化
4. **RevealCardTile** — サイズアップ＋シーン/pip/×2バッジ
5. **mock** — `?mock=1` でフクロウを2枚デモ（`+20` + `×2`）
6. **フォロー** — 数字コントラスト強化（text-shadow / dense サイズ上げ / sheen を背面化 / 扇の重なり緩和）。SP の「自分の札は見えない」文言削除

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/types/game.ts` | handLabels / handCount |
| `src/mappers/toGameView.ts` / `onlineToGameView.ts` | 配列マッピング |
| `src/components/game/HandTiles.vue` | 新規・扇表示 |
| `src/components/game/BidCard.vue` | リッチフェイス |
| `src/components/game/PlayerSeat.vue` / `MobilePlayerCarousel.vue` | HandTiles 利用 |
| `src/components/game/RevealCardTile.vue` | サイズ・装飾 |
| `src/styles/main.css` | card-tile / hand-tiles / reveal 拡張 |
| `src/views/GameView.vue` | SP 文言削除 |
| `src/data/mockGame.ts` | 2枚デモ |
| `tests/mappers/*` | 複数枚・配列アサート |

### 明示的にやっていないこと
- 3枚以上のレイアウト最適化（現状は同ロジックで並べる）
- 結果画面のプレイヤー単位グループ化（公開は従来どおりカード単位）
- Worker プロトコル変更（`hands` / `handCount` 既存）

### 確認結果
- 関連 vitest パス
- `npm run build` 成功

### 次に考えられる作業
1. 実機でドロー1後の2枚扇と席の重なりを目視
2. 結果画面で同一プレイヤーの複数カードをグループ表示するか検討

---

## 2026-07-13 — 対戦画面スタンプ一覧が絵文字のままになる問題

### 背景・目的
- 対戦画面のスタンプピッカーが、キャラ別 WebP ではなく絵文字グリッドになっていた（スクショ確認）
- 待機部屋と同様、自分の動物スキンで 9 感情を表示したい（ブランド `coyote` のみ絵文字）

### 実施内容
1. **StampPickerSheet / ChatPanel** — `selfAvatarId` 既定を `'self'` に。prop 欠落時も感情スタンプは動物絵になる
2. **GameView** — `selfStampAvatarId` を game seats → lobby players → クライアント `avatarIndex` の順で解決
3. **chatAvatarForPlayer / floating** — 対局中は `game.seats` からも avatarIndex を取る
4. **PlayerSeat.avatarId** — mapper / profiles で asset id を載せ、履歴スタンプ解決を安定化

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/components/game/StampPickerSheet.vue` | 既定アバター + computed プレビュー |
| `src/components/game/ChatPanel.vue` | ピッカー既定 `'self'` |
| `src/views/GameView.vue` | selfStampAvatarId / chatAvatar 強化 |
| `src/stores/onlineGame.ts` | 浮遊スタンプの seat 解決 |
| `src/mappers/onlineToGameView.ts` / `toGameView.ts` | avatarId |
| `src/types/game.ts` / `src/localGame/profiles.ts` | avatarId フィールド |

### 明示的にやっていないこと
- 本番デプロイ（origin 未 push の UX-12 込み）
- ブランド `coyote` スタンプの動物差分

### 確認結果
- `tests/online/stamps.test.ts` / mappers パス
- `npm run typecheck` パス

### 次に考えられる作業
1. 実機で対戦中ピッカーが自分の動物になることを確認
2. 本番へ UX-12 + 本修正をデプロイ

---

## ログの書き方

**正規のルールは `AGENTS.md` を参照。** 変更のあったセッションでは、このファイルに日付見出しで **追記** する（過去エントリは消さない）。

## 2026-07-13 — 対戦ヘッダーのチャット・スタンプ導線削除

### 背景・目的
- 対戦画面のヘッダーを簡潔にするため、PC／SPにあったチャットとスタンプのボタンを削除する。

### 実施内容
1. `GameHeader` のPC／SP両方からチャット・スタンプボタンを削除。
2. 不要になった `chat` / `stamp` emit、`GameView` のイベント配線、ヘッダー専用ハンドラーを削除。

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/components/game/GameHeader.vue` | PC／SPヘッダーの2ボタンとemitを削除 |
| `src/views/GameView.vue` | ヘッダーイベント配線と未使用ハンドラーを削除 |
| `docs/work-log.md` | 本作業を追記 |

### 明示的にやっていないこと
- チャット／スタンプ機能自体の削除。
- PC右パネルおよびSP下部ナビの導線変更。

### 確認結果
- `npm run typecheck` 成功。
- `npm run build` 成功。

### 次に考えられる作業
1. PC／SP実機でヘッダーの余白と各残存導線を確認する。

---

## 2026-07-20 — チェンジ再宣言後に使用者へ手番を戻す

### 背景・目的
- チェンジ発動後、直前宣言者の再宣言のあと手番が「使用者の次」へ進み、発動者がスキップ（実質パス）になっていた
- 理想: 再宣言 → **チェンジ使用者のターン**

### 実施内容
1. `doChange` の `resumeNextPlayerId` を「使用者の次」から **使用者本人** に変更
2. 仕様・ヘルプ・テストを合わせて更新

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/domain/game/engine.ts` | 再宣言後の再開先を CHANGE 使用者に |
| `src/domain/game/types.ts` | コメント修正 |
| `tests/domain/game/extraRules.test.ts` | 3 人・2 人ケースで使用者に戻ることを検証 |
| `docs/extra-rules.md` / `docs/backlog.md` | 進行仕様の更新 |
| `src/data/helpContent.ts` | 「付け直しのあと手番は自分に戻る」 |

### 明示的にやっていないこと
- オンライン Worker の別ロジック変更（ドメイン `applyAction` 経由のため不要）

### 確認結果
- `vitest run tests/domain/game/` 全パス（64）

### 次に考えられる作業
1. 実プレイで 3 人以上のチェンジ後ターン順を確認

---

## 2026-07-20 — 制限時間（持ち時間 + 毎ターン一時時間）

### 背景・目的
- オンライン部屋で制限時間を設定したい
- モデル: **持ち時間 + 毎ターンの一時時間**（例: 5分 + 20秒）。手番中は持ち時間が先に減り、尽きたらそのターンの一時時間が減る。未使用の一時時間は持ち越さない

### 実施内容
1. プロトコル: `set_time_control` / `PlayerView.timeControl` / `PlayerView.clock`
2. Worker: `RoomClock`（bank 先減算）+ DO alarm でタイムアウト
3. タイムアウト時: 可能なら最小宣言 → 不可ならコヨーテ → それも不可なら脱落
4. ロビー UI: `TimeControlPanel`（プリセット + カスタム秒）
5. 対戦 UI: ステータスバーに `⏱ 持ち + 一時` 表示（クライアント補間）
6. 単体テスト `worker/turnClock.test.ts`

### 主なパス変更
| パス | 内容 |
|------|------|
| `worker/turnClock.ts` | 時計ロジック（純粋） |
| `worker/roomLogic.ts` / `GameRoom.ts` / `types.ts` | 設定・同期・alarm |
| `src/online/protocol.ts` / `clockDisplay.ts` | クライアント型・表示計算 |
| `src/components/lobby/TimeControlPanel.vue` | ロビー設定 |
| `src/components/game/TurnClockDisplay.vue` | 対戦中時計 |
| `src/views/LobbyView.vue` / `GameView.vue` | 配線 |
| `docs/phase1-multiplayer.md` / `docs/backlog.md` | 仕様メモ |

### 明示的にやっていないこと
- ローカル / ボット対戦への制限時間
- タイムアウトでライフ1だけ減らす（フル脱落 or 自動アクションのみ）
- ヘルプ本文への制限時間説明の追記
- 対戦中の設定変更

### 確認結果
- `npm test` 全パス（165）
- `npm run typecheck` / `npm run lint` 成功

### 次に考えられる作業
1. ヘルプに制限時間の説明を追加
2. 席ごと残り持ち時間の常時表示
3. 本番デプロイ後の実機確認

---

## 2026-07-20 — 制限時間の消費順を一時時間優先に変更

### 背景・目的
- 手番で最初に持ち時間が減ると困る。一時時間を先に使い、足りなくなったら持ち時間から減るようにしたい

### 実施内容
1. `remainingForPlayer` の消費順を **一時時間 → 持ち時間** に反転（worker + クライアント表示）
2. テスト・ロビー説明文・仕様メモを新順に合わせて更新
3. 表示: 一時が尽きたら持ち時間のみ、持ちが尽きたら一時のみ

### 主なパス変更
| パス | 内容 |
|------|------|
| `worker/turnClock.ts` | 消費順ロジック |
| `src/online/clockDisplay.ts` | クライアント側ミラー |
| `worker/turnClock.test.ts` | 期待値更新 |
| `src/components/lobby/TimeControlPanel.vue` | 説明文 |
| `docs/phase1-multiplayer.md` / `backlog.md` | 仕様メモ |

### 明示的にやっていないこと
- 持ち時間 0 専用モードの挙動変更（従来どおり一時のみ）
- ヘルプ本文への追記

### 確認結果
- `npm test` 全パス（166）

### 次に考えられる作業
1. ヘルプに制限時間の説明を追加
2. 席ごと残り持ち時間の常時表示

---

## 2026-07-20 — 対戦ログにプレイヤーアバターが表示されない不具合

### 背景・目的
- オンライン対戦のイベントログで、プレイヤーのアイコン（ポートレート）が出ない

### 実施内容
1. 原因: `onlineGame.pushLog` が常に `avatar: '📡'` 固定で `avatarSrc` を渡していなかった
2. サーバーイベント文面から抽出した表示名を `view.players` / `game.seats` と照合し、`avatarIndex` → 絵文字 + `/avatars/*.webp` を設定
3. ルーム系統イベント（名前が「ルーム」等）は従来どおり 📡
4. 回帰テストを追加

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/stores/onlineGame.ts` | `resolveLogAvatar` + `pushLog` で avatarSrc 設定 |
| `tests/stores/onlineGame.test.ts` | プレイヤー肖像解決のテスト |

### 明示的にやっていないこと
- サーバーイベントに `playerId` を載せるプロトコル拡張（同名プレイヤー時の曖昧さは残る）
- ローカル対戦ログ（既に profile から avatarSrc 設定済み）

### 確認結果
- `npm test -- tests/stores/onlineGame.test.ts` 全パス（13）
- `npm run typecheck` 成功

### 次に考えられる作業
1. event に `actorPlayerId` を載せて名前照合を不要にする

---

## 2026-07-20 — 全面 UI リデザイン計画（実装なし）

### 背景・目的
- 機能追加の積み重ねで全画面の密度・部品・シェルが散らばっている
- 「全体的に UI を見直したい」→ 全面リデザイン方針を合意。**本セッションは計画のみ**

### 実施内容
1. Home / Lobby / Result / Game を監査（情報過多・部品ばらつき・GameView 肥大など）
2. 方針: 全画面リデザイン。**マイクロ演出（宣言 FX・カットイン等）は維持**
3. 正本を `docs/ui-redesign.md` に作成（Phase R0〜R6）

### 主なパス変更
| パス | 内容 |
|------|------|
| `docs/ui-redesign.md` | 全面 UI リデザイン計画（新規） |
| `docs/backlog.md` | リデザイン Phase を参照追加 |
| `docs/work-log.md` | 本作業ログ |

### 明示的にやっていないこと
- 実装（トークン・画面・GameView 分割いずれも未着手）
- 演出・ルール・Worker の変更

### 確認結果
- 計画ドキュメント配置のみ

### 次に考えられる作業
1. **R0** デザインシステム（`.field` / `btn-sm` / AppHeader / AppToast 等）
2. R1 Home+Result → R2 Lobby → R3 Game 分割 → R4 モバイル UX
3. 詳細は `docs/ui-redesign.md`

---

## 2026-07-20 — R0 デザインシステム土台

### 背景・目的
- 全面 UI リデザイン（`docs/ui-redesign.md`）の最初のスライス
- 入力・ボタンサイズ・チップ・ヘッダ / トースト / 確認を共通化し、画面ごとの `!` 上書きを減らす

### 実施内容
1. `main.css` に `.field` / `.field-label` / `.field-mono` / `.btn-sm` / `.btn-icon` / `.btn-danger` / `.chip-teal|muted|danger|gold` を追加
2. 共有コンポーネント新規: `AppHeader` / `AppToast` / `AppConfirmDialog` / `StatusChip`
3. 無効トークン `text-sand-100` を `text-sand` に置換（ExtraRules / TimeControl）
4. Home 入力を `.field` に統一、toast を `AppToast` 化
5. Lobby ヘッダを `AppHeader` + `StatusChip`、解散確認を `AppConfirmDialog(danger)`、toast 共通化
6. Game の toast / 退出確認を共通部品化（3 ボタンは `#actions` スロット）

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/styles/main.css` | デザインシステム トークン |
| `src/components/common/AppHeader.vue` | 新規 |
| `src/components/common/AppToast.vue` | 新規 |
| `src/components/common/AppConfirmDialog.vue` | 新規 |
| `src/components/common/StatusChip.vue` | 新規 |
| `src/views/HomeView.vue` | field + AppToast + StatusChip |
| `src/views/LobbyView.vue` | AppHeader / Toast / Confirm / StatusChip |
| `src/views/GameView.vue` | AppToast + AppConfirmDialog |
| `src/components/lobby/ExtraRulesPanel.vue` | sand-100 修正 |
| `src/components/lobby/TimeControlPanel.vue` | sand-100 修正 |
| `docs/backlog.md` | R0 done |
| `docs/work-log.md` | 本エントリ |

### 明示的にやっていないこと
- Home IA 分離 / Result リデザイン（R1）
- Lobby sticky CTA・設定アコーディオン（R2）
- GameView 分割・モバイルクロム圧縮（R3–R4）
- 演出クラス・ルール・Worker の変更

### 確認結果
- `npm test` 167 passed
- `npm run typecheck` 成功
- `npm run lint` / `npm run build` 成功

### 次に考えられる作業
1. **R1** Home + Result リデザイン
2. R2 Lobby / R3 Game 分割（並列可）
3. 詳細は `docs/ui-redesign.md`

---

## 2026-07-20 — R1 Home + Result リデザイン

### 背景・目的
- 全面 UI リデザイン（`docs/ui-redesign.md`）Phase R1
- Home の入室 IA をスキャンしやすくし、Result の冗長さを削りつつ演出は維持

### 実施内容
1. **Home**: 1 メガパネルを「プロフィール / ルームを作る / ルームに入る」に分離。再開・DEV ローカル・モック導線は維持
2. **Result**: ヘッダを `AppHeader` + `StatusChip` に統一。`Round N` → `ラウンド N`
3. ゲーム終了の勝者バナーを勝敗パネルに統合（二重パネル回避）
4. ライフ減少の三重表現を「アバター + ハート + 短い −N」に圧縮
5. ローディングを dim 1 行から `.panel` スケルトンへ
6. count-up / confetti / vignette / calc-step アニメはロジック・クラス維持

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/views/HomeView.vue` | IA 分離（プロフィール / 作成 / 参加） |
| `src/views/ResultView.vue` | AppHeader・階層圧縮・スケルトン・日本語化 |
| `docs/backlog.md` | R1 done、着手順更新 |
| `docs/work-log.md` | 本エントリ |

### 明示的にやっていないこと
- Lobby sticky CTA・設定アコーディオン（R2）
- GameView 分割・モバイルクロム圧縮（R3–R4）
- ルール・Worker・演出 keyframe の変更

### 確認結果
- `npm test` 167 passed
- `npm run typecheck` / `lint` / `build` 成功

### 次に考えられる作業
1. **R2** Lobby 情報設計
2. **R3** GameView 構造分割（並列可）
3. 詳細は `docs/ui-redesign.md`

---

## 2026-07-20 — R2 Lobby 情報設計

### 背景・目的
- 全面 UI リデザイン（`docs/ui-redesign.md`）Phase R2
- ロビーを「集まる・始める」主役にし、設定を二次化。ホストが設定を開かずに sticky から開始できること

### 実施内容
1. **シェル**: `page-fixed` + 本文スクロール + 底 CTA 常時表示（ヘッダは sticky 不要）
2. **退出一本化**: ヘッダのみ。底の「ロビーを退出」削除
3. **sticky CTA**: 準備（未=btn-teal / 済=ghost）・開始（btn-gold）・解散（btn-danger）。確認ダイアログは既存 danger
4. **lg 2 カラム**: 左=参加者グリッド、右=ルーム設定アコーディオン + チャット
5. **ルーム設定 1 アコーディオン**（既定折りたたみ）: ヘッダ 1 行サマリ（山札・エクストラ・制限時間）+ 山札 / Extra / Time
6. ExtraRules / TimeControl を `.panel` 言語に。Deck の `!px` を `btn-sm` へ
7. SP 重複スタンプ入口を削除（ChatPanel 内に一本化）
8. プロフィール入力を `.field` / `.field-label` に統一

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/views/LobbyView.vue` | IA 再設計・sticky CTA・2 カラム・設定アコーディオン |
| `src/components/lobby/ExtraRulesPanel.vue` | panel 言語 |
| `src/components/lobby/TimeControlPanel.vue` | panel + field |
| `src/components/lobby/DeckSettingsPanel.vue` | btn-sm 寄せ |
| `docs/backlog.md` | R2 done、着手順更新 |
| `docs/work-log.md` | 本エントリ |

### 明示的にやっていないこと
- GameView 分割・モバイルクロム圧縮（R3–R4）
- ルール・Worker・演出の変更
- 本番デプロイ（HOLD-5）

### 確認結果
- `npm test` 167 passed
- `npm run typecheck` / `lint` / `build` 成功

### 次に考えられる作業
1. **R3** GameView 構造分割（見た目同一リファクタ）
2. **R4** Game モバイル UX
3. 詳細は `docs/ui-redesign.md`

## 2026-07-20 — R3 GameView 構造分割（見た目同一）

### 背景・目的
- 全面 UI リデザイン（`docs/ui-redesign.md`）Phase R3
- ~1818 行の GameView デュアルテンプレを分割し、R4 以降のモバイル/デスクトップ磨きを可能にする
- 挙動・クラス名・演出マウントは現状維持（スナップショット的リファクタ）

### 実施内容
1. **`useChallengeReveal`**: コヨーテ cut-in → 札 stagger 公開 → Result 遷移 FSM
2. **`useGameSession`**: online/local/mock 解決、bid/challenge、leave、toast、round/extra FX、チャット
3. **`CoyoteRevealPanel`**: PC/SP 公開グリッドを 1 コンポーネントに統合（`variant`）
4. **`GameDesktopLayout` / `GameMobileLayout`**: テンプレ二重を分離
5. **`GameView`**: オーケストレータ化（~286 行）。FX（CoyoteCutIn / ExtraActionCutIn / ROUND / turn-edge）は親に維持

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/composables/useChallengeReveal.ts` | 新規: チャレンジ後公開 FSM |
| `src/composables/useGameSession.ts` | 新規: セッション・操作・トースト |
| `src/components/game/CoyoteRevealPanel.vue` | 新規: 札公開 UI 共通化 |
| `src/components/game/GameDesktopLayout.vue` | 新規: lg+ レイアウト |
| `src/components/game/GameMobileLayout.vue` | 新規: SP レイアウト |
| `src/views/GameView.vue` | 薄殻化（1818 → ~286 行） |
| `docs/backlog.md` | R3 done、着手順更新 |
| `docs/work-log.md` | 本エントリ |

### 明示的にやっていないこと
- Game モバイルクロム圧縮・特殊能力折りたたみ・チャット中操作（R4）
- Game デスクトップ磨き・席共通化（R5）
- ルール / Worker / 演出ロジック・keyframe の変更
- 本番デプロイ（HOLD-5）

### 確認結果
- `npm test` 167 passed
- `npm run typecheck` / `lint` / `build` 成功

### 次に考えられる作業
1. **R4** Game モバイル UX（`docs/ui-redesign.md` §5.3.3）
2. **R5** Game デスクトップ + SeatContent
3. **HOLD-5** 本番デプロイ（ユーザー確認後）

## 2026-07-20 — R4 Game モバイル UX（操作ドック）

### 背景・目的
- 全面 UI リデザイン Phase R4（`docs/ui-redesign.md` §5.3.3）
- 短い viewport で「席・宣言・宣言ボタン」を同時に見せ、チャット中も宣言可能にする

### 実施内容
1. **GameHeader モバイル 1 本化**: サブロウ削除。コード / R / 接続 StatusChip をヘッダ内へ。接続色 teal/gold/danger。PC も「N人」「ラウンド N」日本語化
2. **BidControls progressive disclosure**: モバイルは特殊能力を折りたたみチップ。未使用時は行非表示。`mini` モード（宣言+コヨーテ）
3. **GameMobileLayout**: メタストリップ削除（宣言数は pace 行へ統合）。チャット/ログ中は mini dock 常時。シート高 `min(45%,18rem)`
4. **MobilePlayerCarousel**: 手番席 auto-scroll + 拡大、他 dim。ステータス最低 10px
5. **ChatPanel**: `hideStampPicker` で SP チャット内スタンプ非表示（底ナビ StampPickerSheet 一本化）
6. **EventLog**: デッド「ログをすべて表示」と装飾 ▾ 削除

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/components/game/GameHeader.vue` | モバイル 1 行・StatusChip・日本語 |
| `src/components/game/BidControls.vue` | 特殊能力 fold + mini |
| `src/components/game/GameMobileLayout.vue` | クロム圧縮・ミニ操作バー |
| `src/components/game/MobilePlayerCarousel.vue` | auto-focus / 可読性 |
| `src/components/game/ChatPanel.vue` | hideStampPicker |
| `src/components/game/EventLog.vue` | デッド UI 削除 |
| `docs/backlog.md` | R4 done |
| `docs/work-log.md` | 本エントリ |

### 明示的にやっていないこと
- Game デスクトップ磨き・席共通化（R5）
- AppHeader への Game ヘッダ完全置換（R5）
- ルール / Worker / 演出 keyframe 変更
- 本番デプロイ（HOLD-5）

### 確認結果
- `npm test` 167 passed
- `npm run typecheck` / `lint` / `build` 成功

### 次に考えられる作業
1. **R5** Game デスクトップ + SeatContent
2. **R6** docs / デッド CSS 掃除
3. **HOLD-5** 本番デプロイ（ユーザー確認後）

## 2026-07-20 — R5 Game デスクトップ磨き + 席共通化

### 背景・目的
- 全面 UI リデザイン Phase R5（`docs/ui-redesign.md` §5.3.2 / §6 R5）
- AppHeader シェル統一、席表示ロジック共通化、PC テーブル密度向上

### 実施内容
1. **GameHeader → AppHeader**: デスクトップ/モバイルとも共通シェル。`compact` / `safeTop` を AppHeader に追加（切断バナー時は safe-top をバナー側へ）
2. **StatusChip**: ルームコード・人数・ラウンド・接続をチップ統一（Lobby/Result と同系統）
3. **SeatContent**: hand / status / bid を抽出。`PlayerSeat` と `MobilePlayerCarousel` が共有
4. **テーブル盤**: `.game-table-felt` 楕円で砂漠背景と席カードのコントラスト改善
5. **右レール**: タブを gold アクティブ + night 背景に揃え、余白をやや圧縮
6. **10 人席**: PlayerCircle の scale/半径を 8–10 人向けに調整

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/components/common/AppHeader.vue` | `compact` / `safeTop` props |
| `src/components/game/GameHeader.vue` | AppHeader + StatusChip シェル |
| `src/components/game/SeatContent.vue` | 新規: 席 hand/status/bid 共通 |
| `src/components/game/PlayerSeat.vue` | SeatContent 利用 |
| `src/components/game/MobilePlayerCarousel.vue` | SeatContent 利用 |
| `src/components/game/GameDesktopLayout.vue` | table felt・rail・safeTop |
| `src/components/game/GameMobileLayout.vue` | safeTop 連動 |
| `src/components/game/PlayerCircle.vue` | 大人数 scale |
| `src/styles/main.css` | `.game-table-felt` |
| `docs/backlog.md` | R5 done |
| `docs/work-log.md` | 本エントリ |

### 明示的にやっていないこと
- docs 全体ポリッシュ・デッド CSS 掃除（R6）
- ルール / Worker / 演出 keyframe 変更
- 本番デプロイ（HOLD-5）

### 確認結果
- `npm test` 167 passed
- `npm run typecheck` / `lint` / `build` 成功

### 次に考えられる作業
1. **R6** docs / デッド CSS 掃除
2. **HOLD-5** 本番デプロイ（ユーザー確認後）
3. UX-2 / TEST-1 / OPS-1（任意）

## 2026-07-20 — R6 docs 更新・デッド CSS 掃除

### 背景・目的
- 全面 UI リデザイン Phase R6（`docs/ui-redesign.md` §6 R6）
- ドキュメントと実装の一致、未使用 CSS / 不要英語の掃除

### 実施内容
1. **デッド CSS 削除**: `.seat-circle`、`.life-lost-label` + keyframes、`.reveal-card__hero--sm`（参照なし）
2. **ROUND バナー**: ラベル「Round」→「ラウンド」（ブランド英語 COYOTE 等は維持）
3. **`docs/ui-mock.md`**: 現状表・シェル契約・コンポーネント構成を R0–R5 実装に合わせて全面更新
4. **`docs/design-overview.md`**: 「PC グリッド」→「楕円席」。UI 正本リンク
5. **`docs/ui-redesign.md`**: 状態 R0–R6 完了、シェル契約（Lobby=`page-fixed`）、受け入れチェックリスト完了
6. **`docs/design-polish-plan.md`**: Phase R 正本へのポインタ
7. **`docs/backlog.md`**: R6 done、idea UX-14/15/16（SFX・触覚・席ごと時計）

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/styles/main.css` | 未使用クラス削除 |
| `src/components/game/RoundStartBanner.vue` | 日本語ラベル |
| `docs/ui-mock.md` | 現状・シェル契約 |
| `docs/design-overview.md` | 楕円席 |
| `docs/ui-redesign.md` | 完了状態・チェックリスト |
| `docs/design-polish-plan.md` | R への参照 |
| `docs/backlog.md` | R6 done + idea |
| `docs/work-log.md` | 本エントリ |

### 明示的にやっていないこと
- ルール / Worker / 演出 keyframe の機能変更
- 効果音・触覚・席ごと時計の実装
- 本番デプロイ（HOLD-5）

### 確認結果
- `npm test` 167 passed
- `npm run typecheck` / `lint` / `build` 成功

### 次に考えられる作業
1. **HOLD-5** 本番デプロイ（ユーザー確認後）
2. UX-2 / TEST-1 / OPS-1（任意）
3. idea: UX-14 SFX / UX-15 触覚 / UX-16 席ごと時計

---

## 2026-07-20 — スタンプ / チャット体感パフォーマンス改善

### 背景・目的
- スタンプ・チャット操作が全体的に重い（遅延・再描画・重い CSS）という体感報告

### 実施内容
1. **Worker**: chat / reaction は **broadcast を先に**、room 保存は後。`scheduleNextAlarm` は不要なので省略（期限変更なし）
2. **楽観 UI**: 自分の stamp / chat は送信直後に浮遊表示。サーバ echo 時は二重 float をスキップ
3. **再描画分離**: `FloatingReactionsHost` が store を購読 → GameView / Lobby 全体が float TTL で再描画しない
4. **レイアウト**: `useIsLgUp` で PC / SP どちらか一方だけ mount（CSS で片方 hide の二重ツリーをやめる）
5. **ChatPanel**: 行データの precompute、スタンプ src の多重計算を削減
6. **描画コスト**: float の `backdrop-blur` 削除、burst の box-shadow アニメ削減、stamp アニメ 3.2s→2.4s、スタンプシートの blur 削除、モバイル chat/log ドロワー blur 削除

### 主なパス変更
| パス | 内容 |
|------|------|
| `worker/GameRoom.ts` | chat/reaction 低遅延 broadcast |
| `src/stores/onlineGame.ts` | 楽観 float・in-place ring buffer |
| `src/composables/useBreakpoint.ts` | lg 判定 |
| `src/components/game/FloatingReactionsHost.vue` | 新規・購読分離 |
| `src/views/GameView.vue` | 単一 layout mount + host |
| `src/views/LobbyView.vue` | host 利用 |
| `src/components/game/ChatPanel.vue` | 行 precompute |
| `src/components/game/ReactionOverlay.vue` | 軽い CSS |
| `src/components/game/StampPickerSheet.vue` | blur 削除 |
| `src/components/game/GameMobileLayout.vue` | drawer blur 削除 |
| `src/styles/main.css` | stamp float 軽量化 |
| `docs/work-log.md` | 本エントリ |

### 明示的にやっていないこと
- スタンプ WebP の再圧縮 / プリロード
- チャット履歴の仮想スクロール
- 本番デプロイ

### 確認結果
- `npm test` 167 passed
- `npm run typecheck` / `lint` 成功

### 次に考えられる作業
1. 実機でスタンプ連打・チャット往復の体感確認
2. まだ重い場合: スタンプ画像サイズ最適化 / chat 仮想リスト

---

## 2026-07-20 — iPhone Safari 下端 safe-area 予防修正

### 背景・目的
- リファクタ前にあった「iPhone Safari 下部バーでボタンが押せない」再発リスクを調査済み。本線（`100dvh` + 底 flex + `safe-bottom`）は妥当だが、fixed ボトムシートに safe-area 抜けがあった。

### 実施内容
1. **HelpModal / DeckInfoModal** — パネルに `safe-bottom`（ホームインジケータ分の下余白）
2. **AppConfirmDialog** — オーバーレイを `pb-[max(1rem,env(safe-area-inset-bottom))]` に
3. **StampPickerSheet** — インライン pb を共有ユーティリティ `.safe-bottom` に統一
4. **docs** — `ui-redesign.md` / `ui-mock.md` の safe-area 契約に下端ルールを追記

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/components/common/HelpModal.vue` | `safe-bottom` |
| `src/components/game/DeckInfoModal.vue` | `safe-bottom` |
| `src/components/common/AppConfirmDialog.vue` | safe-area 付き下 padding |
| `src/components/game/StampPickerSheet.vue` | `.safe-bottom` 統一 |
| `docs/ui-redesign.md` / `docs/ui-mock.md` | 下端 safe-area 契約 |
| `docs/work-log.md` | 本エントリ |

### 明示的にやっていないこと
- 仮想キーボード（`visualViewport`）対応
- ゲーム底ナビ / ロビー CTA（既存 `safe-bottom` のまま）
- 実機での手動確認

### 確認結果
- 静的クラス変更のみ（ビルド未実行）

### 次に考えられる作業
1. iPhone Safari 実機でヘルプ・山札・スタンプ・確認ダイアログ・ゲーム底ナビを確認

---

## 2026-07-20 — 全エクストラ ON 時の宣言/コヨーテクリップ修正

### 背景・目的
- 報告: エクストラルールを全部オンにすると宣言・コヨーテが押せなくなる
- 原因: 特殊能力 UI（セイム/チェンジ/ライド + 対象チップ）展開で `BidControls` が縦に伸び、親 `overflow-hidden` により**下端の主ボタンがクリップ**される

### 実施内容
1. **BidControls** — 特殊能力エリアを `overflow-y-auto`、ステッパー+宣言+コヨーテを `shrink-0` で常時下端に固定
2. **GameMobileLayout** — ドックに `max-h-[min(48dvh,22rem)]` + `min-h-0` + `overflow-hidden`
3. **GameDesktopLayout** — 同様に `max-h-[min(40dvh,18rem)]`（低窓・多人数対象チップ対策）
4. **docs/ui-redesign.md** — ドック高さ上限と sticky 主ボタンを追記

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/components/game/BidControls.vue` | specials スクロール / primary sticky |
| `src/components/game/GameMobileLayout.vue` | ドック max-h |
| `src/components/game/GameDesktopLayout.vue` | ドック max-h |
| `docs/ui-redesign.md` | 契約追記 |
| `docs/work-log.md` | 本エントリ |

### 明示的にやっていないこと
- 特殊能力チップのレイアウト圧縮（折りたたみは既存 R4 のまま）
- 実機 Safari での手動確認

### 確認結果
- `npm run typecheck` 成功

### 次に考えられる作業
1. 短い viewport + 全エクストラ + 特殊展開 + 対象多数で宣言/コヨーテが常に押せることを実機確認

---

## 2026-07-20 — ドーパミン第3波（ドラマ差・札・宣言 cut-in）

### 背景・目的
- 「単調」というフィードバック。第1・2波の CSS 演出はあるが、毎回同じ強度で結果・宣言が均一に感じられる
- 方針: ルール変更なし。SFX/触覚は後回し。結果マージン・脱落・カード強調・初手/+5 宣言 cut-in

### 実施内容
1. **`resultDrama.ts`** — margin ティア（exact/clutch/clear/blowout）、raise intensity、confetti/stagger ヘルパー + 単体テスト
2. **結果** — ジャスト/ギリギリ/大差コピー、tier chip、自己視点・脱落パネル、confetti 密度分岐
3. **Mapper** — `livesAfter` / `eliminated` / `selfIsLoser`（local + online）
4. **札** — self / extreme / special impact（RevealCardTile + CoyoteRevealPanel + Result recap）。self フリップ遅延・clutch/exact stagger
5. **`BidDeclareCutIn`** — 初手 or +5 以上のみ。Coyote/Extra と非同時。`CurrentBidDisplay` soft/hard 分岐
6. **docs** — backlog / ui-mock / work-log

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/utils/resultDrama.ts` | ドラマ分類（新規） |
| `tests/utils/resultDrama.test.ts` | 閾値テスト |
| `src/views/ResultView.vue` | コピー・強度・札 recap |
| `src/mappers/toResultView.ts` / `onlineToResultView.ts` | 脱落フィールド |
| `src/types/game.ts` | ResultMock 拡張 |
| `src/components/game/RevealCardTile.vue` | emphasis |
| `src/components/game/CoyoteRevealPanel.vue` | self ラベル |
| `src/composables/useChallengeReveal.ts` | stagger 可変 |
| `src/components/game/BidDeclareCutIn.vue` | 宣言 cut-in（新規） |
| `src/components/game/CurrentBidDisplay.vue` | raise intensity |
| `src/composables/useGameSession.ts` | bidFx |
| `src/views/GameView.vue` | BidDeclareCutIn mount |
| `src/styles/main.css` | wave-3 CSS |
| `docs/*` | backlog / ui-mock / work-log |

### 明示的にやっていないこと
- 効果音 / 触覚（UX-14/15）
- Coyote cut-in 本体のバリエーション
- 毎宣言フル cut-in（+1 は中央ポップのみ）
- セッション統計・称号
- Slice 6 卓上予兆（lives===1 / 決勝表示）

### 確認結果
- `npm run typecheck` / `npm test`（183）/ `npm run build` 成功

### 次に考えられる作業
1. 実プレイで閾値（clutch 2 / hard raise 5 / extreme 15）を調整
2. UX-14 SFX（宣言 / コヨーテ / 勝敗）
3. 任意: ピンチ席 / 決勝チップ

---

## 2026-07-20 — 勝利条件: 一人脱落で終了（デフォルト）+ 勝ち残りはルーム設定

### 背景・目的
- これまで常に「最後の1人まで勝ち残り」だった
- デフォルトを「誰か1人でもライフ全損したら試合終了」に変更し、既存の勝ち残りはホストがルーム設定で選べるようにする

### 実施内容
1. **ドメイン** — `GameConfig.winCondition: 'first_elimination' | 'last_standing'`（デフォルト `first_elimination`）
   - `evaluateGameEnd()` で終了判定を共通化
   - チャレンジ / 強制脱落の両方で使用
   - first_elimination で生存が複数いる場合は `winnerId = null` のまま `game_over`
2. **Worker / プロトコル** — `set_win_condition`、RoomState / PlayerView に `winCondition`
   - `PendingResultSnapshot.isGameOver` を追加（sole winner なし終了に対応）
3. **ロビー UI** — `WinConditionPanel`（一人脱落 / 勝ち残り）をルーム設定に追加
4. **結果画面** — sole winner なしのとき「脱落者が出たため終了」表示
5. **docs** — `game-rules.md` / ヘルプ文言を更新

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/domain/game/types.ts` / `resolve.ts` / `engine.ts` | winCondition + evaluateGameEnd |
| `worker/types.ts` / `roomLogic.ts` / `GameRoom.ts` / `maskedView.ts` | wire + ルーム設定 |
| `src/online/protocol.ts` / `stores/onlineGame.ts` | クライアント同期 |
| `src/components/lobby/WinConditionPanel.vue` | ロビー設定 UI |
| `src/views/LobbyView.vue` / `ResultView.vue` | 設定・結果表示 |
| `src/mappers/toResultView.ts` / `onlineToResultView.ts` | isGameOver フラグ |
| `docs/game-rules.md` / `src/data/helpContent.ts` | 仕様・ヘルプ |
| `tests/**` / `worker/*.test.ts` | 終了条件テスト |

### 明示的にやっていないこと
- 初期ライフをルーム設定 UI から変える機能
- 複数勝者の個別表彰・ランキング
- オフラインデモの勝利条件 UI（デフォルト first_elimination のみ）

### 確認結果
- `npm run typecheck` / `npm test`（189）/ `npm run build` 成功

### 次に考えられる作業
1. オフラインデモでも勝利条件を選べるようにする
2. 結果画面で生存者一覧を出す（first_elimination 用）
3. 初期ライフのルーム設定 UI

---

## 2026-07-20 — ゲーム中ドーパミン演出計画

### 背景・目的
- 既存演出は宣言確定と結果に強い一方、入力から連続宣言までの盛り上がりの蓄積が弱いため、ゲーム中の短い報酬ループを計画化する
- プレイ内容を派手に祝いつつ、ルール・非公開情報・操作速度には影響させない

### 実施内容
1. `HEAT / RALLY / RAISE` による宣言継続・大幅宣言の段階演出を仕様化
2. 入力、手番、特殊能力、COYOTE 公開、プレイ内容に基づくレア決着の演出を整理
3. SFX、触覚、演出優先順位、設定・アクセシビリティ要件を定義
4. D0〜D4 の実装スライス、完了条件、テスト観点、成功指標を作成
5. backlog の UX-14 / UX-15 を planned にし、UX-17 を追加

### 主なパス変更
| パス | 内容 |
|------|------|
| `docs/gameplay-dopamine-plan.md` | ゲーム中演出計画の正本（新規） |
| `docs/backlog.md` | SFX・触覚の状態更新、UX-17 追加 |
| `docs/work-log.md` | 本セッションの記録 |

### 明示的にやっていないこと
- UI、CSS、ゲームロジック、Worker の実装変更
- SFX・画像などのアセット作成
- HEAT や RAISE の閾値確定（実プレイで調整予定）

### 確認結果
- 既存の第1〜3波演出、`resultDrama.ts`、UI リデザイン方針との役割分担を文書上で整理
- ランダム報酬や非公開情報に依存せず、演出を無効化しても情報欠落がない計画とした

### 次に考えられる作業
1. D0: 現在の FX 発火点を棚卸しし、共通分類と event identity を実装
2. D1: HEAT / RALLY / RAISE と入力フィードバックを実装
3. D2: 音量・ミュート対応の SFX 基盤を実装

## 2026-07-20 — 煽り動物アバター 5 体追加（コイ含む）

### 背景・目的
- アバター選択肢を増やし、煽り高めのキャラクターで卓のノリを強化したい

### 実施内容
1. **カタログ** — `AvatarAssetId` / `AVATAR_ASSETS` に 5 体追加（`koi` / `crow` / `peacock` / `hyena` / `cat`）。`AVATAR_COUNT` = 15（ワイヤ index 0..14）
2. **ポートレート** — 夜砂漠・金縁光スタイルで 5 体 WebP 生成 → `public/avatars/{id}.webp`（256×256）
3. **スタンプ** — 各 9 感情 × 5 = 45 枚 → `public/stamps/{id}/`。合計 15×9=135
4. **UI/docs** — Lobby 文言・README・backlog・design-polish-plan を 15 種に追随
5. **テスト** — catalog / roomLogic avatarIndex 境界を 15 前提に更新

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/localGame/avatarCatalog.ts` | 5 id + メタ |
| `public/avatars/{koi,crow,peacock,hyena,cat}.webp` | 新規ポートレート |
| `public/stamps/{koi,crow,peacock,hyena,cat}/**` | 各 9 感情 |
| `tests/localGame/avatarCatalog.test.ts` | COUNT=15 |
| `worker/roomLogic.test.ts` | index 14 有効 / 15 無効 |
| `src/views/LobbyView.vue` | カタログ 15 種 |
| `public/avatars/README.md` / `public/stamps/README.md` | 件数更新 |
| `docs/backlog.md` / `docs/design-polish-plan.md` | 15 種反映 |

### 明示的にやっていないこと
- デモ bot の差し替え（従来どおり owl/kit/wolf）
- ブランド `coyote` スタンプの動物差分
- ヘルプ本文のカタログ数更新
- 本番デプロイ

### 確認結果
- 15 アバター + 135 スタンプ欠落なし（いずれも 256×256 WebP）
- `avatarCatalog` / `stamps` / `roomLogic` テスト緑

### 次に考えられる作業
1. ヘルプに「アバター 15 種・スタンプは自分のキャラ姿」を追記
2. 煽り系の表示名をさらに尖らせる案（例: コイ→「登竜門」など）は任意
3. ローカルデモ bot に新キャラを混ぜる

---

## 2026-07-20 — ドーパミン D0（計測と共通モデル）

### 背景・目的
- `docs/gameplay-dopamine-plan.md` の D0 を実装し、HEAT / RALLY / RAISE と二重発火防止の土台を純関数で固める
- 既存 cut-in / 中央宣言 FX と重複する判定経路を増やさず、同じ公開履歴から同じ分類が得られるようにする

### 実施内容
1. **FX 発火点の棚卸し** — 宣言 / cut-in / COYOTE / ROUND / 手番 / 時計 / 結果などを `src/utils/bidDrama.ts` 先頭コメントに一覧化
2. **純関数** — `heatLevel` / `rallyCount` / `shouldShowRally` / `classifyRaise` / `raiseTier` / `isDoubleRaise` / `classifyRoundBidDrama`（閾値定数付き）
3. **共通イベント型** — `DramaEvent` / `DramaEventKind`、履歴からの `dramaEventForLatestBid`
4. **event identity** — `makeDramaEventId` + ヘルパ ID、`createDramaEventDeduper`（初回のみ `tryConsume`）
5. **既存 intensity ブリッジ** — `raiseIntensityFromTier` で wave-3 cut-in CSS と接続（`resultDrama.raiseIntensity` は維持）
6. **境界値テスト** — `tests/utils/bidDrama.test.ts`（HEAT / RALLY / RAISE / double / 履歴 / dedupe）
7. 計画・backlog を D0 完了に追随
8. **ついで** — アバター 15 種化でズレていた `resumeStorage` クランプ期待値（9→14）を修正

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/utils/bidDrama.ts` | 新規: 分類・イベント型・identity |
| `tests/utils/bidDrama.test.ts` | 境界値・dedupe テスト |
| `tests/online/resumeStorage.test.ts` | max avatar index 14 に追随 |
| `docs/gameplay-dopamine-plan.md` | D0 完了メモ |
| `docs/backlog.md` | UX-17 に D0 済 |
| `docs/work-log.md` | 本セッション |

### 明示的にやっていないこと
- UI 接続（HEAT 表示、RALLY バッジ、NICE/BIG/WILD ラベル）→ D1
- `useGameSession` の Date.now key を identity に置換 → D1 以降
- SFX / 触覚 / COYOTE シーケンス統合 → D2–D4
- ルールエンジン・Worker への演出状態追加（意図的になし）
- `raiseIntensity` 自体の破壊的変更（ブリッジで共存）

### 確認結果
- `npm test`（`bidDrama` 21 + 全スイート）緑
- `npm run typecheck` / `npm run lint` / `npm run build` 成功

### 次に考えられる作業
1. D1: HEAT 段階表現・RALLY・RAISE 拡張を UI に接続（identity dedupe 込み）
2. 既存 `playBidFx` / `CurrentBidDisplay` を `classifyRaise` 経路に寄せる
3. D2: SFX 基盤

## 2026-07-20 — ドーパミン D1（宣言ループ）

### 背景・目的
- `docs/gameplay-dopamine-plan.md` の D1 を実装し、D0 の HEAT / RALLY / RAISE 分類を UI に接続する
- 宣言操作をブロックせず、通常宣言は短く・大幅宣言だけ強く見せる

### 実施内容
1. **公開カウンタ** — local: `toGameView.roundBidCount`（bidHistory）。online: masked `roundBidCount` + 旧サーバ向け seats フォールバック
2. **セッション** — `useGameSession` で `classifyRaise` / `raiseIntensityFromTier` + `raiseCutInEventId` dedupe。`tableDrama` を layouts へ
3. **中央表示** — `CurrentBidDisplay` に HEAT chip・RALLY badge・NICE/BIG/WILD ラベル・double ring
4. **cut-in** — `BidDeclareCutIn` を tier 対応（タイトル / 修飾 ×2 RAISE）
5. **席間光** — `RallyTrail` + `PlayerCircle`（lastBidder → currentTurn）
6. **入力** — `BidControls` ステップ上下スライド + 宣言ボタン任意チャージ（hold のみ、確定は即時）
7. **卓縁 CSS** — `game-table-felt--heat-*`、reduced-motion で移動系を抑制
8. **ヘルプ** — RALLY/HEAT は演出で倍率ではない旨を追記
9. テスト・docs 追随

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/utils/bidDrama.ts` | ラベル純関数 |
| `src/composables/useGameSession.ts` | classifyRaise 経路・dedupe・tableDrama |
| `src/components/game/CurrentBidDisplay.vue` | HEAT/RALLY/RAISE UI |
| `src/components/game/BidDeclareCutIn.vue` | tier タイトル |
| `src/components/game/BidControls.vue` | チャージ・ステップ |
| `src/components/game/RallyTrail.vue` | 席間光（新規） |
| `src/components/game/PlayerCircle.vue` | trail 接続 |
| `src/mappers/toGameView.ts` / `onlineToGameView.ts` | roundBidCount 等 |
| `worker/maskedView.ts` / `src/online/protocol.ts` | wire 公開カウンタ |
| `src/styles/main.css` | heat/rally/trail CSS |
| `docs/gameplay-dopamine-plan.md` / `backlog.md` | D1 完了 |

### 明示的にやっていないこと
- SFX / 触覚（D2 / D4）
- COYOTE シーケンス統合・レア決着（D3）
- ルールエンジンへの演出状態混入（意図的になし）
- 演出プリセット設定 UI（ひかえめ / WILD）

### 確認結果
- `npm test` 214 緑 / `typecheck` / `lint` / `build` 成功

### 次に考えられる作業
1. D2: SFX 基盤（音量・ミュート・カテゴリ優先）
2. 実プレイで HEAT 閾値・RALLY 尺を調整
3. 10人モックで trail 負荷確認

## 2026-07-20 — ドーパミン D2（SFX）

### 背景・目的
- `docs/gameplay-dopamine-plan.md` の D2 を実装し、音量・ミュート・カテゴリ優先の SFX 基盤をゲーム中イベントへ接続する
- 外部音声アセットなしで手続き音（Web Audio）により、OFF 時は再生しない・非公開情報を漏らさない

### 実施内容
1. **基盤** — `src/audio/*`（types / settings / policy / synth / engine）。localStorage `wc:sfxEnabled` / `wc:sfxVolume`
2. **ポリシー** — 優先度 1=COYOTE/勝敗 … 4=入力/心音、同 ID クールダウン、上位 duck、タブ非表示・未 unlock は no-op
3. **接続** — 入力 tick、宣言着弾（HEAT/RAISE ピッチ）、手番、特殊能力、COYOTE、カード公開、結果 slam/勝敗、時計 urgent pulse
4. **UI** — Home 音量スライダ + ON/OFF、GameHeader ミュート、`useSfxSettings`
5. **ヘルプ** — 操作タブに効果音の説明
6. **テスト** — `tests/audio/sfxSettings|sfxPolicy|sfxEngine.test.ts`
7. plan / backlog（UX-14 done、UX-17 を D2 済）を追随

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/audio/*` | SFX 基盤（新規） |
| `src/composables/useSfxSettings.ts` | 設定 UI 用 composable |
| `src/components/game/BidControls.vue` | 入力 tick |
| `src/components/game/CurrentBidDisplay.vue` | 宣言着弾 + ピッチ |
| `src/composables/useGameSession.ts` | 手番 / 特殊能力 |
| `src/composables/useChallengeReveal.ts` | COYOTE / カード |
| `src/views/ResultView.vue` | slam / 勝敗 |
| `src/components/game/TurnClockDisplay.vue` | urgent pulse |
| `src/components/game/GameHeader.vue` / `HomeView.vue` | ミュート・音量 |
| `tests/audio/*` | 単体テスト |
| `docs/gameplay-dopamine-plan.md` / `backlog.md` | D2 完了 |

### 明示的にやっていないこと
- 外部 wav/mp3 アセット・BGM
- 演出プリセット（ひかえめ / WILD）UI
- COYOTE シーケンス尺統合（D3）
- 触覚（D4）
- ルールエンジンへの演出状態追加

### 確認結果
- `npm test` 234 緑 / `typecheck` / `lint` / `build` 成功

### 次に考えられる作業
1. D3: COYOTE 解放シーケンスとレア決着のタイミング統合
2. 実プレイで音量・ピッチ・クールダウンを調整
3. D4: 触覚（初期 OFF）

## 2026-07-20 — ドーパミン D3（COYOTE シーケンス + レア決着）

### 背景・目的
- `docs/gameplay-dopamine-plan.md` の D3 を実装し、COYOTE 発動から合計 slam・勝敗までを一本の解放シーケンスにする
- PERFECT / CLUTCH / WILD REVERSAL / LAST SECOND / SURVIVED / MAX HEAT を公開情報のみで接続
- 同一チャレンジの二重再生を防ぎ、スキップ・再接続・タブ非表示では最終状態へ収束させる

### 実施内容
1. **レア分類** — `classifyRareTags` / `isWildReversal` / `naiveNumberSum` / `preSlamHoldMs` 等（`resultDrama.ts`）
2. **セッション凍結** — `coyoteDramaContext.ts`（roundBidCount・LAST SECOND・sequence flags + module deduper）
3. **COYOTE FSM** — `useChallengeReveal`: silence 250ms → cut-in → 札 stagger。dedupe で一度だけ。hidden / remount は snap
4. **SFX** — `silenceSfx` で下位音を duck（COYOTE 前）
5. **LAST SECOND** — オンライン時計を 200ms サンプルし、宣言着弾時の残り ≤1s を記録
6. **結果** — `ResultView`: calc 後 hold（exact/clutch 長め）→ slam。レアチップ・confetti 強化・SURVIVED ハート再点灯。skip は最終合計/勝敗/ライフへ
7. **ヘルプ / docs** — helpContent・plan・backlog 追随
8. テスト — レア境界を `resultDrama.test.ts` に追加

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/utils/resultDrama.ts` | レアタグ・尺・confetti 拡張 |
| `src/utils/coyoteDramaContext.ts` | セッション凍結（新規） |
| `src/composables/useChallengeReveal.ts` | silence / dedupe / snap |
| `src/composables/useGameSession.ts` | LAST SECOND サンプル・reset |
| `src/views/ResultView.vue` | hold / レア UI / once-only |
| `src/audio/sfxEngine.ts` | `silence()` |
| `src/styles/main.css` | rare-tag / slam variants |
| `tests/utils/resultDrama.test.ts` | D3 境界 |
| `docs/gameplay-dopamine-plan.md` / `backlog.md` | D3 完了 |

### 明示的にやっていないこと
- 触覚（D4）
- 演出プリセット（ひかえめ / WILD）UI
- LAST SECOND のサーバ同期（クライアント時計サンプルのみ）
- ルールエンジン / Worker への演出フィールド追加

### 確認結果
- `npm test` 244 緑 / `typecheck` / `lint` / `build` 成功

### 次に考えられる作業
1. D4: 触覚（初期 OFF）
2. 実プレイで hold 尺・silence・レア閾値を調整
3. LAST SECOND をサーバ snapshot に載せるか検討

## 2026-07-20 — ドーパミン D4（触覚フィードバック）

### 背景・目的
- `docs/gameplay-dopamine-plan.md` の D4 を実装し、手番 / WILD CALL / COYOTE / ライフ喪失に限定した Vibration API 触覚を追加する
- 初期 OFF・いつでも無効化・連続発火抑制・非対応端末は no-op

### 実施内容
1. **基盤** — `src/haptics/*`（types / settings / policy / engine）。localStorage `wc:hapticEnabled`（初期 OFF）
2. **ポリシー** — 対応端末ガード、タブ非表示、ID 別クールダウン
3. **接続** — 手番（`useGameSession`）、WILD CALL のみ（`CurrentBidDisplay`）、COYOTE（`useChallengeReveal`）、自分のライフ喪失（`ResultView` + `selfIsLoser`）
4. **UI** — Home トグル、GameHeader 📳、`useHapticSettings`
5. **ヘルプ / docs** — helpContent・plan・backlog・ui-mock 追随
6. **テスト** — `tests/haptics/hapticSettings|hapticPolicy|hapticEngine.test.ts`

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/haptics/*` | 触覚基盤（新規） |
| `src/composables/useHapticSettings.ts` | 設定 UI 用 composable |
| `src/composables/useGameSession.ts` | 手番 haptic |
| `src/components/game/CurrentBidDisplay.vue` | WILD CALL haptic |
| `src/composables/useChallengeReveal.ts` | COYOTE haptic |
| `src/views/ResultView.vue` | ライフ喪失 haptic |
| `src/views/HomeView.vue` / `GameHeader.vue` | トグル UI |
| `tests/haptics/*` | 単体テスト |
| `docs/gameplay-dopamine-plan.md` / `backlog.md` | D4 / UX-15 / UX-17 done |

### 明示的にやっていないこと
- 宣言確定の毎回振動（通常 bid_land）— D4 は WILD に限定
- 演出プリセット（ひかえめ / WILD）UI
- 実機 iOS 代替（Core Haptics 等は非対応のまま no-op）
- 閾値・粒子数の大規模再調整（実プレイチューニングは継続可）

### 確認結果
- `npm test` 262 緑 / `typecheck` / `lint` / `build` 成功

### 次に考えられる作業
1. 実プレイで振動パターン・クールダウンを調整
2. UX-16 席ごと持ち時間表示
3. HOLD-5 本番デプロイ（ユーザー確認後）

## 2026-07-20 — ヘルプ／山札 UI を盤面カード（BidCard）に統一

### 背景・目的
- ヘルプの特殊札・数字サンプルが独自 `.help-face` で、ゲーム盤面の `BidCard` と見た目がズレていた
- ロビー山札設定・対局中の山札情報モーダルも簡易タイルのままだったので、盤面と同じカード表現に揃える

### 実施内容
1. **HelpModal** — 特殊札・数字サンプルを `BidCard`（compact）で表示。独自 CSS を削除
2. **helpContent** — `HELP_NUMBER_SAMPLES` を追加（+20 / +5 / 0 / -5 / -10）
3. **DeckSettingsPanel** — プレビュー扇・一覧・編集行の面をすべて `BidCard` に置換
4. **DeckInfoModal** — 同様に `BidCard` 化。`half` 特殊を SPECIAL_ROWS / 合計に含める

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/components/common/HelpModal.vue` | BidCard 利用・help-face CSS 削除 |
| `src/data/helpContent.ts` | 数字サンプル定数 |
| `src/components/lobby/DeckSettingsPanel.vue` | BidCard 統一 |
| `src/components/game/DeckInfoModal.vue` | BidCard 統一・half 対応 |

### 明示的にやっていないこと
- 結果画面の `RevealCardTile`（SVG 付き公開演出）の BidCard 化 — 結果専用のまま
- カード寸法トークンの再設計（compact 既存サイズを利用）

### 確認結果
- `npm run typecheck` / `lint` / `build` 成功

### 次に考えられる作業
1. 結果公開タイルと盤面タイルのビジュアル差をどこまで寄せるか検討
2. 実機でヘルプ／ロビーのカード密度を確認

## 2026-07-20 — 0 捨て札→山札IN カード面の再デザイン

### 背景・目的
- 特殊0（捨て札ミックス）が通常の数字0と同じ薄いゴールド面で紛らわしかった
- 「捨札混」表記も意味が伝わりにくかった

### 実施内容
1. **面デザイン** — 暗いカッパー枠 + 循環矢印グリフ + 大「0」+ バッジ「山IN」
2. **BidCard / RevealCardTile / CSS** を同期（盤面・ヘルプ・山札・結果）
3. ヘルプ名・山札ヒント文言を「捨て札→山札IN」寄りに調整

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/components/game/BidCard.vue` | zero_mix 面 |
| `src/components/game/RevealCardTile.vue` | zero_mix 面 |
| `src/styles/main.css` | zeromix 色・glyph・badge |
| `src/data/helpContent.ts` ほか | 表示名ヒント |

### 確認結果
- build 成功

## 2026-07-20 — 場のカード説明（hover / tap）

### 背景・目的
- 場に出ている他プレイヤーの札の効果を、ホバーまたはタップですぐ確認したい
- 自分の札（おでこ・mystery）は引き続き非公開のままにする

### 実施内容
1. `describeCardFace` で面ラベル→短い名前・効果文を解決（特殊札 + 数字）
2. `BidCard` にホバー（fine pointer）/ タップ・クリックで Teleport ポップオーバー
3. mystery は「非公開」のみ表示（札の中身は出さない）
4. 外側タップ・Esc・スクロール位置追従

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/data/cardDescriptions.ts` | 説明ルックアップ |
| `src/components/game/BidCard.vue` | ツールチップ UI |
| `tests/data/cardDescriptions.test.ts` | 単体テスト |

### 明示的にやっていないこと
- 結果画面 `RevealCardTile` への同機能
- ヘルプ本文への操作説明追記

### 確認結果
- `vitest` cardDescriptions / typecheck / lint / build 成功

### 次に考えられる作業
1. 実機（モバイルカルーセル）でポップオーバー位置を確認
2. 結果公開タイルにも同様の説明を足すか検討

## 2026-07-20 — カード説明 tooltip のモバイル見切れ修正

### 背景・目的
- スマホで場カードの説明ポップオーバーが画面端で見切れていた

### 実施内容
1. `translate(-50%)` 中心配置をやめ、実測サイズで left/top を計算
2. visualViewport + 余白で上下左右をクランプ
3. 上側が狭いとき（カルーセル席）は下側表示を優先
4. 長い文言は折り返し（`overflow-wrap`）

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/components/game/BidCard.vue` | placePopover を viewport クランプに変更 |

### 確認結果
- typecheck / lint 成功

## 2026-07-20 — ヘッダ整理（設定 / 説明）

### 背景・目的
- ゲームヘッダがアイコン連打でごちゃついていた
- 接続・ルーム番号・ラウンド数は常時表示不要

### 実施内容
1. **GameHeader** — 左はロゴのみ。右は「設定」「説明」「退出」
   - 設定: 効果音 ON/OFF + 音量、触覚 ON/OFF
   - 説明: 遊び方・ルール / この対戦の山札
2. **Lobby** — 接続チップをヘッダから削除（切断バナーは維持）。ヘルプを「説明」ラベルに
3. **Result** — ルーム番号・ラウンドのヘッダチップを削除
4. `docs/ui-mock.md` をヘッダ契約に合わせて更新

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/components/game/GameHeader.vue` | メニュー化・メタチップ削除 |
| `src/components/game/GameDesktopLayout.vue` | 不要 props 削除 |
| `src/components/game/GameMobileLayout.vue` | 同上 |
| `src/views/LobbyView.vue` / `ResultView.vue` | ヘッダ簡略化 |
| `docs/ui-mock.md` / `docs/work-log.md` | 文書 |

### 明示的にやっていないこと
- ホーム画面の効果音 UI のメニュー化
- 切断バナー自体の削除（切断時のみ表示）

### 確認結果
- typecheck / lint / build 成功

### 次に考えられる作業
1. 実機でドロップダウンのタップターゲット・見切れを確認
2. ホームの効果音/触覚も同様の「設定」まとまりに寄せるか検討

## 2026-07-20 — ヘッダ背景を不透明に

### 実施内容
- `AppHeader`: `bg-night-900/90 backdrop-blur` → ソリッド `bg-night-900`
- `GameHeader` 設定/説明メニューも同様に不透明化

### 確認結果
- 見た目の透過・ぼかしをヘッダ周りから外した

## 2026-07-20 — HEAT ラベルの助言感を除去（DANGER/WILD → BLAZING/OVERDRIVE）

### 背景・目的
- 中央宣言の HEAT chip「DANGER」「WILD」が、合計リスクのヒント／チャレンジ誘導に聞こえるとの指摘
- 実態は宣言連続回数のみ（合計との比較なし）。文言を卓の盛り上がり寄りに直す

### 実施内容
1. `heatStageLabel`: danger → `BLAZING`、wild → `OVERDRIVE`
2. 内部キー（`danger`/`wild`）と CSS クラスは据え置き（表示文言のみ変更）
3. ユニットテスト・`docs/gameplay-dopamine-plan.md` を同期

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/utils/bidDrama.ts` | heatStageLabel 文言 |
| `tests/utils/bidDrama.test.ts` | 期待値 |
| `docs/gameplay-dopamine-plan.md` | HEAT 表と方針注記 |
| `docs/work-log.md` | 本エントリ |

### 明示的にやっていないこと
- RAISE の `WILD CALL`（強気宣言の称賛ラベル。HEAT とは別）の改名
- 色・卓縁 FX の閾値や内部 heat id のリネーム

### 確認結果
- `npx vitest run tests/utils/bidDrama.test.ts` — 23 passed

### 次に考えられる作業
1. WILD CALL も助言に聞こえるかプレイ感で確認
2. 必要なら内部 id も blazing/overdrive に揃える

## 2026-07-20 — コヨーテ中に卓盤面が切り替わるのを修正

### 背景・目的
- コヨーテ後、カットインの裏で盤面が切り替わって見える指摘
- 原因: `coyoteBanner` が `cutInVisible` 中だけ null になり、手札クリア済みの通常卓に戻っていた

### 実施内容
1. `useChallengeReveal` の `coyoteBanner` をカットイン中も維持（公開パネルを下に固定）
2. シーケンス: 通常卓 →（silence から）公開パネル固定 → カットインオーバーレイ → カードめくり

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/composables/useChallengeReveal.ts` | cutIn 中も coyoteBanner を返す |
| `docs/work-log.md` | 本エントリ |

### 明示的にやっていないこと
- エンジン側の hands クリアタイミング変更
- カットインの不透明度・演出調整

### 確認結果
- cutIn 中も coyoteBanner が維持されるよう修正。関連 unit は pass

### 次に考えられる作業
1. 実機でカットイン中に裏がチラつかないか確認
2. silence 開始時の通常卓→公開パネル切替をクロスフェードにするか検討

## 2026-07-20 — ターン時計を場の宣言の上へ移動

### 背景・目的
- 残り時間タイマーがヘッダ下のステータス帯にあり、視線が分散して分かりにくかった
- 場の中心である「現在の宣言」の直上に置き、ゲームの注目点と一緒に読めるようにする

### 実施内容
1. PC / モバイルとも `TurnClockDisplay` をステータス帯から外し、`CurrentBidDisplay`（現在の宣言）の直上へ配置
2. 中央配置用に `prominent` チップ見た目を追加（自手番・緊急時の色分けを強化）
3. ステータス帯は paceHint / 宣言人数などだけ残す

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/components/game/TurnClockDisplay.vue` | `prominent` チップスタイル |
| `src/components/game/GameDesktopLayout.vue` | 時計を卓中央・宣言上へ |
| `src/components/game/GameMobileLayout.vue` | 同上（宣言パネル内） |
| `docs/work-log.md` | 本エントリ |

### 明示的にやっていないこと
- 時計のロジック・閾値・SFX 変更
- プレイヤー席ごとの個別残り時間表示

### 確認結果
- `npm run typecheck` pass

### 次に考えられる作業
1. 実機で宣言 FX（HEAT / 宣言バッジ）と時計チップの重なりを確認
2. 緊急時の視認性が足りなければサイズや位置を微調整

## 2026-07-20 — ターン時計の見た目強化

### 背景・目的
- 宣言上に移したタイマーをもっとかっこよく見せたい

### 実施内容
1. `TurnClockDisplay` を円形プログレスリング + Cinzel 数字 + TIME キャプションのガラスピルに刷新
2. 持ち時間 / 毎ターン時間を分けて表示（temp はティール系）
3. 自手番・緊急（≤10s）・クリティカル（≤5s）で色・グロー・パルスを切替
4. 残り割合リングは `bankAtTurnStart + turnBonus` 基準でドレイン
5. `prefers-reduced-motion` でアニメ無効

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/components/game/TurnClockDisplay.vue` | リング付き UI 再設計 |
| `src/styles/main.css` | `.turn-clock*` スタイル / reduced-motion |
| `docs/work-log.md` | 本エントリ |

### 明示的にやっていないこと
- 時計ロジック・閾値・SFX 変更
- 席ごとの個別残り表示

### 確認結果
- `npm run typecheck` pass

### 次に考えられる作業
1. 実機で宣言 FX とリングの重なり・サイズ感を確認
2. 絵文字の代わりに独自 SVG アイコンにするか検討

---

## 2026-07-20 — 画面日本語の自然化

### 背景・目的
- 画面に出る日本語を、翻訳調・辞書形・ジャーゴン寄りの表現から、プレイヤー向けの自然な口調にそろえる

### 実施内容
1. **操作・結果 UI**
   - 制限時間説明の「一時時間」→「ターン時間」
   - 結果画面の「失い切った」「みんなの札（もう一度）」などを自然な言い回しに
   - 特殊能力ヒント（R1回 等）・カットイン文言・席ステータス「済」→「宣言済」
2. **対戦ログ / サーバー文言**
   - 「がセイム」「がチェンジ」→「がセイムした」「がチェンジした」
   - 宣言ログの空白・スキル表記、時間切れメッセージを文として整える
3. **ヘルプ・カード説明・スタンプ**
   - 特殊札名「捨て札→山札IN」→「山に戻す（0）」
   - スタンプラベル（笑う/燃える 等）をスタンプらしい言い回しに
   - helpContent / errorMessages / ホーム・ロビーの軽い言い回し調整

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/views/*` / `src/components/**` | 画面文言 |
| `src/data/helpContent.ts` / `cardDescriptions.ts` | ヘルプ・カード説明 |
| `src/utils/resultDrama.ts` / `src/online/*` | 判定文・エラー・スタンプ |
| `worker/GameRoom.ts` / `roomLogic.ts` / `types.ts` | サーバー側イベント・エラー文言 |
| `docs/work-log.md` | 本エントリ |

### 明示的にやっていないこと
- 英語演出ラベル（RALLY / PERFECT 等）の日本語化
- ルール本体や domain ロジックの変更
- ドキュメント（docs 仕様書）全文のリライト

### 確認結果
- `npx vitest run` 全 266 件 pass

### 次に考えられる作業
1. 実プレイでログ・結果・ロビーの口調を最終確認
2. 必要なら英語演出ラベルに日本語サブタイトルを足す

## 2026-07-20 — 本番 PWA 更新が反映されない問題

### 背景・目的
- 本番でデザイン変更が強制リロードしないと見えない（通常リロード・再訪問でも古い見た目のまま）

### 実施内容
1. **原因** — `registerType: autoUpdate` でも、デフォルトの `registerSW.js` は SW 登録のみで、新 SW 有効化時のページリロードが無い。CDN が `sw.js` を長くキャッシュすると更新検知自体も遅れる
2. **クライアント** — `src/pwa.ts` で `virtual:pwa-register` を使い、更新検知時に自動リロード。フォーカス / 5 分間隔で `registration.update()`
3. **ビルド** — `injectRegister: false`、workbox に `skipWaiting` / `clientsClaim` / `cleanupOutdatedCaches` を明示
4. **Pages** — `public/_headers` で `index.html` / `sw.js` / workbox を `no-cache`、hashed assets は長期 cache

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/pwa.ts` | SW 登録・更新ポーリング |
| `src/main.ts` | `setupPwa()` 呼び出し |
| `vite.config.ts` | injectRegister / workbox フラグ |
| `env.d.ts` | `vite-plugin-pwa/client` 型 |
| `public/_headers` | Cloudflare Pages キャッシュ制御 |
| `docs/deploy.md` | §5.1b 更新メモ |

### 明示的にやっていないこと
- 対戦中だけリロードを遅らせる UI（デプロイ後 1 回の自動リロードは許容）
- 既存端末の SW をサーバから強制破棄（初回だけユーザー側の強制リロードが必要な場合あり）
- 本番へのデプロイ自体

### 確認結果
- `npm run typecheck` / `npm run build` 成功
- `dist/sw.js` に `skipWaiting` / `clientsClaim` / `cleanupOutdatedCaches`
- `dist/_headers` コピー確認、`registerSW.js` は生成されない（手動登録）

### 次に考えられる作業
1. Pages にこの `dist` をデプロイ
2. 既に本番を開いている端末は 1 回だけ強制リロード or SW Unregister
3. 以降のデプロイで自動更新されるか確認

## 2026-07-20 — ネコアバターがリンク切れになる問題

### 背景・目的
- 本番でネコ（`/avatars/cat.webp`）がリンク切れ。ハードリロードすると一瞬だけ見える → SW / ブラウザの古いキャッシュ（追加前の 404 や stale precache）が疑わしい

### 実施内容
1. **アバター / スタンプを SW precache から除外**（`globIgnores`）し、`NetworkOnly` で常にネットワークへ
2. **URL に `?v=` ビルド版**（`__WC_ASSET_VERSION__`）を付与し、古いキャッシュキーを迂回
3. **PlayerAvatar** — 読み込み失敗時に 1 回だけタイムスタンプ付きでリトライしてから絵文字へフォールバック

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/config/assetVersion.ts` | `withAssetVersion` |
| `src/localGame/avatarCatalog.ts` / `src/online/stamps.ts` | `?v=` 付き URL |
| `vite.config.ts` | define / globIgnores / NetworkOnly |
| `src/components/game/PlayerAvatar.vue` | エラー時 1 回リトライ |
| `tests/**` | パス assertion を `?v=` 対応 |

### 明示的にやっていないこと
- 画像ファイル自体の差し替え（本番の cat.webp は正常な WebP）
- 本番デプロイ

### 確認結果
- `npm run typecheck` / `npm test`（267）/ `npm run build` 成功
- precache 185 → 35 エントリ（avatars/stamps 除外）

### 次に考えられる作業
1. Pages へデプロイ
2. 既端末は 1 回リロードで新 JS（`?v=` URL）が効くことを確認

---

## 2026-07-20 — iOS バグ3件（ルームID入力 / ダブルタップ拡大 / 特殊能力閉じる）

### 背景・目的
- iOS ユーザ報告:
  1. ルームIDを入力できない
  2. ダブルタップすると拡大する
  3. 特殊能力が閉じにくい（閉じるボタンがほしい）

### 実施内容
1. **ルームコード入力（HomeView）**
   - IME 変換中は正規化しない（`isComposing` / `compositionend`）
   - 全角英数 → 半角、制御値と DOM を同期（iOS controlled-input 対策）
   - `autocapitalize=characters` / `autocorrect=off` / `lang=en` / `pattern`
2. **フォーム文字サイズ** — `.field` を `text-base`（16px）に。iOS のフォーカス時ズームを抑制
3. **ダブルタップ拡大** — `touch-action: manipulation` を html/body と interactive 要素に付与（ピンチズームは維持）
4. **特殊能力パネル（BidControls・mobile）** — 展開時に明示的な「閉じる」をヘッダ＋フッタに配置

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/views/HomeView.vue` | ルームコード入力の iOS 対策 |
| `src/styles/main.css` | touch-action / field 16px |
| `src/components/game/BidControls.vue` | 閉じるボタン・パネル統合 |
| `docs/work-log.md` / `docs/backlog.md` | 本エントリ |

### 明示的にやっていないこと
- viewport の `maximum-scale=1` / `user-scalable=no`（a11y のため touch-action を優先）
- ルームコード用カスタムキーボード
- iPhone 実機での手動確認

### 確認結果
- `npm run typecheck` / `npm run lint` 成功

### 次に考えられる作業
1. iPhone Safari 実機でホームのコード入力・ダブルタップ・特殊能力の開閉を確認
2. まだ入力が不安定なら、仮想キーボード用の文字パッドを検討

---

## 2026-07-20 — iOS チャット入力フォーカス時ズーム

### 背景・目的
- 追加報告: チャット入力時に画面が拡大する（iOS Safari の 16px 未満 input フォーカスズーム）

### 実施内容
1. **ChatPanel** — 入力を常時 `text-base`（16px）。compact でも `text-xs` をやめる
2. **global base** — テキスト系 input / textarea / select に `font-size: max(16px, 1em)` の下限（range 等は除外）

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/components/game/ChatPanel.vue` | チャット input 16px |
| `src/styles/main.css` | テキスト入力の font-size 下限 |
| `docs/work-log.md` | 本エントリ |

### 明示的にやっていないこと
- 実機確認
- viewport の scale ロック

### 確認結果
- 静的変更のみ

### 次に考えられる作業
1. ロビー／ゲーム両方のチャットでフォーカス時ズームしないことを実機確認

---

## 2026-07-20 — ラウンド変更時に持ち時間をリセット

### 背景・目的
- 制限時間の持ち時間がゲーム全体で持ち越されていた
- ラウンドが変わったら持ち時間をフルに戻したい

### 実施内容
1. `RoomClock.forRound` で「どのラウンド分の持ち時間か」を保持
2. `syncClockAfterGameChange` で `game.round` が進んだら `resetMainBanks`（全員フル持ち時間）
3. `settleTurn` が `forRound` を落とさないよう修正
4. ロビー説明文・仕様メモを更新
5. `worker/turnClock.test.ts` にラウンド跨ぎリセットのテストを追加

### 主なパス変更
| パス | 内容 |
|------|------|
| `worker/turnClock.ts` | `forRound` / `resetMainBanks` / settle 保持 |
| `worker/roomLogic.ts` | ラウンド進行時に持ち時間リセット |
| `worker/turnClock.test.ts` | 単体テスト |
| `src/components/lobby/TimeControlPanel.vue` | 説明文 |
| `docs/phase1-multiplayer.md` / `docs/backlog.md` | 仕様メモ |

### 明示的にやっていないこと
- ローカル対戦への制限時間
- ヘルプ本文への追記
- ラウンド途中での持ち時間再充填オプション

### 確認結果
- `worker/turnClock.test.ts` 全パス

### 次に考えられる作業
1. ヘルプに制限時間（ラウンドごとリセット）を追記
2. 席ごと残り持ち時間表示（UX-16）

---

## 2026-07-20 — 実機 SP 真っ暗（黒画面）対策

### 背景・目的
- 実機スマートフォンで開くと画面が真っ暗になる報告

### 実施内容
1. **原因仮説** — 夜砂漠背景の多層 `radial-gradient`（30+）と多数の `backdrop-filter` が、モバイル GPU 合成で全面黒になることがある。チーム内でもスタンプ演出で blur を避けた経緯あり
2. **`.desert-bg` を mobile-first に簡略化** — 既定は 9 層程度。`min-width: 1024px` のみフル月/砂丘/星。サボテン疑似要素もデスクトップ限定
3. **`backdrop-filter` をタッチ端末で無効化** — `.panel` / ターン時計は fine-pointer のみ blur。`(hover: none), (pointer: coarse)` で utility の blur を一括 none
4. **ビューポート高さ** — `-webkit-fill-available` + `@supports (height: 100dvh)` で iOS の高さ取りこぼしを緩和
5. **起動シェル** — `index.html` に「読み込み中…」静的マークアップ。`main.ts` で boot 失敗時に再読み込み UI。`setupPwa` は throw しない

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/styles/main.css` | desert 簡略化 / blur 制限 / 高さ / coarse 向け kill |
| `index.html` | boot シェル + noscript |
| `src/main.ts` | try/catch + エラー表示 |
| `src/pwa.ts` | register 失敗を握りつぶし |
| `src/components/game/BidCard.vue` | tip の blur 削除（グローバル制御） |
| `docs/work-log.md` | 本エントリ |

### 明示的にやっていないこと
- 実機での目視確認（デプロイ後にユーザー確認が必要）
- デスクトップの見た目フルシーンは維持
- Playwright 実機エミュでの自動回帰（環境に Chromium 依存ライブラリ不足）

### 確認結果
- `npm run typecheck` / `npm run build` / `npm test`（269）成功
- ビルド CSS: mobile desert 8 radial / desktop 31 radial、`pointer:coarse` で backdrop none

### 次に考えられる作業
1. Pages へデプロイして iPhone / Android 実機でホーム・ロビー・ゲームを確認
2. まだ黒なら Safari リモートデバッグで JS エラー有無を確認
3. 必要なら PWA の自動リロードにクールダウンを追加

---

## 2026-07-20 — 手番表示を分かりやすく

### 背景・目的
- 「今誰の番か」が席チップや相対表示（あと N 人）だけでは拾いにくい、という UX 要望

### 実施内容
1. **ヘッダ直下の status 帯（`paceHint`）** — 入札中は常に手番者を名指し（`🦉 名前 の手番（あと N 人）` / `あなたの手番です`）。オンラインで「あと N 人」だけだった穴を埋める
2. **アバター** — 手番中に金色の「番」バッジ + 既存のターンリング
3. **席** — PC 席・SP カルーセルの手番ハイライト強化。ステータスチップ文言を「いまの番」に変更
4. **自分手番の帯** — 金系の強調色 + パルスドット（PC/SP 共通）
5. **中央宣言パネル** — `turnsUntilSelf === 0` のとき「あなたの手番」と明示

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/composables/useGameSession.ts` | `paceHint` が手番者名を常時出す |
| `src/components/game/PlayerAvatar.vue` | 「番」バッジ |
| `src/components/game/PlayerSeat.vue` / `MobilePlayerCarousel.vue` | 席ハイライト |
| `src/components/game/SeatContent.vue` | チップ文言 |
| `src/components/game/GameDesktopLayout.vue` / `GameMobileLayout.vue` | 帯の色分け |
| `src/components/game/CurrentBidDisplay.vue` | 自分手番ヒント |
| `src/styles/main.css` | バッジ CSS・reduced-motion |

### 明示的にやっていないこと
- 手番変更時のフルスクリーン cut-in
- 時計（ターンタイマー）UI の変更

### 確認結果
- `npm test` 269 件パス

### 次に考えられる作業
1. 実プレイで帯の文言が長すぎないか（長い表示名）を確認
2. 必要なら手番変更時に短い SFX 以外の視覚 flash を足す

---

## 2026-07-20 — SP 手番表示の強化

### 背景・目的
- PC 向け手番 UX のあと、「スマホでもわかりやすいとうれしい」という追加要望

### 実施内容
1. **席カルーセル上に固定「いまの番」行** — アバター＋名前＋チップ（スクロールで席が流れても残る）
2. **中央宣言パネル** — `turnCaption`（いま / あなた）を数字の上に表示。自分手番以外は「あと N 人」も併用
3. **ヘッダ直下帯** — SP は 2 段（手番文言を太字 + 宣言数はサブ行）
4. **チャット/ログ開閉時** — ミニ操作バー上にも「いまの番」を残す

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/components/game/GameMobileLayout.vue` | turnPlayer / turnCaption・帯・ミニドック |
| `src/components/game/MobilePlayerCarousel.vue` | 固定手番サマリー |
| `src/components/game/CurrentBidDisplay.vue` | turnCaption / isSelfTurn |

### 明示的にやっていないこと
- PC レイアウトの追加変更（前回分で十分）
- 手番 cut-in 演出

### 確認結果
- `npm run typecheck` / `npm test`（269）成功

### 次に考えられる作業
1. 実機で縦の詰まり（帯＋カルーセル＋パネル）を確認し、必要なら帯を薄くする

---

## 2026-07-20 — リバース時「あと N 人」バグ修正

### 背景・目的
- リバース後、手番ヒントの「あなたまであと N 人」が席順 +1 固定で計算されており、実際の進行方向と食い違っていた

### 実施内容
1. `computeTurnsUntilSelf` に `turnDirection` を渡し、−1 のときは席順逆方向でステップ数を数える
2. ローカル mapper（`toGameView`）と Worker masked view の両方を修正
3. 正方向・逆方向のユニットテストを追加

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/mappers/toGameView.ts` | `turnDirection` 対応 |
| `worker/maskedView.ts` | 同上 |
| `tests/mappers/toGameView.test.ts` | reverse ケース |
| `worker/maskedView.test.ts` | reverse ケース + payload 検証 |

### 明示的にやっていないこと
- ショット後の「指名で飛んだ次手番」以外の経路予測（現状どおり現在手番＋方向のみ）
- UI 文言の変更

### 確認結果
- `npm test` 272 件パス

### 次に考えられる作業
1. 実プレイでリバース直後の帯・宣言パネルの「あと N 人」を確認

---

## 2026-07-20 — 毎ラウンド席替え + ランダム先手

### 背景・目的
- ホスト（参加順先頭）が常に先手になるのをやめたい
- 毎ラウンド席を入れ替えて手番の並びを変える

### 実施内容
1. `doStartGame`: 席シャッフル後、生存席からランダムに先手
2. `doStartRound`: 毎ラウンド席シャッフル。直前チャレンジの敗者（生存）が先手、いなければ生存者からランダム
3. `docs/game-rules.md` / `phase1-multiplayer.md` / help 基本ルールを更新
4. 席順前提のテストを `pinSeats` または動的先手参照に修正。席替え・ランダム先手の単体テストを追加

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/domain/game/engine.ts` | `reshuffleSeats`、開始・ラウンド開始のランダム／席替え |
| `docs/game-rules.md` | 席替え・ランダム先手の確定表 |
| `docs/phase1-multiplayer.md` | start 時の seat 説明 |
| `src/data/helpContent.ts` | HELP_BASICS に一文 |
| `tests/domain/game/engine.test.ts` | ランダム先手・席替えテスト |
| `tests/domain/game/extraRules.test.ts` | `pinSeats` で固定リング |

### 明示的にやっていないこと
- ロビー一覧の表示順シャッフル（対戦中の game.seat のみ）
- 席替えアニメーション UI
- 敗者先手ルールの撤廃（席替え後も敗者から開始）

### 確認結果
- `npm test` 274 件パス

### 次に考えられる作業
1. ラウンド開始時に席が変わったことが分かる UI 演出
2. 実プレイで先手偏りがないか確認

---

## 2026-07-20 — 山札残枚数の表示

### 背景・目的
- ゲーム中に山札の残り枚数を見せたい
- ラウンド間で山がフルリセットされるなら不要だが、実装は **リセットしない**（手札→捨て札、切れ時に捨て札を戻す）ため残枚表示は意味がある

### 実施内容
1. `GameRoomMock.deckRemaining` を追加。local `toGameView` / online `MaskedGamePayload` から `state.deck.length` を公開
2. ステータス帯に「山札 N」チップ（タップで `DeckInfoModal`）
3. `DeckInfoModal` に「いまの山札・残り N 枚」を追加（構成合計と区別）

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/types/game.ts` | `deckRemaining` |
| `src/mappers/toGameView.ts` / `onlineToGameView.ts` | マッピング |
| `worker/maskedView.ts` / `src/online/protocol.ts` | wire に `deckRemaining` |
| `src/components/game/Game*Layout.vue` | ステータス帯チップ |
| `src/components/game/DeckInfoModal.vue` | 残枚ハイライト |
| `src/data/mockGame.ts` | mock 値 |
| tests | mapper / maskedView |

### 明示的にやっていないこと
- 捨て札枚数の表示
- 山札切れ直前の警告演出
- ヘルプ本文への追記

### 確認結果
- mapper / maskedView 単体テストパス
- `npm run typecheck` パス

### 次に考えられる作業
1. 残枚が少ないときの視覚強調
2. 捨て札枚数も出して「次シャッフルまで」感を出す

---

## 2026-07-20 — 対戦ログの流れ・相対時刻

### 背景・目的
- 対戦ログとチャットで時系列の向きが逆（ログは新しいものが上、チャットは下）
- ログの時刻が常に「たった今」のまま進まない（push 時の固定文字列）

### 実施内容
1. `EventLogItem.timeLabel` をやめ、`ts`（epoch ms）を保持。UI で相対表示
2. local / online の `pushLog` を末尾追加（古い→新しい）に変更。上限は `slice(-MAX_LOG)`
3. `EventLog.vue`: チャット同様に新着で下端スクロール。30 秒ごとに now を更新して「N分前」へ進める
4. `formatRelativeTimeJa` ユーティリティ + 単体テスト
5. mock ログを時系列（古い→新しい）に並べ替え

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/types/game.ts` | `timeLabel` → `ts` |
| `src/utils/relativeTime.ts` | 相対時刻（ja） |
| `src/stores/localGame.ts` / `onlineGame.ts` | append + `ts` |
| `src/components/game/EventLog.vue` | 動的ラベル・スクロール |
| `src/data/mockGame.ts` | 時系列 mock |
| `tests/utils/relativeTime.test.ts` | ユーティリティテスト |

### 明示的にやっていないこと
- チャット側の相対時刻化（現状は HH:mm）
- ログの永続化 / 再接続時の履歴復元

### 確認結果
- `relativeTime` / localGame / onlineGame テストパス
- `npm run typecheck` パス

### 次に考えられる作業
1. チャットも相対時刻に揃えるか検討
2. ログが長いときの「最新へ」ボタン

---

## 2026-07-20 — ログ／チャットを新しい順（上）

### 背景・目的
- 前回「チャットと同じ古い→新しい」に揃えたが、新しい行は**上**に来てほしいという希望

### 実施内容
1. 対戦ログ: 先頭挿入に戻す（新しいものが上）
2. チャット: ワイヤ順は従来どおり、表示時に reverse して新しいものが上
3. 両方とも新着時に `scrollTop = 0`

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/stores/localGame.ts` / `onlineGame.ts` | ログ先頭挿入 |
| `src/components/game/EventLog.vue` / `ChatPanel.vue` | 上固定スクロール・チャット reverse |
| `src/data/mockGame.ts` | mock も新しい順 |

### 確認結果
- typecheck / 関連テストパス

---

## 2026-07-22 — ゲーム画面 UI 商用ポリッシュ

### 背景・目的
- ダークファンタジーの世界観は維持しつつ、ギザギザ装飾感・スカスカ感・情報優先度の弱さを改善
- 装飾追加ではなく、サイズ・余白・配置・形状ルール・色役割で商用タイトルらしい見た目へ

### 実施内容
1. **形状ルール統一**: 角丸ベース（`rounded-xl`）に揃え、小さいUIの装飾を抑制。`btn-ghost` / チップ / タブを滑らかに
2. **プレイヤー席の拡大・一体化**: `.seat-unit` でアバター・名前・ライフ・手札・状態を1席として整理。アバター/カード/チップを約1.3–1.5倍。手番は外周発光・席ハイライト・「番」バッジで強調
3. **中央ゲーム卓**: `.game-table-felt` を拡大し、細い金色縁・放射明暗・中心をやや明るくして「テーブル」として成立
4. **現在の宣言を主役化**: 見出し・数値を拡大。未宣言は「まだ宣言されていません」。手番案内を自然な日本語に（あなたの手番 / あとN人で… / ○○の宣言を待っています / コヨーテの判定中）
5. **下部操作エリア集約**: 数字選択 → 宣言 / コヨーテの流れを中央寄せ。宣言＝金主ボタン、コヨーテ＝`.btn-coyote`（ローズ系危険強調）
6. **右ログ/チャット簡素化**: 項目ごとのカード感をやめタイムライン風に。タブ装飾を軽量化

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/styles/main.css` | 卓 felt・seat-unit・card/chip 拡大・btn-coyote |
| `src/components/game/PlayerSeat.vue` / `PlayerAvatar.vue` / `SeatContent.vue` / `PlayerCircle.vue` | 席 UI |
| `src/components/game/CurrentBidDisplay.vue` | 宣言表示・空状態・文言 |
| `src/components/game/BidControls.vue` | 操作バー集約・ボタン階層 |
| `src/components/game/EventLog.vue` / `ChatPanel.vue` | 情報パネル簡素化 |
| `src/components/game/GameDesktopLayout.vue` / `GameMobileLayout.vue` / `MobilePlayerCarousel.vue` | レイアウト |
| `src/composables/useGameSession.ts` | paceHint の自然な日本語 |

### 明示的にやっていないこと
- ゲームロジック・Worker・ルール変更
- ホーム / ロビー / 結果画面の全面リデザイン
- 新規アート素材の生成
- 演出（宣言 FX / カットイン）の仕様変更

### 確認結果
- `npm run build` 成功
- `npm run typecheck` 成功
- 全 279 テスト成功

### 次に考えられる作業
1. 実機/ブラウザで 4〜10 人卓の席密度を確認し、必要なら半径・scale 微調整
2. 結果画面・ロビーを同トーンで揃える
3. モバイルの宣言パネルと操作ドックの縦余白を実機で詰める

---

## 2026-07-22 — ？カード遅延オープン（リザルト専用演出）

### 背景・目的
- 引き直し `?` が配札時に即解決され、場に出ず面白みがなかった
- チャレンジ後のリザルトで専用オープン演出を入れ、ドーパミン要素にする

### 実施内容
1. **ルール変更（エンジン）**
   - 配札 / ドロー1: `?` を手札に残す（他プレイヤーには `?` として見える）
   - チャレンジ解決時に `?` を捨てて山札から非 redraw を引き、合計に使う
   - ネストした `?` はオープン時に連続解決（演出は最終面 1 回）
   - `ChallengeOutcome` に `resolvedHands` / `openedFromRedrawIds` を付与
   - 計算ステップ先頭に `？オープン` を追加
2. **同期・マッパー**
   - local / Worker の結果スナップショットは `outcome.resolvedHands` を使用
   - WireCard / RevealedCard に `openedFromRedraw`
3. **UI 演出**
   - コヨーテ公開パネル: `?` は未オープンのまま表示
   - リザルト: 「？ OPEN」セクションでパルス → フリップ → 最終面 + スパークル
   - スキップ / reduced-motion / タブ非表示は最終状態へ収束
4. **ドキュメント・ヘルプ・モック** を新ルールに合わせて更新

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/domain/game/engine.ts` / `types.ts` / `resolve.ts` / `calculate.ts` | 遅延オープン |
| `src/mappers/toResultView.ts` / `onlineToResultView.ts` | openedFromRedraw |
| `src/stores/localGame.ts` / `worker/GameRoom.ts` / `worker/maskedView.ts` | resolvedHands 利用 |
| `src/views/ResultView.vue` / `RevealCardTile.vue` / `CoyoteRevealPanel.vue` | オープン演出 |
| `src/styles/main.css` | mystery / opening / from-redraw アニメ |
| `docs/game-rules.md` / `card-design.md` / `extra-rules.md` / help | 仕様文言 |

### 明示的にやっていないこと
- ネスト `?` の多段オープン演出（最終面 1 回のみ）
- 専用 SFX 波形の新規追加（既存 `card_flip` / haptic `wild_call` を再利用）
- Playwright E2E

### 確認結果
- `npm test` 全 282 テスト成功
- `npm run build` 成功

### 次に考えられる作業
1. 実プレイで `?` の出現頻度と演出尺を調整
2. オープン時専用 SFX の追加
3. mock 結果画面（`?mock=1`）でオープン演出を目視確認

---

## 2026-07-22 — ？オープン演出を「拡大→オープン」に

### 実施内容
- フリップ中心から、カメラに向かって拡大 → ピークで面オープン → 着地、に変更
- タイミングを CSS 尺に同期（zoom 480ms / settle 720ms）
- パネル `overflow: visible` + スロット z-index で拡大が切れないように

### 確認結果
- `npm run build` 成功

---

## 2026-07-22 — ？オープン拡大を約3倍に

- peak scale `1.72` → `3`（phase1/2 同期）
- スロット余白を拡大に合わせて広げた

---

## 2026-07-22 — ？拡大が効かない不具合修正

### 原因
- `.reveal-card--sparkle-ring` が後勝ちで `animation` を上書きし、拡大キーフレームが無効化されていた
- 親の `overflow-y-auto` で 3× がクリップされる可能性

### 対応
- `?` オープン中は flip/sparkle 入場アニメを付けない
- 拡大は `.redraw-open-zoom` ラッパーに分離（`position: fixed` + `scale(3)`）
- 画面中央ステージ + 薄いスクリム

---

## 2026-07-22 — ？オープンのカクつき改善

### 原因
- rush → settle の2段 `animation` 切替で手ブレ
- `filter` / `box-shadow` アニメと面差し替え・パーティクル再マウント

### 対応
- 1本の `redraw-zoom-full`（transform + translate3d のみ、1.15s）
- ピークで二重面の opacity クロスフェード
- スクリムは mount/unmount せず opacity のみ
- オープン中は sparkle パーティクルを抑制

---

## 2026-07-22 — PC 卓 UI 密度・役割統一の追加調整

### 背景・目的
- 商用ゲーム UI 方向は良いが、PC で中央卓がまだ小さくスカスカに見える
- プレイヤー UI / 「あなた」強調 / ログ / 下部操作の完成度差を、装飾増ではなくサイズ・余白・ルール統一で埋める

### 実施内容
1. **PC 卓を拡大・余白圧縮**
   - `player-circle-stage__board` 上限 56rem → 64rem、席半径・scale をわずかに拡大
   - メインエリア上下パディング削減、ヘッダ下ステータス `py` 圧縮、操作ドック max-h を少し下げて卓に面積を渡す
   - サイドレール幅・背景を軽くして卓側を主役に
2. **楕円盤面の存在感**
   - `.game-table-felt` を大きく・不透明度高め・縁を太く。端の消え方を弱め「背景上の浮き UI」感を低減
3. **プレイヤー UI 構造の統一**
   - デスクトップ / モバイルとも **アバター → 名前 → ライフ → カード → 状態** の固定スタック
   - 状態チップは手番 / 宣言済 / 待機 / 脱落のみ（「あなた」は状態に含めない）
4. **「あなた」強調の見直し**
   - `seat-unit--self` の箱枠・塗りをやめ、teal 発光 + 名前色 + 小さな「あなた」ラベル（名前が既に「あなた」のときは省略）
5. **ログパネル**
   - クロムを軽くし、メッセージ内容で high / mid / low の強弱、新しい行ほど不透明
6. **下部操作の役割差**
   - 「調整」ツール群と「現在値」読取を分離
   - 宣言＝太い gold プライマリ、コヨーテ＝縁強めの rose 危険アクション

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/styles/main.css` | felt / seat-unit / btn-coyote / seat 名ラベル |
| `src/components/game/PlayerCircle.vue` | 楕円半径・scale |
| `src/components/game/GameDesktopLayout.vue` | 余白・ドック・サイドレール |
| `src/components/game/PlayerSeat.vue` / `SeatContent.vue` / `MobilePlayerCarousel.vue` | 席構造統一 |
| `src/components/game/PlayerAvatar.vue` | self リング発光 |
| `src/components/game/EventLog.vue` | 階層・軽量化 |
| `src/components/game/BidControls.vue` | 調整 / 現在値 / 宣言 / コヨーテ |

### 明示的にやっていないこと
- ゲームロジック・プロトコル変更
- ホーム / ロビー / 結果の再デザイン
- 新規装飾アセット
- 演出（宣言 FX 等）の仕様変更

### 確認結果
- `npm run build` 成功

### 次に考えられる作業
1. 実機ブラウザで 4〜10 人卓の席クリップと卓密度を目視確認
2. 操作ドックの「調整 / 現在値」ラベルをモバイル短画面でさらに詰めるか検討
3. 結果・ロビーを同トーンで揃える

---

## 2026-07-22 — ゲーム画面最終調整（席拡大・操作・ログ・日本語）

### 背景・目的
- 盤面方向は良いため大レイアウト変更なし
- 商用品質向けにプレイヤー視認性・操作ドック・ログの控えめさ・情報重複・英語表記を最終調整

### 実施内容
1. **プレイヤー表示 ~1.15–1.25×**
   - アバター md、カードタイル、名前、ハート、状態チップ、bid チップを拡大
   - 間隔を `seat-unit__stack` で整理
   - 自分の縦長枠を廃止。強調はアバター発光・名前ラベル・カード周辺の弱い光のみ
   - 手番も箱ではなく gold の drop-shadow
2. **下部操作**
   - `[−] 現在値 [＋] +1 +5` を1コントロールに統合、現在値を大型化
   - 宣言 / コヨーテを少し大きく、下余白を追加
3. **右ログ**
   - 外枠・箱感を消し、タブを軽く、時刻を弱く（補助パネル）
4. **表記・上部情報**
   - HEAT / RAISE / RALLY / カットイン文言を日本語化（温まり中・盛り上がり・いい上げ！ 等）
   - 上部: ラウンド・山札・進行状況（手番詳細の重複は中央と整理）
   - 自分手番時は中央の「あなたの手番です」を隠し、上部に短い表示

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/styles/main.css` | カード/席/チップ拡大、self 枠撤去、emphasized 光 |
| `src/components/game/PlayerSeat.vue` / `SeatContent.vue` / `PlayerAvatar.vue` / `MobilePlayerCarousel.vue` | 席 UI |
| `src/components/game/BidControls.vue` | 数字コントロール一体・ボタン拡大 |
| `src/components/game/GameDesktopLayout.vue` | 上部メタ・ログレール・ドック余白 |
| `src/components/game/EventLog.vue` | 静かな補助パネル |
| `src/utils/bidDrama.ts` + tests | 日本語ラベル |
| `BidDeclareCutIn.vue` / `useGameSession.ts` / `CurrentBidDisplay.vue` | 日本語演出文言 |

### 明示的にやっていないこと
- 盤面サイズ・背景・中央宣言表示の大きな変更
- 結果画面の MAX HEAT 等レアタグの全面日本語化
- ゲームロジック変更

### 確認結果
- `npm run build` 成功
- `tests/utils/bidDrama.test.ts` 23 件成功

### 次に考えられる作業
1. 10 人卓で席クリップを実機確認
2. 結果画面の英語レアタグを必要なら日本語化

---

## 2026-07-22 — 特殊能力UIのスクロール解消（PC/SP）

### 背景・目的
- 特殊能力パネルが縦に伸び、PC/SP とも操作ドック内スクロールが必要になっていた

### 実施内容
1. 折りたたみパネル・見出し・閉じるボタンを廃止し、常時表示の横並びチップ帯に圧縮
2. ドック内の `overflow-y` スクロール領域を削除（対象プレイヤーのみ横スクロール）
3. PC/SP 親の `max-h` キャップを外し、ドックは内容高さに合わせる
4. ヒント文言は `title` に移し、通常時の説明文を削って縦スペースを確保

### 確認結果
- `npm run build` 成功

---

## 2026-07-22 — ホーム画面 PC/SP レイアウト再設計

### 背景・目的
- 世界観・スマホ向け縦長 UI は良いが、PC では狭い 1 カラムを中央表示しており左右余白が過大で未完成に見えた
- スマホではアイコン 15 個＋設定が常時表示され、主目的の「ルームを作る／入る」が初期表示から遠い

### 実施内容
1. **PC**: コンテンツ幅を `max-w-[1080px]` に拡大。プロフィール｜ルーム操作の 2 カラム。見出し・CTA の文字サイズを lg でやや拡大
2. **SP**: プロフィールをコンパクト化（選択中アイコン＋表示名）。アイコン 15 個はモーダル化。CTA をその直後に配置
3. **情報設計**: 「最大10人」を「ルームを作る」側へ移動。効果音・触覚は「ゲーム設定」折りたたみに分離（軽い枠）
4. **AvatarPicker**: `variant="compact" | "grid"`。ロビーは従来の grid のまま

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/views/HomeView.vue` | レスポンシブ IA・余白・CTA 優先・設定分離 |
| `src/components/common/AvatarPicker.vue` | compact + モーダル選択 |
| `docs/ui-mock.md` | Home 幅・IA メモ更新 |
| `docs/work-log.md` | 本エントリ |

### 明示的にやっていないこと
- ロビー／ゲーム画面のレイアウト変更
- 配色・動物アイコン・装飾の追加
- ロビー側 AvatarPicker の compact 化（grid 維持）

### 確認結果
- `npm run build` 成功
- `npm run lint` … 既存 warning のみ（今回変更箇所にエラーなし）

### 次に考えられる作業
1. 実機／ブラウザで SP 折りたたみと PC 2 カラムの見た目確認
2. ロビーのプロフィールも同様に compact にするか検討

---

## 2026-07-22 — ロビー情報優先順位の再設計

### 背景・目的
- ルーム画面の配色・世界観は良いが、プロフィールと 15 アイコン常時表示が主役になり、ロビーとしての優先順位が逆転していた
- 「参加者を待ち、準備し、開始する画面」として再設計する

### 実施内容
1. **アイコン選択を常時非表示**: 通常は選択中アイコン・表示名・「変更」のみ。変更でモーダル（表示名＋アイコングリッド）
2. **参加者一覧を主役**: 最大 10 席表示。空席は「参加待ち」（＋ボタン風にしない）。準備完了はチェック＋外周ティール
3. **PC 2 カラム**: `max-w-[1100px]`、左＝参加者、右＝設定タグ＋チャット
4. **ルームコードをヘッダ型に圧縮**: コード・コピー・参加人数・準備数を一列
5. **設定をタグ分割**: スタンダード / 枚数 / 勝利条件 / エクストラ / 制限時間。ホストは「変更」、他は「設定を見る」
6. **下部 CTA**: 準備と開始を分離。開始不可理由をボタン外に表示。解散は右端の赤アウトライン

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/views/LobbyView.vue` | IA・レイアウト・プロフィールモーダル・CTA |
| `src/styles/main.css` | `.lobby-seat--ready` |
| `docs/ui-mock.md` | ロビー現状・max-width 更新 |

### 明示的にやっていないこと
- 配色・動物アセットの変更
- ゲームロジック・WS プロトコル変更
- ホーム画面の追加変更

### 確認結果
- `npm run build` 成功

### 次に考えられる作業
1. 実機で 1 人時の空席 9 表示密度・SP sticky バー高さを確認
2. 参加者リストを行レイアウトにするか（10 人時の可読性）を必要なら調整

---

## 2026-07-22 — ロビー設定をモーダル化（縦伸び防止）

### 背景・目的
- PC でルーム設定をインライン展開すると右カラムが縦に長くなり、チャットが下に押し出されて気になる

### 実施内容
1. 設定詳細をアコーディオン展開からモーダルへ変更（タグ要約カードは常にコンパクト）
2. 右カラムのチャット高さをやや拡大（設定展開で押し出されなくなった分）
3. Escape / プロフィールモーダルと相互排他

### 確認結果
- `npm run build` 成功

---

## 2026-07-22 — リザルト画面を結果体験向けに再設計

### 背景・目的
- リザルトが細い 1 カラムで計算ステップ中心になっており、デバッグ画面に見えていた
- 成功/失敗・宣言 vs 合計・ライフ損失を一目で理解できるクライマックス画面にする

### 実施内容
1. **結果ヒーロー一体化**: 成功/失敗タイトル → 宣言値・演算子・実際の合計（最大の視覚要素）→ 理由文 → ライフ変化を 1 パネルに集約
2. **ライフ変化**: 横長コンパクトバー（左アクセント・アバター・名前・理由・ライフ before→after / ♥→♡）。全面赤パネルを廃止
3. **公開カード**: 独立した「引き直しオープン」大カードをやめ、同一セクション横並び。6 枚超は重要札優先 +「すべて見る」。SP は横スクロール
4. **合計の計算**: 式 + 合計を簡潔表示。適用された特殊効果のみ補足。詳細ステップは折りたたみ
5. **PC レイアウト**: `max-w-[1080px]`、中央 2 カラム（カード｜計算）、下部 sticky CTA（次のラウンド / もう一度遊ぶ）
6. **演出**: タイトルフェード、宣言→演算子→合計カウントアップ、カードスタッガー、失ったハート縮小。計算ステップ連番アニメは廃止（スキップ・一度きり再生は維持）
7. **ユーティリティ**: `comparisonOperator` / `buildSimpleCalcSummary` / `livesBeforeLoss` 等を `resultDrama.ts` に追加

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/views/ResultView.vue` | レイアウト・情報階層・演出の全面改修 |
| `src/utils/resultDrama.ts` | 比較演算子・簡潔計算サマリ・ライフ before |
| `src/styles/main.css` | `.life-lost-bar` / 比較・カード入場アニメ |
| `src/data/mockResult.ts` | `livesAfter` 等デモ用フィールド |
| `tests/utils/resultDrama.test.ts` | 新ヘルパの単体テスト |
| `docs/ui-mock.md` | Result の max-width・部品メモ |

### 明示的にやっていないこと
- ゲームエンジン・オンラインプロトコルの変更
- 配色トークンや他画面の改修
- 下部固定バー以外の補助アクション追加（ロビーへは再戦導線時のみ）

### 確認結果
- `npm run build` 成功
- `npm run test -- tests/utils/resultDrama.test.ts tests/mappers/toResultView.test.ts` 成功
- `npm run lint` … 既存 warning のみ（今回変更箇所にエラーなし）

### 次に考えられる作業
1. 実機で SP sticky CTA と横スクロール札の密度を確認
2. ライフ after が未知の旧スナップショット時のフォールバック表示を必要なら強化

## 2026-07-22 — 自分の手番チャイムを聞き取りやすく

### 背景・目的
- 自分の番になったときに気づきやすい効果音にしたい（既存 `turn_self` は2音の弱いサインで埋もれやすかった）

### 実施内容
1. **`turn_self` シンセを強化** — 低音ボディ + ノイズアタック + C–E–G 上昇チャイム + オクターブ高調波（スマホスピーカーでも抜けやすい）
2. 手番到来時の再生パスはそのまま（`useGameSession` の turn  dedupe → `playSfx('turn_self')`）

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/audio/sfxSynth.ts` | `turn_self` 手続き音をはっきりしたチャイムに変更 |
| `src/composables/useGameSession.ts` | 手番 SFX 呼び出しを明示（gain 1） |

### 明示的にやっていないこと
- 新規 SFX ID や設定 UI の追加
- 他カテゴリ（宣言・コヨーテ等）の音量調整
- 視覚 cut-in の追加

### 確認結果
- `npm run test -- tests/audio/` 成功（20 tests）

### 次に考えられる作業
1. 実プレイで他SFXとのバランスを確認（大きすぎる場合は peak を少し下げる）
2. ホームのミュート/音量スライダで聞き比べやすくするプレビュー

---

## 2026-07-22 — 自分の札と自分席の見分けを改善

### 背景・目的
- 席の「自分」強調（ティールのアバターリング・名前・カードオーラ）と非公開札（`?`）が同系色で溶け、カードが自分の一部に見えて区別しにくかった
- 特殊の引き直し `?` と自分の非公開 `?` も似ていた

### 実施内容
1. **自分の手札 = カード裏面**: `card-tile--self-back`（斜線パターン + 「非公開」バッジ）。席のティール identity とは別オブジェクトとして読めるように
2. **強調の分離**: カードの強調は **手番のみ**（ゴールド）。自分席のティールはアバター／名前／「あなた」のみ
3. **結果画面**: 自分の公開札に「自分の札」バッジ + self リング強化

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/components/game/BidCard.vue` | `selfHand` prop・裏面パターン・aria |
| `src/components/game/HandTiles.vue` | `selfHand` / `hand-tiles--self` |
| `src/components/game/SeatContent.vue` | self と turn の強調分離 |
| `src/styles/main.css` | self-back / hand-tiles / reveal-self-badge |
| `src/views/ResultView.vue` | 「自分の札」ラベル |

### 明示的にやっていないこと
- アバターアセットや席レイアウトの変更
- 他プレイヤーの表札デザイン変更
- ゲームロジック変更

### 確認結果
- `npm run build` 成功

### 次に考えられる作業
1. 実機で PC 席・SP カルーセルの密度と「非公開」文字の可読性を確認
2. 必要なら結果の「自分の札」を先頭固定ソートに寄せる

---

## 2026-07-22 — ？オープン演出 SP 修正（枠脱出 + 派手化）

### 背景・目的
- SP で？オープンが地味に見え、カードが自分の枠（リスト枠）から出ないように見えていた

### 原因
1. `.result-card-item--wait/in` の `transform` が containing block を作り、子の `position: fixed` がビューポートではなく枠内基準になっていた
2. オープン中も `result-card-item--wait`（opacity 0.35）のままズームしていた
3. 横スクロール strip の overflow で拡大がクリップされやすかった

### 実施内容
1. **body Teleport ステージ**: ズーム中の札を strip 外へ移し、画面中央で拡大→面オープン
2. **strip は ghost**: レイアウト枠だけ残し、演出中は非表示
3. **リスト item から transform を除去**（opacity のみの入場）— 再発防止
4. **演出強化（特に SP）**: peak scale ~3.75（sm+ は 3.15）、スクリム濃化、金リング/グロー、「？オープン」キャプション、面オープン時フラッシュ
5. オープンシーケンス中の？札は常にフル不透明

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/views/ResultView.vue` | Teleport ステージ / ghost slot / strip 活性判定 |
| `src/styles/main.css` | redraw-open-stage 系・card-item transform 撤去 |

### 明示的にやっていないこと
- 専用 SFX 波形の新規追加（既存 `card_flip` + haptic のまま）
- ネスト `?` の多段オープン

### 確認結果
- `npm run build` 成功

### 次に考えられる作業
1. 実機 SP で `?` 持ちのリザルトを目視（mock / 実戦）
2. ピーク尺・scale の微調整

---

## 2026-07-22 — ？オープン演出の DEV デバッグ導線

### 背景・目的
- SP で？オープン演出を繰り返し確認できるデバッグ UI が必要

### 実施内容
1. **結果モック右下ドック**（`allowUiMock` のみ）: 「？のみ再生」「全演出」「スキップ」+ 状態表示
2. **複数？フィクスチャ**: `/result?mock=1&fx=qopen`（自分 + 他2枚、計3枚 stagger）
3. ホーム開発導線に「？オープン演出（確認）」リンク
4. 再生時は dedupe forget + カード帯へスクロール

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/views/ResultView.vue` | debug パネル / replay API |
| `src/data/mockResult.ts` | `mockResultQOpen` |
| `src/styles/main.css` | `.result-fx-debug` |
| `src/views/HomeView.vue` | 導線リンク |

### 明示的にやっていないこと
- 本番ビルドへの露出（`allowUiMock` = DEV のみ）
- Playwright 自動スクショ

### 確認結果
- `npm run build` 成功

### 次に考えられる作業
1. 実機で「？のみ再生」を連打して枠脱出を確認

---

## 2026-07-22 — 結果カード SP を横スクロールから折り返しグリッドに

### 背景・目的
- SP で人数が多いと「公開されたカード」が横に長くなり、スクロール前提で読みにくかった

### 実施内容
1. 横スクロール strip をやめ、`auto-fill` グリッドで折り返し（幅に応じて 4〜列）
2. カード item の幅・名前・タグをグリッド向けに整理
3. 折りたたみ閾値 6 → 10（wrap 前提でより多く見せる）

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/styles/main.css` | `.result-card-strip` グリッド化 |
| `src/views/ResultView.vue` | strip クラス整理 / CARD_COLLAPSE_AT |

### 確認結果
- `npm run build` 成功

---

## 2026-07-22 — 結果の「自分の札」バッジ削除

- 「あなた」下の「自分の札」ラベルを削除（名前色 + self 強調で十分）
- 未使用 `.reveal-self-badge` CSS も除去

---

## 2026-07-22 — 結果カードセル高さ統一（？→ で段ずれ防止）

- 名前 / カード面 / タグを固定スロット化。数字札もタグ行を予約
- redraw 用スロットを `md` タイル寸法に合わせ、？→X 表示で次段がずれないように

## 2026-07-22 — デプロイ後の自動更新（ハードリロード不要）

### 背景・目的
- Pages / Worker デプロイ後に一部モジュールが古いままになる
- ユーザーにハードリロードを頼むのは避けたい

### 実施内容
1. **根因** — SW の `NavigationRoute(createHandlerBoundToURL("/index.html"))` がナビを precache シェルに固定し、通常リロードでも新 HTML を取れなかった
2. **SW** — `navigateFallback` 無効、HTML を precache しない。hashed JS/CSS のみ precache。`version.json` は NetworkOnly
3. **Pages** — `public/_redirects` で SPA ディープリンク。`version.json` を no-cache
4. **ビルド** — `dist/version.json`（`{ v: assetVersion }`）を出力
5. **クライアント** — 30 秒 version ポーリング → ソフトリロード。再試行後も古い場合は SW 解除 + Cache 削除。`/game` 中は遅延。chunk load 失敗も 1 回自動回復

### 主なパス変更
| パス | 内容 |
|------|------|
| `vite.config.ts` | version.json 出力 / workbox 策略 |
| `src/pwa.ts` | 自動更新・nuclear clear・遅延リロード |
| `public/_headers` | version.json no-cache |
| `public/_redirects` | SPA fallback |
| `docs/deploy.md` | §5.1b 更新 |

### 明示的にやっていないこと
- 本番への Pages / Worker デプロイ自体
- 更新バナー UI（自動リロードのみ）

### 確認結果
- `npm run build` 成功。`dist/sw.js` に NavigationRoute / index.html precache なし
- `dist/version.json` / `_redirects` 出力確認
- `npm test` 287 件 pass

### 次に考えられる作業
1. Pages にこの `dist` をデプロイ（以後はユーザー操作なしで更新が乗る想定）
2. 必要なら更新トーストを足す

## 2026-07-22 — 手番表示の冗長ラベル整理

### 背景・目的
- SP カルーセル上の「いまの番」「あなたの番／番」が名前と重複してくどい
- 中央宣言パネルの「いま ○○」「あなたの手番」も若干違和感

### 実施内容
1. **MobilePlayerCarousel** — 固定手番行から左ラベル「いまの番」と右チップ「あなたの番／番」を削除。アバター＋名前のみ（aria-label で手番は維持）
2. **CurrentBidDisplay** — 中央キャプションを名前だけに（「いま 」接頭辞・「あなたの手番」文言をやめ、`turnCaption` をそのまま表示）
3. **GameMobileLayout** — チャット/ログ開時のミニドック手番行からも「いまの番」ラベルを削除

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/components/game/MobilePlayerCarousel.vue` | 固定手番行の簡略化 |
| `src/components/game/CurrentBidDisplay.vue` | 中央手番キャプション |
| `src/components/game/GameMobileLayout.vue` | ミニドック手番行 |

### 明示的にやっていないこと
- アバター上の小さな「番」バッジ（席スキャン用）の削除
- PC レイアウトの手番表示変更

### 確認結果
- `npm run build` 成功

### 次に考えられる作業
1. 実機で手番のわかりやすさを再確認（不足なら色・リングのみで補強）

## 2026-07-22 — SP 特殊能力を下モーダル（ボトムシート）に

### 背景・目的
- スマホで特殊能力チップが小さく押しにくい → タッチ領域拡大だけでは足りず、**下から出すモーダル**の方が良いとの判断

### 実施内容
1. **BidControls（mobile）** — インライン skill-chip を廃止。ドックに「特殊能力」トリガーを置き、タップでボトムシート（StampPicker と同型: Teleport + scrim + 下端パネル）
2. シート内は大きな行ボタン（min-height ~52px）:
   - すぐ使う: セイム / チェンジ（即発火して閉じる）
   - 宣言と一緒: なし / リバース / ショット / ドロー / ダブル（対象要は開いたまま → 対象選択で閉じる）
3. 選択中はトリガーが要約表示（例: `🔄 リバース`）。宣言時・枠消費時にシートを閉じる
4. **PC** は従来のインラインチップのまま

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/components/game/BidControls.vue` | mobile 下モーダル |
| `src/components/game/GameMobileLayout.vue` | コメント更新 |
| `src/data/helpContent.ts` | 操作説明をシート前提に更新 |
| `docs/work-log.md` | 本エントリ |

### 明示的にやっていないこと
- PC の特殊能力 UI 変更
- ミニドック（チャット/ログ開時）への特殊能力導線

### 確認結果
- `npm run build` 成功

### 次に考えられる作業
1. 実機で操作性確認
2. 必要ならミニドックからも特殊能力を開けるようにする

## 2026-07-22 — SP 数字入力・プレイヤー列の拡大

### 背景・目的
- 特殊能力をシート化した後も、数字ステッパーとプレイヤー列が若干小さく感じる

### 実施内容
1. **BidControls（mobile）** — ± を 44px（h-11）、数字表示 text-4xl / min-h 3rem、+1/+5・宣言・コヨーテをタッチ向けに拡大
2. **MobilePlayerCarousel** — 席幅・余白・アバター縮小率・名前/ハートを一段上げる
3. **main.css** — compact 手札タイル・seat-chip・bid-chip を少し大きく

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/components/game/BidControls.vue` | 数字・主ボタンサイズ |
| `src/components/game/MobilePlayerCarousel.vue` | 席列密度 |
| `src/styles/main.css` | compact タイル等 |
| `docs/work-log.md` | 本エントリ |

### 明示的にやっていないこと
- PC レイアウト変更
- 中央宣言パネルサイズ変更

### 確認結果
- `npm run build` 成功

### 次に考えられる作業
1. 実機で短画面（iPhone SE 等）の縦はみ出し確認

## 2026-07-22 — PC 操作バーのボタン拡大

### 背景・目的
- PC でも特殊能力・数字・宣言まわりのボタンが小さく感じる

### 実施内容
1. **BidControls（desktop）** — 特殊能力を `skill-chip--lg`、± を 48px、数字 text-5xl、+1/+5・宣言・コヨーテを一段拡大。ドック余白も増加

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/components/game/BidControls.vue` | PC ボタンサイズ |
| `docs/work-log.md` | 本エントリ |

### 明示的にやっていないこと
- グローバル `.btn-gold` 等の全画面共通サイズ変更（ホーム/ロビーは据え置き）
- ヘッダの `btn-sm` 変更

### 確認結果
- `npm run build` 成功

## 2026-07-22 — PC FHD / 短画面レイアウト密度

### 背景・目的
- PC 表示を 2880×1620 で確認していたため気づかなかったが、**FHD（1920×1080）では卓・操作バー・席が縦に潰れて崩れる**
- 直近の PC 操作バー拡大が、短画面の縦予算をさらに圧迫

### 実施内容
1. **高さブレイクポイント**（`useBreakpoint`）
   - short: `lg` かつ `max-height: 1200px`（FHD 含む）
   - very short: `lg` かつ `max-height: 900px`（ノート ~768–900）
2. **GameDesktopLayout** — short 時: ヘッダ compact・メタ帯縮小・中央宣言 compact・サイドレール狭め・BidControls `density`
3. **BidControls** — `density: roomy | compact | tight`（余白・特殊チップ・数字・主ボタンを段階縮小）
4. **PlayerCircle / main.css** — 席の楕円半径・人数スケールを短卓向けに調整。コンテナクエリで `--seat-density` を乗算（FHD 卓 ~800px でクリップしない）
5. **CurrentBidDisplay** — compact 時に sm で肥大しない字号
6. **felt** — 短画面向け max サイズ

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/composables/useBreakpoint.ts` | short / very-short desktop |
| `src/components/game/GameDesktopLayout.vue` | 密度連動 |
| `src/components/game/BidControls.vue` | density prop |
| `src/components/game/PlayerCircle.vue` | 楕円・scale・CSS 変数 |
| `src/components/game/CurrentBidDisplay.vue` | compact 字号 |
| `src/styles/main.css` | seat density CQ / felt |
| `docs/work-log.md` | 本エントリ |

### 明示的にやっていないこと
- Home / Lobby の FHD 専用調整（もともと max-w 制約あり）
- モバイルレイアウト変更
- 特殊能力表示中のさらに詰めた 1 行横スクロール化（必要なら次）

### 確認結果
- `npm run build` 成功
- Playwright 計測: 1920×1080 / 1366×768 で席の stage クリップ 0、2880×1620 は density=1 のまま

### 次に考えられる作業
1. 特殊能力フル表示時の FHD 再確認（ドックがさらに高い）
2. 実機ブラウザ UI（タブバー等）込みの 1080 実効高で微調整

## 2026-07-22 — タブレット対応（楕円卓 + 帯別クロム）

### 背景・目的
- ゲーム画面は `lg` (1024) 固定切替で、iPad 縦（768–820）がスマホ用カルーセルの引き伸ばしになっていた
- 横向きもサイドレール付き卓が狭い幅で窮屈

### 実施内容
1. **ブレークポイント再定義**（`useBreakpoint`）
   - **&lt;768**: スマホ（カルーセル）
   - **768–1099**: 楕円卓 + ボトムナビ（スタンプ/チャット/ログ）+ ドロワー（サイドレールなし）
   - **≥1100**: 楕円卓 + 右レール
   - 短高 density は md+ に適用（FHD / iPad 横）
2. **GameView** — 卓レイアウト mount を `useIsMdUp` に変更
3. **GameDesktopLayout** — タブレット帯のボトムナビ・シート・mini 操作バー、`useShowSideRail`
4. **Home / Lobby / Result** — 2 カラム・max-width を md から有効化（タブレットで余白を使う）
5. **docs/ui-mock.md** — 画面マトリクス更新

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/composables/useBreakpoint.ts` | md / side-rail / tablet 帯 |
| `src/views/GameView.vue` | md+ で楕円レイアウト |
| `src/components/game/GameDesktopLayout.vue` | タブレットクロム |
| `src/components/game/GameMobileLayout.vue` | phone 専用コメント |
| `src/views/HomeView.vue` / `LobbyView.vue` / `ResultView.vue` | md 2-col |
| `docs/ui-mock.md` / `docs/work-log.md` | ドキュメント |

### 明示的にやっていないこと
- タブレット専用の第3テンプレ（楕円を流用）
- タッチ専用ホバー無効の全面見直し
- 実機 iPad Safari でのノッチ調整追加

### 確認結果
- `npm run build` 成功
- Playwright: phone=カルーセル / iPad 縦=楕円+底ナビ / 1024 横=楕円+底ナビ / ≥1100=レール / 席クリップ 0

### 次に考えられる作業
1. 実機 iPad で safe-area・キーボード・回転を確認
2. 横短画面で特殊能力フル表示時のドック高さ微調整


## 2026-12-27 — 商用デザイン・演出リニューアル用の比較モック作成

### 背景・目的
- 機能・ルール・演出基盤が揃った状態で、全体的な見た目と演出を商用ゲーム水準へ引き上げるための方向性検討モックを作成。

### 実施内容
1. **現状診断と 3 案の方向性提案** (`docs/commercial-design-proposals.md`)
   - 案A: Moonlit Casino Royale（月夜の砂漠カジノ — 深エメラルドベルベット卓 × 真鍮リム × 象牙カード）
   - 案B: Desert Tavern Craft（砂漠の酒場ボドゲ — ダークウッド卓 × 羊皮紙カード × ランタン光）
   - 案C: Arcane Mirage（幻想モダン — 黒曜石 × シアン＆ゴールド発光 × 斜めカットシャープHUD）
2. **インタラクティブ商用デザイン＆演出モック** (`docs/mockups/commercial-design-mock.html`)
   - 既存アプリ本体に影響しないスタンドアロン HTML（`npm run dev` 中に `/docs/mockups/commercial-design-mock.html` で確認可、本番 `dist/` には非混入）
   - 3 テーマ切替 / 3 画面（対戦テーブル・ホーム＆ロビー・リザルト）/ PC・スマホ切替
   - 演出ラボ: 通常宣言（軌道飛翔＋着弾リップル）、WILD CALL（シェイク＋衝撃波＋RALLY 光線）、HEAT 4 段階連動（盤面発光＋Canvas 火の粉パーティクル）、特殊能力（リバース／ダブル／ショット）、COYOTE!（スラッシュカットイン→自分の額札 3D オープン→リザルト決着・宝石粉砕・紙吹雪）、Web Audio 簡易 SFX トグル

### 主なパス変更
| パス | 内容 |
|------|------|
| `docs/commercial-design-proposals.md` | 現状診断・3案比較・導入ロードマップ |
| `docs/mockups/commercial-design-mock.html` | 触って比較できる商用デザイン＆演出モック |
| `docs/work-log.md` | 本エントリ |

### 明示的にやっていないこと
- 本体 Vue コンポーネント・CSS・ゲームロジックへの反映（方向性決定後に着手）
- 新規アートアセット（背景イラスト・新規カード絵等）の生成

### 確認結果
- `npm run build` 成功（本番 `dist/` にモック非混入）
- Vite 開発サーバー経由でモック HTML・既存アバター WebP・ロゴマークの配信（HTTP 200）を確認

### 次に考えられる作業
1. モックをブラウザで確認し、採用する方向性（案A / B / C またはハイブリッド）を決定
2. 決定した方向性をもとに Phase V1（マテリアル・テーブル・カード質感）から本体へ段階実装


## 2026-12-27 — 商用デザインモック V2（ドーパミン・爽快感特化）

### 背景・目的
- 初版モックは高級感寄りだったが「ドーパミンが出る爽快感」が弱いというフィードバックを受け、ゲームフィール（Juice）とカタルシスを全面強化。

### 実施内容
1. **3テーマを爽快感軸へ再チューニング**: `Royal Fever` / `Blazing Coyote` / `Neon Overdrive`
2. **マイクロ・ドーパミン**: 全カードの 3D ホログラムチルト、`+1/+5` 連打のコンボ音程上昇＋ボタン火花、HEAT 連動の炎上コア＆回転加速
3. **物理パーティクル＆カメラ演出**: ヒットストップ（一瞬反転・白閃）、カメラズームパンチ＆シェイク、Canvas 物理スパーク爆発・紙吹雪、落雷ダブル演出
4. **COYOTE! → Balatro 式ライブ加算コンボ決着**: 3本爪スラッシュ → 1枚ずつ音程上昇カウントアップ → `MAX→0` での最大札粉砕 → 鼓動音からの自札 `?` 3Dオープン → `×2` 倍化爆発 → ファンファーレ＆紙吹雪
5. **Web Audio シンセ強化**: サブベース・ノイズ・和音・上昇スケールを初期 ON（ワンクリック切替可）で実装

### 主なパス変更
| パス | 内容 |
|------|------|
| `docs/mockups/commercial-design-mock.html` | V2（ドーパミン・爽快感特化）へ全面刷新 |
| `docs/commercial-design-proposals.md` | §5 V2 ドーパミン設計の5大要素を追記 |
| `docs/work-log.md` | 本エントリ |

### 確認結果
- `npm run build` 影響なし（モックは本番バンドル非混入）


## 2026-12-27 — COYOTE カットインのタメ・尺を拡張（モック V2 微調整）

- COYOTE! カットインの表示時間を `1.18s → 2.55s` へ延長（暗転タメ → 3本爪スラッシュ＋スパーク爆発 → じわっとスローズームホールド）
- 挑戦者（あなた）と宣言者（ハヤブサ）の対決レイアウトに変更し、音にもホールド中のドラマチック和音を追加
- カットイン中のクリック/タップで即座に加算コンボへスキップ可能に


## 2026-12-27 — モック V2 サウンドエンジンを商用級 DSP 合成へ刷新

- 素のオシレーター直結（ピコピコ音）を廃止し、マスターバスに **DynamicsCompressor + WaveShaper（温かみのあるサチュレーション）+ ステレオ Convolver リバーブ** を導入
- **FM 金属合成**（真鍮ベル・コイン・刃のスラッシュ・ガラス破片）、**シネマティック重低音ブーム**、**カジノチップ・クリック音**、**デチューン・ブラス和音** で全効果音（ステッパー連打・宣言・WILD・落雷・COYOTE 3本爪＆ホールド・カウント・粉砕・×2・ファンファーレ）を再合成


## 2026-12-27 — 商用デザイン・演出リニューアル本番実装計画の確定

### 背景・目的
- モック V2 での検証を踏まえ、ビジュアル・演出・サウンドの全方針が確定。本番アプリへ安全に段階導入するための計画を正本化。

### 確定方針
- **見た目**: 案A「Royal Fever（月夜カジノ）」ベース ＋ 案C「Neon Overdrive」寄りの演出キレ
- **対象**: 全 4 本柱（テーブル＆物理カード / 宣言スマッシュ / COYOTE→Balatro式加算コンボ公開 / ホーム・ロビー統一）
- **サウンド**: ハイブリッド構成（通常 UI は軽快なシンセ磨き、見せ場は `public/sfx/` 録音音源優先＋未配置時は自動シンセフォールバック）

### 主なパス変更
| パス | 内容 |
|------|------|
| `docs/commercial-redesign-plan.md` | Phase V1〜V5 の本番実装計画（新設） |
| `docs/work-log.md` | 本エントリ |

### 次に考えられる作業
1. ユーザー承認後、Phase V1（テーブル 3 層リム・物理 3D カード・スポットライト・HEAT コア・立体操作ドック）から着手


## 2026-12-27 — 商用デザインリニューアル Phase V1（マテリアル基盤＆対戦テーブル刷新）

### 背景・目的
- `docs/commercial-redesign-plan.md` に沿って Phase V1 を本番アプリへ実装し、「案A Royal Fever（月夜カジノ）」をベースにした商用グレードの盤面・カード・操作ドックの土台を構築する。

### 実施内容
1. **Royal Fever マテリアル基盤・フォント**
   - `index.html` / `tailwind.config.js` に数字用 `Outfit` フォント（`font-num`）と高ウェイトを追加。
   - `src/styles/main.css` に真鍮リム・ダークウッド・エメラルドフェルト・象牙カード等のデザイントークン（`--rf-*`）を定義。
2. **3 層ラグジュアリー楕円テーブル**（`GameDesktopLayout.vue`, `src/styles/main.css`）
   - 外側鍛造真鍮リム（`.game-table-shell`）→ ダークウッドクッション（`.game-table-wood`）→ 織り目入りエメラルドフェルト（`.game-table-felt` + `.game-table-weave`）＋砂漠コンパス透かし SVG（`.game-table-compass`）＋HEAT 連動回転エネルギーリング（`.game-table-energy-ring`）へ刷新。
   - FHD / 短画面向けのレスポンシブサイズ契約と `prefers-reduced-motion` を維持。
3. **手番スポットライト**（`PlayerCircle.vue`, `src/styles/main.css`）
   - 盤面中央から現在手番席へ向かう光柱（`.turn-spotlight`）を追加。5:4 ボードのアスペクト比を補正しつつ最短弧で滑らかに回転追従（リバースや周回でも逆回転しない）。
4. **物理 3D カード刷新**（`BidCard.vue`, `RevealCardTile.vue`, `src/styles/main.css`）
   - 象牙地・特殊ホイル（`×2` / `1/2` / `MAX→0` / `0*` / マイナス札）・自札裏面紋章（`card-tile--self-back`）に下端 3D 厚みエッジ・内側フィレグリー罫線・コーナー指標・虹色ホログラム反射（`.card-tile__holo` / `.reveal-card__holo`）を追加。
   - PC（fine pointer・reduced-motion 無効時）ホバー時のポインター追従 3D チルトを `BidCard.vue` へ実装。
5. **席プレート・アバターベゼル・宝石ライフ**（`PlayerSeat.vue`, `PlayerAvatar.vue`, `LifeHearts.vue`, `MobilePlayerCarousel.vue`）
   - `LifeHearts.vue` のフラット `♥` をファセットカット発光ルビー宝石（`.life-gem`）へ刷新（破壊・残存パルス演出と互換維持）。
   - `PlayerSeat.vue` にコンパクトなカジノ名札プレート（`.seat-plate`）、`PlayerAvatar.vue` に鍛造金属ベゼル（`.avatar-bezel`）、`MobilePlayerCarousel.vue` に統一質感の席カード（`.mobile-seat-card`）を適用。
6. **HEAT 炎上コア＆3D 立体操作ドック**（`CurrentBidDisplay.vue`, `BidControls.vue`, `GameMobileLayout.vue`, `src/styles/main.css`）
   - 中央宣言を鍛造円形メダル（`.bid-core-orb`）＋4 段階 HEAT ピップバー（`.bid-heat-meter`）＋HEAT 上昇で燃え上がる炎オーラ（`.bid-core-fire`）＋メタリックゴールド数字（`.bid-num--metallic`）へ刷新。
   - 操作ドック（`.bid-dock`）・凹型ステッパーカプセル（`.bid-stepper-capsule`）・立体押し込みキー（`.bid-step-btn`）・立体押し込み CTA（`.btn-gold` / `.btn-coyote` / `.btn-teal`）へ刷新。

### 主なパス変更
| パス | 内容 |
|------|------|
| `index.html`, `tailwind.config.js` | `Outfit` フォント・`font-num` 定義追加 |
| `src/styles/main.css` | Royal Fever トークン、3 層テーブル、スポットライト、3D カード＆ホロ反射、席プレート、ルビー宝石、HEAT 炎上コア、3D ボタン、reduced-motion 対応 |
| `src/components/game/GameDesktopLayout.vue` | 3 層楕円テーブル構造＋コンパス透かし＋HEAT 回転リング |
| `src/components/game/PlayerCircle.vue` | 手番席追従スポットライト（最短弧回転） |
| `src/components/game/BidCard.vue` | 3D 物理カード装飾・コーナー指標・PC ホバー 3D チルト＆ホロ反射 |
| `src/components/game/RevealCardTile.vue` | 3D 物理カード装飾・マイナス/ハーフ札ホイル・ホロ反射 |
| `src/components/game/LifeHearts.vue` | ファセットカットのルビー宝石ライフ表示 |
| `src/components/game/PlayerSeat.vue` | 席名札プレート（`.seat-plate`） |
| `src/components/game/PlayerAvatar.vue` | 鍛造金属アバターベゼル（`.avatar-bezel`） |
| `src/components/game/MobilePlayerCarousel.vue` | モバイル席カードの質感統一 |
| `src/components/game/CurrentBidDisplay.vue` | HEAT ピップバー＋炎上コアメダル（`.bid-core-orb`） |
| `src/components/game/BidControls.vue` | カプセル型ステッパー・立体押し込みキー・カジノドック |
| `src/components/game/GameMobileLayout.vue` | 中央コアメダル向けモバイルステージ調整 |
| `docs/work-log.md` | 本エントリ |

### 明示的にやっていないこと
- Phase V2 以降の要素（Canvas パーティクルホスト、ステッパー連打コンボ＆火花、宣言スマッシュのヒットストップ/カメラシェイク、COYOTE 3 本爪カットイン＆加算コンボ公開、ハイブリッド SFX、Home/Lobby 統一）
- ゲームルール・`src/domain/game/`・Worker プロトコル・既存の `src/stores/localGame.ts` / `worker/*` の型エラー修正（Phase V1 スコープ外）

### 確認結果
- `npm test` — 30 files / 287 tests 全件パス
- `npm run lint` — 0 errors（既存 3 warnings のみ、変更ファイル 0 warnings）
- `npm run build` — 成功（PWA 生成含む）
- `npm run typecheck` — 変更ファイルでの新規エラー 0 件（既存の `src/stores/localGame.ts` / `worker/*` の 4 件のみ変わらず）

### 次に考えられる作業
1. ブラウザで PC（FHD 10 人卓含む）・モバイル実機/DevTools の表示確認
2. Phase V2（軽量 Canvas パーティクルホスト・ステッパー連打コンボ・宣言スマッシュ・特殊能力 FX 強化）へ進む


## 2026-12-27 — 商用デザインリニューアル Phase V2（宣言スマッシュ＆マイクロ・ドーパミン）

### 背景・目的
- `docs/commercial-redesign-plan.md` の Phase V2 として、毎手番の数字操作・宣言確定・特殊能力発動に物理的な爽快感（パーティクル・カメラパンチ・ヒットストップ・キネティックスタンプ・空間スキル FX）を導入する。

### 実施内容
1. **軽量 Canvas 物理パーティクルホスト＆FX バス**（`src/utils/fxBus.ts` 新規, `src/components/common/FxParticleCanvas.vue` 新規）
   - 常時砂塵／HEAT 連動の火の粉、物理スパーク爆発、紙吹雪を 1 枚の軽量フルビューポート `<canvas>` に統合。
   - モバイル/coarse-pointer では粒子数・DPR を自動間引き、`prefers-reduced-motion: reduce` で完全停止、`document.hidden` 時は rAF を自動停止。
2. **ステッパー連打コンボ**（`src/components/game/BidControls.vue`）
   - `＋` / `+1` / `+5` の連打で 11 段階の上昇音程スケール、ボタン位置からのマイクロ火花バースト、ダイヤルのバネ跳ね（`.bid-value-readout--kick`）＋コンボ過熱グロー（`.bid-value-readout--hot`）を発火。
3. **宣言スマッシュ＆カメラインパクト**（`src/components/game/CurrentBidDisplay.vue`, `src/views/GameView.vue`, `src/components/game/BidDeclareCutIn.vue`, `src/styles/main.css`）
   - 宣言着弾時に中央メダル座標からティア連動（通常 / NICE / BIG / WILD / ×2）の物理スパーク放射とカメラズームパンチ（`.cam-punch`）を発火。WILD CALL 時は強シェイク（`.cam-smash`）＋クリムゾン画面閃光＋一瞬ヒットストップ（65ms）。
   - `BidDeclareCutIn.vue` を斜体キネティックスタンプ叩きつけ演出＋スピードライン背景へ強化。
4. **特殊能力 FX 強化**（`src/components/game/ExtraActionCutIn.vue`, `src/components/game/PlayerCircle.vue`, `src/components/game/GameDesktopLayout.vue`）
   - `ExtraActionCutIn.vue` にスキル別 SVG オーバーレイ（ダブル落雷ボルト、リバース二重逆回転リング、ショット照準レティクル、ドロー紫閃カードウェーブ）と物理スパーク・カメラインパクトを追加。
   - `PlayerCircle.vue` に盤面空間 FX（ショット／ドロー照準ビーム＆ターゲットロックオン、リバース全盤回転リング、ダブル中央サージ）を実装（Worker プロトコル非変更でローカル・オンライン両対応）。

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/utils/fxBus.ts` | クライアント専用 FX イベントバス（パーティクル・紙吹雪・カメラ衝撃） |
| `src/components/common/FxParticleCanvas.vue` | 砂塵／火の粉・スパーク・紙吹雪統合 Canvas ホスト |
| `src/components/game/BidControls.vue` | ステッパー連打コンボ音程・ダイヤル跳ね・ボタン火花 |
| `src/components/game/CurrentBidDisplay.vue` | 宣言着弾スパーク＆カメラインパクト・WILD ヒットストップ連動 |
| `src/components/game/BidDeclareCutIn.vue` | キネティックスタンプ＆スピードライン演出強化 |
| `src/components/game/ExtraActionCutIn.vue` | ダブル落雷／リバース回転／ショット照準／ドロー SVG FX 強化 |
| `src/components/game/PlayerCircle.vue` | 盤面空間スキル FX（照準ビーム・リバース回転リング・ダブルサージ） |
| `src/components/game/GameDesktopLayout.vue` | `extraFx` を `PlayerCircle` へ受け渡し |
| `src/views/GameView.vue` | `FxParticleCanvas`・カメラパンチ／シェイク／ヒットストップ・画面フラッシュ統合 |
| `src/styles/main.css` | カメラ衝撃・フラッシュ・キネティックスタンプ・空間スキル FX・reduced-motion |
| `tests/utils/fxBus.test.ts` | `fxBus` 単体テスト追加 |
| `docs/work-log.md` | 本エントリ |

### 明示的にやっていないこと
- Phase V3 以降（COYOTE 3 本爪カットイン刷新・Balatro 式 1 枚ずつ加算コンボ公開、Phase V4 ハイブリッド SFX、Phase V5 ホーム／ロビー統一）

### 確認結果
- `npm test` — 31 files / 289 tests 全件パス
- `npm run lint` — 0 errors（既存 3 warnings のみ）
- `npm run build` — 成功（PWA 生成含む）
- `npm run typecheck` — 変更ファイルの新規エラー 0 件（既存の 4 件のみ）

### 次に考えられる作業
1. ブラウザ（`http://localhost:5173/` CPU 対戦・`http://localhost:5173/game?mock=1`）で Phase V2 の操作感・火花・カメラシェイク・特殊能力 FX を確認
2. Phase V3（COYOTE 3 本爪カットイン → Balatro 式「1 枚ずつ加算コンボ公開」）へ進む


## 2026-12-27 — 商用デザインリニューアル Phase V3（COYOTE 3 本爪カットイン → Balatro 式ライブ加算コンボ公開）

### 背景・目的
- `docs/commercial-redesign-plan.md` の Phase V3 として、ゲーム最大のクライマックスであるチャレンジ（COYOTE!）→ カード公開 → 勝敗決着を、3 本爪対決カットインと Balatro 式「1 枚ずつ加算コンボ公開」へ刷新する。

### 実施内容
1. **ライブ加算コンボ演出プランナー**（`src/utils/resultShowdown.ts` 新規, `tests/utils/resultShowdown.test.ts` 新規）
   - 公開データ（`RevealedCard[]` + `finalTotal`）から、他プレイヤー札の順次加算 → 自札の鼓動オープン → `MAX→0` による最大値札粉砕 → `×2` / `1/2` 倍率適用の演出ステップを純粋関数で生成。最終合計はドメイン確定値へ厳密収束。
2. **COYOTE! 3 本爪対決カットイン刷新**（`CoyoteCutIn.vue`, `useChallengeReveal.ts`, `GameView.vue`, `useGameSession.ts`）
   - 80ms ヒットストップ閃光＆強カメラシェイク → 3 本爪 SVG スラッシュ描画＋クリムゾン・ゴールドスパーク爆発 → 挑戦者 vs 宣言者の対決バンドスローズーム（約 2.45s、タップで即スキップ）へ刷新。
   - 卓上公開時の `card_flip` 音程を枚数に応じて上昇させるよう調整。
3. **卓上公開パネル＆公開カードタイルの拡張**（`CoyoteRevealPanel.vue`, `RevealCardTile.vue`）
   - `CoyoteRevealPanel.vue` に挑戦者 VS 宣言者のカジノ対決ヘッダーとカード枠の質感統一を適用。
   - `RevealCardTile.vue` にライブ集計中のバウンス強調（`scoring`）、自札オープン前の鼓動パルス（`heartbeat`）、`MAX→0` 粉砕クラック SVG＋`0` スタンプ（`shattered`）を追加。
4. **ResultView の Balatro 式ライブ加算コンボ＆ルビー宝石ライフ化**（`ResultView.vue`, `src/styles/main.css`）
   - `?` 引き直しオープン後、通常札を 1 枚ずつ跳ねさせながら音程上昇・カード位置からのマイクロ火花・`COMBO ×N` とともに合計をリアルタイム更新。
   - 自札は鼓動タメのあとに 3D 反転オープン、`MAX→0` 発動時は該当最大値札を粉砕＋破片スパーク、`×2` 時は合計カウンターが炎上＆ヒットストップ、`1/2` 時は半減演出を実行。
   - 最終激突で勝敗スラム＋紙吹雪シャワー＋ルビー宝石ライフ（`.life-gem` / `.life-gem--shattered`）表示。
   - スキップボタン・`prefers-reduced-motion`・タブ非表示（`visibilitychange`）・既存 dedupe 再表示時は即座に最終状態（粉砕マーク含む）へ安全に収束。

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/utils/resultShowdown.ts` | Balatro 式加算コンボ公開ステップ生成・音程カーブ（純粋関数） |
| `tests/utils/resultShowdown.test.ts` | `resultShowdown` 単体テスト |
| `src/components/game/CoyoteCutIn.vue` | 3 本爪 SVG スラッシュ・挑戦者 vs 宣言者対決バンド・ヒットストップ＆スパーク |
| `src/composables/useChallengeReveal.ts` | 宣言者アバター受け渡し・`card_flip` 上昇ピッチ |
| `src/composables/useGameSession.ts` | モックチャレンジへの宣言者アバター受け渡し |
| `src/views/GameView.vue` | `CoyoteCutIn` へ宣言者アバター渡し |
| `src/components/game/CoyoteRevealPanel.vue` | 対決ピル＆カード枠質感統一 |
| `src/components/game/RevealCardTile.vue` | `scoring` / `heartbeat` / `shattered`（クラック SVG＋0 スタンプ）対応 |
| `src/views/ResultView.vue` | ライブ加算コンボ公開・`FxParticleCanvas`・カメラインパクト・ルビー宝石ライフ |
| `src/styles/main.css` | 3 本爪・VS バンド・カード粉砕・鼓動・炎上カウンター・reduced-motion |
| `docs/work-log.md` | 本エントリ |

### 明示的にやっていないこと
- Phase V4（ハイブリッド AudioBuffer ローダー・新 SFX ID 追加・`sfxSynth.ts` 磨き上げ・`public/sfx/README.md`）
- Phase V5（HomeView / LobbyView 商用グレード統一＆総仕上げ）

### 確認結果
- `npm test` — 32 files / 292 tests 全件パス
- `npm run lint` — 0 errors（既存 3 warnings のみ）
- `npm run build` — 成功（PWA 生成含む）
- `npm run typecheck` — 変更ファイルの新規エラー 0 件（既存の 4 件のみ）

### 次に考えられる作業
1. ブラウザで `http://localhost:5173/game?mock=1`（「コヨーテ！」押下）や `http://localhost:5173/result?mock=1`（右下の「全演出」ボタンで何度でも再生可）を確認
2. Phase V4（ハイブリッド SFX エンジン：軽快シンセ磨き＋録音音源ローダー）へ進む


## 2026-12-27 — 商用デザインリニューアル Phase V4（ハイブリッド SFX エンジン）

### 背景・目的
- `docs/commercial-redesign-plan.md` の Phase V4 として、「通常 UI は軽快・タイトなシンセ、見せ場は `public/sfx/` の録音音源があれば優先再生・未配置時は自動シンセフォールバック」となるハイブリッド SFX エンジンを構築する。

### 実施内容
1. **ハイブリッド AudioBuffer ローダー新設**（`src/audio/sfxSampleLoader.ts` 新規）
   - `public/sfx/{id}.mp3` → `.ogg` の順で自動探索・デコードし、`AudioBuffer` をメモリキャッシュ。
   - `playSampleBuffer()` で `AudioBufferSourceNode` による `playbackRate = pitch` 付き低遅延再生を提供。
   - Cloudflare Pages (`_redirects`) / Vite dev の SPA フォールバック（HTTP 200 `text/html`）を Content-Type 検査（`isAcceptableAudioContentType`）で除外し、未配置 / 404 / デコード失敗はセッション内 1 回のみ判定してキャッシュ（通信スパム防止）。
2. **新 SFX ID 追加＆カタログ拡張**（`src/audio/sfxTypes.ts`, `src/audio/index.ts`）
   - `bid_wild` / `count_ping` / `special_shatter` / `special_boost` の 4 ID を追加（既存 ID の優先度・クールダウン・ダッキング契約は完全維持）。
   - 録音差し替え推奨の見せ場 8 ID（`SAMPLE_SHOWCASE_IDS`: `coyote` / `card_flip` / `bid_wild` / `special_shatter` / `special_boost` / `result_slam` / `result_win` / `result_lose`）を定義。
3. **SfxEngine ハイブリッド化＆ピークリミッター**（`src/audio/sfxEngine.ts`）
   - `unlock()` 時にマスタバスへ軽量ピークリミッター（`DynamicsCompressorNode`）を挿入し、連打や加算コンボ時のデジタルクリップを防止。あわせて見せ場 ID をバックグラウンド先読み。
   - `play()` はキャッシュ済み `AudioBuffer` があれば即座に録音再生（`source: 'sample'`）、未配置／読込中／失敗時は遅延ゼロで `sfxSynth.ts` に自動フォールバック（`source: 'synth'`）。テストの `dryRun` 時は通信・AudioContext 生成なし（`source: 'dry_run'`）。
4. **`sfxSynth.ts` の軽快ブラッシュアップ＆新 ID 発火配線**（`src/audio/sfxSynth.ts`, `CurrentBidDisplay.vue`, `ResultView.vue`）
   - 重い残響や長いブラスを避け、ホワイトノイズバッファの `WeakMap` 再利用＋フィルタ付き打音で全 15 ID をタイトに再チューニング（カジノチップクリック `ui_tick`、木製バンパー `ui_boundary`、3 本爪スラッシュ連動 `coyote`、ガラス粉砕 `special_shatter`、倍率チャージ `special_boost`、上昇スコア音 `count_ping`、WILD スマッシュ `bid_wild` 等）。
   - `CurrentBidDisplay.vue` の WILD CALL を `bid_wild` に、`ResultView.vue` の加算カウントを `count_ping`・自札前鼓動を `timer_pulse`・`MAX→0` を `special_shatter`・`×2`/`1/2` を `special_boost` に接続。
5. **配置ガイド＆単体テスト整備**（`public/sfx/README.md`, `tests/audio/sfxSampleLoader.test.ts`, `tests/audio/sfxEngine.test.ts`, `tests/audio/sfxPolicy.test.ts`）
   - `public/sfx/README.md` に命名規則・見せ場 ID 表・推奨尺（50ms〜1.2s）・頭出し 0ms・音量目安（-1 dBTP / -14〜-12 LUFS）を明記。
   - `.mp3` / `.ogg` フォールバック・SPA HTML 拒否・デコード失敗キャッシュ・重複ロード抑止・ハイブリッド録音優先 vs シンセフォールバック・全 15 ID の合成テストを追加。

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/audio/sfxSampleLoader.ts` | ハイブリッド `AudioBuffer` ローダー＆低遅延サンプル再生（新規） |
| `src/audio/sfxTypes.ts` | 新 4 ID（`bid_wild` / `count_ping` / `special_shatter` / `special_boost`）・`SAMPLE_SHOWCASE_IDS` 追加 |
| `src/audio/sfxEngine.ts` | ハイブリッド再生・見せ場先読み・軽量ピークリミッター・テストフック拡張 |
| `src/audio/sfxSynth.ts` | 全 15 ID の軽快・タイトな商用シンセ再チューニング＋ノイズバッファ再利用 |
| `src/audio/index.ts` | `SfxSampleLoader` / `SAMPLE_SHOWCASE_IDS` / `SfxPlaySource` 等を公開 |
| `src/components/game/CurrentBidDisplay.vue` | WILD CALL 時に `bid_wild` を発火 |
| `src/views/ResultView.vue` | 加算コンボ／鼓動／`MAX→0`／`×2`・`1/2` を新 SFX ID へ接続 |
| `public/sfx/README.md` | 録音 SFX アセット差し替えガイド（新規） |
| `tests/audio/sfxSampleLoader.test.ts` | サンプルローダー単体テスト（新規） |
| `tests/audio/sfxEngine.test.ts` | ハイブリッド録音優先・シンセフォールバック・全 15 ID 再生テスト追加 |
| `tests/audio/sfxPolicy.test.ts` | 新 4 ID の優先度・ダッキング検証追加 |
| `docs/work-log.md` | 本エントリ |

### 明示的にやっていないこと
- 録音音声ファイル本体（`.mp3` / `.ogg`）の同梱（任意で `public/sfx/` へドロップするだけで自動有効化）
- Phase V5（HomeView / LobbyView の商用グレード統一＆モバイル/FHD 密度検証・`docs/ui-mock.md` 同期）

### 確認結果
- `npm test` — 33 files / 303 tests 全件パス
- `npm run lint` — 0 errors（既存 3 warnings のみ、変更ファイル 0 warnings）
- `npm run build` — 成功（PWA 生成含む）
- `npm run typecheck` — 変更ファイルの新規エラー 0 件（既存の `src/stores/localGame.ts` / `worker/*` の 4 件のみ変わらず）

### 次に考えられる作業
1. ブラウザで `http://localhost:5173/game?mock=1`（ステッパー連打・WILD 宣言・COYOTE!）や `http://localhost:5173/result?mock=1`（加算コンボ・`MAX→0`・`×2`）の音質・キレを試聴確認
2. 必要なら見せ場用の `.mp3` を `public/sfx/` へ配置して録音差し替えを確認
3. Phase V5（ホーム画面・ロビー画面の商用グレード統一＆総仕上げ）へ進む


## 2026-12-27 — 商用デザインリニューアル Phase V5（ホーム・ロビー統一＆総仕上げ）

### 背景・目的
- `docs/commercial-redesign-plan.md` の最終フェーズ（Phase V5）として、HomeView・LobbyView・AppLogo・AppHeader を「案A Royal Fever（月夜カジノ×砂漠）」商用グレードへ統一し、アプリ起動から対戦・リザルトまで一貫した質感に仕上げる。

### 実施内容
1. **鍛造真鍮ロゴオーブ＆ヘッダー統一**（`src/components/common/AppLogo.vue`, `src/components/common/AppHeader.vue`, `src/styles/main.css`）
   - `AppLogo.vue` に鍛造真鍮リム（`.rf-logo-orb`）・メタリックゴールド文字（`.rf-wordmark`）と、ホーム向け `hero` モード（発光ハロー `.rf-logo-orb__halo`、`prefers-reduced-motion` で停止）を追加。
   - `AppHeader.vue` にベルベット＆真鍮ヘアライン（`.rf-app-header`）を適用し、高さを変えずに全画面クロムを統一。
2. **HomeView の商用グレード統一**（`src/views/HomeView.vue`, `src/components/common/AvatarPicker.vue`）
   - 背景に `FxParticleCanvas`（常時砂塵パーティクル、モバイル自動間引き・`prefers-reduced-motion` で停止）を統合。
   - ヒーロー帯に真鍮アイブロー（`.rf-hero-eyebrow`）＋ `<AppLogo size="lg" hero />` を配置しつつ、SP / FHD で CTA がファーストビューに収まるコンパクトな縦リズムを維持。
   - プロフィール／ルーム作成（`.rf-surface--hero`）／ルーム参加（`.rf-surface`＋凹型コード入力 `.rf-code-input`）／再接続バナー（`.rf-surface--emerald`）をモバイル GPU 安全（`backdrop-filter` 非依存の濃色グラデ）な Royal Fever カードへ刷新。
   - 主要 CTA 押下時のマイクロ火花（`emitParticleBurst`）と軽快なクリック音（`playSfx('ui_tick')`）を接続。
3. **LobbyView の商用グレード統一**（`src/views/LobbyView.vue`）
   - 背景に `FxParticleCanvas`（全員準備完了時は `heat="warm"` 連動）を統合。
   - 横長コードヒーロー（`.rf-lobby-hero`＋凹型コードプレート `.rf-code-plate`）を刷新し、コピーボタンに粒子＆SFX フィードバックを追加。
   - 席カードを鍛造ベルベットフレーム（`.rf-lobby-seat`）・準備完了エメラルド発光（`.rf-lobby-seat--ready`＋発光チェック `.rf-ready-badge`）・空席スロット（`.rf-lobby-seat--empty`）へ刷新。
   - 設定サマリータグ（`.rf-setting-tag`）と下固定操作ドック（`.rf-lobby-dock`・開始可能時の `.rf-start-ready` パルス）を統一。
4. **ドキュメント同期**（`docs/ui-mock.md`）
   - Phase V1–V5 完了後の画面構成・デザインシステム・ハイブリッド SFX・Canvas FX ホストを反映。

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/styles/main.css` | Phase V5 向け `.rf-app-header` / `.rf-logo-orb` / `.rf-wordmark` / `.rf-surface*` / `.rf-lobby-*` / `.rf-setting-tag` / `reduced-motion` 追加 |
| `src/components/common/AppLogo.vue` | 鍛造真鍮ロゴオーブ・メタリックロゴ・`hero` 発光ハロー追加 |
| `src/components/common/AppHeader.vue` | `.rf-app-header` 適用 |
| `src/components/common/AvatarPicker.vue` | コンパクトポートレート枠の質感・ホバー微調整 |
| `src/views/HomeView.vue` | `FxParticleCanvas`・ヒーローロゴ・Royal Fever カード群・CTA マイクロ火花＆SFX |
| `src/views/LobbyView.vue` | `FxParticleCanvas`・横長コードヒーロー・高級席カード＆準備完了エメラルド発光・設定タグ＆下部ドック統一 |
| `docs/ui-mock.md` | Phase V1–V5 完了後の UI 仕様へ同期 |
| `docs/work-log.md` | 本エントリ |

### 明示的にやっていないこと
- 実機/ヘッドレスブラウザ（Playwright 未導入環境）での自動スクショ計測（`page-scroll` / `page-fixed`・SP/FHD max-width・`safe-bottom` 契約および `prefers-reduced-motion` / coarse-pointer ガードレールを構造面で維持）
- 既存の `src/stores/localGame.ts` / `worker/*` の未修正型エラー（4 件）

### 確認結果
- `npm test` — 33 files / 303 tests 全件パス
- `npm run lint` — 0 errors（既存 3 warnings のみ、変更ファイル 0 warnings）
- `npm run build` — 成功（PWA 生成含む）
- `npm run typecheck` — 変更ファイルの新規エラー 0 件（既存の 4 件のみ変わらず）

### 次に考えられる作業
1. ブラウザで `/`（ホーム）・`/lobby`（待機ロビー）・`/game?mock=1`（対戦卓）・`/result?mock=1`（Balatro 式加算コンボ公開）を通し確認
2. 必要なら見せ場用の録音音源（`.mp3`）を `public/sfx/` へ配置して試聴・微調整
3. 問題なければ Phase V1〜V5 の変更をコミット


## 2026-12-27 — トップページ＆待機ロビーの情報設計・ビジュアル・UX見直し

### 背景・目的
- Phase V5 で Royal Fever トーンへの質感統一を完了したあと、トップページ（`HomeView.vue`）と待機ロビー（`LobbyView.vue`）について、PC・スマホ双方での情報設計・ファーストビュー密度・招待体験・世界観のつながりを見直した。

### 実施内容
1. **招待リンク＆コード正規化ヘルパー新設**（`src/online/inviteLink.ts`, `tests/online/inviteLink.test.ts`）
   - ルームコード正規化（全角英数→半角・大文字・最大6文字）、`?code=` / `?join=` クエリ抽出、`/?code=XXXXXX` 招待URL生成、Web Share API 利用判定を共通化。
2. **トップページ（`HomeView.vue`）刷新**
   - 画面上部にスリムなユーティリティバー（アイブロー・遊び方・音/振動設定）を配置し、下部の折りたたみ「ゲーム設定」を**サウンド・触覚設定モーダル**へ移設してトップをスリム化。
   - ヒーロー帯に既存 `BidCard`（`+15` / 自札 `?` / `×2`、`describe=false`）を使った扇形ミニカード装飾を追加し、対戦卓との世界観を接続（`prefers-reduced-motion` で静止）。
   - 「ルームを作る」と「コードで参加」をエメラルドフェルト質感の**1枚の統合プレイカード**（`.rf-surface--table`）へ集約し、`onlineGame.lastError` の重複表示を解消。
   - 招待URL（`/?code=XXXXXX`）で開いた際にコードを自動入力し、最優先で「招待ルームに参加」バナーを表示する導線を追加。
3. **待機ロビー（`LobbyView.vue`）刷新**
   - コードヒーローを招待アクション専用（コードプレートタップコピー・コードコピー・**招待リンクコピー**・対応端末のネイティブ共有）に整理し、人数・準備数の重複表示を排除。
   - 参加者エリアをエメラルドフェルトのテーブルラウンジ枠（`.rf-surface--table` / 全員準備時 `.rf-surface--table-ready`）で囲み、**準備完了プログレスバー**を追加。
   - 空席10枠の常時羅列を廃止し、**「＋ 友だちを招待」アクション付き空席カード1枠＋残り参加可能人数テキスト**のスマート表示へ変更。
   - 自分の席カード上の「編集」バッジとヘッダーの自分アバターからプロフィール編集を開けるようにし、下部固定ドックからプロフィール小箱と「ルームを解散」を外して**準備完了＋開始＋1行ガイド**へ大幅スリム化。
   - ホストがヘッダーの「退出」を押した際に「自分だけ退出する（ホスト移譲）／ルームを解散する（全員終了）／キャンセル」を選べる選択ダイアログを追加し、ルーム設定モーダル最下部にも控えめな解散導線を配置。
4. **モーダル質感統一＆スタイル追加**（`src/styles/main.css`, `AvatarPicker.vue`, `AppConfirmDialog.vue`, `docs/ui-mock.md`）
   - `.rf-modal-panel`・`.rf-surface--table`・`.rf-hero-cards`・`.rf-ready-progress`・`.rf-lobby-seat--invite` を追加し、トップ・ロビー間の質感とモーダル枠を統一。

### 主なパス変更
| パス | 内容 |
|------|------|
| `src/online/inviteLink.ts` | コード正規化・招待URL生成・クエリ抽出ヘルパー（新規） |
| `tests/online/inviteLink.test.ts` | 招待URLヘルパー単体テスト（新規） |
| `src/styles/main.css` | テーブルラウンジ枠・扇形ミニカード・準備プログレス・招待空席・モーダル統一スタイル追加 |
| `src/views/HomeView.vue` | 統合プレイカード・招待URL自動参加・扇形カード装飾・設定モーダル化・エラー重複解消 |
| `src/views/LobbyView.vue` | スマート空席・招待リンクコピー/共有・準備プログレス・スリム下部ドック・ホスト退出/解散ダイアログ |
| `src/components/common/AvatarPicker.vue` | モーダル枠を `.rf-modal-panel` へ統一 |
| `src/components/common/AppConfirmDialog.vue` | 確認ダイアログ枠を `.rf-modal-panel` へ統一 |
| `docs/ui-mock.md` | トップ・ロビー現状仕様を同期 |
| `docs/work-log.md` | 本エントリ |

### 明示的にやっていないこと
- ゲームルール・Worker プロトコルの変更
- ヘッドレスブラウザによる自動スクリーンショット計測（Playwright 未導入環境のため、ブラウザ実機での最終目視確認を想定）
- 既存の `src/stores/localGame.ts` / `worker/*` の未修正型エラー（4件）

### 確認結果
- `npm test` — 34 files / 307 tests 全件パス
- `npm run lint` — 0 errors（変更ファイル 0 warnings、既存 3 warnings のみ）
- `npm run build` — 成功（PWA 生成含む）
- `npm run typecheck` — 変更ファイルの新規エラー 0 件（既存 4 件のみ）

### 次に考えられる作業
1. ブラウザで `/`（通常および `/?code=AB7KQ2` の招待URL状態）と `/lobby`（オンライン / モック）の PC・スマホ表示を確認
2. 必要ならスマホ実機での Web Share 動作や余白・文字サイズの微調整
