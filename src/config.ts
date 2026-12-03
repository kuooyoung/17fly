import type { ChannelId, ProductGroup } from './types/catalog'

// Fixed destinations. These are never derived from API payloads.
export const PURCHASE_URLS: Record<ChannelId, string> = {
  prodclub: 'https://prodclub.ai/r/ND2RR7',
  haoyue: 'https://haoyue.ai/register?ref=HA0YUE',
}

export const GROUP_ORDER: ProductGroup[] = ['ai', 'verify', 'comms', 'other']

export const GROUP_META: Record<ProductGroup, { label: string; description: string }> = {
  ai: {
    label: 'AI 订阅',
    description: 'ChatGPT、Claude 等主流 AI 订阅与账号充值。',
  },
  verify: {
    label: '验证与接码',
    description: '账号验证、KYC 与登录接码，按说明交付。',
  },
  comms: {
    label: '通讯服务',
    description: 'Telegram Premium 等通讯增值服务。',
  },
  other: {
    label: '其他服务',
    description: '使用教程与其余数字服务。',
  },
}
