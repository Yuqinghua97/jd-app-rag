# 京东 APP 仿站（手机端 H5）+ LLM 应用设计（RAG 知识库问答）

> 大连东软信息学院《高级网页设计 I》作品
> 作者：于清华　学号：24002120419

本项目在「京东 APP 手机端仿站」基础上，按《LLM 应用设计》实验要求，新增了一套
**基于 RAG（检索增强生成）的智能客服问答系统**：支持上传本地 TXT / MD / PDF 构建专属知识库，
在首页、商品详情等页面以**可拖动的悬浮圆形 AI 小球**形式随时发起问答，回答基于私有知识库并标注引用来源。

---

## 一、选题说明

| 项目 | 内容 |
|------|------|
| 作品名称 | 京东 APP 手机端仿站 + 基于 RAG 的知识库智能客服 |
| 运行端 | **移动端 H5**（414px 手机画布，Flex / Grid 自适应） |
| 后端路径 | **路径 A**：Node.js + Express 自建后端 + MySQL 真实数据库 |
| 技术选型 | 前端原生 HTML5 / CSS3 / JavaScript；后端 Node.js + Express（RESTful+MVC）；数据库 MySQL 8.0+（mysql2）；大模型硅基流动 `DeepSeek-V4-Flash` + `BAAI/bge-m3` |
| 选题综述 | 在京东 APP 仿站基础上叠加 LLM 应用：本地知识库文件上传 → 解析切分 → 向量化 → 检索增强问答，由可拖动的悬浮 AI 小球承载 |

---

## 二、项目介绍

前端使用**原生 HTML + CSS + JavaScript**（无第三方框架、无 CDN），仿照京东 APP 手机端界面，
含首页、分类、商品详情、我的、购物车、消息、逛视频、后台管理等页面；所有图标使用内联 SVG，
商品图片使用本地 SVG 占位图，不依赖网络资源。

AI 部分采用**前后端分离**架构：Node.js + Express 中间层屏蔽 API Key 并解决跨域，调用硅基流动
（SiliconFlow）的 `chat/completions` 与 `embeddings` 接口，实现知识库解析、向量化、检索与流式问答。

---

## 三、技术架构

| 项目 | 说明 |
|------|------|
| 前端 | 原生 HTML5 / CSS3 / JavaScript |
| 后端 | Node.js + Express（RESTful+MVC，端口 8419），dotenv 管理配置，cors 开放课程作业跨域访问 |
| 数据 | **路径 A：MySQL 8.0+ 真实数据库**（默认库名 `yqh_jd`，通过 mysql2 连接）；商品/分类/用户/订单与 RAG 会话、知识库、向量全部入库 |
| 大模型 | 对话：`deepseek-ai/DeepSeek-V4-Flash`；向量化：`BAAI/bge-m3`（1024 维） |
| 图标 | 内联 SVG，无字体图标依赖 |
| 第三方库（前端） | 无 |

目录结构：

```
项目根/
├── frontend/              # 前端页面（后端 express.static 托管）
│   ├── index.html         # 首页（悬浮 AI 小球）
│   ├── detail.html        # 商品详情（悬浮 AI 小球）
│   ├── list.html          # 分类列表（Flex + Grid，悬浮 AI 小球）
│   ├── search.html        # 搜索（悬浮 AI 小球）
│   ├── profile.html       # 个人中心（悬浮 AI 小球）
│   ├── cart.html          # 购物车（悬浮 AI 小球）
│   ├── knowledge.html     # ★ 知识库管理（上传/列表/删除，RAG 必做）
│   ├── css/
│   │   └── yuqinghua.css # 全站唯一公共样式（姓名全拼命名）
│   ├── js/
│   │   ├── app.js        # 公共脚本与接口封装
│   │   ├── ai-widget.js  # ★ 悬浮可拖动 AI 客服挂件
│   │   └── knowledge.js  # 知识库管理交互
│   ├── images/           # 本地 SVG/PNG 图标与插画（无外链）
│   ├── fonts/            # 字体目录（系统本地字体栈）
│   └── data/             # 商品/分类/购物车等 JSON
├── backend/                # 后端中间层
│   ├── server.js           # 入口：托管前端 + /api 路由 + 日志
│   ├── .env / .env.example # 密钥配置（.env 不提交）
│   ├── config/ routes/ services/ db/ store/ utils/
│   ├── scripts/            # 数据库导出、接口自测脚本
│   └── uploads/            # 上传临时目录（不提交）
├── docs/                   # 原型稿、测试截图与交付证据
├── 24002120419-于清华-prompt.md     # 提示词工程记录（根目录）
├── 24002120419-于清华-interface.md         # 接口文档（请求参数 + 响应示例）
├── 24002120419-于清华-database.md          # 数据库文档（ER、表结构、测试数据与重建说明）
├── 24002120419-于清华.sql              # 数据库导出文件（建表 + 测试数据，可直接重建）
├── AGENTS.md               # 开发约定
└── README.md
```

