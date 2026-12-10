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

> 以下参数逐项对照当前源码整理。CSS 未显式填写 `timing-function` 时，按规范使用浏览器默认 `ease`；`setInterval` 的切换间隔、`setTimeout` 的延迟与单次动画时长分开说明；接口请求和文件上传没有虚构固定时长。

#### 1. 已实现动画：触发条件、时长、缓动与关键代码

| 编号 | 动画与位置 | 触发条件 | 时长 / 周期 | 缓动 | 关键代码与源码 |
|------|------------|----------|-------------|------|----------------|
| A1 | Toast 淡入淡出 | 调用 `yqh_toast()`；默认展示 1800ms 后移除 `yqh_is-show` 显示类 | 单次淡入、淡出各 250ms | 默认 `ease` | `opacity:0; transition:opacity .25s`；`yuqinghua.css` L187-L193、`app.js` L95-L108 |
| A2 | 分页按钮按压与 hover | 按下按钮缩放至 `.96`；hover 改文字和边框颜色 | 200ms | `ease` | `transition:all .2s ease; transform:scale(.96)`；`yuqinghua.css` L201-L208 |
| A3 | 页脚链接颜色过渡 | 鼠标 hover 页脚链接 | 200ms | `ease` | `transition:color .2s ease`；`yuqinghua.css` L219-L220 |
| A4 | 返回顶部平滑滚动 | 首页滚动超过 200px、特价页超过 300px 显示按钮；点击按钮回到顶部 | 浏览器根据滚动距离控制，无固定 ms | 浏览器 `smooth` 算法，无 CSS 缓动值 | `scrollTo({ top:0, behavior:'smooth' })`；`app.js` L255-L267、`index.html` L508、`tejia.html` L433 |
| A5 | 购物车金额数字滚动 | 数量、勾选状态变化后重新计算总额 | 500ms | `easeOutCubic`：`1-(1-p)^3` | `yqh_countUp(yqh_el, total, 500)`；`cart.html` L167、`app.js` L211-L226 |
| A6 | 逛页金币数字滚动 | 点击金币卡片 | 700ms | `easeOutCubic`：`1-(1-p)^3` | `yqh_countUp(..., 10, 700)`；`explore.html` L216-L218 |
| A7 | 后台 Canvas 柱状图生长 | 仪表盘接口返回后绘制；增删改后重新加载仪表盘 | 700ms，逐帧重绘 | `easeOutCubic`：`1-(1-p)^3` | `yqh_frame(1-Math.pow(1-yqh_p,3))`；`admin.html` L294-L337 |
| A8 | 后台导航 hover / 选中过渡 | hover 或点击左侧导航，改变背景、文字和左边框颜色 | 180ms | 默认 `ease` | `transition:.18s`；`admin.html` L17-L20 |
| A9 | AI 悬浮球按压缩放 | 鼠标或手指按下球体，`:active` 时缩放至 `.94` | 120ms | 默认 `ease` | `transition:transform .12s; transform:scale(.94)`；`ai-widget.js` L17-L18 |
| A10 | AI 面板弹出 | 未发生拖动的点击后，面板由 `display:none` 改为 `flex` | 180ms，仅打开时执行 | `ease-out` | `animation:yqh_aiPop .18s ease-out`；`ai-widget.js` L23-L24、L153-L163 |
| A11 | AI 等待圆点闪烁 | 发送问题后显示等待节点；首个流式文本到达、请求结束或出错时移除 | 1000ms / 次，无限循环 | 默认 `ease` | `animation:yqh_aiBlink 1s infinite`；`ai-widget.js` L35-L36、L246-L272、L303-L307 |
| A12 | 逛页点赞脉冲 | 点击点赞，添加 `yqh_is-liked` 类 | 450ms / 次 | 默认 `ease` | `animation:yqh_pulse .45s`；`explore.html` L49-L50 |
| A13 | 逛页上滑提示 | 页面加载后自动运行，提示图标上浮并淡入淡出 | 1200ms / 次，无限往返 | 默认 `ease`；`alternate` | `animation:yqh_fade-up 1.2s infinite alternate`；`explore.html` L72-L73 |
| A14 | 登录协议勾选与按钮状态过渡 | 点击协议勾选框；输入内容切换登录按钮的 `yqh_is-on` 高亮类 | 勾选框 150ms，按钮 180ms | 默认 `ease` | `transition:.15s`、`transition:.18s`；`login.html` L25-L32 |
| A15 | 注册密码强度条 | 密码输入时按长度、字母数字和特殊字符计算分数 | 宽度 300ms、背景色 300ms | 宽度 `ease`；背景未指定，默认 `ease` | `transition:width .3s ease,background .3s`；`register.html` L33、L133-L140 |
| A16 | 知识库拖放区高亮 | `dragenter/dragover` 添加 `yqh_is-over`，离开或 drop 移除 | 200ms | 默认 `ease` | `transition:.2s`；`knowledge.html` L24-L25、`knowledge.js` L131-L140 |
| A17 | 知识库上传进度条 | `XMLHttpRequest.upload.onprogress` 返回新的上传百分比 | 每次宽度变化 200ms；完整上传耗时取决于网络与解析 | 默认 `ease` | `transition:width .2s` + `style.width=pct%`；`knowledge.html` L32、`knowledge.js` L94-L101 |
| A18 | 秒杀抢购进度条 | 商品渲染完成 200ms 后，把宽度从 0 改为实际百分比 | 延迟 200ms，过渡 900ms | `ease` | `transition:width .9s ease`；`seckill.html` L77、L197-L201 |

