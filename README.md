# ClipNote 随手记

<img src="icons/icon128.png" width="64" height="64" alt="ClipNote 图标">

支持 Agnes Harness、Chrome 和 Edge 的轻量级便签。可在 AGH 工作台右侧边聊边记，也可在浏览器侧边栏保存文字、链接和灵感。

浏览器版基于 Extension Manifest V3，AGH 版复用同一套界面与交互逻辑。运行文件已包含在仓库中，使用时无需构建，也无需注册额外账号。

## 1.1.5 数据保存与升级
AGH 新版通过宿主 profile 服务将笔记写入当前配置的插件专属 store。Chrome 和 Edge 使用各自扩展的本地存储。请定期导出 JSON，并自行核实 AGH 备份是否包含插件数据。
旧版 AGH 笔记保存在原浏览器、原站点地址的 localStorage。同一地址下的 AGH 配置曾共用这些数据，同源脚本也可能读取。清理浏览器数据会丢失旧笔记，更换浏览器或端口后须回原地址导出。请在目标配置中点击“导出旧版浏览器笔记”，检查 JSON，再通过“导入 JSON”恢复；导入会覆盖目标配置，请先备份。旧副本保留在原地址。
导入单个 JSON 上限 5 MiB；AGH 单次快照另受宿主服务和存储大小限制。声明兼容 AGH 0.1.x，实际使用需要宿主提供 profile 服务与 store。

## 核心功能

- **随手记录**：粘贴文字或网页链接，自动识别 HTTP/HTTPS 链接；标题、标签可选。
- **整理内容**：支持编辑、删除、收藏、复制和打开原始链接。
- **分类与搜索**：内置灵感、文章、设计、工具、待阅读、未分类，支持自定义分类及标签；可按标题、正文、标签和链接搜索。
- **本地保存**：使用 `chrome.storage.local` 持久化记录，关闭侧边栏后仍保留。
- **备份与恢复**：导出 JSON、从 JSON 恢复，支持确认后清空记录。
- **原生侧边栏**：点击工具栏图标打开，采用暖白与浅紫色界面。

## 界面展示

截图展示位置预留如下，目前尚未添加实际截图：

| 截图 | 建议展示内容 |
| --- | --- |
| 主界面 | 侧边栏、快速记录、分类与记录列表 |
| 编辑记录 | 标题、正文、标签及分类编辑 |

后续可将使用示例数据拍摄的截图放入 `docs/screenshots/`，再在本节添加图片引用。避免截图包含个人记录或浏览器账户信息。

## Chrome 安装

1. 下载本仓库 ZIP 并解压，或克隆仓库。
2. 打开 `chrome://extensions`，开启右上角「开发者模式」。
3. 点击「加载已解压的扩展程序」，选择包含 `manifest.json` 的项目文件夹。
4. 在浏览器扩展菜单中固定 ClipNote，点击图标打开侧边栏。

四种尺寸的 PNG 图标已包含在项目中，安装无需 Node.js、npm 或终端操作。

清单声明最低 Chrome 版本为 114，建议使用当前稳定版 Chrome。此方式属于本地加载，尚非 Chrome 应用商店安装。

## Edge 安装

项目使用 Microsoft Edge 官方支持的 `chrome.sidePanel` API，同一套扩展文件可在 Chrome 与 Edge 中加载。自动化已在 Edge 149.0.4022.80 中验证加载启用、扩展页面保存记录、识别链接及刷新后保留数据；使用者已完成 Edge 侧边栏功能测试并确认可正常使用。

1. 打开 `edge://extensions`，开启「开发人员模式」。
2. 点击「加载解压缩的扩展」，选择包含 `manifest.json` 的文件夹。
3. 固定并点击 ClipNote 图标，检查侧边栏是否正常打开。

如侧边栏不可用，请先更新 Edge。不同版本的侧边栏行为可能有所差异。

## 使用说明

| 操作 | 使用方式 |
| --- | --- |
| 新建记录 | 输入或粘贴正文，可填写标题、标签及分类，点击「保存记录」 |
| 快捷保存 | `Ctrl + Enter`；macOS 可用 `Command + Enter` |
| 重新输入 | 点击右上角「+」，清空输入区并聚焦正文 |
| 收藏 | 点击记录卡片星标；顶部「收藏」筛选已收藏记录 |
| 编辑 | 点击卡片铅笔按钮，修改后保存；`Escape` 关闭编辑框 |
| 复制 | 点击卡片复制按钮 |
| 打开链接 | 点击记录中的链接条 |
| 删除 | 点击垃圾桶后，在 2.5 秒内再次点击确认 |
| 分类 | 点击分类筛选；在「新建分类」中输入名称并添加 |
| 标签 | 使用逗号、中文逗号、顿号或空格分隔 |
| 搜索 | 输入标题、正文、标签或链接中的关键词 |
| 备份 | 点击底部「导出 JSON」 |
| 恢复 | 点击「导入 JSON」，选择备份并确认覆盖 |
| 清空 | 点击底部「清空」，确认后删除全部记录 |

导入会覆盖现有记录，建议先导出备份。

## 在 AGH 中使用便签

AGH 版提供真正可操作的便签页面及会话工作台右侧面板，复用浏览器版的记录、编辑、搜索、分类、收藏和 JSON 备份功能。

1. 安装、信任并启用 ClipNote AGH 插件包。
2. 在「设置 → 应用」中预览并采用 ClipNote；原生界面需要这一步单独批准。
3. 通过左侧「ClipNote」打开便签页面，或在会话「工作台」的右侧面板选择「ClipNote」。

