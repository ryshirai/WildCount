<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppConfirmDialog from '@/components/common/AppConfirmDialog.vue'
import AppHeader from '@/components/common/AppHeader.vue'
import AppToast from '@/components/common/AppToast.vue'
import AvatarPicker from '@/components/common/AvatarPicker.vue'
import FxParticleCanvas from '@/components/common/FxParticleCanvas.vue'
import FxSparkleBurst from '@/components/common/FxSparkleBurst.vue'
import HelpModal from '@/components/common/HelpModal.vue'
import MockBadge from '@/components/common/MockBadge.vue'
import { playSfx } from '@/audio'
import { emitParticleBurst } from '@/utils/fxBus'
import ChatPanel from '@/components/game/ChatPanel.vue'
import FloatingReactionsHost from '@/components/game/FloatingReactionsHost.vue'
import PlayerAvatar from '@/components/game/PlayerAvatar.vue'
import DeckSettingsPanel from '@/components/lobby/DeckSettingsPanel.vue'
import ExtraRulesPanel from '@/components/lobby/ExtraRulesPanel.vue'
import TimeControlPanel from '@/components/lobby/TimeControlPanel.vue'
import WinConditionPanel from '@/components/lobby/WinConditionPanel.vue'
import type { StampId } from '@/online/stamps'
import type {
  WireDeckComposition,
  WireExtraRules,
  WireTimeControl,
  WireWinCondition,
} from '@/online/protocol'
import { buildInviteUrl, canNativeShare } from '@/online/inviteLink'
import { allowLocalPlay } from '@/config/runtime'
import { mockLobby } from '@/data/mockLobby'
import {
  AVATAR_ASSETS,
  avatarByIndex,
  avatarSrc,
  sanitizeAvatarIndex,
} from '@/localGame/avatarCatalog'
import { buildDemoLineup, DEFAULT_PROFILES } from '@/localGame/profiles'
import { useLocalGameStore } from '@/stores/localGame'
import { useOnlineGameStore } from '@/stores/onlineGame'
import type { LobbyPlayer } from '@/types/game'

/**
 * Room settings detail: modal only (not inline accordion).
 * Keeps PC right column height stable; chat stays visible.
 */
const settingsOpen = ref(false)
/** Profile edit (name + icon catalog) opens from self seat card or header avatar */
const profileEditOpen = ref(false)
/** Host leave choice dialog (leave + hand off vs dissolve for everyone) */
const hostLeaveDialogOpen = ref(false)
/** Dedicated dissolve confirm (triggered from settings modal danger zone) */
const dissolveConfirmOpen = ref(false)

const router = useRouter()
const route = useRoute()
const localGame = useLocalGameStore()
const onlineGame = useOnlineGameStore()

const toast = ref<string | null>(null)
const helpOpen = ref(false)
const copiedKind = ref<'code' | 'link' | null>(null)
let copiedTimer: ReturnType<typeof setTimeout> | null = null
const starting = ref(false)
const resumeBusy = ref(false)
const resumeFailed = ref(false)
/** Editable display name while waiting in online lobby */
const nameDraft = ref(onlineGame.displayName || '')
/** Editable avatar while waiting in online lobby */
const avatarDraft = ref(sanitizeAvatarIndex(onlineGame.avatarIndex, 0))

const nativeShareAvailable = canNativeShare()

const isOnline = computed(
  () =>
    onlineGame.isOnlineSession ||
    route.query.online === '1' ||
    onlineGame.view != null,
)

const isHost = computed(() => {
  if (isOnline.value) return onlineGame.isHost
  if (route.query.host === '0') return false
  if (route.query.host === '1') return true
  return mockLobby.isHost
})

const roomCode = computed(() => {
  if (isOnline.value && onlineGame.roomCode) return onlineGame.roomCode
  const q = route.query.code
  if (typeof q === 'string' && q.length > 0) return q.toUpperCase()
  return mockLobby.roomCode
})

function avatarForIndex(index: number | undefined) {
  const meta = avatarByIndex(index)
  return { emoji: meta.emoji, src: avatarSrc(meta.id) }
}

/** Online lobby from server view; offline uses demo lineup mock. */
const players = computed<LobbyPlayer[]>(() => {
  if (isOnline.value && onlineGame.view) {
    const selfId = onlineGame.playerId
    return onlineGame.view.players.map((p) => {
      const av = avatarForIndex(p.avatarIndex)
      return {
        id: p.id,
        name: p.displayName,
        avatar: av.emoji,
        avatarSrc: av.src,
        isHost: p.isHost,
        isSelf: p.id === selfId,
        isReady: p.ready,
        connected: p.connected,
      }
    })
  }
  return DEFAULT_PROFILES.map((p, i) => ({
    id: p.id,
    name: p.name,
    avatar: p.avatar,
    avatarSrc: p.avatarSrc,
    isHost: i === 0,
    isSelf: i === 0,
    isReady: true,
  }))
})

const maxPlayers = computed(() => onlineGame.view?.maxPlayers ?? 10)
const readyCount = computed(() => players.value.filter((p) => p.isReady).length)
const emptySeatCount = computed(() =>
  Math.max(0, maxPlayers.value - players.value.length),
)
const readyPercent = computed(() => {
  if (players.value.length === 0) return 0
  return Math.round((readyCount.value / players.value.length) * 100)
})
const canStart = computed(() => {
  if (isOnline.value) return onlineGame.canStart
  return isHost.value && players.value.length >= 2
})

const showDisconnectBanner = computed(
  () =>
    isOnline.value &&
    !onlineGame.isRoomClosed &&
    (onlineGame.connection === 'closed' ||
      onlineGame.connection === 'error' ||
      (onlineGame.reconnecting && onlineGame.connection !== 'open')),
)

const selfReady = computed(() => {
  const me = players.value.find((p) => p.isSelf)
  return me?.isReady ?? false
})

