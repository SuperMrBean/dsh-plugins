# dsh-tavily-switch

为 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH）提供 **Tavily 搜索切换** 的插件。

一个开关，两种搜索后端，多 Key 自动故障转移，再加一个用量看板：

- 🎚 **搜索开关** —— 开：`web_search` 走 Tavily；关：走内置 DeepSeek 官方搜索。开关既能从输入框左侧的药丸点，也能在 Plugins 页面上点。
- 🔑 **多 Key 管理** —— 维护一份逗号分隔的 Tavily API Key 列表。
- 🔁 **额度用尽自动切换** —— 某个 Key 额度用尽 / 无效（HTTP 401/429）或上游瞬时故障（5xx）时，自动换下一个 Key。
- 🧰 **5 个直接 Tavily 工具** —— `tavily_search` / `tavily_extract` / `tavily_map` / `tavily_crawl` / `tavily_research`，全部受开关约束。
- 📊 **用量看板** —— 每个 Key 的 Tavily 用量（`plan_usage` / `plan_limit`）与总计，服务端拉取，Key 不出服务端。

> 兼容 DSH `0.1.5` ~ `0.2.x` 与 `0.3.0-rc.4`。Node ≥ 22。

---

## 快速开始

```sh
# 1. 安装
dsh plugin --profile web add "github:SuperMrBean/dsh-plugins#path:/packages/dsh-tavily-switch"

# 2. 把 "dsh-tavily-switch" 加入 ~/.dsh/profiles/web/package.json 的 dsh.profile.bundles
#    （或直接在 Plugins 页面点 Enable）

# 3. 在 Plugins 页面启用该 bundle，并在卡片里填入 Tavily Key（逗号分隔多个）
# 4. 重启 / 刷新后，输入框左侧出现 Tavily 开关药丸
```

填入 `TAVILY_API_KEYS` 后即可使用。开关默认**开**：`web_search` 立即走 Tavily；关掉则回落官方搜索。

---

## 特性

### 搜索开关

开关同时出现在两处：

- **输入框左侧工具栏**（`conversation.input.left` 插槽）—— 一个紧凑的药丸：绿 = `Tavily ON`，灰 = `Tavily OFF`。
- **Plugins 页面的卡片** —— 完整设置（Key、策略、用量）。

| 状态 | `web_search` 行为 | `tavily_*` 工具行为 |
|---|---|---|
| 开 | 走 Tavily，多 Key 轮询 + 故障转移 | 可用 |
| 关 | 委托给内置 `deepseek-official`，与原生一致 | 抛「Tavily is OFF」错误，**不**偷偷直连 |

### 多 Key 与故障转移

- `TAVILY_API_KEYS` 逗号分隔；每个 Key 依次轮询使用。
- 命中 401（无效）/ 429（额度用尽）/ 5xx（上游瞬时故障）时自动换下一个 Key，全部失败才报错。
- 支持三种使用策略（卡片中可切换）：
  - `rotate`（默认）—— 固定顺序轮询；
  - `low-usage-first` —— 优先用用量低的 Key；
  - `high-usage-first` —— 优先用用量高的 Key。

### 直接 Tavily 工具

插件额外注册 5 个直接 Tavily 工具（[`src/tools.js`](src/tools.js)），它们**只在开关为开时可用**，关掉时明确报错而不会绕过开关。

| 工具 | 作用 |
|---|---|
| `tavily_search` | 高级 Tavily 搜索（结果数、深度、新闻主题、域名过滤、生成答案） |
| `tavily_extract` | 提取已知 URL 的完整内容 |
| `tavily_map` | 发现站点链接（不抓取正文） |
| `tavily_crawl` | 抓取整个站点并返回提取内容 |
| `tavily_research` | Tavily Research 多步深度研究，返回完整报告 |