采用 ClipNote 不替换 AGH 的导航、对话、输入框等内置界面。恢复官方界面会撤下原生便签入口，不会删除本地便签。

1.1.4 起，AGH 按配置保存笔记。Chrome、Edge 与 AGH 的笔记可通过 JSON 导出、导入互通。迁移旧版数据请参见上方升级说明。

AGH 客户端由 `tools/build-agh.mjs` 从现有浏览器页面、样式和交互逻辑生成，使用 Shadow DOM 隔离样式及元素 ID；不读取浏览器扩展笔记。

## 技术实现

- **浏览器界面**：原生 HTML、CSS、JavaScript，无框架、无打包流程。
- **AGH 界面**：使用宿主提供的 React 加载器挂载复用页面，提供独立便签页和工作台右侧面板，无新增运行依赖。
- **扩展清单**：Manifest V3，`side_panel.default_path` 指向 `sidepanel.html`。
- **后台**：`background.js` 作为 Service Worker，配置点击工具栏图标打开侧边栏。
- **存储**：`chrome.storage.local`，数据键为 `clipnote.v1`。普通网页预览时回退到 `localStorage`。
- **图标**：统一的紫色底与白色便签图案，提供 16、32、48、128 像素 PNG。

### 权限

| 权限 | 用途 |
| --- | --- |
| `sidePanel` | 使用浏览器原生侧边栏 |
| `storage` | 在浏览器本地保存记录和分类 |
| `clipboardWrite` | 通过复制按钮写入剪贴板 |

未声明网页主机访问权限，也未设置内容脚本。浏览器扩展不上传笔记；AGH 客户端通过宿主服务保存笔记；点击记录链接时会正常打开对应网站。

## 项目结构

```text
clipnote/
├── .gitignore
├── LICENSE
├── package.json           # AGH 插件包声明
├── agh.market.json        # 固定版本的投稿者授权
├── agh/
│   ├── index.mjs          # AGH 后端声明入口
│   ├── agnes.client.json  # AGH 客户端和页面声明
│   └── client.js          # 生成的便签页面及右侧面板
├── README.md
├── manifest.json
├── background.js
├── sidepanel.html
├── sidepanel.css
├── sidepanel.js
├── generate-icons.js
├── generate-icons.ps1
└── icons/
    ├── icon.svg
    ├── icon16.png
    ├── icon32.png
    ├── icon48.png
    └── icon128.png
```

## 本地开发

直接编辑源文件，然后在扩展管理页点击刷新并重新打开侧边栏。无需安装依赖或执行构建。

仅在需要重新生成图标时，任选一种方式：

```bash
node generate-icons.js
```

```powershell
powershell -ExecutionPolicy Bypass -File .\generate-icons.ps1
```

Node 脚本仅使用内置模块；PowerShell 脚本使用 Windows 的 .NET/System.Drawing。普通用户安装无需执行以上命令。

## 数据与隐私

浏览器扩展的记录保存在本机扩展配置中，卸载扩展前请导出备份。AGH 的记录保存在所连接宿主的当前配置中。

导出的 JSON 包含笔记内容、分类和时间信息，应自行妥善保存。项目的 `.gitignore` 默认忽略 `clipnote-backup-*.json`、常见浏览器配置目录、环境变量文件和密钥文件。

## 验证状态

- Chrome：已由使用者完成本地安装及功能测试，运行正常。
- 发布前检查：清单、JavaScript 语法、图标格式及尺寸、页面资源路径已验证。
- Edge：使用者已完成侧边栏功能测试并确认运行正常；自动化另验证了 Edge 149.0.4022.80 的加载、保存、链接识别和刷新持久化。
- AGH：已在 `agh 0.1.0`、Node.js `24.20.0`、源码构建 `f6b4fda5fe24421bd5e929b8c16676fb3c9d927f` 中实测。ClipNote 1.1.2 的独立便签页、右侧面板、保存和刷新持久化通过；视觉实测确认 Shadow DOM 样式表生效、图标为 20 × 20 像素。React/DOM 回归另覆盖编辑、搜索、标签、收藏及卸载清理。
- AGH 兼容范围为 `>=0.1.0 <0.2.0`。上面的桌面实测记录对应当时的宿主版本。
- 1.1.4 的 AGH 能力声明包括界面（ui）和配置存储（store）。

## Browser installation (English)

1. Download and extract the source archive. Locate the folder containing `manifest.json`.
2. Open `chrome://extensions` in Chrome or `edge://extensions` in Edge. Enable **Developer mode**.
3. Choose **Load unpacked** and select that folder. Click the ClipNote toolbar icon to open its side panel.
4. Export your notes as JSON before uninstalling. Chrome, Edge and each AGH profile keep separate notes.

## 许可证

采用 Apache License 2.0，详见 [LICENSE](LICENSE)。

重新生成 AGH 客户端：`node tools/build-agh.mjs`。浏览器版运行文件无需构建。

## 市场发布身份

源码仓库：https://github.com/gulimaoxkxin/clipnote-browser-extension

AGH 包名：`@gulimaoxkxin/clipnote`。1.1.3 仅更新发布账号、包身份和投稿授权；三端界面及业务逻辑与已测试的 1.1.2 相同。此处为历史版本测试记录。

AGH 原生界面需要安装、信任并启用插件后，在“设置 → 应用”预览并采用 ClipNote。

## 1.1.5 宿主实测

修复 profile 服务处理器的异步返回接口。已在本机 AGH 0.1.0 的真实运行实例安装、信任并启用，通过应用预览采用新版客户端，便签页面正常显示。通过官方 SDK 验证查询、写入、重新读取及临时记录清理。AGH 整机备份覆盖范围仍待验证。