const selectedAvatarMeta = computed(
  () => AVATAR_ASSETS[avatarDraft.value] ?? AVATAR_ASSETS[0]!,
)

/** Tags for collapsed room settings (readable chips, not one long sentence). */
const settingsTags = computed((): string[] => {
  const view = onlineGame.view
  if (!view) return ['山札', '勝利条件', 'ルール', '制限時間']
  const tags: string[] = []
  const deck = view.deck
  if (deck) {
    tags.push(deck.label?.trim() || '山札')
    const num = deck.numbers.reduce((s, n) => s + n.count, 0)
    const sp = deck.specials
    const total =
      num +
      sp.double +
      (sp.half ?? 0) +
      sp.max_to_zero +
      sp.redraw +
      sp.zero_mix
    if (total > 0) tags.push(`${total}枚`)
  } else {
    tags.push('山札')
  }
  tags.push(view.winCondition === 'last_standing' ? '勝ち残り' : '一人脱落')
  const er = view.extraRules
  const extraKeys: (keyof WireExtraRules)[] = [
    'same',
    'change',
    'reverse',
    'shot',
    'draw1',
    'lifeDouble',
  ]
  const extraOn = er ? extraKeys.filter((k) => er[k]).length : 0
  tags.push(extraOn === 0 ? 'エクストラなし' : `エクストラ ${extraOn}`)
  const tc = view.timeControl
  if (tc) {
    const main =
      tc.mainSeconds >= 60 && tc.mainSeconds % 60 === 0
        ? `${tc.mainSeconds / 60}分`
        : `${tc.mainSeconds}秒`
    tags.push(`${main}+${tc.turnSeconds}秒`)
  } else {
    tags.push('制限なし')
  }
  return tags
})

/** Concise status hint shown in the slim bottom dock. */
const dockStatusHint = computed((): { text: string; tone: 'ready' | 'muted' } | null => {
  if (isHost.value) {
    if (players.value.length < 2) {
      return { text: 'あと1人参加すると開始できます', tone: 'muted' }
    }
    if (isOnline.value && readyCount.value < players.value.length) {
      const remaining = players.value.length - readyCount.value
      return {
        text: `あと${remaining}人の準備完了で開始できます`,
        tone: 'muted',
      }
    }
    if (canStart.value) {
      return { text: '全員準備完了 — ゲームを開始できます', tone: 'ready' }
    }
    return { text: 'まだ開始できません', tone: 'muted' }
  }
  if (isOnline.value) {
    if (!selfReady.value) {
      return { text: '準備できたら「準備完了」を押してください', tone: 'muted' }
    }
    if (readyCount.value < players.value.length) {
      return {
        text: `他の参加者の準備を待っています（${readyCount.value}/${players.value.length}）`,
        tone: 'muted',
      }
    }
    return { text: '全員準備完了 — ホストの開始待ちです', tone: 'ready' }
  }
  return null
})

const allReady = computed(
  () =>
    players.value.length >= 2 &&
    readyCount.value >= players.value.length,
)

function showToast(msg: string) {
  toast.value = msg
}

function dismissToast() {
  toast.value = null
}

function markCopied(kind: 'code' | 'link') {
  copiedKind.value = kind
  if (copiedTimer) clearTimeout(copiedTimer)
  copiedTimer = setTimeout(() => {
    if (copiedKind.value === kind) copiedKind.value = null
  }, 1600)
}

function burstFromEvent(
  ev: MouseEvent | undefined,
  palette: 'gold' | 'cyan' = 'gold',
) {
  const target = ev?.currentTarget
  if (target instanceof HTMLElement) {
    const r = target.getBoundingClientRect()
    emitParticleBurst({
      x: r.left + r.width / 2,
      y: r.top + r.height / 2,
      count: 14,
      palette,
      speed: 5.4,
      gravity: 0.2,
    })
  }
}

// Surface store errors / events (Japanese copy from errorMessages)
watch(
  () => onlineGame.lastError,
  (msg) => {
    if (msg && isOnline.value) showToast(msg)
  },
)
watch(
  () => onlineGame.lastEvent,
  (msg) => {
    if (msg && isOnline.value) showToast(msg)
  },
)

// When host starts → navigate all clients to game
watch(
  () => onlineGame.isPlaying,
  (playing) => {
    if (playing && isOnline.value) {
      const code = onlineGame.roomCode ?? roomCode.value
      void router.push({
        name: 'game',
        query: { online: '1', ...(code ? { code } : {}) },
      })
    }
  },
)

async function manualReconnect() {
  if (resumeBusy.value) return
  resumeBusy.value = true
  try {
    await onlineGame.reconnect()
    showToast('再接続しました')
  } catch (e) {
    showToast(e instanceof Error ? e.message : '再接続に失敗しました')
  } finally {
    resumeBusy.value = false
  }
}

onMounted(() => {
  void bootstrapOnline()
})

async function bootstrapOnline() {
  const wantsOnline =
    route.query.online === '1' ||
    typeof route.query.code === 'string' ||
    onlineGame.isOnlineSession

  // Production: offline lobby (fixed mock lineup) is not available
  if (!wantsOnline && !allowLocalPlay) {
    void router.replace({ name: 'home' })
    return
  }
  if (!wantsOnline) return

  // Already live
  if (onlineGame.connection === 'open' && onlineGame.view) {
    if (onlineGame.isPlaying) {
      const code = onlineGame.roomCode
      void router.replace({
        name: 'game',
        query: { online: '1', ...(code ? { code } : {}) },
      })
    }
    return
  }

  const qCode =
    typeof route.query.code === 'string' ? route.query.code : undefined
  resumeBusy.value = true
  resumeFailed.value = false
  try {
    const ok = await onlineGame.ensureSession({ code: qCode })
    if (!ok && !onlineGame.view) {
      resumeFailed.value = true
      showToast('ルームへの復帰に失敗しました')
      return
    }
    if (onlineGame.isPlaying) {
      const code = onlineGame.roomCode ?? qCode
      void router.replace({
        name: 'game',
        query: { online: '1', ...(code ? { code } : {}) },
      })
    }
  } catch (e) {
    resumeFailed.value = true
    showToast(e instanceof Error ? e.message : '接続に失敗しました')
  } finally {
    resumeBusy.value = false
  }
}

