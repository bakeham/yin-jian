import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { ChevronRight, Plus, ScanLine, Search, X } from 'lucide-react'
import { searchDrinks } from '../data/catalog'
import { categoryLabel, matchesDrink, type DisplayDrink } from '../lib/drinks'
import { DrinkVisual } from './DrinkVisual'

interface DiscoverViewProps {
  drinks: DisplayDrink[]
  customDrinks: DisplayDrink[]
  onSelect: (drink: DisplayDrink) => void
  onScan: () => void
  onManualAdd: () => void
}

const CATEGORIES = [
  { id: 'all', label: '全部' },
  { id: 'tea', label: '茶饮' },
  { id: 'soda', label: '汽水' },
  { id: 'coffee', label: '咖啡' },
  { id: 'sports-energy', label: '能量' },
  { id: 'juice', label: '果汁' },
  { id: 'dairy', label: '乳饮' },
] as const

export function DiscoverView({ drinks, customDrinks, onSelect, onScan, onManualAdd }: DiscoverViewProps) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [visibleCount, setVisibleCount] = useState(48)

  const results = useMemo(() => {
    const catalogMatches = query ? searchDrinks(query) : drinks.filter((drink) => !('isCustom' in drink))
    const localMatches = customDrinks.filter((drink) => matchesDrink(drink, query))
    const combined = [...localMatches, ...catalogMatches]
    return combined.filter((drink, index, all) => {
      const unique = all.findIndex((candidate) => candidate.id === drink.id) === index
      return unique && (category === 'all' || drink.category === category)
    })
  }, [category, customDrinks, drinks, query])

  const nongfu = drinks.filter((drink) =>
    ['东方树叶', '农夫山泉', '茶π', '尖叫', '炭仌', '农夫果园'].includes(drink.brand) ||
    drink.tags.some((tag) => tag.includes('农夫')),
  )

  return (
    <div className="page discover-page">
      <header className="page-header discover-header">
        <div>
          <span className="eyebrow">{drinks.length}+ 种风味</span>
          <h1>发现</h1>
        </div>
        <button className="icon-button" onClick={onManualAdd} title="手动添加饮料" aria-label="手动添加饮料">
          <Plus size={22} />
        </button>
      </header>

      <div className="search-bar">
        <Search size={20} />
        <input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setVisibleCount(48)
          }}
          placeholder="搜品牌、口味、别名"
          aria-label="搜索饮料"
        />
        {query ? (
          <button onClick={() => setQuery('')} title="清空搜索" aria-label="清空搜索"><X size={18} /></button>
        ) : (
          <button onClick={onScan} title="扫码查饮料" aria-label="扫码查饮料"><ScanLine size={19} /></button>
        )}
      </div>

      {!query && category === 'all' ? (
        <section className="collection-strip">
          <div className="collection-strip__heading">
            <div>
              <span className="eyebrow">BRAND UNIVERSE</span>
              <h2>农夫宇宙</h2>
            </div>
            <span>{nongfu.length} 款</span>
          </div>
          <div className="collection-rail">
            {nongfu.slice(0, 10).map((drink, index) => (
              <motion.button
                key={drink.id}
                className="collection-item"
                onClick={() => onSelect(drink)}
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.035 }}
              >
                <DrinkVisual drink={drink} size="medium" />
                <small>{drink.brand}</small>
                <strong>{drink.name}</strong>
              </motion.button>
            ))}
          </div>
        </section>
      ) : null}

      <section className="catalog-section">
        <div className="filter-row filter-row--scroll" aria-label="筛选饮料品类">
          {CATEGORIES.map((item) => (
            <button
              key={item.id}
              className={`filter-chip ${category === item.id ? 'is-active' : ''}`}
              onClick={() => {
                setCategory(item.id)
                setVisibleCount(48)
              }}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="catalog-heading">
          <h2>{query ? `“${query}” 的结果` : category === 'all' ? '全部饮料' : categoryLabel(category)}</h2>
          <span>{results.length} 款</span>
        </div>

        {results.length ? (
          <div className="drink-grid">
            {results.slice(0, visibleCount).map((drink) => (
              <button className="drink-tile" key={drink.id} onClick={() => onSelect(drink)}>
                <div className="drink-tile__visual"><DrinkVisual drink={drink} size="medium" /></div>
                <span className="drink-tile__content">
                  <small>{drink.brand}</small>
                  <strong>{drink.name}</strong>
                  <em>{categoryLabel(drink.category)} · {drink.defaultVolumeMl}ml</em>
                </span>
                <ChevronRight size={17} />
              </button>
            ))}
          </div>
        ) : (
          <div className="empty-state empty-state--compact">
            <span className="empty-state__glyph">?</span>
            <h3>还没收录这款</h3>
            <p>可以手动建档，或扫包装条码继续找。</p>
            <div className="button-pair">
              <button className="secondary-button" onClick={onScan}><ScanLine size={17} /> 扫条码</button>
              <button className="primary-button" onClick={onManualAdd}><Plus size={17} /> 手动添加</button>
            </div>
          </div>
        )}

        {visibleCount < results.length ? (
          <button className="load-more" onClick={() => setVisibleCount((count) => count + 48)}>
            再看 48 款 <ChevronRight size={17} />
          </button>
        ) : null}
      </section>
    </div>
  )
}