---

## 四、命名规范

- 前端 class、JS 变量与函数统一使用 **yqh_** 前缀（如 `yqh_phone`、`yqh_api`），数据库表名及字段也使用 `yqh_` 前缀。
- 后端接口统一 `/api/` 前缀，响应统一 `{ code, msg, message, data }`（code=0 成功）。
- 每个文件头注释含姓名、学号、时间；页面标题含姓名与学号。

---

## 五、环境与启动

### 环境要求
- Node.js ≥ 24
- MySQL ≥ 8.0，并确保本机 MySQL 服务已启动
- 可访问互联网（调用硅基流动 API）
- 浏览器：Chrome / Edge

### 1. 导入数据库（可选但推荐）

在项目根目录执行以下命令，或在 MySQL Workbench 中打开 `24002120419-于清华.sql` 并执行全部语句：

```powershell
mysql -u root -p --default-character-set=utf8mb4 -e "source 24002120419-于清华.sql"
```

SQL 文件会创建 `yqh_jd` 数据库、9 张 `yqh_` 数据表并写入完整测试数据。

### 2. 安装依赖并准备环境配置

```powershell
cd backend
npm config set registry https://registry.npmmirror.com
npm install
Copy-Item .env.example .env
```

编辑 `backend/.env`，填写本机 MySQL 与硅基流动配置：

```dotenv
PORT=8419
DB_HOST=127.0.0.1
DB_USER=你的MySQL用户名
DB_PASSWORD=你的MySQL密码
DB_NAME=yqh_jd
LLM_API_KEY=你的硅基流动API_KEY
LLM_BASE_URL=https://api.siliconflow.cn/v1
LLM_MODEL=deepseek-ai/DeepSeek-V4-Flash
EMBED_MODEL=BAAI/bge-m3
```

### 3. 启动后端

```powershell
npm start
```

启动成功后终端会显示：
```text
前端首页: http://localhost:8419/index.html
接口前缀: http://localhost:8419/api
对话模型: deepseek-ai/DeepSeek-V4-Flash
向量模型: BAAI/bge-m3
```

浏览器访问 <http://localhost:8419/index.html>。

> 首次启动会检查 MySQL 数据表，并在空表中写入种子数据；执行根目录 SQL 可还原本次导出的完整数据（27 件商品）。
> 测试账号：管理员 **admin / admin123**；普通用户 **demo / 123456**。后台入口 <http://localhost:8419/admin.html>。
> `.env` 同时保存数据库凭据和模型密钥，已加入 `.gitignore`，不会被提交；更换配置只需修改本机 `.env`。

---

## 六、AI 功能清单（RAG 知识库问答）

| 功能 | 说明 |
|------|------|
| 知识库文件上传 | `knowledge.html` 支持点击 / 拖拽上传 TXT / MD / PDF，显示上传进度与解析结果 |
| 文本解析与切分 | PDF 用 pdf-parse 提取文本，按字符数（默认 500，重叠 80）切分为片段 |
| 向量化与入库 | 调用硅基流动 `BAAI/bge-m3` 生成 1024 维向量，持久化存储 |
| 检索增强问答 | 提问时先检索 Top-K（默认 4）相似片段，拼入提示词再生成回答 |
| 引用来源标注 | 回答末尾标注 `[来源: 文件名]`，前端展示来源标签与相似度 |
| 流式输出 | 聊天接口支持 SSE 流式推送，逐字渲染，可中断 |
| 多轮上下文 | 会话持久化，保留最近 N 轮并按字符预算裁剪历史 |
| 悬浮可拖动挂件 | 8 个页面（首页/详情/分类/搜索/我的/购物车/逛/消息）右下角红色圆形 AI 小球，可拖动、位置记忆，点击展开聊天面板 |
| 登录注册 | 账号密码注册/登录，表单前后端双重校验，scrypt 加盐哈希，token 持久化保持登录态 |
| 后台管理 | 管理后台支持商品/分类/用户 3 个实体的增删改查、关键词搜索、分页；未登录/非管理员访问接口返回 401/403 |
| 数据可视化 | 后台仪表盘 Canvas 柱状图与分类分布，数据全部来自 `/api/admin/overview` 真实统计 |
| 安全 | API Key 仅存后端，前端不接触；前后端请求/响应均留日志 |

