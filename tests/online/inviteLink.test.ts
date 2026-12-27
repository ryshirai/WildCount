import { describe, expect, it } from 'vitest'
import {
  buildInviteUrl,
  extractInviteCodeFromQuery,
  isJoinableRoomCode,
  normalizeRoomCode,
} from '@/online/inviteLink'

describe('inviteLink helpers', () => {
  it('normalizes full-width and lowercase room codes and trims to 6 chars', () => {
    expect(normalizeRoomCode('ab7kq2')).toBe('AB7KQ2')
    expect(normalizeRoomCode('ａｂ７ｋｑ２')).toBe('AB7KQ2')
    expect(normalizeRoomCode(' ab-7k_q299 ')).toBe('AB7KQ2')
    expect(normalizeRoomCode('!!!')).toBe('')
  })

  it('checks joinable length (4..6 alphanumeric chars)', () => {
    expect(isJoinableRoomCode('ABC')).toBe(false)
    expect(isJoinableRoomCode('ABCD')).toBe(true)
    expect(isJoinableRoomCode('ａｂ７ｋｑ２')).toBe(true)
  })

  it('extracts invite code from ?code or ?join query params', () => {
    expect(extractInviteCodeFromQuery({ code: 'ab7kq2' })).toBe('AB7KQ2')
    expect(extractInviteCodeFromQuery({ join: 'ａｂ７ｋｑ２' })).toBe('AB7KQ2')
    expect(extractInviteCodeFromQuery({ code: ['xy12', 'zz99'] })).toBe('XY12')
    expect(extractInviteCodeFromQuery({ code: 'ab' })).toBeNull()
    expect(extractInviteCodeFromQuery({})).toBeNull()
  })

  it('builds shareable invite URLs cleanly', () => {
    expect(buildInviteUrl('ab7kq2', 'https://wildcount.rysh.dev/')).toBe(
      'https://wildcount.rysh.dev/?code=AB7KQ2',
    )
    expect(buildInviteUrl('AB7KQ2', '')).toBe('/?code=AB7KQ2')
    expect(buildInviteUrl('', 'https://wildcount.rysh.dev')).toBe(
      'https://wildcount.rysh.dev/',
    )
  })
})
