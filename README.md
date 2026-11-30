# ClipNote 随手记

<img src="icons/icon128.png" width="64" height="64" alt="ClipNote 图标">

轻量级浏览器侧边栏备忘录。浏览网页时，把文字、链接和灵感随手存下来，无需切换标签页。

基于 Chrome Extension Manifest V3，无第三方运行依赖，无需构建，也无需注册账号。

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

项目使用 Chromium 扩展 API，可在支持 Side Panel API 的 Microsoft Edge 中尝试本地加载；尚未完成 Edge 实机验证。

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

## 技术实现

- **界面**：原生 HTML、CSS、JavaScript，无框架、无打包流程。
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

未声明网页主机访问权限，也未设置内容脚本。代码不包含服务端接口、统计脚本或自动上传笔记的逻辑；点击记录链接时会正常打开对应网站。

## 项目结构

```text
clipnote/
├── .gitignore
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

记录保存在本机浏览器配置中，不会自动同步到其他设备或浏览器。卸载扩展会清除其本地数据，请提前导出备份。

导出的 JSON 包含笔记内容、分类和时间信息，应自行妥善保存。项目的 `.gitignore` 默认忽略 `clipnote-backup-*.json`、常见浏览器配置目录、环境变量文件和密钥文件。

## 验证状态

- Chrome：已由使用者完成本地安装及功能测试，运行正常。
- 发布前检查：清单、JavaScript 语法、图标格式及尺寸、页面资源路径已验证。
- Edge：尚未实机验证。
