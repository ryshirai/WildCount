<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppLogo from '@/components/common/AppLogo.vue'
import AppToast from '@/components/common/AppToast.vue'
import AvatarPicker from '@/components/common/AvatarPicker.vue'
import FxParticleCanvas from '@/components/common/FxParticleCanvas.vue'
import HelpModal from '@/components/common/HelpModal.vue'
import MockBadge from '@/components/common/MockBadge.vue'
import StatusChip from '@/components/common/StatusChip.vue'
import BidCard from '@/components/game/BidCard.vue'
import { playSfx } from '@/audio'
import { allowLocalPlay, allowUiMock, isDevBuild } from '@/config/runtime'
import { emitParticleBurst } from '@/utils/fxBus'
import {
  AVATAR_ASSETS,
  type AvatarAssetId,
} from '@/localGame/avatarCatalog'
import {
  buildDemoLineup,
  type DemoPlayerCount,
} from '@/localGame/profiles'
import {
  extractInviteCodeFromQuery,
  isJoinableRoomCode,
  normalizeRoomCode,
} from '@/online/inviteLink'
import {
  clearResumeToken,
  loadLastRoomCode,
  loadSavedAvatarIndex,
  loadSavedDisplayName,
  saveAvatarIndex,
} from '@/online/resumeStorage'
import { useHapticSettings } from '@/composables/useHapticSettings'
import { useSfxSettings } from '@/composables/useSfxSettings'
import { useLocalGameStore } from '@/stores/localGame'
import { useOnlineGameStore } from '@/stores/onlineGame'

const router = useRouter()
const route = useRoute()
const localGame = useLocalGameStore()
const onlineGame = useOnlineGameStore()
const {
  enabled: sfxEnabled,
  volume: sfxVolume,
  setEnabled: setSfxEnabled,
  setVolume: setSfxVolume,
} = useSfxSettings()
const {
  enabled: hapticEnabled,
  supported: hapticSupported,
  setEnabled: setHapticEnabled,
} = useHapticSettings()

/** Dev-only surfaces (tree-shaken away from user-facing prod copy). */
const showLocalDemo = allowLocalPlay
const showDevMockNav = allowUiMock

const roomCode = ref('')
const codeInputRef = ref<HTMLInputElement | null>(null)
const playerName = ref(loadSavedDisplayName())
/** Preferred avatar; kept in sync with online store + localStorage. */
const playerAvatarIndex = ref(loadSavedAvatarIndex())
const toast = ref<string | null>(null)
const helpOpen = ref(false)
const settingsOpen = ref(false)
const onlineBusy = ref<'create' | 'join' | null>(null)
/** Track which action produced the current error so it never renders twice. */
const lastActionError = ref<{ kind: 'create' | 'join'; message: string } | null>(
  null,
)
/** Invite code parsed from URL (`/?code=AB7KQ2`), dismissible by user. */
const invitedCode = ref<string | null>(null)
/** Brief press flash on primary CTAs */
const ctaFlash = ref<'create' | 'join' | 'demo' | 'resume' | null>(null)
let ctaFlashTimer: ReturnType<typeof setTimeout> | null = null

function flashCta(
  kind: 'create' | 'join' | 'demo' | 'resume',
  ev?: MouseEvent,
) {
  ctaFlash.value = kind
  if (ctaFlashTimer) clearTimeout(ctaFlashTimer)
  ctaFlashTimer = setTimeout(() => {
    if (ctaFlash.value === kind) ctaFlash.value = null
  }, 350)
  playSfx('ui_tick', { pitch: kind === 'create' ? 1.12 : 1.04 })
  const target = ev?.currentTarget
  if (target instanceof HTMLElement) {
    const r = target.getBoundingClientRect()
    emitParticleBurst({
      x: r.left + r.width / 2,
      y: r.top + r.height / 2,
      count: 14,
      palette: kind === 'join' || kind === 'resume' ? 'cyan' : 'gold',
      speed: 5.2,
      gravity: 0.2,
    })
  }
}