async function copyCode(ev?: MouseEvent) {
  playSfx('ui_tick', { pitch: 1.15 })
  burstFromEvent(ev, 'gold')
  try {
    await navigator.clipboard.writeText(roomCode.value)
    markCopied('code')
    showToast('ルームコードをコピーしました')
  } catch {
    showToast(`コード: ${roomCode.value}`)
  }
}

async function copyInviteLink(ev?: MouseEvent) {
  playSfx('ui_tick', { pitch: 1.2 })
  burstFromEvent(ev, 'cyan')
  const url = buildInviteUrl(roomCode.value)
  try {
    await navigator.clipboard.writeText(url)
    markCopied('link')
    showToast('招待リンクをコピーしました')
  } catch {
    showToast(`招待URL: ${url}`)
  }
}

async function shareInvite(ev?: MouseEvent) {
  if (!nativeShareAvailable) {
    await copyInviteLink(ev)
    return
  }
  playSfx('ui_tick', { pitch: 1.18 })
  const url = buildInviteUrl(roomCode.value)
  try {
    await navigator.share({
      title: 'Wild Count へ招待',
      text: `Wild Count のルーム（${roomCode.value}）で一緒に遊ぼう！`,
      url,
    })
  } catch (e) {
    // Ignore user-cancelled share sheet; fall back to clipboard on other errors
    if (e instanceof DOMException && e.name === 'AbortError') return
    await copyInviteLink(ev)
  }
}

function toggleReady(ev?: MouseEvent) {
  if (!isOnline.value) return
  const nextReady = !selfReady.value
  playSfx('ui_tick', { pitch: nextReady ? 1.18 : 0.9 })
  if (nextReady) {
    burstFromEvent(ev, 'cyan')
  }
  onlineGame.setReady(nextReady)
}

function startGame() {
  if (isOnline.value) {
    if (!canStart.value) {
      if (!isHost.value) {
        showToast('ホストのみ開始できます')
      } else if (players.value.length < 2) {
        showToast('開始には2人以上必要です')
      } else if (readyCount.value < players.value.length) {
        showToast('全員が準備完了してから開始できます')
      } else {
        showToast('まだ開始できません')
      }
      return
    }
    starting.value = true
    onlineGame.startGame()
    // Navigation via isPlaying watch; clear busy after a beat
    window.setTimeout(() => {
      starting.value = false
    }, 2000)
    return
  }

  if (!allowLocalPlay) {
    showToast('オンラインルームでのみ開始できます')
    void router.replace({ name: 'home' })
    return
  }
  if (!canStart.value) {
    showToast('ホストのみ開始できます（2人以上）')
    return
  }
  localGame.startLocalGame({
    profiles: buildDemoLineup({ playerCount: 4 }),
    roomCode: roomCode.value,
    initialLives: 3,
    deck: 'standard',
  })
  void router.push({ name: 'game' })
}

function leaveLobbyNow() {
  hostLeaveDialogOpen.value = false
  if (isOnline.value) {
    onlineGame.leave()
  }
  void router.push({ name: 'home' })
}

function onClickLeaveButton() {
  if (isOnline.value && isHost.value) {
    hostLeaveDialogOpen.value = true
    return
  }
  leaveLobbyNow()
}

function requestDissolveFromSettings() {
  settingsOpen.value = false
  dissolveConfirmOpen.value = true
}

function cancelDissolveRoom() {
  dissolveConfirmOpen.value = false
}

/** Host: dissolve room for everyone still in lobby. */
function confirmDissolveRoom() {
  dissolveConfirmOpen.value = false
  hostLeaveDialogOpen.value = false
  if (!isOnline.value || !onlineGame.isHost) return
  onlineGame.endRoom()
  void router.push({ name: 'home' })
}

// Host ended room / idle purge while on lobby
watch(
  () => onlineGame.lastErrorCode,
  (code) => {
    if (code === 'ROOM_CLOSED') {
      dissolveConfirmOpen.value = false
      hostLeaveDialogOpen.value = false
      void router.replace({ name: 'home' })
    }
  },
)

function lobbyChatAvatar(playerId: string) {
  const p = players.value.find((x) => x.id === playerId)
  const fromView = onlineGame.view?.players.find((x) => x.id === playerId)
  const meta = fromView ? avatarByIndex(fromView.avatarIndex) : null
  if (p) {
    return {
      avatar: p.avatar,
      avatarSrc: p.avatarSrc,
      avatarId: meta?.id,
    }
  }
  if (meta) {
    return {
      avatar: meta.emoji,
      avatarSrc: avatarSrc(meta.id),
      avatarId: meta.id,
    }
  }
  return { avatar: '👤' }
}

const selfStampAvatarId = computed(
  () => avatarByIndex(avatarDraft.value).id,
)

function onSendChat(text: string) {
  if (!isOnline.value) return
  onlineGame.sendChat(text)
}

function onSendReaction(stampId: StampId) {
  if (!isOnline.value) return
  onlineGame.sendReaction(stampId)
}

function openProfileEdit() {
  if (!isOnline.value) return
  settingsOpen.value = false
  profileEditOpen.value = true
}

function closeProfileEdit() {
  profileEditOpen.value = false
}

function openSettings() {
  if (!isOnline.value) return
  profileEditOpen.value = false
  settingsOpen.value = true
}

function closeSettings() {
  settingsOpen.value = false
}

