import type { CatalogSnapshot } from '../types/catalog'

export async function loadCatalog(signal?: AbortSignal): Promise<CatalogSnapshot> {
  const base = import.meta.env.BASE_URL || './'
  const response = await fetch(`${base}data/catalog.json?v=${Date.now()}`, {
    cache: 'no-store',
    signal,
  })

  if (!response.ok) {
    throw new Error(`商品数据加载失败（HTTP ${response.status}）`)
  }

  const contentType = response.headers.get('content-type') ?? ''
  if (!contentType.includes('application/json')) {
    throw new Error('商品数据缺失或格式不正确，请刷新页面或稍后重试。')
  }

  let data: CatalogSnapshot
  try {
    data = (await response.json()) as CatalogSnapshot
  } catch {
    throw new Error('商品数据缺失或格式不正确，请刷新页面或稍后重试。')
  }

  if (!data || !Array.isArray(data.channels)) {
    throw new Error('商品数据缺失或格式不正确，请刷新页面或稍后重试。')
  }
  return data
}