#### 2. 公共动画能力与当前挂载状态

| 能力 | 调用 / 触发方式 | 时长与缓动 | 当前状态及关键代码 |
|------|-----------------|------------|--------------------|
| 通用上浮进入 `.yqh_anim-up` | 给元素添加该类 | 450ms，`ease`，`both` 填充 | `animation:yqh_fade-up .45s ease both`；已定义但当前页面未引用；`yuqinghua.css` L180、L183 |
| 通用脉冲 `.yqh_anim-pulse` | 给元素添加该类 | 1600ms，`ease-in-out`，无限循环 | `animation:yqh_pulse 1.6s ease-in-out infinite`；已定义但当前页面未引用；`yuqinghua.css` L181、L184 |
| 通用 shimmer 关键帧 | 需要另行绑定 `animation` 才有动画 | 当前未配置时长和缓动 | `@keyframes yqh_shimmer`；仅定义关键帧，无挂载实例；`yuqinghua.css` L182 |
| 公共轮播 `yqh_initCarousel` | 调用后每 3500ms 自动切换；也支持圆点点击和位移超过 40px 的触摸滑动 | 自动切换间隔 3500ms；首页预留透明度过渡 600ms，默认 `ease` | `setInterval(..., yqh_interval || 3500)`、`transition:opacity .6s`；函数与样式已封装，但当前页面没有调用；`app.js` L228-L253、`index.html` L121-L125 |

**边界说明**：后台弹窗和通用 Tab 当前通过类或 `display/hidden` 即时切换，没有声明过渡，不应写成“200ms 弹窗动画”；消息页当前没有骨架屏实例；AI 球当前是按压缩放而非“呼吸光晕”。这些项目均不虚构动画参数。

#### 3. 报告可用的关键代码摘录

**（1）CSS 过渡：Toast 与分页按钮**

```css
.yqh_toast {
  opacity: 0;
  transition: opacity .25s; /* 未填写缓动，浏览器默认 ease */
}
.yqh_toast.yqh_is-show { opacity: 1; }
.yqh_pager__btn { transition: all .2s ease; }
.yqh_pager__btn:active { transform: scale(.96); }
```

**（2）JS 数字滚动：requestAnimationFrame + 三次方缓出**

```javascript
const yqh_p = Math.min((yqh_ts - yqh_t0) / yqh_duration, 1);
const yqh_ease = 1 - Math.pow(1 - yqh_p, 3);
yqh_el.textContent = Math.round(yqh_start + (yqh_target - yqh_start) * yqh_ease);
if (yqh_p < 1) requestAnimationFrame(yqh_step);
```

