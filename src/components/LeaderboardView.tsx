import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUpRight, Flame, Heart, Info, Sparkles, TrendingDown, TrendingUp } from 'lucide-react'
import type { CallVote, DrinkLog } from '../lib/localStore'
import type { CommunityLeaderboardEntry } from '../lib/community'
import { buildPersonalRanking, calculateStreak, demoCommunityScore } from '../lib/ranking'
import { categoryLabel, type DisplayDrink } from '../lib/drinks'
import { DrinkVisual } from './DrinkVisual'

interface LeaderboardViewProps {
  drinks: DisplayDrink[]
  logs: DrinkLog[]
  calls: CallVote[]
  callsRemaining: number
  communityLive: boolean
  communityEntries: CommunityLeaderboardEntry[]
  onSelect: (drink: DisplayDrink) => void
  onCall: (drink: DisplayDrink) => void
  onOpenDiscover: () => void
}

type RankingMode = 'community' | 'personal'
type RankingFilter = 'all' | 'tea' | 'zero' | 'caffeine'

const FILTERS: Array<{ id: RankingFilter; label: string }> = [
  { id: 'all', label: '综合' },
  { id: 'tea', label: '无糖茶' },
  { id: 'zero', label: '0 糖' },
  { id: 'caffeine', label: '咖啡因' },
]

function isFiltered(drink: DisplayDrink, filter: RankingFilter): boolean {
  if (filter === 'tea') return drink.category === 'tea' && (drink.sugarGPer100ml ?? 0) === 0
  if (filter === 'zero') return drink.sugarGPer100ml === 0
  if (filter === 'caffeine') return drink.caffeineMgPer100ml != null && drink.caffeineMgPer100ml > 0
  return true
}