/** Room code with a saved resumeToken (reload recovery). */
const resumableCode = ref<string | null>(null)
const resumeBusy = ref(false)

/** Avoid showing a redundant resume card for the exact same invited room. */
const showResumeBanner = computed(
  () =>
    resumableCode.value != null &&
    resumableCode.value !== invitedCode.value,
)

const isAnyOnlineBusy = computed(() => onlineBusy.value != null)
const canSubmitJoin = computed(() => isJoinableRoomCode(roomCode.value))

/** Inline error shown once inside the unified play hub. */
const playHubError = computed(() => {
  if (isAnyOnlineBusy.value) return null
  return lastActionError.value?.message ?? onlineGame.lastError ?? null
})

/** Local demo options (B6) */
const demoPlayerCount = ref<DemoPlayerCount>(4)
const demoSelfName = ref('')
const demoSeed = ref('')
const showDemoAdvanced = ref(false)
const demoStarting = ref(false)

const demoSeedParsed = computed(() => {
  const raw = demoSeed.value.trim()
  if (!raw) return undefined
  const n = Number(raw)
  if (!Number.isFinite(n) || !Number.isInteger(n)) return undefined
  return n >>> 0
})

function showToast(msg: string) {
  toast.value = msg
}

function dismissToast() {
  toast.value = null
}

/**
 * Room code field: controlled + uppercase/filter.
 * iOS Safari often drops keystrokes if we rewrite :value mid-composition or
 * leave the DOM value out of sync after filtering.
 */
function applyRoomCodeFromInput(el: HTMLInputElement) {
  const next = normalizeRoomCode(el.value)
  roomCode.value = next
  if (lastActionError.value?.kind === 'join') {
    lastActionError.value = null
  }
  // Force DOM sync when we stripped / uppercased (iOS controlled-input quirk)
  if (el.value !== next) {
    el.value = next
  }
}

function onCodeInput(e: Event) {
  // Don't fight Japanese IME while composing
  if (e instanceof InputEvent && e.isComposing) return
  applyRoomCodeFromInput(e.target as HTMLInputElement)
}

function onCodeCompositionEnd(e: Event) {
  applyRoomCodeFromInput(e.target as HTMLInputElement)
}

function persistAvatarChoice() {
  saveAvatarIndex(playerAvatarIndex.value)
  onlineGame.updateAvatarIndex(playerAvatarIndex.value)
}

watch(playerAvatarIndex, () => {
  persistAvatarChoice()
})

async function createRoom(ev?: MouseEvent) {
  if (isAnyOnlineBusy.value) return
  flashCta('create', ev)
  lastActionError.value = null
  onlineBusy.value = 'create'
  try {
    // Leave any previous online session
    if (onlineGame.isOnlineSession) onlineGame.leave()
    persistAvatarChoice()
    const code = await onlineGame.createRoom(playerName.value)
    showToast(`ルーム ${code} を作成しました`)
    await router.push({ name: 'lobby', query: { code, online: '1' } })
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'ルーム作成に失敗しました'
    lastActionError.value = { kind: 'create', message: msg }
    showToast(msg)
  } finally {
    onlineBusy.value = null
  }
}

async function joinRoom(ev?: MouseEvent, explicitCode?: string) {
  if (isAnyOnlineBusy.value) return
  const code = normalizeRoomCode(explicitCode ?? roomCode.value)
  if (!isJoinableRoomCode(code)) {
    const msg = '4〜6文字のルームコードを入力してください'
    lastActionError.value = { kind: 'join', message: msg }
    showToast(msg)
    codeInputRef.value?.focus()
    return
  }
  roomCode.value = code
  flashCta('join', ev)
  lastActionError.value = null
  onlineBusy.value = 'join'
  try {
    if (onlineGame.isOnlineSession) onlineGame.leave()
    persistAvatarChoice()
    await onlineGame.joinRoom(code, playerName.value)
    showToast(`${code} に参加しました`)
    await router.push({
      name: 'lobby',
      query: { code: onlineGame.roomCode ?? code, online: '1' },
    })
  } catch (e) {
    const msg = e instanceof Error ? e.message : '参加に失敗しました'
    lastActionError.value = { kind: 'join', message: msg }
    showToast(msg)
  } finally {
    onlineBusy.value = null
  }
}

