# 项目文档

给下一位接手的人（或下一轮对话的助手）看的入口。先读这一页，再按需点进具体记录。

## 接手须知（13 条）

1. 仓库在 `E:\Github\InkStain-S-Blog`，线上主域名 `https://inkstain.top`（Vercel）。
2. 构建直接 `pnpm build`（pnpm 11 的 `allowBuilds` 已配好；早期 `ERR_PNPM_IGNORED_BUILDS` 已解决）。
3. 推送直接 `git push origin main`（wincred 凭据助手已配）。网络抽风把 github.com 解析到 IPv6 导致 TLS 重置时，开后台循环重试即可（详见[开发手册](开发手册.md)第 4 节）。**旧的 `scratch/push.py` 已废弃**——scratch 目录 24 小时会被清理。
4. 本机 `python3` 是坏的，脚本一律 `E:/Environment/Python3.12/python.exe`。
5. `.card` 在主题里是 `position: absolute`，内容页写 `card relative w-full`。
6. 站点配置就是 `src/config/site-content.json`，`SiteContent` 类型由它推导，加字段直接改 JSON。
7. 主题色是运行时写进 `:root` 的内联变量，CSS 类要覆盖必须 `!important`。
8. 导航卡位置由「拼贴中心」驱动，会随浏览器缩放漂移；杂志式首页与它共用同一套公式（见记录第三节第 4 条）。
9. 评论有两套：Gitalk（需 GitHub 登录）+ 匿名评论（GitHub Issues 当队列，`kind=article`）。
10. 保存即见：文章与配置都推 Git，前端走 GitHub raw，不等 Vercel 重新部署。
11. **玻璃材质统一走 `glass-1 / glass-2 / glass-overlay`**（定义在 `globals.css`，参数在 `theme.css` 与 `html.sepia`）。别再加 `bg-card + border + shadow-md` 的手写组合，那套在亮色主题里等于没有边界（`--ink-border` 就是 `#fff`）。
12. **卡片圆角走变量**：`.card` 用 `border-radius: var(--card-radius, 40px)`；内容页加 `.card-content`（20px），首页拼贴卡不加。在 `@utility` 里写死的圆角/内边距压不住 className。
13. 文章页不渲染全站顶部进度条（有目录进度），列表页才有；阅读位置存 `localStorage: inkstain:reading-anchor`，快捷键 `J` / `K` 切上下篇。

## 记录索引

- [开发手册](开发手册.md) —— **先读**。开发路径 / 现状快照 / 内容与代码更新方法 / 凭据地图与轮换 / 已知坑速查。
- [2026-12-20 玄玉鎏金 UI 重写](2026-12-20-玄玉鎏金UI重写.md) —— 中式液态玻璃设计系统；导航/控制坞/首页卷首/列表/阅读器/写作台/弹层/表单全量重写，保留墨潮背景与乐器音效。
- [2026-12-20 墨潮视觉与交互音效](2026-12-20-墨潮视觉与交互音效.md) —— WebGL 动态背景、三主题材质升级、首页编辑感动效、控制坞、首访墨幕、Web Audio 与 8 个古筝/琵琶/二胡/笛子/锣交互音效。
- [2026-12-20 重构与打磨记录](2026-12-20-重构与打磨记录.md) —— 共享 UI 壳与状态组件、外围页面重构、相册舞台、播放器、评论/留言校验、正文排版与首页水合修复。
- [2026-10-31 迭代记录](2026-10-31-迭代记录.md) —— v3 四批改动（信息架构 / 搜索阅读 / 视觉系统 / 写作运维）+ 匿名评论 + 缩放偏移与 Gitalk 多域名登录修复；含决策、坑、待办、文件地图。
- [2026-10-31 外观与易用性迭代记录](2026-10-31-外观与易用性迭代记录.md) —— 目录进度与相关文章、玻璃材质分级（渐变描边 + 内高光 + 双层投影）、骨架屏 / 空状态 / 阅读位置记忆 / J-K 快捷键；含「`inset 0 0 20` 缺单位」等 8 个坑。第四轮补：`--elev-1..4` 阴影、灯箱翻图、抽屉下滑、缺图占位，以及 **10 篇正文 20 处 Markdown 标记解析失败**的根因（CommonMark 定界符规则）与修法对照表。

## 速查

| 事项            | 位置                                                                                 |
| --------------- | ------------------------------------------------------------------------------------ |
| 内容体检        | `/admin/health`（数据来自构建期生成的 `/search-index.json`）                         |
| 评论 / 留言审核 | 页脚「审核」                                                                         |
| 搜索索引生成    | `node scripts/build-search-index.mjs`（`prebuild` 自动跑）                           |
| 写作页          | `/write`（草稿 800ms 防抖存 localStorage：`ink-write-draft`）                        |
| 阅读偏好        | `localStorage: inkstain:reading-prefs`                                               |
| 阅读位置        | `localStorage: inkstain:reading-anchor`（按 slug 存章节 id，目录里出现「上次读到」） |
| 材质参数        | `theme.css` 的 `--glass-*`（亮/暗）+ `globals.css` 的 `html.sepia`（纸色）           |
| 主题            | `localStorage: ink-theme`（light / sepia / dark）                                    |
| 部署状态        | GitHub API `deployments?per_page=3` → `/{id}/statuses`                               |

## 已知待办

- Gitalk 多域名登录：代码已完成；回调地址需在 GitHub OAuth App 里登记 `https://inkstain.top/gitalk-callback`（网页才能改，REST 一律 404），登记后在已登录状态下实机验证一次。
- `bjwx10` 缺本地图片（原图丢失），待决定删引用或补图——体检页唯一一项。
- ~~`GITALK_CLIENT_SECRET` 尚未配到 Vercel~~ **已完成**（2026-11-26 核实：Vercel 项目 env 里 `GITALK_CLIENT_SECRET` 已有三个 target；同批确认在配的还有 `GUESTBOOK_ADMIN_KEY` / `GUESTBOOK_TOKEN`）。
- 站内约 40 处手写 `shadow-*`（按钮、输入框这类小元素）未收敛进材质表；`glass-gloss` 悬停光泽只做了目测验证。
- 灯箱触屏翻图/捏合缩放已接线，但当前内容库缺少可用的双图正文样本，待补图后做真机复验。
- 交互音效已换成真实中国乐器录音版本（`scripts/audio/README.md`、`CREDITS.md`）；自动化只能验证文件、时长、峰值、响度、许可与加载，最终音色偏好仍待真实扬声器复听确认。
