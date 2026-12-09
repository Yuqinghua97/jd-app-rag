# agents.md — 京东仿站 LLM 应用设计（RAG 知识库问答）开发约定

> 作者：于清华　学号：24002120419
> 课程：《高级网页设计 I》—— LLM 应用设计（综合设计性实验）

## 一、目录约定

```
项目根/
├── frontend/              # 表现层：原生 HTML/CSS/JS，由 express.static 托管
│   ├── index.html         # 首页（含「智能客服」入口）
│   ├── detail.html        # 商品详情
│   ├── list.html          # 分类列表（Flex + Grid）
│   ├── search.html        # 搜索
│   ├── profile.html       # 个人中心
│   ├── cart.html          # 购物车
│   ├── knowledge.html     # ★ 知识库管理（RAG 文件上传模块，必做）
│   ├── explore / message / admin / seckill / tejia / login.html
│   ├── css/yuqinghua.css   # 全站唯一公共样式（姓名全拼命名）
│   ├── js/
│   │   ├── app.js          # 公共脚本（含挂件白名单注入）
│   │   ├── ai-widget.js    # ★ 悬浮可拖动 AI 客服挂件
│   │   └── knowledge.js    # ★ 知识库上传/列表/删除
│   ├── images/             # 本地 SVG/PNG 图片与图标
│   ├── fonts/              # 本地字体资源目录
│   └── data/               # 商品/分类/购物车等 JSON
├── backend/                # 中间层：Node.js + Express，RESTful+MVC 风格，端口 8419
│   ├── server.js           # 入口：静态托管 + /api 路由 + 日志
│   ├── .env                # 数据库凭据、密钥与模型配置（不提交）
│   ├── .env.example
│   ├── config/             # 环境配置加载
│   ├── routes/             # auth / products / categories / admin / ai / kb / session
│   ├── services/           # llm（模型转发）、rag（切分/向量化/检索）、context
│   ├── db/                 # MySQL 连接、建表、种子数据（路径 A 真实数据库）
│   ├── store/              # MySQL 存储层（会话/消息/知识库/向量）
│   ├── utils/              # 统一响应格式、认证工具
│   ├── uploads/            # 上传临时目录
│   └── scripts/            # 数据库导出、接口自测脚本
├── 24002120419-于清华-prompt.md     # 提示词工程记录（根目录）
├── 24002120419-于清华-interface.md         # 接口文档（根目录，请求参数 + 响应示例）
├── 24002120419-于清华-database.md          # 数据库文档（根目录，ER + 表结构 + 测试数据）
├── 24002120419-于清华.sql              # 数据库导出文件（根目录，可直接重建）
├── AGENTS.md
└── README.md
```

## 二、分层职责

| 层次 | 职责 | 实现 |
|------|------|------|
| 表现层 | 页面渲染、交互、消息展示、输入校验 | 原生 HTML/CSS/JS，fetch 调 /api |
| 中间层 | 保管 API Key、转发请求、跨域、统一响应、日志 | Node.js + Express + dotenv |
| 模型服务层 | 文本生成、向量化 | 硅基流动 chat/completions + embeddings |
| 数据层 | 用户/商品/分类/订单/会话/消息/文档/向量持久化 | **路径 A：MySQL 8.0+ 真实数据库**（默认库名 `yqh_jd`，使用 `mysql2` 连接）；`24002120419-于清华.sql` 与 `24002120419-于清华-database.md` 提供完整结构、测试数据和重建说明 |

## 三、命名约定

- **文件名**：页面一律小写英文，多词用短横线（`index.html`、`detail.html`、`knowledge.html`）；公共样式唯一，命名为姓的全拼 `yuqinghua.css`；脚本放 `frontend/js/`，图片放 `frontend/images/`，字体放 `frontend/fonts/`。
- **class / id**：统一以 `yqh_` 开头，采用 BEM 形式 `yqh_块__元素--修饰`（如 `yqh_phone`、`yqh_home__nav-item`），状态类使用 `yqh_is-*`（如 `yqh_is-hot`）。
- **JS 变量 / 函数**：公共变量与函数统一使用 `yqh_` 前缀（如 `yqh_api`、`yqh_authRequired`、`yqh_adminRequired`），页面私有变量采用语义化小驼峰（如 `curCat`、`pageSize`）。
- **数据库表名与字段**：统一使用 `yqh_` 前缀和下划线命名（如 `yqh_users`、`yqh_products`、`yqh_kb_documents`，字段如 `yqh_id`、`yqh_created_at`）。
- **接口路径**：统一 `/api/` 前缀，资源名小写复数（`/api/products/list`、`/api/admin/users`）。

## 四、接口与文档约定

- 统一响应 `{ "code": 0, "msg": "ok", "message": "ok", "data": {} }`，`code=0` 成功，非 0 失败；分页统一 `{ total, page, size, list }`。
- 接口变更追加到根目录 `24002120419-于清华-interface.md`；数据库变更更新根目录 `24002120419-于清华-database.md`，并运行 `cd backend && node scripts/export-schema.js` 重新导出 `24002120419-于清华.sql`；每次向 AI 发开发指令后，向根目录 `24002120419-于清华-prompt.md` 追加「时间 | 提示词全文 | 大模型名称」。

## 五、代码风格约定

- 缩进 2 个空格；语句以分号结尾；字符串统一单引号；页面脚本按指导书使用 **ES6+** 语法，优先使用 `const` / `let`、箭头函数、模板字符串、Promise 与 `async` / `await`，确保现代移动端浏览器兼容。
- 每个文件头必须写注释：`学号：24002120419　姓名：于清华　时间：2026-12-08`；页面 `<title>` 含姓名与学号。
- 公共逻辑（接口封装、Toast、Tab、轮播、返回顶部、页脚、悬浮 AI 挂件）统一放 `frontend/js/app.js`，页面内只写本页交互，避免重复。
- 禁止使用 CDN 与外部字体：图标用内联 SVG，图片用本地 SVG/PNG，字体用系统字体栈。
- 每页包含「页头 / 主体 / 页脚」三部分，页脚由公共脚本统一注入。

## 六、安全约定

- 用户密码使用 `crypto.scryptSync` 加盐哈希后存入 `yqh_users`，严禁明文；登录 token 存 `yqh_tokens` 表，后台接口用 `Authorization: Bearer` 校验。
- 数据库凭据与 API Key 仅允许出现在 `backend/.env`，**严禁**出现在 `frontend/` 或任何提交记录中；`.env` 已加入 `.gitignore`。
- 前端所有请求与响应均 `console.log` 输出；后端将请求体与模型响应打印到终端，便于取证。

## 七、启动方式

```powershell
cd backend
npm install      # 安装 express / dotenv / cors / mysql2 / multer / pdf-parse
Copy-Item .env.example .env
# 编辑 .env，填写本机 MySQL 与硅基流动配置
npm start        # 启动后端，同时托管前端
```

启动前确保 MySQL 8.0+ 服务已启动；可执行根目录 `24002120419-于清华.sql` 还原完整数据，首次启动也会在空表中写入种子数据。

浏览器访问：<http://localhost:8419/index.html>
