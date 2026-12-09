# 阶段 5 报告 —— AI 辅助开发与大模型调用

> 作者：于清华　学号：24002120419　时间：2026-12-08
> 项目：京东 APP 仿站（移动端 H5 + Node.js/Express + SQLite）
> 大模型能力：**AI 客服问答（RAG 知识库检索增强）**，服务商：硅基流动 SiliconFlow

---

## 一、规范使用 AI：提示词记录

项目根目录 [24002120419-于清华-prompt.md](../24002120419-于清华-prompt.md) 持续记录每次向 AI 发出的指令，共 **12 条**（≥10 条），每条均标明**时间、提示词全文、使用的大模型**，并额外包含系统提示词终稿、提示词优化说明、AI 生成代码的验证与修改记录（10 条）。

最近 5 条记录摘要：

| 时间 | 提示词（摘要） | 大模型 |
|------|----------------|--------|
| 2026-12-08 21:38 | 按指导书要求规划前台页面清单、编写 agents.md 命名/目录/代码风格约定、README 运行步骤并建 Git 仓库分次提交 | DeepSeek-V4.1-Flash |
| 2026-12-08 22:05 | 完成阶段 3：目录结构、六页实现、统一 CSS、列表 Flex/Grid、详情 URL 传参、本地静态资源、6 个 JS 效果与 3 处动画 | DeepSeek-V4.1-Flash |
| 2026-12-08 22:35 | 完成阶段 4：登录注册正则校验、token 持久化、密码加密、后台鉴权与 401 统一拦截、3 实体 CRUD、统计接口驱动的仪表盘 | DeepSeek-V4.1-Flash |
| 2026-12-08 22:51 | 完成阶段 5：提示词记录 ≥10 条、接入大模型能力、密钥不暴露前端、输出报告与运行/请求截图 | DeepSeek-V4.1-Flash |
| — | 其余 8 条（需求澄清、接口实测、缺陷修复）见原文件表格 | DeepSeek-V4.1-Flash |

系统提示词采用「角色设定 + 任务边界 + 兜底话术 + 输出格式 + 来源标注」结构，并记录了优化前后的对比（幻觉、冗长、不可溯源三个问题的修复），详见原文件第二、三节。

---

## 二、LLM 调用说明

### 2.1 调用目的

为仿站加入**基于知识库的智能客服**：用户点击页面右下角悬浮小球即可提问，系统先从本地知识库检索相关片段，再让大模型依据片段作答，并给出引用来源，避免模型脱离项目资料编造答案。

### 2.2 实现方式

调用链路：

```
页面悬浮挂件（ai-widget.js）
   └─ POST /api/ai/chat（stream=true，SSE）
        ├─ RAG 检索：问题向量化 → 与知识库片段余弦相似度 → Top-4
        ├─ 上下文拼装：System Prompt + 知识库片段 + 最近多轮历史
        └─ 硅基流动 /v1/chat/completions（deepseek-ai/DeepSeek-V4-Flash，流式）
             └─ 前端逐字渲染回答 + 来源标签
```

| 环节 | 实现 | 位置 |
|------|------|------|
| 悬浮挂件 | 56px 圆形球，可拖动、位置记忆；面板流式渲染、引用标签、多轮会话（localStorage 保存 sessionId） | [ai-widget.js](../frontend/assets/js/ai-widget.js#L202-L306) |
| 对话接口 | `POST /api/ai/chat`，支持 SSE 流式与非流式；空消息校验、消息截断 2000 字 | [ai.js](../backend/routes/ai.js#L33-L120) |
| RAG 入库 | TXT/MD/PDF 解析 → 按 500 字 / 80 字重叠切分 → `BAAI/bge-m3` 向量化 → 存 SQLite | [rag.js](../backend/services/rag.js#L57-L85) |
| RAG 检索 | 问题向量化后与全部片段计算余弦相似度，取 Top-4 | [rag.js](../backend/services/rag.js#L87-L97) |
| 上下文 | System Prompt + 检索片段（含来源与相似度）+ 最近 10 轮历史，按 6000 字预算裁剪 | [context.js](../backend/services/context.js#L10-L47) |
| 模型调用 | 统一封装 chat / embeddings，`Authorization: Bearer` 仅在此处拼接 | [llm.js](../backend/services/llm.js#L9-L47) |
| 知识库管理 | 上传、列表、删除文档，显示片段数与时间 | [knowledge.html](../frontend/knowledge.html)、[kb.js](../backend/routes/kb.js) |

### 2.3 密钥安全（不暴露在前端）

- API Key 只存在于 `backend/.env` 的 `LLM_API_KEY`，该文件已被 `.gitignore` 排除（`git check-ignore backend/.env` 通过），不会进入仓库；
- 后端 [config/index.js](../backend/config/index.js#L10-L22) 统一读取环境变量，[llm.js](../backend/services/llm.js#L15) 在服务端请求头中拼接 `Bearer`；
- 前端只提交 `{ message, stream, sessionId }`，浏览器 Network 中看不到任何 Key；
- 仓库提供 [.env.example](../backend/.env.example) 占位模板，复现时自行填入 Key。

### 2.4 运行效果（真实调用）

知识库中已上传《京东售后服务政策.txt》（1.9 KB，切分为 2 个片段）。实测提问与响应：

| 项目 | 结果 |
|------|------|
| 问题 | 京东自营满多少元包邮？ |
| 回答 | 京东自营商品满 99 元包邮（部分偏远地区除外），未满 99 元收取基础运费 6 元。超重或超大件商品可能加收运费，具体以结算页显示为准。[来源: 京东售后服务政策.txt] |
| 引用 | 《京东售后服务政策.txt》相似度 0.676、0.622 |
| 耗时 | 非流式约 1.6–3.0 s；流式首字约 1 s，逐字输出 |
| 兜底 | 知识库外问题按 System Prompt 回复「知识库中暂未找到相关信息」，不编造 |

---

## 三、LLM 功能页面与运行截图

| AI 悬浮球与对话面板 | 真实提问与流式回答（含引用来源） |
|---------------------|----------------------------------|
| ![AI 面板](screenshots/stage5-ai-panel.png) | ![AI 回答](screenshots/stage5-ai-answer.png) |

| 知识库管理（上传 / 文档 / 片段） | 接口请求与响应实测（HTTP 200，1.6s） |
|----------------------------------|----------------------------------------|
| ![知识库](screenshots/stage5-knowledge.png) | ![接口实测](screenshots/stage5-api-request.png) |

---

## 四、复现步骤

1. `cd backend && npm install`，复制 `.env.example` 为 `.env` 并填入 `LLM_API_KEY`；
2. `npm start` 启动后端（8325），浏览器访问 <http://localhost:8325/index.html>；
3. 打开 `knowledge.html` 上传 TXT/MD/PDF 知识库文件（自动切分并向量化）；
4. 回到首页/详情/分类/搜索/我的/购物车等页面，点击右下角红色 AI 小球提问，即可看到流式回答与引用来源。

> 说明：任务书允许「额度有限时只做界面设计」，本项目已完成真实接口接入与调用，截图均为真实请求结果；若更换模型或服务商，只需修改 `backend/.env` 中的 `LLM_BASE_URL` / `LLM_MODEL`，前端无需改动。
