import { GROUP_META } from '../config'
import type { ProductGroup, ProductItem } from '../types/catalog'
import { ProductCard } from './ProductCard'

interface ProductSectionProps {
  group: ProductGroup
  products: ProductItem[]
}

export function ProductSection({ group, products }: ProductSectionProps) {
  const meta = GROUP_META[group]

  return (
    <section className={`product-section group-${group}`} aria-labelledby={`group-title-${group}`}>
      <header className="group-head">
        <div className="group-copy">
          <div className="group-title">
            <span className={`group-dot ${group}`} aria-hidden="true" />
            <h2 id={`group-title-${group}`}>{meta.label}</h2>
          </div>
          <p>{meta.description}</p>
        </div>
        <span className="group-count">{products.length} 件在售</span>
      </header>

      <div className="product-grid">
        {products.map((product) => (
          <ProductCard item={product} key={product.id} />
        ))}
      </div>
    </section>
  )
}
