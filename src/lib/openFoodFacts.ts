export interface ExternalDrinkCandidate {
  barcode: string
  brand: string
  name: string
  quantity: string
  volumeMl: number | null
  imageUrl: string | null
  caffeineMgPer100ml: number | null
  sugarGPer100ml: number | null
  caloriesKcalPer100ml: number | null
}

interface OpenFoodFactsResponse {
  status?: number
  product?: {
    code?: string
    product_name_zh?: string
    product_name?: string
    generic_name_zh?: string
    brands?: string
    quantity?: string
    image_front_small_url?: string
    nutriments?: Record<string, number | string | undefined>
  }
}

function numberOrNull(value: number | string | undefined): number | null {
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null
}

function parseVolume(quantity: string): number | null {
  const match = quantity.match(/([\d.]+)\s*(ml|mL|毫升|L|升)/)
  if (!match) return null
  const amount = Number(match[1])
  return match[2].toLowerCase() === 'l' || match[2] === '升' ? amount * 1000 : amount
}

export async function fetchOpenFoodFacts(barcode: string): Promise<ExternalDrinkCandidate | null> {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 8000)
  try {
    const fields = [
      'code', 'product_name_zh', 'product_name', 'generic_name_zh', 'brands', 'quantity',
      'image_front_small_url', 'nutriments',
    ].join(',')
    const response = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(barcode)}.json?fields=${fields}`,
      { signal: controller.signal, headers: { Accept: 'application/json' } },
    )
    if (!response.ok) throw new Error(`Open Food Facts ${response.status}`)
    const data = await response.json() as OpenFoodFactsResponse
    const product = data.product
    const name = product?.product_name_zh || product?.product_name || product?.generic_name_zh
    if (data.status !== 1 || !product || !name) return null
    const nutriments = product.nutriments ?? {}
    const quantity = product.quantity ?? ''
    return {
      barcode,
      brand: product.brands?.split(',')[0]?.trim() || '待补充品牌',
      name: name.trim(),
      quantity,
      volumeMl: parseVolume(quantity),
      imageUrl: product.image_front_small_url ?? null,
      caffeineMgPer100ml: numberOrNull(nutriments['caffeine_100g']),
      sugarGPer100ml: numberOrNull(nutriments['sugars_100g']),
      caloriesKcalPer100ml: numberOrNull(nutriments['energy-kcal_100g']),
    }
  } finally {
    window.clearTimeout(timeout)
  }
}
