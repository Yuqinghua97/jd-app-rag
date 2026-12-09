# 阶段 6 报告 —— 项目自查、兼容性测试与发布

> 作者：于清华　学号：24002120419　时间：2026-12-09
> 项目：京东 APP 仿站（移动端 H5 + Node.js/Express + SQLite）
> 发布方式：**Git 发布（GitHub，公开仓库）**

---

## 一、项目发布

| 项目 | 内容 |
|------|------|
| 仓库地址 | <https://github.com/Yuqinghua97/jd-app-rag> |
| 可见性 | Public（公开） |
| 默认分支 | `main` |
| 提交次数 | 18 次以上（含本阶段提交） |
| 提交规范 | `feat(frontend):`、`feat(auth):`、`refactor(frontend):`、`docs(stage3~6):`、`docs:`、`fix:` 等，类型 + 范围 + 说明，粒度与功能对应 |

提交示例（`git log --oneline`）：

```
4a84dea docs: 恢复阶段3/4报告、原型稿、截图与README交付物章节
b997023 docs(stage5): 阶段5报告与LLM运行截图，补全提示词记录
d99640d feat(auth): 前端统一拦截401并支持登录后返回来源页
4d2d586 refactor(frontend): 分类/我的页重命名为 list.html/profile.html 并同步引用
5b3d557 docs(stage3): 交付阶段3报告、首页原型稿与六页截图，更新README与提示词记录
```

> 任务书要求「二选一」，本项目选择 ① Git 发布并已完成；未选择网络平台部署，原因是 SQLite 文件数据库与 LLM 密钥需常驻服务端，免费 BAAS 环境不适合直接托管。

---

## 二、功能自查（对照第八章评分标准）