详细参数见下方 [工具参考](#工具参考)。

---

## 安装

### 方式一：GitHub（推荐，当前可用）

```sh
dsh plugin --profile web add "github:SuperMrBean/dsh-plugins#path:/packages/dsh-tavily-switch"
```

本插件位于 monorepo 的 `packages/dsh-tavily-switch`；`#path:/packages/dsh-tavily-switch` 是 pnpm 用来选择 Git 仓库子目录的参数，不是当前机器的本地路径。

### 方式二：本地路径（开发 / 未发布）

```sh
git clone https://github.com/SuperMrBean/dsh-plugins.git /path/to/dsh-plugins
dsh plugin --profile web add /path/to/dsh-plugins/packages/dsh-tavily-switch
```

### 方式三：npm（发布到 npm 之后才可用）

```sh
dsh plugin --profile web add dsh-tavily-switch
```

> 目前这个包**还没有发布到 npm**，直接用它会在 `registry.npmjs.org` 上 404。请先用方式一或方式二。

### 装完还要启用

`dsh plugin add` 只是把包装进 profile 的 `node_modules`；DSH 只加载 `dsh.profile.bundles` 数组里列出的 bundle。所以装完还要把 `dsh-tavily-switch` 加进 `~/.dsh/profiles/web/package.json`：

```json
{
  "dsh": {
    "profile": {
      "bundles": [
        "@deepseek-ai/dsh-base",
        "@deepseek-ai/dsh-web-app",
        "dsh-tavily-switch"
      ]
    }
  }
}
```

在 Plugins 页面点 **Enable** 也会完成同样的事。之后重启 / 刷新 DSH，卡片会渲染在 `dsh-tavily-switch` 这个 bundle 的页面上。

---

## 配置

### 凭据

| 凭据 | 说明 |
|---|---|
| `TAVILY_API_KEYS` | 逗号分隔的 Key 列表，**权威来源**；搜索按它轮询，401/429 自动换下一个。 |
| `TAVILY_API_KEY` | 主 Key，自动同步为列表第一个；当 `TAVILY_API_KEYS` 未设置时作为兜底被读取（只设单 Key 的部署可开箱即用）。 |
| `DEEPSEEK_API_KEY` | 官方搜索（开关关掉时）所需，由 DSH 本身要求，不是本插件管理。 |

两种 Tavily 凭据都由卡片自动维护；也可手动写入 `~/.dsh/.credentials.yaml`：

```yaml
TAVILY_API_KEYS: 'tvly-xxx, tvly-yyy'
# 或单 Key：
TAVILY_API_KEY: 'tvly-xxx'
```

> 注意：若启动环境以只读方式提供了 `TAVILY_API_KEYS` / `TAVILY_API_KEY`，卡片里无法改动，需先在该 shell 里 `unset` 再启动 dsh。

### 使用策略

在卡片里选择：

- `rotate` —— 固定顺序轮询（默认）；
- `low-usage-first` —— 用量低的 Key 优先；
- `high-usage-first` —— 用量高的 Key 优先。

---

## 工具参考

所有参数名与 Tavily 官方 API 字段对齐；仅列常用/必填项，未列出的字段可留空使用默认值。

### `tavily_search`

| 参数 | 类型 | 说明 |
|---|---|---|
| `query` | string | 必填，搜索词。 |
| `max_results` | number | 1–20，默认 5。 |
| `search_depth` | `basic` \| `advanced` | 默认 `basic`。 |
| `topic` | `general` \| `news` | 默认 `general`。 |
| `days` | number | 新闻时效窗口（天），仅 `topic: news` 时生效。 |
| `include_answer` | boolean | 是否生成简洁答案。 |
| `include_raw_content` | boolean | 是否附带原文。 |
| `include_domains` / `exclude_domains` | string[] | 域名白名单 / 黑名单。 |

### `tavily_extract`

| 参数 | 类型 | 说明 |
|---|---|---|
| `urls` | string[] | 必填，要提取的 HTTP(S) URL。 |
| `extract_depth` | `basic` \| `advanced` | 提取深度。 |
| `include_images` | boolean | 是否附带图片 URL。 |
| `format` | `markdown` \| `text` | 内容格式。 |
| `include_favicon` | boolean | 是否附带 favicon。 |
| `query` | string | 用于对提取内容做相关性排序的意图。 |

### `tavily_map`

| 参数 | 类型 | 说明 |
|---|---|---|
| `url` | string | 必填，要映射的站点。 |
| `instructions` | string | 自然语言筛选哪些页面要收录。 |
| `max_depth` / `max_breadth` / `limit` | number | 探索深度 / 单页外链数 / 最大页数。 |
| `select_paths` / `select_domains` | string[] | 路径 / 域名正则过滤。 |
| `allow_external` | boolean | 是否纳入站外链接。 |

### `tavily_crawl`

同 `tavily_map`，外加：

| 参数 | 类型 | 说明 |
|---|---|---|
| `extract_depth` | `basic` \| `advanced` | 每页提取深度。 |
| `format` | `markdown` \| `text` | 每页内容格式。 |
| `include_favicon` | boolean | 是否附带 favicon。 |
| `chunks_per_source` | number | 每个来源返回的最大 chunk 数（需配合 `instructions`）。 |

### `tavily_research`

| 参数 | 类型 | 说明 |
|---|---|---|
| `query` | string | 必填，研究任务 / 问题。 |
| `model` | `mini` \| `pro` \| `auto` | 研究模型，默认 `auto`。 |
| `citation_format` | `numbered` \| `mla` \| `apa` \| `chicago` | 引用格式，默认 `numbered`。 |

> `tavily_research` 是「建任务 + 轮询」两步流程，报告可能要一两分钟，已设 300 秒超时。

---

## 工作原理

内置 `web_search` 通过 web 能力接缝 `ctx.web` 选择搜索 provider；base 层把它钉在 `deepseek-official` 上。本插件：

1. 用 bundle patch 把 `web.searchProvider` 改钉为 `tavily`（[`cordis.patch.yml`](cordis.patch.yml)）；
2. 在 `ctx.web` 上注册一个 `tavily` provider（[`src/provider.js`](src/provider.js)）：
   - **开** → Tavily 搜索，多 Key 轮询 + 401/429/5xx 故障转移；
   - **关** → 委托给内置 `deepseek-official`，行为与原生完全一致。
3. 通过 `ctx.tools` 注册 5 个直接 Tavily 工具（[`src/tools.js`](src/tools.js)），执行时按开关拦截；
4. 当整个 bundle 在 Plugins 页面被停用时，patch 不生效，`web.searchProvider` 回落到内置 `deepseek-official`，`web_search` 恢复官方搜索。

### 目录结构

```
src/
  index.js      插件入口（Cordis 契约：name / inject / apply）
  provider.js   web_search 的 tavily provider（开关 + 故障转移）
  tools.js      5 个直接 Tavily 工具（开关拦截 + 故障转移）
  backend.js    /api/tavily-manager、/api/tavily-usage 路由
  state.js      开关 / 策略 / 保存日期的持久化
  lib.js        纯函数（Key 解析、脱敏、排序、凭据解析）
  client.js     客户端卡片 + 输入框药丸（React）
lib/client.js   构建产物（window.__ModuleLoader__ bundle）
cordis.patch.yml
```

---

## 兼容性

支持 **DSH `0.1.5` ~ `0.2.x`** 以及 **`0.3.0-rc.4`**，运行环境 Node ≥ 22。

| DSH 版本 | 服务端（开关 / 工具 / API） | 输入框药丸 | Plugins 卡片 | 实测 |
|---|---|---|---|---|
| `0.1.5-alpha.1` ~ `0.1.5-rc.3` | ✅ | ✅ | ❌ 无此插槽 | ✅ `0.1.5-rc.3` |
| `0.1.6-alpha.1` ~ `0.1.6-alpha.2` | ✅ | ✅ | ✅ | ✅ `0.1.6-alpha.2` |
| `0.1.7-alpha.1` ~ `0.1.7-rc.2` | ✅ | ✅ | ✅ | ✅ `0.1.7-rc.1`、`0.1.7-rc.2` |
| `0.2.0-rc.1` ~ `0.2.2-alpha.2` | ✅ | ✅ | ✅ | ✅ `0.2.0-rc.2`、`0.2.1-rc.4`、`0.2.2-alpha.2` |
| 更晚的 `0.2.x`（如 `0.2.9`） | ✅ | ✅ | ✅ | ➖ 闸门放行，未逐一实测 |
| `0.3.0-rc.4` | ✅ | ✅ | ✅ | ✅ `0.3.0-rc.4` |
| 更晚的 `0.3.x` | ✅ | ✅ | ✅ | ➖ 闸门放行，未逐一实测 |
| ≤ `0.1.3-alpha.2` 或 ≥ `0.4.0` | ❌ 闸门拒绝 | — | — | — |

两点说明：

- **0.1.5 没有 Plugins 页面**（`plugins.bundle.config` 插槽由后来才发布的 `dsh-client-ui-plugin-manager` 提供），所以卡片不渲染；**但输入框药丸可用**（`conversation.input.left` 从 0.1.5 起就存在），全部服务端能力（开关、5 个工具、两个 API 路由）也都在。降级是静默的，不会报错。
- **0.1.5 / 0.1.6 没有 peer 兼容性闸门**（`evaluatePluginCompatibility` 是 0.1.7 才加的），那两版不会校验下面的范围；范围只对 0.1.7+ 生效。

插件声明：

```json
"peerDependencies": {
  "@deepseek-ai/dsh-home-paths": "^0.1.5-0 || ^0.2.0-0 || ^0.3.0-rc.4",
  "@deepseek-ai/dsh-tools": "^0.1.5-0 || ^0.2.0-0 || ^0.3.0-rc.4"
}
```

### 自己复现跨版本测试

```sh
npm run test:compat                                       # 默认矩阵（每个小版本线的最新一个）
node scripts/test-compat.mjs 0.1.5-rc.3 0.2.2-alpha.2     # 指定版本
```

脚本把每个版本安装到 `.compat/<version>/`（已 gitignore，每个约 200~300 MB，测完可删），把 `src/`、`test/` 拷进 `.compat/<version>/run/`，让裸导入解析到**那个版本**的 `@deepseek-ai/*`，再跑整套测试。`NPM_FLAGS` 可透传给 npm（例如自定义 registry）。

实测结果：

```
▶ 0.1.5-rc.3      ✔ 77/78 passed, 1 skipped
▶ 0.1.6-alpha.2   ✔ 77/78 passed, 1 skipped
▶ 0.1.7-rc.1      ✔ 78/78 passed
▶ 0.1.7-rc.2      ✔ 78/78 passed
▶ 0.2.0-rc.2      ✔ 78/78 passed
▶ 0.2.1-rc.4      ✔ 78/78 passed
▶ 0.2.2-alpha.2   ✔ 78/78 passed
▶ 0.3.0-rc.4      ✔ 78/78 passed
```

（0.1.5 / 0.1.6 跳过的 1 项是 peer 闸门断言——那两版根本没有这个 API。）

`0.2.x` 是逐个小版本线取最新实测的；比表中更新的 0.2.x / 0.3.x 补丁或预发布版本由 peer 闸门放行，但未逐一跑过。要确认某个具体版本，直接把它传给 `test-compat` 即可。

---

## 常见问题

**Q：为什么开关关掉了还会混用 Tavily？**
通常是之前装过 Tavily 的 MCP 服务器（`mcp__tavily__*` 工具）。MCP 工具会绕过开关直连 Tavily。请在 profile 的 `cordis.patch.yml` 里移除 `mcp-tavily` 那一段，只保留本插件。

**Q：工具报「Tavily is OFF」？**
这是预期行为：直接 Tavily 工具只在开关为开时可用。想用搜索就开开关，或用始终可用的 `web_search`（关掉时自动回落官方搜索）。

**Q：用量看板为空 / 报错？**
确认已配置 `TAVILY_API_KEYS`（或 `TAVILY_API_KEY`）；用量由服务端按 Key 拉取，Key 本身不会发到前端。个别 Key 的用量端点不可用时该 Key 会显示「usage unavailable」。

**Q：改了配置 / 升级后没生效？**
服务端改动（Key、开关状态）即时生效；**代码**改动（如升级插件）需要重启 web profile 并硬刷新浏览器。

**Q：单 Key 部署要不要配 `TAVILY_API_KEYS`？**
不用。只设 `TAVILY_API_KEY` 即可，插件会把主 Key 作为兜底读取。

---

## 安全说明

- Key 离开服务端时始终**脱敏**（`前12位…后4位`）。
- 状态文件 `~/.dsh/tavily-switch.json`（权限 `600`）只存开关、策略、脱敏指纹，**不存任何密钥**。
- 用量数据由服务端转发，前端只拿到脱敏 Key 与用量数字。

---

## 开发

```sh
npm install
npm test          # 单版本套件（当前 devDependency 的 0.1.7-rc.1）
npm run build     # 生成 lib/client.js（客户端 bundle）
npm run test:compat   # 跨版本套件（见上「兼容性」）
```

单版本套件里包含的真实校验：

- `test/seam.test.js` —— 用真实 `@deepseek-ai/dsh-web` WebRuntime 启动 Cordis 上下文，验证 provider 注册、钉选、委托、`maxResults` 截断；并在存在 `evaluatePluginCompatibility` 时校验 peer 范围（0.1.5 / 0.1.6 无此 API，自动跳过）；
- `test/patch.test.js` —— 把 bundle patch 套到真实 `@deepseek-ai/dsh-base` patch 上，验证 `web.searchProvider` 覆盖生效；
- `test/tools.test.js` —— 工具参数校验、投影、开关拦截、401/429/5xx 故障转移、`tavily_research` 两步流程；
- `test/backend.routes.test.js` —— 用量路由的缓存 / `?fresh=1` 绕过 / `current_plan` 解析 / 客户端断开时中断出站请求。

跨版本套件（`npm run test:compat`）把同一份 `src/` + `test/` 跑在每个目标 DSH 版本上，是「支持 0.1.5 起」这个说法的实测依据。

---

## 许可证

[MIT](LICENSE)
