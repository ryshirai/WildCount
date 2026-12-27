# Wild Count — 商用デザイン＆ドーパミン演出 本番実装計画

作成日: 2026-12-27  
モック参照: `docs/mockups/commercial-design-mock.html`  
設計メモ: `docs/commercial-design-proposals.md`

---

## 1. 確定方針（ユーザー承認済み）

| 軸 | 確定内容 |
|---|---|
| **ビジュアルベース** | **案A「Royal Fever（月夜カジノ）」** — 深エメラルドのベルベット卓 × 鍛造真鍮リム × 象牙カード × 既存 15 体の動物アバター調和 |
| **演出のキレ** | **案C「Neon Overdrive」寄り** — ヒットストップ（一瞬反転/白閃）、カメラズームパンチ、強シェイク、キネティックスタンプ、ホログラム反射 |
| **対象範囲** | 全 4 本柱（対戦テーブル刷新 / 宣言スマッシュ / COYOTE→Balatro式加算コンボ公開 / ホーム・ロビー統一） |
| **サウンド方針** | **ハイブリッド構成** — 通常 UI 操作は現行 `sfxSynth.ts` の軽快・タイトなシンセをベースに磨き上げ、見せ場（`coyote` / `card_flip` / `bid_wild` / `special_shatter` / `special_x2` / `result_win` / `result_lose`）は `public/sfx/` の録音音源があれば優先再生・未配置時は自動シンセフォールバック |
| **ガードレール** | ゲームルール・`src/domain/game/`・Worker プロトコル非変更 / `prefers-reduced-motion`・モバイル GPU（`backdrop-filter` 負荷等）・FHD/SP レスポンシブ契約を維持 |

---

## 2. 段階実装フェーズ（Phase V1〜V5）

各フェーズごとに `npm run typecheck` / `npm test` / `npm run lint` / `npm run build` を緑に保ちながら進める。

### Phase V1 — マテリアル基盤＆対戦テーブル刷新
- **目的**: 「Web フォーム感」を消し、画面を開いた瞬間に商用ゲーム卓に見える土台を作る
- **主な内容**:
  1. **3 層ラグジュアリー楕円テーブル**（外真鍮リム → ダークウッドクッション → 織り目エメラルドフェルト＋コンパス透かし＋HEAT 連動回転リング）
  2. **手番スポットライト**（中央から現在手番席へ回転追従する光柱）
  3. **物理 3D カード刷新**（象牙/特殊ホイル/裏面紋章、下端厚みエッジ、PC ホバー時 3D チルト＆虹色ホログラム反射、`BidCard.vue` / `RevealCardTile.vue`）
  4. **席プレート＆ライフ宝石**（フラット絵文字ハート → 宝石カット/発光スタイル、`PlayerSeat.vue` / `LifeHearts.vue`）
  5. **HEAT 炎上コア＆3D 立体操作ドック**（中央メダルの炎上オーラ・HEAT ピップバー、立体押し込み「宣言」「コヨーテ」ボタン、`CurrentBidDisplay.vue` / `BidControls.vue`）
- **主な対象**: `src/styles/main.css`, `GameDesktopLayout.vue`, `PlayerCircle.vue`, `PlayerSeat.vue`, `LifeHearts.vue`, `BidCard.vue`, `CurrentBidDisplay.vue`, `BidControls.vue`

### Phase V2 — 宣言スマッシュ＆マイクロ・ドーパミン（Juice）
- **目的**: 毎手番の数字操作と宣言確定に物理的な爽快感を入れる
- **主な内容**:
  1. **軽量 Canvas 物理パーティクルホスト**（`FxParticleCanvas.vue` 新規）：常時砂塵/火の粉（モバイルは粒子数自動間引き、`prefers-reduced-motion` で停止）＋宣言着弾スパーク・ステッパー連打火花・紙吹雪を 1 枚の軽量 Canvas に統合
  2. **ステッパー連打コンボ**: `+1 / +5` 連打でボタン火花＋ダイヤル跳ね＋音程上昇スケール
  3. **宣言スマッシュ**: カメラズームパンチ＆シェイク、WILD CALL 時の一瞬白閃・ヒットストップ、キネティックスタンプ叩きつけ（`BidDeclareCutIn.vue` 強化）
  4. **特殊能力 FX 強化**: ダブル落雷 SVG / リバース回転リング / ショット照準ビーム（`ExtraActionCutIn.vue` / `PlayerCircle.vue`）
