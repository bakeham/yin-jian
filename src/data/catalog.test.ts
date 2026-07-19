import { describe, expect, it } from 'vitest'
import {
  CATALOG_VERSION,
  DRINKS,
  getCatalogStats,
  getDrinkById,
  searchDrinks,
} from './catalog'

describe('drink catalog', () => {
  it('contains hundreds of formula-level products with stable unique ids', () => {
    expect(DRINKS.length).toBeGreaterThanOrEqual(320)
    expect(CATALOG_VERSION).toMatch(/^\d{4}\.\d{2}\.\d+$/)

    const ids = DRINKS.map((drink) => drink.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) {
      expect(id).toMatch(/^[a-z0-9]+(?:[.-][a-z0-9]+)*$/)
      expect(id.length).toBeLessThanOrEqual(128)
      expect(getDrinkById(id)?.id).toBe(id)
    }
  })

  it('keeps packaging and barcodes on sku records', () => {
    const skuIds = DRINKS.flatMap((drink) => drink.skus.map((sku) => sku.id))
    expect(new Set(skuIds).size).toBe(skuIds.length)

    const gtins: string[] = []
    for (const drink of DRINKS) {
      expect(drink.skus.length).toBeGreaterThan(0)
      for (const sku of drink.skus) {
        expect(sku.productId).toBe(drink.id)
        expect(sku.id).toMatch(/^[a-z0-9]+(?:[.-][a-z0-9]+)*$/)
        expect(sku.gtins).toEqual([])
        gtins.push(...sku.gtins)
      }
    }
    expect(new Set(gtins).size).toBe(gtins.length)
  })

  it('covers Oriental Leaf and the broader Nongfu Spring portfolio', () => {
    const orientalLeaf = DRINKS.filter((drink) => drink.brand === '东方树叶')
    const nongfuPortfolio = DRINKS.filter(
      (drink) => drink.manufacturer === '农夫山泉股份有限公司',
    )

    expect(orientalLeaf).toHaveLength(10)
    expect(orientalLeaf.map((drink) => drink.name)).toEqual(
      expect.arrayContaining(['茉莉花茶', '青柑普洱', '陈皮白茶', '龙井新茶', '菊花普洱']),
    )
    expect(nongfuPortfolio.length).toBeGreaterThanOrEqual(65)
    expect(nongfuPortfolio.length).toBeLessThanOrEqual(75)
  })

  it('searches names, brands, series, and aliases', () => {
    expect(searchDrinks('东方树叶').length).toBeGreaterThanOrEqual(10)
    expect(searchDrinks('小青柑').some((drink) => drink.name === '青柑普洱')).toBe(true)
    expect(searchDrinks('茶派').some((drink) => drink.brand === '茶π')).toBe(true)
    expect(searchDrinks('Nescafe').some((drink) => drink.brand === '雀巢咖啡')).toBe(true)
    expect(searchDrinks('冷泡茶').some((drink) => drink.brand === '小茗同学')).toBe(true)
    expect(searchDrinks('农夫', 20)).toHaveLength(20)
    expect(searchDrinks('', 7)).toHaveLength(7)
    expect(searchDrinks('不存在的饮料')).toEqual([])
  })

  it('marks unknown and estimated nutrition values explicitly', () => {
    for (const drink of DRINKS) {
      const values = [
        drink.caffeineMgPer100ml,
        drink.sugarGPer100ml,
        drink.caloriesKcalPer100ml,
      ]
      for (const value of values) {
        expect(value === null || (Number.isFinite(value) && value >= 0)).toBe(true)
      }
      if (drink.caffeineMgPer100ml === null) expect(drink.caffeineEstimated).toBe(false)
      if (drink.sugarGPer100ml === null) expect(drink.sugarEstimated).toBe(false)
      if (drink.caloriesKcalPer100ml === null) expect(drink.caloriesEstimated).toBe(false)
    }
  })

  it('reports internally consistent catalog stats', () => {
    const stats = getCatalogStats()
    expect(stats.version).toBe(CATALOG_VERSION)
    expect(stats.totalProducts).toBe(DRINKS.length)
    expect(stats.totalSkus).toBe(DRINKS.reduce((sum, drink) => sum + drink.skus.length, 0))
    expect(stats.brandCount).toBe(Object.keys(stats.brandCounts).length)
    expect(Object.values(stats.categoryCounts).reduce((sum, count) => sum + count, 0)).toBe(
      DRINKS.length,
    )
    expect(stats.categoryCounts.tea).toBeGreaterThan(50)
    expect(stats.categoryCounts.coffee).toBeGreaterThan(20)
    expect(stats.categoryCounts['local-soda']).toBeGreaterThan(20)
  })
})