function onLobbyModalKeydown(e: KeyboardEvent) {
  if (e.key !== 'Escape') return
  if (hostLeaveDialogOpen.value) {
    e.preventDefault()
    hostLeaveDialogOpen.value = false
    return
  }
  if (dissolveConfirmOpen.value) {
    e.preventDefault()
    dissolveConfirmOpen.value = false
    return
  }
  if (profileEditOpen.value) {
    e.preventDefault()
    closeProfileEdit()
    return
  }
  if (settingsOpen.value) {
    e.preventDefault()
    closeSettings()
  }
}

const anyLobbyModalOpen = computed(
  () =>
    profileEditOpen.value ||
    settingsOpen.value ||
    hostLeaveDialogOpen.value ||
    dissolveConfirmOpen.value,
)

watch(anyLobbyModalOpen, (isOpen) => {
  if (isOpen) {
    document.documentElement.style.overflow = 'hidden'
    window.addEventListener('keydown', onLobbyModalKeydown)
  } else {
    document.documentElement.style.overflow = ''
    window.removeEventListener('keydown', onLobbyModalKeydown)
  }
})

onUnmounted(() => {
  if (copiedTimer) clearTimeout(copiedTimer)
  window.removeEventListener('keydown', onLobbyModalKeydown)
  if (anyLobbyModalOpen.value) {
    document.documentElement.style.overflow = ''
  }
})

function applyDisplayName() {
  if (!isOnline.value) return
  const next = nameDraft.value.trim().replace(/\s+/g, ' ').slice(0, 12)
  if (!next) {
    showToast('表示名を入力してください')
    return
  }
  nameDraft.value = next
  onlineGame.updateDisplayName(next)
  showToast(`表示名を「${next}」に変更しました`)
}

/** Lobby: apply avatar as soon as the player picks one. */
function onAvatarPick(index: number) {
  if (!isOnline.value) return
  if (onlineGame.connection !== 'open') {
    showToast('接続中のみ変更できます')
    return
  }
  const next = sanitizeAvatarIndex(index, 0)
  avatarDraft.value = next
  if (onlineGame.avatarIndex === next) {
    const self = onlineGame.view?.players.find((p) => p.id === onlineGame.playerId)
    if (self && self.avatarIndex === next) return
  }
  onlineGame.updateAvatarIndex(next)
  const label = AVATAR_ASSETS[next]?.name ?? 'アイコン'
  showToast(`アイコンを「${label}」に変更しました`)
}

function applyDeck(deck: WireDeckComposition) {
  if (!isOnline.value || !isHost.value) {
    showToast('山札を変えられるのはホストだけです')
    return
  }
  if (onlineGame.connection !== 'open') {
    showToast('接続中のみ変更できます')
    return
  }
  onlineGame.setDeck(deck)
}

function applyExtraRules(rules: WireExtraRules) {
  if (!isOnline.value || !isHost.value) {
    showToast('ルールを変えられるのはホストだけです')
    return
  }
  if (onlineGame.connection !== 'open') {
    showToast('接続中のみ変更できます')
    return
  }
  onlineGame.setExtraRules(rules)
  showToast('エクストラルールを反映しました')
}

function applyTimeControl(tc: WireTimeControl | null) {
  if (!isOnline.value || !isHost.value) {
    showToast('制限時間を変えられるのはホストだけです')
    return
  }
  if (onlineGame.connection !== 'open') {
    showToast('接続中のみ変更できます')
    return
  }
  onlineGame.setTimeControl(tc)
  showToast(
    tc == null
      ? '制限時間をオフにしました'
      : `制限時間を反映しました（${tc.mainSeconds >= 60 && tc.mainSeconds % 60 === 0 ? `${tc.mainSeconds / 60}分` : `${tc.mainSeconds}秒`} + ${tc.turnSeconds}秒）`,
  )
}

function applyWinCondition(condition: WireWinCondition) {
  if (!isOnline.value || !isHost.value) {
    showToast('勝利条件を変えられるのはホストだけです')
    return
  }
  if (onlineGame.connection !== 'open') {
    showToast('接続中のみ変更できます')
    return
  }
  onlineGame.setWinCondition(condition)
  showToast(
    condition === 'last_standing'
      ? '勝利条件を「勝ち残り」にしました'
      : '勝利条件を「一人脱落で終了」にしました',
  )
}

// Keep draft in sync when server view / store name updates (join, resume)
watch(
  () => onlineGame.displayName,
  (n) => {
    if (n && n !== nameDraft.value.trim()) {
      if (!nameDraft.value.trim()) nameDraft.value = n
    }
  },
)

watch(
  () => {
    const self = players.value.find((p) => p.isSelf)
    return self?.name
  },
  (n) => {
    if (n && !nameDraft.value.trim()) nameDraft.value = n
  },
  { immediate: true },
)

// Sync avatar draft from preferred store or server self seat
watch(
  () => onlineGame.avatarIndex,
  (i) => {
    avatarDraft.value = sanitizeAvatarIndex(i, 0)
  },
)

watch(
  () => {
    if (!isOnline.value || !onlineGame.view || !onlineGame.playerId) return null
    const self = onlineGame.view.players.find(
      (p) => p.id === onlineGame.playerId,
    )
    return self?.avatarIndex ?? null
  },
  (i) => {
    if (i != null) avatarDraft.value = sanitizeAvatarIndex(i, 0)
  },
  { immediate: true },
)
</script>