function dismissInvite() {
  invitedCode.value = null
  const nextQuery = { ...route.query }
  delete nextQuery.code
  delete nextQuery.join
  void router.replace({ name: 'home', query: nextQuery })
}

async function startLocalDemo(ev?: MouseEvent) {
  if (!allowLocalPlay || demoStarting.value) return
  flashCta('demo', ev)
  demoStarting.value = true
  try {
    // Ensure online session does not interfere
    if (onlineGame.isOnlineSession) onlineGame.leave()
    const assetId = AVATAR_ASSETS[playerAvatarIndex.value]?.id as
      | AvatarAssetId
      | undefined
    const profiles = buildDemoLineup({
      playerCount: demoPlayerCount.value,
      selfName: demoSelfName.value || undefined,
      selfAvatarId: assetId,
    })
    await localGame.startLocalGame({
      profiles,
      seed: demoSeedParsed.value,
      roomCode: 'LOCAL',
    })
    await router.push({ name: 'game' })
  } finally {
    demoStarting.value = false
  }
}

function refreshResumable() {
  resumableCode.value = loadLastRoomCode()
}

async function resumeLastRoom(ev?: MouseEvent) {
  const code = resumableCode.value
  if (!code || resumeBusy.value) return
  flashCta('resume', ev)
  resumeBusy.value = true
  try {
    if (onlineGame.isOnlineSession && onlineGame.roomCode !== code) {
      onlineGame.leave()
    }
    const ok = await onlineGame.ensureSession({
      code,
      name: playerName.value,
    })
    if (!ok) {
      const msg =
        onlineGame.lastError ||
        'ルームに戻れませんでした（解散されたか、すでに終わっているようです）'
      showToast(msg)
      clearResumeToken(code)
      refreshResumable()
      return
    }
    const phase = onlineGame.phase
    if (phase === 'playing' || phase === 'result') {
      await router.push({
        name: phase === 'result' && onlineGame.pendingResult ? 'result' : 'game',
        query: { online: '1', code },
      })
    } else {
      await router.push({ name: 'lobby', query: { code, online: '1' } })
    }
  } catch (e) {
    showToast(e instanceof Error ? e.message : '復帰に失敗しました')
    clearResumeToken(code)
    refreshResumable()
  } finally {
    resumeBusy.value = false
  }
}

function dismissResumable() {
  const code = resumableCode.value
  if (code) clearResumeToken(code)
  resumableCode.value = null
}

function applyInviteFromRoute() {
  const code = extractInviteCodeFromQuery(
    route.query as Record<string, unknown>,
  )
  if (code) {
    invitedCode.value = code
    roomCode.value = code
  }
}

function onSettingsKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && settingsOpen.value) {
    e.preventDefault()
    settingsOpen.value = false
  }
}

watch(settingsOpen, (isOpen) => {
  if (isOpen) {
    document.documentElement.style.overflow = 'hidden'
    window.addEventListener('keydown', onSettingsKeydown)
  } else {
    document.documentElement.style.overflow = ''
    window.removeEventListener('keydown', onSettingsKeydown)
  }
})

onMounted(() => {
  refreshResumable()
  applyInviteFromRoute()
})

onUnmounted(() => {
  window.removeEventListener('keydown', onSettingsKeydown)
  if (settingsOpen.value) {
    document.documentElement.style.overflow = ''
  }
})

watch(
  () => [route.query.code, route.query.join],
  () => {
    applyInviteFromRoute()
  },
)

// Host dissolve / purge while guest lands on home
watch(
  () => onlineGame.lastErrorCode,
  (code) => {
    if (code === 'ROOM_CLOSED') {
      refreshResumable()
    }
  },
)

watch(
  () => onlineGame.roomCode,
  () => {
    refreshResumable()
  },
)
</script>