export function LeaderboardView({
  drinks,
  logs,
  calls,
  callsRemaining,
  communityLive,
  communityEntries,
  onSelect,
  onCall,
  onOpenDiscover,
}: LeaderboardViewProps) {
  const [mode, setMode] = useState<RankingMode>('community')
  const [filter, setFilter] = useState<RankingFilter>('all')
  const streak = calculateStreak(logs)

  const communityRanking = useMemo(() => {
    const liveByDrink = new Map(communityEntries.map((entry) => [entry.drinkId, entry]))
    const ranking = drinks
      .filter((drink) => isFiltered(drink, filter))
      .map((drink) => {
        const live = liveByDrink.get(drink.id)
        if (!live) return { drink, ...demoCommunityScore(drink.id), isLive: false }
        return {
          drink,
          score: Math.log10(live.supporterCount + 10) * 22 + Math.log10(live.callCount + 10) * 10,
          calls: live.callCount,
          supporters: live.supporterCount,
          trend: live.trend,
          isLive: true,
        }
      })
      .filter((item) => !communityLive || item.isLive)
      .sort((a, b) => b.score - a.score)
      .slice(0, 30)
    return ranking.length ? ranking : drinks
      .filter((drink) => isFiltered(drink, filter))
      .map((drink) => ({ drink, ...demoCommunityScore(drink.id), isLive: false }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 30)
  }, [communityEntries, communityLive, drinks, filter])

  const personalRanking = useMemo(
    () => buildPersonalRanking(drinks.filter((drink) => isFiltered(drink, filter)), logs, calls),
    [calls, drinks, filter, logs],
  )

  const orientals = drinks.filter((drink) => drink.brand === '东方树叶').slice(0, 4)
  const tastedOrientals = new Set(
    logs
      .filter((log) => drinks.find((drink) => drink.id === log.drinkId)?.brand === '东方树叶')
      .map((log) => log.drinkId),
  ).size

  return (
    <div className="page ranking-page">
      <header className="page-header ranking-header">
        <div>
          <span className="eyebrow">今天喝点什么</span>
          <h1>饮见</h1>
        </div>
        <div className="streak-pill" title="连续记录天数">
          <Flame size={17} fill="currentColor" />
          <strong>{streak}</strong>
          <span>天连饮</span>
        </div>
      </header>

      <section className="feature-banner" aria-label="东方树叶全图鉴">
        <div className="feature-banner__copy">
          <span className="feature-kicker"><Sparkles size={14} /> 本周挑战</span>
          <h2>东方树叶<br />全图鉴</h2>
          <p>{tastedOrientals}/10 已点亮 · 去找你的茶系本命</p>
          <button className="text-action" onClick={onOpenDiscover}>
            开始收集 <ArrowUpRight size={17} />
          </button>
        </div>
        <div className="feature-bottles" aria-hidden="true">
          {orientals.map((drink, index) => (
            <motion.div
              key={drink.id}
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: index % 2 ? 14 : 0, opacity: 1 }}
              transition={{ delay: index * 0.08, type: 'spring', stiffness: 180, damping: 18 }}
            >
              <DrinkVisual drink={drink} size="large" />
            </motion.div>
          ))}
        </div>
        <span className="feature-banner__index">01</span>
      </section>

      <section className="ranking-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">DRINK SIGNAL</span>
            <h2>此刻热榜</h2>
          </div>
          <div className="segmented" aria-label="榜单类型">
            <button className={mode === 'community' ? 'is-active' : ''} onClick={() => setMode('community')}>全站</button>
            <button className={mode === 'personal' ? 'is-active' : ''} onClick={() => setMode('personal')}>我的</button>
          </div>
        </div>

        <div className="filter-row" aria-label="筛选榜单">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              className={`filter-chip ${filter === item.id ? 'is-active' : ''}`}
              onClick={() => setFilter(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        {mode === 'community' ? (
          <div className="source-note">
            <Info size={14} />
            {communityLive ? '匿名实时 Call 榜 · 不包含个人饮用记录' : '社区预览榜 · 配置 Supabase 后切换为匿名实时数据'}
            <span>今日余 {callsRemaining} 票</span>
          </div>
        ) : null}

        <AnimatePresence mode="wait">
          <motion.div
            key={`${mode}-${filter}`}
            className="ranking-list"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            transition={{ duration: 0.2 }}
          >
            {mode === 'community'
              ? communityRanking.slice(0, 12).map((item, index) => (
                  <div className="rank-row" key={item.drink.id}>
                    <button className="rank-row__open" onClick={() => onSelect(item.drink)}>
                      <span className={`rank-number rank-number--${index + 1}`}>{String(index + 1).padStart(2, '0')}</span>
                      <DrinkVisual drink={item.drink} size="small" />
                      <span className="rank-row__main">
                        <small>{item.drink.brand} · {categoryLabel(item.drink.category)}</small>
                        <strong>{item.drink.name}</strong>
                        <span className="rank-row__meta">
                          {item.supporters.toLocaleString()} 人支持
                          <span className={item.trend >= 0 ? 'trend-up' : 'trend-down'}>
                            {item.trend >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                            {Math.abs(item.trend)}%
                          </span>
                        </span>
                      </span>
                    </button>
                    <button
                      className="call-button"
                      aria-label={`为${item.drink.name}打 Call`}
                      onClick={() => onCall(item.drink)}
                    >
                      <Heart size={17} />
                      <small>{item.calls > 999 ? `${(item.calls / 1000).toFixed(1)}k` : item.calls}</small>
                    </button>
                  </div>
                ))
              : personalRanking.slice(0, 12).map((item, index) => (
                  <div className="rank-row" key={item.drink.id}>
                    <button className="rank-row__open" onClick={() => onSelect(item.drink)}>
                      <span className={`rank-number rank-number--${index + 1}`}>{String(index + 1).padStart(2, '0')}</span>
                      <DrinkVisual drink={item.drink} size="small" />
                      <span className="rank-row__main">
                        <small>{item.drink.brand} · 喝过 {item.count} 次</small>
                        <strong>{item.drink.name}</strong>
                        <span className="rank-row__meta">均分 {item.averageRating.toFixed(1)} · 偏爱值 {Math.round(item.score)}</span>
                      </span>
                    </button>
                    <span className="score-badge">{item.averageRating.toFixed(1)}</span>
                  </div>
                ))}
          </motion.div>
        </AnimatePresence>

        {mode === 'personal' && personalRanking.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state__glyph">0%</span>
            <h3>你的榜单还在等第一口</h3>
            <p>记录一瓶饮料，口味排行就会自动生成。</p>
            <button className="primary-button" onClick={onOpenDiscover}>去发现饮料</button>
          </div>
        ) : null}
      </section>
    </div>
  )
}