### 操作流程
1. 打开 <http://localhost:8419/knowledge.html>，上传知识文件（已预置「京东售后服务政策」示例）。
2. 打开首页 / 商品详情等页面，点击右下角红色 **AI 小球**（可拖动）。
3. 输入问题（如「京东自营满多少包邮？」），即可获得基于知识库的流式回答与引用来源。

### 交互与动画清单（对应评分点）

| 类型 | 位置 | 说明 |
|------|------|------|
| CSS 过渡 transition | 全站按钮、分类切换、弹窗、Tab | hover/active 颜色与位移过渡 |
| CSS 关键帧 animation | AI 悬浮球呼吸光晕、首页轮播、消息页骨架屏 | `@keyframes` 定义 |
| Canvas 动画 | 后台仪表盘柱状图 | `requestAnimationFrame` 缓动绘制，数据来自接口 |
| JS 效果 1 | AI 悬浮球 | 可拖动、位置记忆、点击展开 |
| JS 效果 2 | 分类页 | 分类切换后重新请求接口、分页（上一页/下一页） |
| JS 效果 3 | 搜索页 | 关键词搜索、销量/价格排序、分页 |
| JS 效果 4 | 登录/注册 | 实时校验、密码强度条、登录态保持 |
| JS 效果 5 | 后台管理 | 搜索、分页、弹窗增删改查 |
| JS 效果 6 | 知识库 | 点击/拖拽上传、进度条、删除 |

---

## 七、页面清单

> 前台页面共 13 个（满足「不少于 8 页」），后台管理页单独计算、不计入 8 页。

| 序号 | 页面文件 | 页面名称 | 层级 | 是否必选 | 主要功能 |
|------|----------|----------|------|----------|----------|
| 1 | index.html | 首页 | 一级 | 必选 | 导航、轮播、金刚区、推荐列表、页脚 |
| 2 | list.html | 栏目/列表页（分类） | 二级 | 必选 | 分类筛选、卡片列表、分页 |
| 3 | detail.html | 内容/详情页 | 三级 | 必选 | URL 传参 id、详情内容、相关推荐 |
| 4 | login.html | 登录页 | — | 必选 | 表单校验、登录接口、登录态保持 |
| 5 | register.html | 注册页 | — | 必选 | 表单校验、注册接口、密码加密 |
| 6 | profile.html | 个人中心（我的） | — | 必选 | 用户信息、收藏、设置、退出登录 |
| 7 | search.html | 搜索结果页 | — | 自选 | 关键词搜索、销量/价格排序、分页 |
| 8 | cart.html | 购物车 | — | 自选 | 商品数量增减、删除、结算栏 |
| 9 | explore.html | 逛（视频流） | — | 自选 | 全屏视频流、点赞收藏、悬浮 AI 小球 |
| 10 | message.html | 消息 | — | 自选 | 消息分类、Tab 切换 |
| 11 | seckill.html | 京东秒杀 | — | 自选 | 倒计时、秒杀商品列表 |
| 12 | tejia.html | 特价 | — | 自选 | 横滑卡片、返券信息 |
| 13 | knowledge.html | 知识库管理（RAG） | — | 必做 | 文件上传、解析、列表、删除 |
| 14 | admin.html | 后台管理 | 后台 | 单独计算 | 3 实体 CRUD、搜索、分页、仪表盘图表 |

---

## 八、文档与证据

