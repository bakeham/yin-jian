import type { DrinkLog, CallVote } from './localStore'

export interface RankableDrink {
  id: string
}

export interface RankedDrink<T extends RankableDrink> {
  drink: T
  score: number
  count: number
  averageRating: number
  calls: number
}

export function buildPersonalRanking<T extends RankableDrink>(
  drinks: T[],
  logs: DrinkLog[],
  calls: CallVote[],
): RankedDrink<T>[] {
  return drinks
    .map((drink) => {
      const drinkLogs = logs.filter((log) => log.drinkId === drink.id)
      const averageRating = drinkLogs.length
        ? drinkLogs.reduce((sum, log) => sum + log.rating, 0) / drinkLogs.length
        : 0
      const drinkCalls = calls.filter((call) => call.drinkId === drink.id).length
      const latest = drinkLogs[0] ? Date.parse(drinkLogs[0].createdAt) : 0
      const recency = latest ? Math.max(0, 14 - (Date.now() - latest) / 86_400_000) : 0
      const score = drinkLogs.length * 8 + averageRating * 10 + drinkCalls * 16 + recency
      return { drink, score, count: drinkLogs.length, averageRating, calls: drinkCalls }
    })
    .filter((item) => item.count > 0 || item.calls > 0)
    .sort((a, b) => b.score - a.score)
}

function stableHash(value: string): number {
  let hash = 2166136261
  for (const char of value) {
    hash ^= char.charCodeAt(0)
    hash = Math.imul(hash, 16777619)
  }
  return Math.abs(hash)
}

export function demoCommunityScore(drinkId: string): {
  score: number
  calls: number
  supporters: number
  trend: number
} {
  const hash = stableHash(drinkId)
  const calls = 120 + (hash % 8300)
  const supporters = Math.floor(calls * (0.58 + ((hash >> 3) % 22) / 100))
  const rating = 3.2 + ((hash >> 5) % 180) / 100
  const score = rating * 18 + Math.log10(supporters + 10) * 12
  const trend = ((hash >> 7) % 23) - 8
  return { score, calls, supporters, trend }
}

export function calculateStreak(logs: DrinkLog[]): number {
  const uniqueDays = [...new Set(logs.map((log) => log.createdAt.slice(0, 10)))].sort().reverse()
  if (!uniqueDays.length) return 0
  let streak = 0
  const cursor = new Date()
  for (const day of uniqueDays) {
    const expected = cursor.toISOString().slice(0, 10)
    if (day === expected) {
      streak += 1
      cursor.setDate(cursor.getDate() - 1)
    } else if (streak === 0) {
      cursor.setDate(cursor.getDate() - 1)
      if (day === cursor.toISOString().slice(0, 10)) {
        streak = 1
        cursor.setDate(cursor.getDate() - 1)
      } else break
    } else break
  }
  return streak
}
