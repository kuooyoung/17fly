export const PRODCLUB_API = 'https://prodclub.ai/api/v1/offers?in_stock=false&limit=20'
export const PRODCLUB_PROMO_API = 'https://prodclub.ai/api/v1/promo-codes/ND2RR7'
export const HAOYUE_API = 'https://haoyue.ai/api/catalog'

export const HAOYUE_ORIGIN = 'https://haoyue.ai'

export const CHANNELS = {
  prodclub: {
    id: 'prodclub',
    label: 'ProdClub',
    description: 'ChatGPT Plus / Pro 原号直充与 Codex 接码，支付宝下单，自动开通。',
    purchaseUrl: 'https://prodclub.ai/r/ND2RR7',
  },
  haoyue: {
    id: 'haoyue',
    label: 'Haoyue',
    description: 'GPT、Claude、Gemini、Telegram 等订阅与验证服务，自动或人工交付。',
    purchaseUrl: 'https://haoyue.ai/register?ref=HA0YUE',
  },
}

const DELIVERY_LABELS = {
  own_account: '原号直充',
  sms_code: '接码交付',
  auto: '自动发货',
  manual: '人工交付',
}

const DURATION_LABELS = {
  month: '个月',
  day: '天',
  year: '年',
  week: '周',
}

function asMinor(value) {
  const number = Number(value)
  return Number.isFinite(number) && number >= 0 ? Math.round(number) : null
}

function firstLine(text, maxLength = 120) {
  if (typeof text !== 'string') return undefined
  const line = text
    .split(/\r?\n/)
    .map((part) => part.trim())
    .find(Boolean)
  return line ? line.slice(0, maxLength) : undefined
}

export function monogramFor(name) {
  const trimmed = name.trim()
  if (/^[\u4e00-\u9fa5]/.test(trimmed)) {
    const chinese = trimmed.replace(/[^\u4e00-\u9fa5]/g, '')
    if (chinese) return chinese.slice(0, 2)
  }
  const latin = trimmed.match(/[A-Za-z]{2,}/)?.[0]
  if (latin) return latin.slice(0, 3).toUpperCase()
  const chinese = trimmed.replace(/[^\u4e00-\u9fa5]/g, '')
  return chinese.slice(0, 2) || 'AI'
}

export function buildPromoMap(promoPayload) {
  const map = new Map()
  const offers = promoPayload?.data?.offers
  if (!Array.isArray(offers)) return map

  for (const offer of offers) {
    const offerId = offer?.offer_id
    const price = asMinor(offer?.promo_price_minor)
    if (!offerId || price === null) continue
    if (!map.has(offerId) || price < map.get(offerId)) {
      map.set(offerId, price)
    }
  }
  return map
}

export function pickPromoPrice(offer, promoMap) {
  if (!Array.isArray(offer?.payment_options)) return null
  let best = null
  for (const option of offer.payment_options) {
    const price = promoMap.get(option?.offer_id)
    if (price !== undefined && (best === null || price < best)) {
      best = price
    }
  }
  return best
}

function prodclubName(offer) {
  const productName = offer?.product?.name?.trim() ?? ''
  const planName = offer?.plan?.name?.trim() ?? ''
  if (!productName) return planName
  if (!planName) return productName
  if (planName.toLowerCase().includes(productName.toLowerCase())) return planName
  return `${productName} ${planName}`
}

function prodclubMonogram(offer) {
  if (offer?.product?.name === 'ChatGPT') return 'GPT'
  if (offer?.product?.name === '接码') return 'SMS'
  return monogramFor(prodclubName(offer))
}

function prodclubDuration(plan) {
  const value = Number(plan?.duration_value)
  if (!Number.isFinite(value) || value <= 0) return undefined
  const unit = DURATION_LABELS[plan?.duration_unit] ?? plan?.duration_unit
  return unit ? `${value} ${unit}` : `${value}`
}

