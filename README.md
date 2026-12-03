# 17Fly · AI 订阅严选

轻量、PC 优先的订阅严选页面。启动时读取静态商品快照，按服务分类展示商品，点击卡片进入选购链接。

## 实现方式

GitHub Pages 只能托管静态文件，不能运行服务端代理；两个上游接口也没有可用的浏览器 CORS 许可。因此项目采用「构建时抓取」：

```text
GitHub Actions / 本地构建
        │
        ├─ GET prodclub.ai/api/v1/offers + promo-codes/ND2RR7
        └─ GET haoyue.ai/api/catalog
        │
        ▼
public/data/catalog.json  （归一化静态快照）
        │
        ▼
Vite 构建 → GitHub Pages
        │
        ▼
浏览器只请求同源 data/catalog.json，无跨域请求
```

- 单渠道抓取失败时，复用仓库中上一次成功快照，并在页面标记「旧快照」。
- GitHub Actions 每小时定时重新抓取并部署，价格与库存最多滞后一个周期。
- 页面明确提示：最终价格、库存、交付与售后以渠道下单页为准。

## 本地开发

要求 Node.js 22+。

```bash
npm install
npm run dev        # 先抓取商品快照，再启动 Vite（http://localhost:8899）
```

常用命令：

```bash
npm run fetch:catalog   # 只刷新 public/data/catalog.json
npm test                # Node 原生测试：归一化、优惠价、过滤规则
npm run typecheck       # TypeScript 检查
npm run build           # 抓取快照 + 类型检查 + 生产构建
npm run preview         # 预览 dist（http://localhost:8899）
```

## 部署到 GitHub Pages

生产站点：<https://shop.17-fly.com/>。仓库：<https://github.com/kuooyoung/17fly>。

自定义域名使用 Cloudflare CNAME：`shop` → `kuooyoung.github.io`（仅 DNS），由 GitHub Pages 管理 HTTPS 证书。保留域名验证 TXT 记录，并在仓库 Settings → Pages 中启用 Enforce HTTPS。`public/CNAME` 会随每次构建进入发布目录。

1. 在 GitHub 创建仓库并推送本项目，默认分支使用 `main`。
2. 打开仓库 **Settings → Pages**。
3. 在 **Build and deployment → Source** 选择 **GitHub Actions**。
4. 推送到 `main`，或在 **Actions → Deploy to GitHub Pages** 手动运行一次。
5. 部署完成后，页面地址通常是 `https://<用户名>.github.io/<仓库名>/`。

`vite.config.ts` 使用 `base: './'`，因此项目子路径和自定义域名都能正常加载资源。前端通过 `import.meta.env.BASE_URL` 读取 `data/catalog.json`。

### 定时刷新

工作流 `.github/workflows/deploy.yml` 包含：

```yaml
schedule:
  - cron: '17 * * * *'
```

每小时第 17 分钟重新抓取商品并部署。注意：

- 定时任务在默认分支运行，GitHub 可能延迟数分钟到数十分钟。
- 公开仓库的定时任务更稳定；私有仓库免费套餐可能限制或停用定时工作流。
- 即使上游抓取失败，工作流仍会用仓库内旧快照完成构建与部署。
- 想立即刷新：**Actions → Deploy to GitHub Pages → Run workflow**。

## 数据来源

### ProdClub

- 商品：`https://prodclub.ai/api/v1/offers?in_stock=false&limit=20`
- 渠道优惠：`https://prodclub.ai/api/v1/promo-codes/ND2RR7`
- 优惠价通过 `payment_options[].offer_id` 与优惠接口返回的 `offers[].offer_id` 匹配，取最低 `promo_price_minor`。
- 卡片展示渠道优惠价，划线展示接口标准价。
- 所有商品点击跳转：`https://prodclub.ai/r/ND2RR7`

### Haoyue

- 商品：`https://haoyue.ai/api/catalog`
- 图片相对路径补全为 `https://haoyue.ai/...`。
- 快照阶段过滤「测试商品」分类与缺货商品。
- 所有商品点击跳转：`https://haoyue.ai/register?ref=HA0YUE`

## 自定义

- 品牌与页面文案：`src/App.tsx`、`index.html`。
- 渠道跳转地址：`src/config.ts` 与 `scripts/lib/normalize.mjs` 中的 `CHANNELS`。两处需保持一致。
- 抓取与归一化规则：`scripts/lib/normalize.mjs`。
- 页面样式：`src/styles.css`。

## 说明与限制

- 两个商品接口属于渠道站点的公开接口，并非稳定 SDK；字段、价格规则或风控策略可能变化。
- 静态快照并非实时库存；页面不承诺实时性。
- 本项目只做商品展示与外跳，不处理登录、支付、Session、API Key 或售后。
- 本页为独立分销聚合页，非渠道官方站点；上线前请确认作为分销商使用相关接口与素材符合渠道条款。
