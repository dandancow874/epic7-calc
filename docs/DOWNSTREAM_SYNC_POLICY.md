# E7 Tools 多版本同步规范

## 2026-12-31 双渠道发布约定

用户说“同步到其他端”或“更新版本”时，默认执行升级、测试、打包、同步两个下游源码和发布流程。优先 Gitee（deathdick），同时更新 GitHub（dandancow874），仓库均为 epic7-calc 和 epic7-calc-mobile。明确要求仅本地、先检查或不发布时以当次范围为准。
同一端使用相同标签和同一份安装包。匿名核验两个平台的最新版本、下载链接与 SHA-256。更新提示默认选国内 Gitee，可切换国外 GitHub，镜像落后或不可用时只提供可用的最新版本。不得提交令牌、签名材料、个人配置或主项目源码。

## 核心结论

`e7-tools` 是唯一主仓库和共享业务逻辑的数据源。以下项目都是从它拆出的下游发行版：

| 项目 | 本地路径 | 定位 |
| --- | --- | --- |
| E7 Tools | `C:\Users\Administrator\Desktop\e7-tools` | 主仓库：计算器、角色装备、角色/神器图鉴、维护数据和爬虫 |
| Epic7 Damage Calc | `C:\Users\Administrator\Desktop\epic7-calc` | Windows 精简版：伤害计算器与角色装备 |
| Epic7 Calc Mobile | `C:\Users\Administrator\Desktop\epic7-calc-mobile` | Android 移动版：伤害计算器与角色装备，移动端折叠布局 |

角色、神器、技能倍率、伤害公式、Buff/Debuff 规则和装备预设结构等共享功能，原则上先在 `e7-tools` 修改并验证，再同步到两个下游。不要分别维护三份业务数据。

## 哪些内容以 e7-tools 为准

- `src/assets/data`：角色、神器、技能 ID、常量和计算数据。
- `src/assets/i18n`：计算器相关中英文文本。
- `src/calc`：伤害计算核心。
- `src/CalculatorWorkspace.tsx` 及计算器共享组件和字段。
- 角色装备、装备预设及其与计算器的桥接逻辑。
- `src/data/aliases.json`：随程序发布的默认角色和神器别名。
- `public/library` 中下游角色选择器和神器选择器需要的目录数据与素材。
- 与上述模块对应的单元测试。

涉及这些内容时，禁止只修改 `epic7-calc` 或 `epic7-calc-mobile`。紧急修复如果先落在下游，必须立即回填 `e7-tools`，再从主仓库重新同步，防止下次覆盖丢失。

## 下游必须自行保留的内容

### epic7-calc

- 只包含计算器和角色装备的路由与导航。
- Windows 便携版名称、版本、窗口尺寸和打包配置。
- 水瓶设置菜单、UI 缩放、GitHub Release 检查和 EXE 自更新。
- EXE 同级 `data` 目录的便携数据读写。
- 便携版 README、Release Notes 和打包脚本。

现有同步入口：

```powershell
cd C:\Users\Administrator\Desktop\epic7-calc
powershell -ExecutionPolicy Bypass -File .\scripts\sync-calculator-from-e7-tools.ps1
```

该脚本采用白名单同步。不要用整个 `src` 或 `public` 目录覆盖精简版。

当用户明确要求同步桌面缩放和窗口记忆时，使用 `-IncludeDesktopDisplay` 额外同步缩放、窗口布局/状态模块、测试和缩放控件。`App.tsx`、导航、更新器与桌面CSS仍由Windows版自行集成；紧凑边距按可用容器百分比计算，不能以缩放比例的倒数再次扩宽原生WebView页面。关闭计算器局部缩放，避免叠加两次。Windows正式包须运行 `npm run test:native-zoom` 检查真实内容边界，网页CSS zoom或仅窗口恢复测试不能替代。本同步开关不能用于手机版。

### epic7-calc-mobile

手机版自行保留：

- 手机端折叠式攻击方/防守方布局与抽屉导航。
- Android 安全区域、触控交互、返回键和响应式样式。
- Android 应用私有目录的数据读写。
- Android 签名、包名、图标、权限、APK/AAB 和应用商店更新配置。
- 截图识别占位入口；第一版不打包 OCR。

Windows 专属实现不能同步到手机版：PowerShell/ZIP 自更新、EXE 同级数据目录、Windows OCR、桌面窗口定位和桌面 DPI 缩放。

手机版使用 `scripts/sync-mobile-from-e7-tools.ps1` 白名单同步共享业务模块，不能直接复制整个桌面仓库。`CalculatorWorkspace.tsx` 中的通用移动折叠挂点已回填主仓库；具体移动视觉由手机版的 `mobile.css` 负责。

