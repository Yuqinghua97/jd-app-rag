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
│   ├── assets/
│   │   ├── css/yuqinghua.css  # 全站唯一公共样式（姓名全拼命名）
│   │   ├── js/app.js       # 公共脚本（含挂件白名单注入）
│   │   ├── js/ai-widget.js # ★ 悬浮可拖动 AI 客服挂件
│   │   └── js/knowledge.js # ★ 知识库上传/列表/删除
│   └── data/               # 商品/分类/购物车等 JSON
├── backend/                # 中间层：Node.js + Express，RESTful+MVC 风格，端口 8419
│   ├── server.js           # 入口：静态托管 + /api 路由 + 日志
│   ├── .env                # 密钥与模型配置（不提交）
│   ├── .env.example
│   ├── config/             # 环境配置加载
│   ├── routes/             # auth / products / categories / admin / ai / kb / session
│   ├── services/           # llm（模型转发）、rag（切分/向量化/检索）、context
│   ├── db/                 # SQLite 连接、建表、种子数据（路径 A 真实数据库）
│   ├── store/              # SQLite 存储层（会话/消息/知识库/向量）
│   ├── utils/              # 统一响应格式、认证工具
│   ├── data/               # 运行时数据（不提交）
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
| 数据层 | 用户/商品/分类/订单/会话/消息/文档/向量持久化 | **路径 A：SQLite 真实数据库**（`backend/data/jd.sqlite`，Node 内置 `node:sqlite`，零额外安装）；`24002120419-于清华-database.md` 提供可重建 SQL |

## 三、命名约定

- **文件名**：页面一律小写英文，多词用短横线（`index.html`、`detail.html`、`knowledge.html`）；公共样式唯一，命名为姓的全拼 `yuqinghua.css`；脚本放 `assets/js/`，图片放 `assets/images/`。
- **class / id**：以姓的拼音 `yu` 开头，采用 BEM 形式 `yu-块__元素--修饰`（如 `yu-phone`、`yu-tabbar`、`yu-feed__item`、`yu-cat__side-item`）。
- **JS 变量 / 函数**：公共函数以 `yu` 开头（`yuApi`、`yuToast`、`yuFetch`、`yuSaveAuth`），页面私有变量语义化小驼峰（`curCat`、`pageSize`）。
- **数据库表名**：一律 `yu_` 前缀（`yu_users`、`yu_products`、`yu_kb_documents`），字段使用下划线命名。
- **接口路径**：统一 `/api/` 前缀，资源名小写复数（`/api/products/list`、`/api/admin/users`）。

## 四、接口与文档约定

- 统一响应 `{ "code": 0, "msg": "ok", "message": "ok", "data": {} }`，`code=0` 成功，非 0 失败；分页统一 `{ total, page, size, list }`。
- 接口变更追加到根目录 `24002120419-于清华-interface.md`；数据库变更更新根目录 `24002120419-于清华-database.md`，并运行 `cd backend && node scripts/export-schema.js` 重新导出 `24002120419-于清华.sql`；每次向 AI 发开发指令后，向根目录 `24002120419-于清华-prompt.md` 追加「时间 | 提示词全文 | 大模型名称」。

## 五、代码风格约定

- 缩进 2 个空格；语句以分号结尾；字符串统一单引号；页面脚本使用 ES5 兼容写法（`var` + `function`），确保移动端浏览器兼容。
- 每个文件头必须写注释：`学号：24002120419　姓名：于清华　时间：2026-12-08`；页面 `<title>` 含姓名与学号。
- 公共逻辑（接口封装、Toast、Tab、轮播、返回顶部、页脚、悬浮 AI 挂件）统一放 `assets/js/app.js`，页面内只写本页交互，避免重复。
- 禁止使用 CDN 与外部字体：图标用内联 SVG，图片用本地 SVG/PNG，字体用系统字体栈。
- 每页包含「页头 / 主体 / 页脚」三部分，页脚由公共脚本统一注入。

## 六、安全约定

- 用户密码使用 `crypto.scryptSync` 加盐哈希后存入 `yu_users`，严禁明文；登录 token 存 `yu_tokens` 表，后台接口用 `Authorization: Bearer` 校验。
- API Key 仅允许出现在 `backend/.env`，**严禁**出现在 `frontend/` 或任何提交记录中；`.env` 已加入 `.gitignore`。
- 前端所有请求与响应均 `console.log` 输出；后端将请求体与模型响应打印到终端，便于取证。

## 七、启动方式

```bash
cd backend
npm install      # 安装 express / dotenv / cors / multer / pdf-parse
npm start        # 启动后端，同时托管前端
```

浏览器访问：<http://localhost:8419/index.html>