购物车传入 500ms，金币传入 700ms；公共函数未传时长时才使用默认值 900ms。

**（3）Canvas 柱状图：接口数据驱动的 700ms 生长动画**

```javascript
const yqh_anim = yqh_ts => {
  if (!yqh_t0) yqh_t0 = yqh_ts;
  const yqh_p = Math.min(1, (yqh_ts - yqh_t0) / 700);
  yqh_frame(1 - Math.pow(1 - yqh_p, 3));
  if (yqh_p < 1) requestAnimationFrame(yqh_anim);
};
requestAnimationFrame(yqh_anim);
```

`yqh_frame()` 每帧先清空画布，再按当前进度计算柱高并调用 `fillRect()`，因此柱高而非整个页面元素参与动画。

**（4）AI 面板关键帧与拖动点击判定**

```javascript
'.yqh_ai-panel{transform-origin:bottom right;animation:yqh_aiPop .18s ease-out}',
'@keyframes yqh_aiPop{from{opacity:0;transform:scale(.9)}to{opacity:1;transform:scale(1)}}',

// pointermove 中更新位置；pointerup 时保存，位移不超过 4px 才视为点击
if (Math.abs(yqh_dx) > 4 || Math.abs(yqh_dy) > 4) yqh_moved = true;
yqh_pos = yqh_setPos(yqh_ox + yqh_dx, yqh_oy + yqh_dy);
if (!yqh_moved) yqh_togglePanel();
```

拖动本身逐事件更新坐标，没有固定动画时长或缓动；面板打开才执行 180ms `ease-out` 动画，关闭是即时隐藏。

**（5）知识库上传：真实上传进度驱动，不使用模拟定时器**

```javascript
yqh_xhr.upload.onprogress = yqh_e => {
  if (yqh_e.lengthComputable) {
    const yqh_pct = Math.round(yqh_e.loaded / yqh_e.total * 100);
    yqh_progressBar.style.width = `${yqh_pct}%`;
    yqh_progressTxt.textContent = `上传中 ${yqh_pct}% …`;
  }
};
```

CSS 的 `transition:width .2s` 只让相邻百分比之间平滑变化，不能把 200ms 写成整个文件的上传耗时。

#### 4. 六组 JS 交互效果的触发与时序说明

| JS 效果 | 触发条件与关键代码 | 动画时长 | 缓动 |
|---------|--------------------|----------|------|
| AI 悬浮球拖动、位置记忆、点击展开 | `pointerdown/pointermove/pointerup`；`localStorage.setItem('yqh_ai_widget_pos', ...)` | 拖动无固定时长；展开 180ms | 拖动不适用；展开 `ease-out` |
| 分类切换与分页 | 点击分类或上一页 / 下一页后执行 `await yqh_api('/products/list?...')` 并重新渲染 | 取决于接口响应，无补间动画 | 不适用 |
| 搜索、排序与分页 | 点击搜索、回车、排序或分页后执行 `await yqh_api('/products/search?...')` | 取决于接口响应，无补间动画 | 不适用 |
| 登录 / 注册实时校验 | `input` 计算密码强度，`blur` 校验字段，提交时调用认证接口 | 强度条 300ms；接口请求无固定时长 | 强度条 `ease`；接口不适用 |
| 后台搜索、分页、弹窗 CRUD | 点击保存或删除后执行带 `method` 的 `yqh_api()`，成功后刷新列表与仪表盘 | 弹窗即时切换；图表刷新 700ms | 弹窗不适用；图表 `easeOutCubic` |
| 知识库点击 / 拖拽上传、进度与删除 | drop / 文件选择触发 XHR；`onprogress` 更新宽度；删除后重新请求列表 | 相邻进度 200ms；总上传与解析耗时动态 | 进度条默认 `ease` |

---

## 七、页面清单

> 前台页面共 13 个（满足「不少于 8 页」），后台管理页单独计算、不计入 8 页。

