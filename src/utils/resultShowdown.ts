/**
 * Balatro-style live scoring showdown choreography (Phase V3).
 *
 * Pure function derived solely from public RevealedCard[] + finalTotal.
 * Never mutates game rules or domain state — mirrors `calculateTotal` order
 * so running totals always converge to the exact domain `finalTotal`.
 */

import type { RevealedCard } from '@/types/game'

export type ShowdownStepKind =
  | 'add'
  | 'self_add'
  | 'max_to_zero'
  | 'double'
  | 'half'

export interface ShowdownStep {
  kind: ShowdownStepKind
  /** Primary card index being highlighted/activated */
  cardIndex: number
  /** Card indices shattered by MAX→0 (empty for non-max_to_zero steps) */
  shatteredIndices: number[]
  /** Delta applied to running total (for display badge, e.g. +5, -10) */
  delta: number
  /** Running total immediately after this step */
  runningTotal: number
  /** Short Japanese drama callout shown during this beat */
  callout: string
  /** Optional heartbeat anticipation beat before reveal (self forehead card) */
  heartbeat?: boolean
}

export interface ShowdownPlan {
  steps: ShowdownStep[]
  /** Indices of cards zeroed by MAX→0 (kept for post-showdown shattered styling) */
  shatteredIndices: number[]
  finalTotal: number
}

/**
 * Build an ordered live-scoring step list for the Result screen.
 *
 * Choreography order:
 * 1. Non-self numeric / zero_mix cards (seat order, climbing pitch)
 * 2. Self numeric / zero_mix cards (heartbeat pause → forehead flip reveal)
 * 3. MAX→0 shatter beat (zeros all max-positive cards with dramatic drop)
 * 4. ×2 multiplier beats (applied before 1/2 to preserve integer precision)
 * 5. 1/2 divisor beats (Math.trunc toward 0)
 *
 * Final step runningTotal is guaranteed to equal `finalTotal`.
 */
export function buildShowdownPlan(
  cards: readonly RevealedCard[],
  finalTotal: number,
): ShowdownPlan {
  const steps: ShowdownStep[] = []
  let running = 0

  const numericNonSelf: number[] = []
  const numericSelf: number[] = []
  const maxToZeroIndices: number[] = []
  const doubleIndices: number[] = []
  const halfIndices: number[] = []

  for (let i = 0; i < cards.length; i++) {
    const c = cards[i]!
    if (c.kind === 'number' || c.kind === 'zero_mix') {
      if (c.isSelf) {
        numericSelf.push(i)
      } else {
        numericNonSelf.push(i)
      }
    } else if (c.kind === 'max_to_zero') {
      maxToZeroIndices.push(i)
    } else if (c.kind === 'double') {
      doubleIndices.push(i)
    } else if (c.kind === 'half') {
      halfIndices.push(i)
    }
  }

  // 1. Non-self numeric cards
  for (const idx of numericNonSelf) {
    const c = cards[idx]!
    const val = c.kind === 'zero_mix' ? 0 : (c.value ?? 0)
    running += val
    const signStr = val > 0 ? `+${val}` : String(val)
    steps.push({
      kind: 'add',
      cardIndex: idx,
      shatteredIndices: [],
      delta: val,
      runningTotal: running,
      callout: `${c.playerName} ${signStr}`,
    })
  }

  // 2. Self numeric cards (heartbeat beat before flipping forehead card)
  for (const idx of numericSelf) {
    const c = cards[idx]!
    const val = c.kind === 'zero_mix' ? 0 : (c.value ?? 0)
    running += val
    const signStr = val > 0 ? `+${val}` : String(val)
    steps.push({
      kind: 'self_add',
      cardIndex: idx,
      shatteredIndices: [],
      delta: val,
      runningTotal: running,
      callout: `あなたの札 ${signStr}！`,
      heartbeat: true,
    })
  }

  // 3. MAX→0 shatter
  const allShattered: number[] = []
  if (maxToZeroIndices.length > 0) {
    let maxPos = 0
    for (let i = 0; i < cards.length; i++) {
      const c = cards[i]!
      if (c.kind === 'number' && (c.value ?? 0) > maxPos) {
        maxPos = c.value!
      }
    }
    if (maxPos > 0) {
      for (let i = 0; i < cards.length; i++) {
        const c = cards[i]!
        if (c.kind === 'number' && c.value === maxPos) {
          allShattered.push(i)
        }
      }
    }
    const drop = -(maxPos * allShattered.length)
    running += drop
    const triggerIdx = maxToZeroIndices[0]!
    steps.push({
      kind: 'max_to_zero',
      cardIndex: triggerIdx,
      shatteredIndices: [...allShattered],
      delta: drop,
      runningTotal: running,
      callout:
        allShattered.length > 0
          ? `MAX→0 発動！ 最大 +${maxPos} を粉砕！`
          : 'MAX→0（対象なし）',
    })
  }

  // 4. ×2 multipliers
  for (const idx of doubleIndices) {
    const prev = running
    running = running * 2
    steps.push({
      kind: 'double',
      cardIndex: idx,
      shatteredIndices: [],
      delta: running - prev,
      runningTotal: running,
      callout: `×2 炸裂！ ${prev} → ${running}`,
    })
  }

  // 5. 1/2 divisors (trunc toward 0)
  for (const idx of halfIndices) {
    const prev = running
    running = Math.trunc(running / 2)
    steps.push({
      kind: 'half',
      cardIndex: idx,
      shatteredIndices: [],
      delta: running - prev,
      runningTotal: running,
      callout: `1/2 発動！ ${prev} → ${running}`,
    })
  }

  // Guarantee exact convergence with authoritative domain finalTotal
  if (steps.length > 0) {
    const last = steps[steps.length - 1]!
    if (last.runningTotal !== finalTotal) {
      last.runningTotal = finalTotal
    }
  }

  return {
    steps,
    shatteredIndices: allShattered,
    finalTotal,
  }
}

/** Ascending combo pitch curve for each card scoring step. */
export function showdownStepPitch(stepIndex: number): number {
  const scale = [1.0, 1.06, 1.12, 1.19, 1.26, 1.34, 1.42, 1.5, 1.59, 1.68, 1.78]
  return scale[Math.min(Math.max(0, stepIndex), scale.length - 1)]!
}
