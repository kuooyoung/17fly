export type ChannelId = 'prodclub' | 'haoyue'
export type ProductGroup = 'ai' | 'verify' | 'comms' | 'other'

export interface ProductItem {
  id: string
  channel: ChannelId
  group: ProductGroup
  name: string
  description?: string
  priceCents: number
  originalPriceCents?: number
  currency: 'CNY'
  inStock: boolean
  stockLabel: string
  imageUrl?: string
  monogram: string
  tags: string[]
  purchaseUrl: string
  isPromo?: boolean
}

export interface ChannelSnapshot {
  id: ChannelId
  label: string
  description: string
  purchaseUrl: string
  fetchedAt: string | null
  stale?: boolean
  error?: string
  products: ProductItem[]
}

export interface CatalogSnapshot {
  schemaVersion: number
  generatedAt: string
  channels: ChannelSnapshot[]
}