| 序号 | 页面文件 | 页面名称 | 层级 | 是否必选 | 主要功能 |
|------|----------|----------|------|----------|----------|
| 1 | index.html | 首页 | 一级 | 必选 | 导航、金刚区、推荐列表、页脚 |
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
| 六个必选页面 | `frontend/index.html`、`list.html`、`detail.html`、`login.html`、`register.html`、`profile.html` | 均含页头/主体/页脚、viewport、统一外部 CSS、文件头姓名学号 |
| 公共样式 | `frontend/css/yuqinghua.css` | 全站唯一 CSS（姓名全拼命名），Flex/Grid、动画关键帧 |
| 公共脚本 | `frontend/js/app.js` | 页脚注入、轮播、Tab、返回顶部、懒加载、接口封装、登录态 |
| 页面结构规范 | `frontend/{css,js,images,fonts}` | 前后端分离，资源分类存放，全部英文命名 |
| 首页原型稿 | `docs/prototype-index.html` | 自绘线框：页头 → 搜索 → 轮播 → 金刚区 → 秒杀 → 推荐流 → 页脚 |
| 页面截图 | `docs/screenshots/stage3-*.png` | 首页 / 列表 / 详情 / 登录 / 注册 / 个人中心 + 原型稿，共 7 张 |

**本阶段完成情况**：原 `category.html`、`mine.html` 已按任务书重命名为 `list.html`、`profile.html` 并全局替换引用；列表页 Flex 分栏 + Grid 三列，接入 `page/size/total` 分页；详情页通过 `detail.html?id=` 读取 URL 参数调接口；静态资源 39 个本地图片、0 个外链；JavaScript 交互效果与 CSS/Canvas 动画已在本 README 第六节列出。

## 十二、阶段 4 交付物（后台管理系统与数据交互）

| 交付物 | 文件 / 位置 | 说明 |
|--------|-------------|------|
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
| 测试记录 | `README.md` 本节 | 功能自查与兼容性测试结果见下方完成情况 |
| 兼容性截图 | `docs/screenshots/stage6-*.png` | Chrome/Edge × 320/375/414/768/1440 视口，共 17 张 |
| 问题修复记录 | `README.md` 本节 | 后台窄屏表格溢出、320px 分页换行、清理一次性脚本 |

**本阶段完成情况**：对照评分标准逐项自查（详情页 URL 传参、未登录拦截、图表数据来源、无 CDN 引用、无多余文件与 node_modules）全部通过；Chrome 127 与 Edge 158 下 5 种视口 66 次页面加载，横向溢出、控制台错误、资源失败均为 0；修复后台窄屏溢出与分页换行问题，清理根目录冗余脚本，项目已公开推送至 GitHub。

## 十四、阶段 7 交付物（开发过程记录与演示视频）

| 交付物 | 文件 / 位置 | 说明 |
|--------|-------------|------|
| 源码压缩包 | `24002120419-于清华.zip`（根目录） | 当前 MySQL 版完整源码，不含依赖、密钥和运行时数据 |
| 提示词记录 | `24002120419-于清华-prompt.md`（根目录） | 持续追加，含时间、大模型、提示词全文 |
| 接口文档 | `24002120419-于清华-interface.md`（根目录） | 全部接口的请求参数与 JSON 响应示例、错误码 |
| 数据库文档 | `24002120419-于清华-database.md`（根目录） | ER 图、9 张表字段、测试数据说明与重建步骤 |
| 数据库导出文件 | `24002120419-于清华.sql`（根目录） | 9 张表的完整建表语句、索引、外键及测试数据，可直接重建 |
| 演示视频脚本 | `docs/demo-script.md` | 1–3 分钟分镜、旁白、录制与提交清单（视频需本人录制） |

**本阶段完成情况**：最终源码包 `24002120419-于清华.zip` 按当前项目结构打包，不含 `node_modules`、`.env`、`backend/data/` 和上传临时文件；提示词记录、接口文档、数据库文档（含导出文件）已统一放到根目录；`24002120419-于清华.sql` 在空库重建后 9 张表与源库行数完全一致，测试账号可登录；演示视频脚本与逐段旁白已就绪，按任务书要求由本人出镜/配音、一镜到底录制。