- 接口文档：`24002120419-于清华-interface.md`（根目录，含请求参数与响应示例）
- 数据库文档：`24002120419-于清华-database.md` + `24002120419-于清华.sql`（根目录，建表 + 测试数据，可重建）
- 提示词工程记录：`24002120419-于清华-prompt.md`
- 开发约定：`AGENTS.md`
- 后端终端会打印每次请求体与模型响应，浏览器控制台会打印请求与响应，便于取证截图。

---

## 九、Git 托管说明

本地仓库已完成 `git init`，并按功能分次提交（提交信息使用 `feat:` / `fix:` / `docs:` 前缀），不做一次性提交：

```bash
git log --oneline        # 查看分功能提交记录
git remote add origin <你的仓库地址>
git push -u origin main  # 推送到远程（按需执行）
```

> 根目录 `.gitignore` 已排除 `node_modules/`、`.env`、`backend/data/`、`uploads/` 与日志，确保密钥和运行时数据不入库。

## 十、阶段 2 交付物（数据与接口设计）

| 交付物 | 文件 / 位置 | 说明 |
|--------|-------------|------|
| 数据库文档 | `24002120419-于清华-database.md` | 9 个实体、字段、主键、外键关联与 ER 图、测试数据与重建说明 |
| 建表 SQL（导出） | `24002120419-于清华.sql` | 由 `backend/scripts/export-schema.js` 从真实 MySQL 数据库导出，含完整建表语句、外键与测试数据 |
| 接口文档 | `24002120419-于清华-interface.md` | 列表/详情/搜索/登录/注册/后台 CRUD/统计，含请求参数与响应示例 |
| 接口测试脚本 | `backend/scripts/api-test.js` | 自动逐个调用 17 个用例，校验状态码与统一响应 |
| 测试结果数据 | `backend/scripts/api-test-result.json` | 每个用例的请求、响应、通过标记 |
| 测试报告 | `docs/api-test-report.html` | 可视化报告（另含 3 个分节页，便于截图） |
| 接口测试截图 | `docs/screenshots/api-test-1-front.png` 等 3 张 | 前台接口 / 认证鉴权 / 后台 CRUD |
| Postman 集合 | `backend/postman_collection.json` | 可导入 Postman / Apifox 复测 |

**验收口径**：实体 9 个（≥3）；接口 20+ 个（≥5），必含列表、详情、搜索；后台增删改查全部要求 `Authorization: Bearer` 登录且管理员角色；统一响应 `{ code, message, data }`，401/403 为 HTTP 状态码。

## 十一、阶段 3 交付物（前台页面开发）

| 交付物 | 文件 / 位置 | 说明 |
|--------|-------------|------|
| 阶段 3 报告 | `docs/stage3-report.md` | 目录结构、页面规范、还原路径、列表/详情、静态资源、表 3 交互与动画、验收自查 |
| 六个必选页面 | `frontend/index.html`、`list.html`、`detail.html`、`login.html`、`register.html`、`profile.html` | 均含页头/主体/页脚、viewport、统一外部 CSS、文件头姓名学号 |
| 公共样式 | `frontend/css/yuqinghua.css` | 全站唯一 CSS（姓名全拼命名），Flex/Grid、动画关键帧 |
| 公共脚本 | `frontend/js/app.js` | 页脚注入、轮播、Tab、返回顶部、懒加载、接口封装、登录态 |
| 页面结构规范 | `frontend/{css,js,images,fonts}` | 前后端分离，资源分类存放，全部英文命名 |
| 首页原型稿 | `docs/prototype-index.html` | 自绘线框：页头 → 搜索 → 轮播 → 金刚区 → 秒杀 → 推荐流 → 页脚 |
| 页面截图 | `docs/screenshots/stage3-*.png` | 首页 / 列表 / 详情 / 登录 / 注册 / 个人中心 + 原型稿，共 7 张 |

**本阶段完成情况**：原 `category.html`、`mine.html` 已按任务书重命名为 `list.html`、`profile.html` 并全局替换引用；列表页 Flex 分栏 + Grid 三列，接入 `page/size/total` 分页；详情页通过 `detail.html?id=` 读取 URL 参数调接口；静态资源 39 个本地图片、0 个外链；JavaScript 交互效果 10 个、CSS/Canvas 动画 6 处（详见阶段 3 报告第六节）。

## 十二、阶段 4 交付物（后台管理系统与数据交互）