当用户指定“只更新计算器的某个角色和神器”时，只合并这些条目及必要的公式、字段和素材，不能运行全量白名单覆盖。共享计算器同时含界面行为，须保留手机版原有缩放 effect、事件监听和表单交互；桌面新缩放参数及生命周期改动也不能随该文件进入手机包。2026-10-14 手机版已恢复本次同步前的界面基准，仅合并梅铃与火龙宝石；后续同步应以此范围检查，而非再次直接覆盖整个共享文件。

## “更新版本”的默认授权流程

2026-12-14用户明确约定：以后说“更新版本”，默认要求把当前已确认的共享改动同步至Windows和安卓、升级版本号、验证、打包、更新GitHub源码并发布正式Latest Release。无需再逐步询问是否同步/上传；若当次明确要求“先不上传”“只改e7-tools”等，按当次范围执行。

- e7-tools升级本地EXE版本；epic7-calc与epic7-calc-mobile分别升级版本（Android versionCode递增）。
- 完成本文规定的白名单同步和平台/个人数据保护，再测试与构建；Windows验证实际EXE/原生缩放，Android验证响应式、原签名、包名、ABI和对齐。
- 只向各自仓库推送已审核范围的源码，发布EXE/仅EXE的ZIP/APK及SHA256；远端附件重新下载校验。e7-tools当前Git remote仍指向精简版，不能把主项目全量源码推送到该remote。
- 保留个人别名、装备配置、计算配置与平台外壳；不把个人data打进公开包，不自动创建新签名。
- 确保本地常用EXE已替换；不强关运行中的旧窗口。同步版本/提交/哈希/验证结果写入开发进度，若有无法完成的步骤明确记录，不宣称全部发布完成。

## 每次修改后的固定流程

1. 在 `e7-tools` 完成共享逻辑或数据修改。
2. 在 `e7-tools` 运行相关测试和生产构建。
3. 执行 `epic7-calc` 的白名单同步脚本。
4. 检查下游差异，确认没有带入图鉴、爬虫或主仓库外壳。
5. 在 `epic7-calc` 重新运行测试和构建；发布时单独提升它的版本号并打包。
6. 手机版建立后执行对应白名单脚本，并在 Android 紧凑宽度下测试，再生成 APK/AAB。
7. 在 Release Notes 中注明本次同步的主仓库改动。

三个项目的版本号可以独立增长，但每个下游 Release 必须记录同步自哪个 `e7-tools` 提交或日期。不要通过强行保持相同版本号来判断代码是否已经同步。

## 同步时禁止覆盖

- 下游的 `package.json`、锁文件版本号和 `src-tauri/tauri.conf.json`。
- 下游的 `App.tsx`、导航、平台设置页和更新器。
- Android/Windows 各自的 Rust 平台实现和打包配置。
- 用户运行目录中的 `data/profiles.json`、`data/build-presets.json`、`data/aliases.json`。
- 签名证书、密钥、GitHub Token 或其他秘密文件。

例外：用户明确要求“以 e7-tools 当前别名/装备预设覆盖其他版本”时，使用 e7-tools 实际运行目录中的 aliases.json、build-presets.json 生成版本快照，不以 src/data 默认别名表代替个人数据。下游必须先备份旧文件，再执行一次性原生迁移；每次获得明确的新同步授权才提升 seed revision，相同 revision 重开不能重置后续用户编辑。profiles.json 和平台设置仍保留。2026-10-19 实现见 src-tauri/src/user_data_seed.rs，主项目自身不调用覆盖。

## 后续 Codex 接手规则

### 公开分享包与个人数据

公开分享的 Windows 便携压缩包默认只包含已验证 EXE，不包含运行目录 data/，其中 aliases.json、build-presets.json、profiles.json 是程序自动保存的个人别名、装备配置和计算器配置；没有这些文件时程序可自行生成。图鉴和内置推荐预设已嵌入 EXE，不依赖个人 data 文件发布。

解压到旧目录并替换同名 JSON 会覆盖收件人的设置。另须区分“ZIP 带入文件”和“程序内置首次迁移”：2026-10-19 为用户自己的下游同步内置的一次性快照，不会因 ZIP 去掉 data 而失效。2026-11-05 同步后的 Windows 0.1.21 / Android 0.1.11 已退役该原生迁移，删除旧快照嵌入及启动安装调用；缺失的文件由既有前端存储流程自行创建，已有 JSON 与浏览器本地设置保持原有优先级。e7-tools 自身也未启用该下游迁移。用户自己的数据同步与公开发行包应分别处理，不再把作者个人 JSON 放进公开 EXE/APK。两个新包已按用户后续授权发布到 GitHub，远程附件 SHA256 与已验证本地包一致。

开始涉及 Epic7 计算器的任务时，先确认目标仓库。如果修改属于共享计算、角色、神器、装备或预设逻辑，则默认在 `e7-tools` 先实现，并在完成前检查是否需要同步到 `epic7-calc` 和 `epic7-calc-mobile`。如果只属于平台界面、更新、存储或打包，则只修改对应下游，不反向污染主仓库。
