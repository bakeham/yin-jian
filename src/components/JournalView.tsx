import { useMemo } from 'react'
import { CalendarDays, CupSoda, Repeat2, Star, Trash2 } from 'lucide-react'
import type { DisplayDrink } from '../lib/drinks'
import type { DrinkLog } from '../lib/localStore'
import { DrinkVisual } from './DrinkVisual'

interface JournalViewProps {
  logs: DrinkLog[]
  drinks: DisplayDrink[]
  onRepeat: (drink: DisplayDrink) => void
  onDelete: (id: string) => void
  onDiscover: () => void
}

const DAY_FORMATTER = new Intl.DateTimeFormat('zh-CN', { weekday: 'short' })
const DATE_FORMATTER = new Intl.DateTimeFormat('zh-CN', { month: 'short', day: 'numeric' })

export function JournalView({ logs, drinks, onRepeat, onDelete, onDiscover }: JournalViewProps) {
  const week = useMemo(() => {
    return Array.from({ length: 7 }, (_, offset) => {
      const date = new Date()
      date.setHours(0, 0, 0, 0)
      date.setDate(date.getDate() - (6 - offset))
      const key = date.toISOString().slice(0, 10)
      const daily = logs.filter((log) => log.createdAt.slice(0, 10) === key)
      return { date, key, count: daily.length, volume: daily.reduce((sum, log) => sum + log.volumeMl, 0) }
    })
  }, [logs])
  const maxVolume = Math.max(500, ...week.map((day) => day.volume))
  const totalVolume = logs.reduce((sum, log) => sum + log.volumeMl, 0)
  const uniqueDrinks = new Set(logs.map((log) => log.drinkId)).size

  return (
    <div className="page journal-page">
      <header className="page-header">
        <div><span className="eyebrow">MY DRINK LOG</span><h1>饮用记录</h1></div>
        <div className="month-badge"><CalendarDays size={16} /> {new Date().getMonth() + 1} 月</div>
      </header>

      <section className="journal-summary">
        <div><small>累计记录</small><strong>{logs.length}<em>次</em></strong></div>
        <div><small>喝过种类</small><strong>{uniqueDrinks}<em>款</em></strong></div>
        <div><small>估算容量</small><strong>{totalVolume >= 1000 ? (totalVolume / 1000).toFixed(1) : totalVolume}<em>{totalVolume >= 1000 ? 'L' : 'ml'}</em></strong></div>
      </section>

      <section className="week-chart">
        <div className="section-heading section-heading--compact"><h2>最近 7 天</h2><span>{week.reduce((sum, day) => sum + day.count, 0)} 次</span></div>
        <div className="week-chart__bars">
          {week.map((day) => (
            <div key={day.key} className={day.key === new Date().toISOString().slice(0, 10) ? 'is-today' : ''}>
              <span className="bar-value">{day.volume ? `${day.volume}ml` : ''}</span>
              <span className="bar-track"><span style={{ height: `${Math.max(day.volume ? 8 : 2, day.volume / maxVolume * 100)}%` }} /></span>
              <small>{DAY_FORMATTER.format(day.date)}</small>
            </div>
          ))}
        </div>
      </section>

      <section className="timeline-section">
        <div className="section-heading"><div><span className="eyebrow">TIMELINE</span><h2>每一口都有迹可循</h2></div></div>
        {logs.length ? (
          <div className="timeline">
            {logs.map((log) => {
              const drink = drinks.find((item) => item.id === log.drinkId)
              if (!drink) return null
              return (
                <article className="timeline-item" key={log.id}>
                  <div className="timeline-item__date"><strong>{new Date(log.createdAt).getDate()}</strong><small>{DATE_FORMATTER.format(new Date(log.createdAt)).split(' ')[0]}</small></div>
                  <DrinkVisual drink={drink} size="small" />
                  <div className="timeline-item__content">
                    <small>{log.brand} · {log.volumeMl}ml</small>
                    <h3>{log.drinkName}</h3>
                    <p>{log.note || `${log.temperature === 'cold' ? '冰镇' : log.temperature === 'ice' ? '加冰' : log.temperature === 'hot' ? '热饮' : '常温'}饮用`}</p>
                    <span className="timeline-rating"><Star size={14} fill="currentColor" /> {log.rating.toFixed(1)}</span>
                  </div>
                  <div className="timeline-item__actions">
                    <button onClick={() => onRepeat(drink)} title="再记一次" aria-label={`再记录一次${drink.name}`}><Repeat2 size={17} /></button>
                    <button onClick={() => onDelete(log.id)} title="删除记录" aria-label={`删除${drink.name}记录`}><Trash2 size={17} /></button>
                  </div>
                </article>
              )
            })}
          </div>
        ) : (
          <div className="empty-state">
            <CupSoda size={37} />
            <h3>第一口还没有写进来</h3>
            <p>从饮料库选择一款，或扫码快速添加。</p>
            <button className="primary-button" onClick={onDiscover}>去找一款</button>
          </div>
        )}
      </section>
    </div>
  )
}
