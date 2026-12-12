# 星火校园 · Web 前端

Next.js 14（App Router）+ TypeScript（strict）+ Tailwind CSS 实现的前端，对应后端 `apps/api`。

## 快速开始

```bash
# 1. 先起后端（另开一个终端，在仓库根目录）
cd apps/api
python -m venv .venv
.venv/Scripts/activate        # Windows；macOS/Linux 用 source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# 2. 起前端
cd apps/web
cp .env.local.example .env.local   # 默认已指向 http://localhost:8000
pnpm install
pnpm dev                            # http://localhost:3000
```

首次使用：注册 → 我的 → 校园认证（上传学生证）→ 管理员通过 → 才能发布/接单。
管理员账号可通过后端 `POST /api/auth/register` 注册后改库 `user.role='admin'` 得到。

## 环境变量

| 变量 | 用途 | 默认 |
| --- | --- | --- |
| `API_BASE_URL` | 服务端（RSC/Route）访问后端用，必须是绝对地址 | `http://localhost:8000` |
| `NEXT_PUBLIC_WS_BASE` | 浏览器连 WebSocket 的地址 | 由 `NEXT_PUBLIC_API_HOST` 推导，兜底 `ws://localhost:8000` |

浏览器侧的同源请求走 `next.config.mjs` 的 rewrites（`/api/*` → `API_BASE_URL/api/*`），
所以 **不需要** CORS，Cookie 也是同源、天然带上。

## 目录结构

```
app/                     路由与页面（Server Component 优先）
  (app)/                 登录后区域：tasks / orders / wallet / messages / me / verify / admin
  api/logout/            退出登录（清 httpOnly Cookie，必须走服务端）
components/ui/           原子组件：Button、Field、Money、Time、Modal、Toast…
components/business/     业务组件：TaskCard、StatusBadge、OrderTimeline、AppShell
features/<domain>/       每个域一个目录：api.ts（浏览器）、api.server.ts（RSC）、交互组件
lib/                     fetcher、server-api、format、constants、store、ws、cn、query
types/api.ts             后端契约的 TS 镜像（手写，接口变更时同步）
```

依赖方向固定为 `app → features → components → lib`，`lib` 不反向依赖。
（《技术要求》3.1）

## 取数约定

- **浏览器侧**：`import { api } from '@/lib/fetcher'`，唯一的 HTTP 出口；
  统一解包 `{code,msg,data}`，401 自动跳 `/login?next=…`。
- **Server Component**：用 `lib/server-api.ts` 的 `serverApi.get()`，
  它负责拼绝对地址、透传 Cookie，并按页面要求声明缓存（大厅 `revalidate: 30`，
  钱包/订单/消息 `revalidate: 0` 等价 `no-store`）。
- 页面的筛选、分页全部走 URL 查询参数，刷新/分享都能还原。
- 首页首屏（任务大厅）是 Server Component，交互（发布、申请、验收）才下沉为 Client Component。

## 订单按钮的唯一来源

`features/order/actions.ts` 的 `getActions(status, role, order)` 是**唯一**决定
「某个状态下该显示哪些按钮」的地方；按钮禁用必须给 `disabledReason`。
订单详情页、订单列表都从它取，禁止在组件里再写一遍 if/else。

## WebSocket

`lib/ws.ts` 是单例连接管理器：同一 `sessionId` 只保留一条连接，
心跳 30s、断线指数退避重连（1→2→4→8s，上限 30s）。
后端 `WS /ws/chat/{sessionId}` 只做推送，发消息走 `POST /api/chat/sessions/{id}/messages`。

## 质量门禁

```bash
pnpm typecheck     # tsc --noEmit（strict + noUncheckedIndexedAccess）
pnpm lint          # next lint
pnpm build         # 生产构建
```

`tsconfig` 开了 `noUncheckedIndexedAccess` 与 `noUnusedLocals`，
新增代码请保持零 `any`、零未使用变量。

## 已知边界

- 「拒收」：后端目前只支持 `ASSIGNED → OPEN` 的违约回退，`DELIVERED` 无法直接拒收，
  所以前端在待验收状态提供「验收通过 / 申诉」，拒收诉求走申诉（需平台裁决）。
- 生活帖（posts）与管理端举报处理已有 API，但本期前端只做了认证审核台，其余留待迭代。
- 图片上传目前只在实名认证处使用；任务凭证附件尚未接入对象存储直传。