| # | 检查项 | 自查方法 | 结果 |
|---|--------|----------|------|
| 1 | 详情页 URL 传参 | 分别访问 `detail.html?id=1` 与 `?id=2`，比对渲染标题 | ✅ 标题分别为「桔子姑娘大包抽纸…」「心相印 茶语丝享抽纸…」，说明按 id 请求 `/api/products/detail?id=` 并渲染（[detail.html](../frontend/detail.html#L151-L156)） |
| 2 | 未登录拦截 | 清除 localStorage 后访问 `admin.html`；直接请求管理接口 | ✅ 页面跳转 `login.html?redirect=admin.html` 并提示先登录；接口返回 HTTP 401（[app.js](../frontend/assets/js/app.js#L128-L139)、[auth.js](../backend/utils/auth.js#L46-L53)） |
| 3 | 图表数据来源 | 查看仪表盘副标题与实际数值，对照 `GET /api/admin/overview` | ✅ 页面标注「数据来源：GET /api/admin/overview」，商品 27 / 分类 8 / 用户 2 / 销售额 4801.8 与接口实时返回一致，无写死数组 |
| 4 | 无 CDN 引用 | 全量检索 `frontend/` 中 `src/href/url()` 外链；浏览器运行时统计外部资源 | ✅ 静态检索 0 条外链（SVG 中的 `xmlns="http://www.w3.org/2000/svg"` 是命名空间，不产生请求）；运行时 `performance` 外部资源数量为 **0**；字体为系统字体栈 |
| 5 | 无多余文件与 node_modules | `git ls-files` 全量核对；检查忽略规则 | ✅ 跟踪文件均为页面、脚本、资源与交付文档，无 `node_modules`、`.env`、日志、临时/备份文件；`backend/data`、`backend/uploads` 均已忽略；删除根目录 2 个引用旧路径的一次性图片生成脚本；`frontend/data/*.json` 为 `file://` 打开时的离线兜底数据，属正常功能文件 |

---

## 三、兼容性测试

### 3.1 测试环境与方法

| 项目 | 内容 |
|------|------|
| 浏览器 | Chrome 127.0.6533.73、Edge 158.0.4370.61（均 Windows 桌面版） |
| 服务 | `http://localhost:8325`（Express 静态托管 + SQLite 真实数据） |
| 视口宽度 | 320 / 375 / 414 / 768 / 1440 px（高度 896 / 900） |
| 页面 | 首页、列表、详情、登录、搜索、知识库、后台管理（需管理员登录） |
| 自动化检查 | `document.documentElement.scrollWidth` 横向溢出、控制台错误、HTTP ≥ 400 资源失败，并逐页截图 |

共执行 **2 种浏览器 × 33 个「页面 × 视口」组合 = 66 次页面加载**。

### 3.2 测试结果

| 视口 | 首页 | 列表 | 详情 | 登录 | 搜索 | 知识库 | 后台 |
|------|------|------|------|------|------|--------|------|
| 320 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 375 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 414 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 768 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 1440 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |

- 横向溢出：**0 处**（修复前后台 375px 溢出 69px，见第四节）；
- 控制台错误：**0 条**；
- 资源加载失败（404/500）：**0 个**。

显示效果摘要：

- **320 / 375**：顶部频道栏与底部 tabbar 正常固定，内容自适应；分页文字保持单行、按钮自动换行；后台侧栏收窄为图标栏，统计卡片在 320 下单列、375 下两列，表格在卡片内横向滑动，页面本身不再溢出。
- **414**：与设计稿手机画布一致，列表左右分栏 + 三列网格、详情底部操作栏位置正常。
- **768**：前台内容居中，后台侧栏图标模式、卡片两列，图表与表格完整显示。
- **1440**：前台以 414px 手机画布居中、两侧留白；后台自适应铺满，仪表盘 4 卡片一行、图表清晰。

### 3.3 截图记录

| 首页 320 | 首页 414 | 首页 1440 | 列表 320 |
|----------|----------|-----------|----------|
| ![首页320](screenshots/stage6-index-320.png) | ![首页414](screenshots/stage6-index-414.png) | ![首页1440](screenshots/stage6-index-1440.png) | ![列表320](screenshots/stage6-list-320.png) |

| 列表 1440 | 详情 320 | 详情 1440 | 登录 320 |
|-----------|----------|-----------|----------|
| ![列表1440](screenshots/stage6-list-1440.png) | ![详情320](screenshots/stage6-detail-320.png) | ![详情1440](screenshots/stage6-detail-1440.png) | ![登录320](screenshots/stage6-login-320.png) |

| 登录 1440 | 搜索 414 | 知识库 414 | 后台 375 |
|-----------|----------|------------|----------|
| ![登录1440](screenshots/stage6-login-1440.png) | ![搜索414](screenshots/stage6-search-414.png) | ![知识库414](screenshots/stage6-knowledge-414.png) | ![后台375](screenshots/stage6-admin-375.png) |

| 后台 768 | 后台 1440 | 首页 375 | 首页 768 |
|----------|-----------|----------|----------|
| ![后台768](screenshots/stage6-admin-768.png) | ![后台1440](screenshots/stage6-admin-1440.png) | ![首页375](screenshots/stage6-index-375.png) | ![首页768](screenshots/stage6-index-768.png) |

| 列表 414 |
|----------|
| ![列表414](screenshots/stage6-list-414.png) |

---

## 四、问题修复记录

| # | 问题 | 现象与定位 | 修复 | 验证 |
|---|------|------------|------|------|
| 1 | 后台窄屏横向溢出 | 375px 下页面 `scrollWidth` 比视口大 69px，商品/分类/用户表格最小宽度撑破卡片 | 为 4 个表格增加 `.yu-admin__tablewrap` 横向滚动容器；新增 ≤640px、≤480px 媒体查询（内容内边距、工具输入宽度、卡片单列） | 修复后 320/375/768 后台溢出均为 0 |
| 2 | 320px 分页文字换行拥挤 | 列表页窄屏下「第 1/1 页 · 共 1 件」被拆成三行 | `.yu-pager` 增加 `flex-wrap` 与行间距，页码文字 `white-space:nowrap` | 320px 下页码单行、按钮整齐换行 |
| 3 | 根目录冗余脚本 | `gen_images.py`、`gen_seckill_images.py` 引用早期 `WorkBuddy` 绝对路径，已无法运行且与运行无关 | 直接删除，图片资源均已提交在 `assets/images` | `git ls-files` 无脚本残留，页面图片加载正常 |
| 4 | 测试环境连接失败（非代码缺陷） | 首次自动化测试报 `ERR_CONNECTION_REFUSED` | 测试前先 `cd backend && npm start` 启动服务，确认接口 200 后再测 | 全部 66 次加载成功 |

---

## 五、本阶段产出

| 产出 | 位置 |
|------|------|
| 发布链接 | <https://github.com/Yuqinghua97/jd-app-rag>（公开，main 分支） |
| 测试记录 | 本报告第三节 + `docs/screenshots/stage6-*.png`（17 张） |
| 问题修复记录 | 本报告第四节（3 项代码/文件修复，1 项环境说明） |
| 自查记录 | 本报告第二节（5 项重点逐条核验） |
