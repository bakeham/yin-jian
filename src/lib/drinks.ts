import type { Drink, DrinkCategory } from '../types'
import type { LocalDrink } from './localStore'

export type DisplayDrink = Drink | LocalDrink

export const CATEGORY_LABELS: Record<DrinkCategory | string, string> = {
  tea: '茶饮',
  water: '饮用水',
  soda: '汽水',
  juice: '果汁',
  dairy: '乳饮',
  'plant-protein': '植物蛋白',
  'sports-energy': '运动能量',
  coffee: '咖啡',
  'local-soda': '地方汽水',
  other: '其他',
}

export const CATEGORY_COLORS: Record<string, string> = {
  tea: '#a8c84a',
  water: '#5aa6dc',
  soda: '#ff6f61',
  juice: '#ffad3d',
  dairy: '#d8d4f2',
  'plant-protein': '#c99e73',
  'sports-energy': '#e9ff54',
  coffee: '#7f6254',
  'local-soda': '#f183a5',
  other: '#a5a7a1',
}

export function categoryLabel(category: string): string {
  return CATEGORY_LABELS[category] ?? '其他'
}

export function caffeineFor(drink: DisplayDrink, volumeMl: number): number | null {
  if (drink.caffeineMgPer100ml == null) return null
  return Math.round((drink.caffeineMgPer100ml * volumeMl) / 100)
}

export function sugarFor(drink: DisplayDrink, volumeMl: number): number | null {
  if (drink.sugarGPer100ml == null) return null
  return Math.round((drink.sugarGPer100ml * volumeMl) / 100 * 10) / 10
}

export function findByBarcode(drinks: DisplayDrink[], barcode: string): DisplayDrink | undefined {
  const normalized = barcode.trim()
  return drinks.find((drink) => {
    if ('skus' in drink) return drink.skus.some((sku) => sku.gtins.includes(normalized))
    return drink.gtins.includes(normalized)
  })
}

export function matchesDrink(drink: DisplayDrink, query: string): boolean {
  const normalized = query.trim().toLocaleLowerCase('zh-CN')
  if (!normalized) return true
  return [drink.brand, drink.name, drink.series, ...drink.aliases, ...drink.tags]
    .filter(Boolean)
    .some((value) => value.toLocaleLowerCase('zh-CN').includes(normalized))
}