| 交付物 | 文件 / 位置 | 说明 |
|--------|-------------|------|
| 阶段 4 报告 | `docs/stage4-report.md` | 登录注册、鉴权拦截、3 实体 CRUD、仪表盘、验收自查 |
| 登录 / 注册页 | `frontend/login.html`、`register.html` | 正则校验（用户名/密码/手机号/协议），token 存 localStorage，scrypt 密码加密 |
| 认证接口 | `backend/routes/auth.js` | register / login / me / logout，token 存 `yqh_tokens` |
| 后台鉴权 | `backend/utils/auth.js`、`frontend/js/app.js` | `yqh_authRequired`/`yqh_adminRequired` 返回 401/403；`yqh_api` 全局 401 拦截并跳转登录页 |
| 后台管理页 | `frontend/admin.html` | 仪表盘 + 商品/分类/用户三实体列表、搜索、分页、新增、编辑、删除 |
| 统计接口 | `GET /api/admin/overview` | 商品/分类/用户/订单/销售额、近 7 日订单、分类分布，均为数据库真实统计 |
| 操作截图 | `docs/screenshots/stage4-*.png` | 401 响应、鉴权跳转、仪表盘、三实体列表、新增/编辑/删除成功，共 10 张 |

**本阶段完成情况**：后台页面加载即校验 token 与管理员角色；管理接口统一 `Bearer` 鉴权，未登录返回 HTTP 401；前端 `yqh_api` 对 401 做统一拦截并携带 `redirect` 返回来源页；商品/分类/用户三实体均支持列表、搜索、分页与增删改，字段覆盖前台列表与详情内容；仪表盘柱状图与分类分布数据全部来自 `/api/admin/overview`，未写死任何数值。

## 十三、阶段 6 交付物（自查、兼容性测试与发布）

| 交付物 | 文件 / 位置 | 说明 |
|--------|-------------|------|
| 发布链接 | <https://github.com/Yuqinghua97/jd-app-rag> | GitHub 公开仓库，main 分支，提交粒度与功能对应、message 规范 |
| 阶段 6 报告 | `docs/stage6-report.md` | 功能自查、兼容性测试记录、问题修复记录 |
| 兼容性截图 | `docs/screenshots/stage6-*.png` | Chrome/Edge × 320/375/414/768/1440 视口，共 17 张 |
| 修复记录 | `docs/stage6-report.md` 第四节 | 后台窄屏表格溢出、320px 分页换行、清理一次性脚本 |

**本阶段完成情况**：对照评分标准逐项自查（详情页 URL 传参、未登录拦截、图表数据来源、无 CDN 引用、无多余文件与 node_modules）全部通过；Chrome 127 与 Edge 158 下 5 种视口 66 次页面加载，横向溢出、控制台错误、资源失败均为 0；修复后台窄屏溢出与分页换行问题，清理根目录冗余脚本，项目已公开推送至 GitHub。

## 十四、阶段 7 交付物（开发过程记录与演示视频）

| 交付物 | 文件 / 位置 | 说明 |
|--------|-------------|------|
| 提示词记录 | `24002120419-于清华-prompt.md`（根目录） | 15 条，含时间、大模型、提示词全文 |
| 接口文档 | `24002120419-于清华-interface.md`（根目录） | 全部接口的请求参数与 JSON 响应示例、错误码 |
| 数据库文档 | `24002120419-于清华-database.md`（根目录） | ER 图、9 张表字段、测试数据说明与重建步骤 |
| 数据库导出文件 | `24002120419-于清华.sql`（根目录） | 9 张表的完整建表语句、索引、外键及测试数据，可直接重建 |
| 演示视频脚本 | `docs/demo-script.md` | 1–3 分钟分镜、旁白、录制与提交清单（视频需本人录制） |
| 阶段 7 报告 | `docs/stage7-report.md` | 源码自查、数据库重建验证、视频准备说明 |

**本阶段完成情况**：仓库约 3.9 MB，无 `node_modules` 与 `.env`；提示词记录、接口文档、数据库文档（含导出文件）已统一放到根目录；`24002120419-于清华.sql` 在空库重建后 9 张表与源库行数完全一致，测试账号可登录；演示视频脚本与逐段旁白已就绪，按任务书要求由本人出镜/配音、一镜到底录制。