<template>
  <!--
    Lobby shell: fixed chrome (header + slim sticky CTA) + scrollable body.
    Single source of truth for participant/ready counts, smart invite empty slot,
    and host leave/dissolve dialog out of the bottom dock.
  -->
  <div class="page-fixed desert-bg safe-x">
    <FxParticleCanvas :ambient="true" :heat="allReady ? 'warm' : 'none'" />

    <AppHeader :sticky="false">
      <template #actions>
        <button
          v-if="isOnline"
          type="button"
          class="flex items-center gap-1.5 rounded-full border border-teal-soft/45 bg-night-950/75 py-0.5 pl-0.5 pr-2 text-xs font-medium text-sand transition hover:border-teal-soft/80 disabled:cursor-not-allowed disabled:opacity-50"
          :disabled="onlineGame.connection !== 'open'"
          title="プロフィールを変更"
          aria-label="プロフィールを変更"
          @click="openProfileEdit"
        >
          <span
            class="h-6 w-6 shrink-0 overflow-hidden rounded-full border border-teal-soft/60 bg-night-900"
          >
            <img
              :src="avatarSrc(selectedAvatarMeta.id)"
              :alt="selectedAvatarMeta.name"
              class="h-full w-full object-cover"
              draggable="false"
            />
          </span>
          <span class="hidden max-w-[6rem] truncate sm:inline">
            {{ nameDraft.trim() || 'プロフィール' }}
          </span>
        </button>
        <button
          type="button"
          class="btn-ghost btn-sm"
          title="遊び方・ルール"
          aria-label="遊び方・ルール"
          @click="helpOpen = true"
        >
          説明
        </button>
        <button
          type="button"
          class="btn-ghost btn-sm"
          @click="onClickLeaveButton"
        >
          退出
        </button>
      </template>
    </AppHeader>

    <div class="min-h-0 flex-1 overflow-y-auto">
      <div
        class="relative mx-auto w-full max-w-lg px-4 py-3.5 sm:max-w-2xl sm:py-4 md:max-w-[920px] md:px-5 lg:max-w-[1100px] lg:px-6 lg:py-5"
      >
        <!-- Disconnect / reconnect (P1-4) -->
        <div
          v-if="showDisconnectBanner"
          class="mb-3 flex flex-col gap-2 rounded-2xl border border-red-400/30 bg-red-950/40 px-4 py-3 sm:mb-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <p class="text-sm text-red-100">
            {{
              onlineGame.reconnecting
                ? `再接続中…（試行 ${onlineGame.reconnectAttempt}）`
                : onlineGame.lastError ?? '接続が切れました'
            }}
          </p>
          <button
            v-if="onlineGame.canAttemptResume"
            type="button"
            class="btn-ghost btn-sm shrink-0"
            :disabled="resumeBusy || onlineGame.reconnecting"
            @click="manualReconnect"
          >
            再接続
          </button>
        </div>

        <div
          v-if="isOnline && resumeFailed && !onlineGame.view"
          class="mb-3 rounded-2xl border border-gold-400/20 bg-night-900/60 px-4 py-3 text-center text-sm text-sand-dim sm:mb-4"
        >
          ルームにつなげませんでした。ホームからコードを入れ直すか、少し待ってからもう一度どうぞ。
          <button
            type="button"
            class="btn-ghost btn-sm mt-2"
            @click="leaveLobbyNow"
          >
            ホームへ
          </button>
        </div>

        <!-- Horizontal room code & invite hero (dedicated to invite actions) -->
        <header
          class="rf-lobby-hero mb-3.5 flex flex-col gap-2.5 px-3.5 py-3 sm:mb-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-4 sm:py-3.5"
          aria-label="ルーム招待情報"
        >
          <div class="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <span
              class="shrink-0 text-[11px] font-semibold tracking-wider text-gold-300/85 sm:text-xs"
            >
              ルームコード
            </span>
            <button
              type="button"
              class="rf-code-plate relative cursor-pointer font-num text-xl font-extrabold tracking-[0.24em] text-gold-100 transition hover:border-gold-300/65 sm:text-2xl sm:tracking-[0.28em]"
              :class="copiedKind === 'code' ? 'copy-flash border-gold-300/80' : ''"
              title="タップしてルームコードをコピー"
              @click="copyCode($event)"
            >
              <FxSparkleBurst
                v-if="copiedKind === 'code'"
                density="sm"
                palette="gold"
              />
              {{ roomCode }}
            </button>
          </div>

          <div class="flex flex-wrap items-center gap-2 sm:justify-end">
            <button
              type="button"
              class="btn-ghost btn-sm relative shrink-0 border-gold-400/35 hover:border-gold-300/60"
              :class="
                copiedKind === 'code'
                  ? 'border-gold-300/75 text-gold-100'
                  : ''
              "
              @click="copyCode($event)"
            >
              {{ copiedKind === 'code' ? '✓ コード済' : 'コードコピー' }}
            </button>
            <button
              type="button"
              class="btn-ghost btn-sm relative shrink-0 border-teal-soft/45 bg-teal-deep/25 text-teal-soft hover:border-teal-soft/80 hover:text-[#b4fff8]"
              :class="
                copiedKind === 'link'
                  ? 'copy-flash border-[#42f5e6]/80 text-[#b4fff8]'
                  : ''
              "
              @click="copyInviteLink($event)"
            >
              <FxSparkleBurst
                v-if="copiedKind === 'link'"
                density="sm"
                palette="gold"
              />
              {{ copiedKind === 'link' ? '✓ リンク済' : '招待リンク' }}
            </button>
            <button
              v-if="nativeShareAvailable"
              type="button"
              class="btn-ghost btn-sm shrink-0 border-gold-400/30"
              @click="shareInvite($event)"
            >
              共有
            </button>
          </div>
        </header>

        <!--
          Main IA: md+ 2-col (emerald felt table lounge | settings + chat).
          SP: table lounge (compact thanks to smart empty slot) → settings → chat.
        -->
        <div
          class="flex flex-col gap-3.5 sm:gap-4 md:grid md:grid-cols-[minmax(0,1.25fr)_minmax(240px,0.95fr)] md:items-start md:gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.9fr)] lg:gap-5"
        >
          <!-- Left: emerald felt table lounge (participants hero) -->
          <section
            class="rf-surface rf-surface--table order-1 min-w-0 p-3.5 sm:p-4 md:order-none lg:p-5"
            :class="allReady ? 'rf-surface--table-ready' : ''"
            aria-label="参加者"
          >
            <!-- Single source of truth for participant & ready status -->
            <div class="mb-3">
              <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <h2 class="text-sm font-semibold text-gold-200 sm:text-base">
                    テーブル参加者
                  </h2>
                  <span class="chip chip-gold !py-0.5 font-num text-[11px]">
                    {{ players.length }}/{{ maxPlayers }}人
                  </span>
                </div>
                <span
                  class="chip !py-0.5 font-num text-[11px]"
                  :class="
                    allReady
                      ? 'chip-teal shadow-[0_0_14px_rgba(46,230,214,0.28)]'
                      : 'chip-muted'
                  "
                >
                  準備 {{ readyCount }}/{{ players.length || 0 }}
                </span>
              </div>
              <div
                class="rf-ready-progress"
                role="progressbar"
                :aria-valuenow="readyCount"
                :aria-valuemin="0"
                :aria-valuemax="Math.max(1, players.length)"
                aria-label="準備完了の進捗"
              >
                <div
                  class="rf-ready-progress__bar"
                  :class="allReady ? 'rf-ready-progress__bar--full' : ''"
                  :style="{ width: `${readyPercent}%` }"
                />
              </div>
            </div>

            <ul
              class="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3"
            >
              <li
                v-for="p in players"
                :key="p.id"
                class="lobby-join-in rf-lobby-seat relative flex flex-col items-center rounded-2xl px-2.5 py-3.5 sm:px-3 sm:py-4"
                :class="[
                  p.isReady ? 'rf-lobby-seat--ready lobby-seat--ready' : '',
                  p.isSelf && !p.isReady ? 'ring-1 ring-teal-soft/40' : '',
                  isOnline && 'connected' in p && !p.connected
                    ? 'opacity-50'
                    : '',
                ]"
              >
                <!-- Self profile edit shortcut directly on own seat card -->
                <button
                  v-if="isOnline && p.isSelf"
                  type="button"
                  class="absolute right-2 top-2 rounded-full border border-teal-soft/40 bg-night-950/80 px-2 py-0.5 text-[10px] font-semibold text-teal-soft transition hover:border-teal-soft/80 hover:text-[#b4fff8] disabled:cursor-not-allowed disabled:opacity-50"
                  :disabled="onlineGame.connection !== 'open'"
                  aria-label="自分の名前とアイコンを変更"
                  @click="openProfileEdit"
                >
                  編集
                </button>

                <!-- Ready check badge on avatar -->
                <div class="relative mb-1.5">
                  <PlayerAvatar
                    :avatar="p.avatar"
                    :avatar-src="p.avatarSrc"
                    :name="p.name"
                    :self="p.isSelf"
                    :highlighted="false"
                    size="md"
                    hide-name
                  />
                  <span
                    v-if="p.isReady"
                    :key="`${p.id}-ready-badge-${p.isReady}`"
                    class="lobby-ready-pop rf-ready-badge absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-black ring-2 ring-night-900"
                    aria-hidden="true"
                    title="準備完了"
                  >
                    ✓
                  </span>
                </div>

                <p
                  class="max-w-full truncate text-center text-sm font-semibold leading-tight"
                  :class="p.isSelf ? 'text-[#92fff6]' : 'text-sand'"
                >
                  {{ p.name }}
                </p>

                <div
                  class="mt-1.5 flex min-h-[1.25rem] flex-wrap items-center justify-center gap-1"
                >
                  <span
                    v-if="p.isHost"
                    class="rounded-full border border-gold-400/40 bg-gold-400/20 px-1.5 py-0.5 text-[10px] font-bold text-gold-100"
                  >
                    ホスト
                  </span>
                  <span
                    v-if="isOnline && 'connected' in p && !p.connected"
                    class="rounded-full bg-night-700 px-1.5 py-0.5 text-[10px] text-sand-dim"
                  >
                    切断
                  </span>
                  <span
                    :key="`${p.id}-ready-${p.isReady}`"
                    class="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                    :class="
                      p.isReady
                        ? 'lobby-ready-pop border border-[#42f5e6]/45 bg-[#126b6e]/55 text-[#b4fff8]'
                        : 'border border-gold-400/15 bg-night-800/80 text-sand-dim'
                    "
                  >
                    {{ p.isReady ? '準備OK' : '待機中' }}
                  </span>
                </div>
              </li>

              <!-- Smart single empty seat: doubles as an interactive invite button -->
              <li v-if="emptySeatCount > 0" class="flex">
                <button
                  type="button"
                  class="rf-lobby-seat--invite flex w-full flex-col items-center justify-center rounded-2xl px-2.5 py-4 text-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300 sm:py-5"
                  @click="copyInviteLink($event)"
                >
                  <span
                    class="mb-2 flex h-11 w-11 items-center justify-center rounded-full border border-dashed border-gold-400/45 bg-night-950/55 text-lg font-bold text-gold-200 sm:h-12 sm:w-12"
                    aria-hidden="true"
                  >
                    ＋
                  </span>
                  <span class="text-xs font-semibold text-gold-100">
                    友だちを招待
                  </span>
                  <span class="mt-0.5 text-[10px] text-sand-dim">
                    リンクをコピー
                  </span>
                </button>
              </li>
            </ul>

            <!-- Remaining capacity note (compact, replaces 8+ empty filler slots) -->
            <p class="mt-3 text-center text-[11px] text-sand-dim/85 sm:text-xs">
              <template v-if="emptySeatCount > 0">
                あと最大
                <span class="font-num font-semibold text-sand">
                  {{ emptySeatCount }}
                </span>
                人参加できます（2〜{{ maxPlayers }}人）
              </template>
              <template v-else>
                満席です（{{ players.length }}/{{ maxPlayers }}人）
              </template>
            </p>
          </section>

          <!-- Right column: settings summary + chat -->
          <div
            v-if="isOnline"
            class="order-2 flex min-w-0 flex-col gap-3 md:order-none md:gap-3.5"
          >
            <!-- Room settings: Royal Fever tags card; full panels in modal -->
            <section
              class="rf-surface overflow-hidden transition hover:border-gold-300/45"
              aria-label="ルーム設定"
            >
              <button
                type="button"
                class="flex w-full items-start justify-between gap-3 px-3.5 py-3 text-left sm:px-4 sm:py-3.5"
                :aria-expanded="settingsOpen"
                aria-haspopup="dialog"
                @click="openSettings"
              >
                <div class="min-w-0 flex-1">
                  <p class="text-sm font-semibold text-gold-200">ルーム設定</p>
                  <div class="mt-2 flex flex-wrap gap-1.5">
                    <span
                      v-for="(tag, i) in settingsTags"
                      :key="`${tag}-${i}`"
                      class="rf-setting-tag"
                    >
                      {{ tag }}
                    </span>
                  </div>
                </div>
                <span class="shrink-0 pt-0.5 text-xs font-medium text-gold-200/85">
                  {{ isHost ? '変更 ›' : '詳細 ›' }}
                </span>
              </button>
            </section>

            <!-- Chat wrapped in matching Royal Fever card frame -->
            <section
              class="rf-surface h-52 min-h-[12rem] overflow-hidden p-1.5 sm:h-56 md:h-[min(23rem,42vh)] md:min-h-[14rem] lg:h-[min(28rem,52vh)] lg:min-h-[18rem]"
              aria-label="ルームチャット"
            >
              <ChatPanel
                class="h-full"
                compact
                embedded
                :messages="onlineGame.chatMessages"
                :self-player-id="onlineGame.playerId"
                :avatar-for-player="lobbyChatAvatar"
                :self-avatar-id="selfStampAvatarId"
                :disabled="onlineGame.connection !== 'open'"
                @send="onSendChat"
                @reaction="onSendReaction"
              />
            </section>
          </div>
        </div>
      </div>
    </div>

    <!-- Slim sticky action dock: Ready + Start/Waiting + single status hint -->
    <div
      class="rf-lobby-dock z-20 shrink-0 safe-bottom"
      role="region"
      aria-label="ロビー操作"
    >
      <div
        class="mx-auto flex w-full max-w-lg flex-col gap-1.5 px-4 py-2.5 sm:max-w-2xl sm:py-3 md:max-w-[920px] md:px-5 lg:max-w-[1100px] lg:px-6"
      >
        <div
          class="flex items-center gap-2 sm:gap-3"
          :class="!isOnline ? 'justify-center' : ''"
        >
          <button
            v-if="isOnline"
            type="button"
            class="shrink-0"
            :class="[
              isHost ? 'flex-1 sm:flex-none sm:min-w-[9.5rem]' : 'flex-1 sm:flex-none sm:min-w-[10.5rem]',
              selfReady
                ? 'btn-ghost border-[#42f5e6]/45 text-[#b4fff8]'
                : 'btn-teal',
            ]"
            :disabled="onlineGame.connection !== 'open'"
            @click="toggleReady($event)"
          >
            {{ selfReady ? '✓ 準備OK' : '準備完了' }}
          </button>

          <button
            v-if="isHost"
            type="button"
            class="flex-1"
            :class="
              canStart && !starting
                ? 'btn-gold rf-start-ready'
                : 'btn-ghost opacity-70'
            "
            :disabled="!canStart || starting"
            @click="startGame"
          >
            {{ starting ? '開始中…' : 'ゲームを開始' }}
          </button>
          <div
            v-else
            class="flex flex-1 items-center justify-center rounded-xl border border-gold-400/20 bg-night-900/75 px-3 py-2.5 text-center text-xs font-medium text-sand-dim sm:text-sm"
          >
            {{
              isOnline && readyCount < players.length
                ? '全員の準備待ち…'
                : 'ホストの開始待ち…'
            }}
          </div>
        </div>

        <p
          v-if="dockStatusHint"
          class="text-center text-[11px] leading-tight sm:text-xs"
          :class="
            dockStatusHint.tone === 'ready'
              ? 'font-medium text-teal-soft'
              : 'text-sand-dim'
          "
        >
          {{ dockStatusHint.text }}
        </p>
      </div>
    </div>

    <!-- Room settings modal (PC/SP: no inline expand, keeps lobby height stable) -->
    <Teleport to="body">
      <div
        v-if="settingsOpen && isOnline"
        class="fixed inset-0 z-[80] flex items-end justify-center sm:items-center"
        role="dialog"
        aria-modal="true"
        aria-labelledby="lobby-settings-title"
      >
        <button
          type="button"
          class="absolute inset-0 bg-night-950/75"
          aria-label="閉じる"
          @click="closeSettings"
        />
        <div
          class="rf-modal-panel relative z-10 flex max-h-[min(88dvh,40rem)] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl safe-bottom sm:mx-4 sm:rounded-2xl lg:max-w-xl"
        >
          <div
            class="flex shrink-0 items-center justify-between gap-3 border-b border-gold-400/15 px-4 py-3 sm:px-5"
          >
            <div class="min-w-0">
              <h2
                id="lobby-settings-title"
                class="text-sm font-semibold text-gold-200 sm:text-base"
              >
                ルーム設定
              </h2>
              <p class="mt-0.5 text-[11px] text-sand-dim">
                {{
                  isHost
                    ? '山札・勝利条件・ルール・制限時間を変更できます'
                    : '閲覧のみ。変更できるのはホストだけです'
                }}
              </p>
            </div>
            <button
              type="button"
              class="btn-ghost btn-sm shrink-0"
              @click="closeSettings"
            >
              閉じる
            </button>
          </div>
          <div class="min-h-0 flex-1 space-y-3 overflow-y-auto p-3 sm:p-4">
            <p
              v-if="!isHost"
              class="rounded-xl border border-gold-400/10 bg-night-900/50 px-3 py-2 text-[11px] text-sand-dim"
            >
              閲覧のみ。変更できるのはホストだけです
            </p>
            <DeckSettingsPanel
              :deck="onlineGame.view?.deck"
              :editable="isHost"
              :disabled="onlineGame.connection !== 'open'"
              @apply="applyDeck"
            />
            <WinConditionPanel
              :win-condition="onlineGame.view?.winCondition"
              :editable="isHost"
              :disabled="onlineGame.connection !== 'open'"
              @apply="applyWinCondition"
            />
            <ExtraRulesPanel
              :extra-rules="onlineGame.view?.extraRules"
              :editable="isHost"
              :disabled="onlineGame.connection !== 'open'"
              @apply="applyExtraRules"
            />
            <TimeControlPanel
              :time-control="onlineGame.view?.timeControl"
              :editable="isHost"
              :disabled="onlineGame.connection !== 'open'"
              @apply="applyTimeControl"
            />

            <!-- Host-only room danger zone tucked cleanly at the bottom of settings -->
            <div
              v-if="isHost"
              class="mt-2 rounded-xl border border-red-400/25 bg-red-950/20 p-3"
            >
              <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div class="min-w-0">
                  <p class="text-xs font-semibold text-red-200">ルームを解散</p>
                  <p class="mt-0.5 text-[11px] text-sand-dim">
                    全員をホームに戻し、このルームを終了します
                  </p>
                </div>
                <button
                  type="button"
                  class="btn-sm shrink-0 rounded-xl border border-red-400/45 bg-transparent px-3 py-1.5 text-red-200 transition hover:border-red-400/75 hover:bg-red-950/40"
                  @click="requestDissolveFromSettings"
                >
                  ルームを解散
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- Profile edit modal (name + icon catalog) -->
    <Teleport to="body">
      <div
        v-if="profileEditOpen && isOnline"
        class="fixed inset-0 z-[80] flex items-end justify-center sm:items-center"
        role="dialog"
        aria-modal="true"
        aria-labelledby="lobby-profile-edit-title"
      >
        <button
          type="button"
          class="absolute inset-0 bg-night-950/75"
          aria-label="閉じる"
          @click="closeProfileEdit"
        />
        <div
          class="rf-modal-panel relative z-10 flex max-h-[min(88dvh,40rem)] w-full max-w-md flex-col overflow-hidden rounded-t-2xl safe-bottom sm:mx-4 sm:rounded-2xl"
        >
          <div
            class="flex shrink-0 items-center justify-between gap-3 border-b border-gold-400/15 px-4 py-3 sm:px-5"
          >
            <h2
              id="lobby-profile-edit-title"
              class="text-sm font-semibold text-gold-200 sm:text-base"
            >
              プロフィールを変更
            </h2>
            <button
              type="button"
              class="btn-ghost btn-sm"
              @click="closeProfileEdit"
            >
              閉じる
            </button>
          </div>
          <div class="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
            <label class="block">
              <span class="field-label">表示名</span>
              <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  v-model="nameDraft"
                  type="text"
                  maxlength="12"
                  autocomplete="nickname"
                  placeholder="例: コヨーテ"
                  class="field min-w-0 flex-1 !py-2.5"
                  :disabled="onlineGame.connection !== 'open'"
                  @keydown.enter.prevent="applyDisplayName"
                />
                <button
                  type="button"
                  class="btn-ghost btn-sm shrink-0"
                  :disabled="onlineGame.connection !== 'open'"
                  @click="applyDisplayName"
                >
                  名前を反映
                </button>
              </div>
              <p class="mt-1.5 text-[11px] text-sand-dim">
                最大12文字。席とチャットに表示されます
              </p>
            </label>

            <AvatarPicker
              v-model="avatarDraft"
              variant="grid"
              label="アイコン"
              :disabled="onlineGame.connection !== 'open'"
              @update:model-value="onAvatarPick"
            />
          </div>
        </div>
      </div>
    </Teleport>

    <!-- Host leave vs dissolve choice dialog (triggered from header 退出) -->
    <AppConfirmDialog
      v-model:open="hostLeaveDialogOpen"
      title="ルームから退出しますか？"
    >
      <p>
        <template v-if="players.length > 1">
          自分だけ退出すると、他の参加者にホスト権限が引き継がれます。ルーム自体を閉じたい場合は「ルームを解散」を選んでください。
        </template>
        <template v-else>
          現在あなただけが参加しています。退出するか、ルームを解散して終了できます。
        </template>
      </p>
      <template #actions>
        <button
          type="button"
          class="btn-gold w-full"
          @click="leaveLobbyNow"
        >
          {{ players.length > 1 ? '自分だけ退出する' : '退出する' }}
        </button>
        <button
          type="button"
          class="btn-danger w-full"
          @click="confirmDissolveRoom"
        >
          ルームを解散する（全員終了）
        </button>
        <button
          type="button"
          class="btn-ghost w-full"
          @click="hostLeaveDialogOpen = false"
        >
          キャンセル
        </button>
      </template>
    </AppConfirmDialog>

    <!-- Dedicated dissolve confirmation (triggered from settings modal) -->
    <AppConfirmDialog
      v-model:open="dissolveConfirmOpen"
      title="ルームを解散しますか？"
      confirm-label="ルームを解散"
      danger
      @confirm="confirmDissolveRoom"
      @cancel="cancelDissolveRoom"
    >
      全員がホームに戻され、このルームコードでは再参加できなくなります。
    </AppConfirmDialog>

    <AppToast :message="toast" @dismiss="dismissToast" />

    <HelpModal :open="helpOpen" @close="helpOpen = false" />

    <FloatingReactionsHost v-if="isOnline" />

    <MockBadge />
  </div>
</template>
