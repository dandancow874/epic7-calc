# Epic7 Damage Calc Desktop

一个基于 Windows 的 Epic Seven 伤害计算器 / 速度推算工具。  
项目以 [tyopoyt/epic7-damage-calc](https://github.com/tyopoyt/epic7-damage-calc) 的数据与计算逻辑为基础，重新整理为 React + Tauri 的桌面便携版。

> 非官方粉丝工具。Epic Seven 及相关游戏素材版权归 Smilegate / STOVE 所有。

## 功能

- 伤害计算：攻击方、防守方、神器、技能等级、Buff / Debuff、角色特性等
- 技能伤害拆分：直伤、激爆、DoT、神器追加伤害等
- 追加来源显示：支持 DoT、追伤类神器、角色护盾值等独立显示
- 装备套装：支持愤怒套、热情套装、穿透套、激流套、追击套等伤害相关套装
- HP 相关特性：使用施法者最大生命的角色/神器特性会自动显示最大生命增加与余香
- 速度推算：通过开局 CR 与我方速度推算敌方速度范围
- 截图识别：粘贴行动条截图，自动识别 CR 数值
- 角色别名：可手动编辑角色别名，搜索时生效
- Profile 自动保存：攻击方和防守方分别保存角色数值
- 便携数据：Windows exe 会在程序旁边读取/保存 `data` 文件夹
- 界面缩放：按住 `Ctrl` + 鼠标滚轮缩放，`Ctrl + 0` 重置

## 下载 / 使用

当前便携版 exe 位于：

```text
release/Epic7 Damage Calc Portable.exe
```

运行后会在 exe 旁边使用：

```text
release/data/
```

常见数据文件：

```text
release/data/aliases.json   # 用户本地别名覆盖
release/data/profiles.json  # 用户本地角色数值与神器保存
```

如果你只是修改默认别名并希望打包给别人使用，请改：

```text
src/data/aliases.json
```

这个文件会作为源码默认别名库一起发布。

## 开发环境

需要安装：

- Node.js
- Rust / Cargo
- Windows WebView2 Runtime

安装依赖：

```bash
npm install
```

启动网页开发预览：

```bash
npm run dev
```

打开：

```text
http://127.0.0.1:5174
```

## 打包 Windows exe

只生成可运行 exe：

```bash
npx tauri build --no-bundle
```

生成位置：

```text
src-tauri/target/release/app.exe
```

如果需要放到便携发布目录，可以复制为：

```text
release/Epic7 Damage Calc Portable.exe
```

完整生成安装包：

```bash
npm run tauri -- build
```

## 数据更新

英雄、神器与计算公式由 E7 Tools 维护。使用 `scripts/sync-calculator-from-e7-tools.ps1` 同步后重新打包，保留本地个人配置。

## 发布便携版

推荐在 GitHub Releases 中发布 zip，而不是把 exe 提交到源码仓库。

zip 内容建议：

```text
Epic7 Damage Calc Portable.exe
data/
  aliases.json
```

其中 `data/aliases.json` 可以放整理好的默认别名；`data/profiles.json` 不建议发布，因为它通常是个人角色数值配置。

## 不要上传到 GitHub 的内容

这些目录/文件是本地缓存、构建产物或个人运行数据，不建议提交：

```text
node_modules/
dist/
release/
src-tauri/target/
test-screenshots/
preview*.png
*.log
```

项目 `.gitignore` 已经排除了这些内容。

## 项目来源与许可

本项目基于 / 参考：

- [tyopoyt/epic7-damage-calc](https://github.com/tyopoyt/epic7-damage-calc)

原项目 `package.json` 标注 license 为 `ISC`。如果你公开发布本仓库，请保留来源说明与许可证声明。

Epic Seven、英雄头像、技能图标、神器图标等游戏素材版权归原权利方所有。本项目仅用于学习、研究和玩家自用，不代表官方。

## 后续计划

- 将 assets 改为运行时读取，支持 exe 旁边 `data/assets` 热更新
- 优化 CR 截图识别速度
- 进一步完善 profile 管理
- 支持更多伤害来源的拆分显示

## Gitee 国内下载

已配置 [Gitee 国内镜像](https://gitee.com/deathdick/epic7-calc)，镜像无匹配包时使用 GitHub。如需换仓库，在项目根目录的 `gitee-repository.txt` 只填一行 `用户名/epic7-calc`，重新构建客户端。不要填写令牌或完整网址。留空关闭国内渠道。

在两个平台发布同一份 `Epic7.Damage.Calc.Portable_vX.Y.Z.zip`，标签使用 `vX.Y.Z`，替换为实际版本。确认附件可匿名下载。客户端只展示最新可用版本对应的渠道，镜像落后时不提供旧包。
