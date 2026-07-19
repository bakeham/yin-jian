export type DrinkCategory =
  | 'tea'
  | 'water'
  | 'soda'
  | 'juice'
  | 'dairy'
  | 'plant-protein'
  | 'sports-energy'
  | 'coffee'
  | 'local-soda'
  | 'other'

export type PackageType = 'bottle' | 'can' | 'carton' | 'cup'

/** A purchasable package. Barcodes belong here, never to the ranked product. */
export interface Sku {
  id: string
  productId: string
  label: string
  volumeMl: number | null
  weightG: number | null
  packageType: PackageType
  gtins: string[]
}

/** A formula/flavour-level product: this is the stable unit used by rankings and logs. */
export interface Product {
  id: string
  brand: string
  name: string
  series: string
  category: DrinkCategory
  aliases: string[]
  tags: string[]
  manufacturer?: string
  origin?: string
  description?: string
  caffeineMgPer100ml: number | null
  caffeineEstimated: boolean
  sugarGPer100ml: number | null
  sugarEstimated: boolean
  caloriesKcalPer100ml: number | null
  caloriesEstimated: boolean
  color: string
  packageType: PackageType
  defaultVolumeMl: number
  skus: Sku[]
}

/** Kept as the app-facing name while Product documents the ranking boundary. */
export type Drink = Product

export interface CatalogStats {
  version: string
  totalProducts: number
  totalSkus: number
  brandCount: number
  categoryCounts: Record<DrinkCategory, number>
  brandCounts: Record<string, number>
}
