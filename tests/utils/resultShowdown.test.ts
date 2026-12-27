import { describe, expect, it } from 'vitest'
import { buildShowdownPlan, showdownStepPitch } from '@/utils/resultShowdown'
import { mockResult } from '@/data/mockResult'
import type { RevealedCard } from '@/types/game'

describe('resultShowdown', () => {
  it('builds Balatro-style combo plan for mockResult matching finalTotal (20)', () => {
    const plan = buildShowdownPlan(mockResult.cards, mockResult.finalTotal)

    // +10 (index 2) is shattered by MAX→0
    expect(plan.shatteredIndices).toEqual([2])

    const kinds = plan.steps.map((s) => s.kind)
    // Non-self adds first, then self add (with heartbeat), then MAX→0, then ×2
    expect(kinds.filter((k) => k === 'add').length).toBe(7)
    expect(kinds.filter((k) => k === 'self_add').length).toBe(1)
    expect(kinds.filter((k) => k === 'max_to_zero').length).toBe(1)
    expect(kinds.filter((k) => k === 'double').length).toBe(1)

    const selfStep = plan.steps.find((s) => s.kind === 'self_add')!
    expect(selfStep.heartbeat).toBe(true)
    expect(selfStep.cardIndex).toBe(7)

    const maxStep = plan.steps.find((s) => s.kind === 'max_to_zero')!
    expect(maxStep.shatteredIndices).toEqual([2])
    expect(maxStep.delta).toBe(-10)
    expect(maxStep.runningTotal).toBe(10)

    const doubleStep = plan.steps.find((s) => s.kind === 'double')!
    expect(doubleStep.runningTotal).toBe(20)
    expect(plan.steps[plan.steps.length - 1]!.runningTotal).toBe(20)
  })

  it('handles half (1/2) truncation toward zero and multiple max ties', () => {
    const cards: RevealedCard[] = [
      { playerId: 'a', playerName: 'A', avatar: '🐺', kind: 'number', value: 10, label: '+10', isSelf: false },
      { playerId: 'b', playerName: 'B', avatar: '🦊', kind: 'number', value: 10, label: '+10', isSelf: false },
      { playerId: 'c', playerName: 'C', avatar: '🐻', kind: 'number', value: 5, label: '+5', isSelf: true },
      { playerId: 'd', playerName: 'D', avatar: '🦅', kind: 'max_to_zero', value: null, label: 'MAX→0', isSelf: false },
      { playerId: 'e', playerName: 'E', avatar: '🦉', kind: 'half', value: null, label: '1/2', isSelf: false },
    ]
    // 10 + 10 + 5 = 25 → MAX→0 shatters both 10s (−20 → 5) → 1/2 trunc(5/2) = 2
    const plan = buildShowdownPlan(cards, 2)
    expect(plan.shatteredIndices).toEqual([0, 1])
    const maxStep = plan.steps.find((s) => s.kind === 'max_to_zero')!
    expect(maxStep.runningTotal).toBe(5)
    const halfStep = plan.steps.find((s) => s.kind === 'half')!
    expect(halfStep.runningTotal).toBe(2)
  })

  it('produces ascending bounded pitch curve', () => {
    expect(showdownStepPitch(0)).toBe(1)
    expect(showdownStepPitch(4)).toBeGreaterThan(showdownStepPitch(2))
    expect(showdownStepPitch(99)).toBeLessThanOrEqual(1.8)
  })
})
