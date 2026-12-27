<script setup lang="ts">
/**
 * Game screen orchestrator.
 * R3: logic → useGameSession / useChallengeReveal;
 * PC/SP markup → GameDesktopLayout / GameMobileLayout;
 * coyote grid → CoyoteRevealPanel. FX mount points unchanged.
 */
import { onMounted, onUnmounted, ref } from 'vue'
import { useGameSession } from '@/composables/useGameSession'
import { useIsMdUp } from '@/composables/useBreakpoint'
import { onCameraImpact, type CameraImpactEvent, type ScreenFlashTone } from '@/utils/fxBus'
import GameDesktopLayout from '@/components/game/GameDesktopLayout.vue'
import GameMobileLayout from '@/components/game/GameMobileLayout.vue'
import CoyoteCutIn from '@/components/game/CoyoteCutIn.vue'
import RoundStartBanner from '@/components/game/RoundStartBanner.vue'
import ExtraActionCutIn from '@/components/game/ExtraActionCutIn.vue'
import BidDeclareCutIn from '@/components/game/BidDeclareCutIn.vue'
import FloatingReactionsHost from '@/components/game/FloatingReactionsHost.vue'
import StampPickerSheet from '@/components/game/StampPickerSheet.vue'
import DeckInfoModal from '@/components/game/DeckInfoModal.vue'
import FxParticleCanvas from '@/components/common/FxParticleCanvas.vue'
import AppConfirmDialog from '@/components/common/AppConfirmDialog.vue'
import AppToast from '@/components/common/AppToast.vue'
import HelpModal from '@/components/common/HelpModal.vue'
import MockBadge from '@/components/common/MockBadge.vue'

const s = useGameSession()
const { onlineGame, allowUiMock } = s
/**
 * Mount only one layout — dual trees doubled re-render cost on chat/stamp.
 * md+ (768): ellipse table (tablet + desktop). Phone (&lt;768): carousel.
 */
const isMdUp = useIsMdUp()

/** Phase V2: camera zoom punch / smash, brief hitstop, and radial screen flash */
const camClass = ref<'cam-punch' | 'cam-smash' | null>(null)
const hitstopActive = ref(false)
const screenFlash = ref<{ key: number; tone: ScreenFlashTone } | null>(null)
let camTimer: ReturnType<typeof setTimeout> | null = null
let hitstopTimer: ReturnType<typeof setTimeout> | null = null
let flashTimer: ReturnType<typeof setTimeout> | null = null
let flashSeq = 0
let unsubImpact: (() => void) | null = null

function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

function handleCameraImpact(ev: CameraImpactEvent) {
  if (prefersReducedMotion()) return

  // Re-trigger animation cleanly
  camClass.value = null
  if (camTimer) clearTimeout(camTimer)
  requestAnimationFrame(() => {
    camClass.value = ev.intensity === 'smash' ? 'cam-smash' : 'cam-punch'
    camTimer = setTimeout(
      () => {
        camClass.value = null
        camTimer = null
      },
      ev.intensity === 'smash' ? 560 : 350,
    )
  })

  if (ev.hitstopMs && ev.hitstopMs > 0) {
    hitstopActive.value = true
    if (hitstopTimer) clearTimeout(hitstopTimer)
    hitstopTimer = setTimeout(() => {
      hitstopActive.value = false
      hitstopTimer = null
    }, Math.min(110, ev.hitstopMs))
  }

  if (ev.flash) {
    if (flashTimer) clearTimeout(flashTimer)
    screenFlash.value = { key: ++flashSeq, tone: ev.flash }
    flashTimer = setTimeout(() => {
      screenFlash.value = null
      flashTimer = null
    }, 460)
  }
}

onMounted(() => {
  unsubImpact = onCameraImpact(handleCameraImpact)
})

onUnmounted(() => {
  unsubImpact?.()
  if (camTimer) clearTimeout(camTimer)
  if (hitstopTimer) clearTimeout(hitstopTimer)
  if (flashTimer) clearTimeout(flashTimer)
})
</script>

