import { useState } from 'react'
import { GROUP_META, PURCHASE_URLS } from '../config'
import type { ProductItem } from '../types/catalog'
import { formatPrice } from '../utils/format'

export function ProductCard({ item }: { item: ProductItem }) {
  const [imageFailed, setImageFailed] = useState(false)
  const showImage = Boolean(item.imageUrl) && !imageFailed
  const purchaseUrl = PURCHASE_URLS[item.channel]
  const groupLabel = GROUP_META[item.group].label

  return (
    <a
      className="product-card"
      href={purchaseUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${item.name}，${formatPrice(item.priceCents)}，立即选购`}
    >
      <div className="card-media">
        {showImage ? (
          <div className="media-frame">
            <img
              src={item.imageUrl}
              alt=""
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImageFailed(true)}
            />
          </div>
        ) : (
          <span className="monogram" aria-hidden="true">
            {item.monogram}
          </span>
        )}
        <span className="category-pill">{groupLabel}</span>
        {item.isPromo ? <span className="promo-pill">专享价</span> : null}
      </div>

      <div className="card-content">
        <div>
          <h3>{item.name}</h3>
          {item.description ? <p className="card-desc">{item.description}</p> : null}
        </div>

        {item.tags.length > 0 ? (
          <ul className="tag-list" aria-label="商品信息">
            {item.tags.map((tag) => (
              <li className="tag" key={tag}>
                {tag}
              </li>
            ))}
          </ul>
        ) : null}

        <div className="card-bottom">
          <div className="price-block">
            <strong>{formatPrice(item.priceCents)}</strong>
            {item.originalPriceCents ? (
              <s>
                <span className="visually-hidden">原价</span>
                {formatPrice(item.originalPriceCents)}
              </s>
            ) : null}
          </div>
          <span className="buy-cta">
            立即选购
            <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
              <path
                d="M4.5 11.5 11.5 4.5M6 4.5h5.5V10"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </div>

        <div className="stock-line">
          <span className="stock-dot" aria-hidden="true" />
          {item.stockLabel}
          <span className="stock-note">查看详情</span>
        </div>
      </div>
    </a>
  )
}