export function normalizeProdclub(payload, promoMap = new Map()) {
  const items = payload?.data?.items
  if (!Array.isArray(items)) {
    throw new Error('ProdClub 响应缺少 data.items')
  }

  return items
    .filter(
      (offer) =>
        offer?.status === 'active' &&
        offer?.orderable !== false &&
        offer?.admin_only !== true,
    )
    .map((offer) => {
      const standardPrice = asMinor(offer.price_minor) ?? asMinor(offer.list_price_minor) ?? 0
      const promoPrice = pickPromoPrice(offer, promoMap)
      const hasPromo = promoPrice !== null && promoPrice < standardPrice
      const priceCents = hasPromo ? promoPrice : standardPrice
      const listPrice = asMinor(offer.list_price_minor)
      const originalPriceCents =
        hasPromo && standardPrice > priceCents
          ? standardPrice
          : listPrice !== null && listPrice > priceCents
            ? listPrice
            : undefined

      const plan = offer.plan ?? {}
      const tags = [
        plan.region,
        prodclubDuration(plan),
        DELIVERY_LABELS[offer.delivery_method],
      ].filter(Boolean)

      return {
        id: `prodclub:${offer.id}`,
        channel: 'prodclub',
        group: offer.delivery_method === 'sms_code' ? 'verify' : 'ai',
        name: prodclubName(offer),
        description: firstLine(offer.buyer_requirements),
        priceCents,
        originalPriceCents,
        currency: 'CNY',
        inStock: true,
        stockLabel: '现货',
        imageUrl: undefined,
        monogram: prodclubMonogram(offer),
        tags: [...new Set(tags)],
        purchaseUrl: CHANNELS.prodclub.purchaseUrl,
        isPromo: hasPromo,
      }
    })
}

function haoyueImage(product) {
  const raw = product?.cover || product?.images?.[0]
  if (!raw || typeof raw !== 'string') return undefined
  try {
    return new URL(raw, HAOYUE_ORIGIN).toString()
  } catch {
    return undefined
  }
}

function haoyueTags(product) {
  const tags = [product?.category, DELIVERY_LABELS[product?.delivery_mode]]
  const skus = Array.isArray(product?.skus) ? product.skus : []
  if (skus.length === 1) {
    const skuName = skus[0]?.name?.trim()
    const looksLikeInternalKey = /^[a-z0-9_-]+$/i.test(skuName ?? '')
    if (skuName && skuName !== '默认规格' && !looksLikeInternalKey) tags.push(skuName)
  } else if (skus.length > 1) {
    tags.push('多规格')
  }
  return [...new Set(tags.filter(Boolean))]
}

function haoyueStockLabel(product) {
  const stock = Number(product?.stock)
  if (Number.isFinite(stock) && stock > 0) return `剩余 ${stock} 件`
  if (stock === -1) return '库存充足'
  return '有货'
}

function haoyueGroup(product) {
  const category = product?.category ?? ''
  const name = product?.name ?? ''
  if (name.includes('接码') || category === 'Claude相关') return 'verify'
  if (category === 'Telegram') return 'comms'
  if (category.includes('教程')) return 'other'
  if (category.includes('GPT') || category.includes('Gemini')) return 'ai'
  return 'other'
}

export function normalizeHaoyue(payload) {
  if (!Array.isArray(payload)) {
    throw new Error('Haoyue 响应不是商品数组')
  }

  return payload
    .filter((product) => {
      const category = product?.category ?? ''
      const name = product?.name ?? ''
      if (category === '测试商品' || name.includes('测试商品')) return false
      if (product?.in_stock === false) return false
      if (typeof product?.stock === 'number' && product.stock === 0) return false
      return true
    })
    .map((product) => {
      const priceCents = asMinor(product.price) ?? 0
      const original = asMinor(product.original_price)
      const name = product.name?.trim() || '未命名商品'
      const category = product.category?.trim()
      const delivery = DELIVERY_LABELS[product.delivery_mode]
      const fallbackDescription =
        category && delivery ? `${category} · ${delivery}` : (category ?? delivery)

      return {
        id: `haoyue:${product.id}`,
        channel: 'haoyue',
        group: haoyueGroup(product),
        name,
        description: firstLine(product.description) ?? fallbackDescription,
        priceCents,
        originalPriceCents:
          original !== null && original > priceCents ? original : undefined,
        currency: 'CNY',
        inStock: true,
        stockLabel: haoyueStockLabel(product),
        imageUrl: haoyueImage(product),
        monogram: monogramFor(name),
        tags: haoyueTags(product),
        purchaseUrl: CHANNELS.haoyue.purchaseUrl,
        isPromo: false,
      }
    })
}