<template>
  <div class="page-scroll desert-bg safe-x">
    <FxParticleCanvas :ambient="true" heat="none" />

    <!--
      Shell widths:
      - SP: max-w-lg (compact single column — player bar + unified play hub near fold)
      - md/lg: max-w-[1040px] 2-col (player card | emerald felt play hub)
    -->
    <div
      class="relative z-10 mx-auto flex w-full max-w-lg flex-1 flex-col px-4 pt-3 pb-5 safe-top safe-bottom sm:max-w-2xl sm:pt-4 sm:pb-6 md:max-w-3xl md:px-5 lg:max-w-[1040px] lg:px-6 lg:pt-5 lg:pb-8"
    >
      <!-- Top utility bar: eyebrow on left, Help & Audio/Haptics settings on right -->
      <div class="mb-3 flex items-center justify-between gap-2 sm:mb-4">
        <span class="rf-hero-eyebrow">
          <span
            class="h-1.5 w-1.5 rounded-full bg-gold-300 shadow-[0_0_8px_rgba(255,209,92,0.85)]"
            aria-hidden="true"
          />
          リアルタイム心理戦 · 2〜10人
        </span>
        <div class="flex items-center gap-1.5">
          <button
            type="button"
            class="btn-ghost btn-sm"
            aria-label="遊び方・ルール"
            @click="helpOpen = true"
          >
            <span class="font-bold text-gold-200" aria-hidden="true">?</span>
            <span class="hidden sm:inline">遊び方</span>
          </button>
          <button
            type="button"
            class="btn-ghost btn-sm"
            :aria-expanded="settingsOpen"
            aria-haspopup="dialog"
            aria-label="音・振動の設定"
            @click="settingsOpen = true"
          >
            <span aria-hidden="true">{{ sfxEnabled ? '🔊' : '🔇' }}</span>
            <span class="hidden sm:inline">設定</span>
          </button>
        </div>
      </div>

      <!-- Hero: mini physical card fan + forged brass logo orb -->
      <header
        class="mb-4 flex flex-col items-center text-center sm:mb-5 lg:mb-6"
      >
        <div class="rf-hero-cards mb-1.5 sm:mb-2" aria-hidden="true">
          <div class="rf-hero-card-slot rf-hero-card-slot--left">
            <BidCard label="+15" compact :describe="false" />
          </div>
          <div class="rf-hero-card-slot rf-hero-card-slot--center">
            <BidCard mystery self-hand compact :describe="false" />
          </div>
          <div class="rf-hero-card-slot rf-hero-card-slot--right">
            <BidCard label="×2" compact :describe="false" />
          </div>
        </div>
        <AppLogo size="lg" hero />
        <p
          class="mt-1.5 max-w-md text-xs leading-relaxed text-sand-dim sm:mt-2 sm:text-sm lg:max-w-lg lg:text-base"
        >
          見える札だけで合計を読み合う、推理・ブラフのカードゲーム
        </p>
      </header>

      <!-- Invite link fast-join banner (`/?code=XXXXXX`) -->
      <section
        v-if="invitedCode"
        class="rf-surface rf-surface--invite-banner mb-4 p-4 sm:p-5"
        aria-label="招待ルーム"
      >
        <div
          class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
        >
          <div class="min-w-0">
            <div class="mb-1 flex items-center gap-2">
              <StatusChip variant="gold" class="text-[10px]" label="招待リンク" />
              <h2 class="text-sm font-semibold text-gold-100 sm:text-base">
                ルームに招待されています
              </h2>
            </div>
            <p class="text-xs text-sand-dim sm:text-sm">
              ルーム
              <span
                class="rf-code-plate mx-1 font-num text-sm font-bold tracking-[0.22em] text-gold-100"
              >{{ invitedCode }}</span>
              にそのまま参加できます
            </p>
          </div>
          <div class="flex shrink-0 items-center gap-2">
            <button
              type="button"
              class="btn-gold flex-1 sm:flex-none"
              :class="ctaFlash === 'join' ? 'btn-fx-press' : ''"
              :disabled="isAnyOnlineBusy"
              @click="joinRoom($event, invitedCode)"
            >
              {{ onlineBusy === 'join' ? '接続中…' : 'このルームに参加' }}
            </button>
            <button
              type="button"
              class="btn-ghost btn-sm shrink-0"
              :disabled="isAnyOnlineBusy"
              @click="dismissInvite"
            >
              閉じる
            </button>
          </div>
        </div>
      </section>

      <!-- Resume previous online seat (P1-4) -->
      <section
        v-if="showResumeBanner && resumableCode"
        class="rf-surface rf-surface--emerald mb-4 p-3.5 sm:p-4"
      >
        <div
          class="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
        >
          <div class="min-w-0">
            <div class="mb-1 flex items-center gap-2">
              <StatusChip variant="teal" class="text-[10px]" label="再接続" />
              <span class="text-sm font-semibold text-gold-200">
                前回のルームに戻る
              </span>
              <span
                class="rf-code-plate font-num text-xs font-bold tracking-[0.2em] text-gold-100"
              >
                {{ resumableCode }}
              </span>
            </div>
            <p class="text-xs text-sand-dim">
              前の席にそのまま復帰できます（再読み込み後でも有効）
            </p>
          </div>
          <div class="flex shrink-0 items-center gap-2">
            <button
              type="button"
              class="btn-teal btn-sm flex-1 !px-4 !py-2 sm:flex-none"
              :class="ctaFlash === 'resume' ? 'btn-fx-press' : ''"
              :disabled="resumeBusy"
              @click="resumeLastRoom($event)"
            >
              {{ resumeBusy ? '復帰中…' : 'ルームに戻る' }}
            </button>
            <button
              type="button"
              class="btn-ghost btn-sm shrink-0"
              :disabled="resumeBusy"
              @click="dismissResumable"
            >
              消す
            </button>
          </div>
        </div>
      </section>

      <!--
        Main IA
        - SP: compact player bar → unified emerald felt play hub (both CTAs near fold)
        - PC (md+): 2-col — player card (left) | unified play hub (right)
      -->
      <div
        class="flex flex-col gap-3.5 sm:gap-4 md:grid md:grid-cols-12 md:items-stretch md:gap-5 lg:gap-6"
      >
        <!-- Profile card -->
        <section
          class="rf-surface flex flex-col justify-between p-4 sm:p-5 md:col-span-5 lg:p-6"
          aria-label="プレイヤー設定"
        >
          <div>
            <div class="mb-2.5 flex items-center justify-between gap-2 md:mb-3">
              <h2 class="text-sm font-semibold text-gold-200 lg:text-base">
                プレイヤー
              </h2>
              <span
                class="rounded-full border border-gold-400/20 bg-night-950/60 px-2 py-0.5 font-num text-[10px] font-bold tracking-widest text-gold-300/80"
              >
                PROFILE
              </span>
            </div>

            <div class="mb-3 md:mb-4">
              <AvatarPicker
                v-model="playerAvatarIndex"
                variant="compact"
                label="アイコン"
              />
            </div>

            <label class="block">
              <span class="field-label">表示名</span>
              <input
                v-model="playerName"
                type="text"
                maxlength="12"
                autocomplete="nickname"
                placeholder="例: コヨーテ（空欄はプレイヤー）"
                class="field"
              />
            </label>
          </div>

          <p class="mt-2.5 hidden text-xs leading-relaxed text-sand-dim md:block">
            名前とアイコンはロビーでも変更できます
          </p>
        </section>

        <!-- Unified Play Hub (emerald felt table card: Create + Join in one surface) -->
        <section
          class="rf-surface rf-surface--table flex flex-col justify-between p-4 sm:p-5 md:col-span-7 lg:p-6"
          aria-label="オンライン対戦"
        >
          <!-- Primary: Create room -->
          <div>
            <div class="mb-1 flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-2">
                <h2 class="text-base font-semibold text-gold-100 lg:text-lg">
                  ルームを作る
                </h2>
                <StatusChip
                  variant="gold"
                  class="text-[10px]"
                  label="2〜10人"
                />
              </div>
              <span class="text-[11px] text-sand-dim">あなたがホスト</span>
            </div>
            <p class="mb-3 text-xs text-sand-dim lg:text-sm">
              新しいテーブルを開き、リンクや6文字コードで友だちを招待します
            </p>
            <button
              type="button"
              class="btn-gold w-full lg:py-3.5 lg:text-base"
              :class="ctaFlash === 'create' ? 'btn-fx-press' : ''"
              :disabled="isAnyOnlineBusy"
              @click="createRoom($event)"
            >
              {{ onlineBusy === 'create' ? 'ルームを作成中…' : 'ルームを作る' }}
            </button>
          </div>

          <!-- Divider -->
          <div class="my-4 flex items-center gap-3 lg:my-5">
            <div class="h-px flex-1 bg-gold-400/20" />
            <span class="text-[11px] font-medium tracking-wider text-sand-dim">
              またはコードで参加
            </span>
            <div class="h-px flex-1 bg-gold-400/20" />
          </div>

          <!-- Secondary: Join by code -->
          <div>
            <div class="mb-1.5 flex items-center justify-between gap-2">
              <label
                for="home-room-code"
                class="text-sm font-semibold text-gold-200 lg:text-base"
              >
                ルームに入る
              </label>
              <span class="text-[10px] font-medium tracking-wider text-teal-soft/85">
                6文字コード
              </span>
            </div>
            <div class="flex flex-col gap-2 sm:flex-row sm:items-stretch">
              <input
                id="home-room-code"
                ref="codeInputRef"
                :value="roomCode"
                type="text"
                inputmode="text"
                enterkeyhint="go"
                autocomplete="off"
                autocapitalize="characters"
                autocorrect="off"
                spellcheck="false"
                lang="en"
                placeholder="例: AB7KQ2"
                maxlength="6"
                pattern="[A-Za-z0-9]*"
                class="field field-mono rf-code-input flex-1 text-center sm:text-left"
                @input="onCodeInput"
                @compositionend="onCodeCompositionEnd"
                @keydown.enter.prevent="joinRoom()"
              />
              <button
                type="button"
                class="btn-teal shrink-0 sm:min-w-[8.5rem] lg:min-w-[9.5rem]"
                :class="[
                  ctaFlash === 'join' ? 'btn-fx-press' : '',
                  !canSubmitJoin && !isAnyOnlineBusy ? 'opacity-85' : '',
                ]"
                :disabled="isAnyOnlineBusy"
                @click="joinRoom($event)"
              >
                {{ onlineBusy === 'join' ? '参加中…' : '参加する' }}
              </button>
            </div>
          </div>

          <!-- Single consolidated status / error feedback line -->
          <p
            v-if="isAnyOnlineBusy"
            class="mt-3 text-center text-[11px] text-sand-dim lg:text-xs"
          >
            <template v-if="isDevBuild">
              接続中…（進まないときは
              <code class="font-mono">npm run worker:dev</code> を確認）
            </template>
            <template v-else>サーバーにつないでいます…</template>
          </p>
          <p
            v-else-if="playHubError"
            class="mt-3 rounded-xl border border-red-400/30 bg-red-950/35 px-3 py-2 text-center text-xs text-red-200"
            role="alert"
          >
            {{ playHubError }}
          </p>
        </section>
      </div>

      <!-- Local bot demo — DEV builds only (not in production) -->
      <section
        v-if="showLocalDemo"
        class="rf-surface mt-4 p-4 sm:p-5 lg:mt-5"
      >
        <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <StatusChip
              variant="teal"
              class="!bg-teal-deep/35 text-[10px]"
              label="DEV · ローカル"
            />
            <h2 class="text-sm font-semibold text-gold-200">
              ローカル対戦（ボット）
            </h2>
          </div>
          <p class="text-[11px] text-sand-dim">
            Worker なしでブラウザ完結テスト
          </p>
        </div>

        <div class="grid gap-3 sm:grid-cols-12 sm:items-end">
          <label class="block sm:col-span-5">
            <span class="field-label">表示名（任意）</span>
            <input
              v-model="demoSelfName"
              type="text"
              maxlength="12"
              placeholder="あなた"
              class="field !py-2.5"
            />
          </label>

          <fieldset class="sm:col-span-4">
            <legend class="field-label">人数</legend>
            <div class="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                class="rounded-xl border px-2.5 py-2 text-xs font-semibold transition"
                :class="
                  demoPlayerCount === 3
                    ? 'border-gold-400/55 bg-gold-400/15 text-gold-100'
                    : 'border-gold-400/20 bg-night-900/60 text-sand-dim hover:border-gold-400/35'
                "
                @click="demoPlayerCount = 3"
              >
                3人
              </button>
              <button
                type="button"
                class="rounded-xl border px-2.5 py-2 text-xs font-semibold transition"
                :class="
                  demoPlayerCount === 4
                    ? 'border-gold-400/55 bg-gold-400/15 text-gold-100'
                    : 'border-gold-400/20 bg-night-900/60 text-sand-dim hover:border-gold-400/35'
                "
                @click="demoPlayerCount = 4"
              >
                4人
              </button>
            </div>
          </fieldset>

          <div class="sm:col-span-3">
            <button
              type="button"
              class="btn-gold w-full !py-2.5 text-sm"
              :class="ctaFlash === 'demo' ? 'btn-fx-press' : ''"
              :disabled="demoStarting"
              @click="startLocalDemo($event)"
            >
              {{ demoStarting ? '開始中…' : 'デモ開始' }}
            </button>
          </div>
        </div>

        <div class="mt-2.5">
          <button
            type="button"
            class="text-[11px] text-sand-dim underline-offset-2 hover:text-sand hover:underline"
            @click="showDemoAdvanced = !showDemoAdvanced"
          >
            {{ showDemoAdvanced ? 'シード入力を閉じる' : '詳細（乱数シード）' }}
          </button>
          <label v-if="showDemoAdvanced" class="mt-2 block max-w-xs">
            <span class="field-label">乱数シード（任意・再現用の整数）</span>
            <input
              v-model="demoSeed"
              type="text"
              inputmode="numeric"
              placeholder="空欄で毎回ランダム"
              class="field font-mono !py-2"
            />
          </label>
        </div>
      </section>

      <!-- Dev mock nav — production builds omit entirely -->
      <details
        v-if="showDevMockNav"
        class="mt-3 rounded-2xl border border-gold-400/10 bg-night-900/40 p-3.5"
      >
        <summary
          class="cursor-pointer list-none text-center text-[11px] uppercase tracking-wider text-sand-dim marker:content-none [&::-webkit-details-marker]:hidden"
        >
          開発用 · UI モック導線
        </summary>
        <nav
          class="mt-3 flex flex-wrap items-center justify-center gap-2"
          aria-label="モック画面リンク"
        >
          <RouterLink to="/lobby" class="btn-ghost text-xs"
            >待機ロビー（オフライン）</RouterLink
          >
          <RouterLink to="/game" class="btn-ghost text-xs"
            >ゲーム（ローカル）</RouterLink
          >
          <RouterLink to="/game?mock=1" class="btn-ghost text-xs"
            >ゲーム（固定モック）</RouterLink
          >
          <RouterLink to="/result?mock=1" class="btn-ghost text-xs"
            >結果（固定モック）</RouterLink
          >
          <RouterLink to="/result?mock=1&fx=qopen" class="btn-ghost text-xs"
            >？オープン演出（確認）</RouterLink
          >
        </nav>
        <p class="mt-2 text-center text-[10px] text-sand-dim/80">
          本番ビルドではこの導線とローカル対戦は非表示。Worker:
          <code class="font-mono">npm run worker:dev</code>
          ／ 結果モック右下で「？のみ再生」可
        </p>
      </details>
    </div>

    <!-- Audio & Haptics settings modal (keeps Home chrome clean) -->
    <Teleport to="body">
      <div
        v-if="settingsOpen"
        class="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="home-settings-title"
      >
        <button
          type="button"
          class="absolute inset-0 bg-night-950/75"
          aria-label="設定を閉じる"
          @click="settingsOpen = false"
        />
        <div
          class="rf-modal-panel relative z-10 flex max-h-[min(85dvh,32rem)] w-full max-w-md flex-col overflow-hidden rounded-t-2xl safe-bottom sm:rounded-2xl"
        >
          <div
            class="flex shrink-0 items-center justify-between gap-3 border-b border-gold-400/15 px-4 py-3 sm:px-5"
          >
            <h2
              id="home-settings-title"
              class="text-sm font-semibold text-gold-200 sm:text-base"
            >
              サウンド・触覚設定
            </h2>
            <button
              type="button"
              class="btn-ghost btn-sm"
              @click="settingsOpen = false"
            >
              閉じる
            </button>
          </div>
          <div class="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
            <!-- SFX -->
            <div>
              <div class="mb-2 flex items-center justify-between gap-3">
                <div class="min-w-0">
                  <p class="text-sm font-medium text-sand">効果音</p>
                  <p class="mt-0.5 text-xs text-sand-dim">
                    宣言・手番・コヨーテなどの効果音。対戦中もヘッダから切り替えできます
                  </p>
                </div>
                <button
                  type="button"
                  class="btn-ghost btn-sm shrink-0"
                  :class="sfxEnabled ? 'border-teal-soft/45 text-teal-soft' : ''"
                  :aria-pressed="sfxEnabled"
                  @click="setSfxEnabled(!sfxEnabled)"
                >
                  {{ sfxEnabled ? 'ON' : 'OFF' }}
                </button>
              </div>
              <label
                class="block"
                :class="sfxEnabled ? '' : 'pointer-events-none opacity-40'"
              >
                <span class="field-label">音量（{{ Math.round(sfxVolume * 100) }}%）</span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  class="w-full accent-gold-400"
                  :disabled="!sfxEnabled"
                  :value="Math.round(sfxVolume * 100)"
                  @input="
                    setSfxVolume(
                      Number(($event.target as HTMLInputElement).value) / 100,
                    )
                  "
                />
              </label>
            </div>

            <!-- Haptics -->
            <div class="border-t border-gold-400/10 pt-4">
              <div class="mb-1 flex items-center justify-between gap-3">
                <div class="min-w-0">
                  <p class="text-sm font-medium text-sand">
                    触覚フィードバック
                  </p>
                  <p class="mt-0.5 text-xs text-sand-dim">
                    手番・WILD CALL・コヨーテ・ライフ喪失の短い振動（初期 OFF）
                  </p>
                </div>
                <button
                  type="button"
                  class="btn-ghost btn-sm shrink-0"
                  :class="
                    hapticSupported && hapticEnabled
                      ? 'border-teal-soft/45 text-teal-soft'
                      : ''
                  "
                  :aria-pressed="hapticEnabled"
                  :disabled="!hapticSupported"
                  :title="
                    hapticSupported
                      ? hapticEnabled
                        ? '触覚オン'
                        : '触覚オフ'
                      : 'この端末は振動に対応していません'
                  "
                  @click="setHapticEnabled(!hapticEnabled)"
                >
                  {{
                    !hapticSupported
                      ? '非対応'
                      : hapticEnabled
                        ? 'ON'
                        : 'OFF'
                  }}
                </button>
              </div>
              <p
                v-if="!hapticSupported"
                class="text-[11px] text-sand-dim"
              >
                対応ブラウザ（主に Android）でのみ使えます。iOS など非対応では動作しません
              </p>
            </div>
          </div>
        </div>
      </div>
    </Teleport>

    <AppToast :message="toast" @dismiss="dismissToast" />

    <HelpModal :open="helpOpen" @close="helpOpen = false" />

    <MockBadge />
  </div>
</template>