<template>
  <div class="page-fixed desert-bg safe-x">
    <!-- Online: waiting for first view snapshot -->
    <div
      v-if="s.isOnline && !s.room"
      class="relative z-10 mx-auto flex h-full w-full max-w-lg flex-col items-center justify-center gap-4 px-4 safe-top safe-bottom"
    >
      <p class="text-sm text-sand-dim">
        {{
          onlineGame.reconnecting || onlineGame.connection === 'connecting'
            ? 'ルームに再接続しています…'
            : 'ゲームの状態を読み込んでいます…'
        }}
      </p>
      <p v-if="onlineGame.lastError" class="text-center text-xs text-red-200">
        {{ onlineGame.lastError }}
      </p>
      <div class="flex flex-wrap items-center justify-center gap-2">
        <button
          v-if="onlineGame.connection !== 'open' && onlineGame.canAttemptResume"
          type="button"
          class="btn-teal text-sm"
          :disabled="onlineGame.reconnecting"
          @click="s.manualReconnect"
        >
          再接続
        </button>
        <button type="button" class="btn-ghost" @click="s.requestLeaveGame">
          {{ onlineGame.isRoomClosed ? 'ホームへ' : '退出' }}
        </button>
      </div>
      <MockBadge />
    </div>

    <div
      v-else-if="s.room"
      class="game-camera-stage flex h-full min-h-0 flex-1 flex-col"
      :class="[camClass, hitstopActive ? 'hitstop-invert' : '']"
    >
      <GameDesktopLayout
        v-if="isMdUp"
        v-model:draft-bid="s.draftBid"
        v-model:desktop-side-tab="s.desktopSideTab"
        :room="s.room"
        :game-view="s.gameView"
        :show-online-disconnect="s.showOnlineDisconnect"
        :reconnecting="onlineGame.reconnecting"
        :reconnect-attempt="onlineGame.reconnectAttempt"
        :last-error="onlineGame.lastError"
        :can-attempt-resume="onlineGame.canAttemptResume"
        :pace-hint="s.paceHint"
        :turn-clock="s.turnClock"
        :awaiting-result-view="s.awaitingResultView"
        :bots-running="s.botsRunning"
        :coyote-banner="s.coyoteBanner"
        :reveal-cards="s.revealCards"
        :revealed-count="s.revealedCount"
        :cards-reveal-done="s.cardsRevealDone"
        :show-forfeit-end="s.showForfeitEnd"
        :pending-lobby-return="!!(s.isOnline && onlineGame.pendingLobbyReturn)"
        :forfeit-end-title="s.forfeitEndTitle"
        :forfeit-end-detail="s.forfeitEndDetail"
        :waiting-for-result-peers="s.waitingForResultPeers"
        :min-bid="s.minBid"
        :forbidden-bid-value="s.forbiddenBidValue"
        :can-declare="s.canDeclare"
        :can-challenge="s.canChallenge"
        :can-same="s.canSame"
        :can-change="s.canChange"
        :extras-allowed="s.extrasAllowed"
        :bid-target-options="s.bidTargetOptions"
        :is-online="s.isOnline"
        :chat-messages="onlineGame.chatMessages"
        :self-player-id="onlineGame.playerId"
        :self-stamp-avatar-id="s.selfStampAvatarId"
        :chat-connection-open="onlineGame.connection === 'open'"
        :avatar-for-player="s.chatAvatarForPlayer"
        :table-drama="s.tableDrama"
        :extra-fx="s.extraFx"
        @help="s.openHelp"
        @deck="s.openDeckInfo"
        @leave="s.requestLeaveGame"
        @reconnect="s.manualReconnect"
        @skip-reveal="s.skipCardReveal"
        @open-result="s.openResult"
        @go-lobby-rematch="s.goToLobbyAfterRematch"
        @play-again="s.playAgainFromForfeit"
        @declare="s.onDeclare"
        @challenge="s.onChallenge"
        @same="s.onSame"
        @change="s.onChange"
        @send-chat="s.onSendChat"
        @reaction="s.onSendReaction"
        @open-stamp-sheet="s.openStampSheet"
      />

      <GameMobileLayout
        v-else
        v-model:draft-bid="s.draftBid"
        v-model:mobile-tab="s.mobileTab"
        v-model:stamp-sheet-open="s.stampSheetOpen"
        :room="s.room"
        :game-view="s.gameView"
        :show-online-disconnect="s.showOnlineDisconnect"
        :reconnecting="onlineGame.reconnecting"
        :reconnect-attempt="onlineGame.reconnectAttempt"
        :last-error="onlineGame.lastError"
        :can-attempt-resume="onlineGame.canAttemptResume"
        :pace-hint="s.paceHint"
        :turn-clock="s.turnClock"
        :awaiting-result-view="s.awaitingResultView"
        :bots-running="s.botsRunning"
        :coyote-banner="s.coyoteBanner"
        :reveal-cards="s.revealCards"
        :revealed-count="s.revealedCount"
        :cards-reveal-done="s.cardsRevealDone"
        :show-forfeit-end="s.showForfeitEnd"
        :pending-lobby-return="!!(s.isOnline && onlineGame.pendingLobbyReturn)"
        :forfeit-end-title="s.forfeitEndTitle"
        :forfeit-end-detail="s.forfeitEndDetail"
        :min-bid="s.minBid"
        :forbidden-bid-value="s.forbiddenBidValue"
        :can-declare="s.canDeclare"
        :can-challenge="s.canChallenge"
        :can-same="s.canSame"
        :can-change="s.canChange"
        :extras-allowed="s.extrasAllowed"
        :bid-target-options="s.bidTargetOptions"
        :is-online="s.isOnline"
        :chat-messages="onlineGame.chatMessages"
        :self-player-id="onlineGame.playerId"
        :self-stamp-avatar-id="s.selfStampAvatarId"
        :chat-connection-open="onlineGame.connection === 'open'"
        :avatar-for-player="s.chatAvatarForPlayer"
        :table-drama="s.tableDrama"
        @help="s.openHelp"
        @deck="s.openDeckInfo"
        @leave="s.requestLeaveGame"
        @reconnect="s.manualReconnect"
        @skip-reveal="s.skipCardReveal"
        @open-result="s.openResult"
        @go-lobby-rematch="s.goToLobbyAfterRematch"
        @play-again="s.playAgainFromForfeit"
        @declare="s.onDeclare"
        @challenge="s.onChallenge"
        @same="s.onSame"
        @change="s.onChange"
        @send-chat="s.onSendChat"
        @reaction="s.onSendReaction"
        @toggle-chat="s.toggleMobileChat"
        @toggle-log="s.toggleMobileLog"
        @close-drawer="s.closeMobileDrawer"
        @open-stamp-sheet="s.openStampSheet"
      />
    </div>

    <div
      v-else
      class="flex flex-1 items-center justify-center text-sm text-sand-dim"
    >
      セッションを準備中…
    </div>

    <!-- Phase V2: Lightweight physical particle + ambient ember Canvas host -->
    <FxParticleCanvas :heat="s.tableDrama?.heat ?? 'none'" />

    <!-- Phase V2: Radial screen flash on heavy declare / skill / WILD CALL -->
    <div
      v-if="screenFlash"
      :key="`flash-${screenFlash.key}`"
      class="fx-screen-flash"
      :class="`fx-screen-flash--${screenFlash.tone}`"
      aria-hidden="true"
    />

    <!-- Your-turn edge glow (wave-2 dopamine) -->
    <div
      v-if="s.showTurnEdge"
      class="turn-edge-glow"
      aria-hidden="true"
    />

    <!-- Round start slam -->
    <RoundStartBanner
      v-if="s.roundBannerVisible"
      :key="`round-${s.roundBannerNum}`"
      :round="s.roundBannerNum"
      @done="s.onRoundBannerDone"
    />

    <!-- Coyote cut-in overlay -->
    <CoyoteCutIn
      v-if="s.cutInPayload"
      :challenger-name="s.cutInPayload.challengerName"
      :challenger-avatar="s.cutInPayload.challengerAvatar"
      :challenger-avatar-src="s.cutInPayload.challengerAvatarSrc"
      :bidder-name="s.cutInPayload.bidderName"
      :bidder-avatar="s.cutInPayload.bidderAvatar"
      :bidder-avatar-src="s.cutInPayload.bidderAvatarSrc"
      :bid-value="s.cutInPayload.bidValue"
      @done="s.onCutInDone"
    />

    <!-- 特殊能力 / セイム / チェンジ impact -->
    <ExtraActionCutIn
      v-if="s.extraFx && !s.cutInPayload"
      :key="s.extraFx.key"
      :kind="s.extraFx.kind"
      :actor-name="s.extraFx.actorName"
      :target-name="s.extraFx.targetName"
      :bid-value="s.extraFx.bidValue"
      @done="s.onExtraFxDone"
    />

    <!-- Wave-3 / D1: open / hard raise cut-in (NICE / BIG / WILD) -->
    <BidDeclareCutIn
      v-if="s.bidFx && !s.cutInPayload && !s.extraFx"
      :key="s.bidFx.key"
      :intensity="s.bidFx.intensity"
      :tier="s.bidFx.tier"
      :double-raise="s.bidFx.doubleRaise"
      :bid-value="s.bidFx.bidValue"
      :delta="s.bidFx.delta"
      :actor-name="s.bidFx.actorName"
      :title="s.bidFx.title"
      @done="s.onBidFxDone"
    />

    <AppToast :message="s.toast" @dismiss="s.dismissToast" />

    <nav
      v-if="allowUiMock"
      class="pointer-events-auto fixed bottom-3 right-3 z-30 hidden gap-1.5 lg:flex"
      aria-label="開発用画面リンク"
    >
      <RouterLink to="/" class="btn-ghost btn-sm text-[10px]">トップ</RouterLink>
      <RouterLink to="/lobby" class="btn-ghost btn-sm text-[10px]">ロビー</RouterLink>
    </nav>

    <AppConfirmDialog
      v-model:open="s.leaveConfirmOpen"
      :title="
        s.canHostEndRoom
          ? '退出するか、ルームを解散しますか？'
          : 'ゲームを終了しますか？'
      "
      @cancel="s.cancelLeaveGame"
    >
      <template v-if="s.canHostEndRoom">
        <strong class="text-sand">自分だけ退出</strong>すると、あなたは脱落してほかの人はそのまま続けます。
        <strong class="text-sand">ルームを解散</strong>すると、みんなの対戦が終わり、ルームが閉じます。
      </template>
      <template v-else-if="s.isOnline">
        退出するとこの対戦から<strong class="text-sand">脱落</strong>し、ホームに戻ります。
      </template>
      <template v-else>
        いまのゲームを終了して、ホームに戻ります。
      </template>
      <template #actions>
        <button
          v-if="s.canHostEndRoom"
          type="button"
          class="btn-danger w-full"
          @click="s.confirmEndRoom"
        >
          ルームを解散
        </button>
        <button type="button" class="btn-teal w-full" @click="s.confirmLeaveGame">
          {{ s.canHostEndRoom ? '自分だけ退出' : '終了して退出' }}
        </button>
        <button type="button" class="btn-ghost w-full" @click="s.cancelLeaveGame">
          キャンセル
        </button>
      </template>
    </AppConfirmDialog>

    <HelpModal :open="s.helpOpen" @close="s.helpOpen = false" />
    <DeckInfoModal
      :open="s.deckInfoOpen"
      :deck="s.roomDeck"
      :deck-remaining="s.room?.deckRemaining ?? null"
      @close="s.deckInfoOpen = false"
    />

    <FloatingReactionsHost v-if="s.isOnline" />

    <StampPickerSheet
      :open="s.stampSheetOpen"
      :disabled="!s.isOnline || onlineGame.connection !== 'open'"
      :self-avatar-id="s.selfStampAvatarId"
      @close="s.stampSheetOpen = false"
      @pick="s.onSendReaction"
    />

    <MockBadge />
  </div>
</template>