- **主な対象**: `src/components/common/FxParticleCanvas.vue`（新規）, `BidControls.vue`, `CurrentBidDisplay.vue`, `BidDeclareCutIn.vue`, `ExtraActionCutIn.vue`, `GameView.vue`

### Phase V3 — COYOTE! 対決カットイン → Balatro 式「1枚ずつ加算コンボ公開」
- **目的**: このゲーム最大の山場（チャレンジ→公開→勝敗）を最高の中毒体験にする
- **主な内容**:
  1. **COYOTE! 対決カットイン刷新**（`CoyoteCutIn.vue`）：一瞬の反転フラッシュ → 3 本爪スラッシュ SVG ＋スパーク爆発 → 挑戦者 vs 宣言者の対決スローズーム（約 2.4s、タップで即スキップ）
  2. **ライブ加算コンボ公開**（`ResultView.vue` / `CoyoteRevealPanel.vue`）：
     - `lastOutcome.calculation` の公開データに基づき、通常札を 1 枚ずつ跳ねさせながら音程上昇で合計カウントアップ
     - `MAX→0` 発動時に該当する最大値札を粉砕（`shattered`）＆破片パーティクル
     - 自分の額札（`isSelf`）を鼓動音のあと 3D 反転オープン（`?` 引き直し札も同様にドラマチック展開）
     - `×2` / `1/2` 倍率札で合計カウンターが炎上＆倍化演出
     - 最終合計 vs 宣言値の激突 → ライフ宝石粉砕 → 紙吹雪＆ファンファーレ
     - スキップボタン / `prefers-reduced-motion` / タブ非表示時は即座に最終状態へ収束（既存 dedupe 維持）
- **主な対象**: `CoyoteCutIn.vue`, `CoyoteRevealPanel.vue`, `ResultView.vue`, `RevealCardTile.vue`, `src/styles/main.css`

### Phase V4 — ハイブリッド SFX エンジン（軽快シンセ磨き ＋ 録音音源ローダー）
- **目的**: 重くならず・ちゃっちくならない「軽快＆キレのある商用サウンド」を実現する
- **主な内容**:
  1. **ハイブリッド AudioBuffer ローダー**（`src/audio/sfxSampleLoader.ts` 新規 + `sfxEngine.ts` 拡張）：
     - `public/sfx/{id}.mp3`（または `.ogg`）が存在すれば `AudioBufferSourceNode` で `playbackRate = pitch` 付き低遅延再生
     - 未配置 / 404 / デコード失敗 / テスト `dryRun` 時は自動で `sfxSynth.ts` にフォールバック
  2. **新 SFX ID 追加**（`sfxTypes.ts`）：`bid_wild`, `count_ping`, `special_shatter`, `special_boost`（既存 ID の互換・優先度・クールダウン・テスト完全維持）
  3. **現行 `sfxSynth.ts` の軽快ブラッシュアップ**: 重い残響や長いブラスを避け、タイトでキレのある打音・チップクリック・ガラス割り・上昇スケールにチューニング
  4. **`public/sfx/README.md` 整備**: 録音音源差し替え用の命名規則・推奨尺（50ms〜1.2s）・音量目安を明記
- **主な対象**: `src/audio/*`, `tests/audio/*`, `public/sfx/README.md`

### Phase V5 — ホーム画面・ロビー画面の商用グレード統一＆総仕上げ
- **目的**: アプリを開いた瞬間から対戦・リザルトまで一貫した「月夜カジノ×砂漠」製品品質に揃える
- **主な内容**:
  1. **HomeView**: 輝くロゴオーブ・立体ゴールド/ティール CTA・背景砂塵パーティクル・プロフィールカードの質感統一
  2. **LobbyView**: 横長コードヒーロー・席カードの高級フレーム＆準備完了エメラルド発光・設定タグと開始ボタンの統一
  3. **モバイル/FHD 密度検証・ドキュメント同期**: 短画面でのクリップゼロ確認、`docs/ui-mock.md`・`docs/work-log.md` 更新
- **主な対象**: `HomeView.vue`, `LobbyView.vue`, `AppLogo.vue`, `docs/ui-mock.md`
