import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  CHANNELS,
  HAOYUE_API,
  PRODCLUB_API,
  PRODCLUB_PROMO_API,
  buildPromoMap,
  normalizeHaoyue,
  normalizeProdclub,
} from './lib/normalize.mjs'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const outputPath = path.join(rootDir, 'public', 'data', 'catalog.json')

const BROWSER_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'User-Agent': BROWSER_UA,
    },
    redirect: 'follow',
    signal: AbortSignal.timeout(20_000),
  })
  const body = await response.text()

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} ${response.statusText}`)
  }
  try {
    return JSON.parse(body)
  } catch {
    throw new Error('上游返回非 JSON 内容，可能触发了风控')
  }
}

async function readPreviousSnapshot() {
  try {
    const raw = await fs.readFile(outputPath, 'utf8')
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function previousChannel(previous, id) {
  return previous?.channels?.find((channel) => channel?.id === id)
}

function fallbackChannel(id, error, previous) {
  const previousData = previousChannel(previous, id)
  if (previousData?.products?.length) {
    console.warn(
      `[${id}] 抓取失败，复用 ${previousData.fetchedAt ?? '上次'} 的旧快照：${error.message}`,
    )
    return {
      ...previousData,
      stale: true,
      error: undefined,
    }
  }

  console.error(`[${id}] 抓取失败且没有可复用快照：${error.message}`)
  return {
    ...CHANNELS[id],
    fetchedAt: null,
    stale: true,
    error: `暂时无法获取商品：${error.message}`,
    products: [],
  }
}

async function main() {
  const previous = await readPreviousSnapshot()
  const fetchedAt = new Date().toISOString()

  const [prodclubResult, promoResult, haoyueResult] = await Promise.allSettled([
    fetchJson(PRODCLUB_API),
    fetchJson(PRODCLUB_PROMO_API),
    fetchJson(HAOYUE_API),
  ])

  let promoMap = new Map()
  if (promoResult.status === 'fulfilled') {
    promoMap = buildPromoMap(promoResult.value)
  } else {
    console.warn(`[prodclub] 优惠码接口失败，将展示标准价：${promoResult.reason?.message}`)
  }

  let prodclubChannel
  if (prodclubResult.status === 'fulfilled') {
    try {
      const products = normalizeProdclub(prodclubResult.value, promoMap)
      prodclubChannel = {
        ...CHANNELS.prodclub,
        fetchedAt,
        stale: false,
        products,
      }
      console.log(`[prodclub] ${products.length} 件在售商品`)
    } catch (error) {
      prodclubChannel = fallbackChannel('prodclub', error, previous)
    }
  } else {
    prodclubChannel = fallbackChannel(
      'prodclub',
      prodclubResult.reason ?? new Error('未知错误'),
      previous,
    )
  }

  let haoyueChannel
  if (haoyueResult.status === 'fulfilled') {
    try {
      const products = normalizeHaoyue(haoyueResult.value)
      haoyueChannel = {
        ...CHANNELS.haoyue,
        fetchedAt,
        stale: false,
        products,
      }
      console.log(`[haoyue] ${products.length} 件在售商品`)
    } catch (error) {
      haoyueChannel = fallbackChannel('haoyue', error, previous)
    }
  } else {
    haoyueChannel = fallbackChannel(
      'haoyue',
      haoyueResult.reason ?? new Error('未知错误'),
      previous,
    )
  }

  const snapshot = {
    schemaVersion: 1,
    generatedAt: fetchedAt,
    channels: [prodclubChannel, haoyueChannel],
  }

  await fs.mkdir(path.dirname(outputPath), { recursive: true })
  await fs.writeFile(outputPath, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8')
  console.log(`已写入 ${path.relative(rootDir, outputPath)}`)
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
