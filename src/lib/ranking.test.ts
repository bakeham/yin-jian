import { describe, expect, it } from 'vitest'
import { DRINKS } from '../data/catalog'
import {
  createInitialState,
  newCall,
  parseUserState,
  serializeUserState,
  type DrinkLog,
} from './localStore'
import { buildPersonalRanking, calculateStreak, demoCommunityScore } from './ranking'

function logFor(drinkId: string, rating: number, createdAt: string): DrinkLog {
  const drink = DRINKS.find((item) => item.id === drinkId)!
  return {
    id: `log-${drinkId}-${createdAt}`,
    drinkId,
    drinkName: drink.name,
    brand: drink.brand,
    volumeMl: drink.defaultVolumeMl,
    rating,
    note: '',
    temperature: 'cold',
    createdAt,
  }
}

describe('personal ranking', () => {
  it('ranks repeat high ratings above a single low rating', () => {
    const first = DRINKS[0]
    const second = DRINKS[1]
    const now = new Date().toISOString()
    const ranking = buildPersonalRanking(
      [first, second],
      [logFor(first.id, 5, now), logFor(first.id, 5, now), logFor(second.id, 2, now)],
      [],
    )
    expect(ranking[0].drink.id).toBe(first.id)
    expect(ranking[0].averageRating).toBe(5)
  })

  it('includes a drink supported by Call before it is logged', () => {
    const call = newCall(DRINKS[0].id)
    const ranking = buildPersonalRanking([DRINKS[0]], [], [call])
    expect(ranking).toHaveLength(1)
    expect(ranking[0].calls).toBe(1)
  })
})

describe('derived metrics', () => {
  it('calculates a consecutive-day streak', () => {
    const today = new Date()
    const yesterday = new Date(today)
    yesterday.setDate(today.getDate() - 1)
    expect(calculateStreak([
      logFor(DRINKS[0].id, 4, today.toISOString()),
      logFor(DRINKS[1].id, 4, yesterday.toISOString()),
    ])).toBe(2)
  })

  it('keeps preview community scores deterministic', () => {
    expect(demoCommunityScore(DRINKS[0].id)).toEqual(demoCommunityScore(DRINKS[0].id))
  })
})

describe('backup format', () => {
  it('round-trips the local user state', () => {
    const state = createInitialState()
    const restored = parseUserState(serializeUserState(state))
    expect(restored.deviceId).toBe(state.deviceId)
    expect(restored.version).toBe(1)
  })

  it('rejects unrelated JSON', () => {
    expect(() => parseUserState('{"hello":"world"}')).toThrow('有效的饮见备份')
  })
})
