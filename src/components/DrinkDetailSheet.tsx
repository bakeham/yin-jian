import { useEffect } from 'react'
import { Heart, History, Plus, Sparkles, X } from 'lucide-react'
import { categoryLabel, type DisplayDrink } from '../lib/drinks'
import type { DrinkLog } from '../lib/localStore'
import { demoCommunityScore } from '../lib/ranking'
import { DrinkVisual } from './DrinkVisual'

interface DrinkDetailSheetProps {
  drink: DisplayDrink
  logs: DrinkLog[]
  callsRemaining: number
  onClose: () => void
  onRecord: () => void
  onCall: () => void
}

export function DrinkDetailSheet({ drink, logs, callsRemaining, onClose, onRecord, onCall }: DrinkDetailSheetProps) {
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])

  const drinkLogs = logs.filter((log) => log.drinkId === drink.id)
  const average = drinkLogs.length
    ? drinkLogs.reduce((sum, log) => sum + log.rating, 0) / drinkLogs.length
    : 0
  const community = demoCommunityScore(drink.id)

  return (
    <div className="sheet-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <aside className="detail-sheet" role="dialog" aria-modal="true" aria-labelledby="drink-detail-title">
        <button className="icon-button detail-sheet__close" onClick={onClose} title="关闭" aria-label="关闭饮料详情"><X size={20} /></button>
        <div className="detail-hero" style={{ '--drink-color': drink.color } as React.CSSProperties}>
          <div className="detail-hero__stamp">NO.<br />{String(community.supporters % 99).padStart(2, '0')}</div>
          <DrinkVisual drink={drink} size="large" />
        </div>

        <div className="detail-content">
          <span className="eyebrow">{drink.brand} · {categoryLabel(drink.category)}</span>
          <h2 id="drink-detail-title">{drink.name}</h2>
          <p className="detail-subtitle">{drink.series || drink.tags.slice(0, 2).join(' · ')} · 默认 {drink.defaultVolumeMl}ml</p>

          <div className="tag-row">
            {drink.tags.slice(0, 4).map((tag) => <span key={tag}>{tag}</span>)}
          </div>

          <div className="detail-metrics">
            <div><small>社区支持</small><strong>{community.supporters.toLocaleString()}</strong><span>台匿名设备</span></div>
            <div><small>我喝过</small><strong>{drinkLogs.length}</strong><span>次记录</span></div>
            <div><small>我的均分</small><strong>{average ? average.toFixed(1) : '--'}</strong><span>满分 5.0</span></div>
          </div>

          <section className="nutrition-panel">
            <div className="section-heading section-heading--compact"><h3>一瓶大概有多少</h3><Sparkles size={17} /></div>
            <div className="nutrition-grid">
              <span><small>咖啡因</small><strong>{drink.caffeineMgPer100ml == null ? '--' : `≈${Math.round(drink.caffeineMgPer100ml * drink.defaultVolumeMl / 100)}mg`}</strong></span>
              <span><small>糖</small><strong>{drink.sugarGPer100ml == null ? '--' : `≈${Math.round(drink.sugarGPer100ml * drink.defaultVolumeMl / 10) / 10}g`}</strong></span>
              <span><small>热量</small><strong>{drink.caloriesKcalPer100ml == null ? '--' : `≈${Math.round(drink.caloriesKcalPer100ml * drink.defaultVolumeMl / 100)}kcal`}</strong></span>
            </div>
            <p>营养与咖啡因是目录估算，产品换版时请以当前包装标示为准。</p>
          </section>

          {drinkLogs.length ? (
            <section className="recent-taste">
              <div className="section-heading section-heading--compact"><h3>最近一口</h3><History size={17} /></div>
              <blockquote>“{drinkLogs[0].note || `喝了 ${drinkLogs[0].volumeMl}ml，给出 ${drinkLogs[0].rating}.0 分`}”</blockquote>
              <small>{new Date(drinkLogs[0].createdAt).toLocaleDateString('zh-CN')}</small>
            </section>
          ) : null}
        </div>

        <div className="sheet-actions">
          <button className="call-action" onClick={onCall} disabled={callsRemaining <= 0}>
            <Heart size={19} /> 打 Call <small>{callsRemaining} 票</small>
          </button>
          <button className="primary-button" onClick={onRecord}><Plus size={19} /> 记一瓶 / 杯</button>
        </div>
      </aside>
    </div>
  )
}
