import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildPromoMap,
  monogramFor,
  normalizeHaoyue,
  normalizeProdclub,
  pickPromoPrice,
} from '../scripts/lib/normalize.mjs'

const baseOffer = {
  id: 'off_1',
  status: 'active',
  orderable: true,
  admin_only: false,
  product: { name: 'ChatGPT' },
  plan: {
    name: 'Plus',
    duration_value: 1,
    duration_unit: 'month',
    region: '菲律宾',
  },
  price_minor: 16800,
  list_price_minor: 16800,
  delivery_method: 'own_account',
  payment_options: [{ offer_id: 'pay_alipay' }],
  buyer_requirements: '第一行说明\n第二行说明',
}

test('buildPromoMap keeps the lowest price per payment offer', () => {
  const map = buildPromoMap({
    data: {
      offers: [
        { offer_id: 'pay_alipay', promo_price_minor: 12800 },
        { offer_id: 'pay_alipay', promo_price_minor: 12000 },
        { offer_id: 'pay_usdt', promo_price_minor: 12900 },
        { offer_id: null, promo_price_minor: 100 },
        { offer_id: 'pay_bad', promo_price_minor: -1 },
      ],
    },
  })

  assert.equal(map.get('pay_alipay'), 12000)
  assert.equal(map.get('pay_usdt'), 12900)
  assert.equal(map.has('pay_bad'), false)
})

test('pickPromoPrice returns the cheapest matching payment option', () => {
  const map = new Map([
    ['pay_alipay', 12800],
    ['pay_usdt', 12600],
  ])

  assert.equal(
    pickPromoPrice(
      {
        payment_options: [{ offer_id: 'pay_alipay' }, { offer_id: 'pay_usdt' }],
      },
      map,
    ),
    12600,
  )
  assert.equal(pickPromoPrice({ payment_options: [] }, map), null)
  assert.equal(pickPromoPrice({}, map), null)
})

test('normalizeProdclub uses promo price and keeps the standard price as original', () => {
  const promoMap = buildPromoMap({
    data: { offers: [{ offer_id: 'pay_alipay', promo_price_minor: 12800 }] },
  })

  const [product] = normalizeProdclub({ data: { items: [baseOffer] } }, promoMap)

  assert.equal(product.name, 'ChatGPT Plus')
  assert.equal(product.group, 'ai')
  assert.equal(product.priceCents, 12800)
  assert.equal(product.originalPriceCents, 16800)
  assert.equal(product.isPromo, true)
  assert.equal(product.description, '第一行说明')
  assert.equal(product.monogram, 'GPT')
  assert.deepEqual(product.tags, ['菲律宾', '1 个月', '原号直充'])
  assert.equal(product.purchaseUrl, 'https://prodclub.ai/r/ND2RR7')
})

test('normalizeProdclub keeps standard price when no promo matches', () => {
  const [product] = normalizeProdclub({ data: { items: [baseOffer] } }, new Map())

  assert.equal(product.priceCents, 16800)
  assert.equal(product.originalPriceCents, undefined)
  assert.equal(product.isPromo, false)
})

test('normalizeProdclub filters inactive offers and avoids duplicate product names', () => {
  const sms = {
    ...baseOffer,
    id: 'off_sms',
    product: { name: '接码' },
    plan: { name: 'ChatGPT/Codex 接码', duration_value: 0, duration_unit: 'day', region: '美国' },
    delivery_method: 'sms_code',
    price_minor: 900,
    list_price_minor: 900,
  }
  const inactive = { ...baseOffer, id: 'off_off', status: 'inactive' }

  const products = normalizeProdclub({ data: { items: [sms, inactive] } }, new Map())

  assert.equal(products.length, 1)
  assert.equal(products[0].name, 'ChatGPT/Codex 接码')
  assert.equal(products[0].group, 'verify')
  assert.equal(products[0].monogram, 'SMS')
  assert.equal(products[0].originalPriceCents, undefined)
  assert.deepEqual(products[0].tags, ['美国', '接码交付'])
})

const baseHaoyueProduct = {
  id: 2,
  name: 'GPT Plus 1个月 官方直冲',
  category: 'GPT相关',
  price: 11500,
  original_price: 11500,
  cover: '/api/media/cover.png',
  images: [],
  description: '',
  in_stock: true,
  stock: 76,
  delivery_mode: 'auto',
  skus: [{ id: 2, name: 'ph-gpt-plus' }],
}

test('normalizeHaoyue keeps in-stock products and makes image URLs absolute', () => {
  const [product] = normalizeHaoyue([baseHaoyueProduct])

  assert.equal(product.name, 'GPT Plus 1个月 官方直冲')
  assert.equal(product.priceCents, 11500)
  assert.equal(product.originalPriceCents, undefined)
  assert.equal(
    product.imageUrl,
    'https://haoyue.ai/api/media/cover.png',
  )
  assert.equal(product.stockLabel, '剩余 76 件')
  assert.deepEqual(product.tags, ['GPT相关', '自动发货'])
  assert.equal(product.purchaseUrl, 'https://haoyue.ai/register?ref=HA0YUE')
})

test('normalizeHaoyue filters test products and sold-out products', () => {
  const products = normalizeHaoyue([
    baseHaoyueProduct,
    { ...baseHaoyueProduct, id: 6, category: '测试商品', name: '测试商品（请勿购买）' },
    { ...baseHaoyueProduct, id: 7, name: '售罄商品', in_stock: false, stock: 0 },
    { ...baseHaoyueProduct, id: 8, name: '库存为零', in_stock: true, stock: 0 },
  ])

  assert.equal(products.length, 1)
  assert.equal(products[0].id, 'haoyue:2')
})

test('normalizeHaoyue keeps null-stock products that are still listed for sale', () => {
  const [product] = normalizeHaoyue([
    {
      ...baseHaoyueProduct,
      id: 5,
      name: '欧易（OKX）使用教程',
      category: '加密货币使用教程',
      stock: null,
      in_stock: true,
    },
  ])

  assert.equal(product.stockLabel, '有货')
})

test('normalizeHaoyue assigns storefront groups by service type', () => {
  const products = normalizeHaoyue([
    baseHaoyueProduct,
    { ...baseHaoyueProduct, id: 13, name: 'Claude KYC 验证', category: 'Claude相关' },
    { ...baseHaoyueProduct, id: 7, name: 'Telegram Premium 3个月', category: 'Telegram' },
    { ...baseHaoyueProduct, id: 5, name: '使用教程', category: '加密货币使用教程' },
    { ...baseHaoyueProduct, id: 15, name: 'Gemini Ultra', category: 'Gemini相关' },
  ])

  const groups = Object.fromEntries(products.map((product) => [product.name, product.group]))
  assert.deepEqual(groups, {
    'GPT Plus 1个月 官方直冲': 'ai',
    'Claude KYC 验证': 'verify',
    'Telegram Premium 3个月': 'comms',
    使用教程: 'other',
    'Gemini Ultra': 'ai',
  })
})

test('monogramFor handles latin and chinese names', () => {
  assert.equal(monogramFor('Claude KYC Persona'), 'CLA')
  assert.equal(monogramFor('欧易（OKX）使用教程'), '欧易')
  assert.equal(monogramFor('123'), 'AI')
})
