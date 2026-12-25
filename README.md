# DSH plugins

SuperMrBean 维护的 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH）插件仓库。三个插件以独立 npm 包的形式放在 `packages/` 下，统一进行版本管理、文档维护和构建测试。

| 包 | 作用 | DSH 兼容范围 |
|---|---|---|
| [`dsh-files-content-search`](packages/dsh-files-content-search) | 在原生工作区文件侧栏中搜索文件内容，按文件分组并高亮命中行，同时支持文件内查找 | `0.3.x`（当前验证 `0.3.0-rc.4`） |
| [`dsh-tavily-switch`](packages/dsh-tavily-switch) | 在内置 DeepSeek 搜索与 Tavily 之间切换，支持多 Key 额度故障转移、用量看板和 5 个 Tavily 工具 | `0.1.5` ~ `0.2.x` 与 `0.3.0-rc.4` |
| [`dsh-worktree-panel`](packages/dsh-worktree-panel) | DSH Web 的 git worktree 与分支管理面板：项目 → 主工作树 / 分支 worktree → 会话，支持创建、切换、清理和自动派单 | 当前验证 `0.3.0-rc.4` |

运行环境：Node.js 22 或更高版本。

## 从 GitHub 安装

DSH 的插件管理基于 pnpm，可用 `path:` 参数直接安装本仓库中的子目录。安装 `web` profile 的示例：

```sh
# 工作区内容搜索
dsh plugin --profile web add "github:SuperMrBean/dsh-plugins#path:/packages/dsh-files-content-search"

# Tavily 搜索切换
dsh plugin --profile web add "github:SuperMrBean/dsh-plugins#path:/packages/dsh-tavily-switch"

# Worktree 分支管理面板
dsh plugin --profile web add "github:SuperMrBean/dsh-plugins#path:/packages/dsh-worktree-panel"
```

安装后还需要启用对应 bundle：在 DSH 的 **Plugins** 页面点 **Enable**，或把包名 `dsh-files-content-search` / `dsh-tavily-switch` / `dsh-worktree-panel` 加到 `~/.dsh/profiles/web/package.json` 的 `dsh.profile.bundles`。配置和完整用法见各插件自己的 README。

## 版本标签

各插件版本使用带包名前缀的独立 tag，避免不同包的同名版本互相冲突：

- `dsh-files-content-search@v0.2.0`
- `dsh-tavily-switch@v0.2.0`
- `dsh-worktree-panel@v0.2.0`

安装固定版本时，把 tag 和 `path:` 参数用 `&` 连接：

```sh
dsh plugin --profile web add "github:SuperMrBean/dsh-plugins#dsh-files-content-search@v0.2.0&path:/packages/dsh-files-content-search"
```

## 本地开发

本地开发使用 pnpm 12（锁文件由 pnpm 12.3.4 生成，`package.json` 已固定版本）。

```sh
git clone https://github.com/SuperMrBean/dsh-plugins.git
cd dsh-plugins
pnpm install
pnpm build
pnpm test
```

把本地 checkout 链接到 DSH profile：

```sh
dsh plugin --profile web add "link:$PWD/packages/dsh-files-content-search"
dsh plugin --profile web add "link:$PWD/packages/dsh-tavily-switch"
dsh plugin --profile web add "link:$PWD/packages/dsh-worktree-panel"
```

`pnpm test` 会运行各包已配置的测试脚本；`pnpm test:compat` 运行 `dsh-tavily-switch` 的跨版本兼容测试。

## 目录结构

```text
packages/
├── dsh-files-content-search/   # 包名：dsh-files-content-search
├── dsh-tavily-switch/          # 包名：dsh-tavily-switch
└── dsh-worktree-panel/         # 包名：dsh-worktree-panel
```

三个包各自保留 `package.json`、源码、构建产物、README 与许可证，可单独构建、测试和安装。完整 Git 提交历史已从原独立仓库合并保留（包括 `dsh-worktree-panel` 的 upstream 继承历史）；后续开发、发布和版本标签统一在本 monorepo 维护。
