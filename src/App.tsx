import { useCallback, useEffect, useState } from 'react'
import { ProductSection } from './components/ProductSection'
import { SkeletonGrid } from './components/SkeletonGrid'
import { StatePanel } from './components/StatePanel'
import { GROUP_META, GROUP_ORDER } from './config'
import { loadCatalog } from './services/catalog'
import type { CatalogSnapshot, ProductGroup, ProductItem } from './types/catalog'
import { formatUpdated } from './utils/format'

type Filter = 'all' | ProductGroup

const FILTERS: Array<{ id: Filter; label: string }> = [
  { id: 'all', label: '全部商品' },
  ...GROUP_ORDER.map((id) => ({ id, label: GROUP_META[id].label })),
]

function RefreshIcon() {
  return (
    <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
      <path
        d="M13 8a5 5 0 1 1-1.7-3.8M13 3v3.2H9.8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export default function App() {
  const [snapshot, setSnapshot] = useState<CatalogSnapshot | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [filter, setFilter] = useState<Filter>('all')

  const refresh = useCallback(() => setReloadKey((key) => key + 1), [])

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    setLoading(true)
    setError(null)

    loadCatalog(controller.signal)
      .then((data) => {
        if (active) setSnapshot(data)
      })
      .catch((reason: unknown) => {
        if (!active) return
        if (reason instanceof DOMException && reason.name === 'AbortError') return
        setError(reason instanceof Error ? reason.message : '商品数据加载失败')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [reloadKey])

  const channels = snapshot?.channels ?? []
  const allProducts: ProductItem[] = channels.flatMap((channel) => channel.products)
  const totalProducts = allProducts.length

  const grouped = GROUP_ORDER.map((id) => ({
    id,
    products: allProducts.filter((product) => product.group === id),
  }))
  const activeGroups = grouped.filter((group) => group.products.length > 0)
  const visibleGroups =
    filter === 'all' ? activeGroups : grouped.filter((group) => group.id === filter)

  const hasChannelError = channels.some((channel) => channel.error)
  const isInitialLoading = loading && !snapshot

  const countFor = (id: Filter) =>
    id === 'all'
      ? totalProducts
      : (grouped.find((group) => group.id === id)?.products.length ?? 0)

  const ledgerRows = GROUP_ORDER.map((id) => ({
    id,
    label: GROUP_META[id].label,
    description: GROUP_META[id].description,
    count: snapshot ? (grouped.find((group) => group.id === id)?.products.length ?? 0) : null,
  }))

  return (
    <div className="app" id="top">
      <a className="skip-link" href="#catalog">
        跳到商品列表
      </a>

      <header className="site-header">
        <div className="shell header-row">
          <a className="brand" href="#top" aria-label="17Fly 首页">
            <span className="brand-mark" aria-hidden="true">
              17
            </span>
            <span className="brand-copy">
              <strong>17Fly</strong>
              <small>AI 订阅严选</small>
            </span>
          </a>

          <span className="header-note" aria-live="polite">
            <span className={`live-dot${loading ? ' is-loading' : ''}`} aria-hidden="true" />
            {snapshot
              ? `商品更新于 ${formatUpdated(snapshot.generatedAt)}`
              : loading
                ? '正在读取商品…'
                : '商品暂未加载'}
          </span>
        </div>
      </header>

      <main>
        <section className="hero shell" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="hero-kicker">
              <span className="kicker-line" aria-hidden="true" />
              严选订阅 · 一站选购
            </p>
            <h1 id="hero-title">
              AI 订阅
              <br />
              <span className="hero-em">选得明白。</span>
            </h1>
            <p className="hero-lede">
              从主流 AI 订阅到验证、通讯与数字服务，我们只保留有货、可下单的选项。
              价格与交付方式清楚标注，选中即可开始购买。
            </p>

            <div className="hero-stats">
              <div>
                <strong>{snapshot ? totalProducts : '—'}</strong>
                <span>在售商品</span>
              </div>
              <div>
                <strong>{snapshot ? activeGroups.length : '—'}</strong>
                <span>服务分类</span>
              </div>
              <div>
                <strong>PC</strong>
                <span>桌面端体验</span>
              </div>
            </div>
          </div>

          <aside className="channel-ledger" aria-label="严选清单">
            <div className="ledger-head">
              <span>严选清单</span>
              <span className="ledger-total">{snapshot ? `${totalProducts} 件` : '读取中'}</span>
            </div>
            {ledgerRows.map((row) => (
              <div className="ledger-row" key={row.id}>
                <span className={`ledger-dot ${row.id}`} aria-hidden="true" />
                <div className="ledger-copy">
                  <strong>{row.label}</strong>
                  <small>{row.description}</small>
                </div>
                <span className="ledger-count">{row.count ?? '—'}</span>
              </div>
            ))}
            <p className="ledger-foot">明码标价，价格与库存定时同步；最终以下单页为准。</p>
          </aside>
        </section>

        <section className="catalog shell" id="catalog" aria-label="商品目录">
          <div className="catalog-bar">
            <div className="filter-group" role="group" aria-label="按服务分类筛选">
              {FILTERS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`filter-button${filter === item.id ? ' is-active' : ''}`}
                  aria-pressed={filter === item.id}
                  onClick={() => setFilter(item.id)}
                >
                  {item.label}
                  <span className="filter-count">{snapshot ? countFor(item.id) : '—'}</span>
                </button>
              ))}
            </div>

            <div className="catalog-tools">
              <span className="catalog-updated">
                {snapshot ? `更新于 ${formatUpdated(snapshot.generatedAt)}` : '等待数据'}
              </span>
              <button
                className={`refresh-button${loading ? ' is-spinning' : ''}`}
                type="button"
                onClick={refresh}
                disabled={loading}
              >
                <RefreshIcon />
                刷新
              </button>
            </div>
          </div>

          {isInitialLoading ? <SkeletonGrid /> : null}

          {!isInitialLoading && error && !snapshot ? (
            <StatePanel
              title="商品暂时无法加载"
              message={error}
              actionLabel="重新加载"
              onAction={refresh}
            />
          ) : null}

          {snapshot ? (
            <>
              {error ? (
                <div className="inline-alert" role="alert">
                  <span>刷新失败：{error}</span>
                  <button className="text-button" type="button" onClick={refresh}>
                    重试
                  </button>
                </div>
              ) : null}

              {hasChannelError && allProducts.length > 0 ? (
                <div className="inline-alert" role="alert">
                  <span>部分商品暂时无法加载，已展示当前可用的商品。</span>
                  <button className="text-button" type="button" onClick={refresh}>
                    重试
                  </button>
                </div>
              ) : null}

              {hasChannelError && allProducts.length === 0 ? (
                <StatePanel
                  title="商品暂时无法加载"
                  message="商品数据同步失败，请稍后重新尝试。"
                  actionLabel="重新加载"
                  onAction={refresh}
                />
              ) : visibleGroups.length === 0 ? (
                <StatePanel
                  title="暂无商品"
                  message="当前分类下没有可展示的商品，请切换分类或稍后刷新。"
                />
              ) : (
                visibleGroups.map((group) => (
                  <ProductSection group={group.id} products={group.products} key={group.id} />
                ))
              )}
            </>
          ) : null}
        </section>
      </main>

      <footer className="site-footer">
        <div className="shell footer-main">
          <div className="footer-brand">
            <span className="brand-mark small" aria-hidden="true">
              17
            </span>
            <div>
              <strong>17Fly</strong>
              <p>AI 订阅与数字服务严选，明码标价，选购流程清晰。</p>
            </div>
          </div>
          <nav className="footer-links" aria-label="页面导航">
            <a href="#catalog">商品目录</a>
            <a href="#top">回到顶部</a>
          </nav>
        </div>
        <div className="shell footer-legal">
          <p>
            本站负责商品筛选、价格展示与选购入口整理；支付、交付与售后由对应服务商完成，
            最终价格与库存以下单页为准。
          </p>
          <p>
            {snapshot ? `商品更新于 ${formatUpdated(snapshot.generatedAt)} · ` : ''}
            17Fly 独立严选站点。
          </p>
        </div>
      </footer>
    </div>
  )
}
